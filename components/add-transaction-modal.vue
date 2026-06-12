<template>
	<view class="modal-mask" v-if="show" @tap="handleMaskClick">
		<view class="modal-content" @tap.stop>
			<view class="modal-scroll-area">
				<!-- Header -->
				<view class="modal-header">
					<text class="modal-title">添加账单</text>
					<view class="close-btn" @tap="closeModal">
						<text class="close-icon">×</text>
					</view>
				</view>

				<!-- Type Tabs -->
				<view class="type-tabs">
					<view 
						class="type-tab" 
						:class="{active: transactionType === 'expense'}"
						@tap="transactionType = 'expense'"
					>
						<text class="tab-text">支出</text>
					</view>
					<view 
						class="type-tab" 
						:class="{active: transactionType === 'income'}"
						@tap="transactionType = 'income'"
					>
						<text class="tab-text">收入</text>
					</view>
				</view>

				<!-- Amount Input -->
				<view class="amount-section">
					<text class="amount-label">金额</text>
					<view class="amount-input-wrapper">
						<text class="currency-symbol">¥</text>
						<input 
							class="amount-input" 
							type="digit"
							v-model="amount"
							placeholder="0.00"
							placeholder-style="color: rgba(27, 28, 26, 0.3);"
						/>
					</view>
				</view>

				<!-- Category Selection -->
				<view class="category-section">
					<text class="section-label">分类</text>
					<view class="category-grid">
						<view
							class="category-item"
							v-for="(cat, index) in categories"
							:key="index"
							:class="{ active: selectedCategory === cat.name }"
							@tap="selectedCategory = cat.name"
						>
							<view class="category-icon-wrap">
								<image class="category-icon" :src="cat.icon" mode="aspectFit" />
							</view>
							<text class="category-name">{{ cat.name }}</text>
						</view>
					</view>
				</view>

				<!-- Title Input -->
				<view class="input-section">
					<text class="section-label">标题</text>
					<input 
						class="text-input" 
						v-model="title"
						placeholder="输入标题..."
						placeholder-style="color: rgba(84, 66, 67, 0.5);"
					/>
				</view>

				<!-- Description Input -->
				<view class="input-section">
					<text class="section-label">备注</text>
					<textarea 
						class="textarea-input" 
						v-model="description"
						placeholder="输入备注..."
						placeholder-style="color: rgba(84, 66, 67, 0.5);"
						:maxlength="200"
					></textarea>
				</view>

				<!-- Date Picker -->
				<view class="input-section">
					<text class="section-label">日期</text>
					<picker mode="date" :value="date" @change="onDateChange">
						<view class="date-picker-btn">
							<text class="date-text">{{date}}</text>
							<text class="picker-icon">📅</text>
						</view>
					</picker>
				</view>
			</view>

			<!-- Action Buttons - Fixed at bottom -->
			<view class="modal-button-area">
				<view class="action-buttons">
					<view class="cancel-btn" @tap="closeModal">
						<text class="btn-text">取消</text>
					</view>
					<view class="submit-btn" @tap="handleSubmit">
						<text class="btn-text">确认</text>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	/**
	 * 手动记账弹窗：选择类型、分类、金额后提交给首页保存
	 */
	import { ref, watch, computed } from 'vue'
	import { getCategoriesByType } from '@/utils/categories.js'

	const props = defineProps({
		show: {
			type: Boolean,
			default: false
		},
		initialType: {
			type: String,
			default: 'expense',
			validator: (value) => ['expense', 'income'].includes(value)
		}
	})

	const emit = defineEmits(['close', 'submit'])

	const transactionType = ref('expense')
	const amount = ref('')
	const selectedCategory = ref('')
	const title = ref('')
	const description = ref('')
	const date = ref(formatDate(new Date()))

	const categories = computed(() => getCategoriesByType(transactionType.value))

	watch(() => transactionType.value, (newType) => {
		selectedCategory.value = getCategoriesByType(newType)[0].name
	})

	watch(() => props.show, (newVal) => {
		if (newVal) {
			resetForm()
		}
	})

	/** 格式化为 YYYY-MM-DD */
	function formatDate(d) {
		const year = d.getFullYear()
		const month = String(d.getMonth() + 1).padStart(2, '0')
		const day = String(d.getDate()).padStart(2, '0')
		return `${year}-${month}-${day}`
	}

	function onDateChange(e) {
		date.value = e.detail.value
	}

	function handleMaskClick() {
		closeModal()
	}

	function closeModal() {
		emit('close')
	}

	function resetForm() {
		// 使用传入的 initialType 或默认值
		transactionType.value = props.initialType || 'expense'
		amount.value = ''
		selectedCategory.value = getCategoriesByType(transactionType.value)[0].name
		title.value = ''
		description.value = ''
		date.value = formatDate(new Date())
	}

	function handleSubmit() {
		// Validation
		if (!amount.value || parseFloat(amount.value) <= 0) {
			uni.showToast({
				title: '请输入金额',
				icon: 'none'
			})
			return
		}

		if (!selectedCategory.value) {
			uni.showToast({
				title: '请选择分类',
				icon: 'none'
			})
			return
		}

		if (!title.value.trim()) {
			uni.showToast({
				title: '请输入标题',
				icon: 'none'
			})
			return
		}

		emit('submit', {
			type: transactionType.value,
			amount: parseFloat(amount.value),
			category: selectedCategory.value,
			title: title.value.trim(),
			description: description.value.trim(),
			date: date.value
		})

		// Close modal
		closeModal()
	}
</script>

