/**
 * 微信登录与用户状态
 */
import { ref } from 'vue'

const STORAGE_KEY = 'cat_auth_user'

/** 全局登录弹窗可见性（微信小程序 App.vue 无法渲染 UI，需挂在各 tab 页） */
export const loginModalVisible = ref(false)

/** 从本地缓存读取登录用户 */
export function getStoredUser() {
	try {
		return uni.getStorageSync(STORAGE_KEY) || null
	} catch {
		return null
	}
}

/** 持久化登录用户到本地 */
export function saveUser(user) {
	uni.setStorageSync(STORAGE_KEY, user)
}

/** 清除本地登录态 */
export function clearUser() {
	uni.removeStorageSync(STORAGE_KEY)
}

/** 当前登录用户 ID */
export function getUserId() {
	return getStoredUser()?.user_id || ''
}

/** 当前登录 token */
export function getToken() {
	return getStoredUser()?.token || ''
}

/** 是否已登录（userId 与 token 均存在） */
export function isLoggedIn() {
	return !!(getUserId() && getToken())
}

/** 云函数请求自动附带 userId / token */
export function withAuth(data = {}) {
	const userId = getUserId()
	const token = getToken()
	if (userId && token) {
		return { ...data, userId, token }
	}
	return data
}

/** 将本地/微信临时头像上传到云存储，便于真机稳定展示 */
async function persistAvatar(avatar) {
	if (!avatar || avatar.startsWith('cloud://')) {
		return avatar || ''
	}

	let filePath = avatar
	if (avatar.startsWith('http')) {
		try {
			const downloadRes = await uni.downloadFile({ url: avatar })
			if (downloadRes.statusCode === 200 && downloadRes.tempFilePath) {
				filePath = downloadRes.tempFilePath
			} else {
				return avatar
			}
		} catch {
			return avatar
		}
	}

	if (filePath.startsWith('http') || filePath.startsWith('cloud://')) {
		return filePath
	}

	const uploadRes = await uniCloud.uploadFile({
		filePath,
		cloudPath: `avatars/wx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`
	})
	return uploadRes.fileID
}

/** 微信登录：uni.login 取 code，上传头像后调 userAuth 云函数 */
export async function wxLogin(profile = {}) {
	const loginRes = await new Promise((resolve, reject) => {
		uni.login({
			provider: 'weixin',
			success: resolve,
			fail: reject
		})
	})

	if (!loginRes.code) {
		throw new Error('获取微信登录码失败')
	}

	const avatar = await persistAvatar(profile.avatar || '')
	const nickname = (profile.nickname || '').trim() || '喵友'

	const res = await uniCloud.callFunction({
		name: 'userAuth',
		data: {
			action: 'login',
			data: {
				code: loginRes.code,
				nickname,
				avatar
			}
		}
	})

	if (res.result?.code !== 0) {
		throw new Error(res.result?.msg || '登录失败')
	}

	saveUser(res.result.data)
	return res.result.data
}

/** 从云端拉取并合并用户资料 */
export async function fetchProfile() {
	const res = await uniCloud.callFunction({
		name: 'userAuth',
		data: withAuth({ action: 'getProfile' })
	})

	if (res.result?.code !== 0) {
		throw new Error(res.result?.msg || '获取资料失败')
	}

	const user = { ...getStoredUser(), ...res.result.data }
	saveUser(user)
	return user
}

/** 更新昵称/头像并同步本地缓存 */
export async function updateProfile(data) {
	const res = await uniCloud.callFunction({
		name: 'userAuth',
		data: withAuth({ action: 'updateProfile', data })
	})

	if (res.result?.code !== 0) {
		throw new Error(res.result?.msg || '更新失败')
	}

	const user = { ...getStoredUser(), ...res.result.data }
	saveUser(user)
	return user
}

/** 通知云端退出并清除本地登录态 */
export async function logout() {
	if (isLoggedIn()) {
		try {
			await uniCloud.callFunction({
				name: 'userAuth',
				data: withAuth({ action: 'logout' })
			})
		} catch (err) {
			console.warn('服务端退出失败:', err)
		}
	}
	clearUser()
}

/** 打开全局登录授权弹窗 */
export function openLoginModal() {
	loginModalVisible.value = true
}

export function closeLoginModal() {
	loginModalVisible.value = false
}

/** 未登录操作的统一入口，等同打开登录弹窗 */
export function requestLogin() {
	openLoginModal()
}

export function onLoginModalSuccess() {
	closeLoginModal()
	uni.$emit('login-success')
	uni.showToast({ title: '登录成功', icon: 'success' })
}

/** 启动时：已登录则刷新资料；未登录则弹出授权层 */
export async function initAuthOnLaunch() {
	if (isLoggedIn()) {
		try {
			return await fetchProfile()
		} catch {
			clearUser()
		}
	}

	if (!isLoggedIn()) {
		// 延迟一帧，确保 tab 页已挂载 global-login-layer
		setTimeout(() => {
			openLoginModal()
		}, 100)
	}
	return null
}

/** 个人页等级徽章文案 */
export function getLevelBadge(level, levelName) {
	if (levelName) return `LV.${level} ${levelName}`
	return `LV.${level || 1}`
}
