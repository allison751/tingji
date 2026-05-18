# 13_前端组件设计文档（Frontend Component Design）

# 录音转文字与 AI 总结 Web 项目

# 前端组件设计文档（Frontend Component Design）

> 面向对象：开发新手 / Claude CLI / Cursor AI
> 
> 
> 项目阶段：MVP
> 
> 文档目标：统一前端组件结构，降低 Claude UI 混乱问题
> 

---

# 1. 文档目标

本组件文档用于：

- 统一前端结构
- 降低组件耦合
- 提高 Claude 输出稳定性
- 提高 UI 可维护性
- 降低新手开发难度

核心原则：

```
组件简单优先
```

不要：

```
一开始做复杂组件体系
```

---

# 2. 当前 MVP 页面结构

当前 MVP 只有：

| 页面 | 作用 |
| --- | --- |
| 首页 | 录音 / 上传 |
| Summary 页面 | 展示 AI 总结 |
| History 页面（可选） | 历史记录 |

---

# 3. 当前固定技术方案

| 模块 | 固定方案 |
| --- | --- |
| Framework | Next.js App Router |
| Language | TypeScript |
| Styling | TailwindCSS |
| State | useState |
| HTTP | fetch |
| Storage | LocalStorage |

---

# 4. 当前阶段禁止事项（重要）

Claude 禁止：

- Redux
- MobX
- Zustand
- 微前端
- 大型 Design System
- 复杂状态管理
- 组件工厂模式

---

# 5. 推荐目录结构（重要）

Claude 必须：

```
app
│
├── page.tsx
├── summary
│   └── page.tsx
│
├── components
│   ├── Recorder
│   ├── Upload
│   ├── Summary
│   ├── Loading
│   ├── Error
│   └── History
```

---

# 6. 当前 MVP 核心组件

当前真正核心组件：

```
Recorder
Upload
Summary
```

先完成这三个。

---

# 7. Recorder 组件设计（核心）

# 7.1 组件职责

Recorder 只负责：

```
录音
```

不要负责：

- 上传
- Summary
- 历史记录

---

# 7.2 推荐组件结构

推荐：

```
Recorder.tsx
```

---

# 7.3 推荐 State

推荐：

```tsx
isRecording
audioBlob
recordingTime
```

---

# 7.4 推荐 UI

推荐：

- 开始录音按钮
- 停止录音按钮
- 录音状态
- 时间显示

---

# 7.5 当前不要做

不要：

- 波形图
- 音频剪辑
- 实时字幕
- 可视化频谱

---

# 8. Upload 组件设计（核心）

# 8.1 组件职责

Upload 只负责：

```
上传音频文件
```

---

# 8.2 推荐组件结构

推荐：

```
Upload.tsx
```

---

# 8.3 推荐功能

支持：

- 文件选择
- 文件拖拽（可选）
- 上传按钮

---

# 8.4 支持格式

支持：

```
webm
wav
mp3
```

---

# 8.5 当前不要做

不要：

- 分片上传
- CDN
- OSS
- 云存储

---

# 9. Summary 组件设计（核心）

# 9.1 组件职责

Summary 只负责：

```
展示 AI 总结
```

---

# 9.2 推荐组件结构

推荐：

```
SummaryCard.tsx
```

---

# 9.3 推荐展示内容

展示：

- summary
- highlights
- todos
- nextActions

---

# 9.4 推荐布局

推荐：

```
Summary
Highlights
Todos
Next Actions
```

卡片式布局。

---

# 10. Loading 组件设计

# 10.1 组件职责

Loading 只负责：

```
加载状态
```

---

# 10.2 推荐 UI

推荐：

- spinner
- “正在处理中...”

---

# 10.3 当前不要做

不要：

- 复杂动画
- Lottie
- 粒子效果

---

# 11. Error 组件设计

# 11.1 组件职责

Error 只负责：

```
显示错误
```

---

# 11.2 推荐结构

推荐：

```
ErrorMessage.tsx
```

---

# 11.3 推荐显示

例如：

```
Whisper 转写失败
```

---

# 12. History 组件设计（可选）

# 12.1 当前阶段

History：

```
不是 MVP 核心
```

---

# 12.2 推荐功能

仅支持：

- 查看记录
- 删除记录

---

# 12.3 当前不要做

不要：

- 搜索
- 标签系统
- 云同步
- 用户系统

---

# 13. 推荐页面结构（重要）

# 13.1 首页结构

推荐：

```
Header
Recorder
Upload
Loading
Error
```

---

# 13.2 Summary 页面结构

推荐：

```
SummaryCard
Highlights
Todos
NextActions
```

---

# 14. State 管理规范（重要）

# 14.1 当前固定方案

固定：

```
useState
```

---

# 14.2 当前不要做

不要：

- Redux
- Zustand
- Context 大系统

---

# 14.3 当前推荐状态

推荐：

```tsx
loading
error
transcript
summary
```

---

# 15. API 调用规范

# 15.1 当前推荐方式

固定：

```
fetch
```

---

# 15.2 当前不要做

不要：

- React Query
- SWR
- GraphQL

---

# 16. TailwindCSS 规范

# 16.1 当前目标风格

推荐：

- 简洁
- 卡片式
- 留白
- 商务风格

---

# 16.2 当前不要做

不要：

- 炫酷动画
- Glassmorphism
- 复杂 UI 系统

---

# 17. 推荐 MVP UI 结构（重要）

推荐：

```
页面居中
最大宽度
卡片布局
```

---

# 18. 推荐页面宽度

推荐：

```
max-w-4xl
```

---

# 19. 推荐 Loading 流程（重要）

推荐：

```
录音
  ↓
上传
  ↓
Whisper 转写
  ↓
DeepSeek 总结
  ↓
展示结果
```

---

# 20. 推荐错误处理（重要）

必须：

```tsx
try/catch
```

---

# 21. 推荐用户提示

推荐：

```
正在转写音频...
正在生成 AI 总结...
```

---

# 22. 当前阶段禁止事项（重要）

当前 MVP 禁止：

- SSR 优化
- SEO 优化
- 国际化
- 多主题
- 暗黑模式系统
- 用户权限系统

---

# 23. 当前 MVP 真正目标（最终版）

当前真正目标：

```
用户点击录音
  ↓
Whisper 转文字
  ↓
DeepSeek 总结
  ↓
页面展示结果
```

稳定完成。

---

```
一个组件
只做一件事
```

---

#