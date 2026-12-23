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
| `level.py ilha\|maiombe\|porto\|leba\|edificio <pasta> [amostras] [tamanho]` | um lugar: geometria, relevo, colisões, portas, plantas, luz pré-calculada com e sem eletricidade (Cycles) e sondas de luz. Cada província tem o seu ficheiro |
| `node lines.mjs > falas.json` e `voices.py falas.json <pasta do modelo> <pasta> [grupos]` | todas as falas do jogo, a partir dos textos em `src/ops/missions.ts`, já como saem de um rádio |

| Missão | Lugar | O que fica onde |
|---|---|---|
| Luanda | `ilha.py` | clube Maré Alta, na Ilha: avenida, restaurante, cozinha, pista, VIP, escritório, praia e pontão |
| Cabinda | `maiombe.py` | floresta do Maiombe: rio, serração, acampamento, jaulas e casa sobre estacas |
| Benguela | `porto.py` | porto comercial: portão, contentores, despacho, armazém, linha do comboio, cais e navio |
| Huíla | `leba.py` | Serra da Leba: 1,2 km de estrada com ganchos, que se sobe de jipe (`src/ops/drive.ts`), e a casa do general lá em cima |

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
O rádio é feito a seguir: microfone saturado, banda estreita, altifalante pequeno, estática, tramas perdidas, o clique do botão e o ruído ao largar.
Quem mudar uma fala tem de voltar a correr os dois scripts, senão essa fala aparece só escrita. Com a variável `VOICES=<pasta>`
as gravações ficam guardadas e só se fazem as que faltam.

Os resultados estão em `public/ops/`, por isso o jogo compila sem Python. `level.py` também grava `raw.npz`
(luz em bruto) na pasta de saída; não é preciso publicá-lo. Valores usados: 64 amostras e 1400 no edifício, 8 ou 9 amostras e 1400 a 1500 nos lugares grandes.

O contorno de Angola no menu vem da Natural Earth (domínio público).
