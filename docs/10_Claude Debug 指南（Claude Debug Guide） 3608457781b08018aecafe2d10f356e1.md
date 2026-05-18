# 10_Claude Debug 指南（Claude Debug Guide）

# 录音转文字与 AI 总结 Web 项目

# Claude Debug 指南（Claude Debug Guide）

> 面向对象：Claude CLI / 开发新手
> 
> 
> 项目阶段：MVP
> 
> 文档目标：规范 Claude Debug 流程，提高 AI 协作开发成功率
> 

---

# 1. 文档目标

本 Debug 指南用于：

- 提高 Claude Debug 成功率
- 降低开发新手排错难度
- 规范错误排查顺序
- 避免 Claude 错误重构
- 降低 Windows 环境问题

核心原则：

> Debug 时：
> 

不要直接重构架构。

先定位问题。

---

# 2. 当前 MVP 核心链路（重要）

当前最核心链路：

```
录音
  ↓
上传
  ↓
spawn Python
  ↓
Whisper small
  ↓
Transcript
  ↓
DeepSeek-v4-pro
  ↓
Summary
```

Debug 必须按链路逐层排查。

---

# 3. Claude Debug 核心原则（非常重要）

# 原则 1：一次只查一个问题

不要同时修改：

- UI
- API
- Whisper
- Prompt

否则无法定位问题。

---

# 原则 2：先看日志

Claude Debug 第一件事：

```
看日志
```

不要先改代码。

---

# 原则 3：不要直接重构

出现错误时：

Claude 禁止：

- 改架构
- 引入新框架
- 大规模重写

---

# 原则 4：优先验证输入输出

每一步都要检查：

```
输入是否正确
输出是否正确
```

---

# 4. 推荐 Debug 顺序（非常重要）

Claude 必须按以下顺序 Debug。

---

# Step 1：检查录音

检查：

```
MediaRecorder
```

是否成功生成：

```
Blob
```

---

# 验证方法

检查：

```tsx
console.log(audioBlob)
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| 无法录音 | 浏览器权限 |
| Blob 为空 | MediaRecorder 状态错误 |
| 没声音 | 麦克风问题 |

---

# Step 2：检查上传

检查：

```
POST /api/transcribe
```

是否成功。

---

# 验证方法

检查：

```
/uploads
```

是否生成文件。

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| 文件为空 | FormData 错误 |
| 上传失败 | API Route 错误 |
| 路径错误 | Windows path 问题 |

---

# Step 3：检查 Python 是否能独立运行（关键）

这是最重要步骤。

---

# 必须先手动测试

Claude 必须先要求运行：

```powershell
cd E:\whisper
.\venv\Scripts\Activate.ps1
python whisper_transcribe.py test.webm
```

---

# 为什么重要

如果 Python 自己都不能运行：

```
Node.js 一定失败
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| import whisper 失败 | venv 未激活 |
| ffmpeg 错误 | ffmpeg 未配置 |
| 文件找不到 | 路径错误 |
| CPU 太慢 | Whisper small 初始化慢 |

---

# Step 4：检查 spawn 是否成功

检查：

```tsx
spawn()
```

是否正常启动 Python。

---

# 必须检查

必须打印：

```
stdout
stderr
close code
```

---

# 推荐日志

```tsx
console.log('[STDOUT]', data)
console.error('[STDERR]', error)
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| Python 无输出 | 路径错误 |
| stderr 报错 | Python 异常 |
| close code 非 0 | Whisper 执行失败 |

---

# Step 5：检查 JSON.parse（重要）

很多问题来自：

```
stdout 不是纯 JSON
```

---

# 必须打印原始 stdout

例如：

```tsx
console.log(rawOutput)
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| JSON.parse 失败 | stdout 混入日志 |
| Unexpected token | 非 JSON 输出 |
| 空字符串 | Python 崩溃 |

---

# Step 6：检查 UTF-8（Windows 高发问题）

必须检查：

```tsx
stdout.setEncoding('utf-8')
```

---

# Python 必须

```python
ensure_ascii=False
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| 中文乱码 | UTF-8 问题 |
| \u4f60\u597d | ensure_ascii 未关闭 |

---

# Step 7：检查 Whisper 输出

检查：

```
transcript
```

是否为空。

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| transcript 空 | 音频损坏 |
| 识别错误 | 音频质量低 |
| 识别英文 | language 未设置 zh |

---

# 推荐参数

```python
language="zh"
fp16=False
```

---

# Step 8：检查 DeepSeek API

检查：

- API Key
- model
- Prompt
- JSON 输出

---

# 必须打印

推荐打印：

```
DeepSeek 原始返回
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| 401 | API Key 错误 |
| JSON 异常 | Prompt 不稳定 |
| 返回空 | transcript 太长 |

---

# Step 9：检查前端渲染

检查：

- summary 是否为空
- highlights 是否数组
- todos 是否数组

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| 页面崩溃 | undefined |
| map 报错 | 非数组 |
| Loading 不消失 | Promise 未结束 |

---

# 5. Whisper Debug 专项（重要）

# 5.1 当前固定 Whisper 方案

固定：

```python
import whisper
model = whisper.load_model("small")
```

---

# 5.2 当前禁止事项

禁止：

- 重新安装 whisper
- 自动下载新模型
- Docker
- GPU 优化

---

# 5.3 Whisper 初始化慢

这是正常现象。

第一次：

```
10~60 秒
```

都有可能。

---

# 5.4 Windows CPU 推荐参数

必须：

```python
fp16=False
```

---

# 6. spawn Debug 专项（重要）

# 6.1 推荐 spawn 结构

必须：

```
spawn python
   ↓
监听 stdout
   ↓
监听 stderr
   ↓
监听 close
```

---

# 6.2 禁止 exec

禁止：

```tsx
exec()
```

---

# 6.3 Windows Python 路径问题

必须检查：

```
python
```

命令是否可执行。

---

# 7. JSON Debug 专项（高频问题）

# 7.1 stdout 必须纯 JSON

Python stdout：

```
只能输出 JSON
```

---

# 7.2 Debug 日志必须 stderr

例如：

```python
print("debug", file=sys.stderr)
```

---

# 7.3 推荐 JSON Parse

必须：

```tsx
try {
  JSON.parse(...)
} catch (error) {

}
```

---

# 8. Windows Debug 专项（重要）

# 8.1 路径问题高发

必须：

```tsx
path.join()
```

---

# 8.2 不要硬编码路径

禁止：

```tsx
E:\\abc\\test
```

---

# 8.3 中文编码问题

必须统一：

```
UTF-8
```

---

# 9. 推荐日志规范

# 9.1 推荐日志标签

推荐：

```
[UPLOAD]
[TRANSCRIBE]
[PYTHON]
[WHISPER]
[DEEPSEEK]
[STDOUT]
[STDERR]
[ERROR]
```

---

# 9.2 Debug 原则

每次只增加少量日志。

不要日志爆炸。

---

# 10. Claude Debug 禁止事项（重要）

Debug 时禁止：

- 改架构
- 换框架
- 引入 Docker
- 改技术栈
- 改模型
- 重写项目

---

# 11. 当前 MVP 真正目标（最终版）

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

# 12. 前阶段最重要 Debug 原则（最终版）

---

Debug 时：

不要：

```
感觉哪里有问题就乱改
```

而应该：

```
逐层验证输入输出
```

---

这是 AI 协作开发成功率最高的方法。