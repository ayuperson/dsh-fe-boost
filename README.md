# dsh-fe-boost

面向前端开发者的 DSH 插件（Host-only）：把「项目档案 / 知识速查 / 脚手架 / 提交辅助 / 代码自审」变成 agent 可直接调用的工具，减少重复交代背景与往返。

## 工具

| 工具 | 需求 | 作用 |
|---|---|---|
| `fe_profile` | A1 | 扫描项目生成/复用项目档案 `.dsh/fe-profile.json`（技术栈、目录、风格约定） |
| `fe_kb` | A3 | 查询内置前端生态知识库（Vue2/3、Element UI/Plus、React、ECharts、webpack、Sass、axios、router、store） |
| `fe_scaffold` | C1 | 按模板生成「列表页 + 弹窗 + API 封装 + 路由片段」文件组 |
| `fe_commit` | C4 | git 变更汇总 + 建议 commit message（只读，不 stage/commit） |
| `fe_review` | D1 | 产出分级（must/should/could）代码自审清单 + 文件提示 |

## 安装（挂载到 web profile）

```bash
# 本地链接方式（开发/自用）
dsh plugin --profile web add link:G:/code/dsh-fe-boost

# 或发布到 npm 后
dsh plugin --profile web add dsh-fe-boost
```

挂载后重启 GUI 会话，agent 的 systemPrompt 会注入插件宣告，五个 `fe_*` 工具立即可用。

> 当前状态：已通过 `dsh plugin --profile web add link:G:/code/dsh-fe-boost` 挂载到本机 web profile
> （`~/.dsh/profiles/web`），并加入 `dsh.profile.bundles`，其 `dsh.bundle.patch` 由 loader 自动应用。
> 重启 dsh web 会话后生效。

## 开发

```bash
npm install
npm run build      # tsc + tsdown → lib/
npm run typecheck  # tsc --noEmit
```

## 结构

```
src/
  index.ts     插件入口（注册工具 + systemPrompt 宣告）
  shared.ts    cwd 解析 / fs / git / 渲染辅助
  profile.ts   A1 fe_profile
  kb-data.ts   A3 内置知识库数据
  kb.ts        A3 fe_kb
  scaffold.ts  C1 fe_scaffold
  commit.ts    C4 fe_commit
  review.ts    D1 fe_review
templates/vue2-element/   脚手架模板（__Pascal__/__kebab__/__name__ 占位符）
docs/frontend-ecosystem.md 知识库长文版（与 kb-data.ts 同步维护）
cordis.patch.yml         插件行声明
```

## 发布

```bash
git init && git add -A && git commit -m "feat: dsh-fe-boost P0 (profile/kb/scaffold/commit/review)"
git remote add origin <your-repo-url>
git push -u origin main
npm publish   # 可选；发布前确认 package.json 的 name/repository
```

## 限制

- 档案与模板是通用前端方案（当前内置 Vue 2 + Element UI 模板集），生成代码需结合项目实际约定人工复核。
- `fe_commit` / `fe_review` 依赖 git 仓库；`fe_review` 只读，不代改代码。
- P0 为 Host-only，无浏览器界面（后续 P1 的截图自查/走查对比将新增 Client 半 + CDP 集成）。

## License

BSD-3-Clause
