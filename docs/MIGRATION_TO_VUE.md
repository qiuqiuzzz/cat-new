# 从 uni-app x 迁移到传统 uni-app 指南

## 为什么要迁移？

- ✅ 支持微信小程序插件（语音识别）
- ✅ 生态更成熟，库更丰富
- ✅ 文档和社区支持更完善
- ✅ 兼容性更好

## 迁移步骤

### 第一步：文件扩展名修改

将所有 `.uvue` 文件改为 `.vue` 文件：

```bash
# 在项目根目录执行
# pages
mv pages/index/index.uvue pages/index/index.vue
mv pages/assistant/assistant.uvue pages/assistant/assistant.vue
mv pages/statistics/statistics.uvue pages/statistics/statistics.vue
mv pages/profile/profile.uvue pages/profile/profile.vue

# components
mv components/add-transaction-modal.uvue components/add-transaction-modal.vue
mv components/custom-tabbar.uvue components/custom-tabbar.vue
```

### 第二步：语法调整

#### 1. Script 标签语法

**uni-app x (旧)：**
```typescript
<script setup lang="uts">
import { ref, onMounted } from 'vue'

let recorderManager: any = null
const statusBarHeight = ref(0)
</script>
```

**传统 uni-app (新)：**
```vue
<script>
export default {
  data() {
    return {
      recorderManager: null,
      statusBarHeight: 0
    }
  },
  onMounted() {
    // 初始化
  }
}
</script>
```

或使用 Composition API (推荐)：
```vue
<script setup>
import { ref, onMounted } from 'vue'

const recorderManager = ref(null)
const statusBarHeight = ref(0)
</script>
```

#### 2. 类型注解移除

**uni-app x (旧)：**
```typescript
const currentYear = ref(2026)
const getUserName = (id: number): string => {
  return 'User'
}
```

**传统 uni-app (新)：**
```javascript
const currentYear = ref(2026)
const getUserName = (id) => {
  return 'User'
}
```

#### 3. 样式单位

保持不变，rpx 单位两者都支持。

### 第三步：修改 manifest.json

确保配置正确的 Vue 版本和插件：

```json
{
  "vueVersion": "3",
  "mp-weixin": {
    "appid": "",
    "setting": {
      "urlCheck": false
    },
    "permission": {
      "scope.record": {
        "desc": "用于语音记账功能"
      }
    },
    "plugins": {
      "WechatSI": {
        "version": "0.3.5",
        "provider": "wx069ba97219f66d99"
      }
    }
  }
}
```

### 第四步：更新 pages.json

将 `.uvue` 改为 `.vue`：

```json
{
  "pages": [
    {
      "path": "pages/index/index",
      "style": {
        "navigationBarTitleText": "首页"
      }
    },
    {
      "path": "pages/assistant/assistant",
      "style": {
        "navigationBarTitleText": "喵语助手"
      }
    }
  ]
}
```

## 关键文件迁移示例

### assistant.vue 完整示例

我会创建一个新的 `assistant.vue` 文件作为参考。

## 迁移后的优势

1. ✅ **支持微信插件** - 可以直接使用语音识别
2. ✅ **更多第三方库** - npm 生态完整支持
3. ✅ **更好的工具** - 调试工具更完善
4. ✅ **社区支持** - 问题更容易找到答案

## 注意事项

1. **不要混用**：项目中不能同时存在 .vue 和 .uvue
2. **重新编译**：迁移后需要完全重新编译
3. **测试充分**：每个页面都要测试
4. **备份代码**：迁移前务必备份或提交 git

## 迁移检查清单

- [ ] 所有 .uvue 改为 .vue
- [ ] 移除 TypeScript 类型注解
- [ ] 更新 pages.json
- [ ] 检查 manifest.json
- [ ] 删除 .uvue 相关缓存
- [ ] 重新编译项目
- [ ] 测试所有页面功能
- [ ] 测试语音识别插件

## 后续步骤

迁移完成后，参考 `WECHAT_SI_PLUGIN_GUIDE.md` 实现语音识别功能。
