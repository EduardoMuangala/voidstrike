# Forge

Tudo o que se vê e ouve na página `bodycam.html` é feito por estes scripts, sem modelos nem texturas de terceiros.

| Script | Produz |
|---|---|
| `folk.py <nome> <saida.glb>` | toda a gente da campanha: alvos, guardas, trabalhadores, convidados. Os nomes e a roupa de cada um estão em `CAST`. `bracos` faz os braços do jogador, `cabeca:<nome>` só a cabeça, para ver depressa |
| `node retratos.mjs [nomes]` | as fotografias dos alvos na ficha de cada missão (`public/ops/people/<nome>.webp`), tiradas aos próprios modelos com luz de estúdio. Precisa do jogo a correr (`LUGAR=http://localhost:5173/`) |
| `people.py guard <saida.glb>` | os guardas do treino, e o esqueleto que todos partilham |
| `carbine.py gun\|mag`, `guns.py ak\|pistol\|shotgun\|marksman\|frag\|smoke\|flash` | armas e granadas |
| `props.py <nome> <saida.glb>` | objetos: carros, comboio, lancha, bois, portas, copos… (`all` com `%` no nome faz todos) |
| `node lod.mjs` | versões leves dos modelos para ver ao longe (`lods.json`). Correr sempre depois de refazer uma pessoa ou arma, senão aparecem rasgadas |
| `leaves.py <pasta>` | folhas para as plantas |
| `logo.py <pasta>` | o nome do jogo desenhado, com dois chifres de palanca cruzados a fazer o A do meio (`logo.ts`, para `src/ops/`), e o ícone |
| `capa.py palanca\|serra\|foto\|luz <pasta> …` | a imagem que aparece quando alguém envia a ligação do jogo (`public/ops/partilha.jpg`): uma palanca negra na Serra da Leba, de manhã. Esculpe o animal e o pelo, tira a serra de `leba.py`, desenha com Cycles (uns 15 minutos em 2560 de largura) e junta o céu e a neblina |
| `textures.py <pasta> [nomes]` | paredes, chão, calçada portuguesa, telha, balastro, capim… |
| `level.py ilha\|maiombe\|porto\|leba\|edificio <pasta> [amostras] [tamanho]` | um lugar: geometria, relevo, colisões, portas, plantas, luz pré-calculada com e sem eletricidade (Cycles) e sondas de luz. Cada província tem o seu ficheiro |
| `node lines.mjs > falas.json` e `voices.py falas.json <pasta do modelo> <pasta> [grupos]` | todas as falas do jogo, a partir dos textos em `src/ops/missions.ts`, já como saem de um rádio |

Depois de refazer uma pessoa, uma arma ou um objeto: `node slim.mjs <ficheiro>` e `node lod.mjs`.

**Caras.** A cabeça é uma só, medida de frente e de perfil a cada altura (tabelas no princípio de `folk.py`), e cada pessoa tem a sua
cara nas linhas `who(...)`: `face` e `jaw` (largura), `chin`, `bone` (maçãs do rosto), `nose`, `bridge` (cana do nariz), `lips`, `mouth`,
`smile`, `eye`, `open_` e `slant` (olhos), `brow`, `thick` e `frown` (sobrancelhas e testa franzida), `age` (rugas e papos), `fat`, `beard`,
`moustache`, `hair` e `tuft`. O 1 é a medida normal, ou o 0 nas que podem ir para os dois lados. Os olhos são malhas próprias, para as pálpebras não se colarem a eles.

| Missão | Lugar | O que fica onde |
|---|---|---|
| Luanda | `ilha.py` | clube Maré Alta, na Ilha: avenida, restaurante, cozinha, pista, VIP, escritório, praia e pontão |
| Maiombe | `maiombe.py` | um estúdio de cinema na floresta: rio, aldeia, oficina de cenários, aves do filme e casa do produtor sobre estacas |
| Maiombe, de noite | `maiombe_noite.py` | o mesmo lugar às 22:20: lua fina, lâmpadas do gerador, candeeiros a petróleo na aldeia. Fica em `maps/maiombe_noite`, e só se carrega quando se escolhe a noite |
| Benguela | `porto.py` | porto comercial: portão, contentores, despacho, armazém, linha do comboio, cais e navio |
| Huíla | `leba.py` | Serra da Leba: 1,2 km de estrada com ganchos, que se sobe de jipe (`src/ops/drive.ts`), uma aldeia onde começa, e a casa do VIP lá em cima |

