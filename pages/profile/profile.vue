<template>
	<view class="page">
		<page-top-bar title="喵星小屋" @notify="showNotifications" />

		<!-- Main Content -->
		<scroll-view class="main-content" scroll-y>
			<!-- Profile Section -->
			<view class="profile-card">
				<view class="decorative-blur"></view>

				<!-- 已登录 -->
				<view class="profile-content" v-if="isLoggedIn">
					<view class="profile-avatar-container">
						<button v-if="profileEditEnabled && editing" class="avatar-picker-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
							<image class="profile-avatar" :src="avatar" mode="aspectFill"></image>
						</button>
						<image v-else class="profile-avatar" :src="avatar" mode="aspectFill"></image>
						<view class="profile-badge">
							<text class="badge-icon">🏆</text>
							<text class="badge-text">{{ levelBadge }}</text>
						</view>
					</view>

					<view class="profile-info">
						<input
							v-if="profileEditEnabled && editing"
							class="nickname-input"
							type="nickname"
							v-model="editNickname"
							placeholder="输入昵称"
							placeholder-style="color: rgba(84, 66, 67, 0.5);"
						/>
						<text v-else class="profile-name">{{ nickname }}</text>
						<view class="profile-stats">
							<text class="stats-icon">📅</text>
							<text class="stats-text">已在喵星小屋记账 {{ daysCount }} 天 · 共 {{ transactionCount }} 笔</text>
						</view>
					</view>

					<view class="profile-actions">
						<view v-if="profileEditEnabled" class="edit-button" @tap="editing ? saveProfile() : startEdit()">
							<text class="edit-text">{{ editing ? '保存资料' : '编辑资料' }}</text>
							<text class="edit-icon">{{ editing ? '✓' : '✏️' }}</text>
						</view>
						<view class="logout-button" @tap="handleLogout">
							<text class="logout-text">退出登录</text>
						</view>
					</view>
				</view>

				<!-- 未登录 -->
				<view class="profile-content login-content" v-else>
					<image class="profile-avatar" src="/static/logo.png" mode="aspectFill"></image>
					<text class="login-title">尚未登录</text>
					<text class="login-desc">请选择头像并填写昵称，完成微信登录~</text>
					<button class="wechat-login-btn" @tap="openLoginModal">
						<text class="wechat-login-icon">💬</text>
						<text class="wechat-login-text">微信授权登录</text>
					</button>
				</view>
			</view>

			<!-- Settings Grid（暂关闭，恢复时设 settingsGridEnabled = true） -->
			<view class="settings-grid" v-if="settingsGridEnabled">
				<view 
					class="setting-item" 
					v-for="(item, index) in settings" 
					:key="index"
					@tap="handleSetting(item.id)"
				>
					<view class="cat-ear-decoration" :style="{opacity: 0}"></view>
					<view class="setting-icon-wrapper" :style="{backgroundColor: item.iconBg}">
						<text class="setting-emoji">{{item.emoji}}</text>
					</view>
					<view class="setting-content">
						<text class="setting-title">{{item.title}}</text>
						<text class="setting-desc">{{item.description}}</text>
					</view>
					<text class="setting-arrow">›</text>
				</view>
			</view>

			<!-- About Card -->
			<view class="about-card">
				<text class="paw-bg paw-bg-1">🐾</text>
				<text class="paw-bg paw-bg-2">🐾</text>
				
				<view class="about-content">
					<view class="cat-illustration">
						<text class="cat-face">😸</text>
					</view>
					<text class="about-title">关于喵语账本</text>
					<text class="about-quote">"让每一分钱都带上猫咪的温度"</text>
					<text class="about-version">版本 v2.4.1 (Purrfect Edition)</text>
				</view>
			</view>
		</scroll-view>
		<app-tab-bar :current="3" />
		<global-login-layer />
	</view>
</template>

