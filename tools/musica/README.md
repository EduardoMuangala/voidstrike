# A música

Tudo o que se ouve no menu e por baixo das histórias é composto por `compor.py`, som a som. Não há gravações de ninguém, tirando as falas do próprio jogo (o Nelo do candongueiro, no kuduro).

```bash
python compor.py ../../public/ops/som candongueiro semba mukixi calma festa
```

Precisa de `numpy`, `scipy` e `ffmpeg`. Demora uns 20 segundos por música.

| Ficheiro | No menu | O que é |
|---|---|---|
| `candongueiro.mp3` | Vais ou ficas? | Kuduro, 140 bpm. Batida "Zaire" no início e "Soca" nas partes de dança, com a melodia de tambor de cinco toques. Os padrões vêm do estudo de Stefanie Alisch, *EDM Analysis by Synthesis: The Case of Angolan Kuduro* (Universidade Humboldt, 2021). |
| `semba.mp3` | Domingo na Ilha | Semba, 106 bpm: duas guitarras, baixo, ngomas e dikanza sem parar. |
| `mukixi.mp3` | A palanca dança | Compasso 12/8: duas kissanges, marimba, ngomas, sino, palmas e vozes. |
| `calma.mp3`, `festa.mp3` | (histórias) | As duas metades da dança, com 28,8 s cada e o mesmo compasso, para passar de uma à outra a meio de um filme. |
| `tensao.mp3` | (histórias) | O mesmo compasso, só com um tambor que parece um coração. |
