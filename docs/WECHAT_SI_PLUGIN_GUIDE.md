# 微信同声传译插件使用指南

## 插件介绍

**微信同声传译（WechatSI）** 是微信官方提供的免费语音识别插件，支持：
- ✅ 实时语音识别（边录边识别）
- ✅ 支持中英文识别
- ✅ 完全免费，无需申请密钥
- ✅ 无需 access_token
- ✅ 识别准确率高

插件信息：
- **插件 AppID**: `wx069ba97219f66d99`
- **版本**: `0.3.5`
- **提供方**: 微信官方

## 配置步骤

### 第一步：在 manifest.json 中配置插件

已完成配置：

```json
"mp-weixin": {
  "plugins": {
    "WechatSI": {
      "version": "0.3.5",
      "provider": "wx069ba97219f66d99"
    }
  }
}
```

### 第二步：在页面中引入插件

已在 `assistant.uvue` 中实现：

```typescript
// 引入插件
const plugin = requirePlugin("WechatSI")

// 获取语音识别管理器
const recognitionManager = plugin.getRecordRecognitionManager()
```

## 使用方法

### 初始化

```typescript
const initRecognitionPlugin = () => {
  // 引入插件
  plugin = requirePlugin("WechatSI")
  
  // 获取识别管理器
  recognitionManager = plugin.getRecordRecognitionManager()
  
  // 监听识别开始
  recognitionManager.onStart = (res) => {
    console.log('开始识别')
  }
  
  // 监听识别中（实时结果）
  recognitionManager.onRecognize = (res) => {
    console.log('实时结果:', res.result)
  }
  
  // 监听识别结束
  recognitionManager.onStop = (res) => {
    console.log('最终结果:', res.result)
  }
  
  // 监听错误
  recognitionManager.onError = (res) => {
    console.error('识别错误:', res)
  }
}
```

### 开始识别

```typescript
recognitionManager.start({
  duration: 60000,  // 最长识别时长（毫秒）
  lang: 'zh_CN'     // 语言：zh_CN 中文，en_US 英文
})
```

### 停止识别

```typescript
recognitionManager.stop()
// 会触发 onStop 回调，返回识别结果
```

## 事件监听

### onStart - 识别开始

```typescript
recognitionManager.onStart = (res) => {
  console.log('识别已开始')
}
```

### onRecognize - 实时识别结果（可选）

边录音边返回识别结果，可用于实时字幕显示：

```typescript
recognitionManager.onRecognize = (res) => {
  console.log('实时识别:', res.result)
  // 可以实时显示在界面上
}
```

### onStop - 识别结束

返回最终识别结果：

```typescript
recognitionManager.onStop = (res) => {
  console.log('最终结果:', res.result)
  // res.result 就是识别出的文字
}
```

### onError - 识别错误

```typescript
recognitionManager.onError = (res) => {
  console.error('错误:', res)
  // 处理错误情况
}
```

## 完整流程示例

```typescript
// 1. 初始化（onMounted）
const plugin = requirePlugin("WechatSI")
const manager = plugin.getRecordRecognitionManager()

// 2. 设置回调
manager.onStop = (res) => {
  console.log('识别结果:', res.result)
  // 处理识别结果
}

// 3. 按下按钮时开始
const onPressStart = () => {
  manager.start({
    duration: 60000,
    lang: 'zh_CN'
  })
}

// 4. 松开按钮时停止
const onPressEnd = () => {
  manager.stop() // 会触发 onStop
}
```

## 支持的语言

| 语言 | 参数值 |
|------|--------|
| 简体中文 | zh_CN |
| 繁体中文 | zh_TW |
| 英文 | en_US |
| 日语 | ja_JP |
| 韩语 | ko_KR |
| 西班牙语 | es_ES |
| 法语 | fr_FR |
| 德语 | de_DE |

使用示例：

```typescript
// 中文识别
manager.start({ duration: 60000, lang: 'zh_CN' })

// 英文识别
manager.start({ duration: 60000, lang: 'en_US' })
```

## 调试输出

当前代码已添加详细日志：

```
=== 开始录音识别 ===
✅ 语音识别开始
识别中... 今天
识别中... 今天中午
识别中... 今天中午在星巴克
========================================
✅ 语音识别完成
识别结果: 今天中午在星巴克花了38块钱
========================================
```

