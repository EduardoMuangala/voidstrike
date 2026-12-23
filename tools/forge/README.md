# Forge

Tudo o que se vê e ouve na página `bodycam.html` é feito por estes scripts, sem modelos nem texturas de terceiros.

| Script | Produz |
|---|---|
| `people.py guard\|arms\|nery\|kessel\|brandt\|varela <saida.glb>` | guarda, braços do jogador e os alvos de cada missão, todos com o mesmo esqueleto |
| `carbine.py gun\|mag <saida.glb>` | carabina e carregador |
| `guns.py pistol\|shotgun\|marksman\|frag\|smoke\|flash <saida.glb>` | as outras armas e as granadas |
| `props.py cup\|flask\|vial\|ledger\|folder\|load <saida.glb>` | objetos das missões (`all` com `%` no nome faz todos) |
| `node lod.mjs` | versões leves dos modelos para ver ao longe (`lods.json`); correr depois de refazer um modelo |
| `textures.py <pasta> [nomes]` | paredes, chão, contentores, asfalto molhado, soalho, mármore, relva… |
| `level.py edificio\|cais\|encosta <pasta> [amostras] [tamanho]` | um mapa: geometria, colisões, luz pré-calculada com e sem eletricidade (Cycles) e sondas de luz |
| `node lines.mjs > falas.json` e `voices.py falas.json <voz.onnx> <pasta>` | todas as falas do jogo, a partir dos textos em `src/ops/missions.ts` |

Preparar (Python 3.13):

```bash
pip install numpy scipy scikit-image xatlas fast-simplification pillow bpy
```

```bash
pip install piper-tts pyworld imageio-ffmpeg "setuptools<81"
```

As vozes vêm do modelo português `pt_PT-tugão-medium` do Piper, treinado com gravações CC0
(<https://huggingface.co/rhasspy/piper-voices>). Cada personagem é essa voz com outro timbre.
Quem mudar uma fala tem de voltar a correr os dois scripts, senão essa fala aparece só escrita.

Os resultados estão em `public/ops/`, por isso o jogo compila sem Python. `level.py` também grava `raw.npz`
(luz em bruto) na pasta de saída; não é preciso publicá-lo. Valores usados: 64 amostras, 1400.
