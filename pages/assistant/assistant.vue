<template>
  <view class="page">
    <page-top-bar title="猫助手" @notify="showNotifications" />

    <!-- AI 内容区 -->
    <scroll-view class="main-content" scroll-y :scroll-into-view="scrollIntoView">
      <!-- 空状态欢迎 -->
      <view class="welcome-section" v-if="chatHistory.length === 0 && pendingBills.length === 0">
        <view class="cat-face">
          <view class="cat-ears">
            <view class="cat-ear left"></view>
            <view class="cat-ear right"></view>
          </view>
          <view class="cat-head">
            <text class="cat-emoji">😸</text>
          </view>
        </view>
        <text class="welcome-title">喵~ 我是你的记账小助手</text>
        <text class="welcome-desc">按住下方说话，试试「中午吃饭38」或「这个月花了多少」</text>
      </view>

      <!-- 对话记录 -->
      <view class="chat-history" v-if="chatHistory.length > 0">
        <view class="chat-item" v-for="(item, index) in chatHistory" :key="index" :id="'chat-' + index">
          <!-- 用户消息（右侧） -->
          <view class="msg-row msg-row-user">
            <view class="msg-bubble user-bubble">
              <text class="msg-text">{{ item.userMsg }}</text>
            </view>
            <view class="msg-avatar-col">
              <image class="msg-avatar-img" :src="userAvatar" mode="aspectFill" />
              <text class="msg-user-name">{{ userNickname }}</text>
              <text class="msg-time">{{ formatChatTime(item.userTime) }}</text>
            </view>
          </view>
          <!-- 助手消息（左侧）：思考中显示 ... -->
          <view class="msg-row msg-row-bot" v-if="item.typing || item.botMsg">
            <view class="msg-avatar-col">
              <view class="msg-avatar-bot">
                <text>😸</text>
              </view>
              <text class="msg-time">{{ item.typing ? '' : formatChatTime(item.botTime) }}</text>
            </view>
            <view class="msg-bubble bot-bubble" :class="{ 'typing-bubble': item.typing }">
              <text v-if="item.typing" class="typing-dots">...</text>
              <text v-else class="msg-text">{{ item.botMsg }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 统计结果 -->
      <view class="stats-card" v-if="lastStatistics">
        <view class="stats-header">
          <text class="stats-title">📊 {{ statsPeriodLabel(lastStatistics) }}</text>
        </view>
        <view class="stats-row">
          <view class="stats-item">
            <text class="stats-label">支出</text>
            <text class="stats-value expense">¥{{ lastStatistics.expense }}</text>
          </view>
          <view class="stats-item">
            <text class="stats-label">收入</text>
            <text class="stats-value income">¥{{ lastStatistics.income }}</text>
          </view>
          <view class="stats-item">
            <text class="stats-label">结余</text>
            <text class="stats-value">¥{{ lastStatistics.balance }}</text>
          </view>
        </view>
        <text class="stats-sub">共 {{ lastStatistics.count }} 笔记录</text>
      </view>

      <!-- 待确认账单 -->
      <view class="ai-result-card" v-if="pendingBills.length > 0">
        <view class="card-header">
          <text class="sparkle">✨</text>
          <text class="card-title">待确认账单 ({{ pendingBills.length }})</text>
        </view>

        <view class="bill-block" v-for="(bill, index) in pendingBills" :key="bill.temp_id || index">
          <view class="bill-block-header">
            <text class="bill-index">第 {{ index + 1 }} 笔 · {{ bill.type === "income" ? "收入" : "支出" }}</text>
            <view class="bill-header-actions">
              <text v-if="bill.save_action === 'update'" class="bill-tag update">修改</text>
              <text v-else-if="bill.save_action === 'delete'" class="bill-tag delete">删除</text>
              <text class="bill-delete" @tap="removeBill(index)">移除</text>
            </view>
          </view>

          <view class="result-row">
            <text class="row-label">金额</text>
            <view class="row-value-wrapper">
              <text class="currency-symbol">¥</text>
              <text class="row-value amount">{{ bill.amount }}</text>
            </view>
          </view>

          <view class="result-row clickable" @tap="showCategoryPicker(index)">
            <text class="row-label">分类</text>
            <view class="row-value-wrapper">
              <image class="category-icon-small" :src="getCategoryIcon(bill.category)" mode="aspectFit" />
              <text class="row-value">{{ bill.category }}</text>
              <text class="arrow">›</text>
            </view>
          </view>

          <view class="result-row clickable" @tap="showRemarkInput(index)">
            <text class="row-label">备注</text>
            <view class="row-value-wrapper">
              <text class="row-value">{{ bill.remark || bill.title || "点击添加" }}</text>
              <text class="arrow">›</text>
            </view>
          </view>

          <view class="result-row">
            <text class="row-label">时间</text>
            <view class="row-value-wrapper">
              <text class="row-value">{{ bill.time }}</text>
            </view>
          </view>
        </view>

        <view class="action-buttons">
          <view class="action-btn secondary" @tap="() => clearSession(true)">
            <text class="btn-text">清空对话</text>
          </view>
          <view class="action-btn primary" @tap="confirmSave">
            <text class="btn-text">全部保存 ✓</text>
          </view>
        </view>
      </view>

      <view id="chat-bottom"></view>
    </scroll-view>

    <!-- 底部输入栏：默认语音，可切换键盘 -->
    <view class="bottom-input-bar">
      <view v-if="inputMode === 'voice'" class="voice-input-row">
        <view class="mode-switch-btn" @tap="inputMode = 'text'">
          <text class="mode-switch-icon">⌨️</text>
        </view>
        <view
          class="hold-talk-btn"
          :class="{ recording: isRecording }"
          @touchstart="startRecording"
          @touchend="stopRecording"
          @touchcancel="cancelRecording"
        >
          <text class="hold-talk-icon">🎤</text>
          <text class="hold-talk-text">{{ isRecording ? `录音中 ${recordSeconds}s · 松开发送` : "按住说话" }}</text>
        </view>
      </view>

      <view v-else class="text-input-row">
        <view class="mode-switch-btn" @tap="inputMode = 'voice'">
          <text class="mode-switch-icon">🎤</text>
        </view>
        <input
          class="text-input"
          v-model="inputText"
          placeholder="输入记账内容..."
          confirm-type="send"
          @confirm="sendTextInput"
        />
        <view class="send-btn" @tap="sendTextInput">
          <text class="send-text">发送</text>
        </view>
      </view>

      <text class="bottom-hint">
        {{ inputMode === 'voice'
          ? (isRecording ? '松开手指，结束录音' : '语音记账 · 点击 ⌨️ 切换文字输入')
          : '文字输入 · 点击 🎤 切换语音' }}
      </text>
    </view>

    <!-- 分类选择 -->
    <view class="category-picker-mask" v-if="categoryPickerVisible" @tap="categoryPickerVisible = false">
      <view class="category-picker-panel" @tap.stop>
        <text class="category-picker-title">选择分类</text>
        <scroll-view scroll-y class="category-picker-scroll">
          <view class="category-grid">
            <view
              v-for="item in pickerCategories"
              :key="item.name"
              class="category-grid-item"
              @tap="selectCategory(item.name)"
            >
              <view class="category-grid-icon-wrap">
                <image class="category-grid-icon" :src="item.icon" mode="aspectFit" />
              </view>
              <text class="category-grid-label">{{ item.name }}</text>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>
    <app-tab-bar :current="1" />
    <global-login-layer />
  </view>
</template>

<script setup>
/**
 * 猫助手页：语音/文字 → voiceRecognition → assistantChat → 待确认账单 → transaction 入库
 */
import { ref, onMounted, onUnmounted } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { getCategoriesByType, getCategoryIcon } from "@/utils/categories.js";
import { callCloud, transactionApi, assistantApi } from "@/utils/api.js";
import { getStoredUser } from "@/utils/auth.js";
import { resolveBillDate } from "@/utils/bill-time.js";
import AppTabBar from '@/components/app-tab-bar.vue'
import PageTopBar from '@/components/page-top-bar.vue'

const SESSION_KEY = "cat_assistant_session_id";

// —— 页面状态 ——
const inputMode = ref("voice"); // 默认语音输入

let recorderManager = null;
let recordStartTime = 0;
let recordTimer = null;
let permissionWaitTimer = null;
let recordSessionId = 0;
let isTouching = false; // 手指是否仍在按住说话按钮
let recorderActive = false; // 微信录音器是否真正在录
let isStarting = false; // start() 已调用，等待 onStart
let shouldRecognize = false;
let isLoadingShown = false;
let recordPermissionGranted = false; // 本会话内已确认有麦克风权限
let recordPermissionPromise = null; // 去重进行中的权限检查

const recordSeconds = ref(0);

onMounted(() => {
  syncUserProfile();
  initSession();
  loadSession();
  initRecorder();
});

onShow(() => {
  syncUserProfile();
});

uni.$on("login-success", syncUserProfile);

onUnmounted(() => {
  uni.$off("login-success", syncUserProfile);
  clearRecordTimer();
  if (recorderManager) {
    try {
      recorderManager.stop();
    } catch (e) {}
    recorderManager = null;
  }
});

// —— 录音与 Loading 工具 ——
const clearRecordTimer = () => {
  if (recordTimer) {
    clearInterval(recordTimer);
    recordTimer = null;
  }
  recordSeconds.value = 0;
};

const clearPermissionWaitTimer = () => {
  if (permissionWaitTimer) {
    clearTimeout(permissionWaitTimer);
    permissionWaitTimer = null;
  }
};

const safeHideLoading = () => {
  if (!isLoadingShown) return;
  isLoadingShown = false;
  try {
    uni.hideLoading();
  } catch (e) {}
};

const safeShowLoading = (title) => {
  safeHideLoading();
  isLoadingShown = true;
  uni.showLoading({ title, mask: true });
};

const resetRecordState = () => {
  recordSessionId += 1;
  clearRecordTimer();
  clearPermissionWaitTimer();
  isRecording.value = false;
  recorderActive = false;
  isStarting = false;
  shouldRecognize = false;
};

const forceStopRecorder = () => {
  if (!recorderManager) return;
  try {
    recorderManager.stop();
  } catch (e) {}
};

const getRecordDurationMs = (duration) => {
  const elapsed = Date.now() - recordStartTime;
  if (!duration || duration <= 0) {
    return elapsed;
  }
  // 微信一般返回 ms；若数值很小则按秒处理
  if (duration < 60) {
    return Math.max(elapsed, duration * 1000);
  }
  return Math.max(elapsed, duration);
};

const scrollIntoView = ref("");
const isRecording = ref(false);
const inputText = ref("");
const sessionId = ref("");
const pendingBills = ref([]);
const editingBillIndex = ref(0);
const chatHistory = ref([]);
const lastStatistics = ref(null);
const categoryPickerVisible = ref(false);
const pickerCategories = ref([]);
const userAvatar = ref("/static/logo.png");
const userNickname = ref("喵友");

/** 聊天气泡下方时间，格式 HH:mm */
const formatChatTime = (ts) => {
  if (!ts) return "";
  const d = new Date(ts);
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
};

const syncUserProfile = () => {
  const user = getStoredUser();
  userAvatar.value = user?.avatar || "/static/logo.png";
  userNickname.value = user?.nickname || "喵友";
};

const statsPeriodLabel = (stats) => {
  if (!stats) return "统计";
  if (stats.label) return `${stats.label}统计`;
  if (stats.range === "day" && stats.day) {
    return `${stats.year}年${stats.month}月${stats.day}日统计`;
  }
  if (stats.range === "year") return `${stats.year}年统计`;
  return `${stats.year}年${stats.month}月统计`;
};

// —— 会话管理 ——
const createSessionId = () => `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const initSession = () => {
  let sid = uni.getStorageSync(SESSION_KEY);
  if (!sid) {
    sid = createSessionId();
    uni.setStorageSync(SESSION_KEY, sid);
  }
  sessionId.value = sid;
};

const loadSession = async () => {
  if (!sessionId.value) return;
  try {
    const res = await assistantApi.getSession(sessionId.value);
    if (res.result?.code === 200 && res.result.data) {
      pendingBills.value = res.result.data.pending_bills || [];
      const messages = res.result.data.messages || [];
      chatHistory.value = messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .reduce((list, m, i, arr) => {
          if (m.role === "user") {
            const next = arr[i + 1];
            list.push({
              userMsg: m.content,
              userTime: m.time || Date.now(),
              botMsg: next && next.role === "assistant" ? next.content : "",
              botTime: next && next.role === "assistant" ? next.time : null,
              typing: false,
            });
          }
          return list;
        }, []);
    }
  } catch (err) {
    console.warn("加载会话失败:", err);
  }
};

const scrollToBottom = () => {
  setTimeout(() => {
    scrollIntoView.value = "chat-bottom";
  }, 100);
};

const showNotifications = () => {
  uni.showToast({ title: "暂无新通知", icon: "none" });
};

/** 确保已授权麦克风；首次由 recorderManager.start() 统一弹窗，避免重复授权 */
const ensureRecordPermission = () => {
  if (recordPermissionGranted) {
    return Promise.resolve();
  }
  if (recordPermissionPromise) {
    return recordPermissionPromise;
  }

  recordPermissionPromise = new Promise((resolve, reject) => {
    uni.getSetting({
      success: (setting) => {
        const status = setting.authSetting?.["scope.record"];
        if (status === true) {
          recordPermissionGranted = true;
          resolve();
          return;
        }
        if (status === false) {
          reject(new Error("denied"));
          return;
        }
        // 未询问过：不在此处 authorize，交给 start() 触发唯一一次授权弹窗
        resolve();
      },
      fail: () => reject(new Error("setting")),
    });
  }).finally(() => {
    recordPermissionPromise = null;
  });

  return recordPermissionPromise;
};

const showRecordPermissionModal = () => {
  uni.showModal({
    title: "需要麦克风权限",
    content: "请在设置中允许使用麦克风，以使用语音记账",
    confirmText: "去设置",
    success: (res) => {
      if (res.confirm) uni.openSetting();
    },
  });
};

const tryStartRecorder = (session) => {
  if (session !== recordSessionId || !isTouching) {
    resetRecordState();
    return;
  }

  clearPermissionWaitTimer();
  permissionWaitTimer = setTimeout(() => {
    if (isStarting && !recorderActive) {
      console.warn("录音启动超时，重置状态");
      resetRecordState();
      forceStopRecorder();
    }
  }, 15000);

  try {
    recorderManager.start({
      duration: 30000,
      format: "pcm",
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 48000,
      frameSize: 50,
    });
  } catch (e) {
    console.error("❌ 启动录音失败:", e);
    resetRecordState();
    uni.showToast({ title: "无法启动录音", icon: "none" });
  }
};

// 初始化录音管理器（只注册一次回调）
// —— 语音录制 ——
const initRecorder = () => {
  if (recorderManager) return;
  recorderManager = uni.getRecorderManager();

  recorderManager.onStart(() => {
    console.log("✅ 录音开始");
    // 授权弹窗期间用户已松手，不应进入录音/计时状态
    if (!isTouching) {
      resetRecordState();
      forceStopRecorder();
      return;
    }

    clearPermissionWaitTimer();
    isStarting = false;
    recordPermissionGranted = true;
    recorderActive = true;
    recordStartTime = Date.now();
    recordSeconds.value = 0;
    clearRecordTimer();
    recordTimer = setInterval(() => {
      recordSeconds.value = Math.floor((Date.now() - recordStartTime) / 1000);
    }, 200);
    isRecording.value = true;
  });

  recorderManager.onStop((res) => {
    console.log("✅ 录音结束", res.tempFilePath, res.duration);
    const needRecognize = shouldRecognize;
    resetRecordState();

    if (needRecognize && res.tempFilePath) {
      safeShowLoading("识别中...");
      recognizeAudio(res.tempFilePath, res.duration);
    }
  });

  recorderManager.onError((res) => {
    console.error("❌ 录音错误:", res);
    const errMsg = res.errMsg || "";
    const isAlreadyRecording = errMsg.includes("don't start record again");
    const isPermissionError =
      errMsg.includes("auth deny") ||
      errMsg.includes("permission") ||
      errMsg.includes("authorize");

    resetRecordState();
    safeHideLoading();

    if (isAlreadyRecording) {
      forceStopRecorder();
      return;
    }

    if (isPermissionError) {
      showRecordPermissionModal();
      return;
    }

    uni.showToast({
      title: "录音失败，请重试",
      icon: "none",
    });
  });
};

// 按住开始录音
const startRecording = () => {
  if (recorderActive || isStarting || recordPermissionPromise) return;

  initRecorder();
  console.log("=== 开始录音 ===");

  const session = ++recordSessionId;
  isTouching = true;
  shouldRecognize = false;
  clearRecordTimer();
  isStarting = true;

  ensureRecordPermission()
    .then(() => {
      if (session !== recordSessionId || !isTouching || !isStarting) {
        resetRecordState();
        return;
      }
      tryStartRecorder(session);
    })
    .catch(() => {
      if (session !== recordSessionId) return;
      isTouching = false;
      resetRecordState();
      showRecordPermissionModal();
    });
};

// 松开停止录音并识别
const stopRecording = () => {
  console.log("=== 停止录音 ===");
  isTouching = false;

  if (!recorderActive && !isStarting && !isRecording.value) return;

  // 授权/启动等待中：仅标记松手，不打断流程，避免重复弹窗
  if (isStarting && !recorderActive) {
    return;
  }

  const holdMs = Date.now() - recordStartTime;
  shouldRecognize = holdMs >= 800;

  if (!shouldRecognize) {
    uni.showToast({ title: "请按住至少 1 秒再松开", icon: "none" });
  }

  if (recorderActive || isStarting) {
    forceStopRecorder();
  } else {
    resetRecordState();
  }
};

const cancelRecording = () => {
  isTouching = false;
  shouldRecognize = false;
  if (isStarting && !recorderActive) {
    return;
  }
  if (recorderActive || isStarting) {
    forceStopRecorder();
  } else {
    resetRecordState();
  }
};

// 读取录音文件并调用云函数识别
// —— 语音识别与 AI 对话 ——
const recognizeAudio = (filePath, duration) => {
  const recordMs = getRecordDurationMs(duration);
  console.log("录音时长:", recordMs, "ms, 微信返回:", duration);

  const fs = uni.getFileSystemManager();
  fs.getFileInfo({
    filePath,
    success: (fileInfo) => {
      if (recordMs < 800 && fileInfo.size < 8000) {
        safeHideLoading();
        uni.showToast({ title: "请按住至少 1 秒再松开", icon: "none" });
        return;
      }
      fs.readFile({
        filePath,
        encoding: "base64",
        success: (res) => {
          callVoiceRecognition(res.data, fileInfo.size);
        },
        fail: (err) => {
          console.error("❌ 读取录音文件失败:", err);
          safeHideLoading();
          uni.showToast({ title: "读取录音失败", icon: "none" });
        },
      });
    },
    fail: (err) => {
      console.error("❌ 获取录音文件信息失败:", err);
      safeHideLoading();
      uni.showToast({ title: "读取录音失败", icon: "none" });
    },
  });
};

// 调用云函数进行百度语音识别
const callVoiceRecognition = (audioBase64, audioLength) => {
  console.log("上传识别, 音频大小:", audioLength, "bytes");

  callCloud("voiceRecognition", {
    audioBase64,
    audioLength,
    format: "pcm",
    rate: 16000,
  }).then((res) => {
      safeHideLoading();
      console.log("云函数返回:", res);

      const recognizedText = res.result?.data?.result?.trim?.() || "";
      if (res.result && res.result.code === 200 && recognizedText) {
        console.log("========================================");
        console.log("✅ 识别结果:", recognizedText);
        console.log("========================================");
        callAssistantChat(recognizedText);
        return;
      }

      const errMsg = res.result?.message || "未识别到语音内容";
      console.error("❌ 识别失败:", errMsg);
      uni.showToast({ title: errMsg, icon: "none", duration: 2500 });
  }).catch((err) => {
      console.error("❌ 云函数调用失败:", err);
      safeHideLoading();
      const errMsg = err?.errMsg || err?.message || "";
      const isDomainError = errMsg.includes("domain list");
      uni.showModal({
        title: "云函数调用失败",
        content: isDomainError
          ? "请求域名未加入白名单。开发阶段：微信开发者工具 → 详情 → 本地设置 → 勾选「不校验合法域名」。上线前：在微信公众平台 → 开发设置 → 服务器域名，添加 https://api.bspapp.com 和 https://api.next.bspapp.com"
          : "请确认已关联 uniCloud 服务空间，并已上传部署 voiceRecognition 云函数。",
        showCancel: false,
      });
  });
};

// 文字输入发送
const sendTextInput = () => {
  const text = inputText.value.trim();
  if (!text) {
    uni.showToast({ title: "请输入内容", icon: "none" });
    return;
  }
  inputText.value = "";
  callAssistantChat(text);
};

// 调用 LangChain + DeepSeek 助手（含上下文记忆）
const callAssistantChat = async (text) => {
  if (!sessionId.value) initSession();
  if (chatHistory.value.some((item) => item.typing)) return;

  const chatItem = {
    userMsg: text,
    userTime: Date.now(),
    botMsg: "",
    botTime: null,
    typing: true,
  };
  chatHistory.value.push(chatItem);
  scrollToBottom();

  try {
    const res = await assistantApi.chat(text, sessionId.value);
    console.log("assistantChat 返回:", res);

    const last = chatHistory.value[chatHistory.value.length - 1];
    if (!last) return;

    if (res.result?.code === 200 && res.result.data) {
      const data = res.result.data;
      pendingBills.value = data.pending_bills || [];
      if (data.intent === "statistics" && data.statistics) {
        lastStatistics.value = data.statistics;
      } else {
        lastStatistics.value = null;
      }
      last.botMsg = data.reply || "已更新账单";
      last.botTime = Date.now();
      last.typing = false;
      scrollToBottom();
      return;
    }

    last.botMsg = res.result?.message || "AI 处理失败，请重试";
    last.botTime = Date.now();
    last.typing = false;
    scrollToBottom();
  } catch (err) {
    console.error("assistantChat 调用失败:", err);
    const last = chatHistory.value[chatHistory.value.length - 1];
    if (last) {
      last.botMsg = "喵~ 网络开小差了，请稍后再试";
      last.botTime = Date.now();
      last.typing = false;
    }
    scrollToBottom();
  }
};

// —— 待确认账单编辑与保存 ——
const showCategoryPicker = (index) => {
  const bill = pendingBills.value[index];
  if (!bill) return;
  editingBillIndex.value = index;
  pickerCategories.value = getCategoriesByType(bill.type);
  categoryPickerVisible.value = true;
};

const selectCategory = (name) => {
  const bill = pendingBills.value[editingBillIndex.value];
  if (bill) {
    bill.category = name;
  }
  categoryPickerVisible.value = false;
};

const showRemarkInput = (index) => {
  editingBillIndex.value = index;
  const bill = pendingBills.value[index];
  if (!bill) return;
  uni.showModal({
    title: "添加备注",
    editable: true,
    placeholderText: "请输入备注信息",
    content: bill.remark || bill.title || "",
    success: (res) => {
      if (res.confirm && res.content) {
        pendingBills.value[index].remark = res.content;
        pendingBills.value[index].title = res.content;
      }
    },
  });
};

const removeBill = (index) => {
  pendingBills.value.splice(index, 1);
  uni.showToast({ title: "已从待确认列表移除", icon: "none" });
};

const clearSession = async (showToast = true) => {
  try {
    await assistantApi.clearSession(sessionId.value);
    pendingBills.value = [];
    chatHistory.value = [];
    lastStatistics.value = null;
    if (showToast) {
      uni.showToast({ title: "已清空对话", icon: "none" });
    }
  } catch (err) {
    console.warn("清空会话失败:", err);
  }
};

const confirmSave = async () => {
  if (pendingBills.value.length === 0) {
    uni.showToast({ title: "没有待保存的账单", icon: "none" });
    return;
  }

  uni.showLoading({ title: "保存中...", mask: true });
  try {
    let addCount = 0;
    let updateCount = 0;
    let deleteCount = 0;
    const savedRecords = [];
    const removedIds = [];

    for (const bill of pendingBills.value) {
      const saveAction = bill.save_action || (bill.transaction_id ? "update" : "create");
      const billDate = bill.date_iso || resolveBillDate(bill.time).toISOString();

      if (saveAction === "delete" && bill.transaction_id) {
        await transactionApi.delete(bill.transaction_id);
        removedIds.push(bill.transaction_id);
        deleteCount += 1;
        continue;
      }

      if (bill.transaction_id) {
        await transactionApi.update({
          id: bill.transaction_id,
          type: bill.type,
          amount: parseFloat(bill.amount),
          category: bill.category,
          title: bill.title || bill.remark || "语音记账",
          description: bill.remark || "",
          date: billDate,
        });
        savedRecords.push({
          temp_id: bill.temp_id,
          transaction_id: bill.transaction_id,
          type: bill.type,
          amount: bill.amount,
          category: bill.category,
          title: bill.title || bill.remark || "语音记账",
          remark: bill.remark || "",
          time: bill.time,
        });
        updateCount += 1;
        continue;
      }

      const res = await transactionApi.add({
        type: bill.type,
        amount: parseFloat(bill.amount),
        category: bill.category,
        title: bill.title || bill.remark || "语音记账",
        description: bill.remark || "",
        date: billDate,
      });
      const newId = res.result?.data?.id || res.result?.data?._id;
      if (newId) {
        savedRecords.push({
          temp_id: bill.temp_id,
          transaction_id: newId,
          type: bill.type,
          amount: bill.amount,
          category: bill.category,
          title: bill.title || bill.remark || "语音记账",
          remark: bill.remark || "",
          time: bill.time,
        });
      }
      addCount += 1;
    }

    uni.hideLoading();
    pendingBills.value = [];

    const parts = [];
    if (addCount) parts.push(`新增 ${addCount} 笔`);
    if (updateCount) parts.push(`修改 ${updateCount} 笔`);
    if (deleteCount) parts.push(`删除 ${deleteCount} 笔`);
    const summary = parts.length ? parts.join("，") : "已处理";

    chatHistory.value.push({
      userMsg: "[保存账单]",
      botMsg: `太棒了！${summary}~`,
    });
    scrollToBottom();
    uni.showToast({ title: summary, icon: "success" });

    await assistantApi.recordSaved(sessionId.value, savedRecords, removedIds);
    await assistantApi.clearPending(sessionId.value);
  } catch (err) {
    uni.hideLoading();
    console.error("保存失败:", err);
    uni.showToast({ title: "保存失败", icon: "none" });
  }
};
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
  padding: 32rpx 32rpx 16rpx;
  box-sizing: border-box;
}

/* 欢迎区 */
.welcome-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48rpx 24rpx 32rpx;
}

.welcome-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #96454d;
  margin-top: 32rpx;
  margin-bottom: 16rpx;
}

.welcome-desc {
  font-size: 26rpx;
  color: #544243;
  text-align: center;
  line-height: 1.6;
  opacity: 0.85;
}

.cat-face {
  position: relative;
  width: 160rpx;
  height: 160rpx;
}

.cat-ears {
  position: absolute;
  top: -20rpx;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 80rpx;
}

.cat-ear {
  width: 40rpx;
  height: 50rpx;
  background-color: #ff9aa2;
  clip-path: polygon(50% 0%, 0% 100%, 100% 100%);
}

.cat-head {
  width: 160rpx;
  height: 160rpx;
  background-color: #ff9aa2;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(255, 154, 162, 0.3);
}

.cat-emoji {
  font-size: 80rpx;
}

/* 底部输入栏 */
.bottom-input-bar {
  flex-shrink: 0;
  background-color: #fbf9f5;
  border-top: 2rpx solid #efeeea;
  padding: 20rpx 24rpx 12rpx;
  box-shadow: 0 -4rpx 20rpx rgba(150, 69, 77, 0.06);
}

.voice-input-row,
.text-input-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
}

.mode-switch-btn {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background-color: #ffffff;
  border: 2rpx solid rgba(255, 154, 162, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.mode-switch-icon {
  font-size: 36rpx;
}

.hold-talk-btn {
  flex: 1;
  height: 88rpx;
  border-radius: 999rpx;
  background: linear-gradient(135deg, #ff9aa2 0%, #e8848d 100%);
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  box-shadow: 0 8rpx 32rpx rgba(255, 154, 162, 0.35);
  transition: all 0.2s ease;
}

.hold-talk-btn.recording {
  transform: scale(0.98);
  box-shadow: 0 4rpx 16rpx rgba(255, 154, 162, 0.55);
  animation: pulse 1.5s infinite;
}

.hold-talk-icon {
  font-size: 36rpx;
}

.hold-talk-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #ffffff;
}

.text-input-row .text-input {
  flex: 1;
  height: 80rpx;
  background-color: #ffffff;
  border-radius: 999rpx;
  padding: 0 32rpx;
  font-size: 28rpx;
  color: #1b1c1a;
  border: 2rpx solid rgba(255, 154, 162, 0.35);
}

.text-input-row .send-btn {
  background: linear-gradient(135deg, #ff9aa2 0%, #e8848d 100%);
  border-radius: 999rpx;
  padding: 20rpx 32rpx;
  flex-shrink: 0;
}

.text-input-row .send-text {
  font-size: 28rpx;
  font-weight: 700;
  color: #ffffff;
}

.bottom-hint {
  display: block;
  text-align: center;
  font-size: 22rpx;
  color: #544243;
  opacity: 0.65;
  margin-top: 12rpx;
  padding-bottom: 4rpx;
}

@keyframes pulse {
  0%,
  100% {
    transform: scale(0.98);
  }
  50% {
    transform: scale(1);
  }
}

/* Recognition Result - removed, shown in chat */

/* Stats Card */
.stats-card {
  background: linear-gradient(135deg, rgba(255, 182, 193, 0.25) 0%, rgba(255, 218, 185, 0.2) 100%);
  border-radius: 32rpx;
  padding: 32rpx 40rpx;
  margin-bottom: 32rpx;
  border: 2rpx solid rgba(255, 154, 162, 0.25);
}

.stats-header {
  margin-bottom: 24rpx;
}

.stats-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #8b4049;
}

.stats-row {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.stats-item {
  flex: 1;
  background: rgba(255, 255, 255, 0.75);
  border-radius: 20rpx;
  padding: 20rpx 12rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}

.stats-label {
  font-size: 24rpx;
  color: #544243;
}

.stats-value {
  font-size: 32rpx;
  font-weight: 800;
  color: #1b1c1a;
}

.stats-value.expense {
  color: #96454d;
}

.stats-value.income {
  color: #78555e;
}

.stats-sub {
  font-size: 24rpx;
  color: #544243;
  text-align: center;
  display: block;
}

/* 待确认账单卡片：紧凑内嵌样式，避免占满整屏 */
.ai-result-card {
  background-color: #ffffff;
  border-radius: 24rpx;
  padding: 24rpx 28rpx 28rpx;
  border: 2rpx solid rgba(255, 154, 162, 0.2);
  box-shadow: 0 8rpx 32rpx rgba(255, 154, 162, 0.1);
  margin-bottom: 24rpx;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-bottom: 16rpx;
}

.sparkle {
  font-size: 28rpx;
}

.card-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #8b4049;
}

.bill-block {
  background-color: #fdfbfa;
  border-radius: 16rpx;
  padding: 16rpx 20rpx 8rpx;
  margin-bottom: 20rpx;
  border: 2rpx solid #f5f3ef;
}

.bill-block:last-of-type {
  margin-bottom: 16rpx;
}

.bill-block-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8rpx;
  padding-bottom: 8rpx;
  border-bottom: 2rpx solid #f5f3ef;
}

.bill-index {
  font-size: 24rpx;
  font-weight: 700;
  color: #8b4049;
}

.bill-header-actions {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
}

.bill-tag {
  font-size: 22rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.bill-tag.update {
  color: #2d7a4f;
  background-color: #e8f5ee;
}

.bill-tag.delete {
  color: #c45c5c;
  background-color: #fdeeee;
}

.bill-delete {
  font-size: 22rpx;
  color: #c45c5c;
}

.bill-block .result-row:last-of-type {
  border-bottom: none;
  padding-bottom: 4rpx;
}

/* 账单明细行 */
.result-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14rpx 0;
  border-bottom: 2rpx solid #f5f3ef;
}

.result-row.clickable {
  cursor: pointer;
}

.row-label {
  font-size: 26rpx;
  color: #544243;
  font-weight: 500;
  flex-shrink: 0;
}

.row-value-wrapper {
  display: flex;
  align-items: center;
  gap: 6rpx;
  max-width: 65%;
  justify-content: flex-end;
}

.category-icon-small {
  width: 36rpx;
  height: 36rpx;
  flex-shrink: 0;
}

.currency-symbol {
  font-size: 26rpx;
  font-weight: 700;
  color: #8b4049;
}

.row-value {
  font-size: 28rpx;
  color: #1b1c1a;
  font-weight: 600;
  text-align: right;
}

.row-value.amount {
  font-size: 40rpx;
  font-weight: 800;
  font-family: "DIN Alternate", "DIN", "Helvetica Neue", "Arial", sans-serif;
  letter-spacing: 1rpx;
  color: #8b4049;
}

.arrow {
  font-size: 28rpx;
  color: #d9c1c1;
  margin-left: 4rpx;
}

/* 底部操作按钮 */
.action-buttons {
  display: flex;
  gap: 16rpx;
}

.action-btn {
  flex: 1;
  height: 72rpx;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.action-btn.secondary {
  background-color: #ffffff;
  border: 2rpx solid #ff9aa2;
}

.action-btn.secondary .btn-text {
  color: #96454d;
}

.action-btn.primary {
  background: linear-gradient(135deg, #ff9aa2 0%, #e8848d 100%);
  box-shadow: 0 4rpx 16rpx rgba(255, 154, 162, 0.25);
}

.action-btn.primary .btn-text {
  color: #ffffff;
}

.ai-result-card .btn-text {
  font-size: 26rpx;
  font-weight: 700;
}

/* Chat History */
.chat-history {
  margin-bottom: 24rpx;
}

.chat-item {
  margin-bottom: 40rpx;
}

.msg-row {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.msg-row-user {
  justify-content: flex-end;
}

.msg-row-bot {
  justify-content: flex-start;
}

.msg-avatar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
  flex-shrink: 0;
  width: 88rpx;
}

.msg-user-name {
  font-size: 20rpx;
  color: rgba(84, 66, 67, 0.65);
  max-width: 88rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}

.msg-avatar-img {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  border: 2rpx solid rgba(255, 154, 162, 0.35);
}

.msg-avatar-bot {
  width: 64rpx;
  height: 64rpx;
  background-color: #ff9aa2;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  box-shadow: 0 4rpx 12rpx rgba(255, 154, 162, 0.25);
}

.msg-time {
  font-size: 20rpx;
  color: rgba(84, 66, 67, 0.45);
  line-height: 1.2;
  min-height: 24rpx;
}

.msg-bubble {
  max-width: 480rpx;
  padding: 20rpx 32rpx;
}

.msg-text {
  font-size: 28rpx;
  line-height: 1.5;
}

.user-bubble {
  background: linear-gradient(135deg, #ff9aa2 0%, #ffd9e2 100%);
  border-radius: 32rpx 32rpx 8rpx 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(255, 154, 162, 0.2);
}

.user-bubble .msg-text {
  color: #ffffff;
}

.bot-bubble {
  background-color: #ffffff;
  border: 2rpx solid #efeeea;
  border-radius: 32rpx 32rpx 32rpx 8rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.05);
}

.bot-bubble .msg-text {
  color: #1b1c1a;
}

.typing-bubble {
  min-width: 80rpx;
  padding: 20rpx 36rpx;
}

.typing-dots {
  font-size: 40rpx;
  font-weight: 700;
  color: #96454d;
  letter-spacing: 6rpx;
  animation: typingPulse 1.2s ease-in-out infinite;
}

@keyframes typingPulse {
  0%,
  100% {
    opacity: 0.35;
  }
  50% {
    opacity: 1;
  }
}

/* 分类选择弹层 */
.category-picker-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.45);
  z-index: 10000;
  display: flex;
  align-items: flex-end;
}

.category-picker-panel {
  width: 100%;
  max-height: 70vh;
  background-color: #fbf9f5;
  border-radius: 32rpx 32rpx 0 0;
  padding: 32rpx 24rpx calc(24rpx + env(safe-area-inset-bottom));
}

.category-picker-title {
  display: block;
  text-align: center;
  font-size: 32rpx;
  font-weight: 700;
  color: #96454d;
  margin-bottom: 24rpx;
}

.category-picker-scroll {
  max-height: 56vh;
}

.category-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
}

.category-grid-item {
  width: 25%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16rpx 8rpx;
  box-sizing: border-box;
}

.category-grid-icon-wrap {
  width: 112rpx;
  height: 112rpx;
  border-radius: 50%;
  background-color: rgba(255, 154, 162, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12rpx;
}

.category-grid-icon {
  width: 72rpx;
  height: 72rpx;
}

.category-grid-label {
  font-size: 22rpx;
  color: #544243;
  text-align: center;
  line-height: 1.3;
}
</style>
