# uni-app x 限制说明

## 问题：识别管理器未初始化

### 原因分析

**uni-app x (uvue) 当前不支持微信小程序插件系统**

uni-app x 是 DCloud 推出的新一代跨平台框架，使用 uts 语言开发。与传统的 uni-app (vue) 相比，有以下差异：

| 特性 | uni-app (vue) | uni-app x (uvue) |
|------|---------------|------------------|
| 语言 | JavaScript/TypeScript | UTS (类 TypeScript) |
| 小程序插件 | ✅ 支持 | ❌ 暂不支持 |
| requirePlugin | ✅ 可用 | ❌ 不可用 |
| 云函数 | ✅ 支持 | ✅ 支持 |
| 原生API | 部分支持 | 更好支持 |

### 报错信息

```
⚠️ 识别管理器未初始化，使用降级方案
```

这是因为代码中尝试使用 `requirePlugin("WechatSI")`，但 uni-app x 不支持该 API。

## 解决方案

### 方案1：使用云函数 + 语音识别服务（✅ 推荐）

这是当前项目采用的方案，也是最适合 uni-app x 的方案。

**实现流程：**

```
1. 前端录音
   ↓
2. 获取录音文件路径
   ↓
3. 上传到云存储（或直接传给云函数）
   ↓
4. 调用云函数
   ↓
5. 云函数调用语音识别服务（阿里云/百度/讯飞）
   ↓
6. 返回识别结果
   ↓
7. 前端显示和处理
```

**优点：**
- ✅ uni-app x 完全支持
- ✅ 跨平台（微信、支付宝、App都能用）
- ✅ 安全（密钥在服务端）
- ✅ 灵活（可选多种服务商）
- ✅ 可控（自己管理逻辑）

**代码示例：**

```typescript
// 前端
recorderManager.onStop((res) => {
  const { tempFilePath } = res
  
  // 调用云函数
  uniCloud.callFunction({
    name: 'voiceRecognition',
    data: {
      fileID: tempFilePath
    },
    success: (result) => {
      console.log('识别结果:', result.data.text)
    }
  })
})
```

```javascript
// 云函数
exports.main = async (event) => {
  const { fileID } = event
  
  // 调用百度语音识别 API
  const result = await baiduASR(fileID)
  
  return {
    code: 200,
    data: {
      text: result.text
    }
  }
}
```

### 方案2：等待官方支持（⏳ 未来）

DCloud 团队可能会在未来版本中支持小程序插件，但目前没有明确的时间表。

