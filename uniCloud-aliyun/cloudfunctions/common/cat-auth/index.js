'use strict'

/**
 * 校验 token 并返回用户 ID；未登录返回空字符串（不再回退 guest）
 */
async function resolveUserId(event, context, db) {
	const userId = event.userId
	const token = event.token

	if (userId && token && db) {
		try {
			const res = await db.collection('users').doc(userId).get()
			const user = res.data && res.data[0]
			if (user && user.token === token) {
				return userId
			}
		} catch (err) {
			console.warn('resolveUserId 校验失败:', err.message)
		}
	}

	return ''
}

/** 业务云函数入口：必须登录，否则返回 null */
async function requireUserId(event, context, db) {
	const userId = await resolveUserId(event, context, db)
	if (!userId) return null
	return userId
}

/** 根据 userId 查询微信 openid，供内容安全检测等接口使用 */
async function resolveOpenid(userId, db) {
	if (!userId || !db) return ''
	try {
		const res = await db.collection('users').doc(userId).field({ openid: true }).get()
		const user = res.data && res.data[0]
		return (user && user.openid) || ''
	} catch (err) {
		console.warn('resolveOpenid 查询失败:', err.message)
		return ''
	}
}

module.exports = {
	resolveUserId,
	requireUserId,
	resolveOpenid
}