<script setup>
	/**
	 * 个人页：微信登录、设置入口（编辑资料暂关闭，见 profileEditEnabled）
	 */
	import { ref, computed } from 'vue'
	import { onShow } from '@dcloudio/uni-app'
	import {
		isLoggedIn as checkLoggedIn,
		getStoredUser,
		getUserId,
		fetchProfile,
		updateProfile,
		logout,
		getLevelBadge,
		requestLogin
	} from '@/utils/auth.js'
	import AppTabBar from '@/components/app-tab-bar.vue'
	import PageTopBar from '@/components/page-top-bar.vue'

	/** 是否开放编辑资料，暂时关闭 */
	const profileEditEnabled = false
	/** 是否显示设置宫格（分类管理/多账本/周期记账/备份），暂时关闭 */
	const settingsGridEnabled = false

	const isLoggedIn = ref(false)
	const editing = ref(false)
	const nickname = ref('喵友')
	const editNickname = ref('')
	const avatar = ref('/static/logo.png')
	const level = ref(1)
	const levelName = ref('新喵友')
	const daysCount = ref(0)
	const transactionCount = ref(0)
	const pendingAvatar = ref('')

	const levelBadge = computed(() => getLevelBadge(level.value, levelName.value))

	onShow(() => {
		syncProfileFromStorage()
		if (isLoggedIn.value) {
			refreshProfile()
		}
	})

	uni.$on('login-success', () => {
		syncProfileFromStorage()
		if (isLoggedIn.value) {
			refreshProfile()
		}
	})

	/** 将用户对象同步到页面展示状态 */
	function applyUser(user) {
		if (!user) return
		nickname.value = user.nickname || '喵友'
		editNickname.value = nickname.value
		avatar.value = user.avatar || '/static/logo.png'
		level.value = user.level || 1
		levelName.value = user.level_name || '新喵友'
		daysCount.value = user.days_count || 0
		transactionCount.value = user.transaction_count || 0
	}

	/** 从本地缓存恢复登录态与资料 */
	function syncProfileFromStorage() {
		isLoggedIn.value = checkLoggedIn()
		if (isLoggedIn.value) {
			applyUser(getStoredUser())
		}
	}

	async function refreshProfile() {
		try {
			const user = await fetchProfile()
			applyUser(user)
		} catch (err) {
			console.warn('刷新资料失败:', err)
		}
	}

	function openLoginModal() {
		requestLogin()
	}

	function startEdit() {
		editing.value = true
		editNickname.value = nickname.value
		pendingAvatar.value = ''
	}

	function onChooseAvatar(e) {
		const url = e.detail?.avatarUrl
		if (url) {
			pendingAvatar.value = url
			avatar.value = url
		}
	}

	async function saveProfile() {
		try {
			uni.showLoading({ title: '保存中...' })
			const payload = {}
			if (editNickname.value.trim()) payload.nickname = editNickname.value.trim()

			if (pendingAvatar.value) {
				let avatarUrl = pendingAvatar.value
				if (!avatarUrl.startsWith('http') && !avatarUrl.startsWith('cloud://')) {
					const uploadRes = await uniCloud.uploadFile({
						filePath: pendingAvatar.value,
						cloudPath: `avatars/${getUserId()}_${Date.now()}.jpg`
					})
					avatarUrl = uploadRes.fileID
				}
				payload.avatar = avatarUrl
			}

			const user = await updateProfile(payload)
			applyUser(user)
			editing.value = false
			pendingAvatar.value = ''
			uni.hideLoading()
			uni.showToast({ title: '资料已更新', icon: 'success' })
		} catch (err) {
			uni.hideLoading()
			uni.showToast({ title: err.message || '保存失败', icon: 'none' })
		}
	}

	async function handleLogout() {
		uni.showModal({
			title: '退出登录',
			content: '退出后需重新登录才能同步个人账单',
			success: async (res) => {
				if (!res.confirm) return
				await logout()
				isLoggedIn.value = false
				editing.value = false
				nickname.value = '喵友'
				avatar.value = '/static/logo.png'
				requestLogin()
				uni.showToast({ title: '已退出登录', icon: 'none' })
			}
		})
	}

	const settings = ref([
		{
			id: 'category',
			emoji: '🗂️',
			title: '分类管理',
			description: '自定义你的专属记账标签',
			iconBg: 'rgba(255, 154, 162, 0.3)'
		},
		{
			id: 'accounts',
			emoji: '📔',
			title: '多账本切换',
			description: '旅游、日常、宠物分开记',
			iconBg: 'rgba(239, 223, 171, 0.5)'
		},
		{
			id: 'recurring',
			emoji: '🔄',
			title: '周期记账',
			description: '房租、订阅自动扣款记录',
			iconBg: 'rgba(214, 171, 182, 0.4)'
		},
		{
			id: 'backup',
			emoji: '☁️',
			title: '备份与恢复',
			description: '保护你的每一笔账单数据',
			iconBg: 'rgba(234, 232, 228, 1)'
		}
	])

	const showNotifications = () => {
		uni.showToast({
			title: '暂无新通知',
			icon: 'none'
		})
	}

	const handleSetting = (id) => {
		if (!isLoggedIn.value) {
			uni.showToast({ title: '请先登录', icon: 'none' })
			return
		}
		uni.showToast({
			title: `打开${id}设置`,
			icon: 'none'
		})
	}
