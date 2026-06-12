'use strict'

/**
 * 用户认证云函数：微信 code 登录、资料读写、token 签发与校验
 */
const crypto = require('crypto')
const db = uniCloud.database()
const dbCmd = db.command
const { resolveUserId } = require('cat-auth')

let config = {}
try {
	config = require('./config')
} catch (e) {
	config = {}
}

function generateToken() {
	return crypto.randomBytes(24).toString('hex')
}

function calcDaysSince(date) {
	if (!date) return 0
	const start = new Date(date)
	const now = new Date()
	const diff = now.getTime() - start.getTime()
	return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

function calcLevel(transactionCount) {
	if (transactionCount >= 500) return { level: 5, level_name: '招财猫' }
	if (transactionCount >= 200) return { level: 4, level_name: '理财喵' }
	if (transactionCount >= 50) return { level: 3, level_name: '记账喵' }
	if (transactionCount >= 10) return { level: 2, level_name: '小奶喵' }
	return { level: 1, level_name: '新喵友' }
}

async function countUserTransactions(userId) {
	const res = await db.collection('transactions')
		.where({
			user_id: userId,
			is_deleted: dbCmd.neq(true)
		})
		.count()
	return res.total || 0
}

function formatUserProfile(user, transactionCount) {
	const levelInfo = calcLevel(transactionCount)
	return {
		user_id: user._id,
		token: user.token,
		nickname: user.nickname || '喵友',
		avatar: user.avatar || '/static/logo.png',
		level: levelInfo.level,
		level_name: levelInfo.level_name,
		days_count: calcDaysSince(user.created_at),
		transaction_count: transactionCount,
		created_at: user.created_at,
		last_login: user.last_login
	}
}

async function exchangeWeixinCode(code) {
	const appid = config.weixinAppId
	const secret = config.weixinAppSecret

	if (!appid || !secret || secret === 'YOUR_WECHAT_APP_SECRET') {
		throw new Error('请配置 userAuth/config.js 中的微信小程序 AppSecret')
	}

	const res = await uniCloud.httpclient.request(
		'https://api.weixin.qq.com/sns/jscode2session',
		{
			method: 'GET',
			data: {
				appid,
				secret,
				js_code: code,
				grant_type: 'authorization_code'
			},
			dataType: 'json'
		}
	)

	if (!res.data || res.data.errcode) {
		throw new Error(res.data?.errmsg || '微信登录失败')
	}

	return {
		openid: res.data.openid,
		unionid: res.data.unionid || ''
	}
}

async function handleLogin(data) {
	const { code, nickname, avatar } = data || {}
	if (!code) {
		return { code: 400, msg: '缺少微信登录 code' }
	}

	const { openid, unionid } = await exchangeWeixinCode(code)
	const now = new Date()
	const token = generateToken()

	const exist = await db.collection('users').where({ openid }).limit(1).get()
	let user

	if (exist.data && exist.data.length > 0) {
		const doc = exist.data[0]
		const updateData = {
			token,
			last_login: now,
			updated_at: now
		}
		if (nickname) updateData.nickname = nickname
		if (avatar) updateData.avatar = avatar
		if (unionid && !doc.unionid) updateData.unionid = unionid

		await db.collection('users').doc(doc._id).update(updateData)
		user = { ...doc, ...updateData }
	} else {
		const newUser = {
			openid,
			unionid,
			nickname: nickname || '喵友',
			avatar: avatar || '/static/logo.png',
			level: 1,
			level_name: '新喵友',
			transaction_count: 0,
			token,
			created_at: now,
			last_login: now,
			updated_at: now
		}
		const addRes = await db.collection('users').add(newUser)
		user = { _id: addRes.id, ...newUser }
	}

	const transactionCount = await countUserTransactions(user._id)
	const levelInfo = calcLevel(transactionCount)
	await db.collection('users').doc(user._id).update({
		transaction_count: transactionCount,
		level: levelInfo.level,
		level_name: levelInfo.level_name,
		updated_at: now
	})

	return {
		code: 0,
		msg: '登录成功',
		data: formatUserProfile(user, transactionCount)
	}
}

async function handleGetProfile(event, context) {
	const userId = await resolveUserId(event, context, db)
	if (!userId || userId === 'guest') {
		return { code: 401, msg: '未登录' }
	}

	const res = await db.collection('users').doc(userId).get()
	const user = res.data && res.data[0]
	if (!user) {
		return { code: 404, msg: '用户不存在' }
	}

	const transactionCount = await countUserTransactions(userId)
	return {
		code: 0,
		msg: '获取成功',
		data: formatUserProfile(user, transactionCount)
	}
}

async function handleUpdateProfile(event, context) {
	const userId = await resolveUserId(event, context, db)
	if (!userId || userId === 'guest') {
		return { code: 401, msg: '未登录' }
	}

	const { nickname, avatar } = event.data || {}
	const updateData = { updated_at: new Date() }
	if (nickname && nickname.trim()) updateData.nickname = nickname.trim()
	if (avatar) updateData.avatar = avatar

	if (Object.keys(updateData).length <= 1) {
		return { code: 400, msg: '没有可更新的资料' }
	}

	await db.collection('users').doc(userId).update(updateData)
	const res = await db.collection('users').doc(userId).get()
	const user = res.data && res.data[0]
	const transactionCount = await countUserTransactions(userId)

	return {
		code: 0,
		msg: '更新成功',
		data: formatUserProfile(user, transactionCount)
	}
}

async function handleLogout(event, context) {
	const userId = await resolveUserId(event, context, db)
	if (userId && userId !== 'guest') {
		await db.collection('users').doc(userId).update({
			token: '',
			updated_at: new Date()
		})
	}
	return { code: 0, msg: '已退出登录' }
}

exports.main = async (event, context) => {
	const { action, data } = event

	try {
		switch (action) {
			case 'login':
				return await handleLogin(data)
			case 'getProfile':
				return await handleGetProfile(event, context)
			case 'updateProfile':
				return await handleUpdateProfile(event, context)
			case 'logout':
				return await handleLogout(event, context)
			default:
				return { code: 400, msg: '未知操作' }
		}
	} catch (error) {
		console.error('userAuth 失败:', error)
		return {
			code: 500,
			msg: error.message || '服务器错误'
		}
	}
}
