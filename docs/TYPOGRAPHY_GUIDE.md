# 字体排版规范

## 💰 数字字体样式

### 为什么数字需要特殊字体？
金融类应用中，数字的清晰度和可读性至关重要。专业的数字字体具有以下特点：
- **等宽设计**：每个数字宽度一致，方便对齐
- **清晰易读**：数字造型更简洁明确
- **专业感强**：类似银行、金融App的视觉体验

---

## 🎯 数字字体层级

### 1. 超大金额（主要余额）
```css
font-size: 88rpx
font-weight: 800
font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif
letter-spacing: 2rpx
color: #8b4049
```
**使用场景**：首页本月结余、账户总额

**HTML结构**：
```html
<view class="summary-amount-wrapper">
  <text class="currency-symbol">¥</text>
  <text class="summary-amount">3,240.50</text>
</view>
```

---

### 2. 中等金额（收支统计）
```css
font-size: 44rpx
font-weight: 700
font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif
letter-spacing: 1rpx
color: #8b4049
```
**使用场景**：收入/支出小卡片、统计图表

**HTML结构**：
```html
<view class="summary-item-value-wrapper">
  <text class="item-currency">¥</text>
  <text class="summary-item-value">8,500</text>
</view>
```

---

### 3. 标准金额（列表金额）
```css
font-size: 40rpx
font-weight: 700
font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif
letter-spacing: 1rpx
color: #96454d
```
**使用场景**：交易列表、账单明细

**使用方式**：
```html
<text class="transaction-amount">-240.00</text>
```

---

### 4. 小号金额（辅助信息）
```css
font-size: 24-28rpx
font-weight: 600
font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif
letter-spacing: 0.5rpx
color: #544243
```
**使用场景**：预算金额、统计说明

---

## 📏 字体优先级（Font Stack）

```css
font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif;
```

### 字体降级策略：
1. **DIN Alternate** - 首选数字字体（iOS设备）
2. **DIN** - 标准DIN字体（部分系统）
3. **Helvetica Neue** - iOS系统默认字体
4. **Arial** - 跨平台通用字体
5. **sans-serif** - 系统无衬线字体（最终降级）

---

## 🎨 货币符号样式

### 大金额货币符号
```css
.currency-symbol {
  font-size: 48rpx;        /* 约为主金额的55% */
  font-weight: 600;
  color: #8b4049;
  margin-right: 8rpx;      /* 与数字保持间距 */
}
```

### 小金额货币符号
```css
.item-currency {
  font-size: 24rpx;        /* 约为金额的55% */
  font-weight: 600;
  color: #8b4049;
  margin-right: 4rpx;
}
```

---

## 📝 数字格式化规范

### 1. 千分位分隔符
```javascript
// 正确格式
"3,240.50"
"8,500.00"
"128,500.88"

// 代码实现
function formatMoney(num) {
  return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}
```

### 2. 小数位
- **金额必须保留2位小数**：`¥3,240.50`
- **百分比保留0-1位**：`20%` 或 `20.5%`

### 3. 正负号
```javascript
// 支出：负数，前面加负号
"-240.00"
"-65.50"

// 收入：正数，可选加正号
"+8,500.00"  // 强调收入
"8,500.00"   // 简洁版本
```

---

## 🎯 颜色语义

### 金额颜色使用
```css
/* 结余/余额 - 深棕红 */
color: #8b4049;

/* 支出 - 红色系 */
color: #96454d;

/* 收入 - 绿色系（可选） */
color: #78555e;
/* 或保持统一色 */
color: #8b4049;
```

---

## 🔤 中文字体（非数字）

### 标题字体
```css
font-family: "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif;
font-weight: 700-800;
```

### 正文字体
```css
font-family: "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif;
font-weight: 400-600;
```

---

## 💡 最佳实践

### ✅ DO
- 数字使用 DIN 字体家族
- 金额始终保留2位小数
- 货币符号与数字分开控制样式
- 大金额使用千分位分隔符
- 保持字母间距（letter-spacing）

### ❌ DON'T
- 不要让数字和中文使用同一字体
- 不要忽略小数位
- 不要让货币符号和数字同样大
- 不要混用不同的数字格式

---

## 📱 示例代码

### Vue3 Composition API
```vue
<script setup lang="uts">
import { ref, computed } from 'vue'

const balance = ref(3240.5)

// 格式化金额
const formattedBalance = computed(() => {
  return balance.value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
})
</script>

<template>
  <view class="summary-amount-wrapper">
    <text class="currency-symbol">¥</text>
    <text class="summary-amount">{{ formattedBalance }}</text>
  </view>
</template>

<style>
.summary-amount {
  font-size: 88rpx;
  font-weight: 800;
  font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif;
  letter-spacing: 2rpx;
  color: #8b4049;
}
</style>
```

---

## 🔧 工具函数

```javascript
// 金额格式化工具
export const formatMoney = (amount: number, showSymbol: boolean = true): string => {
  const formatted = amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return showSymbol ? `¥${formatted}` : formatted
}

// 带正负号的金额格式化
export const formatTransaction = (amount: number): string => {
  const abs = Math.abs(amount)
  const formatted = formatMoney(abs, false)
  return amount >= 0 ? `+${formatted}` : `-${formatted}`
}

// 使用示例
formatMoney(3240.5)           // "¥3,240.50"
formatMoney(3240.5, false)    // "3,240.50"
formatTransaction(-240)       // "-240.00"
formatTransaction(8500)       // "+8,500.00"
```

---

**最后更新**：2026-06-09
