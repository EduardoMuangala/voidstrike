"""The film for whoever records the voices somewhere else, and the way back into the game.

`python pack.py film <lines.json> <model folder> <outdir>` writes one film per set and one with everything. Each line has its place on
the screen, with a code, who says it, how, and the words, and is spoken by the voice the game has now. Around it is enough silence for a
language that takes longer. Beside the film lies guiao.csv with code, beginning, end, person, manner and words.

`python pack.py cut <guiao.csv> <lines.json> <film, sound or folder> <outdir>` takes it back. A film or sound that kept its length is cut
where the script says; files named after their code (LU-034.mp3) are taken as they are. Lines that are missing keep the voice they
have in <outdir>, so a folder with a few new lines is enough.

`python pack.py words <index.json> <lines.json> <pt-AO, pt-PT, pt-BR or en>` puts the words of a language beside its sounds, for the subtitles."""
import csv, glob, json, os, subprocess, sys, textwrap
from concurrent.futures import ThreadPoolExecutor
import numpy as np
try: from PIL import Image, ImageDraw, ImageFont
except ImportError: pass  # only the film needs them
import voices as V
FF = V.tool(); SR = V.SR
SETS = dict(guia=('GU', 'O guia'), seguranca=('SE', 'Seguranças e pessoal'), luanda=('LU', 'Luanda'), maiombe=('MA', 'Maiombe'), benguela=('PO', 'Porto'), huila=('SL', 'Serra da Leba'),
    maianga=('MG', 'Maianga'), saopaulo=('SP', 'São Paulo'), rangel=('RG', 'Rangel'), mussulo=('MU', 'Mussulo'), baia=('BA', 'Baía de Luanda'),
    **{'filme_' + k: (c, 'Filme: ' + n) for k, c, n in [('maianga', 'H1', 'Maianga'), ('saopaulo', 'H2', 'São Paulo'), ('rangel', 'H3', 'Rangel'), ('mussulo', 'H4', 'Mussulo'), ('baia', 'H5', 'Baía de Luanda'), ('luanda', 'HL', 'Luanda'), ('maiombe', 'HM', 'Maiombe'), ('benguela', 'HB', 'Benguela'), ('huila', 'HS', 'Serra da Leba'), ('fim', 'HF', 'O fim')]},
    telefone=('TF', 'O telefone'), rua=('RU', 'A rua'), eu=('EU', 'O Palanca'), **{'eu_' + k: (f'E{i}', 'O Palanca: ' + n) for i, (k, n) in enumerate([('maianga', 'Maianga'), ('saopaulo', 'São Paulo'), ('rangel', 'Rangel'), ('mussulo', 'Mussulo'), ('luanda', 'Ilha'), ('maiombe', 'Cabinda'), ('benguela', 'Lobito'), ('huila', 'Huíla'), ('baia', 'Baía de Luanda')], 1)},
    conversa=('CG', 'Conversas de todo o lado'), **{'conversa_' + k: (c, 'Conversas: ' + n) for k, c, n in [('maianga', 'C1', 'Maianga'), ('saopaulo', 'C2', 'São Paulo'), ('rangel', 'C3', 'Rangel'), ('mussulo', 'C4', 'Mussulo'), ('baia', 'C5', 'Baía de Luanda'), ('luanda', 'CL', 'Ilha'), ('maiombe', 'CM', 'Cabinda'), ('benguela', 'CB', 'Lobito'), ('huila', 'CS', 'Huíla')]})
