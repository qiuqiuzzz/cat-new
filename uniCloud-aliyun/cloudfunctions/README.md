# 云函数使用说明

## 📦 云函数列表

### 1. transaction - 交易记录管理

管理用户的交易记录(收入和支出)。

**调用示例:**
```javascript
// 获取交易列表
uniCloud.callFunction({
  name: 'transaction',
  data: {
    action: 'list',
    data: {
      startDate: '2023-10-01',
      endDate: '2023-10-31',
      type: 'expense',  // 可选: expense/income
      category: '餐饮美食',  // 可选
      page: 1,
      pageSize: 20
    }
  }
});

// 添加交易记录
uniCloud.callFunction({
  name: 'transaction',
  data: {
    action: 'add',
    data: {
      type: 'expense',
      amount: 240.00,
      category: '餐饮美食',
      title: '午餐',
      description: '公司附近的餐厅',
      emoji: '🍽️',
      date: '2023-10-15T12:30:00'
    }
  }
});

// 更新交易记录
uniCloud.callFunction({
  name: 'transaction',
  data: {
    action: 'update',
    data: {
      id: 'xxx',
      amount: 250.00,
      description: '更新后的描述'
    }
  }
});

// 删除交易记录
uniCloud.callFunction({
  name: 'transaction',
  data: {
    action: 'delete',
    data: {
      id: 'xxx'
    }
  }
});

// 获取统计数据
uniCloud.callFunction({
  name: 'transaction',
  data: {
    action: 'statistics',
    data: {
      year: 2023,
      month: 10
    }
  }
});

// 获取分类排行
uniCloud.callFunction({
  name: 'transaction',
  data: {
    action: 'ranking',
    data: {
      year: 2023,
      month: 10,
      type: 'expense'
    }
  }
});
```

**返回数据格式:**
```javascript
{
  code: 0,  // 0表示成功,其他表示错误
  msg: '操作成功',
  data: {}  // 返回的数据
}
```

---

### 2. category - 分类管理

管理收支分类,包括系统默认分类和用户自定义分类。

**调用示例:**
```javascript
// 获取分类列表
uniCloud.callFunction({
  name: 'category',
  data: {
    action: 'list',
    data: {
      type: 'expense'  // 可选: expense/income
    }
  }
});

// 添加自定义分类
uniCloud.callFunction({
  name: 'category',
  data: {
    action: 'add',
    data: {
      name: '宠物用品',
      emoji: '🐕',
      color: 'rgba(255, 154, 162, 0.3)',
      type: 'expense'
    }
  }
});

// 更新分类
uniCloud.callFunction({
  name: 'category',
  data: {
    action: 'update',
    data: {
      id: 'xxx',
      name: '宠物食品',
      emoji: '🐾'
    }
  }
});

// 删除分类(仅能删除自定义分类)
uniCloud.callFunction({
  name: 'category',
  data: {
    action: 'delete',
    data: {
      id: 'xxx'
    }
  }
});

// 初始化默认分类(仅在首次使用时调用一次)
uniCloud.callFunction({
  name: 'category',
  data: {
    action: 'initDefault',
    data: {}
  }
});
```

**默认分类列表:**

**支出分类:**
- 餐饮美食 🍽️
- 购物消费 🛍️
- 交通出行 🚗
- 居住缴费 🏠
- 娱乐休闲 🎮
- 医疗健康 💊
- 学习教育 📚
- 人情往来 🎁
- 猫咪开销 🐾
- 其他支出 📝

**收入分类:**
- 工资收入 💰
- 奖金提成 🎉
- 投资理财 📈
- 兼职副业 💼
- 礼金红包 🧧
- 其他收入 📝

---

### 3. budget - 预算管理

管理用户的月度或年度预算。

**调用示例:**
```javascript
// 获取预算列表
uniCloud.callFunction({
  name: 'budget',
  data: {
    action: 'list',
    data: {
      year: 2023,
      month: 10  // 可选,仅获取指定月份的预算
    }
  }
});

// 设置预算
uniCloud.callFunction({
  name: 'budget',
  data: {
    action: 'set',
    data: {
      category: '餐饮美食',
      amount: 2000,
      period: 'monthly',  // monthly或yearly
      year: 2023,
      month: 10  // 月度预算必填
    }
  }
});

// 获取预算使用情况
uniCloud.callFunction({
  name: 'budget',
  data: {
    action: 'usage',
    data: {
      year: 2023,
      month: 10
    }
  }
});

// 删除预算
uniCloud.callFunction({
  name: 'budget',
  data: {
    action: 'delete',
    data: {
      id: 'xxx'
    }
  }
});
```

**预算使用情况返回示例:**
```javascript
{
  code: 0,
  msg: '获取成功',
  data: [
    {
      category: '餐饮美食',
      budget: '2000.00',
      used: '1500.00',
      remaining: '500.00',
      percentage: 75.0,
      remainingPercentage: 25.0,
      isOverBudget: false
    }
  ]
}
```

---

## 🔐 权限说明

所有云函数都会自动获取当前登录用户的ID(`context.CLIENTID`),确保数据隔离和安全性。

在开发阶段,如果未配置uni-id,可以临时通过`event.userId`传入用户ID进行测试。

## 📊 错误码说明

| 错误码 | 说明 |
|-------|------|
| 0 | 操作成功 |
| 400 | 请求参数错误 |
| 403 | 无权限操作 |
| 404 | 资源不存在 |
| 500 | 服务器错误 |

## 🔧 部署步骤

1. 在HBuilderX中右键`uniCloud-aliyun`目录
2. 选择"上传所有云函数、公共模块及actions"
3. 等待上传完成
4. 在uniCloud web控制台查看云函数日志

## 📝 注意事项

1. **首次使用需要初始化默认分类**
   ```javascript
   await categoryApi.initDefault();
   ```

2. **系统分类不可编辑和删除**
   - `is_system: true` 的分类为系统分类
   - 用户只能修改和删除自己创建的分类

3. **删除分类前检查**
   - 如果分类下有交易记录,无法删除
   - 需要先删除或转移该分类下的所有交易记录

4. **预算设置**
   - 同一分类、同一周期只能有一个预算
   - 重复设置会更新现有预算

5. **日期格式**
   - 建议使用ISO 8601格式: `2023-10-15T12:30:00`
   - 或简单格式: `2023-10-15`

## 🧪 测试数据

可以使用以下测试数据进行开发:

```javascript
// 测试添加交易
const testTransactions = [
  {
    type: 'expense',
    amount: 240,
    category: '餐饮美食',
    title: '午餐',
    description: '公司附近餐厅',
    emoji: '🍽️',
    date: new Date().toISOString()
  },
  {
    type: 'income',
    amount: 8500,
    category: '工资收入',
    title: '10月工资',
    description: '本月工资',
    emoji: '💰',
    date: new Date().toISOString()
  }
];
```

## 🔄 云函数版本

- transaction: v1.0.0
- category: v1.0.0
- budget: v1.0.0

最后更新: 2023-10-15
