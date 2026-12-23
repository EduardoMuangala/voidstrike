# Forge

Tudo o que se vê e ouve na página `bodycam.html` é feito por estes scripts, sem modelos nem texturas de terceiros.

| Script | Produz |
|---|---|
| `folk.py <nome> <saida.glb>` | toda a gente da campanha: alvos, guardas, trabalhadores, convidados. Os nomes e a roupa de cada um estão em `CAST`. `bracos` faz os braços do jogador, `cabeca:<nome>` só a cabeça, para ver depressa |
| `people.py guard <saida.glb>` | os guardas do treino, e o esqueleto que todos partilham |
| `carbine.py gun\|mag`, `guns.py ak\|pistol\|shotgun\|marksman\|frag\|smoke\|flash` | armas e granadas |
| `props.py <nome> <saida.glb>` | objetos: carros, comboio, lancha, bois, portas, copos… (`all` com `%` no nome faz todos) |
| `node lod.mjs` | versões leves dos modelos para ver ao longe (`lods.json`). Correr sempre depois de refazer uma pessoa ou arma, senão aparecem rasgadas |
| `leaves.py <pasta>` | folhas para as plantas |
| `textures.py <pasta> [nomes]` | paredes, chão, calçada portuguesa, telha, balastro, capim… |
| `level.py ilha\|maiombe\|lobito\|leba\|edificio <pasta> [amostras] [tamanho]` | um lugar: geometria, relevo, colisões, portas, plantas, luz pré-calculada com e sem eletricidade (Cycles) e sondas de luz. Cada província tem o seu ficheiro |
| `node lines.mjs > falas.json` e `voices.py falas.json <voz.onnx> <pasta>` | todas as falas do jogo, a partir dos textos em `src/ops/missions.ts` |

| Missão | Lugar | O que fica onde |
|---|---|---|
| Luanda | `ilha.py` | clube de praia na Ilha: avenida, restaurante, cozinha, pista, VIP, escritório, praia e pontão |
| Cabinda | `maiombe.py` | floresta do Maiombe: rio, serração, acampamento, jaulas e casa sobre estacas |
| Benguela | `lobito.py` | Porto do Lobito: portão, contentores, despacho, armazém, linha do comboio, cais e navio |
| Huíla | `leba.py` | casa do general à beira da Serra da Leba, com a estrada das curvas lá em baixo |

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
(luz em bruto) na pasta de saída; não é preciso publicá-lo. Valores usados: 64 amostras e 1400 no edifício, 8 ou 9 amostras e 1400 a 1500 nos lugares grandes.

O contorno de Angola no menu vem da Natural Earth (domínio público).
