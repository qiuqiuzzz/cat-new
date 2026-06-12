const WEEKDAY_MAP = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 }

function getMondayOfWeek(date) {
	const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
	const dow = d.getDay()
	d.setDate(d.getDate() - (dow === 0 ? 6 : dow - 1))
	return d
}

function withTime(baseDate, hours, minutes) {
	const d = new Date(baseDate)
	d.setHours(hours, minutes, 0, 0)
	return d
}

function resolveWeekday(weekOffset, weekdayChar, now, hours, minutes) {
	const weekday = WEEKDAY_MAP[weekdayChar]
	if (weekday === undefined) return null

	const monday = getMondayOfWeek(now)
	const mondayOffset = weekday === 0 ? 6 : weekday - 1
	const target = new Date(monday)
	target.setDate(monday.getDate() + weekOffset * 7 + mondayOffset)
	return withTime(target, hours, minutes)
}

function parseWeekExpression(text, now, hours, minutes) {
	const match = text.match(
		/(上上周|上上星期|上周|上个星期|上个礼拜|这周|本周|这个星期|这个礼拜)的?(?:周|星期|礼拜)?([一二三四五六日天])/
	)
	if (!match) return null

	const weekMap = {
		上上周: -2,
		上上星期: -2,
		上周: -1,
		上个星期: -1,
		上个礼拜: -1,
		这周: 0,
		本周: 0,
		这个星期: 0,
		这个礼拜: 0
	}

	return resolveWeekday(weekMap[match[1]], match[2], now, hours, minutes)
}

/** 从口语中提取相对日期短语，供 AI 纠错兜底 */
export function extractRelativeDatePhrase(text) {
	const source = String(text || '')

	const weekMatch = source.match(
		/(上上周|上上星期|上周|上个星期|上个礼拜|这周|本周|这个星期|这个礼拜)的?(?:周|星期|礼拜)?([一二三四五六日天])/
	)
	if (weekMatch) {
		const prefixMap = {
			上周: '上',
			上上周: '上上',
			上个星期: '上',
			上个礼拜: '上',
			上上星期: '上上',
			这周: '这',
			本周: '本',
			这个星期: '这',
			这个礼拜: '这'
		}
		return `${prefixMap[weekMatch[1]] || weekMatch[1]}周${weekMatch[2]}`
	}

	const patterns = [
		/大前天/,
		/前天|前日/,
		/昨天|昨日/,
		/\d+天前/,
		/明天|明日/
	]

	for (const pattern of patterns) {
		const matched = source.match(pattern)
		if (matched) return matched[0]
	}

	return null
}

/**
 * 将助手账单 time 文本（如「昨天 14:30」「上周五」「6月10日」）解析为 Date
 */
export function resolveBillDate(timeText) {
	const now = new Date()
	const text = String(timeText || '').trim()

	if (!text) {
		return now
	}

	const timeMatch = text.match(/(\d{1,2}):(\d{2})/)
	let hours = now.getHours()
	let minutes = now.getMinutes()
	if (timeMatch) {
		hours = parseInt(timeMatch[1], 10)
		minutes = parseInt(timeMatch[2], 10)
	}

	const weekDate = parseWeekExpression(text, now, hours, minutes)
	if (weekDate) return weekDate

	let target = withTime(
		new Date(now.getFullYear(), now.getMonth(), now.getDate()),
		hours,
		minutes
	)

	if (/大前天/.test(text)) {
		target.setDate(target.getDate() - 3)
	} else if (/前天|前日/.test(text)) {
		target.setDate(target.getDate() - 2)
	} else if (/昨天|昨日/.test(text)) {
		target.setDate(target.getDate() - 1)
	} else if (/明天|明日/.test(text)) {
		target.setDate(target.getDate() + 1)
	} else if (/今天|今日/.test(text)) {
		// keep today
	} else {
		const daysAgoMatch = text.match(/(\d+)天前/)
		if (daysAgoMatch) {
			target.setDate(target.getDate() - parseInt(daysAgoMatch[1], 10))
		} else {
			const fullMatch = text.match(/(\d{4})[年/-](\d{1,2})[月/-](\d{1,2})/)
			if (fullMatch) {
				target = new Date(
					+fullMatch[1],
					+fullMatch[2] - 1,
					+fullMatch[3],
					hours,
					minutes,
					0,
					0
				)
			} else {
				const shortMatch = text.match(/(\d{1,2})月(\d{1,2})日?/)
				if (shortMatch) {
					target = new Date(
						now.getFullYear(),
						+shortMatch[1] - 1,
						+shortMatch[2],
						hours,
						minutes,
						0,
						0
					)
				}
			}
		}
	}

	return target
}