# who they are, for the choice of a voice: sex and age, and what is special about them
CAST = {
    'Imbondeiro': 'homem, 45 anos. O guia. Calmo, próximo do microfone, fala pelo auricular', 'A visita': 'homem, 45 anos. A mesma voz de Imbondeiro, mas na sala', 'Sarmento': 'homem, 65 anos. O VIP. Voz grave, educada, segura de si',
    'Segurança 1': 'homem, 35 anos, seco', 'Segurança 2': 'homem, 28 anos, rápido', 'Segurança 3': 'homem, 45 anos, grave', 'Segurança do VIP': 'homem, 35 anos, à porta de uma sala', 'Homem 1': 'homem, 50 anos, trabalhador', 'Homem 2': 'homem, 35 anos, trabalhador', 'Mulher 1': 'mulher, 50 anos', 'Mulher 2': 'mulher, 40 anos', 'Mulher 3': 'mulher, 28 anos',
    'Tia Guida': 'mulher, 55 anos, calorosa, dona de um quiosque', 'Mestre Joaquim': 'homem, 68 anos, alfaiate, cansado e irónico', 'Adão': 'homem, 40 anos, vendedor, esperto', 'Dona Fátima': 'mulher, 50 anos, vende peixe na rua, alegre', 'Nelo': 'homem, 32 anos, taxista, fala alto', 'Dona Alda': 'mulher, 48 anos, manda no pessoal, sem paciência', 'Abílio': 'homem, 38 anos, barman', 'DJ Fernando': 'homem, 30 anos, DJ, entusiasmado', 'Homem da lancha': 'homem, 45 anos, desconfiado, fala baixo', 'Januário': 'homem, 35 anos, segurança com sono',
    'Dona Bia': 'mulher, 50 anos, dona da cantina', 'Firmino': 'homem, 42 anos, espertalhão', 'Joana': 'mulher, 30 anos, magoada, orgulhosa', 'Mãe Zefa': 'mulher, 75 anos, curandeira, fala devagar', 'Senhor Arlindo': 'homem, 55 anos, comerciante', 'Velho Simão': 'homem, 72 anos, pescador, calmo', 'Mestre Rui': 'homem, 50 anos, chefe de equipa, seco', 'Dona Lina': 'mulher, 52 anos, cozinheira', 'Bernardo': 'homem, 40 anos, carpinteiro, fala em voz baixa', 'Paulino': 'homem, 45 anos, fala alto porque ouve mal',
    'Dona Rosa': 'mulher, 58 anos, vende fruta, maternal e astuta', 'Zeferino': 'homem, 45 anos, camionista, queixoso', 'Celeste': 'mulher, 36 anos, dona de um bar, viva', 'Amílcar': 'homem, 50 anos, lojista', 'Mestre Abel': 'homem, 60 anos, mecânico, sentido de humor seco', 'Senhor Vasco': 'homem, 48 anos, escriturário, nervoso', 'Dulce': 'mulher, 34 anos, conferente, prática', 'Bento': 'homem, 50 anos, marinheiro, bem-disposto', 'Tomé': 'homem, 55 anos, maquinista, rabugento', 'Músico escondido': 'homem, 26 anos, assustado, simpático',
    'Velho Lucas': 'homem, 66 anos, dono de um bar, nostálgico', 'Dona Marta': 'mulher, 45 anos, lojista, despachada', 'Mestre Zeca': 'homem, 50 anos, mecânico', 'Armindo': 'homem, 42 anos, camionista, cansado', 'Dona Rita': 'mulher, 55 anos, vende água na estrada', 'O cabreiro': 'homem, 60 anos, pastor, fala pouco', 'Senhor Martinho': 'homem, 52 anos, criador de gado, brincalhão', 'Mestre Inácio': 'homem, 63 anos, toma conta do paiol, calmo e seco', 'Reis': 'homem, 30 anos, segurança do portão', 'Dona Luzia': 'mulher, 60 anos, lavadeira, bisbilhoteira', 'Senhor Tiago': 'homem, 62 anos, jardineiro', 'Dona Glória': 'mulher, 50 anos, governanta',
    'Senhor Tavares': 'homem, 74 anos, fotógrafo de rua, sereno e com graça', 'Kota Bernardo': 'homem, 66 anos, pescador, seco e calmo', 'Kota Zé Graxa': 'homem, 58 anos, engraxador, falador e alegre', 'Toy': 'homem, 22 anos, anda de skate, despachado', 'Dona Albertina': 'mulher, 60 anos, vende gelados, observadora', 'Mestre Januário': 'homem, 62 anos, dirige o grupo de Carnaval, enérgico', 'Dona Zeza': 'mulher, 50 anos, grelha peixe, direta', 'Celina': 'mulher, 34 anos, calma, preocupada',
    'Mestre Firmino': 'homem, 66 anos, ourives, cansado e irónico',
    'Adriano': 'homem, 42 anos, camionista, cansado e esperto', 'Doutor Raimundo': 'homem, 60 anos, doutor, medroso e pomposo', 'Senhor Faria': 'homem, 55 anos, de fato, frio', 'Senhor Abel': 'homem, 60 anos, serve cafés, resignado', 'O falso Palanca': 'homem, 30 anos, ator, vaidoso e assustado', 'Evaristo': 'homem, 35 anos, ajudante, fala baixo', 'Matias': 'homem, 38 anos, segurança, aborrecido',
    'Dona Celeste': 'mulher, 52 anos, manda na limpeza, divertida', 'Dona Marlene': 'mulher, 42 anos, receção, educada e firme', 'Dona Graça': 'mulher, 58 anos, arquivo, cansada e irónica', 'Dona Isaura': 'mulher, 50 anos, secretária, rigorosa, em voz baixa', 'Senhora da limpeza': 'mulher, 30 anos, aborrecida',
}
MOOD = dict(calm='natural, em conversa', firm='baixo e claro, ao ouvido', loud='voz alta, em alerta', weak='sem forças')
def font(size, bold=False):
    for f in ('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf',):
        for d in ('/usr/share/fonts/truetype/dejavu/', ''):
            try: return ImageFont.truetype(d + f, size)
            except OSError: pass
    return ImageFont.load_default(size)
