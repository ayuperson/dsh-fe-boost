<template>
  <el-dialog
    :title="form.id ? '编辑' : '新增'"
    :visible.sync="visible"
    width="560px"
    destroy-on-close
    @closed="resetForm"
  >
    <el-form ref="form" :model="form" :rules="rules" label-width="90px">
      <!-- TODO: 按实际字段补充表单项 -->
      <el-form-item label="名称" prop="name">
        <el-input v-model="form.name" placeholder="请输入名称" clearable />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script>
import { add__Pascal__, update__Pascal__ } from '@/api/__kebab__'

const defaultForm = {
  id: undefined,
  name: ''
}

export default {
  name: '__Pascal__Dialog',
  data() {
    return {
      visible: false,
      submitting: false,
      form: { ...defaultForm },
      rules: {
        name: [{ required: true, message: '请输入名称', trigger: 'blur' }]
      }
    }
  },
  methods: {
    open(row) {
      this.form = row ? { ...defaultForm, ...row } : { ...defaultForm }
      this.visible = true
      this.$nextTick(() => this.$refs.form?.clearValidate())
    },
    resetForm() {
      this.form = { ...defaultForm }
    },
    handleSubmit() {
      this.$refs.form.validate(async valid => {
        if (!valid) return
        this.submitting = true
        try {
          if (this.form.id) {
            await update__Pascal__(this.form)
          } else {
            await add__Pascal__(this.form)
          }
          this.$message.success('保存成功')
          this.visible = false
          this.$emit('saved')
        } finally {
          this.submitting = false
        }
      })
    }
  }
}
</script>
