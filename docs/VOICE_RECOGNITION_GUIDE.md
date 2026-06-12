# 语音识别功能开发指南

## 功能概述

喵语助手页面集成了微信原生的语音识别功能，实现语音记账。

## 技术方案对比

### 方案1：云函数 + 语音识别服务（⭐ 推荐）

**优点：**
- ✅ 无需处理 access_token
- ✅ 安全性高，密钥不暴露在前端
- ✅ 可以使用多种语音识别服务
- ✅ 便于维护和扩展

**实现步骤：**

1. 创建云函数 `voiceRecognition`（已创建）
2. 在云函数中调用语音识别服务
3. 前端调用云函数

```typescript
// 前端调用
uniCloud.callFunction({
  name: 'voiceRecognition',
  data: {
    fileID: tempFilePath
  },
  success: (res) => {
    console.log('识别结果:', res.result.data.result)
  }
})
```

**可选的语音识别服务：**

1. **阿里云智能语音** (uniCloud-aliyun 推荐)
   - 官网：https://www.aliyun.com/product/nls
   - 价格：每月免费 2 小时
   - 准确率高

2. **科大讯飞**
   - 官网：https://www.xfyun.cn/
   - 价格：每日免费 500 次
   - 中文识别准确

3. **百度语音识别**
   - 官网：https://ai.baidu.com/tech/speech
   - 价格：每日免费 50000 次
   - 接入简单

### 方案2：微信 access_token（不推荐，仅供了解）

**缺点：**
- ❌ 需要服务器端支持
- ❌ access_token 有效期 2 小时，需定时刷新
- ❌ 安全风险高
- ❌ 实现复杂

**获取流程：**

```
1. 获取 AppID 和 AppSecret（微信公众平台）
   ↓
2. 调用接口获取 access_token
   GET https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=APPID&secret=APPSECRET
   ↓
3. 返回 access_token（有效期 7200 秒）
   {
     "access_token": "xxx",
     "expires_in": 7200
   }
   ↓
4. 使用 access_token 调用语音识别
   ↓
5. 2小时后 access_token 失效，需重新获取
```

**为什么不推荐：**
1. AppSecret 不能暴露在前端代码中
2. 需要后端服务器管理 token 的刷新
3. 增加系统复杂度
4. 微信官方建议使用云开发

### 方案3：微信小程序插件（简单但有限制）

**特点：**
- ✅ 无需 access_token
- ⚠️ 功能有限
- ⚠️ 依赖微信官方插件

**使用方法：**

在 `manifest.json` 中配置插件：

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

前端调用：

```javascript
const plugin = requirePlugin("WechatSI")
const manager = plugin.getRecordRecognitionManager()

manager.onRecognize = (res) => {
  console.log('识别结果:', res.result)
}
```

## 推荐实现方案（云函数 + 阿里云语音识别）

### 第一步：配置阿里云语音服务

1. 登录阿里云控制台
2. 开通智能语音服务
3. 获取 AccessKey ID 和 AccessKey Secret
4. 在 uniCloud 控制台配置密钥（环境变量）

### 第二步：更新云函数

```javascript
// voiceRecognition/index.js
'use strict';

const Core = require('@alicloud/pop-core');

exports.main = async (event, context) => {
  const { fileID } = event;
  
  // 从环境变量获取密钥（安全）
  const accessKeyId = process.env.ALI_ACCESS_KEY_ID;
  const accessKeySecret = process.env.ALI_ACCESS_KEY_SECRET;
  
  const client = new Core({
    accessKeyId: accessKeyId,
    accessKeySecret: accessKeySecret,
    endpoint: 'https://nls-meta.cn-shanghai.aliyuncs.com',
    apiVersion: '2019-02-28'
  });
  
  try {
    // 下载语音文件
    const fileContent = await uniCloud.downloadFile({
      fileID: fileID
    });
    
    // 调用阿里云语音识别
    const result = await client.request('RecognizeVoice', {
      AudioContent: fileContent.toString('base64'),
      Format: 'mp3'
    }, {
      method: 'POST'
    });
    
    return {
      code: 200,
      message: 'success',
      data: {
        result: result.Data,
        duration: result.Duration
      }
    };
    
  } catch (err) {
    console.error('识别失败:', err);
    return {
      code: 500,
      message: err.message,
      data: null
    };
  }
};
```

### 第三步：安装依赖

在云函数目录执行：

```bash
npm install @alicloud/pop-core
```

### 第四步：前端调用

```typescript
const recognizeVoice = (filePath: string) => {
  uni.showLoading({ title: '识别中...' })
  
  // 调用云函数
  uniCloud.callFunction({
    name: 'voiceRecognition',
    data: {
      fileID: filePath
    },
    success: (res) => {
      uni.hideLoading()
      
      if (res.result.code === 200) {
        const recognizedText = res.result.data.result
        console.log('✅ 识别结果:', recognizedText)
        
        voiceText.value = recognizedText
        analyzeVoiceText(recognizedText)
      } else {
        console.error('识别失败:', res.result.message)
        handleRecognitionFallback(filePath)
      }
    },
    fail: (err) => {
      uni.hideLoading()
      console.error('调用失败:', err)
      handleRecognitionFallback(filePath)
    }
  })
}
```

## 当前项目状态

### ✅ 已完成
- 录音功能
- 录音权限配置
- 调试日志输出
- 模拟数据降级方案

### ⏳ 待完成
- 配置云开发
- 接入语音识别服务（推荐阿里云）
- 更新前端调用云函数

## 快速开始（开发阶段）

