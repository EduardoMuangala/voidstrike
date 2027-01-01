"""One pack with every line that is heard in the game as it is now, for whoever records all of it anew: `python -m eleven.tudo lines.json <outdir>`.
Three languages, each in a folder of its own: Portugal, Brazil and English. What the game no longer says is left out.
With `novas` at the end it holds only those that nobody has recorded yet."""
import csv, json, os, shutil, sys, zipfile
sys.dont_write_bytecode = True
import falas, pack
from eleven import pacote as K, vozes
from eleven.vozes import OF, VOZES
from openpyxl import Workbook
THREE = [('pt-PT', '1_portugues_de_portugal', 'Português de Portugal'), ('pt-BR', '2_portugues_do_brasil', 'Português do Brasil'), ('en', '3_ingles', 'Inglês')]
HOW = {'natural, in conversation': 'natural, em conversa', 'low, clear, close to the ear': 'baixo e claro, ao ouvido', 'loud, alert': 'voz alta, em alerta', 'weak': 'sem forças'}
LEIA = """PALANCA: TODAS AS FALAS DO JOGO

São {N} falas em cada língua: português de Portugal, português do Brasil e inglês. Estão cá todas, também as que o jogo já tem gravadas.
Não há português de Angola neste pacote.

NOVO NESTE PACOTE: {C} falas com código C (CG, C1 a C5, CL, CM, CB, CS). São as conversas que se ouvem de passagem, o que os seguranças dizem
uns aos outros, os recados e os avisos do Imbondeiro. Até aqui só apareciam escritas. Se já gravaste as outras, grava só estas.


O CAMINHO RÁPIDO: a página gera tudo

1. Tira tudo do zip e abre gerador_de_vozes.html com o Chrome ou o Edge.
2. Em elevenlabs.io/app/developers/api-keys cria uma chave e cola-a na página. A chave vai só para a ElevenLabs. Não a mandes a mais ninguém, nem a mim.
3. Escolhe a língua e carrega em «Escolher por mim». A página distribui as vozes pelas personagens.
4. Carrega em «Testar uma fala de cada voz», ouve, e troca as que não gostares.
5. Carrega em «Gerar tudo». A página mostra quantos créditos gasta antes de começar. Se a fechares, o que está feito fica guardado.
6. Descarrega o zip e manda-mo. Repete para cada língua.


À MÃO, OU COM PESSOAS

1. Escolhe a língua, e uma voz para cada personagem. O Palanca e o Narrador são a mesma pessoa: usa a mesma voz.
2. Grava cada fala num ficheiro com o código no nome, por exemplo BA-014.mp3
3. O que está entre [ ] diz como se fala. Não é para ler.
4. Junta os ficheiros de uma língua num zip, diz qual é a língua, e manda-mo. Eu ponho no jogo.

Podes mandar por partes. O que faltar fica como está agora no jogo.
O tempo ao lado de cada fala é aproximado. O jogo espera sempre que a voz acabe.


COMO ESTÁ ARRUMADO

Cada língua tem a sua pasta. Lá dentro há:
  todas_as_falas.xlsx     uma folha com tudo: código, quem fala, como se diz, quanto demora, e o texto
  todas_as_falas.csv      o mesmo, para programas
  por_personagem          um ficheiro de texto por voz, com as falas dessa voz seguidas
  por_missao              um ficheiro de texto por missão, pela ordem do jogo


O QUE NÃO ESTÁ CÁ

O que se lê e ninguém diz: papéis, cartazes, notas do caderno, objetivos e botões.


OS CÓDIGOS

{CODES}
"""
NOVAS = """PALANCA: FALAS NOVAS, AINDA SEM VOZ

São {N} falas em cada língua: português de Portugal, português do Brasil e inglês.
São só as que ainda não têm voz, e cinco do filme da Baía (H5) que mudaram de texto. As que já têm a voz certa não estão cá.


"""
def main(lines, out, new=False):
    L = json.load(open(lines)); called = 'palanca_falas_novas' if new else 'palanca_todas_as_falas'
    if new:
        made = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/../../../public/ops/voz/pt/index.json'))
        # a picture of a film keeps its code when it is written anew, so what was recorded is compared with what is said now
        def owed(s, l): e = made.get(s, {}).get(f"{pack.V.who(l)}|{l['text']}") or [0, 0]; return not e[1] or ('say' in l and len(e) > 3 and e[3] != falas.europeu(l['say']))
        L = {s: [l for l in ls if owed(s, l)] for s, ls in L.items()}
    T = {l['code']: l for l in falas.lines()}; code = pack.coded(os.path.dirname(os.path.abspath(__file__)) + '/../guiao.csv')[1]; own, seen, lost = [], set(), []
    for s, ls in L.items():
        for l in ls:
            c = code(s, l) or next((k for k, x in T.items() if x['part'] == pack.SETS[s][1] and False), None)
            if not c or c not in T: lost.append((s, l['text'])); continue
            if c not in seen: seen.add(c); own.append(T[c])
    assert not lost, lost[:10]
    root = f'{out}/{called}'; shutil.rmtree(root, ignore_errors=True); os.makedirs(root)
    parts = list(dict.fromkeys(l['part'] for l in own)); codes = '\n'.join(f"{next(l['code'] for l in own if l['part'] == p).split('-')[0]:4} {p} ({sum(l['part'] == p for l in own)} falas)" for p in parts)
    open(root + '/LEIA-ME.txt', 'w', encoding='utf-8-sig', newline='\r\n').write((NOVAS + LEIA[LEIA.index('O CAMINHO RÁPIDO'):].replace('todas_as_falas.', 'falas_novas.') if new else LEIA).replace('{N}', str(len(own))).replace('{C}', str(sum(l['code'][0] == 'C' for l in own))).replace('{CODES}', codes))
    K.LINGUAS = [x for x in K.LINGUAS if x[0] in {t[0] for t in THREE}]; open(root + '/gerador_de_vozes.html', 'w', encoding='utf-8').write(K.page(own))
    for k, folder, name in THREE:
        d = f'{root}/{folder}'; os.makedirs(d + '/por_personagem'); os.makedirs(d + '/por_missao'); row = lambda l: [l['code'], l['part'], l['who'], OF[l['who']], HOW.get(l['how'], l['how']), K.secs(l, k), K.quote(l['text'][k])]; heads = ['Código', 'Onde', 'Quem fala', 'Voz', 'Como se diz', 'Tempo, cerca de (s)', name]
        with open(d + ('/falas_novas.csv' if new else '/todas_as_falas.csv'), 'w', newline='', encoding='utf-8-sig') as f: w = csv.writer(f, delimiter=';'); w.writerow(heads); w.writerows(row(l) for l in own)
        wb = Workbook(); wb.remove(wb.active); w = K.sheet(wb, 'Falas', heads, [11, 24, 20, 7, 26, 11, 110]); K.rows(w, [row(l) for l in own], 2, bold=(1,)); w.auto_filter.ref = f'A1:G{len(own) + 1}'
        v = K.sheet(wb, 'Vozes', ['Voz', 'Papel', 'Quem fala', 'Idade', 'Jeito', 'Falas'], [7, 22, 60, 12, 70, 8]); K.rows(v, [[x[0], x[1], ', '.join(p for p in x[5] if any(l['who'] == p for l in own)), x[4], x[6], sum(OF[l['who']] == x[0] for l in own)] for x in VOZES if any(OF[l['who']] == x[0] for l in own)], 2, bold=(1, 2)); wb.save(d + ('/falas_novas.xlsx' if new else '/todas_as_falas.xlsx'))
        say = lambda l: f"{l['code']}   {l['who']}   (cerca de {str(K.secs(l, k)).replace('.', ',')} s)\n" + (f"[{HOW.get(l['how'], l['how'])}] " if l['how'] else '') + K.quote(l['text'][k]) + '\n'
        put = lambda p, head, ls: open(p, 'w', encoding='utf-8-sig', newline='\r\n').write(f'{head}\n{name}: {len(ls)} falas\n\n' + '\n'.join(map(say, ls)))
        for x in VOZES:
            ls = [l for l in own if OF[l['who']] == x[0]]
            if ls: put(f"{d}/por_personagem/{x[0]}_{K.slug(x[1])}.txt", f"VOZ {x[0][1:]}: {x[1].upper()}\nQuem fala: {', '.join(dict.fromkeys(l['who'] for l in ls))} ({x[4]})\nJeito: {x[6]}", ls)
        for i, p in enumerate(parts, 1): put(f'{d}/por_missao/{i:02}_{K.slug(p)}.txt', p.upper(), [l for l in own if l['part'] == p])
    z = root + '.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as f:
        for a, _, fs in sorted(os.walk(root)): [f.write(os.path.join(a, x), os.path.relpath(os.path.join(a, x), out)) for x in sorted(fs)]
    print(len(own), 'falas,', os.path.getsize(z) // 1024, 'KB', len(zipfile.ZipFile(z).namelist()), 'ficheiros'); print(codes)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], 'novas' in sys.argv[3:])