Preparar (Python 3.13):

```bash
pip install numpy scipy scikit-image xatlas fast-simplification pillow bpy
```

```bash
pip install piper-tts onnxruntime scipy imageio-ffmpeg
```

As vozes são do Kokoro (82M, Apache 2.0) com os pesos que o logus2k treinou para português europeu
(`model.onnx` e `config.json` de <https://huggingface.co/OpenVoiceOS-Model-Exports/styletts2-pt_pt_x_lisbon-tuga_kokoro-tugaphone>,
Apache 2.0) e as vozes de <https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX> em `voices/`. Cada personagem tem a sua.
Do `piper-tts` só se usa a transcrição fonética, que o script abre para a pronúncia de Angola: as vogais dizem-se todas e o r é enrolado.
Só tem voz o que é dito ao jogador: o Controlo no auricular, quem conversa com ele e quem o manda parar. O que os outros dizem
entre si aparece só escrito. Quem está à frente dele soa a sala; o Controlo passa por um auricular (banda estreita, um pouco de chiado, o clique).
Quem mudar uma fala tem de voltar a correr os dois scripts, senão essa fala aparece só escrita. Com a variável `VOICES=<pasta>`
as gravações ficam guardadas e só se fazem as que faltam. Cada língua tem a sua pasta em `public/ops/voz/`, e `linguas.json` diz quais aparecem no menu.

Para gravar as vozes noutro sítio, `pack.py film` faz um vídeo com todas as falas (código, personagem, tom e texto) e o guião em CSV.
O guião da última gravação está em `guiao.csv`. `pack.py cut` traz de volta o vídeo dobrado com a mesma duração, ou ficheiros soltos com o código no nome (`LU-034.mp3`):

```bash
node lines.mjs > lines.json
```

```bash
python voices.py lines.json <pasta do modelo> ../../public/ops/voz/pt
```

```bash
python pack.py film lines.json <pasta do modelo> <pasta de saída>
```

```bash
python pack.py cut guiao.csv lines.json <vídeo, som ou pasta> ../../public/ops/voz/en
```

As conversas de passagem (`conversa*`) só têm voz em português de Portugal, do Brasil e em inglês. As vozes angolanas saíram do jogo; os textos continuam em `falas/`. As falas em angolano, brasileiro e inglês estão em `falas/`, por código, ao lado do guião em português de Portugal. `eleven/` faz com elas o
pacote para a ElevenLabs: uma página que gera tudo com a chave de quem a abre (`gerador.html`), a folha com todas as línguas e os textos voz a voz.
A chave nunca fica guardada. O zip que a página devolve entra no jogo com `pack.py cut`, e a língua junta-se a `linguas.json`.

```bash
python -m eleven.pacote <pasta de saída>
```

As falas que entraram depois da primeira gravação não têm tempo em `guiao.csv` e estão em `falas/f_novas.py`. Para pedir só essas, acrescenta-se `novas`; com `zip` no fim
faz-se o zip da pasta que já lá está. `pack.py cut` com uma pasta de poucas falas junta-as às que o jogo tem, sem mexer nas outras. No fim `pack.py words` põe as legendas da
língua ao lado dos sons, também nas falas que ainda não têm voz:

```bash
python -m eleven.pacote <pasta de saída> novas
```

```bash
python pack.py words ../../public/ops/voz/ao/index.json lines.json pt-AO
```

Os resultados estão em `public/ops/`, por isso o jogo compila sem Python. `level.py` também grava `raw.npz`
(luz em bruto) na pasta de saída; não é preciso publicá-lo. Valores usados: 64 amostras e 1400 no edifício, 8 ou 9 amostras e 1400 a 1500 nos lugares grandes.

O contorno de Angola no menu vem da Natural Earth (domínio público).

As fotografias da entrada (`public/ops/fundo/`) são as únicas imagens de fora: Serra da Leba (Tubarones Photography, licença Pexels), Quedas de Kalandula
(L. Willms, CC BY-SA 3.0), Marginal de Luanda (Iamdelcioborges, CC BY 4.0), Ilha de Luanda (Carlos César, licença Pexels) e Baía de Luanda (Dm Photography, licença Pexels).
A luz e a cor foram ajustadas, e na da Serra da Leba o céu continua para a esquerda. O nome e a licença aparecem no menu (`PLACES` em `src/ops/menu.ts`), e têm de lá ficar.

