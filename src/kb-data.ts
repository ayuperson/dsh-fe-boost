/**
 * A3 — built-in frontend ecosystem knowledge base. Compact, opinionated,
 * version-annotated entries for the frameworks/libraries the agent most often
 * gets wrong. Keep entries short; the docs/frontend-ecosystem.md file is the
 * human-editable long-form source of the same topics.
 */

export interface KbEntry {
  /** Topic key(s) used to match queries (lowercase). */
  topics: string[]
  /** Framework/library name for display. */
  title: string
  /** Version context, e.g. "vue 2.6 / vue 3". */
  version: string
  /** Markdown body — pitfalls and correct usage. */
  body: string
}

export const KB_ENTRIES: KbEntry[] = [
  {
    topics: ['vue', 'vue2', 'vue 2'],
    title: 'Vue 2 常见坑',
    version: 'vue 2.6',
    body: `- 响应式：Vue 2 用 Object.defineProperty，新增/删除对象属性不响应，必须用 Vue.set / this.$set；数组用索引赋值不响应，用 splice 或 $set。
- 深度监听：watch 默认浅监听，对象/数组需 deep: true 或监听具体路径。
- v-model 与 .sync：2.2+ 支持 .sync 修饰符（等价 v-model 的自定义版本），组件内触发 update:propName。
- 生命周期：created 里拿不到 DOM，用 mounted；keep-alive 组件用 activated/deactivated。
- 路由：vue-router 3 匹配 Vue 2；重复跳转同路径报 NavigationDuplicated，用 catch 吞掉或 push 返回 promise 处理。
- 性能：大列表用 v-for + :key；频繁变化用 computed 缓存，避免 methods 里做重计算。
- 函数式组件 functional: true 无实例，性能更好，不能访问 this。
- Vue 2.7 是 2.x 的最终版本，含 Composition API 后移；2.6 无 defineComponent（用 Vue.extend 或对象）。`,
  },
  {
    topics: ['vue3', 'vue 3'],
    title: 'Vue 3 要点',
    version: 'vue 3',
    body: `- Composition API：setup() 中无 this；ref 包装基本类型（.value 访问），reactive 包装对象（直接访问属性）。
- script setup：组件内 import 即用；defineProps/defineEmits 编译宏；defineExpose 暴露给父组件。
- 响应式：reactive 对解构失效（会丢失响应），用 toRefs；浅层用 shallowRef/shallowReactive。
- v-model 多参数：v-model:title / v-model:content 各走 update:title / update:content。
- 生命周期改名：beforeDestroy→onBeforeUnmount，destroyed→onUnmounted。
- 全局 API 变化：Vue.nextTick → import { nextTick } from 'vue'；Vue.set 移除（响应式系统不同）。
- 迁移注意：filter 移除（用 computed/method）；$children 移除；事件总线用 mitt 等外部库。
- 性能：v-memo 缓存模板片段；keep-alive 支持 include/exclude 按 name 匹配。`,
  },
  {
    topics: ['element-ui', 'elementui', 'element ui'],
    title: 'Element UI (Vue 2) 常用模式',
    version: 'element-ui 2.x',
    body: `- 引入：完整引入 import ElementUI from 'element-ui'; Vue.use(ElementUI) + 全量 css；按需用 babel-plugin-component。
- 表格：el-table + el-table-column；自定义列用 scope slots（template #default="scope"，scope.row）；多选加 type="selection"。
- 表单校验：rules + prop 必须与 model 字段同名；el-form-item 的 prop 决定校验触发；自定义校验用 validator。
- 弹窗：el-dialog 的 visible.sync；destroy-on-close 防止缓存表单状态；confirm 用 this.$confirm(...).then/.catch 或 async/await。
- 消息：this.$message / this.$notify / this.$msgbox；this.$message.success('xx')。
- 日期：el-date-picker 值默认是 Date，需按格式 value-format="yyyy-MM-dd HH:mm:ss"。
- 分页：el-pagination layout 控制控件，current-change 事件 + v-model:current-page。
- 动态组件：el-tabs 用 el-tab-pane 的 name 做 keep-alive 缓存。
- 常见坑：el-select 远程搜索 remote + filterable；el-table 固定列 fixed 在 IE 有 bug；Dialog 内表单用 ref 校验。`,
  },
  {
    topics: ['echarts', 'charts'],
    title: 'ECharts 常见坑与用法',
    version: 'echarts 5.x',
    body: `- 初始化：必须在容器有宽高后 init，否则图表空白；容器 display:none 后 init 也空白，等可见再 init 或 resize。
- 销毁：组件卸载时 dispose() 释放实例；复用容器会警告，先 dispose 再 init。
- 自适应：监听窗口 resize 调 chart.resize()；容器尺寸变化（如侧栏折叠）也要 resize。
- 数据更新：setOption(option) 默认 merge 合并；想全量替换用 setOption(option, true)（notMerge）。
- 渐变：linearGradient 需要 echarts.graphic.LinearGradient，不能直接写 css 字符串。
- 地图：china map 需要单独注册（echarts 5 不再内置）；geo/map 坐标数据要引入。
- 大数据量：sampling: 'lazy' 降低渲染；大数据集用 dataset 声明式。
- tooltip 格式化：formatter 可以是字符串模板或函数；markPoint/markLine 标点。
- 主题与颜色：颜色数组 palette 在 series.color 或全局 color 配置。
- 销毁与内存：SPA 路由切换时记得 dispose，防止内存泄漏。`,
  },
  {
    topics: ['webpack', 'vue-cli', 'vuecli'],
    title: 'webpack / vue-cli 配置要点',
    version: 'webpack 5 / vue-cli 5',
    body: `- vue.config.js：publicPath、outputDir、devServer.proxy、chainWebpack/configureWebpack。
- 路径别名：chainWebpack 里 config.resolve.alias.set('@', path.resolve(__dirname, 'src'))。
- 代理：devServer.proxy 的 '/api' → target，changeOrigin: true；配了代理后 axios baseURL 留空或同源。
- 环境变量：.env.development / .env.production，VUE_APP_ 前缀变量注入 process.env。
- 按需加载：路由懒加载 () => import('@/view/xxx.vue')；第三方库按需（element-ui babel-plugin-component）。
- 大文件：splitChunks 拆包；externals 把 vue/echarts 挂 CDN；compression-webpack-plugin 开 gzip。
- sass：vue-cli 5 + sass-loader 13，scss 全局变量用 additionalData 注入（prependData 旧版）。
- 构建慢：thread-loader / cache-loader；升级 node 版本（vue-cli 5 需要 node 12+）。`,
  },
  {
    topics: ['sass', 'scss', 'less'],
    title: 'Sass/Less 常见用法',
    version: 'sass (dart-sass) / less',
    body: `- 变量：$color 或 @color（less），推荐 css 自定义属性 :root { --x } + var(--x) 便于运行时切换主题。
- 嵌套：& 表示父选择器（&:hover、&__item BEM）。
- mixin：@mixin / @include（sass），.mixin()（less）；带参 mixin 做复用。
- 循环：@for / @each（sass）批量生成工具类。
- 深选择器：vue scoped 样式中改子组件样式用 ::v-deep（vue2）/ :deep()（vue3）；sass 里 /deep/ 已废弃。
- 模块化：@use 'xx' as *（dart-sass 替代 @import，避免重复引入）；less 用 @import (reference)。
- 函数：darken/lighten（sass）、darken（less）；颜色计算用 hsl。
- 单位换算：rem 方案用 postcss-pxtorem 或自己算（html font-size）。`,
  },
  {
    topics: ['axios', 'request', 'http'],
    title: 'axios 封装常见模式',
    version: 'axios 1.x',
    body: `- 实例：axios.create({ baseURL, timeout })，拦截器在实例上挂。
- 请求拦截：config.headers['Authorization'] = token；注意 token 存哪（localStorage/sessionStorage/cookie）。
- 响应拦截：统一解包 res.data；后端 code 约定（如 code===200 成功）统一判断；401 跳登录。
- 错误处理：拦截器 error 分支统一 Message.error(err.response?.data?.msg || err.message)。
- 取消请求：CancelToken / AbortController；路由切换时取消未完成请求防内存泄漏。
- 并发：Promise.all / axios.all；接口依赖用 async/await 或链式。
- 上传：FormData + headers['Content-Type'] 不手动设（浏览器自动带 boundary）。
- 下载：responseType: 'blob' + URL.createObjectURL；注意后端返回 json 错误时 blob 解析。
- 超时重试：axios-retry 或手动封装；轮询用 setInterval + 取消。`,
  },
  {
    topics: ['vue-router', 'router'],
    title: 'Vue Router 要点',
    version: 'vue-router 3 / 4',
    body: `- 版本对应：vue2 用 vue-router 3（new VueRouter），vue3 用 4（createRouter）。
- 懒加载：component: () => import('@/view/xx.vue')。
- 嵌套路由：children 相对路径（不带 /）渲染到父级 <router-view>；带 / 是绝对路径。
- 守卫：beforeEach 全局前置（登录校验、动态标题 document.title = to.meta.title）；beforeResolve 后置。
- 参数：$route.params / $route.query；watch $route 或 onBeforeRouteUpdate 响应参数变化（复用组件时）。
- 404：path: '*', redirect 或 component: NotFound；vue-router 4 用 pathMatch(.*)*。
- 重复跳转：NavigationDuplicated 错误要 catch；vue-router 4 返回 promise 自动。
- 动态路由：addRoute 动态添加（权限菜单场景）；移除用 removeRoute。
- 滚动行为：scrollBehavior 恢复位置。
- 路径大小写：vue-router 4 默认区分大小写（sensitive），history 模式需服务端配置。`,
  },
  {
    topics: ['vuex', 'pinia', 'store'],
    title: 'Vuex / Pinia 要点',
    version: 'vuex 3/4 · pinia 2',
    body: `- Vuex 3 配 Vue2，Vuex 4 配 Vue3；Pinia 是 Vue3 官方推荐（vue2 也可用 pinia 2）。
- 核心：state（数据）、getters（派生，可传参返回函数）、mutations（同步修改，commit）、actions（异步，dispatch）。
- 模块：modules 拆模块，namespaced: true 后访问 $store.state.a.b / commit('a/xx')。
- mapState/mapGetters/mapActions 映射到 computed/methods；setup 里用 useStore()。
- Pinia：defineStore 定义，setup 语法返回响应式；storeToRefs 解构保响应。
- 持久化：vuex-persistedstate / pinia-plugin-persistedstate；手动 localStorage 也可。
- 刷新丢状态：刷新后 state 重置，需要从接口重新拉或持久化。
- 不要在 mutation 里做异步；严格模式 strict 开发期检测非法修改。`,
  },
  {
    topics: ['element-plus', 'elementplus'],
    title: 'Element Plus (Vue 3) 差异',
    version: 'element-plus 2.x',
    body: `- 引入：完整引入 + css；按需用 unplugin-vue-components + unplugin-auto-import（自动按需，无需手动注册）。
- 与 element-ui 差异：el-dialog v-model（非 visible.sync）；size 属性改小写（small/default/large）；el-button icon 用 #icon slot 或直接放图标组件。
- 表格：el-table 用法基本一致；el-table-column 自定义列仍用 #default="scope"。
- 表单校验：rules 用法一致；FormInstance.validate 返回 Promise。
- 国际化：ElConfigProvider locale 切换；默认英文，需引入 zh-cn。
- 主题定制：css 变量 --el-color-primary 覆盖；scss 定制需用 element-plus/theme-chalk/src 编译。
- 消息：ElMessage/ElMessageBox 是函数式，直接 import 调用，无需 this。
- 注意：element-plus 需要 vue 3.2+；树组件 el-tree 的 node-key 必须设置。`,
  },
  {
    topics: ['react', 'hooks'],
    title: 'React 要点',
    version: 'react 18',
    body: `- 组件：函数组件 + hooks 为主；class 组件已不推荐（React 18 仍可用）。
- hooks 规则：只在顶层调用（不能放 if/循环）；依赖数组要完整，否则闭包过期（eslint exhaustive-deps）。
- useState：setState 异步批处理；对象更新要展开旧值；函数式更新 setCount(c => c+1)。
- useEffect：依赖空数组 = mount 一次；返回 cleanup 做清理（事件/定时器/订阅）；依赖变化触发清理+重跑。
- useMemo/useCallback：性能优化用，别滥用；useMemo 缓存计算结果，useCallback 缓存函数引用。
- useRef：.current 存可变值（不触发渲染）；ref 转发 forwardRef + useImperativeHandle。
- 派生状态：不需要 useState + useEffect 同步 props，渲染期间直接计算（或 key 重置）。
- 列表 key：稳定唯一 key（不要用 index 当 key，列表会错乱）。
- 性能：React.memo 浅比较 props；大列表用虚拟滚动（react-window）。
- 18：自动批处理、createRoot、并发特性（startTransition/useTransition）。`,
  },
]

/** Match entries against a free-text query (lowercased substring on topics/title/body). */
export function queryKb(query: string): KbEntry[] {
  const q = query.trim().toLowerCase()
  if (q === '') return []
  const direct = KB_ENTRIES.filter(e => e.topics.some(t => t === q || q.startsWith(t) || t.startsWith(q)))
  if (direct.length > 0) return direct
  const tokens = q.split(/[\s,，/]+/).filter(t => t.length > 0)
  const fuzzy = KB_ENTRIES.filter(e => {
    const haystack = (e.topics.join(' ') + ' ' + e.title + ' ' + e.body).toLowerCase()
    return tokens.some(t => haystack.includes(t))
  })
  return fuzzy.slice(0, 3)
}

/** List all topic keys for discoverability. */
export function listTopics(): string[] {
  const seen: string[] = []
  for (const e of KB_ENTRIES) {
    for (const t of e.topics) {
      if (!seen.includes(t)) seen.push(t)
    }
  }
  return seen
}
