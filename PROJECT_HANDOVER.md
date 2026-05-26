# 听记 (Tingji) — 项目交接文档

> 生成日期：2026-05-26  
> 当前版本：v0.3  
> 分支：`release/v0.3`

---

## 1. 项目概述

**听记**是一款本地优先的语音笔记应用。用户录音后，通过本地 Whisper 模型进行语音转文字，再由 DeepSeek API 生成 AI 总结。核心设计理念：音频处理在本地完成，AI 总结通过云端 API，兼顾隐私与智能。

### 核心功能

- **实时流式转写**：录音过程中每 10 秒分片转写，实时显示文字
- **文件上传转写**：支持拖拽上传音频文件（webm/wav/mp3/m4a/mp4/flac/ogg/aac）
- **双音频采集**：麦克风录音 + 系统音频混音（适用于录会议）
- **说话人分离**：基于暂停检测的说话人识别（Speaker 1 / Speaker 2）
- **AI 智能总结**：DeepSeek 生成摘要、核心重点、待办事项、下一步建议、说话人分析、决策提取
- **Markdown / TXT 导出**：时间轴 + 说话人 + 转录全文 + AI 总结
- **历史记录管理**：浏览器本地存储，支持查看、删除

---

## 2. 技术栈

| 层级 | 技术 | 说明 |
|---|---|---|
| **前端框架** | Next.js 14 (App Router) + React 18 + TypeScript | 全部 Client Component |
| **样式** | Tailwind CSS v3.4 + 自定义设计系统 | brand 色系、毛玻璃/卡片/骨架屏 |
| **动效** | framer-motion v12 | 页面过渡、加载态、Toast |
| **图标** | lucide-react | 统一图标库 |
| **音频录制** | MediaRecorder API + Web Audio API | 双通道采集（麦克风 + 系统音频混音） |
| **语音识别** | faster-whisper（本地 Python 进程） | 支持 small/medium/large-v3 |
| **AI 总结** | DeepSeek API（deepseek-v4-pro） | 服务端调用 |
| **存储** | 浏览器 localStorage | key: `tingji_records` |
| **Python** | Python 3.9+ (venv) | Whisper 模型本地推理 |
| **音频处理** | ffmpeg（内置） | 格式转换、降噪、滤波 |

---

## 3. 目录结构

