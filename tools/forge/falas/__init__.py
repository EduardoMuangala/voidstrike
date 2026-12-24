"""Every line of the game that is heard, in all the languages it can be spoken in.

The European Portuguese is what stands in the game itself (guiao.csv). The other files hold, by code: Angolan, Brazilian,
English, and how it is said. A line that several people say is written once, or once for each of them."""
import csv, os
from . import a_guia_segurancas as A, b_luanda, c_maiombe, d_porto, e_serra, f_novas
HERE = os.path.dirname(os.path.abspath(__file__)); MORE = 'Diz lá.'
LANGS = ['pt-AO', 'pt-PT', 'pt-BR', 'en']
def lines(new=False):
    """[{code, part, who, manner, text: {language: words}}] in the order of the game. `new`: only those that are not in the first recording."""
    rows = list(csv.DictReader(open(HERE + '/../guiao.csv', encoding='utf-8-sig'), delimiter=';')); T = {}; [T.update(m.T) for m in (A, b_luanda, c_maiombe, d_porto, e_serra, f_novas)]; first, turn, out = {}, {}, []
    for r in rows:
        code, pt = r['codigo'], r['texto']; more = pt == MORE; first.setdefault(pt, code); n = turn[pt] = turn.get(pt, -1) + 1
        if more: ao, br, en = A.MORE[r['personagem']]; how = ''
        else: ao, br, en, how = T[first[pt]]; ao = ao[n % len(ao)] if isinstance(ao, tuple) else ao
        out.append(dict(code=code, part=r['parte'], who=r['personagem'], how=how, text={'pt-AO': ao, 'pt-PT': pt, 'pt-BR': br, 'en': en}))
    left = set(T) - {first[p] for p in first}; assert not left, left
    fresh = {r['codigo'] for r in rows if not r['inicio']}; return [l for l in out if l['code'] in fresh] if new else out
