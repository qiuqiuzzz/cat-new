# 微信 access_token 获取指南

## 什么是 access_token

access_token 是微信公众平台的全局唯一接口调用凭据，用于调用微信的各种接口，包括语音识别。

⚠️ **重要警告：access_token 方案不适合小程序语音识别，请使用云函数方案！**

## 获取流程

### 第一步：获取 AppID 和 AppSecret

1. 登录[微信公众平台](https://mp.weixin.qq.com/)
2. 进入"开发" → "开发管理" → "开发设置"
3. 找到 **AppID** 和 **AppSecret**

```
AppID: wx1234567890abcdef
AppSecret: a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6
```

⚠️ **AppSecret 是敏感信息，千万不要泄露或提交到代码仓库！**

### 第二步：调用接口获取 access_token

**接口地址：**
```
GET https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=APPID&secret=APPSECRET
```

**参数说明：**
- `grant_type`: 固定值 `client_credential`
- `appid`: 你的小程序 AppID
- `secret`: 你的小程序 AppSecret

**返回示例：**
```json
{
  "access_token": "58_aBcDeFgHiJkLmNoPqRsTuVwXyZ1234567890",
  "expires_in": 7200
}
```

**错误示例：**
```json
{
  "errcode": 40013,
  "errmsg": "invalid appid"
}
```

### 第三步：使用 Node.js 获取（后端实现）

```javascript
const axios = require('axios');

async function getAccessToken(appid, secret) {
  try {
    const response = await axios.get(
      `https://api.weixin.qq.com/cgi-bin/token`,
      {
        params: {
          grant_type: 'client_credential',
          appid: appid,
          secret: secret
        }
      }
    );
    
    if (response.data.access_token) {
      console.log('获取成功:', response.data.access_token);
      console.log('有效期:', response.data.expires_in, '秒');
      return response.data.access_token;
    } else {
      console.error('获取失败:', response.data);
      return null;
    }
  } catch (error) {
    console.error('请求错误:', error);
    return null;
  }
}

// 使用
const appid = 'wx1234567890abcdef';
const secret = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6';
getAccessToken(appid, secret);
```

### 第四步：缓存和刷新机制

access_token 有效期是 **7200 秒（2小时）**，需要：

1. **缓存 token**：保存到数据库或 Redis
2. **记录过期时间**：expires_in - 600（提前 10 分钟刷新）
3. **定时刷新**：使用定时任务或懒加载刷新

```javascript
// 示例：带缓存的 access_token 管理
class AccessTokenManager {
  constructor(appid, secret) {
    this.appid = appid;
    this.secret = secret;
    this.token = null;
    this.expiresAt = 0;
  }
  
  async getToken() {
    // 如果 token 未过期，直接返回
    if (this.token && Date.now() < this.expiresAt) {
      return this.token;
    }
    
    // 重新获取
    const response = await axios.get(
      `https://api.weixin.qq.com/cgi-bin/token`,
      {
        params: {
          grant_type: 'client_credential',
          appid: this.appid,
          secret: this.secret
        }
      }
    );
    
    if (response.data.access_token) {
      this.token = response.data.access_token;
      // 提前 10 分钟过期
      this.expiresAt = Date.now() + (response.data.expires_in - 600) * 1000;
      return this.token;
    }
    
    throw new Error('获取 access_token 失败');
  }
}

// 全局实例
const tokenManager = new AccessTokenManager(appid, secret);

