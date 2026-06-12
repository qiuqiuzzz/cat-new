# 喵语账本开发指南

## 📖 开发环境配置

### 必需工具
- **HBuilderX** 3.8+ (推荐最新版)
- **微信开发者工具** (如需在微信小程序中测试)
- **Node.js** 16+ (可选,用于某些扩展功能)

### uniCloud配置
1. 在HBuilderX中登录DCloud账号
2. 右键项目 -> 创建uniCloud云服务空间
3. 选择阿里云版本
4. 关联已创建的服务空间

## 🏗️ 项目架构

### 技术栈
- **框架**: uni-app x (基于Vue 3)
- **语言**: UTS (类TypeScript语法)
- **样式**: rpx响应式单位
- **后端**: uniCloud (阿里云)
- **数据库**: uniCloud DB (MongoDB)

### 目录结构详解

```
Cat/
├── pages/                      # 页面目录
│   ├── index/                  # 首页 - 收支概览
│   ├── statistics/             # 统计页 - 数据分析
│   ├── assistant/              # AI助手页
│   └── profile/                # 个人中心
│
├── components/                 # 组件目录
│   └── add-transaction-modal.uvue  # 添加交易弹窗
│
├── utils/                      # 工具类
│   └── api.js                  # 云函数API封装
│
├── uniCloud-aliyun/            # 云端资源
│   ├── cloudfunctions/         # 云函数
│   │   ├── transaction/        # 交易管理
│   │   ├── category/           # 分类管理
│   │   └── budget/             # 预算管理
│   └── database/               # 数据库配置
│
├── static/                     # 静态资源
│   ├── logo.png               # Logo图标
│   └── tabbar/                # 底部导航图标(需补充)
│
├── App.uvue                    # 应用入口
├── pages.json                  # 页面配置
├── manifest.json               # 应用清单
└── uni.scss                    # 全局样式变量
```

## 🎨 设计规范

### 颜色系统
基于Material Design定制的猫咪主题色彩:

```scss
// 主色调
$primary: #96454d;                    // 主要操作、强调
$primary-container: #ff9aa2;          // 主色容器背景
$on-primary: #ffffff;                 // 主色上的文字

// 次要色
$secondary: #695e35;                  // 次要信息
$secondary-container: #efdfab;        // 次要容器背景

// 第三色
$tertiary: #78555e;                   // 第三级信息
$tertiary-container: #d6abb6;         // 第三容器背景

// 表面色
$surface: #fbf9f5;                    // 页面背景
$surface-container: #efeeea;          // 卡片背景
$surface-variant: #e4e2de;            // 变体背景

// 文字色
$on-surface: #1b1c1a;                 // 主要文字
$on-surface-variant: #544243;         // 次要文字
$outline: #877273;                    // 边框线条
```

### 字体规范
```scss
// 标题字体
font-family: "Plus Jakarta Sans"
- display-lg: 40px/48px, 800
- headline-lg: 32px/40px, 700
- headline-md: 24px/32px, 700
- headline-sm: 20px/28px, 600

// 正文字体
font-family: "Quicksand"
- body-lg: 18px/26px, 500
- body-md: 16px/24px, 500
- label-md: 14px/20px, 600
- label-sm: 12px/16px, 700
```

### 间距规范
```scss
xs: 4rpx
base: 8rpx
sm: 12rpx
gutter: 16rpx
md: 24rpx
lg: 32rpx
xl: 48rpx
container-margin: 24rpx
```

### 圆角规范
```scss
default: 16rpx (1rem)
lg: 32rpx (2rem)
xl: 48rpx (3rem)
full: 9999rpx
```

## 💻 开发规范

### 组件开发规范

1. **组件命名**: 使用kebab-case
   ```
   ✅ add-transaction-modal.uvue
   ❌ AddTransactionModal.uvue
   ```

2. **文件结构**: 按功能模块组织
   ```
   components/
   ├── transaction/           # 交易相关组件
   ├── statistics/            # 统计相关组件
   └── common/                # 通用组件
   ```

3. **Props定义**: 明确类型和默认值
   ```typescript
   defineProps({
     show: {
       type: Boolean,
       default: false
     },
     title: {
       type: String,
       default: ''
     }
   })
   ```

### 云函数开发规范

1. **统一返回格式**:
   ```javascript
   return {
     code: 0,           // 0表示成功
     msg: '操作成功',
     data: {}          // 返回数据
   }
   ```

2. **错误处理**:
   ```javascript
   try {
     // 业务逻辑
   } catch (error) {
     return {
       code: 500,
       msg: '服务器错误',
       error: error.message
     }
   }
   ```

3. **权限控制**:
   ```javascript
   const userId = context.CLIENTID || event.userId;
   // 所有数据操作都要验证userId
   ```

### API调用规范

1. **使用封装好的API**:
   ```javascript
   import { transactionApi } from '@/utils/api.js'
   
   // ✅ 推荐
   const result = await transactionApi.add(data)
   
   // ❌ 不推荐直接调用
   const result = await uniCloud.callFunction({...})
   ```

