"""The pack for making the voices at ElevenLabs: `python -m eleven.pacote <outdir> [novas]`, from tools/forge, and then the same with `zip`
at the end. With `novas` it holds only the lines that came after the first recording: those without a time in guiao.csv.

Out comes a folder, and a zip of it, with a page that makes all the lines by itself (gerador.html with the words inside), a workbook with
every line in four languages, the same lines voice by voice for whoever pastes them by hand, and a text to be read for cloning a voice.
What comes back goes into the game with `python pack.py cut guiao.csv lines.json <folder> ../../public/ops/voz/<language>`."""
import json, os, re, shutil, sys, unicodedata, zipfile
sys.dont_write_bytecode = True
import falas
from eleven.vozes import VOZES, OF, LINGUAS, SOTAQUE, GIRIAS
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
HERE = os.path.dirname(os.path.abspath(__file__)); NAME, NOVO = 'palanca_vozes', 'palanca_vozes_das_historias'
quote = lambda t: t.replace('«', '“').replace('»', '”')
slug = lambda t: re.sub(r'\W+', '_', unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().strip()).strip('_')

LEIA = """PALANCA: VOZES PARA GERAR NA ELEVENLABS

São {FALAS} falas, em quatro línguas: angolano com gírias, português de Portugal, brasileiro e inglês.


O CAMINHO RÁPIDO (a página faz tudo)

1. Tira tudo do zip e abre 2_gerador_de_vozes.html com o Chrome ou o Edge.
2. Vai a elevenlabs.io/app/developers/api-keys e cria uma chave. Em Expire After escolhe uns dias, para ela deixar de servir depois.
3. Cola a chave na página e carrega em Ligar. A chave vai só para a ElevenLabs. Não a mandes a mais ninguém, nem a mim.
4. Escolhe a língua e carrega em «Escolher por mim». A página distribui 19 vozes pelas {GENTE} personagens.
5. Carrega em «Testar uma fala de cada voz». Ouve, e troca as que não gostares.
6. Carrega em «Gerar tudo» e espera. Se fechares a página, o que já está feito fica guardado.
7. Descarrega o zip, junta-o à conversa e diz qual é a língua. Eu ponho no jogo.


O ANGOLANO

O sotaque vem da voz, não do texto. Tens duas maneiras:
- Vozes da biblioteca com sotaque «African» em português. A página já as procura.
- Clonar amigos angolanos, com autorização deles. É o que soa mais verdadeiro. Cada um lê o ficheiro 5 em voz alta, num sítio calmo.
  Depois, na ElevenLabs: Voices, botão +, Instant Voice Clone. Pede o plano Starter ou acima.
  Volta a carregar em Ligar, e as vozes aparecem na página, em «As minhas vozes».


CRÉDITOS (preços da ElevenLabs em dezembro de 2026)

Com o modelo Eleven v4, cada letra custa 1 crédito. Cada língua pede cerca de {CADA} mil, e as quatro juntas cerca de {TODAS} mil.
O Starter dá 30 mil créditos por mês e o Creator dá 121 mil. A página mostra quanto tens e quanto falta, antes de gastar.
O plano grátis não chega: dá 10 mil, não deixa usar aqui as vozes da biblioteca, e só permite uso não comercial, com o nome da ElevenLabs à vista.


O QUE HÁ NO ZIP

2_gerador_de_vozes.html           a página que gera tudo
3_guiao_completo.xlsx             todas as falas nas quatro línguas, as vozes e o significado das gírias
4_textos_para_copiar              os mesmos textos, voz a voz, para quem prefere colar à mão
5_texto_para_clonar_vozes.txt     o texto que os teus amigos leem


À MÃO, SEM A PÁGINA

Abre a pasta 4, escolhe a língua e a voz. Cola uma fala de cada vez em Text to Speech, com o modelo Eleven v4.
Guarda cada som com o código no nome, por exemplo LU-034.mp3, e manda-me a pasta.
As palavras entre [ ] dizem ao Eleven v4 como se fala. Ele não as lê em voz alta.
"""
NOVAS = """PALANCA: AS VOZES DAS HISTÓRIAS, DE LUANDA E DO PRÓPRIO PALANCA

Este zip substitui o anterior. Tem tudo o que ainda falta gravar.

São {FALAS} falas novas: a narração dos oito filmes de abertura e do filme final, toda a gente da Maianga, do São Paulo, do Rangel e do Mussulo,
e tudo o que o Palanca diz: quando lhe dão um tiro, quando responde às pessoas e quando regateia o preço.
Este pacote é só de {LINGUA}. Cada língua tem o seu, com as suas vozes. Não mistures: uma voz do Brasil não serve para Portugal nem para Angola.
As falas que já gravaste estão no jogo. Não é preciso repetir nenhuma.


COMO FAZER

1. Usa as mesmas 18 vozes da primeira vez. O número é o mesmo: V06 continua a ser o velho com histórias, V11 o barulhento, e assim por diante.
2. Há uma voz nova, a V19: o Palanca. Conta a história nos filmes e fala durante o jogo. É a mesma pessoa, por isso é a mesma voz. É a que mais se ouve.
3. As palavras entre [ ] dizem como se fala. Não são para ler em voz alta.
4. Guarda cada som em MP3 com o código no nome, por exemplo MG-027.mp3 ou H1-01.mp3, tudo numa pasta com o nome {PASTA}

5. Faz um zip dessa pasta e manda-mo aqui. Eu ponho no jogo, só nesta língua.

Podes mandar por partes. Por ordem de importância: primeiro EU (o que ele diz quando leva um tiro), depois H (a narração), depois MG, SP, RG e MU (as pessoas), e no fim E1 a E8.


OS TEMPOS

Ao lado de cada fala está quanto ela deve durar, em segundos. É uma conta feita pelo tamanho do texto, não uma medida.
Não tens de acertar ao segundo: nos filmes, cada imagem espera que a voz acabe.
A folha «Filmes» do guião mostra a que segundo entra cada frase, filme a filme.


OS CÓDIGOS

H1 Maianga, H2 São Paulo, H3 Rangel, H4 Mussulo, HL Luanda (Ilha), HM Maiombe, HB Benguela, HS Serra da Leba, HF o fim da temporada: a narração dos filmes
EU: o que o Palanca diz em qualquer missão
E1 Maianga, E2 São Paulo, E3 Rangel, E4 Mussulo, E5 Ilha, E6 Cabinda, E7 Lobito, E8 Huíla: as respostas do Palanca
MG Maianga, SP São Paulo, RG Rangel, MU Mussulo: as pessoas das missões. LU, MA, PO e SL são poucas: só as respostas ao regateio
SL-131: uma fala do Velho Lucas, que mudou com a história da taça


CRÉDITOS

Com o modelo Eleven v4, cada letra custa 1 crédito. Este pacote pede cerca de {CADA} mil.


O QUE HÁ NO ZIP

2_gerador_de_vozes.html     a página que gera tudo, se usares a tua conta da ElevenLabs
3_guiao_completo.xlsx       as falas novas nesta língua, com a voz e o tempo de cada uma
4_textos_para_copiar        os mesmos textos, voz a voz
"""
CLONAR = """TEXTO PARA CLONAR UMA VOZ ANGOLANA

Para quem lê: grava com o telemóvel, num quarto calmo, a um palmo da boca. Lê como quem conta a um amigo, sem pressa e sempre no mesmo tom.
Demora um minuto e meio. Só se clona a voz de quem deixou.

-----------------------------------------------------------------

Boa tarde, minha gente, tudo fixe? Hoje vou vos contar um mambo que aconteceu ontem à noite, aqui mesmo na banda. Eu já tava quase a dormir quando ouvi alguém a bater na porta. Toc, toc, toc. Perguntei: quem é? Ninguém respondeu. Fiquei ainda a ouvir, no escuro, que a luz tinha bazado outra vez.

Depois abri só um bocadinho, e quem é que eu vejo? A Dona Rosa, a kota que vende manga ali na esquina, com uma lanterna na mão e cara de quem não dormiu. «Mô filho», disse ela, «o teu primo tá a te procurar desde as seis. Diz que tem maka com o candongueiro, e que precisa de kumbu ainda hoje.»

Eu ri. Esse meu primo tem sempre maka com alguma coisa! Vesti a camisa, calcei os chinelos, e fomos os dois pela rua abaixo, devagar, a falar da vida. A noite tava bonita, com vento do mar e cheiro de peixe grelhado. Passámos na loja, na escola e no campo da bola.

No fim, não era maka nenhuma. Era o aniversário dele. Tava lá toda a gente, com música, funje, e um bolo deste tamanho. Olha, nunca me senti tão feliz e tão enganado ao mesmo tempo. Estamos juntos!
"""

