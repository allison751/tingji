# 23_完整项目开发路线图（Project Development Roadmap）

# 录音转文字与 AI 总结 Web 项目

# 完整项目开发路线图（Project Development Roadmap）

> 面向对象：开发新手 / Claude CLI / Cursor AI
> 
> 
> 项目阶段：MVP → 发布
> 
> 文档目标：整合环境配置、Claude 协作开发、模块实现、Debug、UI、发布流程为一条完整路线图
> 

---

# 1. 项目总目标

MVP 功能核心：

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
  ↓
前端显示
```

原则：

- 简单优先
- 小模块开发
- 所有依赖、文件、日志、模型都在项目目录
- Windows 兼容

---

# 2. 阶段划分

## Phase 0：准备环境

1. 创建项目目录在非系统盘，例如 D:\AIWebProject
2. 安装 Node.js 20+
3. 创建 Python venv 在项目目录
4. 安装 openai-whisper 到 venv
5. 下载 FFmpeg 到项目目录 ./ffmpeg/bin
6. 配置 .env.local（DEEPSEEK_API_KEY）

**检查点**：Python、Node、FFmpeg 可用，Whisper 能运行，项目目录完整

---

## Phase 1：项目初始化

1. 初始化 Next.js App Router 项目
2. 安装 TailwindCSS
3. 配置 TypeScript
4. 创建项目目录结构（app, components, services, python, uploads, logs）

**检查点**：项目可启动 npm run dev，访问 [http://localhost:3000](http://localhost:3000/)

---

## Phase 2：前端页面基础

1. 首页 UI：录音 + 上传组件占位
2. Summary 页面占位
3. 创建 Loading 和 ErrorMessage 组件

**检查点**：UI 页面显示正常，布局简单

---

## Phase 3：Recorder 组件开发

1. 使用 MediaRecorder 实现录音
2. 显示录音状态和时间
3. 输出 audioBlob

**检查点**：点击录音按钮能录音，停止后可获取音频数据

---

## Phase 4：Upload 组件开发

1. 实现文件选择上传
2. 文件拖拽可选
3. 上传文件存入 ./uploads

**检查点**：上传文件可存入指定目录，支持 webm / wav / mp3

---

## Phase 5：Whisper 模块接入

1. 在 python/whisper_transcribe.py 使用 small 模型
2. language="zh", fp16=False
3. 输出 JSON transcript
4. 路径全部在项目目录

**检查点**：Python 运行成功，输出 JSON 正确

---

## Phase 6：DeepSeek 模块接入

1. deepseek.service.ts 调用 deepseek-v4-pro
2. temperature=0.3
3. 返回 JSON summary (summary, highlights, todos, nextActions)
4. 确保 API Key 配置正确
5. 添加 fallback 和 JSON 容错

**检查点**：输入 transcript 可生成 JSON summary，无异常

---

## Phase 7：前端 Summary 显示

1. SummaryCard 显示 summary, highlights, todos, nextActions
2. Loading 与 ErrorMessage 结合
3. TailwindCSS 卡片布局，max-w-4xl

**检查点**：提交音频后前端显示完整 summary

---

## Phase 8：API 联调与 Debug

1. 测试 /api/transcribe
2. 测试 /api/summarize
3. Debug JSON.parse、stdout、stderr
4. 确保所有依赖、文件、日志在项目目录

**检查点**：前后端联调成功，JSON 输出稳定

---

## Phase 9：Windows 环境专项调整

1. 确保 venv、node_modules、FFmpeg、模型、上传、日志都在项目目录
2. 确保路径兼容 Windows
3. UTF-8 编码统一

**检查点**：项目可直接在 Windows 非系统盘运行

---

## Phase 10：MVP 发布准备

1. 检查项目目录完整性
2. 压缩发布版本 `AIWebProject_MVP_v1.0_Windows.zip`
3. 保证所有依赖、Python venv、Whisper 模型、FFmpeg、uploads、logs 包含
4. 发布说明附带运行命令

**检查点**：发布版本可解压运行，录音→Whisper→DeepSeek→前端显示全流程正常

---

# 3. Claude CLI 协作流程

1. **小模块开发**：一次只生成一个模块
2. **输出完整代码**：不要省略，输出完整文件路径
3. **放置在项目目录**：禁止系统盘路径
4. **生成后运行测试**
5. **Debug stdout/stderr & JSON 输出**
6. **确认功能正常后继续下一个模块**

---

# 4. Debug 专项路线

1. Whisper 转写失败 → Python stdout/stderr → 检查 audio 文件 → JSON 输出
2. DeepSeek summary 异常 → transcript 输入 → API Key → Prompt → JSON parse → fallback
3. 前端显示异常 → 检查 fetch → Loading/Error → JSON 数据

---

# 5. 关键文件与目录规范

| 类型 | 路径 |
| --- | --- |
| Python venv | ./venv |
| Whisper 模型 | ./python/models |
| 临时上传 | ./uploads |
| 日志 | ./logs |
| FFmpeg | ./ffmpeg/bin |
| API | ./app/api |
| Frontend 组件 | ./components |
| 服务 | ./services |

> 禁止使用 C:\ 或系统盘根目录
> 

---

# 6. 版本控制与提交

1. Git 仓库初始化在项目目录
2. .gitignore 包含 node_modules/venv/uploads/logs（可选）
3. 提交规范：小步提交，每个模块单独提交
4. Commit message 示例：
    - `[API] Implement /api/transcribe`
    - `[UI] Add Recorder component`
    - `[Python] Add whisper_transcribe.py`

---

# 7. 项目发布检查表

✅ 所有依赖、模型、FFmpeg、Python venv 在项目目录

✅ 所有临时文件和日志在项目目录

✅ Whisper 转写功能正常

✅ DeepSeek summary 正确

✅ 前端 UI 显示正常

✅ JSON 输出无误

✅ 可直接拷贝到其他磁盘运行

---

# 8. 最终路线图总结

```
Phase 0: 环境准备
Phase 1: 项目初始化
Phase 2: 前端基础 UI
Phase 3: Recorder 组件
Phase 4: Upload 组件
Phase 5: Whisper 转写
Phase 6: DeepSeek 总结
Phase 7: Summary 显示
Phase 8: API 联调 & Debug
Phase 9: Windows 环境专项调整
Phase 10: MVP 发布
```