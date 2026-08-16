/**
 * C4 — fe_commit: summarize git changes (status + diff stat + diff head) into
 * a structured change summary and a suggested conventional-commit message.
 * Read-only: never stages or commits.
 */

import { defineTool } from '@deepseek-ai/dsh-tools'
import { git, rel, resolveCwd, text } from './shared.ts'

/** Conventional-commit type keywords with a short meaning. */
const TYPE_HINTS: Array<[string, string]> = [
  ['feat', 'new feature'],
  ['fix', 'bug fix'],
  ['refactor', 'refactor without behavior change'],
  ['perf', 'performance improvement'],
  ['style', 'formatting / style only'],
  ['docs', 'documentation'],
  ['test', 'tests'],
  ['chore', 'maintenance / tooling'],
]

/** Classify a changed path into a coarse category. */
function categoryOf(path: string): string {
  const p = path.toLowerCase()
  if (p.startsWith('src/')) {
    if (p.includes('/api/') || p.includes('request')) return 'api'
    if (p.includes('/components/')) return 'component'
    if (p.includes('/view/') || p.includes('/views/') || p.includes('/pages/')) return 'page'
    if (p.includes('/router')) return 'router'
    if (p.includes('/store')) return 'store'
    if (p.includes('/utils/')) return 'utils'
    return 'src'
  }
  if (p.endsWith('.md')) return 'docs'
  if (p.includes('package.json') || p.includes('lock') || p.includes('config')) return 'config'
  return 'other'
}

/** Heuristic type suggestion from the diff stat + file categories. */
function suggestType(files: Array<{ path: string }>): string {
  const cats = files.map(f => categoryOf(f.path))
  if (cats.every(c => c === 'docs')) return 'docs'
  if (cats.some(c => c === 'api' || c === 'page' || c === 'component')) return 'feat'
  if (cats.includes('config')) return 'chore'
  return 'feat'
}

/** Parse `git status --short` lines into per-file status. */
function parseStatus(short: string): Array<{ path: string; status: string }> {
  return short
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(line => ({ path: line.slice(3), status: line.slice(0, 2).trim() || 'M' }))
}

/** C4 tool definition. */
export function feCommitTool() {
  return defineTool({
    name: 'fe_commit',
    description: 'Summarize the current git working-tree changes (status, diff stat, diff head) into a structured change summary and a suggested conventional-commit message. Read-only — never stages or commits. ' +
      'Triggers: summarize changes, write a commit message, what did I change, commit helper, 变更总结/提交信息.',
    parameters: {
      cwd: { type: 'string', description: 'Project root. Defaults to the calling session working directory.' },
      stagedOnly: { type: 'boolean', description: 'Only include staged changes (git diff --cached). Default false: working tree + staged.' },
      maxFiles: { type: 'integer', description: 'Cap on listed files (default 100).' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          summary: { type: 'string', required: true, description: 'Human-readable change summary.' },
          files: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                path: { type: 'string', required: true },
                status: { type: 'string', required: true },
                category: { type: 'string', required: true },
              },
            },
          },
          suggestedMessage: { type: 'string', required: true, description: 'Suggested conventional commit message.' },
          diffStat: { type: 'string', description: 'git diff --stat output.' },
          diffHead: { type: 'string', description: 'First ~4000 chars of the diff, when available.' },
        },
      },
      render: (_args, value: { summary: string; suggestedMessage: string; files: Array<{ path: string; status: string; category: string }>; diffStat?: string; diffHead?: string }) => {
        const lines = [
          value.summary,
          '',
          'suggested message:',
          value.suggestedMessage,
          '',
          'files:',
          ...value.files.map(f => `  [${f.status}] ${f.path} (${f.category})`),
        ]
        if (value.diffStat) lines.push('', '--- diff stat ---', value.diffStat)
        if (value.diffHead) lines.push('', '--- diff head ---', value.diffHead.slice(0, 2000))
        return text(lines.join('\n'))
      },
    },
    async execute(args: { cwd?: string; stagedOnly?: boolean; maxFiles?: number }, exec) {
      const cwd = resolveCwd(args, exec)
      const maxFiles = args.maxFiles ?? 100

      let isRepo = true
      try { git(cwd, 'rev-parse', '--is-inside-work-tree') } catch { isRepo = false }
      if (!isRepo) {
        return {
          summary: 'fe_commit: not a git repository.',
          files: [],
          suggestedMessage: '',
        }
      }

      const diffBase = args.stagedOnly ? ['--cached'] : []
      const statusShort = git(cwd, 'status', '--short')
      const parsed = parseStatus(statusShort).slice(0, maxFiles)
      const files = parsed.map(f => ({ ...f, category: categoryOf(f.path) }))

      let diffStat = ''
      let diffHead = ''
      try {
        diffStat = git(cwd, 'diff', ...diffBase, '--stat')
      } catch { diffStat = '' }
      try {
        diffHead = git(cwd, 'diff', ...diffBase, '--', '--unified=3').slice(0, 4000)
      } catch { diffHead = '' }

      const summary = `fe_commit: ${files.length} changed file(s)${args.stagedOnly ? ' (staged)' : ''}.`
      const type = suggestType(files)
      const scope = files[0] ? categoryOf(files[0].path) : undefined
      const message = `${type}${scope ? `(${scope})` : ''}: ${summary.split(': ')[1] ?? 'update'}`

      return { summary, files, suggestedMessage: message, diffStat, diffHead }
    },
  })
}
