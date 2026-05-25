"""
Whisper 语音转文字脚本
用法: python whisper_transcribe.py <audio_file_path> [language]
输出: 纯 JSON (stdout), 日志 (stderr)
"""

import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import whisper
from zhconv import convert as zh_convert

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


def find_ffmpeg() -> str | None:
    """查找 ffmpeg 可执行文件"""
    # 优先使用项目自带的 ffmpeg
    candidates = [
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "ffmpeg", "bin", "ffmpeg.exe"),
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "ffmpeg", "ffmpeg.exe"),
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "ffmpeg", "bin", "ffmpeg"),
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "ffmpeg", "ffmpeg"),
        "ffmpeg",
        "ffmpeg.exe",
    ]
    for p in candidates:
        p = os.path.normpath(p)
        try:
            subprocess.run([p, "-version"], capture_output=True, check=True)
            return p
        except (FileNotFoundError, subprocess.CalledProcessError):
            continue
    return None


def convert_to_wav(input_path: str) -> str:
    """用 ffmpeg 将音频转换为标准 16kHz mono WAV，确保 Whisper 可正确解码"""
    ffmpeg = find_ffmpeg()
    if not ffmpeg:
        log("未找到 ffmpeg，跳过音频转换")
        return input_path

    tmp_path = tempfile.mktemp(suffix=".wav")
    log(f"正在用 ffmpeg 转换音频格式...")
    result = subprocess.run(
        [ffmpeg, "-i", input_path, "-ar", "16000", "-ac", "1", "-y", tmp_path],
        capture_output=True,
        text=True,
    )

    if result.returncode != 0 or not os.path.exists(tmp_path) or os.path.getsize(tmp_path) == 0:
        log(f"ffmpeg 转换失败，使用原始文件: {result.stderr[:200] if result.stderr else 'unknown'}")
        return input_path

    log(f"音频已转换为 WAV: {tmp_path} ({os.path.getsize(tmp_path)} bytes)")
    return tmp_path


def main() -> None:
    if len(sys.argv) < 2:
        output_json({"success": False, "error": "缺少音频文件路径参数"})
        sys.exit(1)

    audio_path = sys.argv[1]
    language = sys.argv[2] if len(sys.argv) > 2 else "zh"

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

    # "auto" → 让 Whisper 自动检测语言
    whisper_lang = None if language == "auto" else language
    log(f"语言: {language}" + (f" (自动检测)" if language == "auto" else ""))

    # 先用 ffmpeg 转换为标准 WAV（解决 webm/opus 解码乱码问题）
    is_tmp = False
    audio_path = convert_to_wav(audio_path)
    is_tmp = audio_path.endswith(".wav")

    try:
        # 加载 Whisper small 模型
        log("正在加载 Whisper small 模型...")
        model = whisper.load_model("small")
        log("模型加载完成")

        # 先解码音频，检查是否有效
        log("正在解码音频...")
        try:
            audio = whisper.load_audio(audio_path)
        except Exception as load_err:
            output_json({"success": False, "error": f"音频解码失败（文件可能损坏或格式不支持）: {str(load_err)}"})
            sys.exit(1)

        audio_duration = len(audio) / whisper.audio.SAMPLE_RATE
        log(f"音频解码成功, 时长: {audio_duration:.1f}秒")

        if audio_duration < 0.5:
            output_json({"success": False, "error": f"音频太短 ({audio_duration:.1f}秒)，至少需要0.5秒"})
            sys.exit(1)

        # 检查是否有实际声音
        max_amp = float(np.max(np.abs(audio)))
        log(f"最大振幅: {max_amp:.6f}")
        if max_amp < 0.001:
            output_json({"success": False, "error": "音频无声音信号，可能为静音文件"})
            sys.exit(1)

        # 执行转写
        log(f"开始转写... (语言: {whisper_lang or '自动检测'})")
        result = model.transcribe(
            audio_path,
            language=whisper_lang,
            fp16=False,
        )
        log("转写完成")

        transcript = result["text"].strip()
        detected_lang = result.get("language", "unknown")
        log(f"检测到语言: {detected_lang}")

        # 中文输出自动转简体（Whisper 有时输出繁体）
        if (whisper_lang == "zh" or (whisper_lang is None and detected_lang == "zh")) and transcript:
            transcript = zh_convert(transcript, "zh-cn")
            log("已转换为简体中文")

        if not transcript:
            # 音频有信号但转写为空，可能是语言不匹配
            detected_lang = result.get("language", "unknown")
            log(f"检测到语言: {detected_lang}")
            output_json({
                "success": False,
                "error": f"转写结果为空（音频时长 {audio_duration:.1f}秒，检测语言: {detected_lang}），可能音频内容不清晰或语言不匹配"
            })
            sys.exit(1)

        log(f"转写文本长度: {len(transcript)} 字符")
        output_json({"success": True, "transcript": transcript})

    except Exception as e:
        log(f"转写异常: {str(e)}")
        output_json({"success": False, "error": f"Whisper 转写失败: {str(e)}"})
        sys.exit(1)
    finally:
        # 清理临时 WAV 文件
        if is_tmp and os.path.exists(audio_path):
            try:
                os.unlink(audio_path)
                log("已清理临时 WAV 文件")
            except OSError:
                pass


if __name__ == "__main__":
    main()
