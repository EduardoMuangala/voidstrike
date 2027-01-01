"""Every line of the game that is heard, in all the languages it can be spoken in.

The European Portuguese is what stands in the game itself (guiao.csv). The other files hold, by code: Angolan, Brazilian,
English, and how it is said. A line that several people say is written once, or once for each of them."""
import csv, os, re
from .portugal import pt as europeu
from . import a_guia_segurancas as A, b_luanda, c_maiombe, d_porto, e_serra, f_novas
HERE = os.path.dirname(os.path.abspath(__file__)); MORE = 'Diz lá.'
def plain(name):
    """A file with one line of the game in each row: code|manner|Angolan|Brazilian|English, and |European where that is not what stands in the game."""
    return {c: (ao, br, en, how, *own) for c, how, ao, br, en, *own in (r.rstrip('\n').split('|') for r in open(f'{HERE}/{name}.txt', encoding='utf-8') if r.strip())}
# what came with the season in Luanda: its four first missions, and the stories read before each mission
SEASON = {**plain('luanda_1'), **plain('luanda_2'), **plain('filmes'), **plain('fim'), **plain('palanca'), **plain('rua'), **plain('conversas'), **plain('torre')}
LATEST = re.compile(r'(C[1-5GLMBS]|MG|SP|RG|MU|BA|H[1-5LMBSF]|EU|TF|RU|E[1-9])-|SL-13[1-9]|LU-12[5-9]|LU-13|MA-10[5-9]|MA-1[123]|PO-10[89]|PO-11|PO-12')
LANGS = ['pt-AO', 'pt-PT', 'pt-BR', 'en']
def lines(new=False):
    """[{code, part, who, manner, text: {language: words}}] in the order of the game. `new`: only those that have not been recorded yet."""
    rows = list(csv.DictReader(open(HERE + '/../guiao.csv', encoding='utf-8-sig'), delimiter=';')); T = {}; [T.update(m.T) for m in (A, b_luanda, c_maiombe, d_porto, e_serra, f_novas)]; T.update(SEASON); first, turn, out = {}, {}, []
    for r in rows:
        code, pt = r['codigo'], r['texto']; more = pt == MORE; first.setdefault(pt, code); n = turn[pt] = turn.get(pt, -1) + 1
        own = []
        if more: ao, br, en = A.MORE.get(r['personagem']) or A.MORE_[sum(map(ord, r['personagem'])) % len(A.MORE_)]; how = ''
        else: ao, br, en, how, *own = T[first[pt]]; ao = ao[n % len(ao)] if isinstance(ao, tuple) else ao
        out.append(dict(code=code, part=r['parte'], who=r['personagem'], how=how, text={'pt-AO': ao, 'pt-PT': europeu(own[0] if own else pt), 'pt-BR': br, 'en': en}))
    left = set(T) - {first[p] for p in first}; assert not left, left
    return [l for l in out if LATEST.match(l['code'])] if new else out
