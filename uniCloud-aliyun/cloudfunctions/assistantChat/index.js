'use strict'

const db = uniCloud.database()
const dbCmd = db.command
const { requireUserId, resolveOpenid } = require('cat-auth')
const { checkText, sanitizeInput } = require('content-security')
let config = {}
try {
	config = require('./config')
} catch (e) {
	config = {}
}

/**
 * LangChain 相关能力从 prompt.js 引入：
 * - buildChainInput   组装 Prompt 变量（系统词、上下文、历史、用户输入）
 * - createAssistantChain  把 ChatPromptTemplate 和 LLM 串成可 invoke 的链
 *
 * 完整调用路径见 callDeepSeek()
 */
const { normalizeCategoryName } = require('./categories')
const { buildChainInput, createAssistantChain } = require('./prompt')
const { resolveBillDate, extractRelativeDatePhrase } = require('./bill-time')

// 本地调试时数据库集合未创建，降级用内存会话
const memorySessions = new Map()

function sessionCacheKey(sessionId, userId) {
	return `${userId}:${sessionId}`
}

function sessionWhere(sessionId, userId) {
	return { session_id: sessionId, user_id: userId }
}

function unauthorized() {
	return { code: 401, message: '请先登录', data: null }
}

function isDbMissingError(err) {
	const msg = (err && err.message) ? err.message : String(err)
	return msg.includes('mongo_cell_decision_not_found')
		|| msg.includes('not_found')
		|| msg.includes('collection')
}

function createEmptySession(sessionId, userId) {
	return {
		session_id: sessionId,
		user_id: userId,
		messages: [],
		pending_bills: [],
		saved_bills: [],
		created_at: new Date(),
		updated_at: new Date()
	}
}

function getNowTimeText() {
	const now = new Date()
	const h = String(now.getHours()).padStart(2, '0')
	const m = String(now.getMinutes()).padStart(2, '0')
	return `今天 ${h}:${m}`
}

/** 用户口语含相对日期时，纠正 AI 误填为「今天」的 time */
function correctBillTimeFromUserText(userText, time) {
	const text = String(userText || '')
	const current = String(time || '')
	const phrase = extractRelativeDatePhrase(text)

	if (phrase) {
		const normalizedPhrase = phrase.replace(/的/g, '')
		if (!current || /今天|今日/.test(current)) {
			return normalizedPhrase
		}
	}

	return current || getNowTimeText()
}

function normalizeBill(bill, index) {
	const amount = parseFloat(bill.amount)
	const time = bill.time || bill.time_text || getNowTimeText()
	const normalized = {
		temp_id: bill.temp_id || `b${index + 1}`,
		type: bill.type === 'income' ? 'income' : 'expense',
		amount: Number.isFinite(amount) ? amount.toFixed(2) : '0.00',
		category: normalizeCategoryName(bill.category, bill.type === 'income' ? 'income' : 'expense'),
		title: bill.title || bill.remark || '未命名',
		remark: bill.remark || '',
		time,
		date_iso: resolveBillDate(time).toISOString()
	}
	if (bill.transaction_id) normalized.transaction_id = bill.transaction_id
	if (bill.save_action) normalized.save_action = bill.save_action
	return normalized
}

function normalizeSavedBill(bill) {
	const normalized = normalizeBill(bill, 0)
	return {
		temp_id: normalized.temp_id,
		transaction_id: bill.transaction_id,
		type: normalized.type,
		amount: normalized.amount,
		category: normalized.category,
		title: normalized.title,
		remark: normalized.remark,
		time: normalized.time,
		saved_at: bill.saved_at || Date.now()
	}
}

/**
 * 修改/删除已入库账单时，从 saved_bills 补全 transaction_id 与 save_action
 */
