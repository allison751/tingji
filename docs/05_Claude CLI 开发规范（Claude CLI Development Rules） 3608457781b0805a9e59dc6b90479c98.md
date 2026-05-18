# 05_Claude CLI 开发规范（Claude CLI Development Rules）

# 录音转文字与 AI 总结 Web 项目

# Claude CLI 开发规范（Claude CLI Development Rules）

> 面向对象：Claude CLI / 开发新手
> 
> 
> 文档目标：统一 Claude 的代码生成方式
> 
> 项目阶段：MVP
> 

---

# 1. 文档目标

本规范用于：

- 约束 Claude 输出代码风格
- 降低 AI 生成错误
- 提高项目可维护性
- 避免过度架构
- 统一项目结构

核心原则：

> Claude 生成的代码必须：
> 
- 小白可维护
- 结构清晰
- 可快速 Debug
- 避免复杂设计

---

# 2. 当前项目技术栈（固定）

Claude 开发时必须使用以下技术栈。

---

## 前端

| 技术 | 固定方案 |
| --- | --- |
| Framework | Next.js App Router |
| UI | React |
| Language | TypeScript |
| Style | Tailwind CSS |
| UI Components | shadcn/ui |
| State | Zustand |

---

## AI

| 模块 | 固定方案 |
| --- | --- |
| Whisper | openai-whisper local |
| Whisper Model | small |
| Summary AI | deepseek-v4-pro |

---

## 后端

| 技术 | 用途 |
| --- | --- |
| Next.js API Routes | API |
| Python | Whisper 转写 |
| child_process.spawn | Node 调 Python |

---

# 3. Claude 开发核心原则（重要）

Claude 生成代码时必须遵守：

---

## 原则 1：优先简单

优先：

- 简单方案
- MVP 可运行
- 易 Debug

禁止：

- 过度架构
- 微服务
- 复杂设计模式

---

## 原则 2：功能优先

当前阶段重点：

```
录音 → Whisper → DeepSeek → Summary
```

不是：

- SaaS
- Docker 集群
- 企业架构
- 分布式系统

---

## 原则 3：代码必须可读

代码必须：

- 清晰
- 文件小
- 注释明确
- 易修改

---

# 4. Claude 输出代码规则

# 4.1 TypeScript 强制要求

Claude 必须：

- 使用 TypeScript
- 避免 any
- 明确 interface
- 明确返回类型

---

# 4.2 React 强制要求

必须：

- 使用函数组件
- 使用 hooks
- 使用 App Router

禁止：

- class component
- pages router

---

# 4.3 Async 规范

必须：

```tsx
async / await
```

禁止：

```tsx
.then().catch()
```

链式写法。

---

# 5. 文件结构规范

# 5.1 推荐目录结构

Claude 必须遵守：

```
/app
  /api
  /record
  /summary
  /settings

/components
  /recording
  /summary
  /layout
  /ui

/services
  deepseek.service.ts
  whisper.service.ts

/hooks
  useRecorder.ts
  useSummary.ts

/lib
  utils.ts
  constants.ts

/types
  recording.ts
  summary.ts

/python
  whisper_transcribe.py

/uploads
```

---

# 5.2 禁止行为

禁止：

- 所有逻辑写一个文件
- 巨型组件
- route.ts 超长
- Prompt 写在 UI 组件里

---

# 6. 组件开发规范

# 6.1 单组件职责原则

一个组件只负责：

- 一个 UI 功能
- 一个交互职责

---

# 6.2 推荐组件拆分

推荐：

```
RecordingButton
RecordingTimer
TranscriptView
SummaryCard
TodoList
ExportButton
```

---

# 6.3 组件大小限制

建议：

```
单文件 ≤ 300 行
```

超过必须拆分。

---

# 7. 状态管理规范

# 7.1 固定使用 Zustand

Claude 必须：

```
使用 Zustand
```

禁止：

- Redux
- MobX
- Context 大量嵌套

---

# 7.2 Store 原则

Store 只保存：

- 全局状态
- 用户设置
- 当前 transcript
- 当前 summary

不要保存：

- 临时 UI 状态

---

# 8. API 开发规范

# 8.1 API Route 原则

每个 API Route：

- 只做一件事
- 不写复杂业务
- 调用 service

---

# 8.2 Route.ts 职责

route.ts 只负责：

- 接收 request
- 参数校验
- 调用 service
- 返回 response

---

# 8.3 Business Logic 位置

业务逻辑必须：

```
/services
```

---

# 9. Whisper 开发规范（重要）

# 9.1 当前 Whisper 环境（固定）

当前环境已安装完成：

```
E:\whisper
```

Claude 必须：

