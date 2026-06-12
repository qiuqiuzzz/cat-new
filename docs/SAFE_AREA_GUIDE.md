# 安全区域适配指南

## 📱 什么是安全区域？

安全区域是指屏幕上可以安全显示内容的区域，不会被以下元素遮挡：
- **刘海屏** (iPhone X 及以后的机型)
- **状态栏** (显示时间、电量等)
- **底部Home指示器** (iPhone X 及以后的机型)
- **横屏时的圆角** (部分设备)

## ✅ 已适配的区域

### 1. 顶部导航栏 (TopAppBar)
所有页面的顶部导航栏都已添加安全区域适配：

```css
.top-bar {
  padding-top: env(safe-area-inset-top);
}
```

**适配页面:**
- ✅ 首页 (index)
- ✅ 统计页 (statistics)
- ✅ 猫助手 (assistant)
- ✅ 个人中心 (profile)

### 2. 底部导航栏 (TabBar)
自定义 TabBar 组件已添加底部安全区域：

```css
.custom-tabbar {
  padding-bottom: env(safe-area-inset-bottom);
}
```

---

## 🎯 安全区域变量

### CSS 变量
```css
/* iOS 11.0 版本 (旧版写法，保持兼容) */
constant(safe-area-inset-top)
constant(safe-area-inset-bottom)
constant(safe-area-inset-left)
constant(safe-area-inset-right)

/* iOS 11.2+ 版本 (推荐写法) */
env(safe-area-inset-top)
env(safe-area-inset-bottom)
env(safe-area-inset-left)
env(safe-area-inset-right)
```

### 实际数值参考
不同设备的安全区域大小：

| 设备 | 顶部 | 底部 | 说明 |
|------|------|------|------|
| iPhone 8 及以下 | 20px | 0px | 无刘海屏 |
| iPhone X/XS/11 Pro | 44px | 34px | 刘海屏 |
| iPhone XR/11 | 48px | 34px | 刘海屏(大屏) |
| iPhone 12/13/14 | 47px | 34px | 刘海屏 |
| iPhone 14 Pro/15 Pro | 59px | 34px | 灵动岛 |
| Android (部分) | 24-48px | 0-24px | 视设备而定 |

---

## 💡 使用方法

### 方法1: 直接在样式中使用 (推荐)

```vue
<style>
.your-element {
  /* 顶部安全区域 */
  padding-top: constant(safe-area-inset-top);
  padding-top: env(safe-area-inset-top);
  
  /* 底部安全区域 */
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
```

### 方法2: 使用全局样式类

在 `App.uvue` 中已定义了全局样式类：

```vue
<template>
  <!-- 顶部安全区域 -->
  <view class="safe-area-top">
    顶部内容
  </view>
  
  <!-- 底部安全区域 -->
  <view class="safe-area-bottom">
    底部内容
  </view>
</template>
```

---

## 🔧 常见场景

### 场景1: 固定在顶部的导航栏

```vue
<style>
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  
  /* 添加顶部安全区域 */
  padding-top: env(safe-area-inset-top);
}
</style>
```

### 场景2: 固定在底部的按钮

```vue
<style>
.bottom-button {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  
  /* 添加底部安全区域 */
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
```

### 场景3: 全屏内容容器

```vue
<style>
.fullscreen-container {
  min-height: 100vh;
  
  /* 添加顶部和底部安全区域 */
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
```

### 场景4: 弹窗/模态框

```vue
<style>
.modal {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  
  /* 弹窗内容区域需要考虑安全区域 */
  padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom);
}
</style>
```

---

## 📐 计算高度时的注意事项

### 问题示例
```css
/* ❌ 错误：高度不会自动包含安全区域 */
.content {
  height: calc(100vh - 100rpx); /* 导航栏高度 */
}
```

