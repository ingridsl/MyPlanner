# MyPlanner

Agenda pessoal em React e Python com armazenamento no SQL Server.

## Uso no Windows

Abra **MyPlanner** na área de trabalho. O atalho inicia o servidor local em
http://127.0.0.1:8765 e abre o navegador padrão. Fechar a aba mantém o
servidor em segundo plano até encerrar a sessão do Windows.

Selecione uma data e clique em **Novo compromisso**. Clique no título
para alterar ou excluir e no círculo para marcar como concluído.
Na engrenagem do cabeçalho, escolha rosa com onça-pintada, laranja com
coelhinho ou azul com capivara. A preferência vale para toda a agenda.
Os dados ficam em `dbo.PlannerEvents` e `dbo.PlannerSettings` no banco Planner.

Em **Concursos**, clique em **Novo concurso** e informe nome e data da prova.
A contagem parte da data local de hoje e mostra o total de dias e, a partir
de sete dias, o equivalente em semanas e dias. Clique na prova para editar
ou excluir. As datas passadas ficam em **Provas anteriores**.

O menu lateral abre **Concursos**, com as observações de cada prova, e
**Viagens**, **Dinheiro** e **Livros**, cada uma com sua lista de tarefas.
Use o círculo para concluir ou reabrir uma tarefa, o lápis para editar e
a lixeira para excluir. Em telas pequenas o menu fica acima do conteúdo.
As tarefas ficam em `dbo.PlannerTasks` e as observações em `dbo.PlannerEvents.notes`.

## Plano de estudos

Na página **Concursos**, selecione a prova no **Plano de estudos**. Cada
concurso tem regras, simulados e registros diários independentes.

1. Em **Regras e conteúdos**, escolha a banca ou escreva outra. Confira o
   formato, o desconto por erro e os pesos conforme o edital. Ative a área
   complementar se necessário. Separe os conteúdos por ponto e vírgula (`;`)
   ou use uma linha por conteúdo. Vírgulas fazem parte do nome.
2. Em **Simulados**, use uma linha para a área inteira ou divida as questões
   por conteúdo. Inclua as questões em branco. Linhas sem questões são ignoradas.
   A nota de cada área é o peso multiplicado pelos acertos, descontando os erros
   se a correção estiver ativa. A nota pode ser negativa. O percentual geral é a
   soma dos pontos dividida pelo máximo ponderado. Alterar as regras preserva os
   pesos e a correção dos simulados anteriores.
3. Em **Tarefas**, informe o total e, opcionalmente, um prazo até a prova.
   A meta distribui o saldo em dias corridos, arredondando para cima.
   Em **Progresso**, registre o total feito hoje. Para corrigir outro dia,
   use **Tarefas**. Registrar novamente substitui o valor daquela data.
4. Em **Progresso**, alterne entre a nota geral e as áreas no gráfico e abra
   cada resultado no histórico para consultar, editar ou excluir o simulado.

O plano é salvo em `dbo.PlannerEvents.study` e acompanha a exclusão do concurso.
Para testar os cálculos, execute `node study.test.mjs`.

Em **Minhas provas**, a estrela define uma única prova futura como foco.
Ela aparece primeiro e abre por padrão no plano de estudos. Use **−** e **+**
no cartão para ajustar o total de hoje. Em **Plano de estudos → Tarefas**,
escolha uma data para cadastrar tarefas ou consultar a previsão semanal.
Marcar uma tarefa acrescenta uma unidade ao total daquele dia. O registro
manual deve incluir as tarefas já marcadas.

Em **Regras e conteúdos**, defina os mínimos em pontos após aplicar os pesos.
A margem inicial de 10% sobre o mínimo é ajustável. Por exemplo, para mínimo
de 50, notas de 50 até 55 aparecem em amarelo. Os alertas usam as regras de
mínimo atuais. Ao criar um simulado, é possível copiar apenas a lista de
conteúdos de um simulado anterior da mesma prova.

## Semelhança entre concursos

Na página **Concursos**, o diagrama Sankey mostra os conteúdos das regras e
dos simulados, agrupados por prova e área. Cada faixa corresponde a uma
equivalência informada por você. Nomes iguais não criam conexões.
Nas comparações direcionais, cada conteúdo de origem exibe a soma das suas
equivalências registradas, limitada a 100%. Desmarque **Mostrar sem
equivalência** para ocultar essas faixas e o nó correspondente, sem alterar
os dados ou os percentuais.
Em **Escolher conteúdos do cálculo**, desmarque um conteúdo para ignorá-lo
nas médias geral e da área daquele sentido. Ele permanece no gráfico e pode
ser incluído novamente. A seleção é temporária e é reiniciada ao recarregar
ou sair da página.

Clique em dois itens de provas diferentes, informe o percentual e salve.
Para registrar uma prova não cadastrada, escolha o primeiro item e clique em
**+ Concurso externo**. Clique no percentual para editar ou excluir a conexão.
**Por área** agrupa as conexões entre conteúdos e áreas inteiras. O número
na faixa é a quantidade de conexões salvas. Clique nele para consultar
os percentuais originais ou editar uma conexão.

**Cobertura** mostra, em cada sentido, a média geral e a média por área.
Abra um conteúdo para ver as conexões e seus percentuais. Cada conteúdo de
origem tem o mesmo peso; suas parcelas são somadas até 100%, supondo que não
se sobrepõem. A média geral inclui todos os conteúdos, não a média das áreas.
A visualização usa as conexões salvas para comparações com catálogo importado;
conexões de área inteira e aprendizado passado não entram no cálculo.

**Referência CSV** mostra as seis direções do arquivo fornecido
`equivalencia_ANPD_BACEN_DPDF_sankey.csv`, com as justificativas e parcelas
sem equivalência. A cópia local em `public/equivalencias.json` é apenas para
consulta. A indicação de registro exige coincidência dos nomes de prova e
conteúdo, do sentido e do percentual.

Em **Todos os conteúdos**, clique no assunto e em **Aprendizado passado**
para indicar que já o estudou. A ligação azul vale apenas para o conteúdo
daquela área e prova. Informe sua confiança de 0 a 100% ou deixe o campo
vazio para exibir **Já vi**. Clique na faixa azul para editar ou remover a marcação.

## Desenvolvimento

Ambiente testado com Python 3.12, Node.js 18, Edge e ODBC Driver 17 for SQL Server.
Mantenha o SQL Server ativo. Para uma nova instalação, use um banco existente
com permissão para criar as tabelas e adicionar a coluna de observações. Crie um arquivo
`.env` na raiz, fora do Git, com os valores da sua instalação.

```ini
DB_SERVER=localhost,1433
DB_NAME=Planner
DB_USER=seu_usuario
DB_PASSWORD=sua_senha
DB_DRIVER=ODBC Driver 17 for SQL Server
```

No PowerShell execute

```powershell
python -m pip install -r requirements.txt
npm.cmd ci
npm.cmd start
```

Para recompilar o frontend use `npm.cmd run build`. Para criar ou atualizar
o atalho após mover o projeto execute `.\atalho.ps1` depois da compilação.

Execute `node test.cjs` após compilar para testar os compromissos no Edge
com tabelas temporárias e porta isolada. Use `node icons.cjs` para gerar os ícones PNG
e ICO após editar `public/icon.svg`.