```
tingji/
├── app/                              # Next.js 页面 & API 路由
│   ├── page.tsx                      # 首页（快捷入口 + 历史记录）
│   ├── layout.tsx                    # 根布局（Sidebar + ToastProvider）
│   ├── globals.css                   # 全局样式 + 设计 Token
│   ├── recording/page.tsx            # 录音页（实时 + 文件上传两种模式）
│   ├── summary/page.tsx              # AI 总结结果页（含导出按钮）
│   ├── record/[id]/page.tsx          # 历史记录详情页
│   ├── settings/page.tsx             # 设置页
│   └── api/
│       ├── transcribe/route.ts       # 转写已上传文件
│       ├── summarize/route.ts        # AI 总结
│       ├── upload/route.ts           # 文件上传
│       ├── upload/process/route.ts   # 上传→转写→分离→总结 全流程
│       └── stream/
│           ├── start/route.ts        # 开启实时流会话
│           ├── chunk/route.ts        # 提交音频分片
│           ├── finalize/route.ts     # 结束会话 + 说话人分离
│           └── session.store.ts      # 会话状态管理
│
├── components/                       # UI 组件
│   ├── Recorder.tsx                  # 录音器（闲置/录音中/暂停/完成四态）
│   ├── TranscriptPanel.tsx           # 实时转写面板（自动滚动、Speaker 着色）
│   ├── TimelineTranscript.tsx        # 时间轴转写视图（点击跳播、静音间隙）
│   ├── FileUploadPanel.tsx           # 文件上传面板（拖拽、进度、结果预览、导出）
│   ├── Sidebar.tsx                   # 可折叠侧边栏导航
│   ├── HistoryList.tsx               # 历史记录列表
│   ├── Toast.tsx                     # Toast 通知系统（Context + Hook）
│   ├── ConfirmDialog.tsx             # 删除确认弹窗
│   ├── ErrorMessage.tsx              # 错误提示 + 重试按钮
│   ├── Skeleton.tsx                  # 骨架屏（总结/列表）
│   ├── Badge.tsx                     # 徽章 + AnimatedCard 包装
│   ├── LiveBadge.tsx                 # 动态 LIVE 标识
│   └── AnimatedWaveform.tsx          # 录音波形动画
│
├── hooks/
│   └── useRecorder.ts                # MediaRecorder + AudioContext 混音 Hook
│
├── services/
│   ├── whisper.service.ts            # 客户端：上传/转写/全流程 API 调用
│   ├── whisperPool.ts                # 服务端：Python 子进程池（常驻进程）
│   ├── deepseek.service.ts           # 服务端：DeepSeek API 客户端
│   ├── storage.service.ts            # 客户端：localStorage CRUD
│   └── prompts/
│       └── summary.prompt.ts         # DeepSeek 提示词模板
│
├── lib/
│   ├── constants.ts                  # 常量（文件大小限制、音频类型等）
│   ├── export.ts                     # Markdown/TXT 导出 + 下载工具
│   └── utils.ts                      # cn() classname 合并
│
├── types/
│   └── recording.ts                  # 所有 TypeScript 类型定义
│
├── python/
│   ├── whisper_server.py             # 常驻 Whisper 服务（stdin/stdout JSON 协议）
│   ├── whisper_transcribe.py         # 一次性转写脚本
│   ├── simple_diarize.py             # 独立说话人分离脚本
│   └── models/small.pt               # Whisper small 模型权重
│
├── certificates/                     # mkcert localhost HTTPS 证书
├── docs/                             # 23 份设计文档（产品/技术/API/部署等）
├── test-audio/                       # 测试音频（LibriSpeech 子集，gitignored）
├── uploads/                          # 上传文件 + 流会话（gitignored）
├── ffmpeg/                           # 内置 ffmpeg（gitignored）
├── logs/                             # 运行日志
├── venv/                             # Python 虚拟环境
├── .env.local                        # 环境变量（DEEPSEEK_API_KEY 等）
├── package.json                      # tingji v0.1.0
└── next.config.mjs                   # Next.js 配置
```

---

## 4. 数据流

### 4.1 实时录音 → 转写 → 总结 → 导出

```
用户点击录音
  → POST /api/stream/start → sessionId
  → MediaRecorder 启动（10s 分片）
  → 每 10s: POST /api/stream/chunk → whisperPool 转写 → 合并 segments
  → 用户点击结束 → POST /api/stream/finalize → whisperPool 说话人分离
  → 显示完成页（含"AI 总结"按钮）
  → 用户点击 AI 总结 → 跳转 /summary
  → POST /api/summarize → DeepSeek API → 返回结构化总结
  → 自动保存至 localStorage
  → 显示导出按钮 → 导出 Markdown / TXT
```

### 4.2 文件上传模式

```
拖拽/选择文件
  → POST /api/upload → fileId
  → POST /api/upload/process → 转写 + 分离 + 总结（全流程）
  → 显示结果（摘要 + 时间轴 + 导出按钮）
```

### 4.3 历史记录查看

```
首页点击记录
  → /record/[id]
  → 从 localStorage 读取
  → 展示 AI 总结 + 时间轴 + 导出
```

---

## 5. API 端点一览

