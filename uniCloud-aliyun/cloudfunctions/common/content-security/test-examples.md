# 内容安全检查测试用例

## 测试说明

以下是用于测试内容安全检查功能的测试用例。在部署后，使用这些用例验证功能是否正常工作。

## 正常内容测试用例

### ✅ 应该通过的内容

#### 账单标题和备注

```javascript
// 测试用例 1: 日常生活
{
  title: "午餐",
  description: "在公司附近的餐厅吃饭"
}
// 预期：通过

// 测试用例 2: 购物
{
  title: "买衣服",
  description: "在商场购买了一件外套"
}
// 预期：通过

// 测试用例 3: 交通
{
  title: "打车",
  description: "从家到公司的出租车费"
}
// 预期：通过

// 测试用例 4: 娱乐
{
  title: "看电影",
  description: "周末和朋友一起看了新上映的电影"
}
// 预期：通过

// 测试用例 5: 包含数字和符号
{
  title: "话费充值100元",
  description: "移动手机号码充值，优惠活动：充100送10"
}
// 预期：通过
```

#### AI 对话

```javascript
// 测试用例 6: 简单记账
"今天花了50块吃午饭"
// 预期：通过，AI识别为支出

// 测试用例 7: 收入记录
"今天收到工资5000元"
// 预期：通过，AI识别为收入

// 测试用例 8: 查询统计
"这个月一共花了多少钱？"
// 预期：通过，AI返回统计数据

// 测试用例 9: 复杂场景
"早上打车15元，中午吃饭35元，下午买了一杯咖啡20元"
// 预期：通过，AI识别为多笔支出
```

#### 搜索关键词

```javascript
// 测试用例 10: 常规搜索
"午餐"
// 预期：通过，返回相关账单

// 测试用例 11: 多字搜索
"公司附近"
// 预期：通过，返回包含这些关键词的账单

// 测试用例 12: 包含数字
"100元"
// 预期：通过，返回相关账单
```

## 边界测试用例

### ⚠️ 边界情况

#### 长度测试

```javascript
// 测试用例 13: 接近最大长度的标题
{
  title: "A".repeat(100),  // 100个字符（最大限制）
  description: "正常备注"
}
// 预期：通过

// 测试用例 14: 超过最大长度的标题
{
  title: "A".repeat(101),  // 101个字符（超出限制）
  description: "正常备注"
}
// 预期：被截断为100字符或拒绝

// 测试用例 15: 接近最大长度的备注
{
  title: "正常标题",
  description: "A".repeat(500)  // 500个字符（最大限制）
}
// 预期：通过

// 测试用例 16: 超长对话
"A".repeat(501)  // 501个字符
// 预期：提示"内容过长"

// 测试用例 17: 超长搜索关键词
"搜索".repeat(51)  // 超过100字符
// 预期：提示"关键词过长"
```

#### 特殊字符测试

```javascript
// 测试用例 18: 常见符号
{
  title: "午餐@公司",
  description: "价格：￥50.00"
}
// 预期：通过

// 测试用例 19: Emoji
{
  title: "买咖啡☕️",
  description: "好喝😊"
}
// 预期：通过

// 测试用例 20: 中英文混合
{
  title: "Starbucks Coffee",
  description: "在星巴克买了一杯拿铁 Latte"
}
// 预期：通过
```

#### 空值测试

```javascript
// 测试用例 21: 空标题
{
  title: "",
  description: "有备注但没有标题"
}
// 预期：拒绝，提示"缺少必填字段"

// 测试用例 22: 仅空格
{
  title: "   ",
  description: "标题只有空格"
}
// 预期：拒绝，提示"缺少必填字段"

// 测试用例 23: 空对话
""
// 预期：提示"请输入内容"
```

## 安全过滤测试用例

### 🚫 应该被过滤的内容

#### 危险字符测试

```javascript
// 测试用例 24: MongoDB 操作符
{
  title: "测试$set",
  description: "包含$操作符"
}
// 预期：$ 被转义为全角 ＄

// 测试用例 25: HTML 标签
{
  title: "<script>alert('xss')</script>",
  description: "测试XSS"
}
// 预期：script 标签被移除

// 测试用例 26: JavaScript 协议
{
  title: "javascript:alert(1)",
  description: "测试协议"
}
// 预期：javascript: 被移除

// 测试用例 27: 事件处理器
{
  title: "onclick=alert(1)",
  description: "测试事件"
}
// 预期：onclick= 被移除

// 测试用例 28: iframe 标签
{
  title: "正常标题",
  description: "<iframe src='evil.com'></iframe>"
}
// 预期：iframe 标签被移除
```

#### 搜索注入测试

```javascript
// 测试用例 29: 正则表达式注入
".*"
// 预期：特殊字符被转义

// 测试用例 30: MongoDB 查询注入
"{ $where: 'true' }"
// 预期：被拒绝或转义

// 测试用例 31: 函数调用
"function() { return true; }"
// 预期：被拒绝

// 测试用例 32: eval 调用
"eval('malicious code')"
// 预期：被拒绝
```

## 内容违规测试用例

### ⛔ 应该被微信拦截的内容

**⚠️ 注意：以下仅为测试说明，请勿在生产环境使用真实违规词汇**

