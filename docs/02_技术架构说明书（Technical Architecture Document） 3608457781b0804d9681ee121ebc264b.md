# 02_技术架构说明书（Technical Architecture Document）

# 录音转文字与 AI 总结 Web 项目

# 技术架构说明书（Technical Architecture Document）

> 面向对象：Claude CLI / 开发新手 / AI 协作开发
> 
> 
> 项目阶段：MVP
> 
> 技术目标：低复杂度、快速开发、易维护、适合 Claude 辅助开发
> 

---

# 1. 技术架构目标

本项目的技术架构目标：

- 尽量减少复杂后端
- 优先本地能力
- 优先 AI API 集成
- 降低部署难度
- 适合开发新手维护
- 让 Claude CLI 更容易生成代码

核心原则：

> 先跑通完整流程，再考虑架构优化。
> 

---

# 2. 整体架构

# 2.1 系统结构图

```
┌──────────────────────┐
│      Web Frontend    │
│  Next.js + React UI  │
└──────────┬───────────┘
           │
           │ 上传音频
           ▼
┌──────────────────────┐
│   Local Whisper STT  │
│ Python + whisper     │
└──────────┬───────────┘
           │ 返回转录文本
           ▼
┌──────────────────────┐
│ DeepSeek Summary API │
│   AI 内容总结服务     │
└──────────┬───────────┘
           │ 返回 AI 总结
           ▼
┌──────────────────────┐
│ Local Storage / DB   │
│ 保存记录与历史数据     │
└──────────────────────┘
```

---

# 3. 技术选型

# 3.1 前端技术栈

推荐：

| 技术 | 用途 |
| --- | --- |
| Next.js | Web 框架 |
| React | UI 开发 |
| TypeScript | 类型安全 |
| Tailwind CSS | 页面样式 |
| shadcn/ui | UI 组件 |
| Zustand | 状态管理 |
| Axios | HTTP 请求 |

---

## 3.2 后端技术栈

---

推荐：

| 技术 | 用途 |
| --- | --- |
| Next.js API Routes | API 服务 |
| Python | Whisper 转写 |
|  |  |

---

# 3.3 AI 能力

## 语音转文字

使用：

- 本地 OpenAI Whisper

明确要求：

```python
import whisper
```

禁止：

- 重新安装 whisper
- 重新下载环境
- 使用云端 Whisper API

---

## 当前本地环境（重要）

用户电脑已经完成：

- Python 环境配置
- FFmpeg 安装
- openai-whisper 安装
- whisper 已验证可运行

当前目录：

```
E:\whisper
```

Whisper 安装目录：

```
E:\whisper\venv\Lib\site-packages\huggingface_hub\
```

测试成功命令：

```powershell
cd E:\whisper
.\venv\Scripts\Activate.ps1
python whisper_cn.py
```

Claude 开发时必须遵守：

- 直接调用现有 whisper
- 不重新配置 Python
- 不重新安装 FFmpeg
- 不重新创建虚拟环境

---

## AI 总结服务

使用：

- DeepSeek API

推荐模型：

| 模型 | 用途 |
| --- | --- |
| deepseek-v4-pro[1m] | 内容总结 |
|  |  |

---

# 4. 系统模块划分

系统拆分为：

| 模块 | 作用 |
| --- | --- |
| Frontend UI | 页面展示 |
| Recording Module | 浏览器录音 |
| Upload Module | 音频上传 |
| Whisper Module | 本地语音转写 |
| AI Summary Module | DeepSeek 总结 |
| Storage Module | 数据存储 |
| Export Module | 导出功能 |

---

# 5. 核心工作流程

# 5.1 完整数据流

```
用户点击录音
    ↓
浏览器获取麦克风
    ↓
MediaRecorder 录音
    ↓
生成音频文件
    ↓
上传到 Next.js API
    ↓
调用 Python Whisper
    ↓
返回 transcript
    ↓
调用 DeepSeek API
    ↓
返回 AI Summary
    ↓
保存记录
    ↓
展示结果
```

---

# 6. 前端架构设计

# 6.1 推荐目录结构

```
/app
  /(pages)
    /page.tsx
    /record
    /summary
    /settings

/components
  /recording
  /summary
  /layout
  /ui

/services
  whisper.service.ts
  summary.service.ts
  storage.service.ts

/lib
  api.ts
  utils.ts

/hooks
  useRecorder.ts
  useSummary.ts

/types
  recording.ts

/python
  whisper_server.py
```

---

# 6.2 前端职责

前端负责：

- UI 展示
- 音频录制
- 文件上传
- 状态管理
- 调用 API
- 展示总结结果

前端不负责：

- 语音识别
- AI 推理
- 大文本处理

