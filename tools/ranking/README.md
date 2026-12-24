# Ranking e badges

O ranking vive no mesmo projeto Supabase do jogo antigo, com as mesmas contas. As tabelas dele começam todas por `mukixi_`.

## Ligar

1. Abrir o projeto no Supabase, **SQL Editor**, **New query**.
2. Colar o conteúdo de `supabase/mukixi.sql` e carregar em **Run**.

Pode correr-se outra vez sempre que for preciso: não apaga nada do que as pessoas ganharam. Enquanto não correr, a página do ranking diz que ainda não abriu e o jogo segue na mesma.

Para a ligação «Esqueci-me da palavra-passe» voltar ao jogo, o endereço do jogo tem de estar em **Authentication, URL Configuration, Redirect URLs**.

## Como funciona

O jogo nunca escreve pontos. Pede uma partida, avisa a cada tarefa cumprida, e no fim diz o que aconteceu. A base de dados é que faz as contas:

- compara o tempo do jogo com o relógio dela, e recusa quem acaba depressa de mais ou sem ter cumprido tarefas;
- corta números que não são possíveis naquela missão;
- tira 15% a quem voltou atrás num jogo guardado, e não o deixa contar para o menor tempo;
- dá os pontos e as badges, e põe cada um no seu lugar, no país de onde vem a ligação. Quem se muda passa a contar no outro país ao fim de sete dias.

Isto trava quem mexe nos números à mão. Não trava quem fizer um programa que finge jogar a missão inteira em tempo real, tarefa a tarefa: num jogo que corre no navegador isso não se consegue garantir. Se houver prémios, convém ver as partidas dos primeiros lugares (`mukixi_runs`) antes de os dar.

## Mudar

| Ficheiro | O que tem |
|---|---|
| `src/ops/skills.ts` | as contas dos pontos, as vinte badges e os oito rankings |
| `src/ops/cloud.ts` | contas e conversa com a base de dados |
| `src/ops/rank.ts` | as páginas do menu |
| `supabase/mukixi.sql` | tabelas e funções. A parte entre `>>>` e `<<<` é escrita por `regras.mjs` |

Depois de mudar uma missão, um plano, uma roupa ou uma badge:

```bash
node tools/ranking/regras.mjs
```

E depois correr outra vez `supabase/mukixi.sql` no Supabase.

Para provar tudo numa base de dados em memória, sem tocar na verdadeira:

```bash
npm install --no-save @electric-sql/pglite
```

```bash
node tools/ranking/prova.mjs
```