2. **错误处理**:
   ```javascript
   try {
     uni.showLoading({ title: '加载中...' })
     const result = await transactionApi.list()
     uni.hideLoading()
     
     if (result.result.code === 0) {
       // 处理成功结果
     } else {
       uni.showToast({
         title: result.result.msg,
         icon: 'none'
       })
     }
   } catch (error) {
     uni.hideLoading()
     uni.showToast({
       title: '操作失败',
       icon: 'none'
     })
   }
   ```

## 🔧 常见开发任务

### 1. 添加新页面

```javascript
// 1. 在pages目录下创建页面文件
pages/new-page/new-page.uvue

// 2. 在pages.json中注册
{
  "pages": [
    {
      "path": "pages/new-page/new-page",
      "style": {
        "navigationBarTitleText": "新页面"
      }
    }
  ]
}

// 3. 添加导航
uni.navigateTo({
  url: '/pages/new-page/new-page'
})
```

### 2. 添加新的云函数

```javascript
// 1. 创建云函数目录
uniCloud-aliyun/cloudfunctions/my-function/

// 2. 创建index.js
exports.main = async (event, context) => {
  return {
    code: 0,
    msg: '成功',
    data: {}
  }
}

// 3. 创建package.json
{
  "name": "my-function",
  "version": "1.0.0",
  "main": "index.js"
}

// 4. 上传云函数
右键云函数目录 -> 上传部署

// 5. 调用云函数
const result = await uniCloud.callFunction({
  name: 'my-function',
  data: {}
})
```

### 3. 添加新的数据库表

```javascript
// 1. 在db_schema.json中定义表结构
{
  "my_table": {
    "description": "我的表",
    "properties": {
      "_id": { "bsonType": "string" },
      "name": { "bsonType": "string" }
    }
  }
}

// 2. 在云函数中使用
const db = uniCloud.database()
const collection = db.collection('my_table')

// 添加数据
await collection.add({
  name: 'test'
})

// 查询数据
const res = await collection.where({
  name: 'test'
}).get()
```

## 🐛 调试技巧

### 1. 云函数调试

```javascript
// 在云函数中添加日志
console.log('调试信息:', data)

// 在HBuilderX中查看日志
右键云函数 -> 云函数日志
```

### 2. 页面调试

```javascript
// 使用console.log
console.log('数据:', this.data)

// 使用uni.showModal查看对象
uni.showModal({
  title: '调试',
  content: JSON.stringify(data, null, 2)
})
```

### 3. 网络请求调试

```javascript
// 查看云函数调用结果
const result = await uniCloud.callFunction({...})
console.log('完整结果:', result)
console.log('业务数据:', result.result)
```

## 📱 真机调试

### 微信小程序
1. 在manifest.json中配置微信小程序appid
2. 运行 -> 运行到小程序模拟器 -> 微信开发者工具
3. 在微信开发者工具中点击"预览"生成二维码
4. 使用微信扫码在真机上测试

### App调试
1. 连接手机到电脑
2. 运行 -> 运行到手机或模拟器
3. 选择连接的设备
4. 等待安装并启动应用

## 🚀 性能优化

### 1. 图片优化
- 使用webp格式
- 压缩图片大小
- 使用CDN加速

### 2. 列表优化
- 使用虚拟列表(长列表)
- 分页加载数据
- 避免一次加载过多数据

### 3. 云函数优化
- 减少云函数调用次数
- 批量操作数据
- 使用数据库索引

## 📦 打包发布

### 小程序发布
1. 运行 -> 运行到小程序模拟器
2. 在微信开发者工具中点击"上传"
3. 填写版本号和项目备注
4. 在微信公众平台提交审核

### App发布
1. 发行 -> 原生App-云打包
2. 选择打包平台(Android/iOS)
3. 配置签名证书
4. 点击打包,等待完成
5. 下载安装包并测试

## 🔐 安全注意事项

1. **不要在前端暴露敏感信息**
   - API密钥
   - 数据库密码
   - 用户隐私数据

2. **云函数权限控制**
   - 验证用户身份
   - 检查操作权限
   - 过滤敏感字段

3. **数据校验**
   - 前端校验用户输入
   - 后端再次校验
   - 防止SQL注入和XSS

## 📚 参考资料

- [uni-app官方文档](https://uniapp.dcloud.net.cn/)
- [uniCloud官方文档](https://uniapp.dcloud.net.cn/uniCloud/)
- [Vue 3官方文档](https://cn.vuejs.org/)
- [Material Design规范](https://m3.material.io/)

## 🤝 协作开发

### Git工作流
```bash
# 1. 创建功能分支
git checkout -b feature/new-feature

# 2. 开发并提交
git add .
git commit -m "feat: 添加新功能"

# 3. 推送到远程
git push origin feature/new-feature

# 4. 创建Pull Request
# 5. Code Review后合并到main分支
```

### Commit规范
```
feat: 新功能
fix: 修复bug
docs: 文档更新
style: 代码格式调整
refactor: 重构代码
test: 测试相关
chore: 构建工具或辅助工具的变动
```

---

**Happy Coding! 🐱💻**