### 正确做法
```css
/* ✅ 正确：减去安全区域高度 */
.content {
  height: calc(100vh - 100rpx - env(safe-area-inset-top) - env(safe-area-inset-bottom));
}

/* 或者使用padding */
.content {
  min-height: 100vh;
  padding-top: calc(100rpx + env(safe-area-inset-top));
  padding-bottom: env(safe-area-inset-bottom);
}
```

---

## 🎨 项目中已适配的组件

### 1. TopAppBar (所有页面)
```css
.top-bar {
  position: sticky;
  top: 0;
  padding-top: env(safe-area-inset-top); /* ✅ 已添加 */
}
```

### 2. CustomTabbar 组件
```css
.custom-tabbar {
  position: fixed;
  bottom: 0;
  padding-bottom: env(safe-area-inset-bottom); /* ✅ 已添加 */
}
```

### 3. FAB 浮动按钮 (首页)
```css
.fab {
  position: fixed;
  bottom: 200rpx; /* 已预留tabbar高度 */
  /* 在有底部安全区域的设备上，tabbar会自动适配 */
}
```

### 4. 输入框 (猫助手页)
```css
.input-bar {
  position: fixed;
  bottom: 0;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom)); /* ✅ 已添加 */
}
```

---

## 🔍 测试安全区域适配

### 在模拟器中测试
1. **微信开发者工具**:
   - 点击右上角的"..."
   - 选择"编译配置"
   - 选择不同的设备型号测试
   - 推荐测试: iPhone X, iPhone 14 Pro

2. **浏览器 DevTools**:
   - 打开开发者工具 (F12)
   - 切换到移动设备模式
   - 选择 iPhone X 或其他刘海屏设备
   - 注意: H5模式下安全区域可能不完全准确

### 在真机上测试 (推荐)
1. 在有刘海屏的设备上测试 (iPhone X 及以后)
2. 检查顶部导航栏是否被状态栏遮挡
3. 检查底部内容是否被Home指示器遮挡
4. 测试横屏和竖屏切换

---

## 🐛 常见问题

### Q1: 为什么要写两遍？
```css
padding-top: constant(safe-area-inset-top); /* iOS 11.0 */
padding-top: env(safe-area-inset-top); /* iOS 11.2+ */
```

**A:** 为了兼容不同版本的 iOS:
- iOS 11.0 使用 `constant()`
- iOS 11.2+ 使用 `env()`
- 浏览器会自动忽略不支持的属性

### Q2: Android 设备需要适配吗？

**A:** 需要！虽然大部分 Android 设备没有刘海屏，但：
- 部分 Android 设备有刘海屏/挖孔屏
- 使用相同的代码可以保证在所有设备上正常显示
- `env()` 在不需要安全区域的设备上返回 `0`

### Q3: H5 页面如何测试？

**A:** H5 环境下安全区域变量可能不准确，建议：
1. 在微信小程序中测试
2. 在真机 App 中测试
3. 使用 Chrome 的设备模拟器作为参考

### Q4: 弹窗需要适配吗？

**A:** 视情况而定：
- **全屏弹窗**: 需要适配
- **居中弹窗**: 通常不需要
- **底部弹出**: 需要适配底部安全区域

---

## 📝 检查清单

在开发新页面/组件时，检查以下项目：

- [ ] 顶部固定元素是否添加了 `env(safe-area-inset-top)`
- [ ] 底部固定元素是否添加了 `env(safe-area-inset-bottom)`
- [ ] 全屏内容是否正确计算了安全区域高度
- [ ] 在 iPhone X 模拟器中测试显示效果
- [ ] 在真机上测试 (如有条件)
- [ ] 测试横屏和竖屏切换 (如适用)

---

## 🔗 参考资料

- [uni-app 官方文档 - 安全区域](https://uniapp.dcloud.net.cn/tutorial/syntax-css.html#safe-area)
- [MDN - env()](https://developer.mozilla.org/zh-CN/docs/Web/CSS/env)
- [iPhone 屏幕尺寸参考](https://www.ios-resolution.com/)

---

**所有页面已完成安全区域适配! ✅**
