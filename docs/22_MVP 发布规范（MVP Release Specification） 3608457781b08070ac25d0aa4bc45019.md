# 22_MVP 发布规范（MVP Release Specification）

# 录音转文字与 AI 总结 Web 项目

# MVP 发布规范（MVP Release Specification）

> 面向对象：开发新手 / Claude CLI / Cursor AI
> 
> 
> 项目阶段：MVP
> 
> 文档目标：规范项目发布流程，确保发布版本可稳定运行、可移植、完整自包含
> 

---

# 1. 文档目标

本规范用于：

- 统一项目发布流程
- 确保 Windows 环境可直接运行
- 保证所有文件、依赖、模型、临时文件都在项目目录
- 降低部署错误
- 保证发布版本可直接交付或拷贝

核心原则：

```
MVP 发布必须简单、完整、可直接运行
```

不要：

```
发布包含系统盘路径或外部依赖
```

---

# 2. 发布目录结构（核心）

发布目录必须包含：

```
project-root/
│
├── app/
├── components/
├── services/
├── python/
│   └── whisper_transcribe.py
├── uploads/         # 临时上传目录
├── logs/            # 日志目录
├── node_modules/
├── package.json
├── tsconfig.json
├── .env.local       # 配置文件
├── venv/            # Python 虚拟环境
└── ffmpeg/          # FFmpeg 二进制
```

> 所有路径必须相对项目目录，**禁止放在 C:\ 或系统盘根目录**
> 

---

# 3. 发布前检查清单

1. **依赖安装完成**

```powershell
npm install
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

1. **Whisper 模型文件存在**

```
python/models/small
```

1. **FFmpeg 可用**

```powershell
.\ffmpeg\bin\ffmpeg.exe -version
```

1. **上传目录存在**

```powershell
mkdir uploads
```

1. **日志目录存在**

```powershell
mkdir logs
```

1. **.env.local 配置正确**
- 包含 DEEPSEEK_API_KEY

---

# 4. 构建与运行

1. **构建 Next.js 前端**（可选，开发模式可直接运行）

```powershell
npm run build
npm run start
```

1. **开发模式运行**

```powershell
npm run dev
```

1. **Python Whisper 测试**

```powershell
cd python
.\venv\Scripts\Activate.ps1
python whisper_transcribe.py test.webm
```

1. **访问**

```
http://localhost:3000
```

确认：

- 录音功能正常
- 上传文件正常
- Whisper 转写成功
- DeepSeek summary 正确

---

# 5. 发布版本要求（核心）

1. **路径约束**
- 所有文件、依赖、模型、临时文件、日志都在项目目录
- 禁止系统盘根目录
- 使用 `path.join()` 处理 Windows 路径
1. **完整性**
- 前端、Python、Whisper、DeepSeek 服务必须包含
- node_modules、venv、FFmpeg 必须完整
1. **可移植性**
- 发布版本可直接拷贝到其他磁盘或其他 Windows PC
- 无需重新配置环境
1. **JSON 输出规范**
- Whisper transcript
- DeepSeek summary
- API 返回 JSON 必须有效

---

# 6. 测试发布版本

发布前必须逐项测试：

1. **录音功能**
2. **上传功能**
3. **Whisper 转写**
4. **DeepSeek summary**
5. **前端页面显示**
6. **异常处理**（音频异常、网络异常、JSON parse 错误）

> 测试环境必须在 Windows，项目目录全路径在非系统盘
> 

---

# 7. 发布文件打包

1. **压缩项目根目录**
- 例如 `D:\AIWebProject` → `AIWebProject.zip`
- 保证 zip 内部目录完整
1. **禁止只拷贝部分文件**
- node_modules、venv、FFmpeg、python 模块、uploads、logs 都必须包含

---

# 8. 发布版本命名规范

推荐：

```
AIWebProject_MVP_v1.0_Windows.zip
```

包含：

- 项目名称
- 版本号
- 操作系统标识

---

# 9. 发布版本使用说明

1. **解压到任意非系统盘**
2. **进入项目根目录**
3. **激活 Python 虚拟环境**
4. **安装 Node.js 依赖（如需要）**
5. **运行开发或生产模式**

示例：

```powershell
cd D:\AIWebProject
.\venv\Scripts\Activate.ps1
npm run dev
```

---

# 10. 发布版本注意事项

1. 所有生成文件必须在项目目录
2. 禁止依赖系统全局路径或 C 盘临时目录
3. 所有日志、临时上传文件必须在项目目录
4. Whisper 模型必须在 `python/models`
5. FFmpeg 二进制必须在项目目录
6. DEEPSEEK_API_KEY 必须在 `.env.local`

---

---

---