# Forge

Tudo o que se vê na página `bodycam.html` é gerado por estes scripts, sem modelos nem texturas de terceiros.

| Script | Produz |
|---|---|
| `people.py guard\|arms <saida.glb>` | guarda completo e braços do jogador, com o mesmo esqueleto |
| `carbine.py gun\|mag <saida.glb>` | carabina e carregador |
| `node lod.mjs` | versões leves dos modelos para ver ao longe (`lods.bin`, `lods.json`); correr depois de refazer um modelo |
| `textures.py <pasta>` | paredes, chão, madeira, metal, cartão, tecido |
| `level.py <pasta> [amostras] [tamanho]` | edifício, colisões, luz pré-calculada (Cycles) e sondas de luz |

Preparar (Python 3.13):

```bash
pip install numpy scipy scikit-image xatlas fast-simplification pillow bpy
```

Os resultados estão em `public/ops/`, por isso o jogo compila sem Python. `level.py` também grava `raw.npz`
(luz em bruto) na pasta de saída; não é preciso publicá-lo. Valores usados: 128 amostras, 2048.
