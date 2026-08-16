/**
 * A1 — fe_profile: scan a frontend project and produce/refresh a durable
 * project profile (`.dsh/fe-profile.json`) that later sessions reuse, so the
 * agent stops re-asking about the tech stack, directory layout, and code
 * style. Profile is stored under the project root; reading it is cheap,
 * regenerating is explicit.
 */

import { defineTool } from '@deepseek-ai/dsh-tools'
import type { ContentBlock } from '@deepseek-ai/dsh-llm'
import type { JsonValue } from '@deepseek-ai/dsh-tools'
import { join } from 'node:path'
import { exists, git, listFiles, normalize, readText, rel, resolveCwd, text, writeText } from './shared.ts'

/** Profile file name under the project root. */
const PROFILE_REL = join('.dsh', 'fe-profile.json')

/** Profile format version — bump on breaking shape changes. */
const PROFILE_VERSION = 1

/** Candidate package.json + lockfile names. */
const MANIFEST_NAMES = ['package.json', 'pnpm-lock.yaml', 'yarn.lock', 'package-lock.json', 'bun.lockb']

/** Key source files for conventions. */
const KEY_FILES = [
  'vue.config.js', 'webpack.config.js', 'vite.config.js', 'vite.config.ts',
  'babel.config.js', '.babelrc', 'tsconfig.json', 'jsconfig.json',
  '.eslintrc', '.eslintrc.js', '.eslintrc.json', 'eslint.config.js', 'eslint.config.mjs',
  '.prettierrc', '.prettierrc.js', 'postcss.config.js', 'tailwind.config.js', 'tailwind.config.ts',
  'src/main.js', 'src/main.ts', 'src/main.jsx', 'src/main.tsx',
  'src/utils/request.js', 'src/utils/request.ts', 'src/api/index.js', 'src/api/index.ts',
  'src/router/index.js', 'src/router/index.ts', 'src/store/index.js', 'src/store/index.ts',
]

/** Directory names that indicate a sub-app (src is the app root inside these). */
const ENTRY_HINTS = ['src', 'app', 'pages', 'views', 'view', 'components', 'api', 'router', 'store', 'utils', 'assets']

interface ProfilePayload {
  version: number
  scannedAt: string
  projectName: string
  packageManager: string | undefined
  frameworks: string[]
  uiLibrary: string | undefined
  buildTool: string | undefined
  cssPreprocessor: string | undefined
  language: string | undefined
  entryHint: string | undefined
  hasRouter: boolean
  hasStore: boolean
  keyFiles: string[]
  topLevelDirs: string[]
  conventions: {
    quotes: string | undefined
    semicolons: boolean | undefined
    indentation: number | undefined
    importAlias: string | undefined
    requestWrapper: string | undefined
  }
  sampleSnippet: string | undefined
  isGitRepo: boolean
}

/** Parse package.json deps into a compact map. */
function depMap(pkg: unknown): Record<string, string> {
  if (typeof pkg !== 'object' || pkg === null) return {}
  const rec = pkg as Record<string, unknown>
  const out: Record<string, string> = {}
  for (const key of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'] as const) {
    const section = rec[key]
    if (typeof section !== 'object' || section === null) continue
    for (const [name, version] of Object.entries(section as Record<string, unknown>)) {
      if (typeof version === 'string') out[name] = version
    }
  }
  return out
}

/** Detect framework/UI/build/css facts from a dependency map. */
function detectFacts(deps: Record<string, string>): Pick<ProfilePayload, 'frameworks' | 'uiLibrary' | 'buildTool' | 'cssPreprocessor'> {
  const frameworks: string[] = []
  if (deps['vue'] || deps['@vue/cli-service']) frameworks.push('vue')
  if (deps['react'] || deps['react-dom'] || deps['next']) frameworks.push('react')
  if (deps['@angular/core']) frameworks.push('angular')
  if (deps['svelte']) frameworks.push('svelte')
  if (deps['nuxt']) frameworks.push('nuxt')
  if (deps['@remix-run/react']) frameworks.push('remix')

  let uiLibrary: string | undefined
  for (const lib of ['element-ui', 'element-plus', 'antd', 'ant-design-vue', 'vant', 'vant-weapp', 'iview', 'view-ui-plus', 'naive-ui', 'vuetify', 'bootstrap-vue', 'quasar', 'taro-ui', 'nutui']) {
    if (deps[lib]) { uiLibrary = lib; break }
  }

  let buildTool: string | undefined
  if (deps['vite'] || deps['@vitejs/plugin-vue']) buildTool = 'vite'
  else if (deps['@vue/cli-service']) buildTool = 'vue-cli (webpack)'
  else if (deps['webpack'] || deps['webpack-cli']) buildTool = 'webpack'
  else if (deps['next']) buildTool = 'next'
  else if (deps['umi'] || deps['@umijs/max']) buildTool = 'umi'
  else if (deps['@tarojs/cli']) buildTool = 'taro'

  let cssPreprocessor: string | undefined
  for (const css of ['sass', 'node-sass', 'less', 'stylus', 'tailwindcss', 'unocss']) {
    if (deps[css]) { cssPreprocessor = css === 'tailwindcss' ? 'tailwind' : css === 'unocss' ? 'unocss' : css; break }
  }

  return { frameworks, uiLibrary, buildTool, cssPreprocessor }
}