| 端点 | 方法 | 说明 |
|---|---|---|
| `/api/upload` | POST | 上传音频文件（FormData, 最大 50MB） |
| `/api/transcribe` | POST | 转写已上传文件 |
| `/api/upload/process` | POST | 上传+转写+分离+总结 全流程 |
| `/api/stream/start` | POST | 开启实时流会话 |
| `/api/stream/chunk` | POST | 提交 10s 音频分片 |
| `/api/stream/finalize` | POST | 结束会话 + 说话人分离 |
| `/api/summarize` | POST | AI 总结（DeepSeek） |

---

## 6. Python 后端

### whisper_server.py（常驻进程）
- 使用 **faster-whisper**（CTranslate2 引擎，INT8 量化，CPU 推理）
- stdin/stdout JSON 行协议
- 支持 `transcribe`（转写）和 `diarize`（转写+说话人分离）
- 音频预处理：高通 80Hz、低通 8kHz、FFT 降噪、音量归一化
- 基于暂停的说话人分离（间隔 >1-2s 交替分配）
- 自动重启 + 10 分钟空闲退出
- 中文简体转换（zhconv）

### whisper_transcribe.py（一次性脚本）
- 旧版流程（`/api/transcribe` 路由使用）
- 每次调用重新加载模型

### whisperPool.ts（Node.js 池管理）
- 维护单个 Python 子进程
- 请求队列（backlog 最大 2）
- 请求超时 30s，空闲超时 10min

---

## 7. 环境变量

| 变量 | 值 | 说明 |
|---|---|---|
| `DEEPSEEK_API_KEY` | `sk-c7616d1a...` | DeepSeek API 密钥 |
| `WHISPER_MODEL` | `small` | Whisper 模型大小（small/medium/large-v3） |
| `HF_HOME` | `E:/hf-cache` | HuggingFace 缓存目录 |
| `HF_ENDPOINT` | `https://hf-mirror.com` | HF 国内镜像 |

---

## 8. 启动命令

```bash
# 首次环境准备
python -m venv venv
venv\Scripts\activate
pip install faster-whisper numpy zhconv

# 开发模式
npm run dev          # Next.js + Python Whisper Server

# 生产构建
npm run build
npm run start

# Next.js 默认端口 http://localhost:3000
# 自定义端口：npm run dev -- -p 3001
```

---

## 9. 当前状态

- **版本**：v0.3
- **GitHub 仓库**：`github.com/allison751/tingji`（分支 `release/v0.3`）
- **云效仓库**：`codeup.aliyun.com/.../tingji.git`（分支 `debug/realtime-transcript`）
- **未追踪文件**：`diarize_result.json`、`s260_result.json`（测试产物）
- **GitHub 推送**：使用 SSH（已配置 `~/.ssh/id_ed25519`）
- **云效推送**：使用 HTTPS

### 活跃分支

| 分支 | 说明 |
|---|---|
| `release/v0.3` | 当前最新版本（GitHub） |
| `debug/realtime-transcript` | 调试分支（云效，包含导出按钮修复） |
| `feature/timeline-transcript` | 时间轴转录功能分支 |
| `feature/streaming-transcript` | 流式转写功能分支 |
| `feature/ui-v3` | UI v3 迭代分支 |

---

## 10. 已知问题 / 待优化

1. **说话人分离精度**：基于暂停的简单策略，无法处理多人同时说话场景
2. **流式转写延迟**：10s 分片 + Python 推理时间，实际延迟约 3-5s
3. **localStorage 容量限制**：大量长录音可能超出 5MB 限制
4. **无用户认证**：所有数据仅存储在本地浏览器
5. **Whisper 模型加载慢**：首次启动 Python 进程需 10-30s 加载模型
6. **无移动端适配**：当前仅桌面端

---

## 11. 下一步建议

1. 将 Whisper 升级为 `medium` 或 `large-v3` 模型以提升转写准确率
2. 引入更精准的说话人分离方案（如 pyannote.audio）
3. 支持导出 Word / PDF 格式
4. 添加录音回放功能（关联音频文件播放）
5. localStorage 迁移至 IndexedDB 以突破容量限制
6. 移动端响应式适配
