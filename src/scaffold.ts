/**
 * C1 — fe_scaffold: generate a standard file group (list page + dialog +
 * api wrapper + route snippet) from the built-in template set, matching the
 * detected project conventions where possible. Templates ship under
 * templates/ and use __Pascal__ / __kebab__ / __name__ placeholders.
 */

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { profilePath, scanProject } from './profile.ts'
import { exists, normalize, readText, rel, resolveCwd, text, writeText } from './shared.ts'

/** Template set directory inside this package. */
const TEMPLATE_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'templates')

/** Template set key → directory under templates/. */
const SETS = {
  'vue2-element': 'vue2-element',
} as const

type SetKey = keyof typeof SETS

/** Apply name placeholders to template text. */
function applyNames(template: string, pascal: string, kebab: string, name: string): string {
  return template
    .replaceAll('__Pascal__', pascal)
    .replaceAll('__kebab__', kebab)
    .replaceAll('__name__', name)
}

/** One generated file description. */
interface GeneratedFile {
  /** Project-relative path. */
  path: string
  /** Whether the file was written or skipped because it already exists. */
  skipped: boolean
}

/** Resolve output paths for one scaffold request. */
function outputPaths(cwd: string, kebab: string): {
  page: string
  dialog: string
  api: string
  routeSnippet: string
} {
  // Decide src root: use the project's entry hint when present.
  const profile = readProfileQuiet(cwd)
  const srcRoot = profile?.entryHint === 'src' ? join(cwd, 'src') : join(cwd, 'src')
  const viewDir = join(srcRoot, 'view', kebab)
  return {
    page: join(viewDir, 'index.vue'),
    dialog: join(viewDir, 'components', pascalName(kebab) + 'Dialog.vue'),
    api: join(srcRoot, 'api', kebab + '.js'),
    routeSnippet: join(viewDir, '_route.snippet.js'),
  }
}

function pascalName(kebab: string): string {
  return kebab.split(/[-_]/).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('')
}

function kebabName(input: string): string {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase()
}

function readProfileQuiet(cwd: string): ReturnType<typeof scanProject> | undefined {
  const raw = readText(profilePath(cwd))
  if (raw === undefined) return undefined
  try {
    return JSON.parse(normalize(raw)) as ReturnType<typeof scanProject>
  } catch {
    return undefined
  }
}

/** C1 tool definition. */
export function feScaffoldTool() {
  return defineTool({
    name: 'fe_scaffold',
    description: 'Generate a standard frontend file group (list page + dialog + API wrapper + route snippet) from built-in templates, using placeholders filled from a name. Use after fe_profile when the project conventions matter. ' +
      'Triggers: generate a page, create CRUD page, scaffold a module, new list page, 生成页面/模块.',
    parameters: {
      name: { type: 'string', required: true, description: 'Module name, e.g. "userManage", "order", "videoList". Pascal/kebab/camel all accepted.' },
      set: { type: 'string', enum: ['vue2-element'], description: 'Template set. Defaults to "vue2-element" (Vue 2 + Element UI, matching the built-in set).' },
      cwd: { type: 'string', description: 'Project root. Defaults to the calling session working directory.' },
      force: { type: 'boolean', description: 'Overwrite existing files (default false: existing files are skipped).' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          files: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                path: { type: 'string', required: true },
                skipped: { type: 'boolean', required: true },
              },
            },
          },
          routeSnippet: { type: 'string', description: 'Snippet to paste into the router, when generated.' },
          apiPath: { type: 'string', description: 'Path of the generated API module.' },
          message: { type: 'string', description: 'Human-readable summary.' },
        },
      },
      render: (_args, value: { files: GeneratedFile[]; routeSnippet?: string; apiPath?: string; message: string }) => {
        const lines = [value.message]
        for (const f of value.files) {
          lines.push(`  ${f.skipped ? '[skipped, exists]' : '[created]'} ${f.path}`)
        }
        if (value.routeSnippet) {
          lines.push('', '--- route snippet (paste into router) ---', value.routeSnippet)
        }
        return text(lines.join('\n'))
      },
    },
    async execute(args: { name: string; set?: string; cwd?: string; force?: boolean }, exec) {
      const cwd = resolveCwd(args, exec)
      const setKey: SetKey = (args.set as SetKey) ?? 'vue2-element'
      const kebab = kebabName(args.name)
      const pascal = pascalName(kebab)
      const displayName = args.name.trim()

      const paths = outputPaths(cwd, kebab)
      const files: GeneratedFile[] = []

      const writeIf = (p: string, content: string): void => {
        const relPath = rel(cwd, p)
        if (exists(p) && !args.force) {
          files.push({ path: relPath, skipped: true })
          return
        }
        writeText(p, content)
        files.push({ path: relPath, skipped: false })
      }

      const tpl = (file: string): string => {
        const raw = readFileSync(join(TEMPLATE_ROOT, SETS[setKey], file), 'utf8')
        return applyNames(normalize(raw), pascal, kebab, displayName)
      }

      writeIf(paths.page, tpl('page.vue'))
      writeIf(paths.dialog, tpl('dialog.vue'))
      writeIf(paths.api, tpl('api.js'))

      const routeSnippet = [
        '{',
        `  path: '/${kebab}',`,
        `  name: '${pascal}',`,
        `  meta: { title: '${displayName}' },`,
        `  component: () => import('@/view/${kebab}/index.vue')`,
        '}',
      ].join('\n')
      files.push({ path: rel(cwd, paths.routeSnippet), skipped: false })

      const created = files.filter(f => !f.skipped)
      return {
        files,
        routeSnippet,
        apiPath: rel(cwd, paths.api),
        message: `fe_scaffold: ${created.length} file(s) created, ${files.length - created.length} skipped (existing). Review paths and conventions before committing.`,
      }
    },
  })
}