def card(path, code, place, line, n, total):
    im = Image.new('RGB', (1280, 720), (14, 18, 22)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 1280, 8), (240, 177, 58)); d.text((64, 46), code, font=font(54, True), fill=(240, 177, 58)); d.text((1216, 58), f'{place}  {n}/{total}', font=font(26), fill=(150, 160, 165), anchor='ra')
    name = line['name'] or line['voice']; d.text((64, 150), name, font=font(44, True), fill=(255, 255, 255)); d.text((64, 212), CAST.get(name, ''), font=font(24), fill=(160, 172, 178)); d.text((64, 246), MOOD[line['mood']], font=font(24), fill=(160, 172, 178))
    size = 46 if len(line['text']) < 120 else 38 if len(line['text']) < 190 else 32; y = 330
    for row in textwrap.wrap(line['text'], int(1150 / (size * .56))): d.text((64, y), row, font=font(size), fill=(255, 255, 255)); y += int(size * 1.36)
    im.save(path)
class Late:
    """A speaker that is only called when there is something to say."""
    def __init__(self, folder): self.folder, self.sp = folder, None
    def say(self, *a): self.sp = self.sp or V.Speaker(self.folder); return self.sp.say(*a)
def film(lines, model, out):
    os.makedirs(out + '/tmp', exist_ok=True); sp = Late(model); rows = []; whole = [], []; t0 = 0.
    for s, ls in lines.items():
        if s not in SETS: continue
        pre, place = SETS[s]; t = 1.0; snd = [np.zeros(SR)]; cards = []
        for i, l in enumerate(ls):
            code = f'{pre}-{i + 1:03}'; x = V.kept(sp, l, 'perto'); gap = max(1.4, .45 * len(x) / SR); end = t + len(x) / SR; rows.append([code, place, round(t, 2), round(end, 2), round(t0 + t, 2), round(t0 + end, 2), l['name'] or l['voice'], CAST.get(l['name'], ''), MOOD[l['mood']], l['text']])
            p = f'{out}/tmp/{code}.png'; card(p, code, place, l, i + 1, len(ls)); snd += [x, np.zeros(int(gap * SR))]; cards.append((p, len(x) / SR + gap + (1.0 if i == 0 else 0))); t = end + gap
        a = np.concatenate(snd); mux(cards, a, f'{out}/{pre}_{s}.mp4'); whole[0].extend(cards); whole[1].append(a); t0 += len(a) / SR; print(s, len(ls), 'falas', round(len(a) / SR / 60, 1), 'min', flush=True)
    mux(whole[0], np.concatenate(whole[1]), out + '/todas_as_vozes.mp4')
    with open(out + '/guiao.csv', 'w', newline='', encoding='utf-8-sig') as f: w = csv.writer(f, delimiter=';'); w.writerow(['codigo', 'parte', 'inicio', 'fim', 'inicio_no_video_completo', 'fim_no_video_completo', 'personagem', 'voz_sugerida', 'tom', 'texto']); w.writerows(rows)
    print('tudo', len(rows), 'falas', round(t0 / 60, 1), 'min')
