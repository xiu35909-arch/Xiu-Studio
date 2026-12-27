"""Offline, per-shot narration. No transcript or media leaves this host."""
import json
import math
from pathlib import Path
import platform
import shutil
import struct
import subprocess
import wave

from .runtime import ffmpeg


def voices():
    if not ffmpeg():
        return {}
    if platform.system() == "Darwin" and shutil.which("say"):
        return {"Tingting": "普通话 · 婷婷", "Meijia": "中文 · 美嘉"}
    if shutil.which("espeak-ng"):
        return {"cmn": "中文 · eSpeak NG", "en": "English · eSpeak NG"}
    return {}


def run(args, **opts):
    return subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                          timeout=120, check=True, **opts).stdout


def read_request(stream, length, folder):
    if not 16 <= length <= 280 * 1024 * 1024:
        raise ValueError("短片长度无效，单次最多 280 MB")
    header = stream.read(4)
    if len(header) != 4:
        raise ValueError("没有音轨参数")
    size = struct.unpack(">I", header)[0]
    if not 0 < size <= min(length - 12, 65536):
        raise ValueError("音轨参数过长")
    info = json.loads(stream.read(size))
    if not isinstance(info, dict) or not isinstance(info.get("voice"), str) or info["voice"] not in voices():
        raise ValueError("本机语音不可用")
    cues = info.get("cues")
    if not isinstance(cues, list) or not 1 <= len(cues) <= 24:
        raise ValueError("镜头数量应在 1 到 24 之间")
    for cue in cues:
        if (not isinstance(cue, dict) or type(cue.get("seconds")) is not int
                or not 1 <= cue["seconds"] <= 15 or not isinstance(cue.get("text"), str)):
            raise ValueError("镜头数据不完整")
        if len(cue["text"]) > cue["seconds"] * 10:
            raise ValueError("旁白过长，请延长镜头或精简文字。每秒最多 10 个字")
    path = folder / "video"
    remaining = length - size - 4
    with path.open("wb") as out:
        while remaining:
            chunk = stream.read(min(remaining, 1024 * 1024))
            if not chunk:
                raise ValueError("影片上传中断")
            out.write(chunk)
            remaining -= len(chunk)
    with path.open("rb") as src:
        header = src.read(12)
    if header[4:8] == b"ftyp":
        fmt = "mov"
    elif header[:4] == b"\x1aE\xdf\xa3":
        fmt = "matroska"
    else:
        raise ValueError("浏览器未返回有效的影片")
    return info, fmt


def narrate(folder, voice, text, seconds):
    count = seconds * 24000
    if not text.strip():
        return bytes(count * 2)
    line = folder / "line.txt"
    line.write_text(text.replace("[[", "").replace("]]", ""), encoding="utf-8")
    if voice in ("Tingting", "Meijia"):
        src = folder / "line.aiff"
        src.unlink(missing_ok=True)
        run(["say", "-v", voice, "-r", "190", "-o", str(src), "-f", str(line)])
    else:
        src = folder / "line.wav"
        run(["espeak-ng", "-v", voice, "-w", str(src), "-f", str(line)])
    cmd = [ffmpeg(), "-loglevel", "error", "-nostdin", "-i", str(src)]
    out = ["-ac", "1", "-ar", "24000", "-f", "s16le", "pipe:1"]
    audio = run(cmd + out)
    if not audio:
        raise ValueError("语音引擎没有返回音频")
    factor = len(audio) / (2 * (count - 3600))
    if factor > 1:
        steps = max(1, math.ceil(math.log2(factor)))
        tempo = ",".join([f"atempo={factor ** (1/steps):.6f}"] * steps)
        audio = run(cmd + ["-af", tempo] + out)
    return (bytes(2400) + audio)[:count * 2].ljust(count * 2, b"\0")


def mix(folder: Path, stream, length):
    info, fmt = read_request(stream, length, folder)
    sound = folder / "voice.wav"
    with wave.open(str(sound), "wb") as wavefile:
        wavefile.setnchannels(1)
        wavefile.setsampwidth(2)
        wavefile.setframerate(24000)
        for cue in info["cues"]:
            wavefile.writeframes(narrate(folder, info["voice"], cue["text"], cue["seconds"]))
    result = folder / "result.mp4"
    codec = ["-c:v", "copy"] if fmt == "mov" else ["-c:v", "libx264", "-pix_fmt", "yuv420p"]
    run([ffmpeg(), "-loglevel", "error", "-nostdin", "-protocol_whitelist", "file,pipe",
         "-f", fmt, "-i", str(folder / "video"), "-i", str(sound), "-map", "0:v:0",
         "-map", "1:a:0", "-map_metadata", "-1", *codec, "-c:a", "aac", "-b:a", "128k",
         "-metadata", "artist=小貅", "-metadata:s:v:0", "handler_name=Xiu Studio",
         "-movflags", "+faststart", "-shortest", str(result)])
    return result
