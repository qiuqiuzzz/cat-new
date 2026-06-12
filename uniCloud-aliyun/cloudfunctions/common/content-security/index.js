'use strict'

/**
 * 微信小程序内容安全检查公共模块
 * 调用微信 msg_sec_check 接口（优先 v2，无 openid 时降级 v1）
 */

let config = {}
try {
	config = require('./config')
} catch (e) {
	try {
		config = require('../../userAuth/config')
	} catch (e2) {
		config = {}
	}
}

let cachedToken = { token: '', expiresAt: 0 }

function getWeixinCredentials() {
	const appid = config.weixinAppId || config.appid
	const secret = config.weixinAppSecret || config.appsecret
	return { appid, secret }
}

async function getAccessToken() {
	const { appid, secret } = getWeixinCredentials()
	if (!appid || !secret || secret === 'YOUR_WECHAT_APP_SECRET') {
		throw Object.assign(new Error('access_token: 微信 AppSecret 未配置'), { errCode: -1 })
	}

	const now = Date.now()
	if (cachedToken.token && cachedToken.expiresAt > now + 60000) {
		return cachedToken.token
	}

	const res = await uniCloud.httpclient.request(
		'https://api.weixin.qq.com/cgi-bin/token',
		{
			method: 'GET',
			data: {
				grant_type: 'client_credential',
				appid,
				secret
			},
			dataType: 'json'
		}
	)

	if (!res.data || !res.data.access_token) {
		const msg = (res.data && res.data.errmsg) || '获取 access_token 失败'
		throw Object.assign(new Error(`access_token: ${msg}`), { errCode: (res.data && res.data.errcode) || -1 })
	}

	cachedToken = {
		token: res.data.access_token,
		expiresAt: now + ((res.data.expires_in || 7200) * 1000)
	}
	return cachedToken.token
}

async function callMsgSecCheck(content, openid, scene, useV2) {
	const accessToken = await getAccessToken()
	const payload = useV2
		? { content, version: 2, scene, openid }
		: { content }

	const res = await uniCloud.httpclient.request(
		`https://api.weixin.qq.com/wxa/msg_sec_check?access_token=${accessToken}`,
		{
			method: 'POST',
			contentType: 'json',
			data: payload,
			dataType: 'json'
		}
	)

	return res.data || {}
}

function parseSecCheckResponse(res) {
	if (res.errcode === 87014) {
		return {
			pass: false,
			errCode: 87014,
			errMsg: '内容包含违规信息，请修改后重试'
		}
	}

	if (res.result && res.result.suggest) {
		const suggest = res.result.suggest
		if (suggest === 'pass') {
			return { pass: true }
		}
		if (suggest === 'risky') {
			return {
				pass: false,
				errCode: 87014,
				errMsg: '内容包含违规信息，请修改后重试'
			}
		}
		if (suggest === 'review') {
			return {
				pass: false,
				errCode: 87014,
				errMsg: '内容存在风险，请修改后重试'
			}
		}
	}

	if (res.errcode === 0 || res.errcode === undefined) {
		return { pass: true }
	}

	return {
		pass: false,
		errCode: res.errcode || -1,
		errMsg: res.errmsg || '内容检测异常，请稍后重试'
	}
}

function isAccessTokenError(errcode, message) {
	if ([40001, 40014, 41001, 42001].includes(errcode)) {
		return true
	}
	const msg = message || ''
	return errcode === -1 || msg.includes('access_token')
}

/**
 * 检查文本内容是否合规
 * @param {string} content - 要检查的文本内容
 * @param {string} openid - 用户的微信 openid（v2 必填，传 userId 会导致接口报错）
 * @param {number} scene - 场景值，1-资料；2-评论；3-论坛；4-社交日志
 */
async function checkText(content, openid = '', scene = 2) {
	if (!content || typeof content !== 'string') {
		return { pass: true }
	}

	const trimmedContent = content.trim()
	if (!trimmedContent) {
		return { pass: true }
	}

	if (trimmedContent.length > 5000) {
		return {
			pass: false,
			errCode: -1,
			errMsg: '内容过长，最多5000个字符'
		}
	}

	const useV2 = !!openid

	try {
		let res = await callMsgSecCheck(trimmedContent, openid, scene, useV2)

		// openid 无效时降级 v1（常见原因：误传了 userId 而非 openid）
		if (useV2 && res.errcode === 40003) {
			console.warn('openid 无效，降级使用 v1 内容安全检测')
			res = await callMsgSecCheck(trimmedContent, '', scene, false)
		}

		if (res.errcode && res.errcode !== 0 && res.errcode !== 87014) {
			console.error('微信内容安全接口错误:', res.errcode, res.errmsg)

			if (isAccessTokenError(res.errcode, res.errmsg)) {
				cachedToken = { token: '', expiresAt: 0 }
				console.warn('内容安全检查接口未配置或不可用，跳过检查')
				return { pass: true }
			}

			return {
				pass: false,
				errCode: res.errcode,
				errMsg: res.errmsg || '内容安全检查失败，请稍后重试'
			}
		}

		return parseSecCheckResponse(res)
	} catch (error) {
		console.error('内容安全检查失败:', error)

		if (isAccessTokenError(error.errCode, error.message)) {
			console.warn('内容安全检查接口未配置或不可用，跳过检查')
			return { pass: true }
		}

		return {
			pass: false,
			errCode: error.errCode || -1,
			errMsg: error.errMsg || error.message || '内容安全检查失败，请稍后重试'
		}
	}
}

async function checkMultipleFields(fields, openid = '', scene = 2) {
	if (!fields || typeof fields !== 'object') {
		return { pass: true }
	}

	const failedFields = []

	for (const [fieldName, content] of Object.entries(fields)) {
		if (!content) continue

		const result = await checkText(content, openid, scene)
		if (!result.pass) {
			failedFields.push(fieldName)
		}
	}

	if (failedFields.length > 0) {
		return {
			pass: false,
			failedFields,
			errMsg: `以下字段包含违规内容: ${failedFields.join(', ')}`
		}
	}

	return { pass: true }
}

function sanitizeInput(content, maxLength = 500) {
	if (!content || typeof content !== 'string') {
		return ''
	}

	let cleaned = content.trim()

	if (maxLength > 0 && cleaned.length > maxLength) {
		cleaned = cleaned.substring(0, maxLength)
	}

	cleaned = cleaned.replace(/<script[^>]*>.*?<\/script>/gi, '')
	cleaned = cleaned.replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
	cleaned = cleaned.replace(/javascript:/gi, '')
	cleaned = cleaned.replace(/on\w+\s*=/gi, '')
	cleaned = cleaned.replace(/\$/g, '＄')

	return cleaned
}

function validateRequiredFields(data, requiredFields) {
	const missing = []

	for (const field of requiredFields) {
		if (!data[field] || (typeof data[field] === 'string' && !data[field].trim())) {
			missing.push(field)
		}
	}

	if (missing.length > 0) {
		return {
			valid: false,
			missing,
			errMsg: `缺少必填字段: ${missing.join(', ')}`
		}
	}

	return { valid: true }
}

module.exports = {
	checkText,
	checkMultipleFields,
	sanitizeInput,
	validateRequiredFields
}
