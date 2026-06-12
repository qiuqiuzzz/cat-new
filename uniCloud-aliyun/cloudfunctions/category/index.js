'use strict';

/**
 * 分类管理云函数（自定义分类 CRUD + 系统默认分类初始化）
 * 前端当前使用 utils/categories.js 静态列表，本云函数供后续「分类管理」功能接入
 */
const db = uniCloud.database();
const { requireUserId } = require('cat-auth');
const { EXPENSE_CATEGORIES, INCOME_CATEGORIES } = require('../assistantChat/categories');

const CATEGORY_COLORS = [
	'rgba(255, 154, 162, 0.3)',
	'rgba(239, 223, 171, 0.5)',
	'rgba(214, 171, 182, 0.4)',
	'rgba(255, 178, 183, 0.3)',
	'rgba(255, 217, 226, 0.5)',
	'rgba(120, 85, 94, 0.3)',
	'rgba(105, 94, 53, 0.3)',
	'rgba(228, 226, 222, 1)'
];

exports.main = async (event, context) => {
	const { action, data } = event;

	try {
		switch (action) {
			case 'list':
			case 'add':
			case 'update':
			case 'delete': {
				const userId = await requireUserId(event, context, db);
				if (!userId) {
					return { code: 401, msg: '请先登录' };
				}
				if (action === 'list') return await getCategoryList(userId, data);
				if (action === 'add') return await addCategory(userId, data);
				if (action === 'update') return await updateCategory(userId, data);
				return await deleteCategory(userId, data);
			}
			case 'initDefault':
				return await initDefaultCategories();
			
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

// 获取分类列表
async function getCategoryList(userId, data) {
	const { type } = data || {};
	
	let query = db.collection('categories').where({
		$or: [
			{ user_id: userId },
			{ is_system: true }
		]
	});
	
	if (type) {
		query = query.where({ type });
	}
	
	const res = await query.orderBy('sort_order', 'asc').get();
	
	return {
		code: 0,
		msg: '获取成功',
		data: res.data
	};
}

// 添加自定义分类
async function addCategory(userId, data) {
	const { name, icon, color, type } = data;
	
	if (!name || !type) {
		return {
			code: 400,
			msg: '缺少必要参数'
		};
	}
	
	// 检查分类名是否已存在
	const existing = await db.collection('categories')
		.where({
			user_id: userId,
			name,
			type
		})
		.get();
	
	if (existing.data.length > 0) {
		return {
			code: 400,
			msg: '分类名称已存在'
		};
	}
	
	const category = {
		user_id: userId,
		name,
		icon: icon || (type === 'income' ? '/static/category-income-salary.png' : '/static/category-expense-daily.png'),
		color: color || 'rgba(255, 154, 162, 0.3)',
		type,
		sort_order: 999,
		is_system: false,
		created_at: new Date()
	};
	
	const res = await db.collection('categories').add(category);
	
	return {
		code: 0,
		msg: '添加成功',
		data: {
			id: res.id,
			...category
		}
	};
}

// 更新分类
async function updateCategory(userId, data) {
	const { id, ...updateData } = data;
	
	if (!id) {
		return {
			code: 400,
			msg: '缺少分类ID'
		};
	}
	
	// 检查是否为系统分类
	const category = await db.collection('categories').doc(id).get();
	
	if (category.data.length === 0) {
		return {
			code: 404,
			msg: '分类不存在'
		};
	}
	
	if (category.data[0].is_system) {
		return {
			code: 403,
			msg: '系统分类不可修改'
		};
	}
	
	if (category.data[0].user_id !== userId) {
		return {
			code: 403,
			msg: '无权限修改'
		};
	}
	
	const res = await db.collection('categories').doc(id).update(updateData);
	
	return {
		code: 0,
		msg: '更新成功'
	};
}

// 删除分类
async function deleteCategory(userId, data) {
	const { id } = data;
	
	if (!id) {
		return {
			code: 400,
			msg: '缺少分类ID'
		};
	}
	
	// 检查是否为系统分类
	const category = await db.collection('categories').doc(id).get();
	
	if (category.data.length === 0) {
		return {
			code: 404,
			msg: '分类不存在'
		};
	}
	
	if (category.data[0].is_system) {
		return {
			code: 403,
			msg: '系统分类不可删除'
		};
	}
	
	if (category.data[0].user_id !== userId) {
		return {
			code: 403,
			msg: '无权限删除'
		};
	}
	
	// 检查是否有交易记录使用该分类
	const transactions = await db.collection('transactions')
		.where({
			user_id: userId,
			category: category.data[0].name
		})
		.count();
	
	if (transactions.total > 0) {
		return {
			code: 400,
			msg: '该分类下有交易记录，无法删除'
		};
	}
	
	await db.collection('categories').doc(id).remove();
	
	return {
		code: 0,
		msg: '删除成功'
	};
}

// 初始化默认分类
async function initDefaultCategories() {
	const defaultCategories = [
		...EXPENSE_CATEGORIES.map((cat, index) => ({
			name: cat.name,
			icon: `/static/${cat.icon}.png`,
			color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
			type: 'expense',
			sort_order: index + 1
		})),
		...INCOME_CATEGORIES.map((cat, index) => ({
			name: cat.name,
			icon: `/static/${cat.icon}.png`,
			color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
			type: 'income',
			sort_order: index + 1
		}))
	];
	
	const insertData = defaultCategories.map(cat => ({
		...cat,
		user_id: null,
		is_system: true,
		created_at: new Date()
	}));
	
	// 检查是否已经初始化
	const existing = await db.collection('categories')
		.where({ is_system: true })
		.count();
	
	if (existing.total > 0) {
		return {
			code: 0,
			msg: '默认分类已存在',
			data: []
		};
	}
	
	await db.collection('categories').add(insertData);
	
	return {
		code: 0,
		msg: '初始化成功',
		data: insertData
	};
}
