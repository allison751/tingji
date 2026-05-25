"""
简单说话人区分（Speaker Diarization）
基于 Whisper 分段时间戳 + 停顿检测 + 交替说话人

用法: python simple_diarize.py <audio_file> [language]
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

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


def log(msg: str) -> None:
    sys.stderr.write(f"[DIARIZE] {msg}\n")
    sys.stderr.flush()


def output_json(data: dict) -> None:
    sys.stdout.write(json.dumps(data, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def find_ffmpeg() -> str | None:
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
    ffmpeg = find_ffmpeg()
    if not ffmpeg:
        return input_path
    tmp_path = tempfile.mktemp(suffix=".wav")
    result = subprocess.run(
        [ffmpeg, "-i", input_path, "-ar", "16000", "-ac", "1", "-y", tmp_path],
        capture_output=True, text=True,
    )
    if result.returncode != 0 or not os.path.exists(tmp_path):
        return input_path
    log(f"已转换为 WAV: {os.path.getsize(tmp_path)} bytes")
    return tmp_path


def diarize_by_pauses(segments: list, pause_threshold: float = 1.5) -> list:
    """
    基于停顿的说话人区分：
    - 如果两个 segment 之间间隔 > pause_threshold 秒，切换说话人
    - 交替分配 Speaker 1 / Speaker 2
    - 如果连续 2 个 segment 间隔都很小，保持同一说话人
    """
    if not segments:
        return []

    speaker_idx = 0
    diarized = []
    prev_end = None

    for i, seg in enumerate(segments):
        start = seg.get("start", 0)
        end = seg.get("end", 0)
        text = seg.get("text", "").strip()

        if not text:
            continue

        # Check pause since last segment
        gap = 0
        if prev_end is not None:
            gap = start - prev_end

        # Long pause → new speaker (alternate)
        if gap > pause_threshold:
            speaker_idx = 1 if speaker_idx == 0 else 0

        # Also switch if energy suggests different voice (simple heuristic)
        # Use average segment duration as proxy for "turn length"
        # Short segments with big gaps are likely interjections → switch back

        speaker_label = f"Speaker {speaker_idx + 1}"

        diarized.append({
            "id": f"seg_{i}",
            "speaker": speaker_label,
            "text": text,
            "startTime": round(start, 1),
            "endTime": round(end, 1),
            "isPartial": False,
        })

        prev_end = end

    return diarized


def main() -> None:
    if len(sys.argv) < 2:
        output_json({"success": False, "error": "缺少音频文件路径参数"})
        sys.exit(1)

    audio_path = sys.argv[1]
    language = sys.argv[2] if len(sys.argv) > 2 else "auto"

    if not os.path.exists(audio_path):
        output_json({"success": False, "error": f"音频文件不存在: {audio_path}"})
        sys.exit(1)

    file_size = os.path.getsize(audio_path)
    if file_size == 0:
        output_json({"success": False, "error": "音频文件为空"})
        sys.exit(1)

    log(f"音频文件: {audio_path} ({file_size} bytes)")

    whisper_lang = None if language == "auto" else language
    log(f"语言: {language}" + (" (自动检测)" if language == "auto" else ""))

    # Convert to WAV
    is_tmp = False
    audio_path = convert_to_wav(audio_path)
    is_tmp = audio_path.endswith(".wav")

    try:
        # Load model
        log("正在加载 Whisper small 模型...")
        model = whisper.load_model("small")
        log("模型加载完成")

        # Validate audio
        audio = whisper.load_audio(audio_path)
        duration = len(audio) / whisper.audio.SAMPLE_RATE
        log(f"音频时长: {duration:.1f}秒")

        # Transcribe with word timestamps for better segmentation
        log(f"开始转写...")
        result = model.transcribe(
            audio_path,
            language=whisper_lang,
            fp16=False,
            word_timestamps=True,
        )
        log("转写完成")

        detected_lang = result.get("language", "unknown")
        log(f"检测到语言: {detected_lang}")

        # Get segments from whisper
        raw_segments = result.get("segments", [])

        # Apply pause-based diarization
        pause_threshold = 1.0 if len(raw_segments) < 5 else 1.5
        segments = diarize_by_pauses(raw_segments, pause_threshold)

        # Apply zhconv if Chinese
        if (whisper_lang == "zh" or (whisper_lang is None and detected_lang == "zh")):
            for seg in segments:
                seg["text"] = zh_convert(seg["text"], "zh-cn")
            log("已转换为简体中文")

        # Build full text
        full_text = ""
        current_speaker = None
        for seg in segments:
            if seg["speaker"] != current_speaker:
                current_speaker = seg["speaker"]
                full_text += f"\n[{current_speaker}]: "
            full_text += seg["text"]

        full_text = full_text.strip()

        log(f"说话人: {len(set(s['speaker'] for s in segments))} 个, 段落: {len(segments)} 个")

        output_json({
            "success": True,
            "segments": segments,
            "fullText": full_text,
            "duration": round(duration, 1),
            "speakerCount": len(set(s["speaker"] for s in segments)),
        })

    except Exception as e:
        log(f"转写异常: {str(e)}")
        output_json({"success": False, "error": f"Diarization 失败: {str(e)}"})
        sys.exit(1)
    finally:
        if is_tmp and os.path.exists(audio_path):
            try:
                os.unlink(audio_path)
            except OSError:
                pass


if __name__ == "__main__":
    main()
