# 19_项目目录结构规范（Project Directory Structure Specification）

# 录音转文字与 AI 总结 Web 项目

# 项目目录结构规范（Project Directory Structure Specification）

> 面向对象：开发新手 / Claude CLI / Cursor AI
> 
> 
> 项目阶段：MVP
> 
> 文档目标：统一项目结构，提高代码可维护性，降低 Claude 架构混乱问题
> 

---

# 1. 文档目标

本目录规范用于：

- 统一项目结构
- 提高 Claude 输出稳定性
- 降低文件混乱
- 提高可维护性
- 降低 Debug 难度

核心原则：

```
目录简单优先
```

不要：

```
一开始做企业级架构
```

---

# 2. 当前 MVP 核心架构（重要）

当前项目：

```
Next.js
  ↓
spawn
  ↓
Python Whisper
  ↓
DeepSeek
```

---

# 3. 当前固定技术栈（重要）

| 模块 | 固定方案 |
| --- | --- |
| Frontend | Next.js App Router |
| Language | TypeScript |
| Python | 本地 Python |
| Whisper | openai-whisper |
| Model | small |
| AI Summary | deepseek-v4-pro |
| Styling | TailwindCSS |
| OS | Windows |

---

# 4. 当前阶段禁止事项（重要）

Claude 禁止：

- 微服务目录
- monorepo
- Docker 架构
- FastAPI
- NestJS
- DDD
- Clean Architecture
- 超复杂分层

---

# 5. 当前推荐目录结构（核心）

当前推荐：

```
project-root
│
├── app
│   ├── api
│   │   ├── transcribe
│   │   │   └── route.ts
│   │   │
│   │   └── summarize
│   │       └── route.ts
│   │
│   ├── summary
│   │   └── page.tsx
│   │
│   ├── page.tsx
│   └── layout.tsx
│
├── components
│   ├── Recorder.tsx
│   ├── Upload.tsx
│   ├── SummaryCard.tsx
│   ├── Loading.tsx
│   └── ErrorMessage.tsx
│
├── services
│   ├── whisper.service.ts
│   └── deepseek.service.ts
│
├── python
│   └── whisper_transcribe.py
│
├── uploads
│
├── public
│
├── styles
│
├── types
│
├── utils
│
├── .env.local
├── package.json
└── tsconfig.json
```

---

# 6. app 目录规范（核心）

# 6.1 当前作用

app：

```
页面 + API
```

---

# 6.2 当前固定结构

必须：

```
app/api
```

用于：

```
Route Handler
```

---

# 6.3 当前不要做

不要：

- pages router
- api server 分离
- SSR 系统拆分

---

# 7. components 目录规范（核心）

# 7.1 当前作用

components：

```
UI 组件
```

---

# 7.2 当前推荐组件

推荐：

| 组件 | 作用 |
| --- | --- |
| Recorder | 录音 |
| Upload | 上传 |
| SummaryCard | 总结展示 |
| Loading | 加载状态 |
| ErrorMessage | 错误提示 |

---

# 7.3 当前原则

原则：

```
一个组件只做一件事
```

---

# 8. services 目录规范（重要）

# 8.1 当前作用

services：

```
业务逻辑
```

---

# 8.2 当前推荐结构

推荐：

```
services
├── whisper.service.ts
└── deepseek.service.ts
```

---

# 8.3 当前原则

services：

```
不要写 UI
```

---

# 9. python 目录规范（核心）

# 9.1 当前作用

python：

```
Whisper 转写
```

---

# 9.2 当前固定文件

固定：

```
whisper_transcribe.py
```

---

# 9.3 当前禁止

禁止：

- Flask
- FastAPI
- Python Web Server

---

# 10. uploads 目录规范（重要）

# 10.1 当前作用

uploads：

```
临时音频文件
```

---

# 10.2 当前原则

上传完成后：

```
及时删除
```

---

# 10.3 当前不要做

不要：

- OSS
- 云存储
- CDN

---

# 11. utils 目录规范

# 11.1 当前作用

utils：

```
工具函数
```

---

# 11.2 当前推荐

例如：

```
json.ts
path.ts
response.ts
```

---

# 11.3 当前不要做

不要：

```
把业务逻辑写进 utils
```

---

# 12. types 目录规范

# 12.1 当前作用

types：

```
TypeScript 类型
```

---

# 12.2 当前推荐

例如：

```
summary.ts
api.ts
transcript.ts
```

---

# 13. styles 目录规范

# 13.1 当前作用

styles：

```
全局样式
```

---

# 13.2 当前原则

当前：

```
Tailwind 为主
```

---

# 13.3 当前不要做

不要：

- SCSS 系统
- CSS-in-JS
- 大型样式架构

---

# 14. API 目录规范（重要）

# 14.1 当前 API

固定：

```
/api/transcribe
/api/summarize
```

---

# 14.2 当前原则

API：

```
只负责接口
```

---

# 14.3 当前不要做

不要：

- Controller 层
- Service Factory
- Repository Pattern

---

# 15. 环境变量规范（重要）

# 15.1 当前固定文件

固定：

```
.env.local
```

---

# 15.2 当前推荐变量

推荐：

```
DEEPSEEK_API_KEY=
```

---

# 15.3 当前禁止

禁止：

```
API Key 写死
```

---

# 16. 文件命名规范（重要）

# 16.1 React 组件

推荐：

```
PascalCase
```

例如：

```
Recorder.tsx
```

---

# 16.2 工具文件

推荐：

```
camelCase
```

例如：

```
responseHelper.ts
```

---

# 16.3 API 文件

固定：

```
route.ts
```

---

# 17. 当前推荐开发原则（重要）

推荐：

```
目录少
结构清晰
```

不要：

```
过度分层
```

---

# 18. 当前推荐模块边界（重要）

# Frontend

负责：

```
UI
```

---

# API

负责：

```
请求处理
```

---

# Python

负责：

```
Whisper
```

---

# DeepSeek

负责：

```
AI Summary
```

---

# 19. 当前阶段禁止事项（重要）

当前 MVP 禁止：

- monorepo
- 微服务
- Clean Architecture
- DDD
- Plugin System
- Event Bus

---

# 20. 当前 MVP 真正目标（最终版）

当前真正目标：

```
目录清晰
模块简单
方便 Debug
```

稳定开发。

---

# 

---

---