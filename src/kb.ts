/**
 * A3 — fe_kb: query the built-in frontend ecosystem knowledge base.
 * Returns compact, version-annotated usage notes so the agent stops guessing
 * framework/library APIs. Data lives in kb-data.ts; docs/frontend-ecosystem.md
 * is the long-form human-editable source of the same topics.
 */

import { defineTool } from '@deepseek-ai/dsh-tools'
import type { JsonValue } from '@deepseek-ai/dsh-tools'
import { KB_ENTRIES, listTopics, queryKb, type KbEntry } from './kb-data.ts'
import { text } from './shared.ts'

/** Render one knowledge entry as markdown text. */
function renderEntry(entry: KbEntry): string {
  return `## ${entry.title} (${entry.version})\n${entry.body}`
}

/** A3 tool definition. */
export function feKbTool() {
  return defineTool({
    name: 'fe_kb',
    description: 'Query the built-in frontend ecosystem knowledge base (Vue 2/3, Element UI/Plus, React hooks, ECharts, webpack/vue-cli, Sass/Less, axios, vue-router, vuex/pinia). Returns compact version-annotated usage notes and common pitfalls. ' +
      'Triggers: how to use X, common pitfalls in X, correct API for X, syntax of X.',
    parameters: {
      query: { type: 'string', required: true, description: 'Topic or question, e.g. "vue2", "element-ui table", "echarts resize".' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          query: { type: 'string', required: true, description: 'Echo of the query.' },
          entries: { type: 'json', required: true, description: 'Matching knowledge entries (title/version/body).' },
          topics: { type: 'array', items: { type: 'string' }, required: true, description: 'All discoverable topic keys, for a follow-up empty query.' },
        },
      },
      render: (_args, value: { query: string; entries: JsonValue; topics: string[] }) => {
        const entries = value.entries as unknown as KbEntry[]
        if (entries.length === 0) {
          return text(`fe_kb: no entries for "${value.query}". Available topics: ${value.topics.join(', ')}`)
        }
        return text(entries.map(renderEntry).join('\n\n---\n\n'))
      },
    },
    async execute(args: { query: string }) {
      return {
        query: args.query,
        entries: queryKb(args.query) as unknown as JsonValue,
        topics: listTopics(),
      }
    },
  })
}

export { KB_ENTRIES }