def secs(l, k='pt-AO'):
    """About how long it takes to say. The stories go by the clock of the game (span in films.ts)."""
    t = l['text'][k]
    if l['who'] == 'Narrador': return round(max(4.5, len(t.split()) / 2.5 + 1.4 + len(re.findall(r'[.?!»]\s', t)) * .3) - 1.2, 1)
    return round(max(.8, len(t) / 14.5 + .3), 1)
def films(L):
    """Every picture of every story: when its sentence begins and ends."""
    out, at, last = [], 0, ''
    for l in L:
        if l['who'] != 'Narrador': continue
        if l['part'] != last: at, last = 0, l['part']
        s = secs(l, LINGUAS[0][0]); clock = lambda x: f'{int(x // 60)}:{x % 60:04.1f}'; out.append([l['part'][7:], l['code'], clock(at + .6), clock(at + .6 + s), s, quote(l['text'][LINGUAS[0][0]])]); at += s + 1.2
    return out
def heard(L): return [v for v in VOZES if any(OF[l['who']] == v[0] for l in L)]
def page(L):
    d = dict(lines=[dict(c=l['code'], w=l['who'], v=OF[l['who']], h=l['how'], t={x[0]: l['text'][x[0]] for x in LINGUAS}) for l in L], alias={g[0]: g[2] for g in GIRIAS if g[2]}, sotaque=SOTAQUE,
             voices=[dict(id=v[0], nome=v[1], g=v[2], age=v[3], idade=v[4], quem=v[5], jeito=v[6], en=v[7]) for v in heard(L)], langs=[dict(id=a, nome=b, iso=d_, accents=e, design=f) for a, b, _, d_, e, f in LINGUAS])
    s = open(HERE + '/gerador.html', encoding='utf-8').read(); assert s.count('/*DADOS*/null') == 1
    return s.replace('{FALAS}', str(len(L))).replace('/*DADOS*/null', json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))