</script>

<style>
	.page {
		width: 100%;
		height: 100%;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background-image: 
			radial-gradient(circle at 20rpx 20rpx, rgba(255, 154, 162, 0.05) 4rpx, transparent 0),
			radial-gradient(circle at 60rpx 60rpx, rgba(255, 154, 162, 0.05) 4rpx, transparent 0);
		background-size: 80rpx 80rpx;
		background-color: #fbf9f5;
	}

	/* Main Content */
	.main-content {
		flex: 1;
		height: 0;
		width: 100%;
		padding: 64rpx 48rpx 48rpx;
	}

	/* Profile Card */
	.profile-card {
		position: relative;
		background: rgba(255, 255, 255, 0.7);
		backdrop-filter: blur(20rpx);
		border: 4rpx solid rgba(255, 255, 255, 0.5);
		border-radius: 32rpx;
		padding: 48rpx;
		margin-bottom: 64rpx;
		box-shadow: 0 16rpx 64rpx rgba(255, 154, 162, 0.15);
		overflow: hidden;
	}

	.decorative-blur {
		position: absolute;
		top: -80rpx;
		right: -80rpx;
		width: 256rpx;
		height: 256rpx;
		background-color: rgba(255, 154, 162, 0.2);
		border-radius: 50%;
		filter: blur(80rpx);
	}

	.profile-content {
		position: relative;
		z-index: 10;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 32rpx;
	}

	.profile-avatar-container {
		position: relative;
	}

	.profile-avatar {
		width: 192rpx;
		height: 192rpx;
		border-radius: 50%;
		border: 8rpx solid #fbf9f5;
		box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.1);
	}

	.avatar-picker-btn {
		padding: 0;
		margin: 0;
		border: none;
		background: transparent;
		line-height: 1;
	}

	.avatar-picker-btn::after {
		border: none;
	}

	.profile-badge {
		position: absolute;
		bottom: -24rpx;
		left: 50%;
		transform: translateX(-50%);
		background-color: #efdfab;
		color: #6d6239;
		padding: 8rpx 24rpx;
		border-radius: 999rpx;
		box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
		border: 4rpx solid #fbf9f5;
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 8rpx;
		white-space: nowrap;
	}

	.badge-icon {
		font-size: 28rpx;
	}

	.badge-text {
		font-size: 24rpx;
		font-weight: 700;
	}

	.profile-info {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16rpx;
		margin-top: 16rpx;
	}

	.profile-name {
		font-size: 64rpx;
		font-weight: 700;
		color: #1b1c1a;
	}

	.nickname-input {
		width: 100%;
		text-align: center;
		font-size: 48rpx;
		font-weight: 700;
		color: #1b1c1a;
		padding: 8rpx 24rpx;
		border-bottom: 2rpx solid rgba(217, 193, 193, 0.5);
	}

	.profile-stats {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 8rpx;
	}

	.stats-icon {
		font-size: 32rpx;
	}

	.stats-text {
		font-size: 32rpx;
		color: #544243;
	}

	.edit-button {
		background: linear-gradient(135deg, #ffd9e2 0%, #ff9aa2 100%);
		padding: 24rpx 48rpx;
		border-radius: 999rpx;
		box-shadow: 0 8rpx 30rpx rgba(255, 154, 162, 0.3);
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 16rpx;
	}

	.edit-text {
		font-size: 28rpx;
		font-weight: 600;
		color: #792f38;
	}

	.edit-icon {
		font-size: 36rpx;
	}

	.profile-actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 20rpx;
		width: 100%;
	}

	.logout-button {
		padding: 12rpx 32rpx;
	}

	.logout-text {
		font-size: 26rpx;
		color: rgba(84, 66, 67, 0.7);
	}

	.login-content {
		padding-top: 16rpx;
	}

	.login-title {
		font-size: 44rpx;
		font-weight: 700;
		color: #1b1c1a;
	}

	.login-desc {
		font-size: 28rpx;
		color: #544243;
		text-align: center;
		line-height: 1.6;
		padding: 0 16rpx;
	}

	.wechat-login-btn {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		gap: 16rpx;
		background: linear-gradient(135deg, #07c160 0%, #06ad56 100%);
		color: #ffffff;
		border-radius: 999rpx;
		padding: 0 64rpx;
		height: 96rpx;
		margin-top: 16rpx;
		border: none;
		box-shadow: 0 8rpx 30rpx rgba(7, 193, 96, 0.3);
	}

	.wechat-login-btn::after {
		border: none;
	}

	.wechat-login-icon {
		font-size: 40rpx;
	}

	.wechat-login-text {
		font-size: 32rpx;
		font-weight: 700;
		color: #ffffff;
	}

	/* Settings Grid */
	.settings-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 32rpx;
		margin-bottom: 64rpx;
		position: relative;
	}

	.setting-item {
		position: relative;
		background-color: #ffffff;
		border-radius: 32rpx;
		padding: 48rpx;
		box-shadow: 0 16rpx 64rpx rgba(255, 154, 162, 0.15);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 24rpx;
		border: 4rpx solid transparent;
		transition: all 0.3s ease;
	}

	.cat-ear-decoration {
		position: absolute;
		top: -30rpx;
		right: 40rpx;
		width: 60rpx;
		height: 60rpx;
		background-color: #ffb2b7;
		clip-path: polygon(50% 0%, 0% 100%, 100% 100%);
		border-radius: 10rpx 10rpx 0 0;
	}

	.setting-icon-wrapper {
		width: 96rpx;
		height: 96rpx;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.setting-emoji {
		font-size: 48rpx;
	}

	.setting-content {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 8rpx;
	}

	.setting-title {
		font-size: 40rpx;
		font-weight: 600;
		color: #1b1c1a;
	}

	.setting-desc {
		font-size: 24rpx;
		font-weight: 600;
		color: #544243;
		opacity: 0.8;
		line-height: 1.5;
	}

	.setting-arrow {
		font-size: 64rpx;
		color: #d9c1c1;
		font-weight: bold;
	}

	/* About Card */
	.about-card {
		position: relative;
		background-color: rgba(255, 154, 162, 0.1);
		border-radius: 24rpx;
		padding: 48rpx;
		border: 4rpx solid rgba(255, 154, 162, 0.3);
		overflow: hidden;
	}

	.paw-bg {
		position: absolute;
		font-size: 140rpx;
		opacity: 0.2;
		user-select: none;
		pointer-events: none;
	}

	.paw-bg-1 {
		top: -32rpx;
		right: -32rpx;
		transform: rotate(24deg);
	}

	.paw-bg-2 {
		bottom: -16rpx;
		left: -16rpx;
		transform: rotate(-24deg);
	}

	.about-content {
		position: relative;
		z-index: 10;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 24rpx;
	}

	.cat-illustration {
		width: 128rpx;
		height: 128rpx;
		margin-bottom: 16rpx;
	}

	.cat-face {
		font-size: 128rpx;
		animation: bounce 3s infinite;
	}

	@keyframes bounce {
		0%, 100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-20rpx);
		}
	}

	.about-title {
		font-size: 40rpx;
		font-weight: 600;
		color: #96454d;
	}

	.about-quote {
		font-size: 32rpx;
		color: #544243;
		font-style: italic;
	}

	.about-version {
		font-size: 24rpx;
		color: #877273;
		margin-top: 16rpx;
	}
</style>
