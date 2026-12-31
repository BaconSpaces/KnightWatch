import sys, os, json, io, base64, contextlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
os.environ.setdefault("HF_HOME", str(ROOT / "voice-cache" / "hf"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
protocol = sys.stdout
model = None

def transcribe(audio):
    global model
    if model is None:
        from faster_whisper import WhisperModel
        model = WhisperModel("base", device="cpu", compute_type="int8",
                             download_root=str(ROOT / "voice-cache" / "whisper"))
    segments, _ = model.transcribe(io.BytesIO(base64.b64decode(audio)),
                                   beam_size=3, vad_filter=True)
    return " ".join(segment.text.strip() for segment in segments).strip()

for line in sys.stdin:
    request = {}
    try:
        request = json.loads(line)
        if request.get("op") != "transcribe":
            raise ValueError("Unknown operation")
        with contextlib.redirect_stdout(sys.stderr):
            text = transcribe(request["audio"])
        result = {"id": request.get("id"), "ok": True, "text": text}
    except Exception as exc:
        result = {"id": request.get("id"), "ok": False, "error": str(exc)[:500]}
    protocol.write(json.dumps(result) + "\n")
    protocol.flush()

