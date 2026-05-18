# 14_API 测试规范（API Testing Specification）

# 录音转文字与 AI 总结 Web 项目

# API 测试规范（API Testing Specification）

> 面向对象：开发新手 / Claude CLI / Cursor AI
> 
> 
> 项目阶段：MVP
> 
> 文档目标：规范 API 测试流程，提高 Debug 成功率
> 

---

# 1. 文档目标

本测试规范用于：

- 统一 API 测试方式
- 提高 Claude Debug 成功率
- 降低接口联调问题
- 降低 JSON 错误
- 提高 Whisper 稳定性

核心原则：

```
先单独测试 API
再测试前端
```

不要：

```
前后端一起 Debug
```

---

# 2. 当前 MVP API 列表

当前固定：

| API | 作用 |
| --- | --- |
| POST /api/transcribe | Whisper 转写 |
| POST /api/summarize | DeepSeek 总结 |

---

# 3. 当前固定技术方案

| 模块 | 固定方案 |
| --- | --- |
| API | Next.js Route Handler |
| Language | TypeScript |
| Response | JSON |
| Whisper | local whisper |
| Python 通信 | spawn |
| Summary AI | deepseek-v4-pro |

---

# 4. 当前阶段禁止事项（重要）

Claude 禁止：

- GraphQL
- tRPC
- FastAPI
- 微服务
- WebSocket
- SSE
- gRPC

---

# 5. API 测试核心原则（非常重要）

# 原则 1：每个 API 独立测试

正确：

```
先测 /api/transcribe
```

再测：

```
/api/summarize
```

---

# 原则 2：先测试成功路径

不要先测异常。

先确保：

```
正常流程可运行
```

---

# 原则 3：必须打印日志

Claude Debug 必须：

```
看日志
```

---

# 原则 4：必须检查原始 JSON

必须：

```
打印原始 response
```

---

# 6. 推荐测试工具

当前 MVP 推荐：

| 工具 | 推荐 |
| --- | --- |
| Postman | 推荐 |
| Bruno | 推荐 |
| curl | 推荐 |
| 浏览器 DevTools | 推荐 |

---

# 7. 当前 API 标准返回结构（重要）

# 7.1 成功返回

必须：

```json
{
  "success": true,
  "data": {}
}
```

---

# 7.2 失败返回

必须：

```json
{
  "success": false,
  "error": "错误信息"
}
```

---

# 7.3 当前禁止

禁止：

```
返回 HTML
```

必须：

```
JSON
```

---

# 8. /api/transcribe 测试规范（核心）

# 8.1 API 作用

负责：

```
audio → transcript
```

---

# 8.2 请求方式

固定：

```
POST
```

---

# 8.3 Content-Type

固定：

```
multipart/form-data
```

---

# 8.4 请求参数

| 字段 | 类型 |
| --- | --- |
| file | audio file |

---

# 8.5 推荐测试文件

推荐：

```
test.webm
```

---

# 8.6 成功返回示例

```json
{
  "success": true,
  "data": {
    "transcript": "你好，这是测试"
  }
}
```

---

# 8.7 失败返回示例

```json
{
  "success": false,
  "error": "Whisper 转写失败"
}
```

---

# 9. /api/transcribe Debug 顺序（重要）

必须按以下顺序：

---

## Step 1

检查 uploads 是否生成文件。

---

## Step 2

手动运行：

```powershell
python whisper_transcribe.py test.webm
```

---

## Step 3

检查 spawn stdout。

---

## Step 4

检查 stderr。

---

## Step 5

检查 JSON.parse。

---

## Step 6

检查 UTF-8。

---

# 10. /api/summarize 测试规范（核心）

# 10.1 API 作用

负责：

```
transcript → summary
```

---

# 10.2 请求方式

固定：

```
POST
```

---

# 10.3 Content-Type

固定：

```
application/json
```

---

# 10.4 请求 Body

```json
{
  "transcript": "会议内容..."
}
```

---

# 10.5 成功返回示例

```json
{
  "success": true,
  "data": {
    "summary": "会议主要讨论...",
    "highlights": [],
    "todos": [],
    "nextActions": []
  }
}
```

---

# 10.6 失败返回示例

```json
{
  "success": false,
  "error": "DeepSeek API 调用失败"
}
```

---

# 11. /api/summarize Debug 顺序（重要）

必须按以下顺序：

---

## Step 1

检查 transcript 是否为空。

---

## Step 2

检查 API Key。

---

## Step 3

检查 DeepSeek model。

---

## Step 4

检查 Prompt。

---

## Step 5

打印原始 AI 返回。

---

## Step 6

检查 JSON.parse。

---

# 12. 推荐日志规范（重要）

# 12.1 推荐日志标签

推荐：

```
[API]
[UPLOAD]
[TRANSCRIBE]
[SUMMARY]
[PYTHON]
[DEEPSEEK]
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

不要：

```
日志爆炸
```

---

# 13. JSON.parse 测试规范（高频问题）

# 13.1 必须打印原始 response

例如：

```tsx
console.log(rawResponse)
```

---

# 13.2 常见问题

| 错误 | 原因 |
| --- | --- |
| Unexpected token | 非 JSON |
| Empty response | Python 崩溃 |
| undefined | AI 返回异常 |

---

# 13.3 推荐 try/catch

必须：

```tsx
try {
  JSON.parse(...)
} catch (error) {

}
```

---

# 14. Windows 测试规范（重要）

# 14.1 路径

必须：

```tsx
path.join()
```

---

# 14.2 UTF-8

必须：

```
UTF-8
```

---

# 14.3 Python

必须确认：

```bash
python --version
```

---

# 14.4 ffmpeg

必须确认：

```bash
ffmpeg -version
```

---

# 15. 推荐 API 测试顺序（重要）

推荐：

---

## Step 1

测试：

```
/api/transcribe
```

---

## Step 2

确认 transcript 正确。

---

## Step 3

测试：

```
/api/summarize
```

---

## Step 4

确认 summary 正确。

---

## Step 5

最后联调前端。

---

# 16. 当前阶段禁止事项（重要）

当前 MVP 禁止：

- 自动化测试框架
- E2E 测试
- 压力测试
- 性能测试
- 分布式测试

---

# 17. 当前 MVP 真正目标（最终版）

当前真正目标：

```
上传音频
  ↓
Whisper transcript
  ↓
DeepSeek summary
  ↓
JSON 正确返回
```

稳定运行。

---

```
请根据《API 测试规范》
Debug 当前 /api/transcribe。

当前现象：

- 上传成功
- Python 已启动
- JSON.parse 失败

要求：

- 不要重构架构
- 先分析 stdout/stderr
- 输出 Debug 步骤
- 输出完整修改代码
```

---

#