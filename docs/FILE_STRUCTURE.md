# 喵语账本 - 项目文件结构

## 📁 完整文件树

```
Cat/
│
├── 📱 pages/                          # 页面目录
│   ├── index/                         # 首页
│   │   └── index.uvue                 # 首页主文件 (收支概览)
│   ├── statistics/                    # 统计页
│   │   └── statistics.uvue            # 统计页主文件 (数据分析)
│   ├── assistant/                     # AI助手页
│   │   └── assistant.uvue             # 助手页主文件 (智能对话)
│   └── profile/                       # 个人中心
│       └── profile.uvue               # 个人中心主文件 (设置管理)
│
├── 🧩 components/                     # 组件目录
│   └── add-transaction-modal.uvue     # 添加交易弹窗组件
│
├── ☁️ uniCloud-aliyun/                # 云端资源
│   ├── cloudfunctions/                # 云函数目录
│   │   ├── transaction/               # 交易管理云函数
│   │   │   ├── index.js               # 云函数主文件
│   │   │   └── package.json           # 依赖配置
│   │   ├── category/                  # 分类管理云函数
│   │   │   ├── index.js               # 云函数主文件
│   │   │   └── package.json           # 依赖配置
│   │   ├── budget/                    # 预算管理云函数
│   │   │   ├── index.js               # 云函数主文件
│   │   │   └── package.json           # 依赖配置
│   │   └── README.md                  # 云函数使用说明
│   └── database/                      # 数据库
│       ├── db_schema.json             # 数据库表结构定义
│       └── JQL查询.jql                # JQL查询示例
│
├── 🛠️ utils/                          # 工具类目录
│   └── api.js                         # 云函数API封装
│
├── 🖼️ static/                         # 静态资源
│   ├── logo.png                       # 应用Logo
│   └── tabbar/                        # 底部导航图标(需添加)
│       ├── home.png                   # 首页图标
│       ├── home-active.png            # 首页激活图标
│       ├── robot.png                  # 助手图标
│       ├── robot-active.png           # 助手激活图标
│       ├── chart.png                  # 统计图标
│       ├── chart-active.png           # 统计激活图标
│       ├── paw.png                    # 猫窝图标
│       └── paw-active.png             # 猫窝激活图标
│
├── 📦 uni_modules/                    # uni插件模块
│   ├── uni-config-center/             # 配置中心插件
│   └── uni-id-common/                 # 用户身份插件
│
├── 📄 配置文件
│   ├── App.uvue                       # 应用入口文件
│   ├── main.uts                       # 应用主入口
│   ├── pages.json                     # 页面路由配置
│   ├── manifest.json                  # 应用清单配置
│   ├── platformConfig.json            # 平台配置
│   ├── uni.scss                       # 全局样式变量
│   ├── index.html                     # H5入口文件
│   └── .gitignore                     # Git忽略配置
│
└── 📚 文档文件
    ├── README.md                      # 项目说明文档
    ├── QUICK_START.md                 # 快速开始指南
    ├── DEVELOPMENT.md                 # 开发指南
    ├── PROJECT_SUMMARY.md             # 项目总结
    ├── CHECKLIST.md                   # 部署检查清单
    ├── FILE_STRUCTURE.md              # 本文件
    └── 提示词                         # HTML设计稿
```

---

## 📋 文件说明

### 核心页面 (pages/)

#### 1. index/index.uvue - 首页
**功能**: 收支概览、预算管理、交易列表
- 月度收支统计卡片
- 猫粮预算进度条
- 带猫耳朵的搜索框
- 今天/昨天交易记录
- 浮动添加按钮(FAB)
- 集成添加交易弹窗

**关键代码**:
```javascript
- transactionApi 集成
- 添加交易功能
- 数据加载逻辑
```

#### 2. statistics/statistics.uvue - 统计页
**功能**: 数据分析、日历视图、排行榜
- 月份选择器
- 收支金额展示
- 收支日历
- 图表占位区域
- 分类排行榜

**特色**:
```javascript
- 日历交互
- 排行榜毛线球动画
- 月份切换逻辑
```

#### 3. assistant/assistant.uvue - 猫助手
**功能**: AI聊天助手
- 聊天消息列表
- 快速操作按钮
- 消息输入框
- 智能回复逻辑

**特色**:
```javascript
- 模拟AI对话
- 消息气泡样式
- 自动滚动到底部
```

#### 4. profile/profile.uvue - 个人中心
**功能**: 用户资料、设置管理
- 用户资料卡片
- 等级徽章系统
- 设置项网格
- 关于信息

**特色**:
```javascript
- 猫耳朵装饰
- 弹跳动画
- 悬停效果
```

---

### 组件 (components/)

#### add-transaction-modal.uvue - 添加交易弹窗
**功能**: 添加收支记录
- 类型切换(支出/收入)
- 金额输入
- 分类选择(横向滚动)
- 标题和备注输入
- 日期选择
- 表单验证

**Props**:
```javascript
show: Boolean  // 是否显示弹窗
```

**Emits**:
```javascript
close  // 关闭弹窗
submit // 提交数据
```

---

### 云函数 (uniCloud-aliyun/cloudfunctions/)

#### 1. transaction/index.js - 交易管理
**Actions**:
- `list` - 获取交易列表
- `add` - 添加交易
- `update` - 更新交易
- `delete` - 删除交易
- `statistics` - 月度统计
- `ranking` - 分类排行

