<template>
	<view class="login-mask" v-if="show" @touchmove.stop.prevent>
		<view class="login-panel">
			<view class="login-header">
				<text class="login-logo">🐱</text>
				<text class="login-title">欢迎来到小喵记账</text>
				<text class="login-subtitle">请选择头像并填写昵称，完成微信登录</text>
			</view>

			<view class="auth-preview">
				<button class="avatar-picker-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
					<image class="preview-avatar" :src="previewAvatar" mode="aspectFill"></image>
				</button>
				<text class="avatar-picker-hint">点击选择头像</text>
				<input
					class="preview-nickname-input"
					type="nickname"
					v-model="previewNickname"
					placeholder="点击填写昵称"
					placeholder-style="color: rgba(84, 66, 67, 0.45);"
				/>
			</view>

			<button class="confirm-btn" :loading="loading" :disabled="loading" @tap="handleConfirm">
				<text class="confirm-text">{{ loading ? '正在登录...' : '授权并登录' }}</text>
			</button>

			<text class="privacy-tip">登录后，你的账单数据将与微信账号绑定</text>
		</view>
	</view>
</template>

<script setup>
	/**
	 * 微信登录弹窗：使用 chooseAvatar + nickname 填写（getUserProfile 真机已不可用）
	 */
	import { ref, watch } from 'vue'
	import { wxLogin } from '@/utils/auth.js'

	const props = defineProps({
		show: {
			type: Boolean,
			default: false
		}
	})

	const emit = defineEmits(['success', 'fail'])

	const loading = ref(false)
	const previewAvatar = ref('/static/logo.png')
	const previewNickname = ref('')
	const pendingAvatar = ref('')

	watch(() => props.show, (visible) => {
		if (visible) {
			resetPreview()
		}
	})

	function resetPreview() {
		previewAvatar.value = '/static/logo.png'
		previewNickname.value = ''
		pendingAvatar.value = ''
		loading.value = false
	}

	function onChooseAvatar(e) {
		const url = e.detail?.avatarUrl
		if (!url) return
		pendingAvatar.value = url
		previewAvatar.value = url
	}

	async function handleConfirm() {
		if (loading.value) return

		const nickname = previewNickname.value.trim()
		if (!nickname) {
			uni.showToast({ title: '请填写昵称', icon: 'none' })
			return
		}

		loading.value = true
		try {
			const user = await wxLogin({
				nickname,
				avatar: pendingAvatar.value || previewAvatar.value
			})
			emit('success', user)
		} catch (err) {
			uni.showToast({ title: err.message || '登录失败', icon: 'none' })
			emit('fail', err)
		} finally {
			loading.value = false
		}
	}
</script>

<style>
	.login-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 9999;
		background-color: rgba(27, 28, 26, 0.55);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 48rpx;
	}

	.login-panel {
		width: 100%;
		max-width: 640rpx;
		background-color: #fbf9f5;
		border-radius: 32rpx;
		padding: 56rpx 48rpx 48rpx;
		box-shadow: 0 24rpx 80rpx rgba(150, 69, 77, 0.25);
		border: 4rpx solid rgba(255, 154, 162, 0.35);
	}

	.login-header {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-bottom: 40rpx;
	}

	.login-logo {
		font-size: 96rpx;
		margin-bottom: 16rpx;
	}

	.login-title {
		font-size: 44rpx;
		font-weight: 800;
		color: #96454d;
		margin-bottom: 12rpx;
	}

	.login-subtitle {
		font-size: 26rpx;
		color: #544243;
		text-align: center;
		line-height: 1.5;
		padding: 0 8rpx;
	}

	.auth-preview {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16rpx;
		background-color: #ffffff;
		border-radius: 24rpx;
		padding: 40rpx 32rpx;
		margin-bottom: 40rpx;
		border: 2rpx solid #efeeea;
	}

	.avatar-picker-btn {
		padding: 0;
		margin: 0;
		background: transparent;
		border: none;
		line-height: 1;
	}

	.avatar-picker-btn::after {
		border: none;
	}

	.preview-avatar {
		width: 128rpx;
		height: 128rpx;
		border-radius: 50%;
		border: 4rpx solid #ff9aa2;
		display: block;
	}

	.avatar-picker-hint {
		font-size: 24rpx;
		color: rgba(84, 66, 67, 0.55);
	}

	.preview-nickname-input {
		width: 100%;
		height: 72rpx;
		text-align: center;
		font-size: 36rpx;
		font-weight: 700;
		color: #1b1c1a;
	}

	.confirm-btn {
		width: 100%;
		height: 96rpx;
		background: linear-gradient(135deg, #07c160 0%, #06ad56 100%);
		border-radius: 999rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border: none;
		box-shadow: 0 8rpx 30rpx rgba(7, 193, 96, 0.35);
	}

	.confirm-btn::after {
		border: none;
	}

	.confirm-btn[disabled] {
		opacity: 0.75;
	}

	.confirm-text {
		font-size: 32rpx;
		font-weight: 700;
		color: #ffffff;
	}

	.privacy-tip {
		display: block;
		margin-top: 24rpx;
		font-size: 22rpx;
		color: rgba(84, 66, 67, 0.55);
		text-align: center;
		line-height: 1.5;
	}
</style>
