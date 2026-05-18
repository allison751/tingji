# 03_Whisper 模块详细设计（Whisper Module Design）

# 录音转文字与 AI 总结 Web 项目

# Whisper 模块详细设计（Whisper Module Design）

> 面向对象：Claude CLI / 开发新手
> 
> 
> 模块目标：实现稳定的本地 Whisper 语音转写能力
> 
> 当前系统：Windows + 本地 Python + 本地 Whisper
> 

---

# 1. 模块目标

Whisper 模块负责：

```
音频文件
   ↓
Whisper 转写
   ↓
返回 transcript 文本
```

模块核心目标：

- 本地运行
- 稳定转写
- 中文支持
- 易于 Claude 开发
- 不重新安装环境
- 可被 Next.js 调用

---

# 2. 当前本地环境（重要）

用户电脑已经安装完成：

- Python
- FFmpeg
- openai-whisper

Whisper 已测试通过。

---

# 2.1 当前目录

```
E:\whisper
```

---

# 2.2 当前虚拟环境

```
E:\whisper\venv
```

---

# 2.3 已验证命令

```powershell
cd E:\whisper
.\venv\Scripts\Activate.ps1
python whisper_cn.py
```

说明：

当前环境已经可用。

Claude 开发时：

## 禁止：

- pip install whisper
- 重新安装 ffmpeg
- 重建虚拟环境
- 修改已有 Python 环境

---

# 3. 模块整体架构

# 3.1 数据流

```
浏览器录音
    ↓
上传音频文件
    ↓
Next.js API
    ↓
调用 Python Whisper
    ↓
Whisper 转写
    ↓
输出 transcript
    ↓
返回前端
```

---

# 3.2 推荐架构（MVP）

推荐：

```
Node.js
  ↓
child_process
  ↓
Python 脚本
  ↓
Whisper
```

---

# 4. 模块目录结构

---

推荐结构：

```
/project-root
  /python
    whisper_transcribe.py

  /uploads

  /app
    /api
      /transcribe
        route.ts
```

---

# 5. 音频上传设计

# 5.1 浏览器录音

使用：

```
MediaRecorder API
```

---

# 5.2 推荐音频格式

推荐：

```
webm
```

原因：

- 浏览器默认支持
- 文件小
- Whisper 可识别

---

# 5.3 上传流程

```
录音完成
   ↓
生成 Blob
   ↓
FormData
   ↓
POST /api/transcribe
```

---

# 5.4 上传字段

推荐：

```
file
```

示例：

```tsx
formData.append('file', audioBlob)
```

---

# 6. Next.js 转写 API 设计

# 6.1 API 路径

```
POST /api/transcribe
```

---

# 6.2 API 职责

负责：

- 接收音频
- 保存临时文件
- 调用 Python Whisper
- 获取 transcript
- 返回 JSON
- 删除临时文件

---

# 6.3 API 数据流

```
Frontend
   ↓
route.ts
   ↓
保存 uploads/audio.webm
   ↓
spawn Python
   ↓
whisper_transcribe.py
   ↓
stdout transcript
   ↓
JSON response
```

---

# 7. Python Whisper 脚本设计

# 7.1 文件路径

推荐：

```
/python/whisper_transcribe.py
```

---

# 7.2 Whisper 核心要求

必须使用：

```python
import whisper
```

禁止：

- OpenAI 云端 Whisper API
- 重新安装 whisper
- transformers 替代方案

---

# 7.3 推荐模型

MVP 推荐：

```python
small
```

---

# 7.5 Whisper 脚本职责

---

负责：

- 接收音频路径
- 加载 whisper model
- 执行 transcribe
- 输出 JSON

---

# 7.6 推荐脚本结构

```
读取 argv
   ↓
检查文件
   ↓
load_model
   ↓
transcribe
   ↓
输出 JSON
```

---

# 7.7 推荐参数

推荐：

```python
language='zh'
fp16=False
```

---

# 7.8 为什么 fp16=False

原因：

Windows CPU 环境更稳定。

避免：

```
FP16 is not supported on CPU
```

错误。

---

# 8. Python 输出规范

# 8.1 必须输出 JSON

推荐：

```json
{
  "success": true,
  "text": "转写内容"
}
```

---

# 8.2 错误输出

推荐：

```json
{
  "success": false,
  "error": "错误信息"
}
```

---

