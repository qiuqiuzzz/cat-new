<template>
	<wechat-login-modal :show="loginModalVisible" @success="onLoginModalSuccess" />
</template>

<script setup>
	/**
	 * 全局登录层：挂到各 tab 页，因微信小程序 App.vue 无法渲染弹窗 UI
	 */
	import { loginModalVisible, onLoginModalSuccess } from '@/utils/auth.js'
</script>
