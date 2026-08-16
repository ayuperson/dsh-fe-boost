/**
 * D1 — fe_review: collect changed files and emit a severity-graded
 * self-review checklist (correctness, conventions, edge cases, performance,
 * a11y, security) that the main agent can drive against a review subagent.
 * Read-only: never modifies files.
 */

import { join } from 'node:path'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { git, readText, resolveCwd, text } from './shared.ts'

/** Check template lines grouped by severity band. */
const CHECKS: Array<{ band: 'must' | 'should' | 'could'; items: string[] }> = [
  {
    band: 'must',
    items: [
      'No obvious runtime errors (undefined access, wrong null checks, unhandled promise rejections).',
      'No hard-coded credentials / tokens / internal URLs committed.',
      'No dead imports or unused variables (lint-clean).',
      'Async operations handle failure (try/finally or .catch), loading states reset.',
    ],
  },
  {
    band: 'should',
    items: [
      'Follows project conventions (import alias, request wrapper, naming, folder layout — check with fe_profile).',
      'Repeated DOM/template patterns extracted or consistent with existing pages.',
      'Event listeners / timers / subscriptions cleaned up on unmount.',
      'Form validation covers required fields and edge inputs (empty, long, unicode).',
      'Table/query pages reset page number on filter change; pagination totals correct.',
    ],
  },
  {
    band: 'could',
    items: [
      'Performance: avoid heavy work in render/reactive getters; memoize stable computations.',
      'Accessibility: buttons have labels, icons have alt/title, focus order sensible.',
      'Error messages user-friendly and consistent with existing pages.',
      'Comments explain non-obvious logic; generated code marked with TODO for review.',
    ],
  },
]

/** True when a path looks like a source file worth reviewing. */
function isSource(path: string): boolean {
  return /\.(vue|tsx?|jsx?|scss|less|css)$/i.test(path) && !path.includes('node_modules')
}

/** D1 tool definition. */
export function feReviewTool() {
  return defineTool({
    name: 'fe_review',
    description: 'Collect changed source files (git status + diff name-only) and emit a severity-graded self-review checklist (must/should/could) for the current changes. Read-only. Use after a code change, before handing off to a review subagent or committing. ' +
      'Triggers: self-review my changes, review checklist, what should I check before commit, 代码自审/提交前检查.',
    parameters: {
      cwd: { type: 'string', description: 'Project root. Defaults to the calling session working directory.' },
      files: { type: 'array', items: { type: 'string' }, description: 'Optional explicit file list (project-relative). Defaults to changed files from git.' },
      maxFiles: { type: 'integer', description: 'Cap on listed files (default 50).' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          files: { type: 'array', items: { type: 'string' }, required: true, description: 'Source files to review (project-relative).' },
          checklist: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                band: { type: 'string', enum: ['must', 'should', 'could'], required: true },
                items: { type: 'array', items: { type: 'string' }, required: true },
              },
            },
          },
          hints: { type: 'string', description: 'Per-file hints (first lines) to aid the review.' },
          message: { type: 'string', required: true, description: 'Summary line.' },
        },
      },
      render: (_args, value: { files: string[]; checklist: typeof CHECKS; hints?: string; message: string }) => {
        const lines = [value.message, '']
        if (value.files.length > 0) {
          lines.push('files to review:')
          lines.push(...value.files.map(f => `  ${f}`))
          lines.push('')
        }
        for (const band of value.checklist) {
          lines.push(`[${band.band.toUpperCase()}]`)
          lines.push(...band.items.map(item => `  - ${item}`))
          lines.push('')
        }
        if (value.hints) {
          lines.push('--- file hints (first lines) ---')
          lines.push(value.hints.slice(0, 2000))
        }
        return text(lines.join('\n'))
      },
    },
    async execute(args: { cwd?: string; files?: string[]; maxFiles?: number }, exec) {
      const cwd = resolveCwd(args, exec)
      const maxFiles = args.maxFiles ?? 50

      let changed: string[] = []
      if (args.files !== undefined && args.files.length > 0) {
        changed = args.files.filter(isSource)
      } else {
        try {
          const nameOnly = git(cwd, 'diff', '--name-only', 'HEAD')
          changed = nameOnly.split('\n').map(s => s.trim()).filter(s => s !== '' && isSource(s))
        } catch {
          try {
            const statusShort = git(cwd, 'status', '--short')
            changed = statusShort.split('\n').map(s => s.trim().slice(3)).filter(s => s !== '' && isSource(s))
          } catch {
            changed = []
          }
        }
      }
      changed = changed.slice(0, maxFiles)

      const hints: string[] = []
      for (const f of changed) {
        const raw = readText(join(cwd, f))
        if (raw !== undefined) {
          const first = raw.split('\n').slice(0, 8).join('\n')
          hints.push(`--- ${f} ---\n${first}`)
        }
      }

      const message = changed.length > 0
        ? `fe_review: ${changed.length} source file(s) to review. Work through the checklist; use a review subagent for a second opinion on larger diffs.`
        : 'fe_review: no changed source files found (empty diff or no git repo).'

      return {
        files: changed,
        checklist: CHECKS,
        hints: hints.join('\n\n') || undefined,
        message,
      }
    },
  })
}