function enrichBillsWithSavedIds(session, bills, intent) {
	const saved = session.saved_bills || []
	if (!saved.length) {
		return bills.map((bill) => ({
			...bill,
			save_action: bill.save_action || 'create'
		}))
	}

	return bills.map((bill) => {
		const enriched = {
			...bill,
			save_action: bill.save_action || 'create'
		}

		if (bill.transaction_id) {
			if (intent === 'delete') enriched.save_action = 'delete'
			else if (['update', 'correct'].includes(intent)) enriched.save_action = 'update'
			return enriched
		}

		if (!['update', 'correct', 'delete'].includes(intent)) {
			return enriched
		}

		const byTemp = saved.find((s) => s.temp_id === bill.temp_id)
		if (byTemp) {
			enriched.transaction_id = byTemp.transaction_id
			enriched.save_action = intent === 'delete' ? 'delete' : 'update'
			return enriched
		}

		if (bills.length === 1) {
			const last = saved[saved.length - 1]
			enriched.transaction_id = last.transaction_id
			enriched.save_action = intent === 'delete' ? 'delete' : 'update'
			if (!enriched.temp_id) enriched.temp_id = last.temp_id
		}

		return enriched
	})
}

function normalizeBills(bills) {
	return (bills || []).map((bill, index) => normalizeBill(bill, index))
}

/**
 * 合并 AI 返回的 pending_bills 与会话已有列表（仅按 intent 与 temp_id，不做字词推断）
 */
function reconcilePendingBills(session, parsed) {
	const prev = normalizeBills(session.pending_bills || [])
	const aiBills = normalizeBills(parsed.pending_bills || [])
	const intent = parsed.intent || 'chat'

	if (['statistics', 'chat', 'query'].includes(intent)) {
		return prev
	}

	if (['delete', 'update', 'correct'].includes(intent)) {
		if (intent === 'delete' && !aiBills.length && (session.saved_bills || []).length) {
			const last = session.saved_bills[session.saved_bills.length - 1]
			return normalizeBills([{
				...last,
				save_action: 'delete',
				transaction_id: last.transaction_id
			}])
		}
		return aiBills
	}

	if (['add', 'append'].includes(intent)) {
		if (!prev.length) return aiBills

		const merged = [...prev]
		const idIndex = new Map(merged.map((b, i) => [b.temp_id, i]))
		for (const bill of aiBills) {
			if (idIndex.has(bill.temp_id)) {
				merged[idIndex.get(bill.temp_id)] = bill
			} else {
				idIndex.set(bill.temp_id, merged.length)
				merged.push(bill)
			}
		}
		return merged
	}

	return aiBills.length ? aiBills : prev
}

/**
 * 解析 LangChain 链返回的文本为 JSON 对象
 *
 * DeepSeek 通过 chain.invoke() 返回 AIMessage，正文在 response.content。
 * prompt 要求只输出 JSON，但模型有时会包在 ```json``` 里或夹杂说明文字，
 * 这里依次尝试：纯 JSON → markdown 代码块 → 截取第一个 { ... }。
 *
 * @param {string} text - response.content
 * @returns {{ reply, intent, pending_bills, statistics_period? }}
 */
function parseAIJson(text) {
	if (!text) throw new Error('AI 无返回内容')
	const raw = String(text).trim()
	try {
		return JSON.parse(raw)
	} catch (e) {}

	const fenced = raw.match(/```json\s*([\s\S]*?)\s*```/i)
	if (fenced) {
		return JSON.parse(fenced[1])
	}

	const start = raw.indexOf('{')
	const end = raw.lastIndexOf('}')
	if (start >= 0 && end > start) {
		return JSON.parse(raw.slice(start, end + 1))
	}

	throw new Error('AI 返回格式无法解析')
}

function getTodayDateParts() {
	const now = new Date()
	return {
		year: now.getFullYear(),
		month: now.getMonth() + 1,
		day: now.getDate()
	}
}

/** @returns {{ range: 'day'|'month'|'year', year: number, month?: number, day?: number }} */
function resolveStatisticsPeriod(period) {
	const today = getTodayDateParts()
	if (!period || !period.year) {
		return { range: 'month', year: today.year, month: today.month }
	}

	const range = period.range || 'month'
	const spec = {
		range,
		year: Number(period.year) || today.year
	}

	if (range === 'year') {
		return spec
	}

	spec.month = Number(period.month) || today.month
	if (range === 'month') {
		return spec
	}

	spec.day = Number(period.day) || today.day
	return spec
}

