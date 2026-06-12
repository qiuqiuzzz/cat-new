<template>
	<view class="top-bar" :style="barStyle">
		<view class="top-bar-content" :style="contentStyle">
			<text class="page-title">{{ title }}</text>
			<view class="icon-btn" @tap="handleNotify">
				<text class="icon">🔔</text>
			</view>
		</view>
	</view>
</template>

<script setup>
	/**
	 * 页面顶栏：预留状态栏 + 胶囊区域，铃铛放在胶囊左侧
	 */
	import { ref, computed, onMounted } from 'vue'
	import { onShow } from '@dcloudio/uni-app'
	import { getNavBarMetrics, resetSystemInfoCache } from '@/utils/system.js'

	const props = defineProps({
		title: {
			type: String,
			default: '喵语账本'
		}
	})

	const emit = defineEmits(['notify'])

	const metrics = ref(getNavBarMetrics())

	function refreshMetrics() {
		resetSystemInfoCache()
		metrics.value = getNavBarMetrics()
	}

	onMounted(refreshMetrics)
	onShow(refreshMetrics)

	const barStyle = computed(() => ({
		height: `${metrics.value.navBarTotalHeight}px`,
		paddingTop: `${metrics.value.statusBarHeight}px`,
		boxSizing: 'border-box'
	}))

	const contentStyle = computed(() => ({
		height: `${metrics.value.contentHeight}px`,
		paddingRight: `${metrics.value.rightPadding}px`
	}))

	function handleNotify() {
		emit('notify')
	}
</script>

<style>
	.top-bar {
		flex-shrink: 0;
		width: 100%;
		z-index: 100;
		background-color: #fbf9f5;
		box-shadow: 0 2rpx 8rpx rgba(150, 69, 77, 0.1);
	}

	.top-bar-content {
		display: flex;
		flex-direction: row;
		justify-content: space-between;
		align-items: center;
		padding-left: 32rpx;
		box-sizing: border-box;
	}

	.page-title {
		flex: 1;
		font-size: 36rpx;
		font-weight: 700;
		color: #1b1c1a;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.icon-btn {
		width: 64rpx;
		height: 64rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.icon {
		font-size: 44rpx;
	}
</style>
