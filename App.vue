<script setup>
	/**
	 * 应用入口：初始化登录态，未登录时由各 tab 页的 global-login-layer 弹出授权
	 */
	import { onLaunch, onShow } from '@dcloudio/uni-app'
	import { initAuthOnLaunch, isLoggedIn, openLoginModal } from '@/utils/auth.js'

	onLaunch(async () => {
		try {
			await initAuthOnLaunch()
		} catch (err) {
			console.warn('初始化登录态失败:', err.message || err)
		}
	})

	onShow(() => {
		if (!isLoggedIn()) {
			openLoginModal()
		}
	})
</script>

<style>
	/*每个页面公共css */
	page {
		height: 100%;
		overflow-x: hidden;
		background-color: #fbf9f5;
	}

	view,
	scroll-view {
		box-sizing: border-box;
	}

	.uni-row {
		flex-direction: row;
	}

	.uni-column {
		flex-direction: column;
	}

	/* 顶部安全区域 */
	.safe-area-top {
		padding-top: constant(safe-area-inset-top);
		padding-top: env(safe-area-inset-top);
	}

	/* 底部安全区域 */
	.safe-area-bottom {
		padding-bottom: constant(safe-area-inset-bottom);
		padding-bottom: env(safe-area-inset-bottom);
	}

	/* 左侧安全区域 */
	.safe-area-left {
		padding-left: constant(safe-area-inset-left);
		padding-left: env(safe-area-inset-left);
	}

	/* 右侧安全区域 */
	.safe-area-right {
		padding-right: constant(safe-area-inset-right);
		padding-right: env(safe-area-inset-right);
	}
</style>
