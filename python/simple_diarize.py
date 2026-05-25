"""
Speaker Diarization (faster-whisper medium)
基于 faster-whisper 分段时间戳 + 停顿检测 + 交替说话人

用法: python simple_diarize.py <audio_file> [language]
输出: 纯 JSON (stdout), 日志 (stderr)
"""

import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from faster_whisper import WhisperModel
from zhconv import convert as zh_convert

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

MODEL_SIZE = os.environ.get("WHISPER_MODEL", "small")  # small / medium / large-v3
DEVICE = "cpu"
COMPUTE_TYPE = "int8"
BEAM_SIZE = 5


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
        [ffmpeg, "-i", input_path,
         "-af", "highpass=f=80,lowpass=f=8000,afftdn=nr=10:nf=-30,loudnorm=I=-23:LRA=7",
         "-ar", "16000", "-ac", "1", "-y", tmp_path],
        capture_output=True, text=True,
    )
    if result.returncode != 0 or not os.path.exists(tmp_path):
        return input_path
    log(f"已转换为 WAV: {os.path.getsize(tmp_path)} bytes")
    return tmp_path


def diarize_by_pauses(segments: list, pause_threshold: float = 2.0) -> list:
    """
    基于停顿的说话人区分：
    - 如果两个 segment 之间间隔 > pause_threshold 秒，切换说话人
    - 交替分配 Speaker 1 / Speaker 2
    - 连续短间隔保持同一说话人
    - 短 segment（< 0.5s）之间间隔 < 1s 时保持同一 speaker
    """
    if not segments:
        return []

    speaker_idx = 0
    diarized = []
    prev_end = None
    prev_speaker = None
    same_speaker_streak = 0

    for i, seg in enumerate(segments):
        text = seg.get("text", "").strip()
        if not text:
            continue

        start = seg.get("start", 0)
        end = seg.get("end", 0)
        seg_duration = end - start

        # Calculate pause since last segment
        gap = 0
        if prev_end is not None:
            gap = start - prev_end

        # Speaker switching logic
        should_switch = False

        if gap > pause_threshold:
            # Long pause → switch speaker
            should_switch = True
        elif gap > 1.0 and same_speaker_streak >= 4:
            # After 4+ segments of same speaker, a moderate pause suggests turn change
            should_switch = True
        elif gap > 3.0:
            # Very long pause → almost certainly new speaker
            should_switch = True

        # Very short segments in quick succession → likely same speaker (interjection)
        if seg_duration < 0.5 and gap < 0.8:
            should_switch = False

        if prev_speaker is None:
            # First segment — start with Speaker 1
            speaker_idx = 0
            same_speaker_streak = 0
        elif should_switch:
            speaker_idx = 1 if speaker_idx == 0 else 0
            same_speaker_streak = 0
        else:
            same_speaker_streak += 1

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
        prev_speaker = speaker_label

    return diarized


def main() -> None:
    if len(sys.argv) < 2:
        output_json({"success": False, "error": "缺少音频文件路径参数"})
        sys.exit(1)

    audio_path = sys.argv[1]
    language = sys.argv[2] if len(sys.argv) > 2 else "zh"

    if not os.path.exists(audio_path):
        output_json({"success": False, "error": f"音频文件不存在: {audio_path}"})
        sys.exit(1)

    file_size = os.path.getsize(audio_path)
    if file_size == 0:
        output_json({"success": False, "error": "音频文件为空"})
        sys.exit(1)

    log(f"音频文件: {audio_path} ({file_size} bytes)")
    lang_for_whisper = None if language == "auto" else language
    log(f"语言: {language}" + (" (自动检测)" if language == "auto" else ""))

    # Convert to WAV with preprocessing
    is_tmp = False
    audio_path = convert_to_wav(audio_path)
    is_tmp = audio_path.endswith(".wav")

    try:
        # Load faster-whisper model
        log(f"正在加载 faster-whisper {MODEL_SIZE} 模型...")
        model = WhisperModel(MODEL_SIZE, device=DEVICE, compute_type=COMPUTE_TYPE)
        log("模型加载完成")

        # Get audio duration
        try:
            audio_raw = np.frombuffer(open(audio_path, "rb").read(), dtype=np.int16)
            duration = len(audio_raw) / 16000
        except Exception:
            duration = 60.0
        log(f"音频时长: {duration:.1f}秒")

        # Transcribe with word timestamps for better segmentation
        log("开始转写...")
        segments_gen, info = model.transcribe(
            audio_path,
            language=lang_for_whisper,
            beam_size=BEAM_SIZE,
            best_of=BEAM_SIZE,
            vad_filter=True,
            vad_parameters=dict(
                threshold=0.5,
                min_speech_duration_ms=250,
                min_silence_duration_ms=1000,
            ),
            word_timestamps=True,
        )

        detected_lang = info.language
        lang_confidence = info.language_probability
        log(f"检测到语言: {detected_lang} (置信度: {lang_confidence:.2f})")

        # Convert segments generator to list with dict format
        raw_segments = []
        for seg in segments_gen:
            raw_segments.append({
                "start": seg.start,
                "end": seg.end,
                "text": seg.text.strip(),
            })

        # Apply pause-based diarization
        pause_threshold = 1.0 if len(raw_segments) < 5 else 2.0
        segments = diarize_by_pauses(raw_segments, pause_threshold)

        # Apply zhconv if Chinese
        if (lang_for_whisper == "zh" or (lang_for_whisper is None and detected_lang == "zh")):
            for seg in segments:
                seg["text"] = zh_convert(seg["text"], "zh-cn")
            log("已转换为简体中文")

        # Build full text with speaker labels
        full_text = ""
        current_speaker = None
        for seg in segments:
            if seg["speaker"] != current_speaker:
                current_speaker = seg["speaker"]
                full_text += f"\n[{current_speaker}]: "
            full_text += seg["text"]

        full_text = full_text.strip()

        speakers = set(s["speaker"] for s in segments)
        log(f"说话人: {len(speakers)} 个, 段落: {len(segments)} 个")

        output_json({
            "success": True,
            "segments": segments,
            "fullText": full_text,
            "duration": round(info.duration, 1),
            "speakerCount": len(speakers),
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