## 常见问题

### 1. 插件未初始化

**错误信息：**
```
Error: WechatSI is not defined
```

**解决方法：**
- 检查 manifest.json 配置
- 重新编译项目
- 在微信开发者工具中清除缓存

### 2. 权限未授权

**错误信息：**
```
fail auth deny
```

**解决方法：**
- 引导用户授权录音权限
- 检查 manifest.json 的 permission 配置

### 3. 识别结果为空

**可能原因：**
- 录音时间过短（小于 1 秒）
- 环境噪音太大
- 没有说话内容

**解决方法：**
```typescript
recognitionManager.onStop = (res) => {
  if (!res.result || res.result.trim() === '') {
    uni.showToast({
      title: '未识别到内容，请重试',
      icon: 'none'
    })
    return
  }
  // 处理识别结果
}
```

### 4. 网络错误

**错误信息：**
```
fail network error
```

**解决方法：**
- 检查网络连接
- 检查 manifest.json 的 urlCheck 配置
- 提供降级方案（模拟数据）

## 优势对比

| 方案 | 免费额度 | 准确率 | 延迟 | 接入难度 |
|------|---------|--------|------|---------|
| 微信同声传译插件 | ✅ 无限制 | ⭐⭐⭐⭐⭐ | 极低 | ⭐ |
| 阿里云语音识别 | 2小时/月 | ⭐⭐⭐⭐⭐ | 低 | ⭐⭐⭐ |
| 百度语音识别 | 5万次/日 | ⭐⭐⭐⭐ | 中 | ⭐⭐⭐ |
| 科大讯飞 | 500次/日 | ⭐⭐⭐⭐⭐ | 低 | ⭐⭐⭐ |

## 项目集成状态

### ✅ 已完成
1. manifest.json 配置插件
2. 初始化识别管理器
3. 实现开始/停止录音识别
4. 添加事件监听和回调
5. 添加详细调试日志
6. 实现降级方案（模拟数据）

### 📝 使用说明
1. 在微信开发者工具中打开项目
2. 进入"喵语助手"页面
3. 点击"按住说话"按钮
4. 说话后松开按钮
5. 查看控制台输出识别结果
6. 识别结果会自动进行 AI 分析

### 🎯 测试建议

测试以下场景：

1. **基础测试**
   - "今天中午花了25块"
   - "打车15元"
   - "买水果30块钱"

2. **复杂场景**
   - "早上在星巴克买了一杯咖啡38块"
   - "地铁卡充值100元"
   - "超市买菜花了65块5毛"

3. **边界测试**
   - 录音时间小于1秒
   - 环境噪音大
   - 网络断开

## 实时字幕功能（可选）

如果需要显示实时识别结果，可以这样实现：

```typescript
const realtimeText = ref('')

recognitionManager.onRecognize = (res) => {
  realtimeText.value = res.result
}
```

在模板中显示：

```vue
<view class="realtime-subtitle" v-if="isRecording && realtimeText">
  <text>{{ realtimeText }}</text>
</view>
```

## 注意事项

1. **插件仅在微信小程序环境可用**
   - 其他平台需要使用云函数方案
   - 代码已添加平台判断

2. **识别需要网络连接**
   - 离线状态无法识别
   - 建议提供网络检查

3. **录音权限**
   - 首次使用需要用户授权
   - 已在 manifest.json 配置权限声明

4. **识别准确率**
   - 建议在安静环境下使用
   - 说话清晰、语速适中
   - 普通话识别率最高

## 相关文档

- [微信同声传译插件官方文档](https://developers.weixin.qq.com/miniprogram/dev/extended/service-market/speech/getRecordRecognitionManager.html)
- [uni-app 插件使用](https://uniapp.dcloud.net.cn/tutorial/mp-weixin-plugin.html)
- [语音识别管理器 API](https://developers.weixin.qq.com/miniprogram/dev/api/media/record/RecordRecognitionManager.html)

## 更新日志

### v1.0.0 - 2026-06-10
- ✅ 配置微信同声传译插件
- ✅ 实现语音识别功能
- ✅ 添加详细调试日志
- ✅ 实现降级方案
- ✅ 编写完整文档
