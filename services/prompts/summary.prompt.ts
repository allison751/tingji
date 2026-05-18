/**
 * 构建 DeepSeek 总结 Prompt
 * 核心原则: 简短、结构化、JSON 优先
 */
export function buildSummaryPrompt(transcript: string): string {
  return `你是一个专业的中文会议记录整理助手。

请根据以下 transcript 内容：

1. 生成简洁摘要
2. 提取核心重点
3. 提取待办事项
4. 提供下一步建议

要求：

- 使用简体中文
- 不要输出 Markdown
- 不要解释
- 必须返回 JSON
- highlights 最多 5 条
- todos 最多 5 条
- nextActions 最多 5 条

JSON 格式：

{
  "summary": "",
  "highlights": [],
  "todos": [],
  "nextActions": []
}

Transcript:
${transcript}`;
}
