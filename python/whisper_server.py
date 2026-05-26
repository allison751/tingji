"""
持久化 Whisper 转写服务 (faster-whisper medium)
通过 stdin/stdout JSON 行协议通信，模型只加载一次。

协议:
  输入 (stdin, 每行一个 JSON):
    {"file": "/path/to/audio.wav", "language": "zh"}
  输出 (stdout, 每行一个 JSON):
    {"success": true, "transcript": "...", "language": "zh", "duration": 5.8}

特殊命令:
  {"action": "ping"}  → {"success": true, "ready": true}
  {"action": "exit"}  → 进程退出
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
COMPUTE_TYPE = "int8"      # int8 quantization — best speed on CPU
DEFAULT_BEAM = 5           # beam search width — overridable per request

# Language fallback: if auto-detect confidence < this, force zh
LANG_CONFIDENCE_THRESHOLD = 0.6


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
    """Convert audio to 16kHz mono WAV with noise reduction preprocessing."""
    ffmpeg = find_ffmpeg()
    if not ffmpeg:
        return input_path

    tmp_path = tempfile.mktemp(suffix=".wav")

    # Audio preprocessing filters:
    #   highpass=f=80  — cut rumble/hum below 80Hz
    #   lowpass=f=8000 — cut above 8kHz (speech range, reduces HF noise)
    #   afftdn         — FFT noise reduction, 10dB
    #   loudnorm       — ITU-R BS.1770 loudness normalization (-23 LUFS)
    result = subprocess.run(
        [ffmpeg, "-i", input_path,
         "-af", "highpass=f=80,lowpass=f=8000,afftdn=nr=10:nf=-30,loudnorm=I=-23:LRA=7",
         "-ar", "16000", "-ac", "1", "-y", tmp_path],
        capture_output=True, text=True,
    )

    if result.returncode != 0 or not os.path.exists(tmp_path) or os.path.getsize(tmp_path) == 0:
        # Fallback: basic conversion without filters
        if os.path.exists(tmp_path):
            try: os.unlink(tmp_path)
            except OSError: pass
        tmp_path2 = tempfile.mktemp(suffix=".wav")
        result2 = subprocess.run(
            [ffmpeg, "-i", input_path, "-ar", "16000", "-ac", "1", "-y", tmp_path2],
            capture_output=True, text=True,
        )
        if result2.returncode != 0 or not os.path.exists(tmp_path2) or os.path.getsize(tmp_path2) == 0:
            return input_path
        return tmp_path2

    return tmp_path


def resolve_language(requested: str, detected: str, confidence: float) -> str | None:
    """Resolve transcription language with Chinese-first fallback."""
    if requested and requested != "auto":
        return requested

    if detected == "zh" or detected.startswith("zh"):
        return "zh"

    if confidence >= LANG_CONFIDENCE_THRESHOLD:
        return detected

    # Low confidence auto-detect → only fallback to zh if detected lang
    # is NOT clearly a different language (avoid forcing zh on en audio)
    if detected and detected != "en" and not detected.startswith("en"):
        log(f"语言检测置信度低 ({confidence:.2f}), fallback 到 zh")
        return "zh"

    # Trust the detection even with low confidence
    return detected


def transcribe_file(model: WhisperModel, file_path: str, language: str, beam_size: int = DEFAULT_BEAM) -> dict:
    """Transcribe single audio file. Returns {success, transcript, ...}"""
    if not os.path.exists(file_path):
        return {"success": False, "error": f"文件不存在: {file_path}"}

    file_size = os.path.getsize(file_path)
    if file_size == 0:
        return {"success": False, "error": "音频文件为空"}

    # Convert to WAV with preprocessing
    is_tmp = False
    wav_path = convert_to_wav(file_path)
    is_tmp = wav_path.endswith(".wav")

    try:
        # Validate audio (use numpy directly on WAV after ffmpeg conversion)
        audio_data = np.array([], dtype=np.int16)
        try:
            raw = open(wav_path, "rb").read()
            # Skip WAV header (44 bytes) to get raw PCM samples
            if len(raw) > 44:
                audio_data = np.frombuffer(raw[44:], dtype=np.int16)
            duration = len(audio_data) / 16000 if len(audio_data) > 0 else 0.0
        except Exception:
            duration = 1.0  # trust faster-whisper to handle it

        if duration < 0.3:
            return {"success": False, "error": f"音频太短 ({duration:.1f}秒)"}

        max_amp = float(np.max(np.abs(audio_data.astype(np.float32)))) if len(audio_data) > 0 else 0.0
        if max_amp < 10:  # int16 scale — 10 is near-silence threshold
            return {"success": False, "error": "音频无声音信号"}

        # Transcribe with faster-whisper
        # vad_filter=True enables built-in Silero VAD
        # beam_size + best_of improves accuracy
        segments, info = model.transcribe(
            wav_path,
            language=language if language != "auto" else None,
            beam_size=beam_size,
            best_of=beam_size,
            vad_filter=True,
            vad_parameters=dict(
                threshold=0.5,
                min_speech_duration_ms=250,
                min_silence_duration_ms=1000,
            ),
        )

        # Collect all segment texts with timestamps
        parts = []
        raw_segments = []
        for seg in segments:
            text = seg.text.strip()
            if text:
                parts.append(text)
                raw_segments.append({
                    "text": text,
                    "start": round(seg.start, 1),
                    "end": round(seg.end, 1),
                })

        transcript = " ".join(parts).strip() if parts else ""

        detected_lang = info.language
        lang_confidence = info.language_probability
        log(f"检测语言: {detected_lang} (置信度: {lang_confidence:.2f}), 时长: {info.duration:.1f}s, segments: {len(raw_segments)}")

        # Chinese → simplified conversion
        final_lang = resolve_language(language, detected_lang, lang_confidence)
        if final_lang == "zh" and transcript:
            transcript = zh_convert(transcript, "zh-cn")
            for s in raw_segments:
                s["text"] = zh_convert(s["text"], "zh-cn")

        # Check for sentence-ending punctuation
        sentence_end_marks = ("。", "！", "？", ".", "!", "?", "\n")
        is_sentence_end = transcript.endswith(sentence_end_marks) if transcript else False

        if not transcript:
            return {
                "success": False,
                "error": f"转写结果为空 (时长{duration:.1f}秒, 检测:{detected_lang}, 振幅:{max_amp:.4f})"
            }

        return {
            "success": True,
            "transcript": transcript,
            "segments": raw_segments,     # VAD-segmented pieces with timestamps
            "language": final_lang or detected_lang,
            "duration": round(duration, 1),
            "isSentenceEnd": is_sentence_end,
        }

    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        if is_tmp and os.path.exists(wav_path):
            try:
                os.unlink(wav_path)
            except OSError:
                pass


def diarize_file(model: WhisperModel, file_path: str, language: str, beam_size: int = DEFAULT_BEAM) -> dict:
    """Diarize audio file using the loaded model. Returns segments with speaker labels."""
    if not os.path.exists(file_path):
        return {"success": False, "error": f"文件不存在: {file_path}"}

    file_size = os.path.getsize(file_path)
    if file_size == 0:
        return {"success": False, "error": "音频文件为空"}

    is_tmp = False
    wav_path = convert_to_wav(file_path)
    is_tmp = wav_path.endswith(".wav")

    try:
        lang_for_whisper = None if language == "auto" else language

        segments_gen, info = model.transcribe(
            wav_path,
            language=lang_for_whisper,
            beam_size=beam_size,
            best_of=beam_size,
            vad_filter=True,
            vad_parameters=dict(
                threshold=0.5,
                min_speech_duration_ms=250,
                min_silence_duration_ms=1000,
            ),
            word_timestamps=True,
        )

        # Convert to dict list
        raw_segments = []
        for seg in segments_gen:
            text = seg.text.strip()
            if text:
                raw_segments.append({
                    "start": seg.start,
                    "end": seg.end,
                    "text": text,
                })

        detected_lang = info.language
        lang_confidence = info.language_probability
        log(f"Diarize 检测语言: {detected_lang} (置信度: {lang_confidence:.2f}), segments: {len(raw_segments)}")

        # Pause-based speaker diarization
        pause_threshold = 1.0 if len(raw_segments) < 5 else 2.0
        diarized = _diarize_by_pauses(raw_segments, pause_threshold)

        # Chinese → simplified
        if lang_for_whisper == "zh" or (lang_for_whisper is None and detected_lang == "zh"):
            for seg in diarized:
                seg["text"] = zh_convert(seg["text"], "zh-cn")

        # Build full text
        full_text = ""
        current_speaker = None
        for seg in diarized:
            if seg["speaker"] != current_speaker:
                current_speaker = seg["speaker"]
                full_text += f"\n[{current_speaker}]: "
            full_text += seg["text"]

        speakers = set(s["speaker"] for s in diarized)
        log(f"说话人: {len(speakers)} 个, 段落: {len(diarized)} 个")

        return {
            "success": True,
            "segments": diarized,
            "fullText": full_text.strip(),
            "duration": round(info.duration, 1),
            "speakerCount": len(speakers),
        }

    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        if is_tmp and os.path.exists(wav_path):
            try: os.unlink(wav_path)
            except OSError: pass


def _diarize_by_pauses(segments: list, pause_threshold: float = 2.0) -> list:
    """Pause-based speaker assignment with streak-aware switching."""
    if not segments:
        return []

    speaker_idx = 0
    diarized = []
    prev_end = None
    prev_speaker = None
    same_speaker_streak = 0

    for i, seg in enumerate(segments):
        start = seg.get("start", 0)
        end = seg.get("end", 0)
        text = seg.get("text", "").strip()
        if not text:
            continue

        seg_duration = end - start
        gap = 0 if prev_end is None else start - prev_end

        if prev_speaker is None:
            speaker_idx = 0
            same_speaker_streak = 0
        elif gap > pause_threshold:
            speaker_idx = 1 if speaker_idx == 0 else 0
            same_speaker_streak = 0
        elif gap > 1.0 and same_speaker_streak >= 4:
            speaker_idx = 1 if speaker_idx == 0 else 0
            same_speaker_streak = 0
        elif seg_duration < 0.5 and gap < 0.8:
            pass  # keep same speaker for quick interjections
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
    log(f"正在加载 faster-whisper {MODEL_SIZE} 模型 (device={DEVICE}, compute={COMPUTE_TYPE})...")
    model = WhisperModel(MODEL_SIZE, device=DEVICE, compute_type=COMPUTE_TYPE)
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
            language = request.get("language", "zh")
            beam_size = request.get("beam_size", DEFAULT_BEAM)
            log(f"转写请求: {file_path} (语言: {language}, beam={beam_size})")
            result = transcribe_file(model, file_path, language, beam_size)
            write_response(result)
        elif action == "diarize":
            file_path = request.get("file", "")
            language = request.get("language", "zh")
            beam_size = request.get("beam_size", DEFAULT_BEAM)
            log(f"Diarize 请求: {file_path} (语言: {language}, beam={beam_size})")
            result = diarize_file(model, file_path, language, beam_size)
            write_response(result)
        else:
            write_response({"success": False, "error": f"未知 action: {action}"})

    log("服务结束")


if __name__ == "__main__":
    main()
