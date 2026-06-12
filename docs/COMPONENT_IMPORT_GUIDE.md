# 组件导入方式说明

## ✅ 已修复的问题

### 错误信息
```
Error: components/custom-tabbar.js 已被代码依赖分析忽略，无法被其他模块引用
```

### 原因
uni-app x 项目中,直接使用 `import` 导入组件会导致编译错误。

### 解决方案
使用 **easycom** 自动导入组件。

---

## 📦 easycom 自动导入

### 什么是 easycom?
easycom 是 uni-app 提供的组件自动导入机制,符合规则的组件无需手动 import 即可使用。

### 配置 (pages.json)
```json
{
  "easycom": {
    "autoscan": true,
    "custom": {
      "^custom-(.*)": "@/components/custom-$1.uvue",
      "^add-(.*)": "@/components/add-$1.uvue"
    }
  }
}
```

### 规则说明
- `^custom-(.*)` - 匹配 `custom-` 开头的组件
- `@/components/custom-$1.uvue` - 对应的文件路径

### 支持的组件
- ✅ `custom-tabbar` → `components/custom-tabbar.uvue`
- ✅ `add-transaction-modal` → `components/add-transaction-modal.uvue`

---

## 💡 使用方法

### ❌ 错误方式 (不要这样做)
```vue
<script setup lang="uts">
import CustomTabbar from '@/components/custom-tabbar.uvue'  // ❌ 错误
import AddTransactionModal from '@/components/add-transaction-modal.uvue'  // ❌ 错误
</script>

<template>
  <CustomTabbar />
  <AddTransactionModal />
</template>
```

### ✅ 正确方式 (推荐)
```vue
<script setup lang="uts">
// 无需 import,组件会自动导入
</script>

<template>
  <!-- 直接使用,首字母小写,使用短横线连接 -->
  <custom-tabbar current="index" />
  <add-transaction-modal :show="true" />
</template>
```

---

## 🎯 项目中的组件使用

### 1. custom-tabbar (底部导航栏)
**文件位置:** `components/custom-tabbar.uvue`

**使用示例:**
```vue
<template>
  <view class="page">
    <!-- 页面内容 -->
    
    <!-- 底部导航栏 -->
    <custom-tabbar current="index" />
  </view>
</template>

<script setup lang="uts">
// 无需 import
</script>
```

**Props:**
- `current` (String) - 当前激活的页面: index/assistant/statistics/profile

### 2. add-transaction-modal (添加交易弹窗)
**文件位置:** `components/add-transaction-modal.uvue`

**使用示例:**
```vue
<template>
  <view class="page">
    <!-- 触发按钮 -->
    <button @tap="showModal = true">添加账单</button>
    
    <!-- 弹窗组件 -->
    <add-transaction-modal 
      :show="showModal"
      @close="showModal = false"
      @submit="handleSubmit"
    />
  </view>
</template>

<script setup lang="uts">
import { ref } from 'vue'

const showModal = ref(false)

const handleSubmit = (data: any) => {
  console.log('提交的数据:', data)
}
</script>
```

**Props:**
- `show` (Boolean) - 是否显示弹窗

**Events:**
- `@close` - 关闭弹窗时触发
- `@submit` - 提交数据时触发,参数为表单数据

---

## 📝 添加新组件的步骤

### 步骤1: 创建组件文件
在 `components/` 目录下创建组件:
```
components/
  └── my-component.uvue
```

### 步骤2: 编写组件代码
```vue
<template>
  <view class="my-component">
    <text>我的组件</text>
  </view>
</template>

<script setup lang="uts">
// 组件逻辑
</script>

<style>
.my-component {
  /* 样式 */
}
</style>
```

### 步骤3: 配置 easycom (如果需要)
如果组件名称不符合现有规则,在 `pages.json` 中添加:
```json
{
  "easycom": {
    "custom": {
      "^my-(.*)": "@/components/my-$1.uvue"
    }
  }
}
```

### 步骤4: 直接使用
```vue
<template>
  <my-component />
</template>
```

---

## 🔧 常见问题

### Q1: 为什么不能直接 import?
**A:** uni-app x 对组件导入有特殊要求,使用 easycom 可以避免很多编译问题。

### Q2: 组件名称规则?
**A:** 
- 文件名使用 kebab-case: `custom-tabbar.uvue`
- 使用时也用 kebab-case: `<custom-tabbar />`
- 不要使用 PascalCase: `<CustomTabbar />`

### Q3: 如何判断组件是否自动导入成功?
**A:** 
1. 检查 pages.json 中的 easycom 配置
2. 运行项目,如果没有报错说明成功
3. 查看编译后的代码中是否包含组件

### Q4: easycom 支持哪些文件?
**A:** 
- ✅ .uvue 文件
- ✅ .vue 文件
- ❌ .js 文件 (不是组件)

### Q5: 可以在 js 文件中导入吗?
**A:** 
- easycom 只适用于组件(.uvue/.vue)
- 工具类(.js)仍然使用 import 导入
- API 封装使用 import: `import { api } from '@/utils/api.js'`

---

## 📚 参考规则

### 命名规范
```
组件文件名          使用方式
custom-tabbar      <custom-tabbar />
add-transaction    <add-transaction-modal />
my-component       <my-component />
```

### easycom 配置规范
```json
{
  "easycom": {
    "autoscan": true,  // 自动扫描 components 目录
    "custom": {
      // 正则匹配规则 → 文件路径
      "^组件前缀-(.*)": "@/components/组件前缀-$1.uvue"
    }
  }
}
```

---

## ✅ 总结

**现在项目中的组件导入方式:**
1. ✅ 所有组件使用 easycom 自动导入
2. ✅ 无需手动 import 组件
3. ✅ 直接在 template 中使用
4. ✅ 使用 kebab-case 命名

**修改后的文件:**
- ✅ pages.json - 添加 easycom 配置
- ✅ pages/index/index.uvue - 移除 import
- ✅ pages/statistics/statistics.uvue - 移除 import
- ✅ pages/assistant/assistant.uvue - 移除 import
- ✅ pages/profile/profile.uvue - 移除 import

**现在项目应该可以正常运行了! 🎉**