function getStatisticsDateRange(periodSpec) {
	const { range, year, month, day } = periodSpec

	if (range === 'day') {
		return {
			startDate: new Date(year, month - 1, day, 0, 0, 0),
			endDate: new Date(year, month - 1, day, 23, 59, 59)
		}
	}
	if (range === 'year') {
		return {
			startDate: new Date(year, 0, 1, 0, 0, 0),
			endDate: new Date(year, 11, 31, 23, 59, 59)
		}
	}
	return {
		startDate: new Date(year, month - 1, 1, 0, 0, 0),
		endDate: new Date(year, month, 0, 23, 59, 59)
	}
}

function getStatisticsPeriodLabel(periodSpec) {
	const { range, year, month, day } = periodSpec
	if (range === 'day') return `${year}年${month}月${day}日`
	if (range === 'year') return `${year}年`
	return `${year}年${month}月`
}

async function fetchStatistics(userId, periodSpec) {
	if (!userId) {
		return {
			range: periodSpec.range,
			year: periodSpec.year,
			month: periodSpec.month,
			day: periodSpec.day,
			label: getStatisticsPeriodLabel(periodSpec),
			income: '0.00',
			expense: '0.00',
			balance: '0.00',
			count: 0,
			topCategories: []
		}
	}

	const { startDate, endDate } = getStatisticsDateRange(periodSpec)
	const dateRange = dbCmd.gte(startDate).and(dbCmd.lte(endDate))

	const baseWhere = {
		user_id: userId,
		is_deleted: dbCmd.neq(true)
	}

	let res = { data: [] }
	try {
		// 注意：uniCloud 多次 .where() 会覆盖而非合并，必须一次写完条件
		res = await db.collection('transactions')
			.where({ ...baseWhere, date: dateRange })
			.get()

		if (!(res.data && res.data.length)) {
			res = await db.collection('transactions')
				.where({ ...baseWhere, created_at: dateRange })
				.get()
		}
	} catch (err) {
		if (!isDbMissingError(err)) throw err
		console.warn('transactions 集合未创建，统计返回空数据')
	}

	let income = 0
	let expense = 0
	const categoryMap = {}

	;(res.data || [])
		.filter((item) => item.is_deleted !== true)
		.forEach((item) => {
		if (item.type === 'income') {
			income += item.amount
		} else if (item.type === 'expense') {
			expense += item.amount
			const cat = item.category || '其他'
			categoryMap[cat] = (categoryMap[cat] || 0) + item.amount
		}
	})

	const topCategories = Object.entries(categoryMap)
		.sort((a, b) => b[1] - a[1])
		.slice(0, 3)
		.map(([category, amount]) => ({
			category,
			amount: amount.toFixed(2)
		}))

	return {
		range: periodSpec.range,
		year: periodSpec.year,
		month: periodSpec.month,
		day: periodSpec.day,
		label: getStatisticsPeriodLabel(periodSpec),
		income: income.toFixed(2),
		expense: expense.toFixed(2),
		balance: (income - expense).toFixed(2),
		count: (res.data || []).filter((item) => item.is_deleted !== true).length,
		topCategories
	}
}

function formatStatisticsReply(stats) {
	const label = stats.label || getStatisticsPeriodLabel(stats)
	if (stats.count === 0) {
		return `📊 ${label}还没有已保存的账单记录哦~`
	}

	let reply = `📊 ${label}账本统计：\n支出 ¥${stats.expense}，收入 ¥${stats.income}，结余 ¥${stats.balance}\n共 ${stats.count} 笔记录`

	if (stats.topCategories.length > 0) {
		const topText = stats.topCategories
			.map((c) => `${c.category} ¥${c.amount}`)
			.join('、')
		reply += `\n支出前三：${topText}`
	}

	return reply
}

/**
 * LangChain 输出后的统计补强（仅 intent === 'statistics' 时执行）
 *
 * AI 只负责判断「用户在问统计」并给出 statistics_period；
 * 真实金额由本函数查 transactions 表，再覆盖 reply。
 * callDeepSeek 之后、写会话之前调用。
 */
async function enrichStatisticsResult(result, userId) {
	if (result.intent !== 'statistics') return result

	const period = resolveStatisticsPeriod(result.statistics_period)
	const stats = await fetchStatistics(userId, period)

	return {
		...result,
		reply: formatStatisticsReply(stats),
		statistics: stats
	}
}