**使用示例**:
```javascript
await transactionApi.add({
  type: 'expense',
  amount: 240,
  category: '餐饮美食',
  title: '午餐'
})
```

#### 2. category/index.js - 分类管理
**Actions**:
- `list` - 获取分类列表
- `add` - 添加分类
- `update` - 更新分类
- `delete` - 删除分类
- `initDefault` - 初始化默认分类

**默认分类**: 16个(10个支出 + 6个收入)

#### 3. budget/index.js - 预算管理
**Actions**:
- `list` - 获取预算列表
- `set` - 设置预算
- `usage` - 预算使用情况
- `delete` - 删除预算

**支持**: 月度预算、年度预算

---

### 工具类 (utils/)

#### api.js - API封装
**导出对象**:
- `transactionApi` - 交易相关API
- `categoryApi` - 分类相关API
- `budgetApi` - 预算相关API
- `utils` - 工具函数

**工具函数**:
```javascript
formatAmount()      // 金额格式化
formatDate()        // 日期格式化
getMonthRange()     // 获取月份范围
getCurrentYearMonth() // 获取当前年月
```

---

### 数据库 (uniCloud-aliyun/database/)

#### db_schema.json - 数据库表结构
**定义6张表**:
1. `transactions` - 交易记录表
2. `categories` - 分类表
3. `budgets` - 预算表
4. `accounts` - 账本表
5. `recurring_transactions` - 周期记账表
6. `users` - 用户表

---

### 配置文件

#### pages.json - 页面配置
```json
{
  "pages": [],         // 页面路由
  "globalStyle": {},   // 全局样式
  "tabBar": {}         // 底部导航栏
}
```

#### manifest.json - 应用清单
```json
{
  "name": "喵语账本",
  "appid": "__UNI__D1C20EB",
  "mp-weixin": {},     // 微信小程序配置
  "app": {}            // App配置
}
```

#### uni.scss - 全局样式变量
```scss
// 颜色变量
// 字体变量
// 间距变量
// 等...
```

---

### 文档文件

#### README.md - 项目说明
- 项目介绍
- 功能特性
- 项目结构
- 数据库设计
- 快速开始
- API使用

#### QUICK_START.md - 快速开始
- 5分钟快速开始
- 功能测试清单
- 常见问题
- 下一步计划

#### DEVELOPMENT.md - 开发指南
- 开发环境配置
- 项目架构
- 设计规范
- 开发规范
- 调试技巧
- 性能优化

#### PROJECT_SUMMARY.md - 项目总结
- 项目概述
- 已实现功能
- 设计特色
- 技术亮点
- 项目统计
- 未来规划

#### CHECKLIST.md - 部署检查清单
- 代码检查
- 部署前检查
- 功能测试
- 视觉检查
- 兼容性测试
- 安全检查

---

## 📊 文件统计

### 代码文件
- **页面**: 4个 (.uvue)
- **组件**: 1个 (.uvue)
- **云函数**: 3个 (index.js)
- **工具类**: 1个 (.js)
- **总计**: 9个代码文件

### 配置文件
- **应用配置**: 6个 (.json, .uvue, .uts等)
- **云函数配置**: 3个 (package.json)
- **数据库配置**: 1个 (.json)
- **总计**: 10个配置文件

### 文档文件
- **Markdown文档**: 6个 (.md)
- **其他文档**: 1个 (提示词)
- **总计**: 7个文档文件

### 资源文件
- **图片**: 1个 (logo.png)
- **待添加**: 8个 (tabbar图标)

**项目总文件数**: 约27个核心文件

---

## 🎯 文件依赖关系

### 页面依赖
```
pages/index/index.uvue
  └── components/add-transaction-modal.uvue
  └── utils/api.js
      └── uniCloud functions

pages/statistics/statistics.uvue
  └── utils/api.js
      └── uniCloud functions

pages/assistant/assistant.uvue
  └── (独立,无外部依赖)

pages/profile/profile.uvue
  └── (独立,无外部依赖)
```

### 云函数依赖
```
transaction/index.js
  └── uniCloud.database()

category/index.js
  └── uniCloud.database()

budget/index.js
  └── uniCloud.database()
  └── transaction数据(查询)
```

### 工具类依赖
```
utils/api.js
  └── uniCloud.callFunction()
```

---

## 📝 文件命名规范

### 页面文件
- 使用 `.uvue` 扩展名
- 文件名与目录名相同
- 使用kebab-case命名

### 组件文件
- 使用 `.uvue` 扩展名
- 使用kebab-case命名
- 描述性命名

### 云函数
- 目录名即函数名
- 主文件统一为 `index.js`
- 配置文件统一为 `package.json`

### 工具类
- 使用 `.js` 扩展名
- 功能性命名
- 使用camelCase

### 文档文件
- 使用 `.md` 扩展名
- 使用UPPER_CASE命名
- 描述性命名

---

## 🔍 快速查找

### 想要修改页面样式?
→ 查看 `pages/{页面名}/{页面名}.uvue`

### 想要修改数据逻辑?
→ 查看 `uniCloud-aliyun/cloudfunctions/{功能名}/index.js`

### 想要添加新功能?
→ 参考 `DEVELOPMENT.md` 开发指南

### 想要了解API用法?
→ 查看 `utils/api.js` 或 `cloudfunctions/README.md`

### 想要快速开始?
→ 查看 `QUICK_START.md`

---

**最后更新**: 2023-10  
**版本**: v1.0.0
