# 16_DeepSeek Debug 指南（DeepSeek Debug Guide）

# 录音转文字与 AI 总结 Web 项目

# DeepSeek Debug 指南（DeepSeek Debug Guide）

> 面向对象：开发新手 / Claude CLI / Cursor AI
> 
> 
> 项目阶段：MVP
> 
> 文档目标：规范 DeepSeek API 排错流程，提高 Summary 稳定性
> 

---

# 1. 文档目标

本 Debug 指南用于：

- 提高 DeepSeek 稳定性
- 降低 JSON 输出异常
- 提高 Claude Debug 成功率
- 规范 Prompt 排错流程
- 降低 AI 输出不稳定问题

核心原则：

```
先保证 JSON 稳定
```

再：

```
优化 Prompt
```

---

# 2. 当前固定 DeepSeek 方案（重要）

当前固定：

| 模块 | 固定方案 |
| --- | --- |
| API Provider | DeepSeek |
| Model | deepseek-v4-pro |
| HTTP | fetch |
| Response | JSON |
| Prompt | 中文 |
| Temperature | 0.3 |

---

# 3. 当前 MVP 核心链路（重要）

当前真正链路：

```
transcript
  ↓
Prompt
  ↓
DeepSeek-v4-pro
  ↓
JSON summary
```

Debug 必须逐层检查。

---

# 4. 当前固定输出结构（重要）

固定：

```json
{
  "summary": "",
  "highlights": [],
  "todos": [],
  "nextActions": []
}
```

---

# 5. 当前固定请求结构（重要）

固定：

```json
{
  "model": "deepseek-v4-pro",
  "temperature": 0.3
}
```

---

# 6. DeepSeek Debug 核心原则（非常重要）

# 原则 1：先打印原始 AI 返回

必须：

```
先看 raw response
```

不要直接：

```
JSON.parse
```

---

# 原则 2：不要先改 Prompt

很多问题：

```
不是 Prompt 问题
```

而是：

- API Key
- JSON
- transcript
- 网络

---

# 原则 3：必须固定输出格式

必须明确要求：

```
只返回 JSON
```

---

# 原则 4：不要做复杂 Prompt

当前 MVP：

```
简单 Prompt 最稳定
```

---

# 7. DeepSeek Debug 标准顺序（重要）

必须按以下顺序。

---

# Step 1：检查 API Key（最重要）

检查：

```
DEEPSEEK_API_KEY
```

---

# 常见问题

| 错误 | 原因 |
| --- | --- |
| 401 | API Key 错误 |
| Unauthorized | Key 无效 |
| Forbidden | 权限问题 |

---

# 推荐 Debug

打印：

```tsx
console.log(process.env.DEEPSEEK_API_KEY)
```

仅本地 Debug 使用。

---

# Step 2：检查网络请求

检查：

```
fetch 是否成功
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| timeout | 网络问题 |
| fetch failed | API 地址错误 |
| ECONNRESET | 网络波动 |

---

# Step 3：检查 model（重要）

当前固定：

```
deepseek-v4-pro
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| model not found | model 写错 |
| invalid request | body 错误 |

---

# Step 4：检查 transcript（关键）

必须检查：

- transcript 是否为空
- transcript 是否过长
- transcript 是否乱码

---

# 推荐 Debug

打印：

```tsx
console.log(transcript)
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| summary 空 | transcript 空 |
| AI 胡乱输出 | transcript 无意义 |
| AI 英文输出 | transcript 异常 |

---

# Step 5：检查 Prompt（重要）

当前推荐：

```
简单 Prompt
```

---

# 推荐 Prompt

推荐：

```
请根据以下 transcript 生成总结。

要求：

- 返回 JSON
- 不要 Markdown
- 不要解释
- 必须符合以下结构：

{
  "summary": "",
  "highlights": [],
  "todos": [],
  "nextActions": []
}
```

---

# 当前不要做

不要：

- Few-shot
- Prompt Router
- Agent
- Workflow
- 长 Prompt

---

# Step 6：检查原始 AI 返回（关键）

必须打印：

```tsx
console.log(rawResponse)
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| Markdown | Prompt 不明确 |
| 非 JSON | AI 自由发挥 |
| 解释文字 | Prompt 不够严格 |

---

# Step 7：检查 JSON.parse（高频问题）

必须：

```tsx
try {
  JSON.parse(...)
} catch (error) {

}
```

---

# 常见问题

| 错误 | 原因 |
| --- | --- |
| Unexpected token | 非 JSON |
| undefined | AI 返回空 |
| invalid JSON | JSON 格式错误 |

---

# Step 8：检查 fallback（重要）

当前必须：

```
有 fallback
```

---

# 推荐 fallback

例如：

```json
{
  "summary": "总结生成失败",
  "highlights": [],
  "todos": [],
  "nextActions": []
}
```

---

# 8. 当前推荐 Prompt 工程（重要）

# 8.1 当前真正目标

目标：

```
稳定 JSON
```

不是：

```
复杂 AI 系统
```

---

# 8.2 当前固定 Temperature

固定：

```
0.3
```

---

# 为什么

更稳定。

---

# 8.3 当前固定 Prompt 风格

推荐：

- 中文
- 简短
- 明确
- JSON 优先

---

# 9. 推荐日志规范

# 9.1 推荐日志标签

推荐：

```
[DEEPSEEK]
[PROMPT]
[RAW_RESPONSE]
[JSON]
[ERROR]
```

---

# 9.2 当前原则

日志：

```
少而关键
```

---

# 10. JSON Debug 专项（高频问题）

# 10.1 当前最高频错误

错误：

```
Unexpected token
```

通常原因：

```
AI 返回了非 JSON
```

---

# 10.2 推荐解决方案

必须：

```
打印原始 response
```

---

# 10.3 推荐 Prompt

必须写：

```
不要 Markdown
不要解释
只返回 JSON
```

---

# 11. 当前阶段禁止事项（重要）

当前 MVP 禁止：

- LangChain
- LangGraph
- RAG
- Multi-Agent
- Prompt Router
- Workflow Engine
- 向量数据库

---

# 12. 推荐 Debug 流程（最终版）

推荐：

```
检查 API Key
  ↓
检查 fetch
  ↓
检查 model
  ↓
检查 transcript
  ↓
检查 Prompt
  ↓
打印 raw response
  ↓
检查 JSON.parse
  ↓
检查 fallback
```

---

```
请根据《DeepSeek Debug 指南》
Debug 当前 summarize API。

当前现象：

- API 请求成功
- AI 有返回
- JSON.parse 失败

要求：

- 不要重构架构
- 先打印 raw response
- 分析 Prompt
- 输出 Debug 步骤
- 输出修改后的完整代码
```

---

# 

---