async function loadSession(sessionId, userId) {
	if (!userId) return null

	const cacheKey = sessionCacheKey(sessionId, userId)

	if (memorySessions.has(cacheKey)) {
		const session = memorySessions.get(cacheKey)
		session.pending_bills = normalizeBills(session.pending_bills || [])
		session.saved_bills = session.saved_bills || []
		session.messages = session.messages || []
		return session
	}

	try {
		let res = await db.collection('assistant_sessions')
			.where(sessionWhere(sessionId, userId))
			.limit(1)
			.get()

		// 兼容旧会话：无 user_id 时归属当前登录用户
		if (!(res.data && res.data.length)) {
			const legacyRes = await db.collection('assistant_sessions')
				.where({
					session_id: sessionId,
					user_id: dbCmd.exists(false)
				})
				.limit(1)
				.get()

			if (legacyRes.data && legacyRes.data.length > 0) {
				const legacy = legacyRes.data[0]
				legacy.user_id = userId
				await db.collection('assistant_sessions').doc(legacy._id).update({
					user_id: userId,
					updated_at: new Date()
				})
				legacy.pending_bills = normalizeBills(legacy.pending_bills || [])
				legacy.saved_bills = legacy.saved_bills || []
				legacy.messages = legacy.messages || []
				memorySessions.set(cacheKey, legacy)
				return legacy
			}
		}

		if (res.data && res.data.length > 0) {
			const session = res.data[0]
			session.pending_bills = normalizeBills(session.pending_bills || [])
			session.saved_bills = session.saved_bills || []
			session.messages = session.messages || []
			memorySessions.set(cacheKey, session)
			return session
		}
	} catch (err) {
		if (!isDbMissingError(err)) throw err
		console.warn('assistant_sessions 集合未创建，使用内存会话')
	}

	const empty = createEmptySession(sessionId, userId)
	memorySessions.set(cacheKey, empty)
	return empty
}

async function saveSession(session) {
	if (!session.user_id || !session.session_id) return

	const payload = {
		user_id: session.user_id,
		messages: (session.messages || []).slice(-20),
		pending_bills: session.pending_bills || [],
		saved_bills: (session.saved_bills || []).slice(-30),
		updated_at: new Date()
	}

	const cacheKey = sessionCacheKey(session.session_id, session.user_id)

	try {
		const exist = await db.collection('assistant_sessions')
			.where(sessionWhere(session.session_id, session.user_id))
			.limit(1)
			.get()

		if (exist.data && exist.data.length > 0) {
			await db.collection('assistant_sessions')
				.doc(exist.data[0]._id)
				.update(payload)
		} else {
			await db.collection('assistant_sessions').add({
				session_id: session.session_id,
				...payload,
				created_at: new Date()
			})
		}
	} catch (err) {
		if (!isDbMissingError(err)) throw err
		console.warn('assistant_sessions 写入失败，降级内存会话')
	}

	memorySessions.set(cacheKey, {
		...session,
		...payload
	})
}

/**
 * LangChain + DeepSeek 核心调用入口
 *
 * 调用链（与 prompt.js 对应）：
 *   1. ChatOpenAI          封装 DeepSeek API（OpenAI 兼容接口）
 *   2. createAssistantChain  ChatPromptTemplate.pipe(llm)
 *   3. buildChainInput      填入 system_prompt / context / history / input
 *   4. chain.invoke()      发给模型，拿回 AIMessage
 *   5. parseAIJson         把 content 解析成结构化结果
 *
 * @param {object} session  - 当前会话（含 messages、pending_bills）
 * @param {string} userText - 用户本轮输入
 * @returns {{ reply, intent, pending_bills, statistics_period }}
 */
