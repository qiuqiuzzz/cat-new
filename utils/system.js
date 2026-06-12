/**
 * 系统信息工具（优先使用新 API，避免 getSystemInfoSync 弃用警告）
 */

let systemInfo = null

/** 读取设备窗口与状态栏信息 */
function readSystemInfo() {
	try {
		if (typeof uni.getWindowInfo === 'function') {
			const windowInfo = uni.getWindowInfo()
			const deviceInfo = typeof uni.getDeviceInfo === 'function' ? uni.getDeviceInfo() : {}
			const appBaseInfo = typeof uni.getAppBaseInfo === 'function' ? uni.getAppBaseInfo() : {}
			return {
				statusBarHeight: windowInfo.statusBarHeight || 20,
				screenWidth: windowInfo.screenWidth || 375,
				screenHeight: windowInfo.screenHeight || 667,
				platform: deviceInfo.platform || appBaseInfo.platform || 'unknown'
			}
		}

		if (typeof uni.getSystemInfoSync === 'function') {
			return uni.getSystemInfoSync()
		}
	} catch (e) {
		console.error('获取系统信息失败:', e)
	}

	return {
		statusBarHeight: 20,
		screenWidth: 375,
		screenHeight: 667,
		platform: 'unknown'
	}
}

/** 获取缓存的系统信息（首次读取后复用） */
export function getSystemInfo() {
	if (!systemInfo) {
		systemInfo = readSystemInfo()
	}
	return systemInfo
}

/** 清除缓存（屏幕旋转或重新进入时可刷新胶囊位置） */
export function resetSystemInfoCache() {
	systemInfo = null
}

/** 状态栏高度（px），用于自定义导航栏顶部留白 */
export function getStatusBarHeight() {
	const info = getSystemInfo()
	return info.statusBarHeight || 20
}

/**
 * 自定义顶栏布局（适配微信小程序右上角胶囊按钮）
 * @returns {{
 *   statusBarHeight: number,
 *   contentHeight: number,
 *   navBarTotalHeight: number,
 *   rightPadding: number,
 *   capsuleLeft: number
 * }}
 */
export function getNavBarMetrics() {
	const statusBarHeight = getStatusBarHeight()
	const screenWidth = getSystemInfo().screenWidth || 375
	let contentHeight = 44
	let rightPadding = 96
	let navBarTotalHeight = statusBarHeight + 44
	let capsuleLeft = screenWidth - 96

	try {
		if (typeof uni.getMenuButtonBoundingClientRect === 'function') {
			const menu = uni.getMenuButtonBoundingClientRect()
			if (menu && menu.width) {
				contentHeight = menu.height + (menu.top - statusBarHeight) * 2
				rightPadding = screenWidth - menu.left + 10
				navBarTotalHeight = menu.bottom + 10
				capsuleLeft = menu.left
			}
		}
	} catch (e) {
		console.warn('获取胶囊按钮位置失败:', e)
	}

	return {
		statusBarHeight,
		contentHeight,
		navBarTotalHeight,
		rightPadding,
		capsuleLeft
	}
}
