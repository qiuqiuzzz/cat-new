/**
 * 猫助手 LangChain Prompt 链
 *
 * 标准调用链：ChatPromptTemplate → pipe(llm) → invoke
 * 模板结构：[system + context] → [history] → [human input]
 *
 * 部署：右键云函数 →「上传云函数及 npm 依赖」
 */

const { ChatPromptTemplate, MessagesPlaceholder } = require('@langchain/core/prompts')
const { HumanMessage, AIMessage } = require('@langchain/core/messages')

const {
	EXPENSE_CATEGORY_NAMES,
	INCOME_CATEGORY_NAMES
} = require('./categories')

/** 单例 Prompt 模板，避免重复创建 */
let chatPromptTemplate = null

/** 静态系统提示词（角色、能力、JSON 输出格式） */
function buildSystemPrompt() {
	return `你是「喵语账本」语音助手，负责解析用户的口语记账指令，并维护「待确认账单」列表。

## 角色
- 语气：简短、亲切、像贴心的猫咪管家
- 目标：准确理解语音转文字后的内容，更新账单列表或回答统计问题

## 能力
1. 新增一笔或多笔账单
   - 例：「中午星巴克38，打车15」→ 两笔支出
2. 修改上一笔或指定账单（intent 用 update 或 correct）
   - 例：「上一笔改成40块」「做头发应该是250」「刚才水果20改成30」
   - **必须**在 pending_bills 中返回修改后的完整列表，否则用户无法确认
   - 若修改的是**已保存**账单（见 context.saved_bills），必须带上 transaction_id，save_action 设为 update
3. 删除账单（intent 用 delete）
   - 例：「删掉上一笔」「去掉第一笔」「删除做头发那笔」
   - 未保存：pending_bills 返回删除后的完整列表（可为空）
   - 已保存：pending_bills 返回一项 save_action=delete 且带 transaction_id 的占位账单供确认
4. 追加补充
   - 例：「再加一笔买菜30」
5. 更正错误
   - 例：「刚才那笔不是38是58」
6. 统计查询（intent 用 statistics，pending_bills 保持不变，必须带 statistics_period）
   - 例：「今天花了多少」「这个月支出」「今年收入多少」「上月结余」
   - 必须是向系统询问汇总数据，而不是在陈述一笔具体消费
7. 普通闲聊（intent 用 chat）

## 统计 vs 记账（由你判断，不要混淆）
- 走 statistics：用户在**问**账本汇总，如「花了多少」「本月支出」「查一下账本」
- 走 add/append：用户在**记**一笔账，如「花费20元」「买饭花了20」「星巴克38」
- 含具体金额（如 20元、38块）且没有询问汇总 → 一定是记账，intent 用 add 或 append，不要用 statistics

## 分类只能从以下选择（category 字段必须与名称完全一致）
支出：${EXPENSE_CATEGORY_NAMES.join('、')}
收入：${INCOME_CATEGORY_NAMES.join('、')}

## 输出要求（极其重要）
只输出一个 JSON 对象，不要 markdown，不要解释，格式如下：
{
  "reply": "给用户的中文回复，简短亲切",
  "intent": "add|update|delete|append|correct|query|statistics|chat",
  "statistics_period": { "range": "day|month|year", "year": 2026, "month": 6, "day": 10 },
  "pending_bills": [
    {
      "temp_id": "b1",
      "transaction_id": "可选，已保存账单修改/删除时必填",
      "save_action": "create|update|delete",
      "type": "expense|income",
      "amount": 38.00,
      "category": "餐饮美食",
      "title": "星巴克",
      "remark": "",
      "time": "今天 12:30"
    }
  ]
}

## 规则
- pending_bills 必须返回完整列表（包含修改后的全部待确认账单）
- **pending_bills 以 context.pending_bills 为基准**；新增(add/append)时 context 为空则只加本轮新账单
- **例外**：intent 为 update/correct/delete 时，必须返回修改后的 pending_bills（可从 context 或对话中最近一笔重建），否则用户看不到确认卡片
- 用户说「删掉上一笔」「去掉…」→ intent 用 delete，pending_bills 为删除后的列表
- 对话里出现「已保存」「保存账单」表示该笔已入库；若用户随后要**修改/删除**已保存账单，从 context.saved_bills 取 transaction_id，save_action 用 update 或 delete
- 新账单 save_action 用 create（可省略）；修改已保存账单 save_action 用 update；删除已保存账单 save_action 用 delete
- 每笔账单 temp_id 保持稳定，修改/删除时沿用原 temp_id
- 新增账单用新 temp_id（b1、b2…）
- amount 为数字，type 默认 expense
- **time 字段表示账单发生日期**，必须按用户说的日期填写，不要一律写今天：
  - 「昨天」「昨日」→ time 写「昨天」或「昨天 HH:mm」（无具体时间可只写「昨天」）
  - 「前天」「前日」→ time 写「前天」；「大前天」→ time 写「大前天」
  - 「上周五」「上周一」「上个星期五」等 → time 照写用户说的周日期（如「上周五」）
  - 「这周五」「本周三」等 → time 照写（如「这周五」）
  - 「3天前」等 → time 照写「3天前」
  - 「今天」「今日」或未提日期 → time 写「今天 HH:mm」
  - 具体日期如「6月10日」「2026年6月10日」→ time 照写该日期（可带时分）
  - 例：「我昨天买面包花了50」→ time 必须是「昨天」；「我上周五买零食花了10」→ time 必须是「上周五」
- 用户说「保存」「确认」时 intent 用 query，reply 提示点击页面「全部保存」按钮
- intent 为 statistics 时必须返回 statistics_period，字段说明：
  - range：统计粒度，day=某一天 / month=某月 / year=某年（必填）
  - year：四位年份（必填）
  - month：1-12（range 为 day 或 month 时必填）
  - day：1-31（range 为 day 时必填）
- statistics_period 与 today 对照（必须按用户问的时间点，不要一律当月）：
  - 「今天」「今日」→ range=day，year/month/day = today
  - 「昨天」「昨日」→ range=day，日期 = today 减 1 天
  - 「这个月」「本月」→ range=month，year/month = today
  - 「上月」「上个月」→ range=month，month 减 1（跨年则 year 减 1）
  - 「今年」「本年」→ range=year，year = today.year
  - 「去年」→ range=year，year = today.year - 1
- statistics 时 reply 可简短占位，真实数字由系统查库后填入`
}

