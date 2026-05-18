# 09_Next.js 与 Python 通信规范（Next.js ↔ Python Communication Guide）

# 录音转文字与 AI 总结 Web 项目

# Next.js 与 Python 通信规范（Next.js ↔ Python Communication Guide）

> 面向对象：Claude CLI / 开发新手
> 
> 
> 项目阶段：MVP
> 
> 文档目标：规范 Next.js 调用 Whisper Python 模块方式
> 

---

# 1. 文档目标

本规范用于：

- 统一 Node.js 与 Python 通信方式
- 降低 Windows 环境错误
- 提高 Whisper 稳定性
- 降低 Claude 生成错误
- 统一 JSON 通信格式

核心原则：

> 当前 MVP 使用：
> 

```
Next.js
   ↓
spawn Python
   ↓
Whisper small
```

这是当前最稳定方案。

---

# 2. 当前固定技术方案

| 模块 | 固定方案 |
| --- | --- |
| Frontend | Next.js App Router |
| Backend | Next.js API Routes |
| Python 调用 | child_process.spawn |
| Whisper | openai-whisper local |
| Whisper Model | small |
| 操作系统 | Windows |

---

# 3. 当前 Whisper 环境（重要）

当前环境已经安装完成：

```
E:\whisper
```

并且：

```
Whisper 已可正常运行
```

测试命令：

```powershell
cd E:\whisper
.\venv\Scripts\Activate.ps1
python whisper_cn.py
```

Claude 禁止：

- 重新安装 Whisper
- pip install whisper
- 重建 venv
- Docker 化

---

# 4. 当前固定通信架构（非常重要）

固定架构：

```
Frontend
   ↓
POST /api/transcribe
   ↓
route.ts
   ↓
spawn Python
   ↓
whisper_transcribe.py
   ↓
stdout JSON
   ↓
Next.js JSON Response
```

---

# 5. 为什么使用 spawn（重要）

当前 MVP 推荐：

```
child_process.spawn
```

原因：

- Windows 兼容性更好
- 实时 stdout
- 更稳定
- 更适合 Whisper

---

# 6. 禁止使用 exec（重要）

禁止：

```tsx
exec()
```

原因：

- Buffer 容易爆
- 中文编码问题更多
- 长文本容易失败

---

# 7. 推荐目录结构

Claude 必须使用：

```
/app/api/transcribe/route.ts

/python
  whisper_transcribe.py

/uploads
```

---

# 8. 当前固定 Python 文件（重要）

Claude 必须生成：

```
/python/whisper_transcribe.py
```

---

# 9. Whisper Python 模块规范

# 9.1 必须直接使用

Claude 必须：

```python
import whisper
```

---

# 9.2 固定模型（重要）

必须：

```python
whisper.load_model("small")
```

禁止：

- base
- medium
- 自动切换模型

---

# 9.3 推荐 Python 结构

推荐：

```
读取参数
   ↓
加载 Whisper
   ↓
transcribe
   ↓
输出 JSON
```

---

# 10. Python 参数传递规范

# 10.1 推荐方式

Node.js：

```
spawn python
```

传递：

```
音频文件路径
```

---

# 10.2 推荐示例

例如：

```
python whisper_transcribe.py audio.webm
```

---

# 10.3 当前不要做

不要：

- stdin 音频流
- socket
- gRPC
- FastAPI

---

# 11. Python 输出规范（非常重要）

# 11.1 必须输出 JSON

Python 必须：

```python
print(json.dumps(...))
```

---

# 11.2 禁止输出日志污染 stdout

禁止：

```python
print("debug")
```

输出到 stdout。

---

# 11.3 为什么重要

因为：

```
stdout 会被 Next.js parse JSON
```

如果混入日志：

```
JSON parse 会失败
```

---

# 12. 推荐 Python 输出结构

# 12.1 成功输出

```json
{
  "success": true,
  "transcript": "你好，这是测试"
}
```

---

# 12.2 失败输出

