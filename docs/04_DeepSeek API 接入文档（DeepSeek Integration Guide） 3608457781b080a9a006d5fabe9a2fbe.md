# 04_DeepSeek API 接入文档（DeepSeek Integration Guide）

# 录音转文字与 AI 总结 Web 项目

# DeepSeek API 接入文档（DeepSeek Integration Guide）

> 面向对象：Claude CLI / 开发新手
> 
> 
> 文档目标：实现 transcript → AI 总结
> 
> 当前阶段：MVP
> 

---

# 1. 模块目标

DeepSeek 模块负责：

```
Transcript 文本
    ↓
DeepSeek API
    ↓
结构化 AI 总结
```

核心目标：

- 稳定总结
- 中文语义理解
- 输出结构化内容
- 易于 Claude 开发
- 易于后续扩展

---

# 2. 当前架构位置

# 2.1 系统数据流

```
录音
   ↓
Whisper 转写
   ↓
Transcript
   ↓
DeepSeek Summary
   ↓
结构化结果
   ↓
前端展示
```

---

# 2.2 DeepSeek 在系统中的职责

DeepSeek 负责：

- 内容摘要
- 核心重点提取
- TODO 提取
- 行动建议
- 长文本理解

DeepSeek 不负责：

- 语音识别
- 音频处理
- 文件管理

---

# 3. 推荐模型

# 3.1 MVP 推荐

推荐：

```
deepseek-v4-pro
```

---

# 3.1.1 当前项目固定模型（重要）

当前项目已经确定：

| 模块 | 固定方案 |
| --- | --- |
| Whisper Model | small |
| DeepSeek Model | deepseek-v4-pro |

Claude CLI 开发时必须默认使用以上模型。

禁止：

- 自动切换模型
- 修改默认模型
- 使用 GPT 替代 DeepSeek
- 使用 Whisper base 模型

---

# 3.2 后续升级

未来可升级：

```
deepseek-reasoner
```

用于：

- 深度会议分析
- 商业分析
- 决策建议
- AI Agent

---

# 3.3 为什么 MVP 推荐 deepseek-chat

原因：

- 成本低
- 响应快
- 中文能力强
- 足够完成总结任务

---

# 4. API 调用架构

# 4.1 推荐调用方式

推荐：

```
Frontend
   ↓
Next.js API Route
   ↓
DeepSeek API
```

---

# 4.2 为什么不前端直连

原因：

前端直连会暴露：

- API Key
- 请求逻辑

存在安全问题。

---

# 5. 环境变量设计

# 5.1 推荐配置

在：

```
.env.local
```

中配置：

```
DEEPSEEK_API_KEY=your_api_key
```

---

# 5.2 Claude 开发要求

Claude 生成代码时：

## 必须：

使用：

```tsx
process.env.DEEPSEEK_API_KEY
```

---

## 禁止：

- API Key 写死
- 上传 GitHub
- 输出到日志

---

# 6. API 模块设计

# 6.1 推荐目录结构

```
/services
  deepseek.service.ts

/app/api/summarize
  route.ts
```

---

# 6.2 模块职责

## route.ts

负责：

- 接收 transcript
- 调用 DeepSeek Service
- 返回 JSON

---

## deepseek.service.ts

负责：

- 封装 API 请求
- Prompt 管理
- 错误处理
- 数据格式化

---

# 7. API 路径设计

# 7.1 推荐 API

```
POST /api/summarize
```

---

# 7.2 Request Body

推荐：

```json
{
  "transcript": "会议内容..."
}
```

---

# 7.3 Response Body

推荐：

```json
{
  "success": true,
  "data": {
    "summary": "",
    "highlights": [],
    "todos": [],
    "nextActions": []
  }
}
```

---

# 8. Prompt 工程设计（非常重要）

# 8.1 为什么 Prompt 很重要

总结质量：

```
80% 取决于 Prompt
```

---

# 8.2 MVP Prompt 原则

必须：

- 简单
- 稳定
- 结构化
- 中文友好

---

# 8.3 推荐 Prompt 结构

推荐：

```
你是一个会议记录整理助手。

请根据以下 transcript 生成：

1. 内容摘要
2. 核心重点
3. 待办事项
4. 下一步建议

请使用简洁中文。

返回 JSON 格式。

Transcript:
{transcript}
```

---

# 8.4 为什么要求 JSON

原因：

Claude 更容易：

- parse
- 渲染 UI
- 错误处理

---

