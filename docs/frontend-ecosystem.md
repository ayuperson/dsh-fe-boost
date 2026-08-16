# 前端生态知识库（dsh-fe-boost · A3）

本文件是 `fe_kb` 工具内置速查的可编辑长文版。`src/kb-data.ts` 中的条目应与本文档保持一致；修改文档后请同步更新内置条目（或后续版本支持直接读本文档）。

## Vue 2 常见坑（vue 2.6）

- 响应式：Vue 2 用 `Object.defineProperty`，新增/删除对象属性不响应，必须用 `Vue.set` / `this.$set`；数组用索引赋值不响应，用 `splice` 或 `$set`。
- 深度监听：`watch` 默认浅监听，对象/数组需 `deep: true` 或监听具体路径。
- `v-model` 与 `.sync`：2.2+ 支持 `.sync` 修饰符，组件内触发 `update:propName`。
- 生命周期：`created` 里拿不到 DOM，用 `mounted`；`keep-alive` 组件用 `activated/deactivated`。
- 路由：vue-router 3 匹配 Vue 2；重复跳转同路径报 `NavigationDuplicated`，用 `catch` 吞掉。
- 性能：大列表 `v-for` + `:key`；重计算用 `computed` 缓存。
- 函数式组件：`functional: true` 无实例，性能更好。
- Vue 2.7 是 2.x 最终版本，含 Composition API 后移；2.6 无 `defineComponent`。

## Vue 3 要点（vue 3）

- Composition API：`setup()` 中无 `this`；`ref` 包装基本类型（`.value`），`reactive` 包装对象。
- `script setup`：`defineProps/defineEmits/defineExpose` 编译宏。
- `reactive` 解构丢失响应，用 `toRefs`；浅层用 `shallowRef/shallowReactive`。
- 生命周期改名：`beforeDestroy→onBeforeUnmount`、`destroyed→onUnmounted`。
- 全局 API：`Vue.nextTick` → `import { nextTick }`；`Vue.set` 移除。
- 迁移：filter 移除（用 computed）；`$children` 移除；事件总线用 mitt。
- 性能：`v-memo` 缓存模板片段。

## Element UI（Vue 2）常用模式（element-ui 2.x）

- 完整引入：`import ElementUI from 'element-ui'; Vue.use(ElementUI)` + 全量 css；按需用 `babel-plugin-component`。
- 表格：`el-table` + `el-table-column`；自定义列 `template #default="scope"`；多选 `type="selection"`。
- 表单校验：`rules` + `prop` 与 model 字段同名；自定义校验用 `validator`。
- 弹窗：`el-dialog` 的 `visible.sync`；`destroy-on-close`；`this.$confirm(...).then/.catch`。
- 消息：`this.$message.success` / `this.$notify` / `this.$msgbox`。
- 日期：`el-date-picker` 值默认 Date，用 `value-format="yyyy-MM-dd HH:mm:ss"`。
- 分页：`el-pagination` `current-change` + `v-model:current-page`。
- 坑：`el-select` 远程搜索 `remote + filterable`；固定列 IE bug；Dialog 内表单用 `ref` 校验。

## ECharts 常见坑（echarts 5.x）

- 初始化必须在容器有宽高后，否则空白；`display:none` 后 init 也空白。
- 卸载时 `dispose()`；复用容器先 dispose。
- 自适应：`resize()` 监听窗口/容器变化。
- 数据更新：`setOption(option)` 默认 merge，全量替换用 `setOption(option, true)`。
- 渐变：`echarts.graphic.LinearGradient`。
- 地图：china map 需单独注册（echarts 5 不再内置）。
- 大数据：`sampling: 'lazy'`、dataset 声明式。
- SPA 路由切换记得 dispose 防内存泄漏。

## webpack / vue-cli 配置要点（webpack 5 / vue-cli 5）

