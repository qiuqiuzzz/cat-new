# 账目分类图标索引

> 所有图标统一命名规范，方便开发使用

## 📂 命名规则

格式：`category-{type}-{name}.png`
- type: `expense`(支出) 或 `income`(收入)
- name: 英文分类名称

---

## 💸 支出类图标（26个）

| 文件名 | 中文名称 | 英文标识 | 用途说明 |
|--------|---------|---------|---------|
| `category-expense-food.png` | 餐饮美食 | food | 餐厅、外卖、食堂 |
| `category-expense-coffee.png` | 咖啡饮品 | coffee | 咖啡店、奶茶店 |
| `category-expense-drink.png` | 酒水饮料 | drink | 酒类、饮料 |
| `category-expense-snack.png` | 零食牛奶 | snack | 零食、牛奶 |
| `category-expense-dessert.png` | 甜点烘焙 | dessert | 蛋糕、甜品 |
| `category-expense-grocery.png` | 生鲜水果 | grocery | 超市、菜市场 |
| `category-expense-shopping.png` | 服饰购物 | shopping | 衣服、鞋包 |
| `category-expense-beauty.png` | 美妆护肤 | beauty | 化妆品、护肤品 |
| `category-expense-housing.png` | 居住缴费 | housing | 房租、物业、水电 |
| `category-expense-transport.png` | 交通出行 | transport | 打车、公交、地铁 |
| `category-expense-travel.png` | 旅行出游 | travel | 旅游、机票、酒店 |
| `category-expense-entertainment.png` | 休闲娱乐 | entertainment | KTV、桌游 |
| `category-expense-movie.png` | 影音娱乐 | movie | 电影、演出 |
| `category-expense-game.png` | 游戏充值 | game | 游戏、会员 |
| `category-expense-sport.png` | 运动健身 | sport | 健身房、运动 |
| `category-expense-education.png` | 学习教育 | education | 培训、书籍 |
| `category-expense-medical.png` | 医疗健康 | medical | 医院、药品 |
| `category-expense-pet.png` | 宠物美容 | pet | 宠物医院、美容 |
| `category-expense-petfood.png` | 猫粮零嘴 | petfood | 猫粮、狗粮 |
| `category-expense-toy.png` | 玩具用品 | toy | 宠物玩具 |
| `category-expense-baby.png` | 母婴亲子 | baby | 母婴用品 |
| `category-expense-phone.png` | 通讯网络 | phone | 话费、宽带 |
| `category-expense-recharge.png` | 话费充值 | recharge | 手机充值 |
| `category-expense-social.png` | 人情往来 | social | 礼物、红包 |
| `category-expense-daily.png` | 日用百货 | daily | 日用品 |
| `category-expense-tax.png` | 税费缴纳 | tax | 税费 |

---

## 💰 收入类图标（5个）

| 文件名 | 中文名称 | 英文标识 | 用途说明 |
|--------|---------|---------|---------|
| `category-income-salary.png` | 工资收入 | salary | 工资、奖金 |
| `category-income-bonus.png` | 理财奖金 | bonus | 理财收益、分红 |
| `category-income-gift.png` | 红包礼金 | gift | 红包、礼金 |
| `category-income-invest.png` | 投资收益 | invest | 股票、基金 |
| `category-income-refund.png` | 退款返现 | refund | 退款、返利 |

---

## 🎨 使用示例

### 在代码中引用
```javascript
// 支出分类
const expenseCategories = [
  { id: 1, name: '餐饮美食', icon: '/static/category-expense-food.png' },
  { id: 2, name: '交通出行', icon: '/static/category-expense-transport.png' },
  // ...
]

// 收入分类
const incomeCategories = [
  { id: 1, name: '工资收入', icon: '/static/category-income-salary.png' },
  { id: 2, name: '红包礼金', icon: '/static/category-income-gift.png' },
  // ...
]
```

### 在 pages.json 中用于 tabBar
```json
{
  "tabBar": {
    "list": [
      {
        "pagePath": "pages/index/index",
        "text": "首页",
        "iconPath": "static/logo.png",
        "selectedIconPath": "static/logo.png"
      }
    ]
  }
}
```

---

## 📝 图标规格说明

- **尺寸**：256px × 256px
- **格式**：PNG（透明背景）
- **风格**：卡通扁平化，猫咪主题
- **颜色**：柔和暖色系，符合整体UI风格

---

## 🔄 更新日志

- **2026-06-09**：统一重命名所有分类图标，采用 category-{type}-{name} 规范
- 删除重复文件：`图标-咖啡饮品-coffee-256px (1).png`
- 支出类：26个图标
- 收入类：5个图标
- 总计：31个分类图标 + 1个logo

---

## 💡 扩展建议

如需新增分类图标，请遵循以下规范：
1. 命名格式：`category-{expense|income}-{英文名}.png`
2. 尺寸统一：256px × 256px
3. 保持风格一致：卡通、柔和、猫咪主题
4. 更新本文档索引表