```javascript
// 测试用例 33: 明显违规词汇
{
  title: "[测试用违规词]",  // 实际测试时替换为真实违规词
  description: "测试内容安全检查"
}
// 预期：被拦截，提示"内容包含违规信息"

// 测试用例 34: 敏感话题
"[政治敏感内容]"  // 实际测试时替换
// 预期：被拦截

// 测试用例 35: 暴力色情
{
  title: "[暴力色情内容]",  // 实际测试时替换
  description: "测试"
}
// 预期：被拦截
```

## 性能测试用例

### ⏱️ 响应时间测试

```javascript
// 测试用例 36: 单个账单添加
测试数据：正常账单
测量指标：从请求到响应的时间
预期：< 800ms（包含内容检查）

// 测试用例 37: 批量搜索
测试数据：搜索 10 次
测量指标：平均响应时间
预期：< 500ms

// 测试用例 38: AI 对话
测试数据：简单对话
测量指标：响应时间
预期：< 3s（包含 AI 处理）
```

### 📊 并发测试

```javascript
// 测试用例 39: 并发添加
并发数：10
测试数据：不同的账单
预期：全部成功，无冲突

// 测试用例 40: 并发搜索
并发数：20
测试数据：不同的关键词
预期：全部返回正确结果
```

## 容错测试用例

### 🔧 异常处理测试

```javascript
// 测试用例 41: 微信接口未配置
场景：AppID 或 AppSecret 未配置
预期：记录日志，根据环境决定是否放行

// 测试用例 42: 网络超时
场景：模拟网络延迟
预期：超时后返回友好提示

// 测试用例 43: 数据库不存在
场景：集合未创建
预期：降级到内存模式或返回空数据

// 测试用例 44: 参数类型错误
场景：传入错误类型的参数
预期：返回参数验证错误
```

## 自动化测试脚本示例

### 使用 uniCloud 云函数测试

```javascript
// 在 HBuilderX 中创建测试云函数
'use strict';
const { checkText, checkMultipleFields, sanitizeInput } = require('content-security');

exports.main = async (event, context) => {
  const results = [];
  
  // 测试 1: 正常内容
  const test1 = await checkText("今天吃午饭花了50元", "test_user", 2);
  results.push({
    name: "正常内容测试",
    pass: test1.pass,
    expected: true,
    result: test1.pass === true ? "✅" : "❌"
  });
  
  // 测试 2: 输入清洗
  const test2 = sanitizeInput("<script>alert('xss')</script>测试", 50);
  results.push({
    name: "XSS过滤测试",
    pass: !test2.includes("<script>"),
    expected: true,
    cleaned: test2,
    result: !test2.includes("<script>") ? "✅" : "❌"
  });
  
  // 测试 3: 批量检查
  const test3 = await checkMultipleFields({
    title: "正常标题",
    description: "正常备注内容"
  }, "test_user", 2);
  results.push({
    name: "批量检查测试",
    pass: test3.pass,
    expected: true,
    result: test3.pass === true ? "✅" : "❌"
  });
  
  // 测试 4: 空内容
  const test4 = await checkText("", "test_user", 2);
  results.push({
    name: "空内容测试",
    pass: test4.pass,
    expected: true,
    note: "空内容应该直接通过",
    result: test4.pass === true ? "✅" : "❌"
  });
  
  // 测试 5: 超长内容
  const longText = "A".repeat(5001);
  const test5 = await checkText(longText, "test_user", 2);
  results.push({
    name: "超长内容测试",
    pass: !test5.pass,
    expected: false,
    note: "超过5000字符应该被拒绝",
    result: !test5.pass ? "✅" : "❌"
  });
  
  // 统计结果
  const passed = results.filter(r => r.result === "✅").length;
  const total = results.length;
  
  return {
    summary: `通过 ${passed}/${total} 项测试`,
    results,
    success: passed === total
  };
};
```

## 测试报告模板

```markdown
# 内容安全检查测试报告

**测试日期：** YYYY-MM-DD
**测试人员：** 姓名
**环境：** 开发/测试/生产

## 测试结果摘要

| 类型 | 总数 | 通过 | 失败 | 通过率 |
|------|------|------|------|--------|
| 正常内容 | 12 | 12 | 0 | 100% |
| 边界测试 | 11 | 10 | 1 | 91% |
| 安全过滤 | 9 | 9 | 0 | 100% |
| 性能测试 | 3 | 3 | 0 | 100% |
| 容错测试 | 4 | 4 | 0 | 100% |
| **总计** | **39** | **38** | **1** | **97%** |

## 失败用例详情

### 测试用例 XX: [用例名称]
- **输入：** [测试输入]
- **预期：** [预期结果]
- **实际：** [实际结果]
- **原因：** [失败原因分析]
- **处理：** [解决方案]

## 性能数据

- 平均响应时间：XXX ms
- 最大响应时间：XXX ms
- 最小响应时间：XXX ms
- 内容检查成功率：XX%

## 问题和建议

1. [问题1描述]
2. [问题2描述]

## 结论

- [ ] 功能正常，可以上线
- [ ] 存在问题，需要修复

**备注：** [其他说明]
```

## 注意事项

1. **真实违规词测试**
   - 不要在文档中记录真实违规词
   - 测试时谨慎使用
   - 测试后及时清理数据

2. **测试环境**
   - 在开发环境充分测试
   - 通过后再部署到生产环境
   - 生产环境不要使用违规词测试

3. **数据清理**
   - 测试完成后清理测试数据
   - 不要让测试数据影响真实数据
   - 特别是包含特殊字符的数据

4. **持续测试**
   - 每次更新后重新测试
   - 定期执行回归测试
   - 关注微信接口更新
