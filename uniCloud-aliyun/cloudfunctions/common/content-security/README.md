# 内容安全检查模块

## 概述

这是一个用于微信小程序内容安全检查的公共模块，使用微信的 `security.msgSecCheck` 接口对用户输入的文本内容进行违规检测。

## 为什么需要内容安全检查？

微信小程序要求所有用户生成内容（UGC）在入库前必须经过内容安全检查，否则：
- 小程序审核可能不通过
- 上线后可能被投诉或下架
- 违规内容可能导致小程序被封禁

## 使用方法

### 1. 引入模块

```javascript
const { checkText, checkMultipleFields, sanitizeInput, validateRequiredFields } = require('content-security')
```

### 2. 检查单个文本字段

```javascript
const result = await checkText(userInput, userId, 2)

if (!result.pass) {
  return {
    code: 400,
    msg: result.errMsg || '内容包含违规信息'
  }
}
```

### 3. 批量检查多个字段

```javascript
const result = await checkMultipleFields({
  title: data.title,
  description: data.description
}, userId, 2)

if (!result.pass) {
  return {
    code: 400,
    msg: result.errMsg
  }
}
```

### 4. 输入清洗

```javascript
const cleanTitle = sanitizeInput(title, 100) // 限制最多100个字符
const cleanDesc = sanitizeInput(description, 500)
```

### 5. 验证必填字段

```javascript
const validation = validateRequiredFields(data, ['title', 'amount', 'category'])

if (!validation.valid) {
  return {
    code: 400,
    msg: validation.errMsg
  }
}
```

## API 说明

### checkText(content, openid, scene)

检查单个文本内容是否合规

**参数：**
- `content` (string): 要检查的文本内容
- `openid` (string, 可选): 用户的 openid，用于提高检测准确性
- `scene` (number, 可选): 场景值，默认为 2
  - 1 - 资料（个人资料、昵称等）
  - 2 - 评论（评论、弹幕等）
  - 3 - 论坛（论坛、社区发帖等）
  - 4 - 社交日志（朋友圈、状态等）

**返回：**
```javascript
{
  pass: boolean,      // 是否通过
  errCode?: number,   // 错误码（未通过时）
  errMsg?: string     // 错误信息（未通过时）
}
```

### checkMultipleFields(fields, openid, scene)

批量检查多个字段

**参数：**
- `fields` (Object): 字段对象，key 为字段名，value 为内容
- `openid` (string, 可选): 用户的 openid
- `scene` (number, 可选): 场景值

**返回：**
```javascript
{
  pass: boolean,
  failedFields?: string[],  // 未通过的字段列表
  errMsg?: string
}
```

### sanitizeInput(content, maxLength)

清洗和过滤输入内容

**功能：**
- 去除首尾空格
- 限制最大长度
- 移除危险的 HTML 标签和脚本
- 转义特殊字符

**参数：**
- `content` (string): 要清洗的内容
- `maxLength` (number): 最大长度限制

**返回：** 清洗后的字符串

### validateRequiredFields(data, requiredFields)

验证必填字段完整性

**参数：**
- `data` (Object): 数据对象
- `requiredFields` (Array<string>): 必填字段列表

**返回：**
```javascript
{
  valid: boolean,
  missing?: string[],  // 缺失的字段列表
  errMsg?: string
}
```

## 配置微信内容安全接口

在使用前，需要在 uniCloud 控制台配置微信小程序的 access_token：

1. 登录 uniCloud 控制台
2. 选择对应的服务空间
3. 进入「云函数/云对象」->「公共模块」
4. 配置微信小程序相关参数

详见：https://uniapp.dcloud.net.cn/uniCloud/cf-functions.html#weixinapi

## 最佳实践

### 完整的入库前检查流程

```javascript
async function addRecord(userId, data) {
  // 1. 验证必填字段
  const validation = validateRequiredFields(data, ['title', 'content'])
  if (!validation.valid) {
    return { code: 400, msg: validation.errMsg }
  }
  
  // 2. 清洗输入
  const cleanTitle = sanitizeInput(data.title, 100)
  const cleanContent = sanitizeInput(data.content, 500)
  
  // 3. 内容安全检查
  const securityCheck = await checkMultipleFields({
    title: cleanTitle,
    content: cleanContent
  }, userId, 2)
  
  if (!securityCheck.pass) {
    return { code: 400, msg: securityCheck.errMsg }
  }
  
  // 4. 入库
  const record = {
    user_id: userId,
    title: cleanTitle,
    content: cleanContent,
    created_at: new Date()
  }
  
  await db.collection('records').add(record)
  
  return { code: 0, msg: '添加成功' }
}
```

## 注意事项

1. **性能考虑**：内容安全检查是网络请求，会增加响应时间，建议：
   - 只对用户输入的文本内容进行检查
   - 不需要检查系统生成的内容
   - 合理使用批量检查

2. **容错处理**：
   - 如果微信接口未配置或不可用，模块会记录日志但允许通过
   - 生产环境务必配置好接口

3. **场景值选择**：
   - 账单标题、备注：scene = 2（评论）
   - 用户昵称、个人简介：scene = 1（资料）
   - 社区帖子：scene = 3（论坛）

4. **错误处理**：
   - 建议对用户友好提示："内容包含违规信息，请修改后重试"
   - 不要直接透露具体违规内容

## 已集成的云函数

- ✅ `transaction` - 账单记录（add、update）
- ✅ `assistantChat` - AI 对话（chat）
- 🔲 `budget` - 预算管理（待添加）
- 🔲 `voiceRecognition` - 语音识别（待添加）

## 更新日志

### v1.0.0 (2024-01-01)
- 初始版本
- 支持微信 msgSecCheck v2 接口
- 提供文本检查、批量检查、输入清洗等功能