- `vue.config.js`：`publicPath`、`outputDir`、`devServer.proxy`、`chainWebpack`。
- 别名：`config.resolve.alias.set('@', path.resolve(__dirname, 'src'))`。
- 代理：`devServer.proxy` 的 `/api` → target，`changeOrigin: true`。
- 环境变量：`.env.development` / `.env.production`，`VUE_APP_` 前缀。
- 按需加载：路由懒加载 `() => import(...)`；element-ui 用 `babel-plugin-component`。
- 大文件：`splitChunks`、`externals`、gzip 插件。
- sass：vue-cli 5 + sass-loader 13，全局变量用 `additionalData`。
- 构建慢：`thread-loader` / `cache-loader`。

## Sass/Less 常见用法（sass / less）

- 变量：推荐 css 自定义属性 `:root { --x }` + `var(--x)`。
- 嵌套：`&` 父选择器（`&:hover`、BEM `&__item`）。
- mixin：`@mixin/@include`（sass）、`.mixin()`（less）。
- 循环：`@for/@each`（sass）批量生成工具类。
- 深选择器：vue scoped 用 `::v-deep`（vue2）/ `:deep()`（vue3）；`/deep/` 已废弃。
- 模块化：`@use`（dart-sass 替代 `@import`）；less `@import (reference)`。
- rem：`postcss-pxtorem`。

## axios 封装常见模式（axios 1.x）

- 实例：`axios.create({ baseURL, timeout })`。
- 请求拦截：`config.headers['Authorization'] = token`。
- 响应拦截：统一解包 `res.data`；后端 code 约定统一判断；401 跳登录。
- 错误处理：`Message.error(err.response?.data?.msg || err.message)`。
- 取消：`CancelToken` / `AbortController`；路由切换取消未完成请求。
- 上传：`FormData`，Content-Type 让浏览器自动带。
- 下载：`responseType: 'blob'` + `URL.createObjectURL`；注意 json 错误时 blob 解析。

## Vue Router 要点（vue-router 3 / 4）

- 版本对应：vue2 → 3（`new VueRouter`），vue3 → 4（`createRouter`）。
- 懒加载：`component: () => import(...)`。
- 嵌套路由：children 相对路径渲染到父级 `<router-view>`。
- 守卫：`beforeEach` 登录校验/动态标题；`beforeResolve` 后置。
- 参数：`$route.params/query`；复用组件 `watch $route` 或 `onBeforeRouteUpdate`。
- 404：`path: '*'`（v3）/ `pathMatch(.*)*`（v4）。
- 动态路由：`addRoute` / `removeRoute`（权限菜单）。
- 重复跳转：`NavigationDuplicated` 要 catch。

## Vuex / Pinia 要点（vuex 3/4 · pinia 2）

- Vuex 3 配 Vue2，Vuex 4 配 Vue3；Pinia 是 Vue3 官方推荐。
- 核心：state / getters / mutations（同步 commit）/ actions（异步 dispatch）。
- 模块：`namespaced: true` 后 `commit('a/xx')`。
- 映射：`mapState/mapGetters/mapActions`；Pinia 用 `storeToRefs`。
- 持久化：`vuex-persistedstate` / `pinia-plugin-persistedstate`。
- 刷新丢状态：需要从接口重新拉或持久化。
- mutation 不做异步；严格模式 `strict`。

## Element Plus（Vue 3）差异（element-plus 2.x）

- 按需：`unplugin-vue-components` + `unplugin-auto-import`。
- 差异：`el-dialog v-model`；size 小写；icon 用 `#icon` slot。
- 国际化：`ElConfigProvider` + 引入 zh-cn。
- 主题：css 变量 `--el-color-primary` 覆盖。
- 消息：`ElMessage/ElMessageBox` 函数式，直接 import。
- 需要 vue 3.2+；`el-tree` 必须设置 `node-key`。

## React 要点（react 18）

- 函数组件 + hooks；hooks 只在顶层调用，依赖数组要完整。
- `useState` 异步批处理；对象更新展开旧值；函数式更新。
- `useEffect` 空依赖 = mount 一次；返回 cleanup。
- `useMemo/useCallback` 性能优化用，别滥用。
- `useRef` `.current` 不触发渲染；`forwardRef` + `useImperativeHandle`。
- 派生状态渲染期直接计算（或 key 重置）。
- 列表 key 稳定唯一（不要用 index）。
- 18：`createRoot`、自动批处理、`startTransition`。