```json
{
  "success": false,
  "error": "Whisper 转写失败"
}
```

---

# 13. Node.js stdout 处理规范

# 13.1 必须 UTF-8

必须：

```tsx
pythonProcess.stdout.setEncoding('utf-8')
```

---

# 13.2 推荐 stdout 收集方式

推荐：

```
stdout chunks
   ↓
拼接字符串
   ↓
JSON.parse
```

---

# 13.3 stderr 处理

必须监听：

```tsx
pythonProcess.stderr.on(...)
```

---

# 14. Windows 编码规范（重要）

# 14.1 Python JSON 输出

必须：

```python
ensure_ascii=False
```

---

# 14.2 为什么重要

否则中文会变成：

```
\u4f60\u597d
```

---

# 14.3 Node.js 编码

必须：

```tsx
utf-8
```

---

# 15. 文件路径规范（非常重要）

# 15.1 Node.js 路径

必须：

```tsx
path.join()
```

---

# 15.2 禁止硬编码

禁止：

```tsx
E:\\test\\abc
```

---

# 15.3 Python 路径

必须：

```python
os.path
```

或：

```python
pathlib
```

---

# 16. uploads 目录规范

# 16.1 当前固定目录

固定：

```
/uploads
```

---

# 16.2 生命周期

上传文件：

```
上传
  ↓
Whisper 转写
  ↓
删除临时文件
```

---

# 16.3 Claude 必须处理

必须：

- 删除临时文件
- try/finally

---

# 17. 推荐 Node.js 通信流程

推荐：

```
接收文件
   ↓
保存 uploads
   ↓
spawn Python
   ↓
监听 stdout
   ↓
JSON.parse
   ↓
返回 API Response
```

---

# 18. Whisper transcribe 推荐参数

# 18.1 推荐参数

推荐：

```python
model.transcribe(
  audio_path,
  language="zh",
  fp16=False
)
```

---

# 18.2 为什么 fp16=False

Windows CPU 环境更稳定。

---

# 19. Node.js route.ts 职责

route.ts 只负责：

- 接收文件
- spawn Python
- 返回 JSON

不要：

- 写复杂业务
- 写 Prompt
- 写 Summary 逻辑

---

# 20. Python Whisper 模块职责

whisper_transcribe.py 只负责：

```
audio → transcript
```

不要负责：

- DeepSeek
- Prompt
- Summary

---

# 21. 错误处理规范（重要）

# 21.1 Python 必须 try/catch

必须：

```python
try:

except Exception as e:
```

---

# 21.2 Node.js 必须监听 close

必须：

```tsx
pythonProcess.on('close')
```

---

# 21.3 JSON Parse 必须 try/catch

必须：

```tsx
try {
  JSON.parse(...)
} catch (error) {

}
```

---

# 22. 推荐日志规范

# 22.1 Node.js 日志

推荐：

```
[UPLOAD]
[PYTHON]
[WHISPER]
[STDOUT]
[STDERR]
```

---

# 22.2 Python Debug 日志

推荐输出到：

```
stderr
```

不要 stdout。

---

# 23. Claude Debug 顺序（非常重要）

出现问题时：

Claude 必须按以下顺序 Debug。

---

# Debug 1

检查 uploads 是否生成文件。

---

# Debug 2

手动运行：

```powershell
python whisper_transcribe.py
```

---

# Debug 3

检查 Python stdout。

---

# Debug 4

检查 JSON.parse。

---

# Debug 5

检查 UTF-8 编码。

---

# Debug 6

检查 Windows 路径。

---

# 24. 当前阶段禁止事项（重要）

当前 MVP 阶段禁止：

- FastAPI
- Flask
- Docker
- WebSocket
- gRPC
- Redis Queue
- RabbitMQ
- 微服务
- Kubernetes

---

# 25. 当前 MVP 真正目标（最终版）

当前真正目标：

```
webm 文件
   ↓
spawn Python
   ↓
Whisper small
   ↓
transcript JSON
```

稳定运行。

---

# 

---