当前代码使用**模拟数据**，可以直接测试：

1. 按住"按住说话"按钮
2. 松开后自动返回模拟识别结果
3. 查看控制台日志输出

**模拟数据：**"今天中午在星巴克花了38块钱"

## 成本对比

| 方案 | 免费额度 | 超出后价格 | 推荐指数 |
|------|---------|-----------|---------|
| 阿里云语音 | 2小时/月 | ¥0.08/分钟 | ⭐⭐⭐⭐⭐ |
| 科大讯飞 | 500次/日 | ¥0.0015/次 | ⭐⭐⭐⭐ |
| 百度AI | 50000次/日 | ¥0.0005/次 | ⭐⭐⭐⭐⭐ |
| 微信access_token | 免费 | 免费 | ⭐⭐ |

## 总结

### 最佳实践

1. **开发阶段**：使用模拟数据（当前方案）
2. **测试阶段**：接入云函数 + 免费语音服务
3. **生产阶段**：根据使用量选择服务商

### 注意事项

已在 `manifest.json` 中配置：

```json
"mp-weixin": {
  "permission": {
    "scope.record": {
      "desc": "你的录音权限申请描述，用于语音记账功能"
    }
  },
  "requiredPrivateInfos": [
    "getRecorderManager"
  ]
}
```

### 2. 录音实现

使用 `uni.getRecorderManager()` 获取录音管理器：

```typescript
// 初始化录音管理器
recorderManager = uni.getRecorderManager()

// 开始录音
recorderManager.start({
  duration: 60000,      // 最长录音时间 60秒
  sampleRate: 16000,    // 采样率
  numberOfChannels: 1,  // 录音通道数
  encodeBitRate: 96000, // 编码码率
  format: 'mp3'         // 音频格式
})

// 停止录音
recorderManager.stop()
```

### 3. 语音识别

**方案A：微信云开发（推荐）**
使用微信云开发的语音识别能力，免费且稳定：

```typescript
wx.cloud.callFunction({
  name: 'voiceRecognition',
  data: {
    fileID: tempFilePath
  }
})
```

**方案B：微信开放接口**
使用微信开放平台的语音识别接口（需要 access_token）

**当前实现：降级方案**
- 首先尝试调用微信 API
- 失败时使用模拟数据作为降级方案
- 方便本地开发和调试

## 调试方法

### Console 输出

代码中已添加详细的 console 日志：

```typescript
console.log('=== 开始录音 ===')
console.log('录音文件路径:', tempFilePath)
console.log('录音时长:', duration, 'ms')
console.log('✅ 识别结果:', recognizedText)
```

### 识别结果打印

语音转文字后会在控制台打印：

```
========================================
语音转文字结果:
今天中午在星巴克花了38块钱
========================================
```

### 调试步骤

1. 打开微信开发者工具
2. 点开 Console 面板
3. 点击"按住说话"按钮
4. 松开后查看控制台输出：
   - 录音开始日志
   - 录音文件路径
   - 识别结果
   - AI 分析过程

## 事件监听

录音管理器事件：

| 事件 | 说明 | 回调参数 |
|------|------|---------|
| onStart | 录音开始 | - |
| onStop | 录音结束 | {tempFilePath, duration} |
| onError | 录音错误 | {errMsg} |

## 完整流程

```
用户按下按钮
  ↓
请求录音权限（首次）
  ↓
开始录音（onStart）
  ↓
用户松开按钮
  ↓
停止录音（onStop）
  ↓
获取录音文件路径
  ↓
调用语音识别 API
  ↓
返回文字结果
  ↓
打印到控制台（调试）
  ↓
AI 分析文字内容
  ↓
展示结果卡片
```

## 错误处理

### 常见错误

1. **权限未授权**
   - 错误信息: `fail auth deny`
   - 解决方法: 引导用户到设置页面授权

2. **录音时间过短**
   - 错误信息: `duration too short`
   - 解决方法: 提示用户录音时间至少 1 秒

3. **识别失败**
   - 自动降级到模拟数据
   - 显示"使用模拟数据（调试模式）"提示

## 下一步优化

1. ✅ 实现真实录音功能
2. ✅ 添加调试日志
3. ⏳ 集成微信云开发语音识别
4. ⏳ 完善错误提示和重试机制
5. ⏳ 优化 AI 分析算法
6. ⏳ 添加录音动画效果

## 测试建议

### 测试用例

测试不同的语音输入：

1. **基础测试**
   - "今天午餐花了 25 块"
   - "打车花了 15 元"
   - "买水果 30 块钱"

2. **场景测试**
   - "星巴克咖啡 38 元"
   - "地铁卡充值 100 块"
   - "买了一件衣服 199"

3. **时间测试**
   - "昨天晚上吃饭花了 80"
   - "今天早上买早餐 10 块"
   - "中午点外卖 35"

4. **收入测试**
   - "今天收入 500 块"
   - "工资到账 8000"

## 注意事项

1. 微信开发者工具需要开启录音权限
2. 真机测试需要用户授权
3. 语音识别需要网络连接
4. 建议录音时间 1-10 秒为佳
5. 环境噪音会影响识别准确率

## 参考文档

- [uni-app 录音管理器](https://uniapp.dcloud.net.cn/api/media/record-manager.html)
- [微信小程序录音 API](https://developers.weixin.qq.com/miniprogram/dev/api/media/recorder/RecorderManager.html)
- [微信云开发语音识别](https://developers.weixin.qq.com/miniprogram/dev/wxcloud/guide/functions/voice.html)
