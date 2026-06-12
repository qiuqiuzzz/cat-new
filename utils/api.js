/**
 * 云函数 API 封装
 */
import { withAuth } from './auth.js'

/** 统一云函数调用，自动附带登录 userId / token */
export async function callCloud(name, data = {}) {
	return uniCloud.callFunction({
		name,
		data: withAuth(data)
	})
}

/** 交易记录相关 API */
export const transactionApi = {
	/** 获取交易列表 */
	async list(params = {}) {
		return await callCloud('transaction', {
			action: 'list',
			data: params
		})
	},

	/** 搜索交易记录 */
	async search(keyword, params = {}) {
		return await callCloud('transaction', {
			action: 'search',
			data: {
				keyword,
				...params
			}
		})
	},

	/** 添加交易记录 */
	async add(data) {
		return await callCloud('transaction', {
			action: 'add',
			data
		})
	},

	/** 更新交易记录 */
	async update(data) {
		return await callCloud('transaction', {
			action: 'update',
			data
		})
	},

	/** 删除交易记录 */
	async delete(id) {
		return await callCloud('transaction', {
			action: 'delete',
			data: { id }
		})
	},

	/** 获取月度统计数据 */
	async statistics(year, month) {
		return await callCloud('transaction', {
			action: 'statistics',
			data: { year, month }
		})
	},

	/** 获取分类支出排行 */
	async ranking(params) {
		return await callCloud('transaction', {
			action: 'ranking',
			data: params
		})
	}
}

/** 猫助手 AI 对话 API */
export const assistantApi = {
	async chat(text, sessionId) {
		return await callCloud('assistantChat', { action: 'chat', text, sessionId })
	},

	async getSession(sessionId) {
		return await callCloud('assistantChat', { action: 'getSession', sessionId })
	},

	async clearSession(sessionId) {
		return await callCloud('assistantChat', { action: 'clear', sessionId })
	},

	async clearPending(sessionId) {
		return await callCloud('assistantChat', { action: 'clearPending', sessionId })
	},

	async recordSaved(sessionId, saved, removed) {
		return await callCloud('assistantChat', {
			action: 'recordSaved',
			sessionId,
			saved,
			removed
		})
	}
}

/** 金额与日期格式化工具 */
export const utils = {
	/** 格式化金额，可选是否带 ¥ 前缀 */
	formatAmount(amount, showSymbol = true) {
		const formatted = parseFloat(amount).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
		return showSymbol ? `¥ ${formatted}` : formatted
	},

	/** 获取当前年月 */
	getCurrentYearMonth() {
		const now = new Date()
		return {
			year: now.getFullYear(),
			month: now.getMonth() + 1
		}
	}
}