def mux(cards, x, path):
    lst = path + '.txt'; open(lst, 'w').write(''.join(f"file '{os.path.abspath(p)}'\nduration {d:.3f}\n" for p, d in cards) + f"file '{os.path.abspath(cards[-1][0])}'\n"); wav = path + '.raw'; (np.clip(x, -1, 1) * 32767).astype(np.int16).tofile(wav)
    subprocess.run([FF, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', wav, '-vf', 'fps=5,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-crf', '30', '-g', '50', '-c:a', 'aac', '-b:a', '96k', '-ar', '44100', '-movflags', '+faststart', '-t', f'{len(x) / SR:.3f}', path], check=True); os.remove(lst); os.remove(wav)
def coded(script):
    """The rows of the script by code, and the code of each line of a part. It keeps it, wherever the line stands in the game by now."""
    rows = {r['codigo']: r for r in csv.DictReader(open(script, encoding='utf-8-sig'), delimiter=';')}; of = {}; [of.setdefault((r['parte'], r['personagem'], r['texto']), k) for k, r in rows.items()]
    return rows, lambda s, l: of.get((SETS[s][1], l['name'] or l['voice'], l.get('say') or l['text']))
def sound(path): return np.frombuffer(subprocess.run([FF, '-loglevel', 'error', '-i', path, '-vn', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, 'f4').astype(float)
def tidy(x):
    """Without the silence at both ends, and as loud as all the others."""
    x = V.trim(x) if len(x) > 2000 else x; return x / (np.percentile(np.abs(x), 99.7) + 1e-9) * .62 if len(x) else x
def cut(script, lines, source, out):
    rows, code_of = coded(script); os.makedirs(out, exist_ok=True); index = {}; before = json.load(open(out + '/index.json')) if os.path.exists(out + '/index.json') else {}; files = {os.path.splitext(os.path.basename(f))[0].upper(): f for f in glob.glob(source + '/**/*.*', recursive=True)} if os.path.isdir(source) else {}
    whole = None if files or os.path.isdir(source) else sound(source); parts = {}
    for s, ls in lines.items():
        if s not in SETS: continue
        pre, place = SETS[s]
        # a film for each part, or one for all of them
        own = next((files[k] for k in files if k.startswith(pre + '_') or k == pre), None); film_ = sound(own) if own else whole; a, b = ('inicio', 'fim') if own else ('inicio_no_video_completo', 'fim_no_video_completo')
        def one(q):
            i, l = q; code = code_of(s, l); r = rows.get(code)
            if not r: return None
            if code in files: x = sound(files[code])
            elif film_ is not None and r[a]: nxt = rows.get(f'{pre}-{int(code[3:]) + 1:03}'); e = float(nxt[a]) if nxt and nxt[a] else float(r[b]) + 1.4; x = film_[max(0, int((float(r[a]) - .25) * SR)):int((e - .15) * SR)]
            else: return None
            if len(x) < SR * .2 or np.abs(x).max() < .01: return None
            x = tidy(x); return l, V.handset(x, np.random.default_rng(i)) if V.kind(l) == 'ouvido' else x
        with ThreadPoolExecutor(os.cpu_count()) as pool: done = list(pool.map(one, enumerate(ls)))
        had = before.get(s, {}); blob = open(f'{out}/{s}.mp3', 'rb').read() if had else b''; fresh = sum(q is not None for q in done); left = []
        for i, l in enumerate(ls):
            k = had.get(f"{V.who(l)}|{l['text']}")
            if not done[i] and k and k[1]: done[i] = l, (blob[k[0]:k[0] + k[1]], k[2], k[3:])
            elif not done[i]: left.append(code_of(s, l) or l['text'])
        done = [q for q in done if q]
        if done: V.bind(out, s, [q[0] for q in done], [q[1] for q in done], FF, index)
        print(place, fresh, 'novas,', len(done) - fresh, 'como estavam,', len(left), 'sem voz', *left)
    json.dump(index, open(out + '/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
def words(path, script, lang):
    """The subtitles of a language, beside its sounds: only where they are not the words of the game. A line without a sound yet has its words alone."""
    from falas import lines
    index = json.load(open(path)); said = {l['code']: l['text'][lang] for l in lines()}; code_of = coded(os.path.dirname(os.path.abspath(__file__)) + '/guiao.csv')[1]; n = 0
    for s, ls in script.items():
        if s not in SETS: continue
        # what one person says twice has one recording, the last
        for key, t in {f"{V.who(l)}|{l['text']}": said[code_of(s, l)] for l in ls if code_of(s, l)}.items():
            own = t != key.split('|', 1)[1]; q = index.setdefault(s, {}); at = q.pop(key, [0, 0, 0])[:3]; n += own
            if at[1] or own: q[key] = at + ([t] if own else [])
    json.dump(index, open(path, 'w'), ensure_ascii=False, separators=(',', ':')); print(lang, n, 'legendas próprias')
if __name__ == '__main__':
    if sys.argv[1] == 'words': words(sys.argv[2], json.load(open(sys.argv[3])), sys.argv[4])
    elif sys.argv[1] == 'film': film(json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4])
    else: cut(sys.argv[2], json.load(open(sys.argv[3])), sys.argv[4], sys.argv[5])