# 9. 推荐输出结构

# 9.1 标准结构

推荐：

```json
{
  "summary": "",
  "highlights": [
    ""
  ],
  "todos": [
    ""
  ],
  "nextActions": [
    ""
  ]
}
```

---

# 9.2 字段说明

| 字段 | 说明 |
| --- | --- |
| summary | 内容摘要 |
| highlights | 核心重点 |
| todos | 待办事项 |
| nextActions | 行动建议 |

---

# 10. TypeScript 类型设计

# 10.1 推荐接口

```tsx
interface SummaryResult {
  summary: string
  highlights: string[]
  todos: string[]
  nextActions: string[]
}
```

---

# 11. 长文本处理设计（重要）

# 11.1 Whisper Transcript 问题

长录音会导致：

```
Transcript 非常长
```

---

# 11.2 MVP 阶段策略

推荐：

```
限制 transcript 长度
```

例如：

```
最多 15000 字
```

---

# 11.3 后续升级方案

未来可增加：

- 分段总结
- Recursive Summary
- Map Reduce Summary
- RAG

---

# 12. 错误处理设计

# 12.1 必须处理错误

| 错误 | 说明 |
| --- | --- |
| API Key 无效 | 鉴权失败 |
| 请求超时 | 网络问题 |
| Token 超限 | transcript 太长 |
| JSON 格式错误 | AI 输出异常 |
| Rate Limit | 请求过多 |

---

# 12.2 推荐错误返回

```json
{
  "success": false,
  "error": "DeepSeek 总结失败"
}
```

---

# 12.3 用户错误提示原则

必须：

- 用户可理解
- 不暴露技术细节
- 提示下一步操作

---

# 13. JSON 解析设计（重要）

# 13.1 AI 最大问题

AI 可能返回：

- 非 JSON
- JSON 不完整
- Markdown 包裹
- 多余解释

---

# 13.2 Claude 开发要求

必须：

- try/catch parse
- 做 fallback
- 做默认值

---

# 13.3 推荐容错

推荐：

```
JSON parse 失败
   ↓
fallback 为纯文本 summary
```

---

# 14. 推荐 Service 架构

# 14.1 Service 职责

DeepSeek Service 负责：

- API 请求
- Prompt 管理
- 数据清洗
- JSON parse
- fallback

---

# 15. 推荐调用流程

---

```
route.ts
   ↓
DeepSeek Service
   ↓
buildPrompt()
   ↓
fetch API
   ↓
parse result
   ↓
return JSON
```

---

# 16. HTTP 请求设计

# 16.1 推荐方式

使用：

```tsx
fetch
```

即可。

MVP 不需要复杂 SDK。

---

# 16.2 为什么不建议复杂 SDK

原因：

- 增加依赖
- Claude 容易生成错误
- Debug 更困难

---

# 17. Loading 状态设计

# 17.1 总结过程

可能需要：

```
5~20 秒
```

---

# 17.2 前端必须显示

必须显示：

- Loading
- “AI 正在总结...”
- 禁止重复提交

---

# 18. Retry 设计

# 18.1 网络问题

必须允许：

```
重新生成总结
```

---

# 18.2 推荐方式

保留 transcript。

重新调用 summarize API。

---

# 19. Token 成本控制

# 19.1 MVP 阶段原则

原则：

```
先稳定
后优化成本
```

---

# 19.2 当前不需要

当前不需要：

- Prompt 压缩
- Token 优化
- Cache

---

# 20. Claude CLI 开发要求（重点）

Claude 生成 DeepSeek 模块时：

---

## 必须：

- TypeScript
- async/await
- fetch
- JSON parse
- try/catch
- env 管理

---

## 禁止：

- API Key 写死
- Prompt 写在 UI
- 前端直接请求 DeepSeek
- 复杂 Agent Framework
- LangChain（MVP 阶段）

---

# 21. 推荐开发顺序

# Step 1

先固定 transcript。

例如：

```
今天我们讨论了新产品发布计划...
```

---

# Step 2

测试 DeepSeek API。

目标：

```
返回 summary
```

---

# Step 3

实现 JSON parse。

---

# Step 4

接入真实 transcript。

---

# Step 5

前端渲染。

---

# 22. MVP 阶段核心目标（重要）

当前真正重要的是：

```
Transcript
   ↓
稳定生成 AI Summary
```

而不是：

- 多 Agent
- AI Workflow
- LangGraph
- 向量数据库
- MCP

---

# 

---