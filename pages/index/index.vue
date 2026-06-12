<template>
	<view class="page">
		<page-top-bar title="喵语账本" @notify="showNotifications" />

		<!-- Main Content -->
		<scroll-view class="main-content" scroll-y>
			<!-- Summary Card -->
			<view class="summary-card">
				<view class="decorative-blur blur-1"></view>
				<view class="decorative-blur blur-2"></view>
				
				<view class="summary-inner">
					<view class="summary-header">
						<text class="summary-label">本月结余</text>
						<view class="summary-amount-wrapper">
							<text class="currency-symbol">¥</text>
							<text class="summary-amount">{{balance}}</text>
						</view>
					</view>
					
					<view class="summary-details">
						<view class="summary-item summary-item-left">
							<text class="summary-item-label">收入</text>
							<view class="summary-item-value-wrapper">
								<text class="item-currency">¥</text>
								<text class="summary-item-value income">{{income}}</text>
							</view>
						</view>
						<view class="summary-divider"></view>
						<view class="summary-item">
							<text class="summary-item-label">支出</text>
							<view class="summary-item-value-wrapper">
								<text class="item-currency">¥</text>
								<text class="summary-item-value expense">{{expense}}</text>
							</view>
						</view>
					</view>
				</view>
			</view>

			<!-- Search Bar -->
			<view class="search-container">
				<view class="cat-ears">
					<view class="cat-ear cat-ear-left"></view>
					<view class="cat-ear cat-ear-right"></view>
				</view>
				<view class="search-bar">
					<text class="search-icon">🔍</text>
					<input 
						class="search-input" 
						v-model="searchKeyword"
						@input="onSearchInput"
						@confirm="handleSearch"
						placeholder="搜索账单、备注..." 
						placeholder-style="color: rgba(84, 66, 67, 0.7);" 
					/>
					<text 
						v-if="searchKeyword" 
						class="clear-search" 
						@tap="clearSearch"
					>✕</text>
				</view>
			</view>

			<!-- Action Buttons -->
			<view class="action-buttons">
				<view class="action-btn expense-btn" @tap="openAddModal('expense')">
					<text class="btn-icon">💰</text>
					<text class="btn-text">记支出</text>
				</view>
				<view class="action-btn income-btn" @tap="openAddModal('income')">
					<text class="btn-icon">💵</text>
					<text class="btn-text">记收入</text>
				</view>
			</view>

			<!-- Transaction List -->
			<view class="transaction-section">
				<text class="section-title" v-if="!isSearching">今天</text>
				<text class="section-title" v-else>搜索结果</text>
				<view class="transaction-list" v-if="(isSearching ? searchResults : todayTransactions).length">
					<view class="transaction-item" v-for="item in (isSearching ? searchResults : todayTransactions)" :key="item.id">
						<view class="transaction-icon" :style="{backgroundColor: item.color}">
							<image class="transaction-icon-img" :src="item.icon" mode="aspectFit" />
						</view>
						<view class="transaction-content">
							<text class="transaction-title">{{item.title}}</text>
							<text class="transaction-desc">{{item.description}}</text>
						</view>
						<text class="transaction-amount" :class="item.type === 'income' ? 'income' : 'expense'">{{item.amount}}</text>
					</view>
				</view>
				<view class="empty-hint" v-else>
					<text class="empty-text">{{ isSearching ? '没有找到相关账单' : '今天还没有账单~' }}</text>
				</view>

				<template v-if="!isSearching">
					<text class="section-title">昨天</text>
					<view class="transaction-list" v-if="yesterdayTransactions.length">
						<view class="transaction-item" v-for="item in yesterdayTransactions" :key="item.id">
							<view class="transaction-icon" :style="{backgroundColor: item.color}">
								<image class="transaction-icon-img" :src="item.icon" mode="aspectFit" />
							</view>
							<view class="transaction-content">
								<text class="transaction-title">{{item.title}}</text>
								<text class="transaction-desc">{{item.description}}</text>
							</view>
							<text class="transaction-amount" :class="item.type === 'income' ? 'income' : 'expense'">{{item.amount}}</text>
						</view>
					</view>
					<view class="empty-hint" v-else>
						<text class="empty-text">昨天没有账单~</text>
					</view>
				</template>
			</view>
		</scroll-view>

		<!-- Add Transaction Modal -->
		<add-transaction-modal 
			:show="showAddModal"
			:initial-type="initialType"
			@close="showAddModal = false"
			@submit="handleAddTransaction"
		/>

		<app-tab-bar :current="0" />
		<global-login-layer />
	</view>
