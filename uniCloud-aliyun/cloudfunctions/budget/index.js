'use strict';

/**
 * 预算管理云函数（预留，前端尚未接入）
 */
const db = uniCloud.database();
const dbCmd = db.command;
const { requireUserId } = require('cat-auth');
const { sanitizeInput, validateRequiredFields } = require('content-security');

exports.main = async (event, context) => {
	const { action, data } = event;
	const userId = await requireUserId(event, context, db);

	if (!userId) {
		return { code: 401, msg: '请先登录' };
	}

	try {
		switch (action) {
			// 获取预算列表
			case 'list':
				return await getBudgetList(userId, data);
			
			// 设置预算
			case 'set':
				return await setBudget(userId, data);
			
			// 获取预算使用情况
			case 'usage':
				return await getBudgetUsage(userId, data);
			
			// 删除预算
			case 'delete':
				return await deleteBudget(userId, data);
			
			default:
				return {
					code: 400,
					msg: '未知操作'
				};
		}
	} catch (error) {
		return {
			code: 500,
			msg: '服务器错误',
			error: error.message
		};
	}
};

// 获取预算列表
async function getBudgetList(userId, data) {
	const { year, month } = data;
	
	let query = db.collection('budgets').where({
		user_id: userId
	});
	
	if (year) {
		query = query.where({ year });
	}
	
	if (month) {
		query = query.where({ 
			period: 'monthly',
			month 
		});
	}
	
	const res = await query.get();
	
	return {
		code: 0,
		msg: '获取成功',
		data: res.data
	};
}

// 设置预算
async function setBudget(userId, data) {
	const { category, amount, period, year, month } = data;
	
	// 验证必填字段
	const validation = validateRequiredFields(data, ['category', 'amount', 'period', 'year'])
	if (!validation.valid) {
		return {
			code: 400,
			msg: validation.errMsg
		}
	}
	
	if (period === 'monthly' && !month) {
		return {
			code: 400,
			msg: '月度预算需要指定月份'
		};
	}
	
	// 清洗和验证分类名称
	const cleanCategory = sanitizeInput(category, 50)
	if (!cleanCategory) {
		return {
			code: 400,
			msg: '分类名称无效'
		}
	}
	
	// 验证金额
	const parsedAmount = parseFloat(amount)
	if (isNaN(parsedAmount) || parsedAmount <= 0 || parsedAmount > 999999999) {
		return {
			code: 400,
			msg: '金额格式不正确'
		}
	}
	
	// 验证期间类型
	if (!['monthly', 'yearly'].includes(period)) {
		return {
			code: 400,
			msg: '预算周期类型无效'
		}
	}
	
	// 检查是否已存在该预算
	let whereCondition = {
		user_id: userId,
		category: cleanCategory,
		period,
		year: parseInt(year)
	};
	
	if (period === 'monthly') {
		whereCondition.month = parseInt(month);
	}
	
	const existing = await db.collection('budgets')
		.where(whereCondition)
		.get();
	
	if (existing.data.length > 0) {
		// 更新现有预算
		await db.collection('budgets')
			.doc(existing.data[0]._id)
			.update({
				amount: parsedAmount,
				updated_at: new Date()
			});
		
		return {
			code: 0,
			msg: '预算更新成功',
			data: {
				id: existing.data[0]._id
			}
		};
	} else {
		// 创建新预算
		const budget = {
			user_id: userId,
			category: cleanCategory,
			amount: parsedAmount,
			period,
			year: parseInt(year),
			created_at: new Date(),
			updated_at: new Date()
		};
		
		if (period === 'monthly') {
			budget.month = parseInt(month);
		}
		
		const res = await db.collection('budgets').add(budget);
		
		return {
			code: 0,
			msg: '预算设置成功',
			data: {
				id: res.id,
				...budget
			}
		};
	}
}

// 获取预算使用情况
async function getBudgetUsage(userId, data) {
	const { year, month } = data;
	
	if (!year || !month) {
		return {
			code: 400,
			msg: '缺少年月参数'
		};
	}
	
	// 获取当月预算
	const budgets = await db.collection('budgets')
		.where({
			user_id: userId,
			period: 'monthly',
			year,
			month
		})
		.get();
	
	if (budgets.data.length === 0) {
		return {
			code: 0,
			msg: '暂无预算设置',
			data: []
		};
	}
	
	// 计算当月开始和结束日期
	const startDate = new Date(year, month - 1, 1);
	const endDate = new Date(year, month, 0, 23, 59, 59);
	
	// 获取当月支出（仅当前用户、未删除）
	const transactions = await db.collection('transactions')
		.where({
			user_id: userId,
			type: 'expense',
			is_deleted: dbCmd.neq(true),
			date: dbCmd.gte(startDate).and(dbCmd.lte(endDate))
		})
		.get();
	
	// 统计各分类的支出
	const categoryExpense = {};
	transactions.data.forEach(item => {
		if (!categoryExpense[item.category]) {
			categoryExpense[item.category] = 0;
		}
		categoryExpense[item.category] += item.amount;
	});
	
	// 计算预算使用情况
	const usageData = budgets.data.map(budget => {
		const used = categoryExpense[budget.category] || 0;
		const percentage = budget.amount > 0 ? (used / budget.amount * 100).toFixed(1) : 0;
		const remaining = budget.amount - used;
		const remainingPercentage = budget.amount > 0 ? (remaining / budget.amount * 100).toFixed(1) : 0;
		
		return {
			category: budget.category,
			budget: budget.amount.toFixed(2),
			used: used.toFixed(2),
			remaining: remaining.toFixed(2),
			percentage: parseFloat(percentage),
			remainingPercentage: parseFloat(remainingPercentage),
			isOverBudget: used > budget.amount
		};
	});
	
	return {
		code: 0,
		msg: '获取成功',
		data: usageData
	};
}

// 删除预算
async function deleteBudget(userId, data) {
	const { id } = data;
	
	if (!id) {
		return {
			code: 400,
			msg: '缺少预算ID'
		};
	}
	
	const res = await db.collection('budgets')
		.where({
			_id: id,
			user_id: userId
		})
		.remove();
	
	if (res.deleted === 0) {
		return {
			code: 404,
			msg: '预算不存在或无权限'
		};
	}
	
	return {
		code: 0,
		msg: '删除成功'
	};
}