# 9. Node.js 调用设计

---

# 9.1 推荐方式

使用：

```tsx
child_process.spawn
```

---

# 9.3 推荐调用流程

---

```
route.ts
   ↓
spawn python
   ↓
监听 stdout
   ↓
获取 transcript
   ↓
返回 response
```

---

# 10. Windows 路径处理（非常重要）

# 10.1 必须注意

当前系统：

```
Windows
```

因此：

Claude 生成代码时必须：

- 处理反斜杠
- 避免路径转义错误
- 使用 path.join

---

# 10.2 推荐路径方式

推荐：

```tsx
path.join(process.cwd(), 'uploads')
```

禁止：

```tsx
'E:\\uploads\\test.webm'
```

硬编码。

---

# 11. 中文编码问题（重要）

# 11.1 Python 输出编码

必须：

```python
ensure_ascii=False
```

否则中文会乱码。

---

# 11.2 Node.js 接收编码

必须：

```tsx
stdout.setEncoding('utf-8')
```

---

# 12. 文件生命周期设计

# 12.1 临时文件流程

```
上传音频
   ↓
保存 uploads
   ↓
Whisper 转写
   ↓
读取 transcript
   ↓
删除音频文件
```

---

# 12.2 为什么必须删除

否则：

- 磁盘会越来越大
- 容易积累垃圾文件

---

# 13. 错误处理设计

# 13.1 Whisper 错误

必须处理：

| 错误 | 说明 |
| --- | --- |
| 文件不存在 | 上传失败 |
| 模型加载失败 | whisper 错误 |
| 音频损坏 | 文件问题 |
| 转写失败 | 未知错误 |

---

# 13.2 Node.js 错误

必须处理：

| 错误 | 说明 |
| --- | --- |
| Python 未启动 | 环境错误 |
| stdout 为空 | 转写失败 |
| JSON parse 失败 | Python 输出异常 |

---

# 14. 日志设计

# 14.1 开发阶段必须打印

推荐日志：

```
[UPLOAD]
[WHISPER]
[PYTHON]
[TRANSCRIBE]
[ERROR]
```

---

# 14.2 为什么日志重要

Claude Debug 时非常依赖日志。

---

# 15. 性能优化设计

# 15.1 Whisper 最大问题

首次加载模型很慢。

---

# 15.2 MVP 阶段允许

允许：

```
首次加载较慢
```

不要过早优化。

---

# 15.3 后续优化方案

未来可优化：

- Python 常驻服务
- FastAPI
- 模型缓存
- GPU 加速

---

# 16. 安全设计

# 16.1 文件大小限制

建议：

```
最大 50MB
```

---

# 16.2 上传格式限制

允许：

- webm
- wav
- mp3

---

# 16.3 禁止执行任意文件

必须：

- 不执行用户上传内容
- 不拼接 shell 指令

---

# 17. 推荐 API 返回结构

# 17.1 成功返回

```json
{
  "success": true,
  "transcript": "你好，这是测试内容"
}
```

---

# 17.2 失败返回

```json
{
  "success": false,
  "error": "Whisper 转写失败"
}
```

---

# 18. 推荐开发顺序（非常重要）

# Step 1

单独测试 Python whisper。

目标：

```
python whisper_transcribe.py test.webm
```

输出 transcript。

---

# Step 2

Next.js 上传文件。

目标：

```
uploads/test.webm
```

成功生成。

---

# Step 3

Node.js 调用 Python。

目标：

```
spawn 成功
```

---

# Step 4

完整 API 跑通。

目标：

```
POST /api/transcribe
```

返回 transcript。

---

# Step 5

接入 DeepSeek。

---

# 19. Claude CLI 开发要求（重点）

Claude 生成 Whisper 模块代码时：

---

## 必须：

- 使用 TypeScript
- 使用 async/await
- 使用 spawn
- 使用 JSON 输出
- 使用 UTF-8
- 使用 path.join

---

## 禁止：

- 重装 whisper
- 使用 Docker
- 使用 Linux 指令
- 强依赖 GPU
- 复杂 Python Server
- 微服务化

---

# 20. 当前阶段核心目标（重要）

当前真正的目标不是：

- 做漂亮 UI
- 做复杂架构
- 做数据库

而是：

```
稳定完成：
录音 → Whisper → transcript
```

这是整个 AI 产品最核心的能力。

---

#