</template>

<script setup>
	/**
	 * 首页：展示本月收支概览、今/昨日账单列表，支持手动记账
	 */
	import { ref, onUnmounted } from 'vue'
	import { onShow } from '@dcloudio/uni-app'
	import { transactionApi, utils } from '@/utils/api.js'
	import { getCategoryIcon } from '@/utils/categories.js'
	import { isLoggedIn, openLoginModal } from '@/utils/auth.js'
	import AppTabBar from '@/components/app-tab-bar.vue'
	import PageTopBar from '@/components/page-top-bar.vue'

	const CATEGORY_COLORS = [
		'rgba(255, 154, 162, 0.3)',
		'rgba(239, 223, 171, 0.5)',
		'rgba(214, 171, 182, 0.4)',
		'rgba(180, 211, 178, 0.4)',
		'rgba(255, 160, 122, 0.35)'
	]

	const balance = ref('0.00')
	const income = ref('0.00')
	const expense = ref('0.00')
	const showAddModal = ref(false)
	const initialType = ref('expense') // 默认为支出
	const todayTransactions = ref([])
	const yesterdayTransactions = ref([])
	const searchKeyword = ref('')
	const searchResults = ref([])
	const isSearching = ref(false)
	const loading = ref(false)
	let searchTimer = null

	onShow(() => {
		loadPageData()
		if (!isLoggedIn()) {
			openLoginModal()
		}
	})

	uni.$on('login-success', loadPageData)

	onUnmounted(() => {
		uni.$off('login-success', loadPageData)
	})

	/** 按分类名哈希取背景色，用于列表图标底色 */
	function getCategoryColor(category) {
		let hash = 0
		for (let i = 0; i < (category || '').length; i++) {
			hash = category.charCodeAt(i) + ((hash << 5) - hash)
		}
		return CATEGORY_COLORS[Math.abs(hash) % CATEGORY_COLORS.length]
	}

	/** 获取某天 00:00 ~ 23:59 的 ISO 时间范围 */
	function getDayRange(dayOffset = 0) {
		const d = new Date()
		d.setDate(d.getDate() - dayOffset)
		const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0)
		const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59)
		return { startDate: start.toISOString(), endDate: end.toISOString() }
	}

	/** 云函数账单记录 → 列表展示结构 */
	function mapTransaction(item) {
		const isIncome = item.type === 'income'
		const sign = isIncome ? '+' : '-'
		const amountText = `${sign}${parseFloat(item.amount).toFixed(2)}`
		return {
			id: item._id,
			type: item.type,
			icon: getCategoryIcon(item.category),
			title: item.title || item.category || '未命名',
			description: item.description || item.category || '',
			amount: amountText,
			color: getCategoryColor(item.category)
		}
	}

	async function loadStatistics() {
		const { year, month } = utils.getCurrentYearMonth()
		const res = await transactionApi.statistics(year, month)
		if (res.result?.code === 0 && res.result.data) {
			const data = res.result.data
			balance.value = utils.formatAmount(data.balance, false)
			income.value = utils.formatAmount(data.income, false)
			expense.value = utils.formatAmount(data.expense, false)
		}
	}

	async function loadTransactions() {
		const [todayRes, yesterdayRes] = await Promise.all([
			transactionApi.list({ ...getDayRange(0), pageSize: 50 }),
			transactionApi.list({ ...getDayRange(1), pageSize: 50 })
		])
		todayTransactions.value = (todayRes.result?.data || []).map(mapTransaction)
		yesterdayTransactions.value = (yesterdayRes.result?.data || []).map(mapTransaction)
	}

	async function loadPageData() {
		if (loading.value) return
		loading.value = true
		try {
			await Promise.all([loadStatistics(), loadTransactions()])
		} catch (error) {
			console.error('加载首页数据失败:', error)
		} finally {
			loading.value = false
		}
	}

	const showNotifications = () => {
		uni.showToast({
			title: '暂无新通知',
			icon: 'none'
		})
	}

	const openAddModal = (type) => {
		initialType.value = type
		showAddModal.value = true
	}

	const onSearchInput = (e) => {
		const keyword = e.detail.value
		searchKeyword.value = keyword
		
		// 防抖处理，500ms后执行搜索
		if (searchTimer) {
			clearTimeout(searchTimer)
		}
		
		if (!keyword.trim()) {
			clearSearch()
			return
		}
		
		searchTimer = setTimeout(() => {
			handleSearch()
		}, 500)
	}

	const handleSearch = async () => {
		const keyword = searchKeyword.value.trim()
		
		if (!keyword) {
			clearSearch()
			return
		}
		
		// 客户端验证
		if (keyword.length > 100) {
			uni.showToast({
				title: '搜索关键词过长',
				icon: 'none'
			})
			return
		}
		
		try {
			isSearching.value = true
			uni.showLoading({ title: '搜索中...' })
			
			const res = await transactionApi.search(keyword, { pageSize: 50 })
			uni.hideLoading()
			
			if (res.result?.code === 0) {
				searchResults.value = (res.result.data || []).map(mapTransaction)
			} else {
				throw new Error(res.result?.msg || '搜索失败')
			}
		} catch (error) {
			uni.hideLoading()
			uni.showToast({
				title: error.message || '搜索失败',
				icon: 'none'
			})
			console.error('搜索失败:', error)
		}
	}

	const clearSearch = () => {
		searchKeyword.value = ''
		searchResults.value = []
		isSearching.value = false
		if (searchTimer) {
			clearTimeout(searchTimer)
			searchTimer = null
		}
	}

	const handleAddTransaction = async (data) => {
		try {
			uni.showLoading({ title: '保存中...' })
			const res = await transactionApi.add(data)
			uni.hideLoading()

			if (res.result?.code !== 0) {
				throw new Error(res.result?.msg || '保存失败')
			}

			showAddModal.value = false
			uni.showToast({
				title: '添加成功',
				icon: 'success'
			})
			// 如果在搜索状态，清除搜索并刷新
			if (isSearching.value) {
				clearSearch()
			}
			await loadPageData()
		} catch (error) {
			uni.hideLoading()
			uni.showToast({
				title: error.message || '操作失败',
				icon: 'none'
			})
			console.error('添加交易失败:', error)
		}
	}
