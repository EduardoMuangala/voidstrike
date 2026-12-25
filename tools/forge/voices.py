"""Records every line of the game that is heard. `python voices.py <lines.json> <model folder> <outdir> [set ...]`

The speech is Kokoro (82M) taught European Portuguese by logus2k, run straight from its ONNX file; every character has a voice of
its own from the Kokoro set (all Apache 2.0), a little higher or deeper, faster or slower than the next one. The sounds of the words
come from espeak and are then opened up the way Portuguese is spoken in Angola: vowels that Lisbon swallows are said, and the r is rolled.

People who stand before the player sound as they would across a table. The guide sits in the player's ear: a good handset, a narrow
band, a trace of hiss and the click of the button. One file per set, in which every line is an MP3 of its own, one after the other,
plus index.json with where each begins, how many bytes it has and how many seconds. That way only the line that is needed is ever unpacked.
Lines recorded elsewhere are brought in by pack.py."""
from concurrent.futures import ThreadPoolExecutor
import hashlib, json, os, re, subprocess, sys, warnings
import numpy as np
from scipy.signal import butter, lfilter, resample_poly, sosfilt, sosfiltfilt
warnings.filterwarnings('ignore')
def tool():
    try: import imageio_ffmpeg; return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError: return 'ffmpeg'
SR = 24000

# voice (or a blend of voices), pitch, pace. Chosen by how well a speech recogniser understands each of them in Portuguese
CAST = dict(palanca=('pm_alex+am_fenrir', .96, 1.05), controlo=('bm_lewis', .95, 1.06), dario=('am_fenrir', .97, .98), moreira=('am_onyx', .90, .93), duarte=('im_nicola', .97, .94), vip=('bm_lewis+pm_santa', .86, .97),
    g1=('am_liam', .90, 1.0), g2=('em_santa', .90, 1.0), g3=('em_alex', .87, .98), t1=('pm_alex', .95, .95), t2=('pm_santa', .90, .98), f1=('tuga', .96, 1.18), f2=('tuga+pf_dora', 1.06, 1.10), f3=('tuga+af_heart', .93, 1.12))
TAKE = 4  # raise it after changing the radio, so that nothing old is used
# pitch, pace, how hard the microphone is driven, level
MOOD = dict(calm=(1, 1, 2.2, .92), firm=(1, .98, 2.4, .95), loud=(1.07, 1.05, 4.6, 1.), weak=(.96, .84, 1.6, .7))

class Speaker:
    def __init__(self, folder):
        import onnxruntime as ort
        from piper.phonemize_espeak import EspeakPhonemizer
        o = ort.SessionOptions(); o.intra_op_num_threads = 4; o.log_severity_level = 3
        self.d = folder; self.s = ort.InferenceSession(folder + '/model.onnx', o, providers=['CPUExecutionProvider']); self.ids = json.load(open(folder + '/config.json'))['phoneme_id_map']; self.p = EspeakPhonemizer(); self.v = {}
    def sounds(self, text):
        """espeak's idea of the text, put into the signs that the model was taught with, and with the open vowels of Angola."""
        s = ''.join(''.join(x) + ' ' for x in self.p.phonemize('pt', text)).strip(); end = r'(?=[\s,.!?…;:]|$)'; T = '\u0303'
        for a, b in (('ʲ', ''), ('ː', ''), ('ˌ', ''), ('ɫ', 'l'), ('ʀ', 'ʁ'), ('ɑ', 'a')): s = s.replace(a, b)
        # tem, ordem, viagens; não, põe, muito
        s = re.sub('eɪ[mnŋ](?=[ʃz]?' + end + ')', f'ɐ{T}j{T}', s); s = re.sub('em' + end, f'ɐ{T}j{T}', s)
        for a, b in ((f'ʊ{T}', f'w{T}'), (f'ɪ{T}', f'j{T}'), (f'ɐ{T}ʊ', f'ɐ{T}w{T}')): s = s.replace(a, b)
        s = re.sub(f'ɐ{T}[ɪj](?!{T})', f'ɐ{T}j{T}', s)
        # what glides, and vowels through the nose, which need no n after them
        s = re.sub('(?<=[aeouɐɛɔ])ɪ', 'j', s); s = re.sub('(?<=[aeioɐɛɔ])ʊ', 'w', s); s = re.sub(T + '[nmŋ](?![aeiouɐɛɔɨʊɪˈ])', T, s)
        s = re.sub('s' + end, 'ʃ', s); s = re.sub(r'ʃ (?=ˈ?[aeiouɐɛɔɨ])', 'z ', s); s = re.sub(r'(^|\s)ʃ(?=ˈ?[ptkfmnlvbdɡ])', r'\1iʃ', s); s = re.sub(r'(?<=[bdfɡklmnpstvzɲʎɾ])w(?= )', 'u', s)
        s = s.replace('ʊ', 'u').replace('ɪ', 'i').replace('ɨ', 'e'); return re.sub(f'(?<!ˈ)ɐ(?!{T})', 'a', s)
    def style(self, v):
        if v not in self.v: self.v[v] = sum(np.fromfile(f'{self.d}/voices/{n}.bin', 'f4').reshape(-1, 256) for n in v.split('+')) / len(v.split('+'))
        return self.v[v]
    def say(self, text, voice, pace, breath=.15):
        """Sentence by sentence, with a breath in between: short ones run into each other otherwise."""
        q = [t.strip() for t in re.findall(r'[^.!?…]+[.!?…]*', text) if t.strip()]
        if len(q) > 1: return np.concatenate([x for i, t in enumerate(q) for x in ((np.zeros(int(breath * SR)),) if i else ()) + (trim(self.say(t, voice, pace)),)])
        ids = [self.ids[c] for c in self.sounds(text) if c in self.ids]; st = self.style(voice); w = self.s.run(None, dict(input_ids=np.array([[0, *ids, 0]], np.int64), style=st[None, min(len(ids), len(st) - 1)].astype('f4'), speed=np.array([pace], 'f4')))[0]; return np.asarray(w).reshape(-1).astype(np.float64)

