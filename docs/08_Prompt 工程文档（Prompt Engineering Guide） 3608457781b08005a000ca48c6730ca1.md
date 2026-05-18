# 08_Prompt 工程文档（Prompt Engineering Guide）

# 录音转文字与 AI 总结 Web 项目

# Prompt 工程文档（Prompt Engineering Guide）

> 面向对象：Claude CLI / 开发新手
> 
> 
> 项目阶段：MVP
> 
> 文档目标：统一 DeepSeek Prompt 设计与输出稳定性
> 

---

# 1. 文档目标

本 Prompt 文档用于：

- 提高 AI 总结质量
- 提高 JSON 输出稳定性
- 降低 Claude 生成错误
- 统一 Prompt 管理方式
- 提高中文总结体验

核心原则：

> Prompt 决定 AI 输出质量。
> 

---

# 2. 当前项目 AI 流程

当前流程：

```
录音
  ↓
Whisper small
  ↓
Transcript
  ↓
DeepSeek-v4-pro
  ↓
Summary JSON
```

---

# 3. 当前固定模型（重要）

当前项目固定：

| 模块 | 模型 |
| --- | --- |
| Whisper | small |
| Summary AI | deepseek-v4-pro |

Claude 不允许自动切换模型。

---

# 4. Prompt 工程核心原则（非常重要）

# 原则 1：简单优先

Prompt 必须：

- 简短
- 清晰
- 稳定

不要：

- 超长 Prompt
- 复杂 Agent Prompt
- 多角色 Prompt

---

# 原则 2：结构化优先

Prompt 必须明确要求：

- summary
- highlights
- todos
- nextActions

---

# 原则 3：JSON 优先

当前 MVP：

必须：

```
返回 JSON
```

---

# 原则 4：中文优先

Prompt 必须强调：

```
使用简洁中文
```

---

# 5. 当前 Prompt 目标

当前只需要解决：

```
Transcript
   ↓
稳定 Summary
```

不要提前做：

- AI Agent
- Chain
- Workflow
- 多 Prompt 系统

---

# 6. Prompt 文件结构规范

# 6.1 推荐目录结构

Claude 必须：

```
/services/prompts
  summary.prompt.ts
```

---

# 6.2 Prompt 管理原则

必须：

- 独立文件
- 可维护
- 可复用

禁止：

- Prompt 写在 route.ts
- Prompt 写在 React 组件

---

# 7. 推荐 Prompt 构建方式

# 7.1 推荐函数

Claude 必须：

```tsx
buildSummaryPrompt(transcript)
```

---

# 7.2 推荐原因

这样更容易：

- Debug
- 修改
- A/B 测试
- 升级 Prompt

---

# 8. MVP 标准 Prompt（核心）

# 8.1 推荐 Prompt

Claude 当前必须优先使用：

```
你是一个专业的中文会议记录整理助手。

请根据以下 transcript 内容：

1. 生成简洁摘要
2. 提取核心重点
3. 提取待办事项
4. 提供下一步建议

要求：

- 使用简洁中文
- 不要输出 Markdown
- 不要解释
- 必须返回 JSON
- highlights 最多 5 条
- todos 最多 5 条
- nextActions 最多 5 条

JSON 格式：

{
  "summary": "",
  "highlights": [],
  "todos": [],
  "nextActions": []
}

Transcript:
{transcript}
```

---

# 8.2 为什么这个 Prompt 最适合 MVP

因为：

- 简单
- 稳定
- JSON 成功率高
- 中文表现稳定
- Claude 易维护

---

# 9. JSON 输出稳定性（重要）

# 9.1 AI 最大问题

AI 可能返回：

- Markdown
- 多余解释
- 非 JSON
- JSON 不完整

---

# 9.2 Prompt 必须明确禁止

必须明确写：

```
不要输出 Markdown
不要解释
必须返回 JSON
```

---

# 9.3 Claude Parse 要求

Claude 必须：

- try/catch
- fallback
- validate

---

# 10. 推荐 JSON 输出结构

# 10.1 固定结构

当前固定：

