# Daily

App de Windows que mostra as suas tarefas e subtarefas do Monday da semana, sem o resto da tela do Monday.

## Instalar

Baixe o `Daily-Setup-x.y.z.exe` da [última versão](../../releases/latest) e abra. Ele instala sozinho e já abre.
O Windows pode mostrar um aviso de "editor desconhecido": clique em **Mais informações > Executar assim mesmo**.

Na primeira vez, cole o seu token do Monday (sua foto > Developers > My access tokens > Show > Copy).
A tela de entrada mostra esse caminho animado.

## O que faz

- Dias da semana com quantas tarefas tem em cada um, mais as atrasadas (até 14 dias) e as da semana que vem.
- Subtarefas juntas pela tarefa principal, com foto de quem está nelas.
- Muda o status direto do app. Antes de concluir, pede o tempo do bloco e o link de onde subiu.
- Fica na bandeja perto do relógio e avisa, com um som baixinho, quando você ganha tarefa nova ou é marcado num comentário.
- Estilo Suave ou Vidro, tema claro ou escuro e 4 cores (engrenagem no topo).

## Atualização

Ao abrir (e a cada 4 horas), o app olha a última versão publicada aqui. Se for nova, baixa, instala e abre de novo.
O login fica guardado em `%APPDATA%\Daily` e não se perde na atualização.

## Rodar pelo código

```powershell
npm install
npm start
```

## Publicar uma versão nova

1. Suba o número em `package.json` (ex.: 0.2.0 para 0.2.1).
2. Rode `npm run publicar`. Ele gera o instalador em `dist/` e cria a versão no GitHub com os arquivos que a atualização usa.

## Onde ficam as coisas

- `main.js`: janela, bandeja, avisos e atualização.
- `src/monday.js`: conversa com a API do Monday.
- `renderer/`: a tela. `demo.js` só entra quando a tela é aberta fora do app, com dados de exemplo.
