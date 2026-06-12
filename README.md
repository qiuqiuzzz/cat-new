# 喵语账本 - 猫咪主题记账小程序

一个可爱的猫咪主题记账应用,采用uni-app x开发,使用uniCloud云数据库作为后端。

## 📱 功能特性

- **首页**: 展示月度收支概览、预算进度、最近交易记录
- **统计页**: 收支日历、支出分布图表、分类排行榜
- **猫助手**: AI聊天助手,提供财务分析和建议
- **猫窝(个人中心)**: 用户资料、分类管理、账本设置、备份恢复

## 🎨 设计特点

- 采用Material Design色彩系统
- 柔和的粉色系配色方案(主色调: #96454d, #ff9aa2)
- 猫咪元素贯穿整个界面设计
- 流畅的动画效果和微交互
- **完整的安全区域适配**(刘海屏、状态栏、底部指示器)

## 📂 项目结构

```
Cat/
├── pages/                      # 页面目录
│   ├── index/                  # 首页
│   │   └── index.uvue
│   ├── statistics/             # 统计页
│   │   └── statistics.uvue
│   ├── assistant/              # 猫助手
│   │   └── assistant.uvue
│   └── profile/                # 个人中心
│       └── profile.uvue
├── uniCloud-aliyun/            # 云端资源
│   ├── cloudfunctions/         # 云函数
│   │   ├── transaction/        # 交易记录管理
│   │   │   ├── index.js
│   │   │   └── package.json
│   │   ├── category/           # 分类管理
│   │   │   ├── index.js
│   │   │   └── package.json
│   │   └── budget/             # 预算管理
│   │       ├── index.js
│   │       └── package.json
│   └── database/               # 数据库
│       ├── db_schema.json      # 数据库表结构
│       └── JQL查询.jql
├── utils/                      # 工具类
│   └── api.js                  # API封装
├── static/                     # 静态资源
│   ├── logo.png
│   └── tabbar/                 # 底部导航栏图标(需要添加)
├── App.uvue                    # 应用配置
├── pages.json                  # 页面配置
├── manifest.json               # 应用清单
└── README.md                   # 项目说明
```

## 🗄️ 数据库表结构

### 1. transactions (交易记录表)
- `_id`: 记录ID
- `user_id`: 用户ID
- `type`: 交易类型 (expense/income)
- `amount`: 金额
- `category`: 分类
- `title`: 标题
- `description`: 描述/备注
- `emoji`: 图标emoji
- `date`: 交易日期
- `created_at`: 创建时间
- `updated_at`: 更新时间

### 2. categories (分类表)
- `_id`: 分类ID
- `user_id`: 用户ID (null表示系统默认分类)
- `name`: 分类名称
- `emoji`: 分类图标
- `color`: 分类颜色
- `type`: 分类类型 (expense/income)
- `sort_order`: 排序顺序
- `is_system`: 是否系统分类
- `created_at`: 创建时间

### 3. budgets (预算表)
- `_id`: 预算ID
- `user_id`: 用户ID
- `category`: 预算分类
- `amount`: 预算金额
- `period`: 预算周期 (monthly/yearly)
- `year`: 年份
- `month`: 月份
- `created_at`: 创建时间
- `updated_at`: 更新时间

### 4. accounts (账本表)
- `_id`: 账本ID
- `user_id`: 用户ID
- `name`: 账本名称
- `description`: 账本描述
- `icon`: 账本图标
- `is_default`: 是否默认账本
- `sort_order`: 排序顺序
- `created_at`: 创建时间

### 5. recurring_transactions (周期记账表)
- `_id`: 记录ID
- `user_id`: 用户ID
- `type`: 交易类型
- `amount`: 金额
- `category`: 分类
- `title`: 标题
- `description`: 描述
- `frequency`: 重复频率 (daily/weekly/monthly/yearly)
- `start_date`: 开始日期
- `end_date`: 结束日期
- `is_active`: 是否启用
- `created_at`: 创建时间

### 6. users (用户表)
- `_id`: 用户ID
- `nickname`: 昵称
- `avatar`: 头像URL
- `level`: 用户等级
- `level_name`: 等级名称
- `days_count`: 记账天数
- `transaction_count`: 记账笔数
- `created_at`: 注册时间
- `last_login`: 最后登录时间

## 🚀 快速开始

### 1. 环境准备
- 安装 HBuilderX (推荐3.8+版本)
- 开通 uniCloud 服务空间(阿里云版)

### 2. 配置云服务
1. 在 HBuilderX 中右键项目根目录
2. 选择"创建uniCloud云服务空间"或关联已有服务空间
3. 上传云函数到服务空间
4. 初始化数据库表结构

### 3. 初始化数据库
```javascript
// 在云函数中调用,初始化默认分类
uniCloud.callFunction({
  name: 'category',
  data: {
    action: 'initDefault'
  }
});
```

### 4. 运行项目
1. 在 HBuilderX 中打开项目
2. 点击"运行" -> "运行到小程序模拟器" 或 "运行到手机或模拟器"
3. 首次运行会自动安装依赖

## 📝 API使用示例

### 添加交易记录
```javascript
import { transactionApi } from '@/utils/api.js';

// 添加一笔支出
const result = await transactionApi.add({
  type: 'expense',
  amount: 240.00,
  category: '餐饮美食',
  title: '吃饭 - 猫罐头',
  description: '渴望六种鱼 12罐',
  emoji: '🍽️',
  date: new Date().toISOString()
});

if (result.result.code === 0) {
  uni.showToast({ title: '添加成功' });
}
```

### 获取月度统计
```javascript
import { transactionApi } from '@/utils/api.js';

// 获取2023年10月的统计数据
const result = await transactionApi.statistics(2023, 10);

if (result.result.code === 0) {
  const { income, expense, balance } = result.result.data;
  console.log(`收入: ${income}, 支出: ${expense}, 结余: ${balance}`);
}
```

### 设置预算
```javascript
import { budgetApi } from '@/utils/api.js';

// 设置猫粮月度预算
const result = await budgetApi.set({
  category: '猫咪开销',
  amount: 1000,
  period: 'monthly',
  year: 2023,
  month: 10
});
```

### 获取分类列表
```javascript
import { categoryApi } from '@/utils/api.js';

// 获取支出分类
const result = await categoryApi.list('expense');

if (result.result.code === 0) {
  const categories = result.result.data;
  console.log(categories);
}
```

## 🎯 待开发功能

- [ ] 添加账单页面(FAB点击弹出)
- [ ] 图表数据可视化(饼图、柱状图)
- [ ] 账单编辑和删除功能
- [ ] 多账本切换
- [ ] 周期记账设置
- [ ] 数据备份与恢复
- [ ] 深色模式支持
- [ ] 账单搜索功能
- [ ] 账单导出(Excel/PDF)
- [ ] 数据统计报表

## 🎨 图标资源

项目中使用的emoji图标可以根据需要替换为图片:
- 首页图标: 🏠
- 猫助手: 🤖
- 统计: 📊
- 猫窝: 🐾

需要在 `static/tabbar/` 目录下添加对应的图标文件。

## 📄 开源协议

MIT License

## 🙏 致谢

- uni-app 跨平台框架
- uniCloud 云开发服务
- Material Design 设计规范
- Google Fonts 字体服务

## 👥 贡献

欢迎提交 Issue 和 Pull Request!

---

**喵~ 让每一分钱都带上猫咪的温度 🐱💰**
