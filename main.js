/**
 * uni-app 应用启动入口
 */
import App from './App.vue'
import { createSSRApp } from 'vue'

export function createApp() {
	const app = createSSRApp(App)
	return { app }
}
