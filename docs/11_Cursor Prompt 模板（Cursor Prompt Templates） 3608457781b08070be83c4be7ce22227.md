

------

# 🎯 Claude CLI 完整协作 Prompt（最终整合版）

> 适用对象：开发新手 / Claude CLI / Cursor AI
> 项目阶段：MVP → 发布
> 目标：保证 Claude 生成代码稳定、路径安全、可运行、可调试、可发布

------

## 1. 核心原则

1. 一次只做一个模块，**不要一次生成整个项目**
2. 输出完整代码与完整文件路径，**不要省略**
3. 遵守项目目录结构，不修改架构
4. Windows 兼容，UTF-8 编码
5. 所有依赖、模型、日志、临时文件必须在项目目录，**禁止使用 C:\ 或系统盘根目录**
6. JSON 输出标准化，stdout/stderr 不混杂

------

## 2. 技术约束

| 模块        | 固定方案               |
| ----------- | ---------------------- |
| 前端        | Next.js App Router     |
| Language    | TypeScript             |
| Python      | 本地 Python            |
| Whisper     | openai-whisper small   |
| Summary AI  | deepseek-v4-pro        |
| Python 通信 | spawn                  |
| OS          | Windows                |
| 存储        | LocalStorage / uploads |
| 响应格式    | JSON                   |

禁止使用：Docker、FastAPI、Flask、微服务、Redis、PostgreSQL、LangChain、RAG、Multi-Agent 等

------

## 3. 模块化 Prompt 模板

### 3.1 API

#### transcribe

```

请根据《API 接口详细文档》和《Next.js 与 Python 通信规范》实现 POST /api/transcribe

要求：
- 使用 TypeScript
- 使用 child_process.spawn 调用 whisper
- whisper small
- 输出完整代码
- 输出完整文件路径（./app/api/transcribe/route.ts）
- Windows 兼容
- UTF-8
- JSON 输出
- 删除 uploads 临时文件
- 不使用 FastAPI / Docker
- 不要重构项目
```

#### summarize

```
请根据《API 接口详细文档》和《Prompt 工程文档》实现 POST /api/summarize

要求：
- 使用 deepseek-v4-pro
- temperature=0.3
- 返回 JSON
- 输出完整代码
- 输出完整文件路径（./app/api/summarize/route.ts）
- 使用 async/await
- 添加 try/catch
- 添加 JSON.parse 容错
- 不要省略代码
- 不要修改架构
```

------

### 3.2 React 页面

#### 首页 UI

```
请实现首页录音页面

要求：
- 使用 Next.js App Router
- TypeScript + TailwindCSS
- 输出完整代码和文件路径
- 支持录音和上传
- 使用 MediaRecorder
- 显示 Loading
- 不要使用 Redux / 复杂状态管理
- 不要重构架构
```

#### Summary 页面

```
请实现 Summary 页面

要求：
- 展示 summary, highlights, todos, nextActions
- 输出完整代码和文件路径
- 添加 Loading / Error UI
- TypeScript + TailwindCSS
- 不要省略代码
```

------

### 3.3 Whisper 模块

```
请根据《Whisper 模块详细设计》实现 ./python/whisper_transcribe.py

要求：
- import whisper
- whisper.load_model("small")
- language="zh", fp16=False
- 输出 JSON (ensure_ascii=False)
- 添加 try/catch
- Windows 兼容
- 不要重新安装 whisper
- 输出完整代码
```

------

### 3.4 DeepSeek 模块

```
请根据《DeepSeek API 接入文档》和《Prompt 工程文档》实现 ./services/deepseek.service.ts

要求：
- 使用 deepseek-v4-pro
- temperature=0.3
- 返回 JSON
- 添加 JSON.parse 容错 + fallback
- 输出完整代码和文件路径
- 不要省略代码
```

------

### 3.5 Debug Prompt

```
请根据《Claude Debug 指南》Debug当前模块问题

要求：
- 不要重构架构
- 打印 stdout / stderr
- JSON 输出必须有效
- 输出问题原因 + Debug 步骤
- 输出修改后的完整代码
```

------

## 4. Windows 环境约束

- Python venv: ./venv
- Whisper 模型: ./python/models
- node_modules: 项目根目录
- uploads: 临时文件
- logs: 日志
- FFmpeg: ./ffmpeg/bin
- 禁止使用 C:\ 或系统盘根目录

------

## 5. 发布 Prompt 模板

```
请生成项目发布版本

要求：
- 所有文件、依赖、日志、模型、临时文件在项目目录 D:\AIWebProject
- Python venv: ./venv
- Whisper 模型: ./python/models
- node_modules: 根目录
- uploads: ./uploads
- logs: ./logs
- FFmpeg: ./ffmpeg/bin
- Windows 兼容
- 输出完整代码和文件路径
```

------

## 6. 协作与开发流程

```
小模块
  ↓
生成
  ↓
运行
  ↓
Debug
  ↓
确认
  ↓
下一模块
```

开发顺序（推荐）：

1. 初始化 Next.js
2. 首页 UI
3. 录音功能
4. 上传功能
5. Whisper 转写
6. DeepSeek 总结
7. Summary 页面
8. 历史记录 / 导出功能

------

## 7. MVP 目标

```
录音
  ↓
Whisper small
  ↓
Transcript JSON
  ↓
DeepSeek-v4-pro
  ↓
Summary JSON
```

- 稳定运行
- JSON 输出标准化
- 所有依赖和文件在项目目录

------

---
  开发阶段规划（10个Phase）

  ┌───────┬───────────────────────────────────────────────────┬────────┐
  │ Phase │                       内容                        │ 优先级 │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 0     │ 环境准备（Python venv, FFmpeg, .env.local）       │ P0     │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 1     │ 项目初始化（Next.js + Tailwind + 目录结构）       │ P0     │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 2     │ 前端基础UI（首页、录音页、Summary页）             │ P0     │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 3     │ Recorder 组件（MediaRecorder API）                │ P0     │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 4     │ Upload 上传组件 + POST /api/transcribe 框架       │ P0     │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 5     │ Whisper 模块接入（python/whisper_transcribe.py）  │ P0     │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 6     │ DeepSeek 模块接入（services/deepseek.service.ts） │ P0     │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 7     │ Summary 前端展示                                  │ P0     │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 8     │ 历史记录                                          │ P1     │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 9     │ 导出功能                                          │ P1     │
  ├───────┼───────────────────────────────────────────────────┼────────┤
  │ 10    │ UI优化 + MVP发布                                  │ P1     │
  └───────┴───────────────────────────────────────────────────┴────────┘