INK, GOLD, PALE, FILL = '16211E', 'F0B13A', 'F4F1E8', 'FFF6CC'
F = lambda **k: Font(name='Arial', size=k.pop('size', 10), **k)
def sheet(wb, name, heads, widths, top=1):
    w = wb.create_sheet(name); line = Side(style='thin', color='D9D6CC')
    for i, (h, n) in enumerate(zip(heads, widths), 1): c = w.cell(top, i, h); c.font = F(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor=INK); c.alignment = Alignment(vertical='center', wrap_text=True); c.border = Border(bottom=line); w.column_dimensions[get_column_letter(i)].width = n
    w.row_dimensions[top].height = 30; w.freeze_panes = w.cell(top + 1, 1); w.sheet_view.showGridLines = False; w.page_setup.orientation = 'landscape'; w.page_setup.fitToWidth = 1; w.page_setup.fitToHeight = 0; w.sheet_properties.pageSetUpPr.fitToPage = True; w.print_title_rows = f'{top}:{top}'
    return w
def rows(w, data, top, bold=(), fill=()):
    line = Side(style='thin', color='E4E1D8')
    for i, r in enumerate(data):
        for j, x in enumerate(r, 1): c = w.cell(top + i, j, x); c.font = F(bold=j in bold); c.alignment = Alignment(vertical='top', wrap_text=True); c.border = Border(bottom=line); j in fill and setattr(c, 'fill', PatternFill('solid', fgColor=FILL))