// 使用
app.get('/api/get-token', async (req, res) => {
  try {
    const token = await tokenManager.getToken();
    res.json({ token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

## 云函数实现（推荐）

创建云函数 `getAccessToken`：

```javascript
// uniCloud/cloudfunctions/getAccessToken/index.js
'use strict';

const db = uniCloud.database();
const axios = require('axios');

exports.main = async (event, context) => {
  const appid = process.env.WX_APPID; // 从环境变量读取
  const secret = process.env.WX_SECRET;
  
  try {
    // 先从数据库查询缓存
    const collection = db.collection('access_token_cache');
    const cacheResult = await collection.where({
      appid: appid
    }).get();
    
    // 如果有缓存且未过期，直接返回
    if (cacheResult.data.length > 0) {
      const cache = cacheResult.data[0];
      if (Date.now() < cache.expiresAt) {
        console.log('使用缓存的 token');
        return {
          code: 200,
          token: cache.token
        };
      }
    }
    
    // 重新获取
    console.log('重新获取 token');
    const response = await uniCloud.httpclient.request(
      `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appid}&secret=${secret}`,
      {
        method: 'GET',
        dataType: 'json'
      }
    );
    
    if (response.data.access_token) {
      const token = response.data.access_token;
      const expiresAt = Date.now() + (response.data.expires_in - 600) * 1000;
      
      // 保存到数据库
      if (cacheResult.data.length > 0) {
        // 更新
        await collection.doc(cacheResult.data[0]._id).update({
          token: token,
          expiresAt: expiresAt
        });
      } else {
        // 新增
        await collection.add({
          appid: appid,
          token: token,
          expiresAt: expiresAt
        });
      }
      
      return {
        code: 200,
        token: token
      };
    } else {
      return {
        code: 500,
        message: '获取失败',
        error: response.data
      };
    }
    
  } catch (error) {
    console.error('错误:', error);
    return {
      code: 500,
      message: error.message
    };
  }
};
```

前端调用：

```typescript
// 获取 access_token
const getAccessToken = async () => {
  const res = await uniCloud.callFunction({
    name: 'getAccessToken'
  });
  
  if (res.result.code === 200) {
    return res.result.token;
  } else {
    throw new Error(res.result.message);
  }
}

// 使用
const token = await getAccessToken();
console.log('Token:', token);
```

## 安全建议

### ❌ 不要做的事

1. **不要在前端代码中写死 AppSecret**
   ```javascript
   // ❌ 错误示例
   const secret = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6';
   ```

2. **不要将 AppSecret 提交到 Git**
   ```bash
   # .gitignore
   config/secret.js
   .env
   ```

3. **不要直接在前端调用获取 token 的接口**
   ```javascript
   // ❌ 前端调用会暴露 secret
   uni.request({
     url: `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appid}&secret=${secret}`
   });
   ```

### ✅ 应该做的事

1. **使用环境变量存储敏感信息**
   ```javascript
   // .env
   WX_APPID=wx1234567890abcdef
   WX_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6
   
   // 使用
   const appid = process.env.WX_APPID;
   const secret = process.env.WX_SECRET;
   ```

2. **在云函数中获取 token**
   - 云函数运行在服务器端
   - 代码不会暴露给用户
   - 更安全

3. **实现 token 缓存**
   - 减少 API 调用次数
   - 避免频繁请求被限流
   - 提高响应速度

## 为什么不推荐用于语音识别

1. **架构复杂**
   - 需要后端服务器
   - 需要缓存机制
   - 需要定时刷新

2. **安全风险**
   - AppSecret 容易泄露
   - access_token 可能被滥用

3. **有更好的方案**
   - 云函数 + 第三方语音识别
   - 微信小程序插件
   - 免费额度更多

## 替代方案对比

| 方案 | 安全性 | 复杂度 | 成本 | 推荐度 |
|------|--------|--------|------|--------|
| 云函数 + 阿里云 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | 免费 2h/月 | ⭐⭐⭐⭐⭐ |
| 云函数 + 百度AI | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | 免费 5w次/日 | ⭐⭐⭐⭐⭐ |
| 微信 access_token | ⭐⭐ | ⭐⭐⭐⭐⭐ | 免费 | ⭐⭐ |
| 小程序插件 | ⭐⭐⭐⭐ | ⭐⭐ | 免费 | ⭐⭐⭐ |

## 总结

### 如果必须使用 access_token

1. 在云函数中获取
2. 实现缓存机制
3. 使用环境变量存储密钥
4. 不要在前端暴露 AppSecret

### 更好的选择

**使用云函数 + 第三方语音识别服务**

这是最推荐的方案，已在项目中实现：
- 参考 `/uniCloud-aliyun/cloudfunctions/voiceRecognition/`
- 查看 `docs/VOICE_RECOGNITION_GUIDE.md`

## 相关文档

- [微信官方文档 - 获取 access_token](https://developers.weixin.qq.com/miniprogram/dev/api-backend/open-api/access-token/auth.getAccessToken.html)
- [阿里云语音识别](https://help.aliyun.com/product/30413.html)
- [百度语音识别](https://ai.baidu.com/ai-doc/SPEECH/Vk38lxily)