</script>

<style>
	.page {
		width: 100%;
		height: 100%;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background-color: #fbf9f5;
	}

	/* Main Content */
	.main-content {
		flex: 1;
		height: 0;
		width: 100%;
		padding: 48rpx;
	}

	/* Summary Card */
	.summary-card {
		position: relative;
		background: linear-gradient(135deg, rgba(255, 182, 193, 0.5) 0%, rgba(255, 218, 185, 0.4) 100%);
		border-radius: 32rpx;
		padding: 48rpx;
		margin-bottom: 64rpx;
		overflow: hidden;
		border: 2rpx solid rgba(255, 192, 203, 0.3);
		box-shadow: 0 20rpx 80rpx rgba(255, 154, 162, 0.15);
	}

	.decorative-blur {
		position: absolute;
		border-radius: 50%;
		filter: blur(40rpx);
	}

	.blur-1 {
		top: -48rpx;
		right: -48rpx;
		width: 192rpx;
		height: 192rpx;
		background-color: rgba(255, 255, 255, 0.3);
	}

	.blur-2 {
		bottom: -64rpx;
		left: -64rpx;
		width: 256rpx;
		height: 256rpx;
		background-color: rgba(255, 178, 183, 0.2);
	}

	.summary-inner {
		position: relative;
		z-index: 10;
	}

	.summary-header {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-bottom: 48rpx;
	}

	.summary-label {
		font-size: 28rpx;
		color: #544243;
		margin-bottom: 8rpx;
		font-weight: 600;
	}

	.summary-amount-wrapper {
		display: flex;
		flex-direction: row;
		align-items: baseline;
		justify-content: center;
	}

	.currency-symbol {
		font-size: 48rpx;
		font-weight: 600;
		color: #8b4049;
		margin-right: 8rpx;
	}

	.summary-amount {
		font-size: 88rpx;
		font-weight: 800;
		color: #8b4049;
		font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif;
		letter-spacing: 2rpx;
	}

	.summary-details {
		display: flex;
		flex-direction: row;
		background-color: rgba(251, 249, 245, 0.6);
		backdrop-filter: blur(10rpx);
		border-radius: 24rpx;
		padding: 24rpx;
	}

	.summary-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.summary-item-left {
		border-right: 2rpx solid rgba(217, 193, 193, 0.3);
	}

	.summary-divider {
		width: 2rpx;
		background-color: rgba(217, 193, 193, 0.3);
	}

	.summary-item-label {
		font-size: 24rpx;
		color: #544243;
		margin-bottom: 8rpx;
		font-weight: 700;
	}

	.summary-item-value-wrapper {
		display: flex;
		flex-direction: row;
		align-items: baseline;
		justify-content: center;
	}

	.item-currency {
		font-size: 24rpx;
		font-weight: 600;
		color: #8b4049;
		margin-right: 4rpx;
	}

	.summary-item-value {
		font-size: 44rpx;
		font-weight: 700;
		font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif;
		letter-spacing: 1rpx;
	}

	.income {
		color: #8b4049;
	}

	.expense {
		color: #8b4049;
	}

	/* Search Bar */
	.search-container {
		position: relative;
		margin-bottom: 48rpx;
	}

	.cat-ears {
		position: absolute;
		top: -24rpx;
		right: 120rpx;
		z-index: 0;
		display: flex;
		flex-direction: row;
		gap: 64rpx;
	}

	.cat-ear {
		width: 32rpx;
		height: 32rpx;
		background-color: #e4e2de;
		transform: rotate(45deg);
		border-radius: 8rpx;
	}

	.cat-ear-left {
		border-top: 2rpx solid rgba(217, 193, 193, 0.5);
		border-left: 2rpx solid rgba(217, 193, 193, 0.5);
	}

	.cat-ear-right {
		border-top: 2rpx solid rgba(217, 193, 193, 0.5);
		border-right: 2rpx solid rgba(217, 193, 193, 0.5);
	}

	.search-bar {
		position: relative;
		z-index: 10;
		display: flex;
		flex-direction: row;
		align-items: center;
		background-color: #ffffff;
		border-radius: 999rpx;
		padding: 24rpx 32rpx;
		border: 2rpx solid rgba(217, 193, 193, 0.5);
	}

	.search-icon {
		font-size: 40rpx;
		margin-right: 16rpx;
	}

	.search-input {
		flex: 1;
		font-size: 32rpx;
		color: #1b1c1a;
	}

	.clear-search {
		font-size: 32rpx;
		color: rgba(84, 66, 67, 0.5);
		padding: 8rpx;
		margin-left: 8rpx;
	}

	/* Action Buttons */
	.action-buttons {
		display: flex;
		flex-direction: row;
		gap: 24rpx;
		margin-bottom: 48rpx;
	}

	.action-btn {
		flex: 1;
		height: 96rpx;
		background: linear-gradient(135deg, #ff9aa2 0%, #e8848d 100%);
		border-radius: 24rpx;
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		gap: 16rpx;
		box-shadow: 0 8rpx 24rpx rgba(255, 154, 162, 0.3);
	}

	.expense-btn {
		background: linear-gradient(135deg, #ff9aa2 0%, #e8848d 100%);
	}

	.income-btn {
		background: linear-gradient(135deg, #ffa07a 0%, #ff8c69 100%);
	}

	.btn-icon {
		font-size: 40rpx;
	}

	.btn-text {
		font-size: 32rpx;
		font-weight: 700;
		color: #ffffff;
	}

	/* Transaction Section */
	.transaction-section {
		margin-bottom: 48rpx;
	}

	.section-title {
		font-size: 40rpx;
		font-weight: 600;
		color: #1b1c1a;
		margin-bottom: 24rpx;
		padding-left: 16rpx;
		display: block;
	}

	.transaction-list {
		display: flex;
		flex-direction: column;
		gap: 24rpx;
		margin-bottom: 48rpx;
	}

	.transaction-item {
		display: flex;
		flex-direction: row;
		align-items: center;
		background-color: #ffffff;
		border-radius: 32rpx;
		padding: 24rpx;
		gap: 24rpx;
		border: 2rpx solid #efeeea;
		box-shadow: 0 16rpx 64rpx rgba(255, 154, 162, 0.15);
	}

	.transaction-icon {
		width: 96rpx;
		height: 96rpx;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.transaction-icon-img {
		width: 48rpx;
		height: 48rpx;
	}

	.transaction-content {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}

	.transaction-title {
		font-size: 32rpx;
		font-weight: 600;
		color: #1b1c1a;
		margin-bottom: 8rpx;
	}

	.transaction-desc {
		font-size: 24rpx;
		font-weight: 700;
		color: #544243;
	}

	.transaction-amount {
		flex-shrink: 0;
		font-size: 40rpx;
		font-weight: 700;
		color: #96454d;
		font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif;
		letter-spacing: 1rpx;
	}

	.transaction-amount.income {
		color: #78555e;
	}

	/* FAB */
	.fab {
		position: fixed;
		bottom: 200rpx;
		right: 48rpx;
		width: 128rpx;
		height: 128rpx;
		background: linear-gradient(135deg, #ff9aa2 0%, #96454d 100%);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 8rpx 40rpx rgba(255, 154, 162, 0.4);
		z-index: 50;
		display: none;
	}

	.fab-icon {
		font-size: 64rpx;
	}
</style>