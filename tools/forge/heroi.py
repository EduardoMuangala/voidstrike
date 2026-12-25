"""A voice for the player until somebody records it: `python heroi.py <lines.json> <model folder> <voz folder> [set ...]`.
He is read by the machine (see voices.py) in the words of Luanda, and put beside the recordings of that language. Lines that are there already stay."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import voices as V, pack, falas
def main(lines, folder, out, only):
    lines = json.load(open(lines)); said = {l['code']: l['text']['pt-AO'] for l in falas.lines()}; code_of = pack.coded(os.path.dirname(os.path.abspath(__file__)) + '/guiao.csv')[1]; sp = V.Speaker(folder); ff = V.tool(); index = json.load(open(out + '/index.json'))
    for s, ls in lines.items():
        if not (s == 'eu' or s.startswith('eu_')) or (only and s not in only): continue
        had = index.get(s, {}); blob = open(f'{out}/{s}.mp3', 'rb').read() if os.path.exists(f'{out}/{s}.mp3') else b''; sounds = []
        for l in ls:
            w = said[code_of(s, l)]; k = had.get(f"{V.who(l)}|{l['text']}")
            sounds.append((blob[k[0]:k[0] + k[1]], k[2], k[3:]) if k and k[1] else (V.mp3(x := V.kept(sp, dict(l, text=w), 'perto'), ff), round(len(x) / V.SR, 2), [w] if w != l['text'] else []))
        V.bind(out, s, ls, sounds, ff, index)
        json.dump(index, open(out + '/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__': main(*sys.argv[1:4], sys.argv[4:])