## A temporada de Luanda

- `bairro.py` tem as peças de uma cidade: casas, prédios, postes, fios e passeios. Com elas fazem-se `maianga.py`, `saopaulo.py`, `rangel.py`, `mussulo.py` e `baia.py`. O Mussulo tem duas margens, com água no meio. Na Baía tudo está em anéis à volta de um centro: um sítio diz-se pelo ângulo e pela distância ao meio (`P` em `src/ops/tales/baia.ts`).
- O contorno de Luanda no menu vem do OpenStreetMap (© colaboradores do OpenStreetMap, ODbL).
- **A cidade à volta vem das ruas verdadeiras.** `python cidade_real.py <pasta com os .osm> maianga saopaulo rangel` lê um pedaço do OpenStreetMap (© colaboradores do OpenStreetMap, ODbL) e escreve `cidades/<mapa>.json`: prédios ao longo das ruas reais, com a planta verdadeira onde ela existe. `B.real('<mapa>')` põe-nos no lugar e `src/ops/cidade.ts` desenha-os. A zona onde se joga tem o desenho das missões, não o do mapa real. O crédito está no menu e tem de lá ficar.
- `casa(...)` escolhe entre casa nova, vivenda de telha com arco e persianas, casa com chapa de zinco e casa de laje (`MIX`, ou `look='nova' | 'vivenda' | 'zinco'`). `predio(..., novo='trop')` é o bloco dos anos 60 com lâminas de betão e cobogó. `lar` é uma casa mobilada onde se entra; de noite leva `luz='lampw'`.
- `beyond` no `PLACE` diz quanta luz se guarda nas fachadas do outro lado da avenida. Com o valor antigo (.15) ficavam escuras.
- A cor `cream` é de tecido; o reboco dessa cor chama-se `creme`.
- Trânsito: `mota_gente` (moto-táxi com condutor), `mota` e `turismo` estão em `props.py`; as linhas estão em `life.lanes` de cada missão. Uma paragem com `rank: true` em `src/ops/streets.ts` é uma praça de táxi com fila que anda.
- `src/ops/cartazes.ts` tem os cartazes, os murais e as placas das ruas; `ceu.ts` o avião, o helicóptero e os pássaros; `mexe.ts` os carros com alarme, as portas onde se bate, a gasosa, a torneira, o rádio e a bola.
- Em `folk.py`, `hair` pode ser também `liso` e `comprido`, e `iris` dá a cor dos olhos. Quem é de pele clara está em `FAIR` (`src/ops/crowd.ts`), e `mix` em `crowds.ts` diz quem deles anda em cada lugar.
- O molde `toro` está deitado ao longo do seu x; para empilhar troncos há `pile` em `porto.py`.
- `talhe.py` aperta mangas e ombros de cada pessoa depois de `folk.py`.
- `bolsos.py` faz o que se vê de perto, como a taça (`taca`), o molde (`molde`) e a bola (`bola`). `props.py` faz o barco (`bote`) e o motor (`motor`).
- Os materiais `vela`, `forja` e `propria` continuam acesos quando falta a luz.
- Depois de modelos novos: `slim.mjs` em cada um, e depois `lod.mjs`, que escreve um ficheiro pequeno por modelo em `public/ops/lod`.
- Quem enche cada lugar está em `src/ops/crowds.ts`, e é `src/ops/crowd.ts` que desenha essa gente. A travessia de barco, as boias e as avarias estão em `src/ops/sea.ts`.

## Plantas de verdade (`plantas/`)

Árvores, arbustos, feto e flores feitos a partir de digitalizações de plantas reais do [Poly Haven](https://polyhaven.com), em domínio público (CC0):
`tree_small_02`, `jacaranda_tree`, `searsia_lucida`, `fern_02`, `anthurium_botany_01`, `periwinkle_plant`, `flower_gazania`, `flower_ursinia`.

1. `python plantas/prep.py <digitalizações> <pasta>` — separa a madeira grossa e junta a folhagem em molhos;
2. `node plantas/bake.mjs <pasta> <nome>` — fotografa cada molho e escreve três versões, da mais fina à mais leve;
3. `python plantas/pack.py <pasta> public/ops/flora` — imagens em webp.
