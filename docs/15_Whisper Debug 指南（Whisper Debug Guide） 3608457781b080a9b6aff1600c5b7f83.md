# 15_Whisper Debug 指南（Whisper Debug Guide）

# 录音转文字与 AI 总结 Web 项目

# Whisper Debug 指南（Whisper Debug Guide）

> 面向对象：开发新手 / Claude CLI / Windows 环境
> 
> 
> 项目阶段：MVP
> 
> 文档目标：规范 Whisper 排错流程，提高转写稳定性
> 

---

# 1. 文档目标

本 Debug 指南用于：

- 提高 Whisper 稳定性
- 降低 Windows 问题
- 提高 Claude Debug 成功率
- 规范转写排错流程
- 降低 Python 环境错误

核心原则：

```
先让 Whisper 单独跑通
```

再：

```
接入 Next.js
```

---

# 2. 当前固定 Whisper 方案（重要）

当前固定：

| 模块 | 固定方案 |
| --- | --- |
| Whisper | openai-whisper |
| Model | small |
| Python | 本地 Python |
| OS | Windows |
| 音频输入 | webm |
| Python 通信 | spawn |

---

# 3. 当前固定 Whisper 环境（重要）

当前环境：

```
E:\\whisper
```

并且：

```
Whisper 已安装完成
```

Claude 禁止：

- 重新安装 whisper
- 自动 pip install
- 重建 venv
- 自动升级环境

---

# 4. 当前固定 Whisper 启动方式（重要）

固定：

```powershell
cd E:\whisper
.\venv\Scripts\Activate.ps1
python whisper_cn.py
```

---

# 5. 当前 MVP 核心链路（重要）

当前真正链路：

```
audio
  ↓
Python
  ↓
Whisper small
  ↓
transcript
  ↓
JSON
```

Debug 必须逐层检查。

---

# 6. Whisper Debug 核心原则（非常重要）

# 原则 1：先单独运行 Python

必须先运行：

```powershell
python whisper_transcribe.py test.webm
```

不要先 Debug Next.js。

---

# 原则 2：先检查 stdout

必须：

```
先看输出
```

不要先改代码。

---

# 原则 3：不要先重构

禁止：

- FastAPI
- Docker
- WebSocket
- 微服务

---

# 原则 4：先检查音频文件

很多问题：

```
不是 Whisper 问题
```

而是：

```
音频文件问题
```

---

# 7. Whisper Debug 标准顺序（重要）

必须按以下顺序。

---

# Step 1：检查 Python 是否正常

检查：

```bash
python --version
```

---

# Step 2：检查 ffmpeg（重要）

检查：

```bash
ffmpeg -version
```

---

# 常见问题

| 错误 | 原因 |
| --- | --- |
| ffmpeg not found | 未安装 ffmpeg |
| 无法解码音频 | ffmpeg PATH 错误 |

---

# Step 3：检查 whisper import

检查：

```python
import whisper
```

---

# 常见问题

| 错误 | 原因 |
| --- | --- |
| ModuleNotFoundError | venv 未激活 |
| ImportError | Python 环境错误 |

---

# Step 4：检查 model 加载（重要）

固定：

```python
whisper.load_model(\"small\")
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| 加载很慢 | 正常现象 |
| 卡死 | CPU 性能低 |
| 下载失败 | 网络问题 |

---

# 重要说明

第一次加载：

```
10~60 秒
```

可能是正常现象。

---

# Step 5：检查音频文件（关键）

必须检查：

- 文件存在
- 文件非空
- 文件格式正确

---

# 推荐测试格式

推荐：

```
webm
wav
mp3
```

---

# 检查方法

例如：

```python
os.path.exists(audio_path)
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| 文件不存在 | path 错误 |
| transcript 空 | 音频损坏 |
| 无声音 | 录音失败 |

---

# Step 6：检查 transcribe 参数（重要）

推荐固定：

```python
model.transcribe(
  audio_path,
  language=\"zh\",
  fp16=False
)
```

---

# 为什么 language="zh"

否则：

```
可能识别成英文
```

---

# 为什么 fp16=False

Windows CPU 更稳定。

---

# Step 7：检查 transcript 输出

必须打印：

```python
print(result[\"text\"])
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| transcript 空 | 音频问题 |
| 中文乱码 | UTF-8 问题 |
| 内容错误 | 音频质量差 |

---

# Step 8：检查 JSON 输出（重要）

必须：

```python
json.dumps(..., ensure_ascii=False)
```

---

# 常见问题

| 问题 | 原因 |
| --- | --- |
| \u4f60\u597d | ensure_ascii 未关闭 |
| JSON.parse 失败 | stdout 混入日志 |

---

# 8. stdout / stderr Debug（高频问题）

# 8.1 stdout 只能输出 JSON

必须：

```
stdout 只能输出 JSON
```

---

# 8.2 Debug 日志必须 stderr

例如：

```python
print(\"debug\", file=sys.stderr)
```

---

# 8.3 当前高发错误

错误：

```
JSON.parse Unexpected token
```

通常原因：

```
stdout 混入日志
```

---

# 9. Windows Debug 专项（重要）

# 9.1 路径问题高发

必须：

```python
os.path.join()
```

---

# 9.2 禁止硬编码

禁止：

```python
E:\\\\test\\\\abc
```

---

# 9.3 UTF-8 必须统一

必须：

```
UTF-8
```

---

# 10. spawn Debug 专项（重要）

# 10.1 当前固定方案

固定：

```
child_process.spawn
```

---

# 10.2 当前禁止

禁止：

- exec
- FastAPI
- Flask

---

# 10.3 推荐监听

必须监听：

```
stdout
stderr
close
```

---

# 11. Whisper 性能问题（重要）

# 11.1 small 模型特点

特点：

| 项目 | 情况 |
| --- | --- |
| 准确率 | 较高 |
| CPU 占用 | 较高 |
| 速度 | 中等 |

---

# 11.2 当前 MVP 不优化

当前不要：

- GPU 优化
- CUDA
- TensorRT
- 多线程

---

# 12. 推荐日志规范

# 12.1 推荐日志标签

推荐：

```
[WHISPER]
[TRANSCRIBE]
[STDOUT]
[STDERR]
[ERROR]
```

---

# 12.2 当前原则

日志：

```
少而关键
```

---

# 13. 推荐 Debug 流程（最终版）

推荐：

```
检查 Python
  ↓
检查 ffmpeg
  ↓
检查 import whisper
  ↓
检查 model
  ↓
检查 audio
  ↓
检查 transcript
  ↓
检查 JSON
  ↓
再接入 Next.js
```

---

```
请根据《Whisper Debug 指南》
Debug 当前 Whisper 问题。

当前现象：

- Python 已启动
- Whisper 无输出
- transcript 为空

要求：

- 不要重构架构
- 不要引入 FastAPI
- 先分析 stdout/stderr
- 输出 Debug 步骤
- 输出修改后的完整代码
```

---

# 

---