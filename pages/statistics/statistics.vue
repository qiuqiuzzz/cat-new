<template>
	<view class="page">
		<page-top-bar title="账本统计" @notify="showNotifications" />

		<!-- Main Content -->
		<scroll-view class="main-content" scroll-y>
			<!-- Date Picker -->
			<view class="date-picker-container">
				<view class="date-picker">
					<view class="date-picker-btn" @tap="previousMonth">
						<text class="arrow">‹</text>
					</view>
					<view class="date-picker-content">
						<text class="date-picker-text">{{currentYear}}年 {{currentMonth}}月</text>
						<text class="paw-icon">🐾</text>
					</view>
					<view class="date-picker-btn" @tap="nextMonth">
						<text class="arrow">›</text>
					</view>
				</view>

				<!-- Summary Pills -->
				<view class="summary-pills">
					<view class="pill">
						<text class="pill-label">总支出</text>
						<text class="pill-value expense">¥ {{totalExpense}}</text>
					</view>
					<view class="pill">
						<text class="pill-label">总收入</text>
						<text class="pill-value income">¥ {{totalIncome}}</text>
					</view>
				</view>
			</view>

			<!-- Calendar View -->
			<view class="card calendar-card">
				<view class="card-header">
					<text class="calendar-icon">📅</text>
					<text class="card-title">收支日历</text>
				</view>
				
				<view class="calendar-weekdays">
					<text class="weekday" v-for="(day, index) in weekdays" :key="index">{{day}}</text>
				</view>
				
				<view class="calendar-days">
					<view class="calendar-day empty" v-for="n in calendarStartEmpty" :key="'empty-' + n"></view>
					<view 
						class="calendar-day" 
						:class="{active: day === currentDay}"
						v-for="day in daysInMonth" 
						:key="day"
						@tap="selectDay(day)"
					>
						<text class="day-number">{{day}}</text>
						<view class="day-dots" v-if="calendarDayMap[day]">
							<view class="dot expense-dot" v-if="calendarDayMap[day].expense"></view>
							<view class="dot income-dot" v-if="calendarDayMap[day].income"></view>
						</view>
					</view>
				</view>
			</view>

			<!-- Expense Distribution Pie Chart -->
			<view class="card pie-chart-card">
				<view class="card-header">
					<text class="chart-icon">🥧</text>
					<text class="card-title">支出分布</text>
				</view>
				
				<view class="pie-chart-content">
					<view class="pie-chart-wrapper">
						<view class="pie-chart-placeholder" :style="{ background: pieChartGradient }">
							<text class="pie-center-text">{{ pieData.length ? '支出' : '暂无' }}</text>
						</view>
					</view>
					
					<view class="pie-legend" v-if="pieData.length">
						<view class="legend-item" v-for="(item, index) in pieData" :key="index">
							<view class="legend-row">
								<view class="legend-dot" :style="{backgroundColor: item.color}"></view>
								<text class="legend-label">{{item.category}}</text>
							</view>
							<text class="legend-percentage">{{item.percentage}}%</text>
						</view>
					</view>
					<view class="empty-hint" v-else>
						<text class="empty-text">本月暂无支出数据</text>
					</view>
				</view>
			</view>

			<!-- Category Ranking -->
			<view class="card ranking-card">
				<view class="card-header">
					<text class="ranking-icon">🔢</text>
					<text class="card-title">分类排行榜</text>
				</view>

				<view class="ranking-list" v-if="rankings.length">
					<view class="ranking-item" v-for="(item, index) in rankings" :key="index">
						<view class="ranking-row">
							<view class="rank-badge" :style="{backgroundColor: item.badgeColor}">
								<text class="rank-number">{{item.rank}}</text>
							</view>
							<text class="category-name">{{item.category}}</text>
							<text class="ranking-amount">¥{{item.amount}}</text>
						</view>
						<view class="ranking-progress">
							<view class="ranking-fill" :style="{width: item.percentage + '%', backgroundColor: item.fillColor}">
								<view class="yarn-ball">
									<text class="paw-mini">🐾</text>
								</view>
							</view>
						</view>
					</view>
				</view>
				<view class="empty-hint" v-else>
					<text class="empty-text">本月暂无分类排行</text>
				</view>
			</view>
		</scroll-view>
		<app-tab-bar :current="2" />
		<global-login-layer />
	</view>