**关注渠道：**
- [uni-app x 官方文档](https://uniapp.dcloud.net.cn/uni-app-x/)
- [DCloud 社区](https://ask.dcloud.net.cn/)
- [GitHub Issues](https://github.com/dcloudio/uni-app)

### 方案3：降级到传统 uni-app（不推荐）

如果必须使用插件，可以考虑：
1. 将 `.uvue` 改为 `.vue`
2. 使用 JavaScript 而非 UTS
3. 但会失去 uni-app x 的性能优势

## 当前项目实现

### ✅ 已完成

1. **录音功能**
   - 使用 `uni.getRecorderManager()`
   - 完全支持 uni-app x
   - 可正常录音并获取文件

2. **云函数准备**
   - 已创建 `voiceRecognition` 云函数
   - 支持接入多种识别服务
   - 待配置具体服务商

3. **降级方案**
   - 开发阶段使用模拟数据
   - 可以测试完整业务流程
   - 不影响其他功能开发

4. **代码适配**
   - 移除了插件相关代码
   - 改用云函数调用
   - 保留了详细日志

### ⏳ 待完成

1. **配置语音识别服务**
   - 推荐百度 AI（免费 5万次/天）
   - 或阿里云（免费 2小时/月）
   - 参考 `docs/VOICE_RECOGNITION_GUIDE.md`

2. **上传云函数**
   - 在 HBuilderX 中右键云函数目录
   - 选择"上传部署"
   - 或使用云端一体化开发

3. **测试真实识别**
   - 配置完成后即可测试
   - 前端代码无需修改

## 推荐语音识别服务

### 百度智能云（🌟 推荐）

**理由：**
- 免费额度最高：5万次/天
- 接入最简单
- 中文识别准确率高
- 官方文档完善

**接入步骤：**

1. 注册[百度智能云](https://cloud.baidu.com/)
2. 开通语音识别服务
3. 获取 API Key 和 Secret Key
4. 在云函数中调用

**示例代码：**

```javascript
// 云函数
const AipSpeechClient = require("baidu-aip-sdk").speech

exports.main = async (event) => {
  const { fileID } = event
  
  // 配置
  const APP_ID = process.env.BAIDU_APP_ID
  const API_KEY = process.env.BAIDU_API_KEY
  const SECRET_KEY = process.env.BAIDU_SECRET_KEY
  
  const client = new AipSpeechClient(APP_ID, API_KEY, SECRET_KEY)
  
  // 下载录音文件
  const fileBuffer = await uniCloud.downloadFile({
    fileID: fileID
  })
  
  // 识别
  const result = await client.recognize(fileBuffer, 'mp3', 16000)
  
  if (result.err_no === 0) {
    return {
      code: 200,
      data: {
        text: result.result[0]
      }
    }
  } else {
    return {
      code: 500,
      message: result.err_msg
    }
  }
}
```

### 阿里云

**理由：**
- 免费 2小时/月
- 准确率高
- 企业级稳定性

**价格：** ¥0.08/分钟（超出后）

### 科大讯飞

**理由：**
- 中文识别领先
- 支持方言
- 实时性好

**价格：** 免费 500次/天

## 开发建议

### 当前阶段（开发/测试）

使用**模拟数据**：
- ✅ 不需要配置服务
- ✅ 可以测试完整流程
- ✅ 快速迭代功能
- ✅ 前端 UI 和交互开发

### 准备上线（生产环境）

配置**云函数 + 百度AI**：
- 注册百度账号
- 获取 API 密钥
- 配置云函数环境变量
- 上传部署云函数
- 测试真实识别

## 调试信息

当前代码会输出详细日志：

```
=== 初始化语音识别 ===
⚠️ uni-app x 当前不支持微信小程序插件
推荐方案：
1. 使用云函数 + 第三方语音识别服务（阿里云/百度/讯飞）
2. 等待 uni-app x 支持小程序插件
3. 当前使用降级方案（模拟数据）进行开发测试

=== 开始录音 ===
✅ 录音开始
✅ 录音结束
========================================
录音文件: wxfile://tmp_xxx.mp3
录音时长: 3500 ms
========================================
📡 调用云函数识别...
⚠️ 云开发未初始化，使用降级方案
========================================
语音转文字结果（模拟）:
今天中午在星巴克花了38块钱
========================================
```

## 常见问题

### Q1: 为什么不能用微信插件？

**A:** uni-app x 是新框架，使用 UTS 语言，目前不支持小程序的 `requirePlugin` API。

### Q2: 什么时候会支持插件？

**A:** 官方暂未公布时间表，建议关注更新日志。

### Q3: 云函数方案会增加成本吗？

**A:** 
- 云函数调用：免费额度充足（每月千万次）
- 语音识别：百度免费 5万次/天，基本够用
- 总成本：个人项目几乎免费

### Q4: 降级方案影响开发吗？

**A:** 不影响。模拟数据可以测试完整流程，只是识别结果固定。

### Q5: 如何切换到真实识别？

**A:** 只需配置云函数，前端代码无需修改。

## 总结

### 当前状态

- ❌ 不能使用微信同声传译插件
- ✅ 可以使用云函数方案
- ✅ 降级方案保证开发进度
- ✅ 代码已适配 uni-app x

### 最佳实践

```
开发阶段：模拟数据
  ↓
测试阶段：云函数 + 识别服务
  ↓
生产环境：云函数 + 识别服务
```

### 下一步

1. 继续使用模拟数据开发其他功能
2. 准备上线前配置百度语音识别
3. 关注 uni-app x 插件支持进展

## 参考文档

- [uni-app x 官方文档](https://uniapp.dcloud.net.cn/uni-app-x/)
- [百度语音识别](https://ai.baidu.com/tech/speech/asr)
- [阿里云语音识别](https://www.aliyun.com/product/nls)
- [云函数配置指南](./VOICE_RECOGNITION_GUIDE.md)
