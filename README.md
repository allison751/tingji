# 听记 Tingji

录音转文字 & AI 总结 — 基于 Whisper + DeepSeek 的本地语音笔记应用。

## 功能

- **浏览器录音** — 支持录音、暂停、继续，完成后自动上传
- **Whisper 语音转文字** — 本地运行 Whisper small 模型，中文转写
- **DeepSeek AI 总结** — 自动提取摘要、核心重点、待办事项、下一步建议
- **历史记录管理** — 本地存储，支持查看、删除、导出 Markdown / TXT
- **本地文件上传** — 支持拖拽或选择 webm / wav / mp3 文件

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Next.js 14 (App Router) + React 18 + TypeScript |
| 样式 | Tailwind CSS |
| 语音识别 | OpenAI Whisper (small, 本地) |
| AI 总结 | DeepSeek v4-pro API |

## 快速开始

### 环境要求

- Node.js 18+
- Python 3.9+ (含 pip)
- Windows / macOS / Linux

### 安装

```bash
# 1. 安装 Node.js 依赖
npm install

# 2. 创建 Python 虚拟环境并安装 Whisper
python -m venv venv
venv\Scripts\activate       # Windows
# source venv/bin/activate  # macOS / Linux
pip install openai-whisper

# 3. 配置 DeepSeek API Key
cp .env.example .env.local
# 编辑 .env.local，填入你的 DEEPSEEK_API_KEY
```

### 运行

```bash
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 开始使用。

## 项目结构

```
tingji/
├── app/                    # Next.js App Router 页面
│   ├── page.tsx            # 首页
│   ├── recording/          # 录音页
│   ├── summary/            # AI 总结页
│   ├── record/[id]/        # 记录详情页
│   ├── settings/           # 设置页
│   └── api/
│       ├── transcribe/     # 转写 API
│       └── summarize/      # 总结 API
├── components/             # React 组件
├── hooks/                  # 自定义 Hooks
├── services/               # 业务服务层
├── python/                 # Python Whisper 脚本
├── lib/                    # 工具函数和常量
└── types/                  # TypeScript 类型定义
```

## 许可

MIT
