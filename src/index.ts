/**
 * dsh-fe-boost — host half. Registers the frontend-developer efficiency tools
 * (fe_profile, fe_kb, fe_scaffold, fe_commit, fe_review) plus a system-prompt
 * announcement. Host-only in P0; no browser half.
 *
 * Everything rides official NPM SDK packages — no dsh source changes.
 */

import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type {} from '@deepseek-ai/dsh-tools'
import z from 'schemastery'
import { feCommitTool } from './commit.ts'
import { feKbTool } from './kb.ts'
import { feProfileTool } from './profile.ts'
import { feReviewTool } from './review.ts'
import { feScaffoldTool } from './scaffold.ts'

/** Stable cordis plugin name. */
export const name = 'fe-boost'

/** Services required before the tool surfaces can mount. */
export const inject = ['tools', 'systemPrompt']

/** Plugin config, validated by the same-named schemastery schema. */
export interface Config {
  /**
   * When true (default), a system-prompt section announces the fe-boost tools
   * to every agent. Set false to keep it silent.
   */
  announceToAgent?: boolean
  /** Master switch for the plugin (tools, prompt section). */
  enabled?: boolean
}

export const Config: z<Config> = z.object({
  announceToAgent: z.boolean().default(true),
  enabled: z.boolean().default(true),
})

/** Schema default, re-read for hand-built test contexts (the loader applies them normally). */
const DEFAULT_ANNOUNCE = true

/** Model-facing announcement: plugin presence, capabilities, and limits. */
export const FE_GUIDANCE = '本机已安装 dsh-fe-boost 插件（前端开发效率增强，Host-only）：fe_profile 扫描项目并生成/读取项目档案（.dsh/fe-profile.json，跨会话复用），fe_kb 查询内置前端生态知识库（Vue/React/Element UI/echarts/webpack/sass/axios 等），fe_scaffold 按项目档案 + 内置模板生成页面/组件/API 文件组，fe_commit 汇总 git 变更并给出 commit message 建议，fe_review 输出分级代码自审清单。用户提到「项目档案 / 脚手架 / 生成页面 / 提交信息 / 代码自审 / 前端知识速查」时优先使用这些工具。限制：档案与模板为通用前端方案，生成代码需结合项目实际约定人工复核；fe_commit/fe_review 依赖 git 仓库。'

/**
 * Mount the fe-boost tools and announcement.
 * @param ctx - host plugin context carrying tools/systemPrompt.
 * @param config - resolved plugin config.
 */
export function apply(ctx: Context, config?: Config): void {
  const resolved = {
    announceToAgent: config?.announceToAgent ?? DEFAULT_ANNOUNCE,
    enabled: config?.enabled ?? true,
  }

  if (!resolved.enabled) return

  const tools = [
    feProfileTool(),
    feKbTool(),
    feScaffoldTool(),
    feCommitTool(),
    feReviewTool(),
  ]

  let disposeTools: (() => void) | undefined
  let disposeSection: (() => void) | undefined

  const sync = (): void => {
    if (disposeTools !== undefined) { disposeTools(); disposeTools = undefined }
    if (disposeSection !== undefined) { disposeSection(); disposeSection = undefined }
    if (resolved.announceToAgent) {
      disposeSection = ctx.systemPrompt.section({
        name: 'plugin:dsh-fe-boost',
        order: 151,
        text: FE_GUIDANCE,
      })
    }
    disposeTools = ctx.effect(
      () => {
        const disposers = tools.map(tool => ctx.tools.register(tool))
        return () => { for (const dispose of disposers) dispose() }
      },
      'dsh-fe-boost: tools',
    )
  }

  sync()
}
