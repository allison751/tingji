"""
Whisper 语音转文字脚本
用法: python whisper_transcribe.py <audio_file_path>
输出: 纯 JSON (stdout), 日志 (stderr)
"""

import json
import os
import sys

import whisper

# 强制 UTF-8 输出（Windows 兼容）
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


def log(msg: str) -> None:
    """输出到 stderr，避免污染 stdout JSON"""
    sys.stderr.write(f"[WHISPER] {msg}\n")
    sys.stderr.flush()


def output_json(data: dict) -> None:
    """输出 JSON 到 stdout（确保 UTF-8）"""
    sys.stdout.write(json.dumps(data, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main() -> None:
    if len(sys.argv) < 2:
        output_json({"success": False, "error": "缺少音频文件路径参数"})
        sys.exit(1)

    audio_path = sys.argv[1]

    # 检查文件是否存在
    if not os.path.exists(audio_path):
        output_json({"success": False, "error": f"音频文件不存在: {audio_path}"})
        sys.exit(1)

    # 检查文件大小
    file_size = os.path.getsize(audio_path)
    if file_size == 0:
        output_json({"success": False, "error": "音频文件为空"})
        sys.exit(1)

    log(f"音频文件: {audio_path} ({file_size} bytes)")

    try:
        # 加载 Whisper small 模型
        log("正在加载 Whisper small 模型...")
        model = whisper.load_model("small")
        log("模型加载完成")

        # 执行转写
        log("开始转写...")
        result = model.transcribe(
            audio_path,
            language="zh",
            fp16=False,
        )
        log("转写完成")

        transcript = result["text"].strip()

        if not transcript:
            output_json({"success": False, "error": "转写结果为空，请检查音频内容"})
            sys.exit(1)

        log(f"转写文本长度: {len(transcript)} 字符")
        output_json({"success": True, "transcript": transcript})

    except Exception as e:
        log(f"转写异常: {str(e)}")
        output_json({"success": False, "error": f"Whisper 转写失败: {str(e)}"})
        sys.exit(1)


if __name__ == "__main__":
    main()
