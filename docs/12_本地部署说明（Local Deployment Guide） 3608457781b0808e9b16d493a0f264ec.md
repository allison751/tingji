# 12_本地部署说明（Local Deployment Guide）

# 录音转文字与 AI 总结 Web 项目

# 本地部署说明（Local Deployment Guide）

> 面向对象：开发新手 / Claude CLI / Windows 环境
> 
> 
> 项目阶段：MVP
> 
> 文档目标：保证项目在 Windows 本地稳定运行
> 

---

# 1. 文档目标

本部署文档用于：

- 本地启动项目
- 配置 Whisper 环境
- 配置 DeepSeek API
- 统一开发环境
- 降低 Windows 问题

核心原则：

```
先本地跑通
再考虑部署上线
```

---

# 2. 当前固定技术栈（重要）

当前项目固定：

| 模块 | 技术 |
| --- | --- |
| Frontend | Next.js App Router |
| Language | TypeScript |
| Python | 本地 Python |
| Whisper | openai-whisper |
| Whisper Model | small |
| Summary AI | deepseek-v4-pro |
| Styling | TailwindCSS |
| OS | Windows |
| Python 通信 | spawn |

---

# 3. 当前环境要求

# 3.1 Node.js

推荐：

```
Node.js 20+
```

检查：

```bash
node -v
```

---

# 3.2 npm

检查：

```bash
npm -v
```

---

# 3.3 Python

推荐：

```
Python 3.10+
```

检查：

```bash
python --version
```

---

# 3.4 FFmpeg（重要）

Whisper 必须：

```
安装 FFmpeg
```

检查：

```bash
ffmpeg -version
```

---

# 4. 当前 Whisper 环境（重要）

当前环境已经存在：

```
E:\\whisper
```

并且：

```
Whisper 已可正常运行
```

Claude 禁止：

- 重新安装 whisper
- 重建 venv
- 自动升级环境

---

# 5. Whisper 测试命令（重要）

必须先手动测试：

```powershell
cd E:\whisper
.\venv\Scripts\Activate.ps1
python whisper_cn.py
```

---

# 6. 创建 Next.js 项目

# 6.1 创建项目

推荐：

```bash
npx create-next-app@latest
```

---

# 6.2 推荐配置

选择：

| 选项 | 推荐 |
| --- | --- |
| TypeScript | Yes |
| ESLint | Yes |
| TailwindCSS | Yes |
| src/ | No |
| App Router | Yes |

---

# 6.3 安装依赖

进入项目：

```bash
cd project-name
```

安装：

```bash
npm install
```

---

# 7. 当前推荐目录结构

推荐：

```
project-root
│
├── app
│   ├── api
│   │   ├── transcribe
│   │   └── summarize
│
├── components
│
├── services
│
├── python
│   └── whisper_transcribe.py
│
├── uploads
│
├── public
│
├── .env.local
│
└── package.json
```

---

# 8. 创建 uploads 目录（重要）

必须创建：

```
/uploads
```

用于：

```
临时音频文件
```

---

# 9. 配置 DeepSeek API

# 9.1 创建 .env.local

创建：

```
.env.local
```

---

# 9.2 配置 API Key

例如：

```
DEEPSEEK_API_KEY=your_api_key
```

---

# 9.3 安全要求（重要）

禁止：

```
把 API Key 写死在代码里
```

---

# 10. 安装前端依赖

推荐：

```bash
npm install axios
```

---

# 11. 安装 Tailwind（如果未安装）

Next.js 通常已自动安装。

检查：

```bash
npm list tailwindcss
```

---

# 12. 启动开发环境

启动：

```bash
npm run dev
```

---

# 13. 默认访问地址

默认：

```
http://localhost:3000
```

---

# 14. Whisper Python 模块部署

# 14.1 Python 文件位置

固定：

```
/python/whisper_transcribe.py
```

---

# 14.2 Whisper 固定代码

必须：

```python
import whisper

model = whisper.load_model("small")
```

---

# 14.3 推荐参数

推荐：

```python
language=\"zh\"
fp16=False
```

---

# 15. Next.js 与 Python 通信（重要）

当前固定方案：

```
child_process.spawn
```

禁止：

- exec
- FastAPI
- Flask
- Docker

---

# 16. 推荐启动流程（重要）

正确顺序：

---

## Step 1

启动 Whisper 环境测试：

```powershell
cd E:\whisper
.\venv\Scripts\Activate.ps1
python whisper_cn.py
```

---

## Step 2

启动 Next.js：

```bash
npm run dev
```

---

## Step 3

打开：

```
http://localhost:3000
```

---

## Step 4

测试上传音频。

---

## Step 5

测试 Whisper transcript。

---

## Step 6

测试 DeepSeek summary。

---

# 17. 推荐测试音频格式

推荐：

| 格式 | 推荐 |
| --- | --- |
| webm | 推荐 |
| wav | 推荐 |
| mp3 | 推荐 |

---

# 18. Windows 高发问题（重要）

# 18.1 Python 无法启动

检查：

```bash
python --version
```

---

# 18.2 ffmpeg 找不到

检查：

```bash
ffmpeg -version
```

---

# 18.3 Whisper import 失败

原因：

```
venv 未激活
```

---

# 18.4 中文乱码

必须：

```
UTF-8
```

---

# 18.5 JSON.parse 报错

原因：

```
stdout 混入日志
```

---

# 19. 推荐 Debug 方法（重要）

当前推荐：

---

## Debug 1

先单独运行 Python。

---

## Debug 2

再测试 spawn。

---

## Debug 3

最后测试前端。

---

# 20. 推荐开发方式（重要）

推荐：

```
小模块开发
```

流程：

```
开发
  ↓
运行
  ↓
Debug
  ↓
确认
  ↓
继续下一步
```

---

# 21. 当前阶段禁止事项（重要）

当前 MVP 禁止：

- Docker
- FastAPI
- PostgreSQL
- Redis
- 微服务
- LangChain
- MCP
- RAG
- Multi-Agent

---

# 22. 当前 MVP 真正目标（最终版）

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

---