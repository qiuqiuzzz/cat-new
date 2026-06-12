'use strict';

/**
 * 账单 CRUD 与统计云函数，所有操作按 user_id 隔离并排除逻辑删除记录
 */
const db = uniCloud.database();
const dbCmd = db.command;
const { requireUserId, resolveOpenid } = require('cat-auth');
const { checkMultipleFields, sanitizeInput, validateRequiredFields } = require('content-security');

/** 排除逻辑删除的记录（无 is_deleted 字段视为未删除） */
function activeOnly(where = {}) {
	return {
		...where,
		is_deleted: dbCmd.neq(true)
	};
}

exports.main = async (event, context) => {
	const { action, data } = event;
	const userId = await requireUserId(event, context, db);

	if (!userId) {
		return { code: 401, msg: '请先登录' };
	}

	try {
		switch (action) {
			// 获取交易列表
			case 'list':
				return await getTransactionList(userId, data);
			
			// 搜索交易记录
			case 'search':
				return await searchTransactions(userId, data);
			
			// 添加交易记录
			case 'add':
				return await addTransaction(userId, data);
			
			// 更新交易记录
			case 'update':
				return await updateTransaction(userId, data);
			
			// 删除交易记录
			case 'delete':
				return await deleteTransaction(userId, data);
			
			// 获取统计数据
			case 'statistics':
				return await getStatistics(userId, data);
			
			// 获取分类排行
			case 'ranking':
				return await getCategoryRanking(userId, data);
			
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

// 获取交易列表
async function getTransactionList(userId, data) {
	const { startDate, endDate, type, category, page = 1, pageSize = 20 } = data;

	const where = activeOnly({ user_id: userId });

	if (startDate && endDate) {
		where.date = dbCmd.gte(new Date(startDate)).and(dbCmd.lte(new Date(endDate)));
	}
	if (type) {
		where.type = type;
	}
	if (category) {
		where.category = category;
	}

	const res = await db.collection('transactions')
		.where(where)
		.orderBy('date', 'desc')
		.skip((page - 1) * pageSize)
		.limit(pageSize)
		.get();
	
	return {
		code: 0,
		msg: '获取成功',
		data: res.data,
		total: res.data.length
	};
}

// 搜索交易记录
async function searchTransactions(userId, data) {
	const { keyword, page = 1, pageSize = 20 } = data;
	
	// 输入验证和安全校验
	if (!keyword) {
		return {
			code: 400,
			msg: '搜索关键词不能为空'
		};
	}
	
	// 关键词长度限制，防止过长查询
	if (keyword.length > 100) {
		return {
			code: 400,
			msg: '搜索关键词过长，最多100个字符'
		};
	}
	
	// 清理和转义关键词，防止注入攻击
	const sanitizedKeyword = String(keyword).trim();
	
	// 检查是否包含危险字符或模式
	const dangerousPatterns = [
		/[\$]/,  // MongoDB操作符
		/\{.*\}/,  // JSON对象
		/function\s*\(/i,  // 函数调用
		/eval\s*\(/i,  // eval函数
		/<script/i,  // XSS脚本
		/javascript:/i,  // javascript协议
	];
	
	for (const pattern of dangerousPatterns) {
		if (pattern.test(sanitizedKeyword)) {
			return {
				code: 400,
				msg: '搜索关键词包含非法字符'
			};
		}
	}
	
	// 构建安全的正则表达式查询
	// 转义正则表达式特殊字符
	const escapedKeyword = sanitizedKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const regExp = new RegExp(escapedKeyword, 'i');
	
	// 在标题和备注中搜索
	const where = activeOnly({
		user_id: userId,
		[dbCmd.or]: [
			{ title: regExp },
			{ description: regExp },
			{ category: regExp }
		]
	});
	
	// 分页参数验证
	const validPage = Math.max(1, parseInt(page) || 1);
	const validPageSize = Math.min(100, Math.max(1, parseInt(pageSize) || 20)); // 最多100条
	
	const res = await db.collection('transactions')
		.where(where)
		.orderBy('date', 'desc')
		.skip((validPage - 1) * validPageSize)
		.limit(validPageSize)
		.get();
	
	// 获取总数（用于分页）
	const countRes = await db.collection('transactions')
		.where(where)
		.count();
	
	return {
		code: 0,
		msg: '搜索成功',
		data: res.data,
		total: countRes.total,
		page: validPage,
		pageSize: validPageSize
	};
}

// 添加交易记录
async function addTransaction(userId, data) {
	const { type, amount, category, title, description, date } = data;
	
	// 验证必填字段
	const validation = validateRequiredFields(data, ['type', 'amount', 'category', 'title'])
	if (!validation.valid) {
		return {
			code: 400,
			msg: validation.errMsg
		}
	}
	
	// 清洗输入内容
	const cleanTitle = sanitizeInput(title, 100)
	const cleanDescription = sanitizeInput(description || '', 500)
	const cleanCategory = sanitizeInput(category, 50)
	
	// 内容安全检查（须传微信 openid，不能传 userId）
	const openid = await resolveOpenid(userId, db)
	const securityCheck = await checkMultipleFields({
		title: cleanTitle,
		description: cleanDescription
	}, openid, 2)
	
	if (!securityCheck.pass) {
		return {
			code: 400,
			msg: securityCheck.errMsg || '内容包含违规信息'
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
	
	// 验证类型
	if (!['income', 'expense'].includes(type)) {
		return {
			code: 400,
			msg: '交易类型无效'
		}
	}
	
	const transaction = {
		user_id: userId,
		type,
		amount: parsedAmount,
		category: cleanCategory,
		title: cleanTitle,
		description: cleanDescription,
		date: date ? new Date(date) : new Date(),
		is_deleted: false,
		created_at: new Date(),
		updated_at: new Date()
	};
	
	const res = await db.collection('transactions').add(transaction);
	
	return {
		code: 0,
		msg: '添加成功',
		data: {
			id: res.id,
			...transaction
		}
	};
}

// 更新交易记录
async function updateTransaction(userId, data) {
	const { id, type, amount, category, title, description, date } = data;
	
	if (!id) {
		return {
			code: 400,
			msg: '缺少记录ID'
		};
	}

	const updateData = { updated_at: new Date() };
	
	// 内容安全检查字段
	const fieldsToCheck = {}
	
	if (type !== undefined) {
		if (!['income', 'expense'].includes(type)) {
			return {
				code: 400,
				msg: '交易类型无效'
			}
		}
		updateData.type = type
	}
	
	if (amount !== undefined) {
		const parsedAmount = parseFloat(amount)
		if (isNaN(parsedAmount) || parsedAmount <= 0 || parsedAmount > 999999999) {
			return {
				code: 400,
				msg: '金额格式不正确'
			}
		}
		updateData.amount = parsedAmount
	}
	
	if (category !== undefined) {
		const cleanCategory = sanitizeInput(category, 50)
		updateData.category = cleanCategory
	}
	
	if (title !== undefined) {
		const cleanTitle = sanitizeInput(title, 100)
		updateData.title = cleanTitle
		fieldsToCheck.title = cleanTitle
	}
	
	if (description !== undefined) {
		const cleanDescription = sanitizeInput(description, 500)
		updateData.description = cleanDescription
		fieldsToCheck.description = cleanDescription
	}
	
	if (date !== undefined) {
		updateData.date = new Date(date)
	}
	
	// 如果有文本字段需要更新，进行内容安全检查
	if (Object.keys(fieldsToCheck).length > 0) {
		const openid = await resolveOpenid(userId, db)
		const securityCheck = await checkMultipleFields(fieldsToCheck, openid, 2)
		
		if (!securityCheck.pass) {
			return {
				code: 400,
				msg: securityCheck.errMsg || '内容包含违规信息'
			}
		}
	}
	
	const res = await db.collection('transactions')
		.where(activeOnly({
			_id: id,
			user_id: userId
		}))
		.update(updateData);
	
	if (res.updated === 0) {
		return {
			code: 404,
			msg: '记录不存在或无权限'
		};
	}
	
	return {
		code: 0,
		msg: '更新成功'
	};
}

// 删除交易记录（逻辑删除，保留历史）
async function deleteTransaction(userId, data) {
	const { id } = data;
	
	if (!id) {
		return {
			code: 400,
			msg: '缺少记录ID'
		};
	}
	
	const res = await db.collection('transactions')
		.where(activeOnly({
			_id: id,
			user_id: userId
		}))
		.update({
			is_deleted: true,
			deleted_at: new Date(),
			updated_at: new Date()
		});
	
	if (res.updated === 0) {
		return {
			code: 404,
			msg: '记录不存在或无权限'
		};
	}
	
	return {
		code: 0,
		msg: '删除成功'
	};
}

// 获取统计数据
async function getStatistics(userId, data) {
	const { year, month } = data;
	
	// 计算当月的开始和结束日期
	const startDate = new Date(year, month - 1, 1);
	const endDate = new Date(year, month, 0, 23, 59, 59);
	
	// 获取当月所有交易
	const transactions = await db.collection('transactions')
		.where(activeOnly({
			user_id: userId,
			date: dbCmd.gte(startDate).and(dbCmd.lte(endDate))
		}))
		.get();
	
	// 计算收入和支出
	let income = 0;
	let expense = 0;
	
	transactions.data.forEach(item => {
		if (item.type === 'income') {
			income += item.amount;
		} else if (item.type === 'expense') {
			expense += item.amount;
		}
	});
	
	const balance = income - expense;
	
	return {
		code: 0,
		msg: '获取成功',
		data: {
			income: income.toFixed(2),
			expense: expense.toFixed(2),
			balance: balance.toFixed(2),
			count: transactions.data.length
		}
	};
}

// 获取分类排行
async function getCategoryRanking(userId, data) {
	const { year, month, type = 'expense' } = data;
	
	const startDate = new Date(year, month - 1, 1);
	const endDate = new Date(year, month, 0, 23, 59, 59);
	
	const res = await db.collection('transactions')
		.where(activeOnly({
			user_id: userId,
			type,
			date: dbCmd.gte(startDate).and(dbCmd.lte(endDate))
		}))
		.get();
	
	// 按分类统计
	const categoryMap = {};
	let total = 0;
	
	res.data.forEach(item => {
		if (!categoryMap[item.category]) {
			categoryMap[item.category] = {
				category: item.category,
				amount: 0,
				count: 0
			};
		}
		categoryMap[item.category].amount += item.amount;
		categoryMap[item.category].count += 1;
		total += item.amount;
	});
	
	// 转换为数组并排序
	const rankings = Object.values(categoryMap)
		.sort((a, b) => b.amount - a.amount)
		.map((item, index) => ({
			rank: index + 1,
			category: item.category,
			amount: item.amount.toFixed(2),
			count: item.count,
			percentage: total > 0 ? ((item.amount / total) * 100).toFixed(1) : 0
		}));
	
	return {
		code: 0,
		msg: '获取成功',
		data: rankings
	};
}
