/**
 * 构建 DeepSeek 总结 Prompt
 * 支持多说话人会议记录分析
 */
export function buildSummaryPrompt(transcript: string): string {
  const hasSpeakers = /\[Speaker \d+\]:/.test(transcript);

  if (hasSpeakers) {
    return buildMultiSpeakerPrompt(transcript);
  }
  return buildSingleSpeakerPrompt(transcript);
}

function buildMultiSpeakerPrompt(transcript: string): string {
  return `你是一个专业的 AI 会议记录分析助手。以下是包含多个说话人的会议转录文本。

请根据转录内容完成以下分析：

1. **会议摘要**：用 2-4 句话概括会议核心内容
2. **各说话人观点**：列出每位说话人的主要观点和贡献
3. **核心重点**：提取最重要的讨论要点（最多 5 条）
4. **待办事项**：列出需要执行的行动项（最多 5 条）
5. **决策与结论**：会议达成的决定或结论
6. **下一步建议**：后续应跟进的行动

要求：
- 使用简体中文
- 不要输出 Markdown 以外的格式
- 不要添加解释性文字
- 说话人分析应基于转录内容，不编造信息

必须返回以下 JSON 格式：

{
  "summary": "会议摘要文本",
  "speakerInsights": {
    "Speaker 1": "说话人A的主要观点和贡献",
    "Speaker 2": "说话人B的主要观点和贡献"
  },
  "highlights": ["重点1", "重点2"],
  "todos": ["待办1", "待办2"],
  "decisions": ["决定1"],
  "nextActions": ["下一步1"]
}

转录内容：
${transcript}`;
}

function buildSingleSpeakerPrompt(transcript: string): string {
  return `你是一个专业的会议记录整理助手。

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