<style>
	.modal-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background-color: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		z-index: 10001;
	}

	.modal-content {
		width: 100%;
		max-height: 85vh;
		background-color: #fbf9f5;
		border-radius: 48rpx 48rpx 0 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		overflow-x: hidden;
	}
	
	.modal-scroll-area {
		flex: 1;
		overflow-y: auto;
		overflow-x: hidden;
		padding: 48rpx 32rpx 24rpx;
		box-sizing: border-box;
		width: 100%;
	}
	
	.modal-button-area {
		flex-shrink: 0;
		padding: 24rpx 32rpx 48rpx;
		padding-bottom: calc(48rpx + constant(safe-area-inset-bottom));
		padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
		background-color: #fbf9f5;
		border-top: 2rpx solid #efeeea;
		box-sizing: border-box;
		width: 100%;
	}

	.modal-header {
		display: flex;
		flex-direction: row;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 32rpx;
	}

	.modal-title {
		font-size: 48rpx;
		font-weight: 700;
		color: #1b1c1a;
	}

	.close-btn {
		width: 64rpx;
		height: 64rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.close-icon {
		font-size: 72rpx;
		color: #544243;
		line-height: 64rpx;
	}

	.type-tabs {
		display: flex;
		flex-direction: row;
		background-color: #efeeea;
		border-radius: 24rpx;
		padding: 8rpx;
		margin-bottom: 32rpx;
		width: 100%;
		box-sizing: border-box;
	}

	.type-tab {
		flex: 1;
		padding: 20rpx;
		border-radius: 16rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.type-tab.active {
		background-color: #ffffff;
		box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
	}

	.tab-text {
		font-size: 32rpx;
		font-weight: 600;
		color: #1b1c1a;
	}

	.amount-section {
		margin-bottom: 32rpx;
		width: 100%;
		box-sizing: border-box;
	}

	.amount-label {
		font-size: 28rpx;
		font-weight: 600;
		color: #544243;
		margin-bottom: 16rpx;
		display: block;
	}

	.amount-input-wrapper {
		display: flex;
		flex-direction: row;
		align-items: center;
		background-color: #ffffff;
		border-radius: 24rpx;
		padding: 24rpx 32rpx;
		border: 2rpx solid #efeeea;
		box-sizing: border-box;
	}

	.currency-symbol {
		font-size: 56rpx;
		font-weight: 700;
		color: #96454d;
		margin-right: 16rpx;
	}

	.amount-input {
		flex: 1;
		font-size: 56rpx;
		font-weight: 700;
		color: #1b1c1a;
	}

	.category-section {
		margin-bottom: 32rpx;
		width: 100%;
		box-sizing: border-box;
	}

	.section-label {
		font-size: 28rpx;
		font-weight: 600;
		color: #544243;
		margin-bottom: 16rpx;
		display: block;
	}

	.category-grid {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		gap: 16rpx;
		padding: 8rpx 0 4rpx;
	}

	.category-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: calc((100% - 80rpx) / 6);
	}

	.category-icon-wrap {
		width: 96rpx;
		height: 96rpx;
		border-radius: 50%;
		background-color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 3rpx solid #eceae6;
		box-shadow: 0 6rpx 20rpx rgba(27, 28, 26, 0.06);
		margin-bottom: 12rpx;
		transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
	}

	.category-icon {
		width: 68rpx;
		height: 68rpx;
	}

	.category-name {
		font-size: 22rpx;
		font-weight: 500;
		color: #544243;
		text-align: center;
		line-height: 1.3;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.category-item.active .category-icon-wrap {
		border-color: #ff9aa2;
		border-width: 4rpx;
		box-shadow: 0 8rpx 24rpx rgba(255, 154, 162, 0.35);
		transform: scale(1.06);
	}

	.category-item.active .category-name {
		color: #96454d;
		font-weight: 700;
	}

	.input-section {
		margin-bottom: 32rpx;
		width: 100%;
		box-sizing: border-box;
	}

	.text-input {
		width: 100%;
		height: 88rpx;
		background-color: #ffffff;
		border-radius: 24rpx;
		padding: 24rpx 32rpx;
		font-size: 32rpx;
		color: #1b1c1a;
		border: 2rpx solid #efeeea;
		box-sizing: border-box;
		line-height: 40rpx;
	}

	.textarea-input {
		width: 100%;
		height: 120rpx;
		min-height: 120rpx;
		max-height: 120rpx;
		background-color: #ffffff;
		border-radius: 24rpx;
		padding: 24rpx 32rpx;
		font-size: 32rpx;
		color: #1b1c1a;
		border: 2rpx solid #efeeea;
		box-sizing: border-box;
	}

	.date-picker-btn {
		display: flex;
		flex-direction: row;
		justify-content: space-between;
		align-items: center;
		background-color: #ffffff;
		border-radius: 24rpx;
		padding: 24rpx 32rpx;
		border: 2rpx solid #efeeea;
		box-sizing: border-box;
	}

	.date-text {
		font-size: 32rpx;
		color: #1b1c1a;
	}

	.picker-icon {
		font-size: 40rpx;
	}

	.action-buttons {
		display: flex;
		flex-direction: row;
		gap: 24rpx;
	}

	.cancel-btn,
	.submit-btn {
		flex: 1;
		padding: 28rpx;
		border-radius: 24rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.cancel-btn {
		background-color: #efeeea;
	}

	.submit-btn {
		background: linear-gradient(135deg, #ff9aa2 0%, #96454d 100%);
	}

	.btn-text {
		font-size: 32rpx;
		font-weight: 600;
	}

	.cancel-btn .btn-text {
		color: #544243;
	}

	.submit-btn .btn-text {
		color: #ffffff;
	}
</style>
