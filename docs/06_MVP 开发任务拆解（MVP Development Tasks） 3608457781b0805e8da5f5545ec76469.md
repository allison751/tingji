# 06_MVP 开发任务拆解（MVP Development Tasks）

# 录音转文字与 AI 总结 Web 项目

# MVP 开发任务拆解（MVP Development Tasks）

> 面向对象：Claude CLI / 开发新手
> 
> 
> 项目阶段：MVP
> 
> 文档目标：将项目拆分为 Claude 可逐步执行的开发任务
> 

---

# 1. 文档目标

本任务拆解用于：

- 指导 Claude 分阶段开发
- 降低一次性生成大项目失败率
- 方便测试与 Debug
- 让开发新手可跟进项目进度

核心原则：

> 一次只完成一个小目标。
> 

不要一次生成整个项目。

---

# 2. 当前 MVP 核心目标（重要）

当前 MVP 真正目标：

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

稳定跑通。

---

# 3. 当前固定技术栈

| 模块 | 固定方案 |
| --- | --- |
| Frontend | Next.js App Router |
| UI | React + Tailwind |
| Language | TypeScript |
| Whisper | openai-whisper local |
| Whisper Model | small |
| AI Summary | deepseek-v4-pro |
| Python 调用 | spawn |
| 状态管理 | Zustand |

---

# 4. Claude 开发原则（必须遵守）

Claude 开发时：

## 必须：

- 小步开发
- 每步可测试
- 每步可运行
- 每步可 Debug

---

## 禁止：

- 一次生成全项目
- 超长文件
- 复杂架构
- 提前优化

---

# 5. 开发阶段总览

| 阶段 | 模块 | 优先级 |
| --- | --- | --- |
| Phase 1 | 初始化 Next.js | P0 |
| Phase 2 | UI 基础结构 | P0 |
| Phase 3 | 浏览器录音 | P0 |
| Phase 4 | 文件上传 | P0 |
| Phase 5 | Whisper 转写 | P0 |
| Phase 6 | DeepSeek 总结 | P0 |
| Phase 7 | Summary 页面 | P0 |
| Phase 8 | 历史记录 | P1 |
| Phase 9 | 导出功能 | P1 |
| Phase 10 | UI 优化 | P1 |

---

# 6. Phase 1：初始化 Next.js 项目

# 目标

创建基础项目。

---

# Claude 任务

Claude 需要：

- 创建 Next.js App Router
- 配置 Tailwind
- 配置 TypeScript
- 安装 shadcn/ui
- 配置基础目录

---

# 验收标准

满足：

```
npm run dev
```

可正常运行。

---

# 当前阶段不要做

不要：

- Whisper
- DeepSeek
- 数据库

---

# 7. Phase 2：UI 基础结构

# 目标

完成基础页面结构。

---

# Claude 任务

创建：

```
首页
录音页
Summary 页
Settings 页
```

---

# 页面要求

必须：

- 极简 UI
- 响应式
- 深浅色兼容（可后续）

---

# 验收标准

页面可正常切换。

---

# 当前阶段不要做

不要：

- API
- Whisper
- DeepSeek

---

# 8. Phase 3：浏览器录音

# 目标

实现浏览器录音。

---

# Claude 任务

实现：

- 开始录音
- 停止录音
- 暂停录音
- 录音计时
- 音频 Blob

---

# 技术要求

必须使用：

```
MediaRecorder API
```

---

# 验收标准

能够：

- 成功录音
- 播放录音
- 获取 webm Blob

---

# 当前阶段不要做

不要：

- 上传
- Whisper

---

# 9. Phase 4：文件上传

# 目标

将音频上传到服务器。

---

# Claude 任务

实现：

```
POST /api/transcribe
```

上传：

```
webm 文件
```

---

# 技术要求

必须：

- FormData
- uploads 临时目录
- path.join
- Windows 兼容

---

# 验收标准

满足：

```
uploads/
出现音频文件
```

---

# 当前阶段不要做

不要：

- Whisper 转写

---

# 10. Phase 5：Whisper 转写（核心阶段）

# 目标

完成：

```
audio → transcript
```

---

# Claude 任务

Claude 必须生成：

