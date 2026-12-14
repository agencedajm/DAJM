import sherpa_onnx, soundfile as sf, numpy as np, sys, json
d = sys.argv[1]; wav = sys.argv[2]
rec = sherpa_onnx.OfflineRecognizer.from_whisper(
    encoder=f'{d}/sherpa-onnx-whisper-small/small-encoder.int8.onnx',
    decoder=f'{d}/sherpa-onnx-whisper-small/small-decoder.int8.onnx',
    tokens=f'{d}/sherpa-onnx-whisper-small/small-tokens.txt',
    language='fr', task='transcribe', num_threads=4)
a, sr = sf.read(wav, dtype='float32')
cfg = sherpa_onnx.VadModelConfig()
cfg.silero_vad.model = f'{d}/silero_vad.onnx'
cfg.silero_vad.min_silence_duration = 0.30
cfg.silero_vad.min_speech_duration = 0.2
cfg.silero_vad.max_speech_duration = 14
cfg.silero_vad.threshold = 0.4
cfg.sample_rate = sr
vad = sherpa_onnx.VoiceActivityDetector(cfg, buffer_size_in_seconds=240)
ws = cfg.silero_vad.window_size
segs = []
for i in range(0, len(a), ws):
    vad.accept_waveform(a[i:i+ws])
    while not vad.empty():
        segs.append((vad.front.start / sr, np.array(vad.front.samples))); vad.pop()
vad.flush()
while not vad.empty():
    segs.append((vad.front.start / sr, np.array(vad.front.samples))); vad.pop()
res = []
for st, s in segs:
    stream = rec.create_stream(); stream.accept_waveform(sr, s); rec.decode_stream(stream)
    txt = stream.result.text.strip()
    res.append(dict(start=round(st, 2), end=round(st + len(s)/sr, 2), text=txt))
    print(f"{st:7.2f} {st+len(s)/sr:7.2f}  {txt}", flush=True)
json.dump(res, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