# ---------------------------------------------------------------- the radio
def band(x, lo, hi, n=4): return sosfilt(butter(n, [lo, hi], 'bp', fs=SR, output='sos'), x)
def peak(x, f, gain, q):
    """One resonance of a small loudspeaker."""
    A = 10 ** (gain / 40); w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * q); b = np.array([1 + a * A, -2 * np.cos(w), 1 - a * A]); c = np.array([1 + a / A, -2 * np.cos(w), 1 - a / A]); return lfilter(b / c[0], c / c[0], x)
def follow(x, up, down):
    """Loudness as a needle would show it."""
    a, b = np.exp(-1 / (up * SR)), np.exp(-1 / (down * SR)); e = np.abs(x); o = np.empty(len(x)); v = 0.
    for i, s in enumerate(e): k = a if s > v else b; v = k * v + (1 - k) * s; o[i] = v
    return o
def squeeze(x, over=.10, ratio=6.): e = follow(x, .003, .07); g = np.where(e > over, (over / np.maximum(e, 1e-6)) ** (1 - 1 / ratio), 1); return x * g
def static(n, rng, lo=500, hi=3300):
    """Hiss with crackle in it."""
    w = rng.normal(size=n + 400); cr = (rng.random(n + 400) < 14 / SR) * rng.normal(size=n + 400) * 26; return band(w + cr, lo, hi, 2)[400:]
def slow(n, rng, hz):
    """Drifts between -1 and 1, a few times a second."""
    m = max(4, int(n / SR * hz) + 4); return np.interp(np.arange(n) / n * (m - 3) + 1, np.arange(m), np.tanh(rng.normal(size=m)))
def trim(x):
    e = np.sqrt(np.convolve(x * x, np.ones(480) / 480, 'same')); on = np.where(e > .02 * max(e.max(), 1e-6) + .0015)[0]; return x[max(0, on[0] - 500):on[-1] + 1300]
def own(line):
    """Pitch and pace of this very person, the same every time."""
    n = line.get('name') or line['voice']; h = hashlib.md5(n.encode()).digest(); return 1 + (h[0] / 255 - .5) * .13, 1 + (h[1] / 255 - .5) * .10
