# 21_Windows 环境专项指南（Windows Environment Guide）

# 录音转文字与 AI 总结 Web 项目

# Windows 环境专项指南（Windows Environment Guide）

> 面向对象：开发新手 / Claude CLI / Cursor AI
> 
> 
> 项目阶段：MVP
> 
> 文档目标：确保 Windows 环境下项目可稳定运行，所有依赖和文件都在项目目录内
> 

---

# 1. 文档目标

本指南用于：

- 统一 Windows 本地开发环境
- 避免路径问题和权限问题
- 确保 Python、Whisper、Node.js、FFmpeg 可用
- 确保项目完全自包含
- 降低 Claude 生成错误

核心原则：

```
所有文件、依赖、日志、临时文件、模型必须在项目目录
```

不要：

```
放在 C:\ 或系统默认路径
```

---

# 2. Windows 系统要求

1. **操作系统**
- Windows 10 以上（建议 Windows 11）
- 64 位系统
- PowerShell 可用
1. **权限**
- 项目目录必须有读写权限
- 不要使用系统盘根目录
1. **磁盘分区**
- 项目推荐在 D:\ 或 E:\ 下，例如 `D:\AIWebProject`
- 所有 Python venv、node_modules、uploads、models 都在该目录

---

# 3. Python 环境

1. **版本**

```
Python 3.10+
```

检查：

```powershell
python --version
```

1. **虚拟环境**
- 必须在项目目录创建 venv，例如：

```powershell
cd D:\AIWebProject
python -m venv venv
```

- 激活 venv：

```powershell
.\venv\Scripts\Activate.ps1
```

1. **Whisper 安装**
- 已安装 openai-whisper
- Claude 禁止重新安装或放在系统盘
1. **Whisper 测试**

```powershell
python python\whisper_transcribe.py test.webm
```

---

# 4. Node.js 环境

1. **版本**

```
Node.js 20+
```

检查：

```powershell
node -v
```

1. **依赖安装**

在项目根目录：

```powershell
npm install
```

- node_modules 必须在项目目录

---

# 5. FFmpeg 安装与路径

1. **安装**
- 推荐下载静态 Windows 版本
- 解压到项目目录，例如 `D:\AIWebProject\ffmpeg`
1. **环境变量**
- 可以通过全路径调用 FFmpeg

```powershell
D:\AIWebProject\ffmpeg\bin\ffmpeg.exe -version
```

1. **禁止**
- 放在 C:\Program Files
- 放在系统 PATH

---

# 6. 项目目录路径规范（重要）

1. **项目根目录示例**

```
D:\AIWebProject
│
├── app
├── components
├── services
├── python
├── uploads
├── logs
├── node_modules
├── package.json
└── tsconfig.json
```

1. **Python venv**

```
D:\AIWebProject\venv
```

1. **Whisper 模型**

```
D:\AIWebProject\python\models
```

1. **临时音频上传**

```
D:\AIWebProject\uploads
```

1. **日志文件**

```
D:\AIWebProject\logs
```

---

# 7. 文件权限与安全

- 所有文件必须可读写
- 避免使用系统盘根目录
- 避免在项目外下载依赖或模型

---

# 8. 推荐 Windows PowerShell 使用

1. **激活 Python venv**

```powershell
cd D:\AIWebProject
.\venv\Scripts\Activate.ps1
```

1. **运行 Whisper 测试**

```powershell
python python\whisper_transcribe.py test.webm
```

1. **启动 Next.js**

```powershell
npm run dev
```

1. **访问**

```
http://localhost:3000
```

---

# 9. 常见问题与解决方案

| 问题 | 原因 | 解决 |
| --- | --- | --- |
| Python import whisper 失败 | venv 未激活 | 激活 venv |
| ffmpeg 未找到 | 放在系统 PATH | 使用项目内路径 |
| JSON.parse 错误 | stdout 混入日志 | 确保 Python 输出只包含 JSON |
| 权限不足 | 系统盘权限限制 | 移动项目到 D:\ 或 E:\ |
| Whisper 模型下载失败 | 网络或路径问题 | 指定项目目录下载 |

---

# 10. 高级注意事项

1. **不要在 C:\ 放任何项目相关文件**
2. **临时文件必须在 ./uploads**
3. **日志必须在 ./logs**
4. **Whisper 模型、Python venv、node_modules 都在项目目录**
5. **确保路径兼容 Windows，使用 path.join()**

---

---

# 12. 当前 MVP Windows 目标（最终版）

- 所有文件、依赖、模型、日志、临时文件全部在项目目录
- 项目可直接移动到其他磁盘运行
- Claude 生成的所有路径必须遵守此规范