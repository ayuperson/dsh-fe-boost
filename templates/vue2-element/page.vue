<template>
  <div class="__kebab__-page">
    <!-- TODO: 按项目实际需求补充搜索条件 -->
    <el-form :inline="true" :model="query" size="small">
      <el-form-item label="关键字">
        <el-input v-model="query.keyword" placeholder="请输入关键字" clearable @keyup.enter.native="handleSearch" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" @click="handleSearch">查询</el-button>
        <el-button type="success" icon="el-icon-plus" @click="openDialog()">新增</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column type="index" label="序号" width="60" align="center" />
      <!-- TODO: 按实际字段替换列 -->
      <el-table-column prop="name" label="名称" min-width="120" />
      <el-table-column label="操作" width="160" align="center">
        <template #default="scope">
          <el-button type="text" size="small" @click="openDialog(scope.row)">编辑</el-button>
          <el-button type="text" size="small" class="danger" @click="handleDelete(scope.row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-show="total > 0"
      background
      layout="total, prev, pager, next, sizes"
      :total="total"
      :current-page.sync="query.page"
      :page-size.sync="query.pageSize"
      :page-sizes="[10, 20, 50]"
      @current-change="fetchList"
      @size-change="handleSearch"
    />

    <__Pascal__Dialog ref="dialog" @saved="handleSearch" />
  </div>
</template>

<script>
import __Pascal__Dialog from './components/__Pascal__Dialog.vue'
import { delete__Pascal__, list__Pascal__ } from '@/api/__kebab__'

export default {
  name: '__Pascal__',
  components: { __Pascal__Dialog },
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      query: {
        page: 1,
        pageSize: 10,
        keyword: ''
      }
    }
  },
  created() {
    this.fetchList()
  },
  methods: {
    async fetchList() {
      this.loading = true
      try {
        const res = await list__Pascal__(this.query)
        this.list = res.data?.rows ?? res.data?.list ?? []
        this.total = res.data?.total ?? 0
      } finally {
        this.loading = false
      }
    },
    handleSearch() {
      this.query.page = 1
      this.fetchList()
    },
    openDialog(row) {
      this.$refs.dialog.open(row)
    },
    handleDelete(row) {
      this.$confirm(`确定删除「${row.name ?? row.id}」吗？`, '提示', { type: 'warning' })
        .then(async () => {
          await delete__Pascal__(row.id)
          this.$message.success('删除成功')
          this.handleSearch()
        })
        .catch(() => {})
    }
  }
}
</script>

<style lang="scss" scoped>
.__kebab__-page {
  .danger {
    color: #f56c6c;
  }
}
</style>
