"""Every line of the game that is heard, in all the languages it can be spoken in.

The European Portuguese is what stands in the game itself (guiao.csv). The other files hold, by code: Angolan, Brazilian,
English, and how it is said. A line that several people say is written once, or once for each of them."""
import csv, os, re
from . import a_guia_segurancas as A, b_luanda, c_maiombe, d_porto, e_serra, f_novas
HERE = os.path.dirname(os.path.abspath(__file__)); MORE = 'Diz lá.'
def plain(name):
    """A file with one line of the game in each row: code|manner|Angolan|Brazilian|English."""
    return {c: (ao, br, en, how) for c, how, ao, br, en in (r.rstrip('\n').split('|') for r in open(f'{HERE}/{name}.txt', encoding='utf-8') if r.strip())}
# what came with the season in Luanda: its four first missions, and the stories read before each mission
SEASON = {**plain('luanda_1'), **plain('luanda_2'), **plain('filmes')}
LATEST = re.compile(r'(MG|SP|RG|MU|H[1-4LMBS])-|SL-131')
LANGS = ['pt-AO', 'pt-PT', 'pt-BR', 'en']
def lines(new=False):
    """[{code, part, who, manner, text: {language: words}}] in the order of the game. `new`: only those that have not been recorded yet."""
    rows = list(csv.DictReader(open(HERE + '/../guiao.csv', encoding='utf-8-sig'), delimiter=';')); T = {}; [T.update(m.T) for m in (A, b_luanda, c_maiombe, d_porto, e_serra, f_novas)]; T.update(SEASON); first, turn, out = {}, {}, []
    for r in rows:
        code, pt = r['codigo'], r['texto']; more = pt == MORE; first.setdefault(pt, code); n = turn[pt] = turn.get(pt, -1) + 1
        if more: ao, br, en = A.MORE.get(r['personagem']) or A.MORE_[sum(map(ord, r['personagem'])) % len(A.MORE_)]; how = ''
        else: ao, br, en, how = T[first[pt]]; ao = ao[n % len(ao)] if isinstance(ao, tuple) else ao
        out.append(dict(code=code, part=r['parte'], who=r['personagem'], how=how, text={'pt-AO': ao, 'pt-PT': pt, 'pt-BR': br, 'en': en}))
    left = set(T) - {first[p] for p in first}; assert not left, left
    return [l for l in out if LATEST.match(l['code'])] if new else out