```python
import whisper
```

---

# 9.2 固定 Whisper Model

必须：

```python
whisper.load_model("small")
```

禁止：

- 使用 base
- 使用 medium
- 自动切换模型

---

# 9.3 Whisper 调用方式

固定：

```
Next.js
   ↓
spawn Python
   ↓
Whisper
```

---

# 9.4 禁止行为

禁止：

- Docker
- FastAPI（当前阶段）
- Linux-only 指令
- 重新安装 whisper
- pip install
- 重新创建 venv

---

# 10. DeepSeek 开发规范

# 10.1 固定模型

必须：

```
deepseek-v4-pro
```

---

# 10.2 API Key 管理

必须：

```
.env.local
```

---

# 10.3 Prompt 管理

Prompt 必须放在：

```
/services
```

禁止：

- Prompt 写在组件
- Prompt 写在 JSX

---

# 10.4 返回格式

必须：

```json
{
  "summary": "",
  "highlights": [],
  "todos": [],
  "nextActions": []
}
```

---

# 11. Windows 开发规范（非常重要）

当前系统：

```
Windows
```

Claude 必须兼容 Windows。

---

# 11.1 路径处理

必须：

```tsx
path.join()
```

禁止：

```tsx
E:\\test\\abc
```

硬编码。

---

# 11.2 中文编码

必须：

```tsx
stdout.setEncoding('utf-8')
```

Python：

```python
ensure_ascii=False
```

---

# 12. 错误处理规范

# 12.1 所有 async 必须 try/catch

必须：

```tsx
try {

} catch (error) {

}
```

---

# 12.2 用户错误提示

错误信息必须：

- 用户可理解
- 不暴露堆栈
- 不暴露 API Key

---

# 12.3 推荐错误结构

```json
{
  "success": false,
  "error": "转写失败"
}
```

---

# 13. 日志规范

# 13.1 开发阶段必须打印日志

推荐：

```
[UPLOAD]
[WHISPER]
[DEEPSEEK]
[API]
[ERROR]
```

---

# 13.2 为什么日志重要

Claude Debug 非常依赖日志。

---

# 14. JSON 规范

# 14.1 AI 输出必须 JSON

Claude 必须：

- parse JSON
- fallback
- validate

---

# 14.2 JSON Parse 必须 try/catch

原因：

AI 可能返回异常格式。

---

# 15. UI 开发规范

# 15.1 UI 风格

当前 UI 风格：

- 极简
- AI 工具感
- 类 Notion
- 类 Linear

---

# 15.2 Tailwind 原则

必须：

- 清晰 className
- 避免超长 Tailwind
- 抽离重复 UI

---

# 15.3 shadcn/ui 原则

优先使用：

- Button
- Card
- Dialog
- Input
- Tabs

---

# 16. Prompt 工程规范

# 16.1 Prompt 原则

Prompt 必须：

- 简短
- 清晰
- 结构化
- 中文友好

---

# 16.2 Prompt 必须模板化

推荐：

```tsx
buildSummaryPrompt(transcript)
```

---

# 17. Claude 输出代码格式规范

# 17.1 输出完整文件路径

Claude 必须：

```
/app/api/transcribe/route.ts
```

明确路径。

---

# 17.2 输出完整代码

不要：

```
省略部分代码
```

---

# 17.3 必须带注释

关键逻辑必须注释。

---

# 18. 禁止过度优化（重要）

当前阶段禁止：

- 微服务
- CQRS
- Event Bus
- DDD
- Docker 集群
- Redis
- Kafka
- Kubernetes
- LangChain
- LangGraph
- MCP
- RAG

---

# 19. 当前 MVP 真正目标（非常重要）

当前真正目标：

```
录音
  ↓
Whisper small
  ↓
Transcript
  ↓
DeepSeek-v4-pro
  ↓
Summary
```

稳定运行。

---

# 20. Claude 开发顺序（固定）

Claude 必须按以下顺序开发：

---

## Step 1

录音 UI。

---

## Step 2

上传音频。

---

## Step 3

Whisper 转写。

---

## Step 4

DeepSeek 总结。

---

## Step 5

结果展示。

---

## Step 6

历史记录。

---

## Step 7

导出功能。

---

# 21. Claude Debug 原则

出现错误时：

Claude 必须：

- 优先检查日志
- 优先检查路径
- 优先检查 JSON
- 优先检查 Windows 编码

不要直接重构架构。

---

# 22. 当前阶段最重要原则（最终版）

当前阶段：

不要追求：

- 企业级架构
- AI Agent 系统
- 多模型路由
- Workflow 编排

当前只需要：

```
稳定完成 MVP 闭环
```

即可。

---

#