# MyPlanner

Agenda pessoal em React e Python com armazenamento local em SQLite.

## Uso no Windows

Abra **MyPlanner** na área de trabalho. O atalho inicia o servidor local em
http://127.0.0.1:8765 e abre o navegador padrão. Fechar a aba mantém o
servidor em segundo plano até encerrar a sessão do Windows.

Selecione uma data e clique em **Novo compromisso**. Clique no título
para alterar ou excluir e no círculo para marcar como concluído.
Os dados ficam em `agenda.sqlite3` na pasta do projeto.

## Desenvolvimento

Ambiente testado com Python 3.12, Node.js 18 e Edge. No PowerShell execute

```powershell
npm.cmd ci
npm.cmd start
```

Para recompilar o frontend use `npm.cmd run build`. Para criar ou atualizar
o atalho após mover o projeto execute `.\atalho.ps1` depois da compilação.
O backend usa apenas a biblioteca padrão do Python.

Execute `node test.cjs` após compilar para testar os compromissos no Edge
com banco e porta isolados. Use `node icons.cjs` para gerar os ícones PNG
e ICO após editar `public/icon.svg`.