async function callDeepSeek(session, userText) {
	const { ChatOpenAI } = require('@langchain/openai')

	if (!config.deepseekApiKey) {
		throw new Error('NO_API_KEY')
	}

	// ① 实例化 LLM（LangChain 的 ChatOpenAI 适配 DeepSeek）
	const llm = new ChatOpenAI({
		apiKey: config.deepseekApiKey,
		model: config.deepseekModel || 'deepseek-chat',
		temperature: 0.2,
		configuration: {
			baseURL: config.deepseekBaseUrl || 'https://api.deepseek.com'
		}
	})

	// ② 组装链：Prompt 模板 → LLM
	const chain = createAssistantChain(llm)

	// ③ 传入变量并调用；返回值为 AIMessage，正文在 .content
	const response = await chain.invoke(buildChainInput(session, userText))

	// ④ 解析模型输出的 JSON
	const parsed = parseAIJson(response.content)

	// ⑤ 规范化 pending_bills，完全以 AI 返回的 intent 为准
	const reconciled = reconcilePendingBills(session, parsed)
	const enriched = enrichBillsWithSavedIds(session, reconciled, parsed.intent || 'chat')
	const intent = parsed.intent || 'chat'
	const shouldCorrectTime = ['add', 'append', 'update', 'correct'].includes(intent)
	const pendingBills = normalizeBills(
		shouldCorrectTime
			? enriched.map((bill) => ({
				...bill,
				time: correctBillTimeFromUserText(userText, bill.time)
			}))
			: enriched
	)

	return {
		reply: parsed.reply || '好的，已更新账单列表。',
		intent,
		pending_bills: pendingBills,
		statistics_period: parsed.statistics_period || null
	}
}

async function handleChat(event, context) {
	const { text, sessionId } = event
	const userId = await requireUserId(event, context, db)
	if (!userId) return unauthorized()

	if (!text || !text.trim()) {
		return { code: 400, message: '请输入内容', data: null }
	}
	if (!sessionId) {
		return { code: 400, message: '缺少 sessionId', data: null }
	}
	
	// 输入内容长度限制
	const trimmedText = text.trim()
	if (trimmedText.length > 500) {
		return { code: 400, message: '输入内容过长，最多500个字符', data: null }
	}
	
	// 内容安全检查（须传微信 openid，不能传 userId）
	const openid = await resolveOpenid(userId, db)
	const securityCheck = await checkText(trimmedText, openid, 2)
	if (!securityCheck.pass) {
		return { 
			code: 400, 
			message: securityCheck.errMsg || '输入内容包含违规信息', 
			data: null 
		}
	}
	
	// 清洗输入
	const cleanText = sanitizeInput(trimmedText, 500)

	const session = await loadSession(sessionId, userId)
	if (!session) return unauthorized()
	session.user_id = userId
	let result

	// LangChain 主流程：AI 理解意图 → 统计类再查库 → 失败则固定提示
	try {
		result = await callDeepSeek(session, cleanText)
		result = await enrichStatisticsResult(result, userId)
	} catch (err) {
		console.warn('DeepSeek 调用失败:', err.message)
		result = {
			reply: '喵~ 助手暂时开小差了，请稍后再试~',
			intent: 'chat',
			pending_bills: session.pending_bills || []
		}
	}

	session.messages.push({
		role: 'user',
		content: cleanText,
		time: Date.now()
	})
	session.messages.push({
		role: 'assistant',
		content: result.reply,
		time: Date.now()
	})
	session.pending_bills = result.pending_bills
	session.updated_at = new Date()

	await saveSession(session)

	return {
		code: 200,
		message: 'success',
		data: {
			reply: result.reply,
			intent: result.intent,
			pending_bills: result.pending_bills,
			statistics: result.statistics || null,
			session_id: sessionId
		}
	}
}

async function handleClear(event, context) {
	const { sessionId } = event
	const userId = await requireUserId(event, context, db)
	if (!userId) return unauthorized()

	if (!sessionId) {
		return { code: 400, message: '缺少 sessionId', data: null }
	}

	memorySessions.delete(sessionCacheKey(sessionId, userId))

	try {
		const exist = await db.collection('assistant_sessions')
			.where(sessionWhere(sessionId, userId))
			.limit(1)
			.get()

		if (exist.data && exist.data.length > 0) {
			await db.collection('assistant_sessions').doc(exist.data[0]._id).update({
				messages: [],
				pending_bills: [],
				saved_bills: [],
				updated_at: new Date()
			})
		} else {
			await saveSession({
				session_id: sessionId,
				user_id: userId,
				messages: [],
				pending_bills: [],
				saved_bills: []
			})
		}
	} catch (err) {
		if (!isDbMissingError(err)) throw err
	}

	return {
		code: 200,
		message: 'success',
		data: {
			reply: '已清空对话和待确认账单~',
			pending_bills: [],
			session_id: sessionId
		}
	}
}

