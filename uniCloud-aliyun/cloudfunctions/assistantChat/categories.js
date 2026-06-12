/**
 * 记账分类（与前端 utils/categories.js 保持一致）
 */

const EXPENSE_CATEGORIES = [
	{ name: '餐饮美食', icon: 'category-expense-food' },
	{ name: '猫粮零嘴', icon: 'category-expense-petfood' },
	{ name: '交通出行', icon: 'category-expense-transport' },
	{ name: '居住缴费', icon: 'category-expense-housing' },
	{ name: '服饰购物', icon: 'category-expense-shopping' },
	{ name: '休闲娱乐', icon: 'category-expense-entertainment' },
	{ name: '医疗健康', icon: 'category-expense-medical' },
	{ name: '咖啡饮品', icon: 'category-expense-coffee' },
	{ name: '零食牛奶', icon: 'category-expense-snack' },
	{ name: '玩具用品', icon: 'category-expense-toy' },
	{ name: '日用百货', icon: 'category-expense-daily' },
	{ name: '学习教育', icon: 'category-expense-education' },
	{ name: '旅行出游', icon: 'category-expense-travel' },
	{ name: '宠物美容', icon: 'category-expense-beauty' },
	{ name: '酒水饮料', icon: 'category-expense-drink' },
	{ name: '生鲜水果', icon: 'category-expense-grocery' },
	{ name: '甜点烘焙', icon: 'category-expense-dessert' },
	{ name: '游戏充值', icon: 'category-expense-game' },
	{ name: '影音娱乐', icon: 'category-expense-movie' },
	{ name: '母婴育儿', icon: 'category-expense-baby' },
	{ name: '猫咪开销', icon: 'category-expense-pet' },
	{ name: '话费通讯', icon: 'category-expense-phone' },
	{ name: '充值缴费', icon: 'category-expense-recharge' },
	{ name: '人情往来', icon: 'category-expense-social' },
	{ name: '运动健身', icon: 'category-expense-sport' },
	{ name: '税费缴纳', icon: 'category-expense-tax' }
]

const INCOME_CATEGORIES = [
	{ name: '工资收入', icon: 'category-income-salary' },
	{ name: '奖金提成', icon: 'category-income-bonus' },
	{ name: '投资理财', icon: 'category-income-invest' },
	{ name: '礼金红包', icon: 'category-income-gift' },
	{ name: '退款收入', icon: 'category-income-refund' }
]

const EXPENSE_CATEGORY_NAMES = EXPENSE_CATEGORIES.map((c) => c.name)
const INCOME_CATEGORY_NAMES = INCOME_CATEGORIES.map((c) => c.name)
const ALL_CATEGORY_NAMES = [...EXPENSE_CATEGORY_NAMES, ...INCOME_CATEGORY_NAMES]

function normalizeCategoryName(name, type = 'expense') {
	const list = type === 'income' ? INCOME_CATEGORY_NAMES : EXPENSE_CATEGORY_NAMES
	if (list.includes(name)) return name
	return type === 'income' ? '工资收入' : '餐饮美食'
}

module.exports = {
	EXPENSE_CATEGORIES,
	INCOME_CATEGORIES,
	EXPENSE_CATEGORY_NAMES,
	INCOME_CATEGORY_NAMES,
	ALL_CATEGORY_NAMES,
	normalizeCategoryName
}
