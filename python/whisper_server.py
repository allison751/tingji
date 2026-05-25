"""
持久化 Whisper 转写服务
通过 stdin/stdout JSON 行协议通信，模型只加载一次。

协议:
  输入 (stdin, 每行一个 JSON):
    {"file": "/path/to/audio.webm", "language": "en"}
  输出 (stdout, 每行一个 JSON):
    {"success": true, "transcript": "..."}
    {"success": false, "error": "..."}

特殊命令:
  {"action": "ping"}  → {"success": true, "ready": true}
  {"action": "exit"}  → 进程退出
"""

import json
import os
import subprocess
import sys
import tempfile
import traceback

import numpy as np
import whisper
from zhconv import convert as zh_convert

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

MODEL_NAME = "small"


def log(msg: str) -> None:
    sys.stderr.write(f"[WHISPER_SRV] {msg}\n")
    sys.stderr.flush()


def write_response(data: dict) -> None:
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
    if result.returncode != 0 or not os.path.exists(tmp_path) or os.path.getsize(tmp_path) == 0:
        return input_path
    return tmp_path


def transcribe_file(model, file_path: str, language: str) -> dict:
    """转写单个音频文件，返回 {success, transcript} 或 {success: false, error}"""
    if not os.path.exists(file_path):
        return {"success": False, "error": f"文件不存在: {file_path}"}

    file_size = os.path.getsize(file_path)
    if file_size == 0:
        return {"success": False, "error": "音频文件为空"}

    whisper_lang = None if language == "auto" else language

    # Convert to WAV
    is_tmp = False
    wav_path = convert_to_wav(file_path)
    is_tmp = wav_path.endswith(".wav")

    try:
        audio = whisper.load_audio(wav_path)
        duration = len(audio) / whisper.audio.SAMPLE_RATE

        if duration < 0.5:
            return {"success": False, "error": f"音频太短 ({duration:.1f}秒)"}

        max_amp = float(np.max(np.abs(audio)))
        if max_amp < 0.001:
            return {"success": False, "error": "音频无声音信号"}

        result = model.transcribe(wav_path, language=whisper_lang, fp16=False)
        transcript = result["text"].strip()
        detected_lang = result.get("language", "unknown")

        if (whisper_lang == "zh" or (whisper_lang is None and detected_lang == "zh")) and transcript:
            transcript = zh_convert(transcript, "zh-cn")

        if not transcript:
            return {"success": False, "error": f"转写结果为空 (时长{duration:.1f}秒, 检测语言:{detected_lang})"}

        return {"success": True, "transcript": transcript}

    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        if is_tmp and os.path.exists(wav_path):
            try:
                os.unlink(wav_path)
            except OSError:
                pass


def main() -> None:
    log(f"正在加载 Whisper {MODEL_NAME} 模型...")
    model = whisper.load_model(MODEL_NAME)
    log("模型加载完成，等待请求...")
    write_response({"success": True, "ready": True})

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue

        try:
            request = json.loads(line)
        except json.JSONDecodeError as e:
            write_response({"success": False, "error": f"JSON 解析失败: {e}"})
            continue

        action = request.get("action", "transcribe")

        if action == "ping":
            write_response({"success": True, "ready": True})
        elif action == "exit":
            log("收到 exit 命令，退出")
            break
        elif action == "transcribe":
            file_path = request.get("file", "")
            language = request.get("language", "auto")
            log(f"转写请求: {file_path} (语言: {language})")
            result = transcribe_file(model, file_path, language)
            write_response(result)
        else:
            write_response({"success": False, "error": f"未知 action: {action}"})

    log("服务结束")


if __name__ == "__main__":
    main()