def speak(sp, line):
    """The bare voice, as said into a good microphone."""
    voice, pitch, pace = CAST[line['voice']]; mp, mt, _, level = MOOD[line['mood']]; a, b = own(line) if line['voice'] not in ('controlo', 'vip', 'palanca') else (1, 1); k = pitch * mp * a; x = trim(sp.say(line['text'], voice, pace * mt * b / k))
    # another throat: the whole sound a little deeper or higher, at the same pace
    if abs(k - 1) > .004: n = int(len(x) / k); x = np.interp(np.arange(n) * k, np.arange(len(x)), sosfiltfilt(butter(6, min(.95, .9 / max(k, 1)), output='sos'), x))
    x = sosfiltfilt(butter(2, 85, 'hp', fs=SR, output='sos'), x); x = peak(peak(x, 230, -2, .8), 3100, 2.5, .9); x = x / (np.percentile(np.abs(x), 99.5) + 1e-9) * .55; e = follow(x, .006, .12); x = x * np.where(e > .20, (.20 / np.maximum(e, 1e-6)) ** .45, 1); x = np.tanh(x * 1.25) / 1.25; m = min(240, len(x) // 4); x[:m] *= np.linspace(0, 1, m); x[-m:] *= np.linspace(1, 0, m); return x / (np.abs(x).max() + 1e-9) * .86 * level
def handset(x, rng):
    """In the ear of the player: clear, but from somewhere else."""
    ms = lambda t: int(t * SR / 1000); y = band(x, 170, 7200, 2); y = np.tanh(y * 1.2) / np.tanh(1.2); y = peak(y, 2300, 2, .9); y /= np.abs(y).max() + 1e-9; n = static(len(y) + ms(180), rng, 400, 4000); n /= n.std() + 1e-9; o = np.zeros(len(n)); o[ms(80):ms(80) + len(y)] = y * .82; o += n * .003; k = band(np.r_[np.ones(3), np.zeros(ms(6))], 700, 3800, 1); o[ms(4):ms(4) + len(k)] += k * .22; o[-ms(60):-ms(60) + len(k)] += k * .18; m = ms(12); o[:m] *= np.linspace(0, 1, m); o[-m:] *= np.linspace(1, 0, m); return o
def record(sp, line, kind, rng):
    x = speak(sp, line); return handset(x, rng) if kind == 'ouvido' else x

def kept(sp, line, kind):
    """A line is recorded once and then taken from the folder named by the variable VOICES, if there is one."""
    d = os.environ.get('VOICES'); key = hashlib.md5(json.dumps([line['voice'], line.get('name'), line['text'], line['mood'], CAST[line['voice']], MOOD[line['mood']], TAKE], ensure_ascii=False).encode()).hexdigest(); f = f'{d}/{key}.npy'; rng = np.random.default_rng(int(key[:8], 16))
    if d and os.path.exists(f): x = np.load(f).astype(float)
    else:
        x = speak(sp, line)
        if d: np.save(f, x.astype('f4'))
    return handset(x, rng) if kind == 'ouvido' else x
def kind(line): return 'ouvido' if line['voice'] == 'controlo' and line['mood'] == 'firm' else 'perto'
def who(line): return line.get('who') or line['voice']
def mp3(x, ff):
    raw = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes(); return subprocess.run([ff, '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k', '-f', 'mp3', '-'], input=raw, capture_output=True, check=True).stdout
def bind(out, name, lines, sounds, ff, index):
    """All lines of a set in one file, and where each of them is. What is packed already goes in as it is: (bytes, seconds, words)."""
    at, blob = {}, b''
    with ThreadPoolExecutor(os.cpu_count()) as pool: packed = list(pool.map(lambda x: x if isinstance(x, tuple) else (mp3(x, ff), round(len(x) / SR, 2), []), sounds))
    for l, (b, s, words) in zip(lines, packed): at[f"{who(l)}|{l['text']}"] = [len(blob), len(b), s, *words]; blob += b
    open(f'{out}/{name}.mp3', 'wb').write(blob); index[name] = at; print(name, len(lines), 'falas', round(sum(v[2] for v in at.values())), 's', len(blob) // 1024, 'KB', flush=True)

def main():
    lines, folder, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]; only = sys.argv[4:]; sp = Speaker(folder); ff = tool(); path = f'{out}/index.json'; index = json.load(open(path)) if only and os.path.exists(path) else {}
    for name, ls in lines.items():
        if not only or name in only: bind(out, name, ls, [kept(sp, l, kind(l)) for l in ls], ff, index)
    json.dump({k: index[k] for k in lines if k in index}, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__': main()
