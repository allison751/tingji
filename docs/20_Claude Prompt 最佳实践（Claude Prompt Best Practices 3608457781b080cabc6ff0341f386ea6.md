# 20_Claude Prompt 最佳实践（Claude Prompt Best Practices）

# 录音转文字与 AI 总结 Web 项目

# Claude Prompt 最佳实践（Claude Prompt Best Practices）

> 面向对象：开发新手 / Claude CLI / Cursor AI
> 
> 
> 项目阶段：MVP
> 
> 文档目标：规范 Claude Prompt 编写，提高生成代码的稳定性与可维护性
> 

> **重要约束**：本项目所有生成文件及下载的依赖必须放在项目根目录及其子目录中，**不能放在 C 盘根目录或系统盘任意路径**。
> 

---

# 1. 文档目标

本规范用于：

- 提高 Claude 输出质量
- 降低 AI 幻觉
- 降低架构漂移
- 规范文件路径与目录使用
- 保证项目本地可完全自包含

核心原则：

```
生成的代码、依赖、日志、临时文件，全部放在项目目录
```

不要：

```
放在 C:\ 或系统默认路径
```

---

# 2. Claude Prompt 编写总原则

1. **一次只做一个模块**

```
先生成 /api/transcribe，再生成 /api/summarize
```

1. **明确输出完整代码**

```
输出完整代码，不要省略
```

1. **明确输出完整文件路径**

```
例如 /services/deepseek.service.ts
```

1. **禁止修改架构**

```
不要重构目录，不要新增复杂分层
```

1. **禁止引入新框架**

```
只使用 TypeScript、Next.js、Tailwind、Python Whisper
```

1. **路径规范**

```
所有路径都必须基于项目目录，例如 ./python/whisper_transcribe.py
```

---

# 3. 文件与依赖放置规范

1. **Python 模块及虚拟环境**

```
放在项目根目录，例如 project-root/venv
不要放 C:\venv
```

1. **Node.js 依赖**

```
node_modules 必须在项目根目录下
```

1. **临时上传文件**

```
放在 project-root/uploads
```

1. **日志文件**

```
放在 project-root/logs
```

1. **下载的模型文件**
- Whisper 模型自动下载到 `project-root/python/models` 或 venv 子目录
- 不得放在 C:\Users\username\AppData 等系统路径

---

# 4. Claude Prompt 写作模板

### 4.1 API 模块 Prompt 模板

```
请根据《API 接口详细文档》实现 POST /api/transcribe。

要求：
- 使用 TypeScript
- 输出完整代码
- 输出完整文件路径，例如 /app/api/transcribe/route.ts
- Python 使用 import whisper
- 使用 whisper.load_model("small")
- 所有文件和依赖放在项目目录
- Windows 兼容
- UTF-8
- 输出 JSON，不要 Markdown
- 不要省略代码
- 不要修改目录结构
```

---

### 4.2 Whisper 模块 Prompt 模板

```
请根据《Whisper 模块详细设计》实现 whisper_transcribe.py。

要求：
- 使用 import whisper
- 使用 whisper.load_model("small")
- language="zh"
- fp16=False
- JSON 输出
- ensure_ascii=False
- try/catch 容错
- 所有文件和模型下载路径放在项目目录，例如 ./python/venv、./python/models
- 不要放在 C:\ 或系统盘
- 不要重新安装 whisper
```

---

### 4.3 DeepSeek 模块 Prompt 模板

```
请根据《DeepSeek API 接入文档》实现 deepseek.service.ts。

要求：
- 使用 deepseek-v4-pro
- temperature=0.3
- 返回 JSON
- 添加 JSON.parse 容错
- 添加 fallback
- 输出完整代码
- 输出完整文件路径
- 所有依赖文件必须放在项目目录
- 不要修改目录结构
```

---

### 4.4 React 页面 Prompt 模板

```
请实现首页 UI，包括 Recorder 和 Upload 组件。

要求：
- 使用 Next.js App Router
- 使用 TypeScript
- 使用 TailwindCSS
- 输出完整代码和文件路径，例如 /components/Recorder.tsx
- 所有临时文件放在 project-root/uploads
- 不要放 C:\ 或系统盘
- 不要使用 Redux 或其他状态库
```

---

### 4.5 Debug Prompt 模板

```
请根据《Claude Debug 指南》Debug当前问题。

当前现象：
- Python 已启动
- Whisper 无输出 / transcript 为空
- 或 DeepSeek JSON parse 错误

要求：
- 不要重构架构
- 打印 stdout / stderr
- 检查所有文件和依赖是否在项目目录
- 输出 Debug 步骤
- 输出修改后的完整代码和文件路径
```

---

# 5. 高频注意事项

1. **路径必须相对项目**
    
    ```
    ./python/whisper_transcribe.py
    ./uploads/test.webm
    ./services/deepseek.service.ts
    ```
    
2. **禁止使用系统默认路径**
    - C:\Users\username\AppData
    - C:\temp
    - C:\Program Files
3. **禁止全局安装依赖**
    - Python 模块必须在 venv 内
    - Node.js 模块必须在 node_modules
4. **项目自包含原则**
    - 项目目录即可完整运行
    - 可直接拷贝到其他磁盘，无需修改路径

---

# 6. 开发新手最容易犯的错误

1. 把 Python venv 放在 C 盘 → 导致路径不可控
2. Whisper 模型下载到系统缓存 → 导致部署不可移植
3. Node.js 依赖放在系统盘 → Claude 无法找到
4. 临时上传文件放在 C:\temp → 跨项目不统一
5. Prompt 未约束路径 → Claude 生成文件在 C 盘

---

# 7. Claude CLI 高质量协作策略

```
小模块开发
  ↓
生成代码在项目目录
  ↓
运行
  ↓
Debug
  ↓
确认
  ↓
继续下一个模块
```

---

# 8. 当前 MVP 目标（最终版）

```
所有生成文件、依赖、日志、模型、临时文件全部在 project-root 及其子目录
```

保证：

```
MVP 可移植、可备份、可删除
```

---