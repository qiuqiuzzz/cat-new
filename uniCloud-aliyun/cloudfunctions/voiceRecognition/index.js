'use strict'

/**
 * 语音识别云函数：接收小程序录音 base64，调用百度 ASR 返回文字
 */
const config = require('./config')

let cachedToken = null
let tokenExpireTime = 0

/** 获取百度 API access_token（带内存缓存） */
async function getAccessToken() {
	if (cachedToken && Date.now() < tokenExpireTime) {
		return cachedToken
	}

	const url = `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${config.apiKey}&client_secret=${config.secretKey}`
	const res = await uniCloud.httpclient.request(url, {
		method: 'GET',
		dataType: 'json'
	})

	if (res.data && res.data.access_token) {
		cachedToken = res.data.access_token
		tokenExpireTime = Date.now() + (res.data.expires_in - 300) * 1000
		return cachedToken
	}

	throw new Error('获取百度 access_token 失败: ' + JSON.stringify(res.data))
}

/** 调用百度语音识别接口 */
async function recognizeSpeech(audioBuffer, format, rate, audioLength) {
	const token = await getAccessToken()
	const len = audioLength || audioBuffer.length

	// cuid 仅允许字母数字，不能含连字符等特殊字符
	const cuid = 'cat' + config.appId

	const body = {
		format,
		rate: Number(rate),
		channel: 1,
		cuid,
		token,
		speech: audioBuffer.toString('base64'),
		len: Number(len),
		dev_pid: 1537
	}

	console.log('百度ASR请求:', { format, rate: body.rate, len: body.len, cuid })

	const res = await uniCloud.httpclient.request(
		'https://vop.baidu.com/server_api',
		{
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Accept': 'application/json'
			},
			content: JSON.stringify(body),
			dataType: 'json',
			timeout: 30000
		}
	)

	console.log('百度ASR响应:', JSON.stringify(res.data))

	if (!res.data) {
		throw new Error('百度接口无响应')
	}

	if (res.data.err_no !== 0) {
		throw new Error(res.data.err_msg || `百度识别错误(${res.data.err_no})`)
	}

	const text = (res.data.result && res.data.result[0]) ? res.data.result[0].trim() : ''
	if (!text) {
		throw new Error('未识别到语音内容，请靠近麦克风清晰说话后重试')
	}

	return text
}

exports.main = async (event) => {
	const { audioBase64, format = 'pcm', rate = 16000, audioLength } = event

	if (!audioBase64) {
		return {
			code: 400,
			message: '缺少音频数据',
			data: null
		}
	}

	const supportedFormats = ['pcm', 'wav', 'amr']
	if (!supportedFormats.includes(format)) {
		return {
			code: 400,
			message: `不支持的音频格式: ${format}，请使用 pcm/wav/amr`,
			data: null
		}
	}

	try {
		const audioBuffer = Buffer.from(audioBase64, 'base64')
		const byteLen = audioLength || audioBuffer.length

		console.log('收到音频:', { format, rate, byteLen, bufferLen: audioBuffer.length })

		if (byteLen < 8000) {
			return {
				code: 400,
				message: '录音时间过短，请按住至少 1 秒',
				data: null
			}
		}

		if (audioBuffer.length < 8000) {
			return {
				code: 400,
				message: '音频数据不完整，请重试',
				data: null
			}
		}

		const result = await recognizeSpeech(audioBuffer, format, rate, byteLen)

		return {
			code: 200,
			message: 'success',
			data: { result }
		}
	} catch (err) {
		console.error('语音识别失败:', err)
		return {
			code: 500,
			message: err.message || '识别失败',
			data: null
		}
	}
}
