from pathlib import Path
from faster_whisper import WhisperModel

root = Path(__file__).resolve().parent
WhisperModel("base", device="cpu", compute_type="int8",
             download_root=str(root / "voice-cache" / "whisper"))
print("Local transcription model is ready.")

