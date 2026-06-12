<template>
	<view class="tab-bar-root">
		<view class="tab-bar-spacer" aria-hidden="true" />
		<view class="app-tab-bar">
			<view
				v-for="(item, index) in tabList"
				:key="item.pagePath"
				class="tab-bar-item"
				@tap="switchTab(index)"
			>
				<view class="tab-item-inner" :class="{ active: current === index }">
					<image class="tab-icon" :src="item.icon" mode="aspectFit" />
					<text class="tab-text">{{ item.text }}</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	/**
	 * 自定义底部 Tab 栏（圆角顶栏 + 粉色圆形选中态）
	 * 配合 pages.json tabBar.custom=true 隐藏原生 tabBar 后使用
	 */
	const props = defineProps({
		current: {
			type: Number,
			default: 0
		}
	})

	const tabList = [
		{
			pagePath: '/pages/index/index',
			text: '首页',
			icon: '/static/tabbar/icons/home.svg'
		},
		{
			pagePath: '/pages/assistant/assistant',
			text: '猫助',
			icon: '/static/tabbar/icons/assistant.svg'
		},
		{
			pagePath: '/pages/statistics/statistics',
			text: '统计',
			icon: '/static/tabbar/icons/stats.svg'
		},
		{
			pagePath: '/pages/profile/profile',
			text: '猫窝',
			icon: '/static/tabbar/icons/paw.svg'
		}
	]

	function switchTab(index) {
		if (index === props.current) return
		const item = tabList[index]
		if (!item) return
		uni.switchTab({ url: item.pagePath })
	}
</script>

<style>
	.tab-bar-root {
		flex-shrink: 0;
		width: 100%;
		pointer-events: none;
	}

	.tab-bar-spacer {
		height: 128rpx;
		height: calc(128rpx + constant(safe-area-inset-bottom));
		height: calc(128rpx + env(safe-area-inset-bottom));
	}

	.app-tab-bar {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		width: 100%;
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: space-around;
		background-color: #faf7f5;
		border-top: 2rpx solid rgba(217, 193, 193, 0.55);
		border-top-left-radius: 60rpx;
		border-top-right-radius: 60rpx;
		padding: 16rpx 12rpx 12rpx;
		padding-bottom: calc(12rpx + constant(safe-area-inset-bottom));
		padding-bottom: calc(12rpx + env(safe-area-inset-bottom));
		box-shadow: 0 -10rpx 36rpx rgba(93, 64, 55, 0.1);
		z-index: 10000;
		min-height: 128rpx;
		pointer-events: auto;
	}

	.tab-bar-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
	}

	.tab-item-inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 12rpx 20rpx 10rpx;
		border-radius: 999rpx;
		min-width: 96rpx;
		transition: background-color 0.2s ease, box-shadow 0.2s ease;
	}

	.tab-item-inner.active {
		background-color: #ff9aa2;
		border-radius: 50%;
		box-shadow: 0 6rpx 20rpx rgba(255, 154, 162, 0.42);
		padding: 16rpx 22rpx 14rpx;
	}

	.tab-icon {
		width: 44rpx;
		height: 44rpx;
		margin-bottom: 4rpx;
	}

	.tab-text {
		font-size: 22rpx;
		font-weight: 600;
		color: #5d4037;
		line-height: 1.2;
	}
</style>