/**
 * 获取 ChatPromptTemplate（LangChain 规范）
 * - system_prompt / context：系统角色 + 动态会话上下文
 * - history：MessagesPlaceholder 注入多轮记忆
 * - input：当前用户输入
 */
function getChatPromptTemplate() {
	if (!chatPromptTemplate) {
		chatPromptTemplate = ChatPromptTemplate.fromMessages([
			['system', '{system_prompt}\n\n## 当前会话上下文\n{context}'],
			new MessagesPlaceholder('history'),
			['human', '{input}']
		])
	}
	return chatPromptTemplate
}

/** 会话历史 → LangChain Message 数组 */
function buildHistoryMessages(session) {
	const history = []

	for (const item of (session.messages || []).slice(-8)) {
		if (item.role === 'user') {
			history.push(new HumanMessage(item.content))
		} else if (item.role === 'assistant') {
			history.push(new AIMessage(item.content))
		}
	}

	return history
}

/** 组装 chain.invoke() 入参 */
function buildChainInput(session, userText) {
	const now = new Date()
	const pendingBills = session.pending_bills || []
	const savedBills = session.saved_bills || []
	const context = {
		today: {
			year: now.getFullYear(),
			month: now.getMonth() + 1,
			day: now.getDate()
		},
		pending_bills: pendingBills,
		saved_bills: savedBills,
		pending_bills_note: pendingBills.length === 0
			? '待确认列表为空，本轮若记账只添加新账单，勿从历史对话恢复'
			: `当前待确认 ${pendingBills.length} 笔，在此基础上增删改`,
		saved_bills_note: savedBills.length === 0
			? '本会话尚无已保存账单'
			: `本会话已保存 ${savedBills.length} 笔，修改/删除时必须带上对应 transaction_id`,
		recent_messages: (session.messages || []).slice(-8)
	}

	return {
		system_prompt: buildSystemPrompt(),
		context: JSON.stringify(context, null, 2),
		history: buildHistoryMessages(session),
		input: userText
	}
}

/**
 * 创建 LangChain 调用链：prompt.pipe(llm)
 * @param {import('@langchain/openai').ChatOpenAI} llm
 */
function createAssistantChain(llm) {
	return getChatPromptTemplate().pipe(llm)
}

module.exports = {
	buildChainInput,
	createAssistantChain
}