def book(L, path):
    wb = Workbook(); a = wb.active; a.title = 'Como usar'; a.sheet_view.showGridLines = False; n = len(L) + 1; order = [x[0] for x in LINGUAS]
    f = sheet(wb, 'Falas', ['Código', 'Lugar', 'Voz', 'Personagem', 'Como se diz (Eleven v4)'] + [x[1] for x in LINGUAS] + ['Tempo, cerca de (s)'], [10, 17, 7, 19, 19, 52, 52, 52, 52, 11]); f.freeze_panes = 'F2'
    rows(f, [[l['code'], l['part'], OF[l['who']], l['who'], f"[{l['how']}]" if l['how'] else ''] + [quote(l['text'][k]) for k in order] + [secs(l)] for l in L], 2, bold=(1,)); f.auto_filter.ref = f'A1:J{n}'
    if films(L): rows(sheet(wb, 'Filmes', ['Filme', 'Código', 'Entra', 'Acaba', 'Tempo, cerca de (s)', 'Narração'], [18, 10, 10, 10, 12, 90]), films(L), 2, bold=(2,))
    v = sheet(wb, 'Vozes', ['Voz', 'Papel', 'Quem fala', 'Idade', 'Jeito', 'Falas', 'Descrição para o Voice Design (junta no início a frase da língua)'] + [f'A tua voz: {x[2]}' for x in LINGUAS], [7, 20, 32, 11, 38, 8, 62, 22, 22, 22, 22], 3)
    v['A1'] = 'Escreve nas células amarelas o nome da voz que escolheste para cada papel. A linha a itálico é só um exemplo.'; v['A1'].font = F(bold=True)
    rows(v, [['Ex.', 'Segurança', 'Segurança 1', '35 anos', 'Frases curtas, pouca paciência.', '', 'Male, 32-40. Good quality. Persona: experienced club doorman.', 'Mateus (clonado)', 'Rui, seco', 'Caio, firme', 'Marcus, stern']], 4)
    for c in v[4]: c.font = F(italic=True, color='8A8778')
    rows(v, [[x[0], x[1], ', '.join(x[5]), x[4], x[6], f'=COUNTIF(Falas!$C$2:$C${n},A{i})', x[7], '', '', '', ''] for i, x in enumerate(heard(L), 5)], 5, bold=(1, 2), fill=(8, 9, 10, 11)); v.freeze_panes = 'C4'
    g = sheet(wb, 'Gírias', ['Palavra', 'O que quer dizer', 'Como a página a escreve para a voz'], [20, 48, 36]); rows(g, [[x[0], x[1], x[2] or 'igual'] for x in GIRIAS], 2, bold=(1,))
    # ---- the first sheet: what there is, and how much of it
    a.column_dimensions['A'].width = 30; [setattr(a.column_dimensions[c], 'width', 18) for c in 'BCDE']
    a['A1'] = 'Palanca: guião das vozes'; a['A1'].font = F(size=16, bold=True); a['A2'] = 'Todas as falas do jogo que têm voz: ' + ', '.join(x[1] for x in LINGUAS) + '.'; a['A2'].font = F(color='5B6560')
    for i, h in enumerate(['Língua', 'Falas', 'Letras (créditos)', 'Sotaque na biblioteca'], 1): c = a.cell(4, i, h); c.font = F(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor=INK); c.alignment = Alignment(vertical='center', wrap_text=True)
    a.row_dimensions[4].height = 30; a.column_dimensions['D'].width = 26
    for i, x in enumerate(LINGUAS):
        r = 5 + i; q = get_column_letter(6 + i); a.cell(r, 1, x[1]); a.cell(r, 2, f'=COUNTA(Falas!{q}2:{q}{n})'); a.cell(r, 3, f'=SUMPRODUCT(LEN(Falas!{q}2:{q}{n}))+SUMPRODUCT(LEN(Falas!E2:E{n}))+COUNTIF(Falas!E2:E{n},"?*")'); a.cell(r, 4, x[4][0].title())
    a.cell(9, 1, 'Total'); a.cell(9, 2, '=SUM(B5:B8)'); a.cell(9, 3, '=SUM(C5:C8)')
    for r in range(5, 10):
        for c in range(1, 5): k = a.cell(r, c); k.font = F(bold=r == 9); k.number_format = '#,##0' if c in (2, 3) else 'General'; k.alignment = Alignment(indent=1 if c == 4 else 0); k.border = Border(bottom=Side(style='thin', color='D9D6CC'))
    notes = ['As letras contam também a direção entre [ ]. Com o Eleven v4, cada letra custa 1 crédito (preços da ElevenLabs em dezembro de 2026).', '', 'As folhas', 'Falas: uma linha por fala. O código é o nome do ficheiro de som, por exemplo LU-034.mp3. Podes filtrar por lugar, voz ou personagem.', 'Vozes: dezoito papéis para todas as personagens. As células amarelas são para escreveres as tuas escolhas.', 'Gírias: o que quer dizer cada palavra do angolano.', '', 'Os códigos', 'GU guia, SE seguranças e pessoal, LU Luanda, MA Maiombe, PO Porto, SL Serra da Leba.']
    for i, t in enumerate(notes): c = a.cell(11 + i, 1, t); c.font = F(bold=t in ('As folhas', 'Os códigos')); a.merge_cells(start_row=11 + i, start_column=1, end_row=11 + i, end_column=5); c.alignment = Alignment(wrap_text=True, vertical='top'); a.row_dimensions[11 + i].height = 28 if len(t) > 95 else 15
    a.page_setup.orientation = 'landscape'; wb.save(path)