---

# 7. Whisper 本地转写架构

# 7.1 推荐方式

推荐：

```
Next.js
   ↓
调用 Python 脚本
   ↓
Whisper 转写
```

---

# 7.3 Whisper 模块职责

---

Whisper 模块负责：

- 接收音频文件
- 调用 whisper model
- 输出 transcript
- 返回 JSON

---

# 7.4 Whisper Python 示例架构

```python
import whisper

model = whisper.load_model("base")
result = model.transcribe(audio_path)

print(result["text"])
```

---

# 7.5 推荐模型

MVP 推荐：

| 模型 | 推荐度 |
| --- | --- |
|  |  |
| small | 后续升级 |
|  |  |

---

---

# 8. DeepSeek 总结架构

# 8.1 调用流程

```
Transcript
    ↓
DeepSeek API
    ↓
返回结构化总结
```

---

# 8.2 推荐 Prompt 结构

```
请根据以下内容生成：

1. 内容摘要
2. 核心重点
3. 待办事项
4. 行动建议

内容如下：
{transcript}
```

---

# 8.3 推荐输出格式

```json
{
  "summary": "",
  "highlights": [],
  "todos": [],
  "nextActions": []
}
```

---

# 9. API 架构设计

# 9.1 API 列表

| API | 用途 |
| --- | --- |
| POST /api/transcribe | Whisper 转写 |
| POST /api/summarize | AI 总结 |
| GET /api/records | 获取记录 |
| POST /api/records | 保存记录 |
| DELETE /api/records/:id | 删除记录 |

---

# 9.2 API 数据流

```
Frontend
   ↓
Next.js API Route
   ↓
Python Whisper
   ↓
DeepSeek API
```

---

# 10. 数据存储设计

# 10.1 MVP 推荐方案

推荐：

- LocalStorage
- IndexedDB

原因：

- 不需要数据库
- 开发简单
- 适合本地 MVP

---

# 10.2 后续升级方案

未来可升级：

| 阶段 | 存储 |
| --- | --- |
| MVP | LocalStorage |
| V2 | SQLite |
| V3 | PostgreSQL |

---

# 11. 音频处理架构

# 11.1 浏览器录音

使用：

```
MediaRecorder API
```

---

# 11.2 推荐音频格式

推荐：

| 格式 | 推荐 |
| --- | --- |
| webm | 推荐 |
| wav | 可选 |
| mp3 | 后续支持 |

---

# 11.3 为什么推荐 webm

原因：

- 浏览器兼容好
- 文件更小
- MediaRecorder 默认支持

---

# 12. 状态管理设计

# 12.1 推荐 Zustand

原因：

- 简单
- 文件少
- Claude 容易生成
- 比 Redux 更适合新手

---

# 12.2 全局状态

推荐管理：

```tsx
recordingState
transcript
summary
loading
error
records
settings
```

---

# 13. 错误处理设计

# 13.1 Whisper 错误

需要处理：

- 音频为空
- 文件损坏
- 转写失败
- 模型加载失败

---

# 13.2 DeepSeek 错误

需要处理：

- API Key 无效
- 请求超时
- Token 超限
- 网络错误

---

# 13.3 用户提示

错误必须：

- 可读
- 不出现复杂技术术语
- 提示用户下一步

---

# 14. 安全设计

# 14.1 API Key

MVP 阶段：

- 使用 .env.local
- 不写死代码
- 不上传 GitHub

---

# 14.2 文件安全

建议：

- 上传后自动删除临时音频
- 限制文件大小
- 限制上传格式

---

# 15. 性能设计

# 15.1 Whisper 性能

推荐：

- 首次启动预加载模型
- 避免重复 load_model

---

# 15.2 AI 请求性能

建议：

- transcript 超长时自动分段
- 总结异步执行

---

# 16. Claude CLI 开发规范（重要）

Claude CLI 开发时：

---

## 必须遵守

### 使用：

- TypeScript
- async/await
- 函数组件
- hooks
- 模块化结构

---

## 禁止：

- 超长单文件
- 重复代码
- 复杂设计模式
- 提前微服务化
- 提前数据库优化

---

# 17. 开发阶段规划

# 第一阶段（最重要）

目标：

实现：

```
录音 → Whisper → DeepSeek → 展示结果
```

这是 MVP 核心。

---

# 第二阶段

增加：

- 历史记录
- 导出功能
- UI 优化

---

# 第三阶段

增加：

- 用户系统
- 云同步
- 实时识别
- AI 问答

---

# 18. 推荐部署架构

# MVP 推荐

推荐：

```
本地运行
```

即：

- Next.js 本地
- Python 本地
- Whisper 本地
- DeepSeek 云 API

---

#