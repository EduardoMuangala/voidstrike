"""Records every line of the game. `python voices.py <lines.json> <voice.onnx> <outdir>`

The speech comes from Piper with the European Portuguese voice "tugão" (CC0). Each character is that voice with
another larynx and mouth: pitch and formants are moved apart with the WORLD vocoder. One long MP3 per set, plus
index.json with the start and length of every line. Radio, distance and echo are added by the game."""
import io, json, subprocess, sys, wave
import numpy as np, pyworld as pw
from scipy.signal import butter, sosfilt, resample_poly
import imageio_ffmpeg
from piper import PiperVoice, SynthesisConfig

# pitch, formants, tempo, roughness, breath
CAST = dict(controlo=(.88, .955, .97, .02, .02), dario=(1.09, 1.02, .93, .05, .05), nzau=(.79, .90, 1.03, .24, .06), duarte=(.96, .945, .98, .10, .08), general=(.75, .885, 1.08, .12, .04),
    g1=(1.02, .99, .92, .06, .04), g2=(.87, .945, .95, .16, .05), g3=(1.10, .965, .88, .10, .05), t1=(1.07, 1.005, .94, .08, .06), t2=(.94, .975, .99, .05, .10), f1=(1.74, 1.165, .97, .03, .08))
# pitch, spread of the melody, tempo, level
MOOD = dict(calm=(1, 1, 1, .8), firm=(1, .85, 1, .9), loud=(1.17, 1.35, .86, 1.), weak=(.93, .7, 1.25, .55))
SR, OUT = 22050, 24000

def world(x, pitch, formant, spread, rough, breath, rng):
    x = x.astype(np.float64); f0, t = pw.harvest(x, SR, f0_floor=65, f0_ceil=420); f0 = pw.stonemask(x, f0, t, SR); sp = pw.cheaptrick(x, f0, t, SR); ap = pw.d4c(x, f0, t, SR)
    v = f0 > 0; m = np.exp(np.mean(np.log(f0[v]))) if v.any() else 120; g = f0.copy(); g[v] = m * (f0[v] / m) ** spread * pitch
    # an uneven voice: the pitch wobbles from one frame to the next
    n = rng.normal(size=len(g)); n = np.convolve(n, np.ones(3) / 3, 'same'); g[v] *= (1 + .045 * rough * 3 * n[v])
    k = sp.shape[1]; src = np.clip(np.arange(k) / formant, 0, k - 1); i = src.astype(int); j = np.minimum(i + 1, k - 1); w = src - i; sp = np.exp(np.log(sp[:, i]) * (1 - w) + np.log(sp[:, j]) * w)
    ap = np.clip(ap + breath + rough * .25 * np.linspace(0, 1, k)[None], 0, 1); return pw.synthesize(np.ascontiguousarray(g), np.ascontiguousarray(sp), np.ascontiguousarray(ap), SR)

def record(v, line, rng):
    p, f, tempo, rough, breath = CAST[line['voice']]; mp, spread, mt, level = MOOD[line['mood']]
    b = io.BytesIO(); w = wave.open(b, 'wb'); v.synthesize_wav(line['text'], w, syn_config=SynthesisConfig(length_scale=tempo * mt, noise_scale=.55, noise_w_scale=.55)); w.close(); b.seek(0); r = wave.open(b)
    x = np.frombuffer(r.readframes(r.getnframes()), np.int16).astype(np.float64) / 32768; x = world(x, p * mp, f, spread, rough, breath, rng)
    x = sosfilt(butter(2, 75, 'hp', fs=SR, output='sos'), x)
    if line['mood'] == 'loud': x = x + .55 * sosfilt(butter(2, [900, 3600], 'bp', fs=SR, output='sos'), x)  # a raised voice is brighter, not only louder
    e = np.sqrt(np.convolve(x * x, np.ones(660) / 660, 'same')); on = np.where(e > .012 * max(e.max(), 1e-6) + .002)[0]; x = x[max(0, on[0] - 400):on[-1] + 1400]
    e = np.sqrt(np.convolve(x * x, np.ones(2200) / 2200, 'same')); x = x * (1 / np.maximum(e / np.percentile(e, 90), .35)) ** .35  # even out syllables
    x = np.tanh(x / (np.percentile(np.abs(x), 99.5) + 1e-9) * 1.1) * .86 * level; n = 160; x[:n] *= np.linspace(0, 1, n); x[-900:] *= np.linspace(1, 0, 900); return resample_poly(x, 160, 147)

def main():
    lines, model, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]; v = PiperVoice.load(model); rng = np.random.default_rng(7); index = {}; ff = imageio_ffmpeg.get_ffmpeg_exe()
    for name, ls in lines.items():
        t, buf, at = .25, [np.zeros(int(.25 * OUT))], {}
        for l in ls:
            x = record(v, l, rng); at[f"{l['voice']}|{l['text']}"] = [round(t, 3), round(len(x) / OUT, 3)]; g = np.zeros(int(.16 * OUT)); buf += [x, g]; t += (len(x) + len(g)) / OUT
        x = np.concatenate(buf); raw = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
        subprocess.run([ff, '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(OUT), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k', f'{out}/{name}.mp3'], input=raw, check=True); index[name] = at; print(name, len(ls), 'falas', round(t), 's')
    json.dump(index, open(f'{out}/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))

main()