```json
{
  "summary": "",
  "highlights": [],
  "todos": [],
  "nextActions": []
}
```

---

# 10.2 字段说明

| 字段 | 作用 |
| --- | --- |
| summary | 总结摘要 |
| highlights | 核心重点 |
| todos | 待办事项 |
| nextActions | 下一步建议 |

---

# 11. 长 Transcript 处理（重要）

# 11.1 当前问题

Whisper transcript 可能很长。

---

# 11.2 MVP 阶段方案

当前推荐：

```
限制 transcript 长度
```

例如：

```
15000 字以内
```

---

# 11.3 当前不要做

不要：

- RAG
- Chunking 系统
- Recursive Summary
- LangChain

---

# 12. Prompt Token 控制

# 12.1 MVP 原则

当前原则：

```
先稳定
后优化成本
```

---

# 12.2 当前不需要

当前不要：

- Prompt 压缩
- Few-shot
- 多轮 Prompt
- Memory 系统

---

# 13. Claude Prompt 输出规范

# 13.1 Claude 必须输出完整 Prompt

不要：

```
省略 Prompt
```

---

# 13.2 Prompt 必须带注释

例如：

```tsx
// 构建会议总结 Prompt
```

---

# 14. DeepSeek 请求规范

# 14.1 固定模型（重要）

必须：

```
deepseek-v4-pro
```

禁止：

- GPT
- deepseek-chat
- 自动切换模型

---

# 14.2 推荐 Temperature

推荐：

```
0.3
```

---

# 14.3 为什么使用低 Temperature

因为：

- JSON 更稳定
- 总结更稳定
- 幻觉更少

---

# 15. 推荐 API Payload

# 15.1 推荐请求结构

```json
{
  "model": "deepseek-v4-pro",
  "messages": [
    {
      "role": "user",
      "content": "Prompt 内容"
    }
  ],
  "temperature": 0.3
}
```

---

# 16. 错误处理 Prompt

# 16.1 AI 输出异常

如果 AI：

- JSON 异常
- 输出为空
- 内容错误

Claude 必须：

- fallback
- 默认值
- 输出错误日志

---

# 16.2 推荐 Fallback

推荐：

```json
{
  "summary": "AI 总结失败",
  "highlights": [],
  "todos": [],
  "nextActions": []
}
```

---

# 17. 中文总结风格规范

# 17.1 当前目标风格

当前风格：

- 简洁
- 清晰
- 商务风格
- AI 助手风格

---

# 17.2 不要的风格

不要：

- 口语化
- AI 免责声明
- 冗长废话
- “作为 AI...”

---

# 18. TODO 提取规范

# 18.1 当前 TODO 目标

AI 必须提取：

- 可执行事项
- 明确行动
- 后续任务

---

# 18.2 不要的 TODO

不要：

- 模糊建议
- 空泛描述

例如：

```
继续努力
```

这种无意义内容。

---

# 19. Summary 长度规范

# 19.1 推荐长度

summary 推荐：

```
100~300 字
```

---

# 19.2 highlights 数量

推荐：

```
最多 5 条
```

---

# 19.3 todos 数量

推荐：

```
最多 5 条
```

---

# 20. Claude Prompt Debug 方法（重要）

Prompt 效果不好时：

Claude 必须按以下顺序 Debug。

---

# Debug 1

先检查 transcript。

---

# Debug 2

检查 Prompt 是否过长。

---

# Debug 3

检查是否明确要求 JSON。

---

# Debug 4

检查 temperature。

---

# Debug 5

检查 DeepSeek 返回原始内容。

---

# 21. 当前阶段禁止事项（重要）

当前 MVP 阶段禁止：

- LangChain
- LangGraph
- MCP
- Agent Workflow
- Multi-Agent
- Few-shot 大系统
- Prompt Router
- AI Memory
- RAG

---

# 22. 当前阶段真正目标（最终版）

当前真正目标：

```
Whisper transcript
   ↓
DeepSeek-v4-pro
   ↓
稳定 JSON Summary
```

即可。

---

# 

---