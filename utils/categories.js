/**
 * 记账分类与图标（与 static/category-*.png 一一对应）
 */

export const EXPENSE_CATEGORIES = [
	{ name: '餐饮美食', icon: '/static/category-expense-food.png' },
	{ name: '猫粮零嘴', icon: '/static/category-expense-petfood.png' },
	{ name: '交通出行', icon: '/static/category-expense-transport.png' },
	{ name: '居住缴费', icon: '/static/category-expense-housing.png' },
	{ name: '服饰购物', icon: '/static/category-expense-shopping.png' },
	{ name: '休闲娱乐', icon: '/static/category-expense-entertainment.png' },
	{ name: '医疗健康', icon: '/static/category-expense-medical.png' },
	{ name: '咖啡饮品', icon: '/static/category-expense-coffee.png' },
	{ name: '零食牛奶', icon: '/static/category-expense-snack.png' },
	{ name: '玩具用品', icon: '/static/category-expense-toy.png' },
	{ name: '日用百货', icon: '/static/category-expense-daily.png' },
	{ name: '学习教育', icon: '/static/category-expense-education.png' },
	{ name: '旅行出游', icon: '/static/category-expense-travel.png' },
	{ name: '宠物美容', icon: '/static/category-expense-beauty.png' },
	{ name: '酒水饮料', icon: '/static/category-expense-drink.png' },
	{ name: '生鲜水果', icon: '/static/category-expense-grocery.png' },
	{ name: '甜点烘焙', icon: '/static/category-expense-dessert.png' },
	{ name: '游戏充值', icon: '/static/category-expense-game.png' },
	{ name: '影音娱乐', icon: '/static/category-expense-movie.png' },
	{ name: '母婴育儿', icon: '/static/category-expense-baby.png' },
	{ name: '猫咪开销', icon: '/static/category-expense-pet.png' },
	{ name: '话费通讯', icon: '/static/category-expense-phone.png' },
	{ name: '充值缴费', icon: '/static/category-expense-recharge.png' },
	{ name: '人情往来', icon: '/static/category-expense-social.png' },
	{ name: '运动健身', icon: '/static/category-expense-sport.png' },
	{ name: '税费缴纳', icon: '/static/category-expense-tax.png' }
]

export const INCOME_CATEGORIES = [
	{ name: '工资收入', icon: '/static/category-income-salary.png' },
	{ name: '奖金提成', icon: '/static/category-income-bonus.png' },
	{ name: '投资理财', icon: '/static/category-income-invest.png' },
	{ name: '礼金红包', icon: '/static/category-income-gift.png' },
	{ name: '退款收入', icon: '/static/category-income-refund.png' }
]

const ICON_MAP = Object.fromEntries(
	[...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map((c) => [c.name, c.icon])
)

/** 按账单类型取可选分类列表 */
export function getCategoriesByType(type) {
	return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
}

/** 根据分类名取图标路径，未知分类回退到日用百货 */
export function getCategoryIcon(name) {
	return ICON_MAP[name] || '/static/category-expense-daily.png'
}