async function handleClearPending(event, context) {
	const { sessionId } = event
	if (!sessionId) {
		return { code: 400, message: '缺少 sessionId', data: null }
	}

	const userId = await requireUserId(event, context, db)
	if (!userId) return unauthorized()

	const session = await loadSession(sessionId, userId)
	if (!session) return unauthorized()

	session.pending_bills = []
	session.updated_at = new Date()
	memorySessions.set(sessionCacheKey(sessionId, userId), session)

	try {
		const exist = await db.collection('assistant_sessions')
			.where(sessionWhere(sessionId, userId))
			.limit(1)
			.get()

		if (exist.data && exist.data.length > 0) {
			await db.collection('assistant_sessions').doc(exist.data[0]._id).update({
				pending_bills: [],
				updated_at: new Date()
			})
		}
	} catch (err) {
		if (!isDbMissingError(err)) throw err
	}

	return {
		code: 200,
		message: 'success',
		data: { pending_bills: [], session_id: sessionId }
	}
}

async function handleGetSession(event, context) {
	const { sessionId } = event
	if (!sessionId) {
		return { code: 400, message: '缺少 sessionId', data: null }
	}

	const userId = await requireUserId(event, context, db)
	if (!userId) return unauthorized()

	const session = await loadSession(sessionId, userId)
	if (!session) return unauthorized()
	return {
		code: 200,
		message: 'success',
		data: {
			pending_bills: session.pending_bills || [],
			saved_bills: session.saved_bills || [],
			messages: session.messages || [],
			session_id: sessionId
		}
	}
}

/** 保存成功后回写 saved_bills，供后续修改/删除关联 transaction_id */
async function handleRecordSaved(event, context) {
	const { sessionId, saved = [], removed = [] } = event
	if (!sessionId) {
		return { code: 400, message: '缺少 sessionId', data: null }
	}

	const userId = await requireUserId(event, context, db)
	if (!userId) return unauthorized()

	const session = await loadSession(sessionId, userId)
	if (!session) return unauthorized()
	let savedBills = [...(session.saved_bills || [])]

	if (removed.length) {
		const removedSet = new Set(removed)
		savedBills = savedBills.filter((item) => !removedSet.has(item.transaction_id))
	}

	for (const item of saved) {
		if (!item.transaction_id) continue
		const entry = normalizeSavedBill(item)
		const idx = savedBills.findIndex((s) => s.transaction_id === entry.transaction_id)
		if (idx >= 0) {
			savedBills[idx] = entry
		} else {
			savedBills.push(entry)
		}
	}

	session.saved_bills = savedBills.slice(-30)
	session.updated_at = new Date()
	session.user_id = userId
	memorySessions.set(sessionCacheKey(sessionId, userId), session)
	await saveSession(session)

	return {
		code: 200,
		message: 'success',
		data: { saved_bills: session.saved_bills, session_id: sessionId }
	}
}

/**
 * 云函数入口：按 action 分发
 * - chat：用户发一句话 → LangChain+DeepSeek 判意图，statistics 时再查库
 * - clearPending：保存账单后仅清空待确认列表，保留对话
 * - recordSaved：保存成功后回写 saved_bills
 * - getSession：页面加载时恢复会话
 */
exports.main = async (event, context) => {
	const { action = 'chat' } = event

	try {
		switch (action) {
			case 'chat':
				return await handleChat(event, context)
			case 'clear':
				return await handleClear(event, context)
			case 'clearPending':
				return await handleClearPending(event, context)
			case 'recordSaved':
				return await handleRecordSaved(event, context)
			case 'getSession':
				return await handleGetSession(event, context)
			default:
				return { code: 400, message: '未知 action', data: null }
		}
	} catch (err) {
		console.error('assistantChat 失败:', err)
		return {
			code: 500,
			message: err.message || '助手服务异常',
			data: null
		}
	}
}