```
/python/whisper_transcribe.py
```

以及：

```
/app/api/transcribe/route.ts
```

---

# 固定要求（重要）

必须：

```python
import whisper
```

使用：

```python
whisper.load_model("small")
```

---

# 当前环境（固定）

已存在：

```
E:\whisper
```

禁止：

- pip install
- 重建 venv
- Docker

---

# Node 调用方式

固定：

```
spawn Python
```

---

# 验收标准

满足：

```
上传音频
   ↓
返回 transcript
```

---

# 当前阶段不要做

不要：

- DeepSeek
- Summary UI

---

# 11. Phase 6：DeepSeek 总结（核心阶段）

# 目标

完成：

```
transcript → summary
```

---

# Claude 任务

实现：

```
/services/deepseek.service.ts
```

以及：

```
/api/summarize
```

---

# 固定模型（重要）

必须：

```
deepseek-v4-pro
```

---

# 输出要求

必须返回：

```json
{
  "summary": "",
  "highlights": [],
  "todos": [],
  "nextActions": []
}
```

---

# 验收标准

满足：

```
Transcript
   ↓
AI Summary
```

正常返回。

---

# 当前阶段不要做

不要：

- RAG
- Agent
- MCP

---

# 12. Phase 7：Summary 页面

# 目标

展示：

- transcript
- summary
- highlights
- todos

---

# Claude 任务

实现：

```
SummaryCard
TranscriptView
TodoList
```

---

# UI 要求

风格：

- 极简
- AI 工具感
- 类 Notion

---

# 验收标准

满足：

- 页面展示正常
- 长文本不崩溃
- Loading 正常

---

# 13. Phase 8：历史记录

# 目标

保存历史记录。

---

# Claude 任务

实现：

- 保存记录
- 查看历史
- 删除记录

---

# MVP 存储方案

固定：

```
LocalStorage
```

---

# 当前阶段不要做

不要：

- PostgreSQL
- Supabase
- Firebase

---

# 14. Phase 9：导出功能

# 目标

导出记录。

---

# Claude 任务

实现：

- Markdown 导出
- TXT 导出

---

# 当前阶段不要做

不要：

- PDF
- Word
- Notion API

---

# 15. Phase 10：UI 优化

# 目标

提升体验。

---

# Claude 任务

增加：

- Loading 动效
- Toast 提示
- 空状态
- 深色模式（可选）

---

# 当前阶段不要做

不要：

- 动画系统
- 复杂 Design System

---

# 16. 当前项目关键 Debug 顺序（非常重要）

出现问题时：

Claude 必须按以下顺序 Debug。

---

# Debug 1：录音是否成功

检查：

```
webm Blob
```

是否生成。

---

# Debug 2：上传是否成功

检查：

```
uploads/
```

是否出现文件。

---

# Debug 3：Whisper 是否成功

检查：

```
python whisper_transcribe.py
```

是否正常运行。

---

# Debug 4：spawn 是否成功

检查：

- stdout
- stderr
- JSON 输出

---

# Debug 5：DeepSeek 是否成功

检查：

- API Key
- Prompt
- JSON parse

---

# 17. Claude 输出代码规范

Claude 输出代码时必须：

---

## 必须：

- 输出完整文件路径
- 输出完整代码
- 添加注释
- 使用 TypeScript
- 使用 async/await

---

## 禁止：

- “省略部分代码”
- 超长单文件
- 模糊描述

---

# 18. 当前阶段禁止事项（重要）

当前 MVP 阶段禁止：

- Docker
- 微服务
- Redis
- PostgreSQL
- Kubernetes
- LangChain
- LangGraph
- MCP
- RAG
- Agent Framework
- FastAPI（当前阶段）

---

# 19. 当前 MVP 最重要目标（最终版）

当前真正重要的是：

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

# 20. Claude 推荐执行方式（重要）

不要让 Claude：

```
一次生成整个项目
```

而应该：

```
一次只生成一个 Phase
```

例如：

```
先只生成：
Phase 3 浏览器录音
```

测试通过后。

再生成：

```
Phase 4 文件上传
```

这是 AI 协作开发成功率最高的方法。

---

# 

---