</template>

<script setup>
	/**
	 * 统计页：月度收支、日历打点、分类排行与饼图
	 */
	import { ref, computed, onMounted } from 'vue'
	import { onShow } from '@dcloudio/uni-app'
	import { transactionApi, utils } from '@/utils/api.js'
	import AppTabBar from '@/components/app-tab-bar.vue'
	import PageTopBar from '@/components/page-top-bar.vue'
	const PIE_COLORS = ['#ff9aa2', '#efdfab', '#d6abb6', '#b4d3b2', '#ffa07a', '#78555e', '#c4b5fd', '#fcd34d']

	const now = utils.getCurrentYearMonth()
	const currentYear = ref(now.year)
	const currentMonth = ref(now.month)
	const currentDay = ref(new Date().getDate())

	const totalExpense = ref('0.00')
	const totalIncome = ref('0.00')
	const weekdays = ref(['日', '一', '二', '三', '四', '五', '六'])
	const daysInMonth = ref(31)
	const calendarStartEmpty = ref(0)
	const calendarDayMap = ref({})
	const pieData = ref([])
	const rankings = ref([])
	const loading = ref(false)

	const pieChartGradient = computed(() => {
		if (!pieData.value.length) {
			return '#e4e2de'
		}
		let angle = 0
		const stops = pieData.value.map((item) => {
			const start = angle
			angle += (parseFloat(item.percentage) / 100) * 360
			return `${item.color} ${start}deg ${angle}deg`
		})
		return `conic-gradient(from 0deg, ${stops.join(', ')})`
	})

	onMounted(() => {
		updateCalendarMeta()
	})

	onShow(() => {
		loadPageData()
	})

	/** 根据当前年月更新日历格子数量与首日偏移 */
	function updateCalendarMeta() {
		const year = currentYear.value
		const month = currentMonth.value
		daysInMonth.value = new Date(year, month, 0).getDate()
		calendarStartEmpty.value = new Date(year, month - 1, 1).getDay()
		if (currentDay.value > daysInMonth.value) {
			currentDay.value = daysInMonth.value
		}
	}

	/** 统计当月每日是否有收入/支出记录 */
	function buildCalendarDayMap(transactions) {
		const map = {}
		for (const item of transactions) {
			const d = new Date(item.date || item.created_at)
			if (d.getFullYear() !== currentYear.value || d.getMonth() + 1 !== currentMonth.value) continue
			const day = d.getDate()
			if (!map[day]) map[day] = { expense: false, income: false }
			if (item.type === 'expense') map[day].expense = true
			else if (item.type === 'income') map[day].income = true
		}
		return map
	}

	function mapRankings(list) {
		return (list || []).map((item, index) => {
			const color = PIE_COLORS[index % PIE_COLORS.length]
			return {
				rank: item.rank,
				category: item.category,
				amount: item.amount,
				percentage: parseFloat(item.percentage) || 0,
				badgeColor: color,
				fillColor: color
			}
		})
	}

	function mapPieData(list) {
		return (list || []).slice(0, 6).map((item, index) => ({
			category: item.category,
			percentage: parseFloat(item.percentage) || 0,
			color: PIE_COLORS[index % PIE_COLORS.length]
		}))
	}

	async function loadStatistics() {
		const res = await transactionApi.statistics(currentYear.value, currentMonth.value)
		if (res.result?.code === 0 && res.result.data) {
			const data = res.result.data
			totalExpense.value = utils.formatAmount(data.expense, false)
			totalIncome.value = utils.formatAmount(data.income, false)
		}
	}

	async function loadRankings() {
		const res = await transactionApi.ranking({
			year: currentYear.value,
			month: currentMonth.value,
			type: 'expense'
		})
		const list = res.result?.data || []
		rankings.value = mapRankings(list)
		pieData.value = mapPieData(list)
	}

	async function loadMonthTransactions() {
		const year = currentYear.value
		const month = currentMonth.value
		const startDate = new Date(year, month - 1, 1, 0, 0, 0).toISOString()
		const endDate = new Date(year, month, 0, 23, 59, 59).toISOString()
		const res = await transactionApi.list({ startDate, endDate, pageSize: 500 })
		calendarDayMap.value = buildCalendarDayMap(res.result?.data || [])
	}

	async function loadPageData() {
		if (loading.value) return
		loading.value = true
		try {
			await Promise.all([loadStatistics(), loadRankings(), loadMonthTransactions()])
		} catch (error) {
			console.error('加载统计数据失败:', error)
		} finally {
			loading.value = false
		}
	}

	const showNotifications = () => {
		uni.showToast({ title: '暂无新通知', icon: 'none' })
	}

	const previousMonth = async () => {
		if (currentMonth.value === 1) {
			currentMonth.value = 12
			currentYear.value--
		} else {
			currentMonth.value--
		}
		updateCalendarMeta()
		await loadPageData()
	}

	const nextMonth = async () => {
		if (currentMonth.value === 12) {
			currentMonth.value = 1
			currentYear.value++
		} else {
			currentMonth.value++
		}
		updateCalendarMeta()
		await loadPageData()
	}

	const selectDay = (day) => {
		currentDay.value = day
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

	/* Date Picker */
	.date-picker-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-bottom: 64rpx;
		gap: 32rpx;
	}

	.date-picker {
		display: flex;
		flex-direction: row;
		align-items: center;
		background-color: #eae8e4;
		border-radius: 999rpx;
		padding: 20rpx 32rpx;
		border: 4rpx solid #e4e2de;
		box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
		position: relative;
	}

	.date-picker-btn {
		width: 56rpx;
		height: 56rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
	}

	.arrow {
		font-size: 48rpx;
		color: #544243;
		font-weight: bold;
	}

	.date-picker-content {
		display: flex;
		flex-direction: row;
		align-items: center;
		padding: 0 32rpx;
		gap: 16rpx;
	}

	.date-picker-text {
		font-size: 40rpx;
		font-weight: 700;
		color: #96454d;
	}

	.paw-icon {
		font-size: 36rpx;
	}

	.summary-pills {
		display: flex;
		flex-direction: row;
		gap: 24rpx;
		width: 100%;
	}

	.pill {
		flex: 1;
		background-color: rgba(255, 255, 255, 0.9);
		padding: 20rpx 24rpx;
		border-radius: 999rpx;
		border: 3rpx solid #efdfab;
		box-shadow: 0 8rpx 30rpx rgba(255, 154, 162, 0.1);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4rpx;
		overflow: hidden;
		min-width: 0;
	}

	.pill-label {
		font-size: 26rpx;
		font-weight: 600;
		color: #544243;
	}

	.pill-value {
		font-size: 40rpx;
		font-weight: 800;
		font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif;
		letter-spacing: 0.5rpx;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 100%;
	}

	.expense {
		color: #96454d;
	}

	.income {
		color: #78555e;
	}

	/* Card */
	.card {
		background: rgba(255, 255, 255, 0.7);
		backdrop-filter: blur(20rpx);
		border: 4rpx solid #e4e2de;
		border-radius: 32rpx;
		padding: 48rpx;
		margin-bottom: 48rpx;
		box-shadow: 0 16rpx 60rpx rgba(255, 154, 162, 0.1);
	}

	.card-header {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 12rpx;
		margin-bottom: 32rpx;
	}

	.card-title {
		font-size: 40rpx;
		font-weight: 700;
		color: #1b1c1a;
	}

	.calendar-icon,
	.chart-icon,
	.ranking-icon {
		font-size: 40rpx;
	}

	/* Calendar */
	.calendar-weekdays {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 16rpx;
		margin-bottom: 16rpx;
	}

	.weekday {
		text-align: center;
		font-size: 28rpx;
		font-weight: 600;
		color: #544243;
	}

	.calendar-days {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 16rpx;
	}

	.calendar-day {
		aspect-ratio: 1;
		border-radius: 24rpx;
		background-color: #ffffff;
		border: 4rpx solid #e4e2de;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		position: relative;
	}

	.calendar-day.empty {
		background-color: transparent;
		border: none;
		opacity: 0.5;
	}

	.calendar-day.active {
		background-color: rgba(255, 154, 162, 0.2);
		border-color: #ff9aa2;
	}

	.day-number {
		font-size: 32rpx;
		font-weight: 600;
		color: #1b1c1a;
	}

	.day-dots {
		display: flex;
		flex-direction: row;
		gap: 4rpx;
		margin-top: 8rpx;
	}

	.dot {
		width: 12rpx;
		height: 12rpx;
		border-radius: 50%;
	}

	.expense-dot {
		background-color: #96454d;
	}

	.income-dot {
		background-color: #78555e;
	}

	/* Pie Chart */
	.pie-chart-card {
		margin-bottom: 48rpx;
	}

	.pie-chart-content {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 48rpx;
	}

	.pie-chart-wrapper {
		flex-shrink: 0;
	}

	.pie-chart-placeholder {
		width: 240rpx;
		height: 240rpx;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		position: relative;
	}

	.pie-chart-placeholder::after {
		content: '';
		position: absolute;
		width: 140rpx;
		height: 140rpx;
		background-color: #ffffff;
		border-radius: 50%;
	}

	.pie-center-text {
		position: relative;
		z-index: 1;
		font-size: 32rpx;
		font-weight: 700;
		color: #544243;
	}

	.pie-legend {
		flex: 1;
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 24rpx 32rpx;
	}

	.legend-item {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.legend-row {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 12rpx;
	}

	.legend-dot {
		width: 24rpx;
		height: 24rpx;
		border-radius: 50%;
	}

	.legend-label {
		font-size: 28rpx;
		font-weight: 600;
		color: #1b1c1a;
	}

	.legend-percentage {
		font-size: 32rpx;
		font-weight: 700;
		color: #544243;
		padding-left: 36rpx;
	}

	/* Ranking */
	.ranking-list {
		display: flex;
		flex-direction: column;
		gap: 48rpx;
	}

	.ranking-item {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
	}

	.ranking-row {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 24rpx;
	}

	.rank-badge {
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
		flex-shrink: 0;
	}

	.rank-number {
		font-size: 32rpx;
		font-weight: bold;
		color: #ffffff;
	}

	.category-name {
		font-size: 36rpx;
		font-weight: 700;
		color: #1b1c1a;
		flex: 1;
	}

	.ranking-amount {
		font-size: 44rpx;
		font-weight: 700;
		color: #96454d;
		font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif;
		letter-spacing: 0.5rpx;
		flex-shrink: 0;
	}

	.ranking-progress {
		position: relative;
		height: 24rpx;
		background-color: #e4e2de;
		border-radius: 999rpx;
		overflow: visible;
	}

	.ranking-fill {
		height: 100%;
		border-radius: 999rpx;
		position: relative;
		transition: width 0.5s ease;
	}

	.yarn-ball {
		position: absolute;
		right: -16rpx;
		top: -8rpx;
		width: 40rpx;
		height: 40rpx;
		background-color: #96454d;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 4rpx 8rpx rgba(0, 0, 0, 0.1);
	}

	.paw-mini {
		font-size: 20rpx;
	}

	.empty-hint {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 24rpx;
	}

	.empty-text {
		font-size: 28rpx;
		color: rgba(84, 66, 67, 0.6);
	}
</style>