/** Sample style conventions from one source file (best effort). */
function sampleConventions(sample: string | undefined): ProfilePayload['conventions'] {
  const conventions: ProfilePayload['conventions'] = {
    quotes: undefined, semicolons: undefined, indentation: undefined, importAlias: undefined, requestWrapper: undefined,
  }
  if (!sample) return conventions
  const lines = sample.split('\n').slice(0, 200)
  let single = 0
  let double = 0
  let semi = 0
  let noSemi = 0
  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) continue
    single += (line.match(/'/g) ?? []).length
    double += (line.match(/"/g) ?? []).length
    if (/;\s*$/.test(trimmed) && !trimmed.startsWith('{')) semi++
    if (/[)}\]]\s*$/.test(trimmed) && !/;\s*$/.test(trimmed) && trimmed.length > 2) noSemi++
  }
  if (single > double) conventions.quotes = 'single'
  else if (double > single) conventions.quotes = 'double'
  conventions.semicolons = semi >= noSemi
  const indentMatch = sample.match(/\n( +)\S/)
  if (indentMatch && indentMatch[1]) conventions.indentation = indentMatch[1].length
  const aliasMatch = sample.match(/['"](@|~)['"]\s*:/)
  if (aliasMatch && aliasMatch[1]) conventions.importAlias = aliasMatch[1]
  return conventions
}

/** Build the profile object for one project root. */
export function scanProject(cwd: string): ProfilePayload {
  const pkgRaw = readText(join(cwd, 'package.json'))
  let pkg: Record<string, unknown> | undefined
  if (pkgRaw !== undefined) {
    try { pkg = JSON.parse(normalize(pkgRaw)) as Record<string, unknown> } catch { pkg = undefined }
  }
  const deps = depMap(pkg)
  const facts = detectFacts(deps)
  const pkgName = typeof pkg?.name === 'string' ? pkg.name : undefined

  let packageManager: string | undefined
  for (const name of MANIFEST_NAMES.slice(1)) {
    if (exists(join(cwd, name))) { packageManager = name.replace(/-(lock|lockb)/, '').replace('.yaml', '').replace('.lock', '').replace('.lockb', ''); break }
  }
  if (pkgRaw !== undefined && packageManager === undefined) packageManager = 'npm'

  // entryHint: look for src/main.* first.
  let entryHint: string | undefined
  for (const entry of ['src/main.ts', 'src/main.js', 'src/main.tsx', 'src/main.jsx', 'app/main.ts', 'app/main.js']) {
    if (exists(join(cwd, entry))) { entryHint = entry.split('/')[0]; break }
  }

  const topLevelDirs = listFiles(cwd, 1)
    .map(p => p.slice(cwd.length + 1).split(/[\\/]/)[0] ?? '')
    .filter((d, i, arr) => arr.indexOf(d) === i && d !== '')
    .filter(d => ENTRY_HINTS.includes(d))

  const hasRouter = ['vue-router', 'react-router', 'react-router-dom', '@angular/router'].some(lib => deps[lib])
  const hasStore = ['vuex', 'pinia', 'redux', 'mobx', 'zustand', '@ngrx/store'].some(lib => deps[lib])

  const keyFiles = KEY_FILES
    .filter(f => exists(join(cwd, f)))
    .map(f => f)

  const requestWrappers = ['src/utils/request.js', 'src/utils/request.ts', 'src/api/index.js', 'src/api/index.ts', 'src/utils/http.js', 'src/utils/http.ts', 'src/api/request.js', 'src/api/request.ts']
  const requestWrapper = requestWrappers.find(f => exists(join(cwd, f)))

  // Sample a source file for conventions: prefer request wrapper, then main entry, then any src file.
  const sampleCandidates = [requestWrapper, 'src/main.js', 'src/main.ts', 'src/main.jsx', 'src/main.tsx']
    .filter((f): f is string => f !== undefined && exists(join(cwd, f)))
  let sampleSnippet: string | undefined
  let samplePath: string | undefined
  if (sampleCandidates.length > 0) {
    samplePath = sampleCandidates[0] as string
    const raw = readText(join(cwd, samplePath))
    if (raw !== undefined) sampleSnippet = raw.slice(0, 2000)
  }

  let isGitRepo = false
  try { git(cwd, 'rev-parse', '--is-inside-work-tree'); isGitRepo = true } catch { isGitRepo = false }

  const conventions = sampleConventions(sampleSnippet)
  if (requestWrapper) conventions.requestWrapper = requestWrapper

  return {
    version: PROFILE_VERSION,
    scannedAt: new Date().toISOString(),
    projectName: pkgName ?? (cwd.split(/[\\/]/).pop() ?? 'unknown'),
    packageManager,
    frameworks: facts.frameworks,
    uiLibrary: facts.uiLibrary,
    buildTool: facts.buildTool,
    cssPreprocessor: facts.cssPreprocessor,
    language: pkg?.typescript !== undefined || exists(join(cwd, 'tsconfig.json')) ? 'ts' : 'js',
    entryHint,
    hasRouter,
    hasStore,
    keyFiles,
    topLevelDirs,
    conventions,
    sampleSnippet,
    isGitRepo,
  }
}

/** Profile path under a project root. */
export function profilePath(cwd: string): string {
  return join(cwd, PROFILE_REL)
}

/** Render a profile as a compact text table for the model. */
function renderProfile(profile: ProfilePayload): string {
  const lines = [
    `project: ${profile.projectName}`,
    `scannedAt: ${profile.scannedAt}`,
    `packageManager: ${profile.packageManager ?? '-'}`,
    `language: ${profile.language ?? '-'}`,
    `frameworks: ${profile.frameworks.join(', ') || '-'}`,
    `uiLibrary: ${profile.uiLibrary ?? '-'}`,
    `buildTool: ${profile.buildTool ?? '-'}`,
    `cssPreprocessor: ${profile.cssPreprocessor ?? '-'}`,
    `entry: ${profile.entryHint ?? '-'}`,
    `router: ${profile.hasRouter} | store: ${profile.hasStore}`,
    `gitRepo: ${profile.isGitRepo}`,
    `topLevelDirs: ${profile.topLevelDirs.join(', ') || '-'}`,
    `keyFiles: ${profile.keyFiles.join(', ') || '-'}`,
    `conventions: ${JSON.stringify(profile.conventions)}`,
    `profileFile: ${PROFILE_REL} (version ${profile.version})`,
  ]
  if (profile.sampleSnippet) {
    lines.push('', '--- style sample (first 600 chars) ---', profile.sampleSnippet.slice(0, 600))
  }
  return lines.join('\n')
}

/** A1 tool definition. */
export function feProfileTool() {
  return defineTool({
    name: 'fe_profile',
    description: 'Scan the current frontend project and produce/refresh a durable project profile (.dsh/fe-profile.json) capturing tech stack, UI library, build tool, CSS preprocessor, directory layout, and code-style conventions. Use it at the start of a session or when unsure about project conventions; later sessions reuse the cached file. ' +
      'Triggers: what stack is this, project conventions, tech stack, how is this project structured, generate code matching this project.',
    parameters: {
      cwd: { type: 'string', description: 'Project root to scan. Defaults to the calling session working directory.' },
      refresh: { type: 'boolean', description: 'Force a fresh scan and rewrite the cached profile (default false: reuse the cached file when present).' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          profile: { type: 'json', required: true, description: 'The project profile object.' },
          cached: { type: 'boolean', required: true, description: 'True when the returned profile came from the cached file without a rescan.' },
          profilePath: { type: 'string', required: true, description: 'Absolute path of the profile file (or would-be path when not written).' },
        },
      },
      render: (_args, value: { profile: JsonValue; cached: boolean; profilePath: string }) => {
        const header = value.cached ? 'fe_profile: reused cached profile' : 'fe_profile: scanned project'
        return text(header + '\n' + renderProfile(value.profile as unknown as ProfilePayload))
      },
    },
    async execute(args: { cwd?: string; refresh?: boolean }, exec) {
      const cwd = resolveCwd(args, exec)
      const path = profilePath(cwd)
      if (!args.refresh) {
        const cachedRaw = readText(path)
        if (cachedRaw !== undefined) {
          try {
            const parsed = JSON.parse(normalize(cachedRaw)) as ProfilePayload
            if (parsed.version === PROFILE_VERSION && parsed.projectName) {
              return { profile: parsed as unknown as JsonValue, cached: true, profilePath: path }
            }
          } catch { /* fall through to scan */ }
        }
      }
      const profile = scanProject(cwd)
      writeText(path, JSON.stringify(profile, null, 2) + '\n')
      return { profile: profile as unknown as JsonValue, cached: false, profilePath: path }
    },
  })
}