def texts(L, out):
    for i, (k, name, short, iso, acc, design) in enumerate(LINGUAS, 1):
        d = f'{out}/{i}_{slug(short).lower()}'; os.makedirs(d)
        for v in heard(L):
            own = [l for l in L if OF[l['who']] == v[0]]; b = [f'VOZ {v[0][1:]}: {v[1].upper()}', f"Quem fala: {', '.join(v[5])} ({v[4]})", f'Jeito: {v[6]}', f'Falas: {len(own)}', '', 'Descrição para o Voice Design:', f'{design} {v[7]}', '', 'Cola uma fala de cada vez, com o modelo Eleven v4, e guarda o som com o código no nome.', '', '=' * 60, '']
            for l in own: b += [f"{l['code']}   (cerca de {str(secs(l, k)).replace('.', ',')} s)", (f"[{l['how']}] " if l['how'] else '') + quote(l['text'][k]), '']
            open(f'{d}/{v[0]}_{slug(v[1])}.txt', 'w', encoding='utf-8-sig', newline='\r\n').write('\n'.join(b))

def main(out, new=False):
    global LINGUAS
    every = LINGUAS
    # what came later goes out one language at a time, so that nobody mixes them
    for x in every if new else [None]:
        if x: LINGUAS = [x]
        one(out, new, f'{NOVO}_{slug(x[2]).lower()}' if x else NAME)
    LINGUAS = every
def one(out, new, called):
    L = falas.lines(new); root = f'{out}/{called}'; shutil.rmtree(root, ignore_errors=True); os.makedirs(root); cost = {k: sum(len(l['text'][k]) + (len(l['how']) + 3 if l['how'] else 0) for l in L) for k in (x[0] for x in LINGUAS)}
    put = lambda f, t: open(f'{root}/{f}', 'w', encoding='utf-8-sig', newline='\r\n').write(t)
    text = NOVAS if new else LEIA
    for a, b in dict(CADA=round(max(cost.values()) / 1000), TODAS=round(sum(cost.values()) / 1000), FALAS=len(L), SONS=4 * len(L), GENTE=len({l['who'] for l in L}), LINGUA=LINGUAS[0][1], PASTA=slug(LINGUAS[0][2]).lower()).items(): text = text.replace('{' + a + '}', str(b))
    put('1_LEIA-ME.txt', text); new or put('5_texto_para_clonar_vozes.txt', CLONAR)
    open(f'{root}/2_gerador_de_vozes.html', 'w', encoding='utf-8').write(page(L)); book(L, f'{root}/3_guiao_completo.xlsx'); texts(L, f'{root}/4_textos_para_copiar'); print(root, cost, sum(cost.values()))
def pack(out, new=False):
    for name in [f'{NOVO}_{slug(x[2]).lower()}' for x in LINGUAS] if new else [NAME]:
        z = f'{out}/{name}.zip'
        with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as f:
            for d, _, fs in sorted(os.walk(f'{out}/{name}')): [f.write(os.path.join(d, x), os.path.relpath(os.path.join(d, x), out)) for x in sorted(fs)]
        print(z, os.path.getsize(z) // 1024, 'KB', len(zipfile.ZipFile(z).namelist()), 'ficheiros')
if __name__ == '__main__': (pack if 'zip' in sys.argv[2:] else main)(sys.argv[1], 'novas' in sys.argv[2:])
