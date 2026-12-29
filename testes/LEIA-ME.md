# Testes automáticos

Rodam no Chromium sem interface (Playwright), servindo o app localmente. Não fazem parte do app publicado.

Preparação (uma vez): `npm i -g playwright` (o Chromium já precisa estar instalado).

```bash
# na raiz do repositório
python3 -m http.server 8765 &                 # serve o app
python3 testes/conferir_arquivos.py           # index.html × sw.js × disco + css bem formado
NODE_PATH=$(npm root -g) node testes/nuvem_firebase.js
NODE_PATH=$(npm root -g) node testes/sincronizacao_dois_aparelhos.js
NODE_PATH=$(npm root -g) node testes/navegacao_voltar.js
NODE_PATH=$(npm root -g) node testes/animais_servico.js
NODE_PATH=$(npm root -g) node testes/venda_selecao_fotos.js
NODE_PATH=$(npm root -g) node testes/escolha_mae.js
NODE_PATH=$(npm root -g) node testes/gestao_pasto.js
NODE_PATH=$(npm root -g) node testes/aplicacao_varios_itens.js
NODE_PATH=$(npm root -g) node testes/datas_e_contabilidade.js
NODE_PATH=$(npm root -g) node testes/idade_bezerros.js
```

`firebase_simulado.js` (V182) é o Firebase simulado em memória usado pelos testes (login, renovação do token,
Realtime Database com a regra `/contas/{uid}`); não é um teste. `nuvem_firebase.js` confere sessão e acesso ao
banco, primeira entrada, chaves com ponto, listas vazias, telas de conta, sem rede, cópia na nuvem, perfil e
conferência, a pergunta da primeira entrada quando a nuvem já tem dados (V183) e a marca com sigla repetida
(rodar um caso só: `node testes/nuvem_firebase.js "perfil"`).

`sincronizacao_dois_aparelhos.js` abre dois "aparelhos" com o mesmo usuário e o Firebase simulado em
memória e confere 7 situações: criação, edição offline mais antiga (não pode sobrescrever a mais nova),
edição offline mais nova (vale), criação offline, exclusão, exclusão antiga × edição nova e pendências.

`navegacao_voltar.js` confere o "‹ Voltar": grupo → animal → volta ao grupo; lista de animais com filtro,
busca e rolagem preservados; lote → animal; Início → Estoque → Início; e sem ciclo quando não há histórico.

`animais_servico.js` (V178) confere o cavalo fora do rebanho (listas, lotação, análise), remédio do estoque
pelo formulário de aplicação, consumo de ração, gasto manual a prazo, edição pelo Financeiro, exclusão com
volta ao estoque e estorno, relatório por categoria e as telas sem NaN/undefined.

`venda_selecao_fotos.js` (V179) confere a venda escolhendo os animais pela foto: cartões com foto, busca e
contador em Venda › Selecionar animais, miniaturas nos dados da venda, venda direto da seleção da página do
lote (volta para o lote), lançamentos/partidas e os outros modos de venda.

`escolha_mae.js` (V181) confere a escolha da mãe pela foto: só fêmeas ativas com 12 meses ou mais (sem vendidas,
mortas, machos e bezerras), busca, gravação no nascimento e na edição (mãe já gravada continua aparecendo) e o
sexo obrigatório no cadastro.

`gestao_pasto.js` (V184) confere que o cartão do pasto mostra os dias da situação ATUAL (lote que entrou hoje =
"Entrou hoje", não a soma dos períodos antigos) e que o histórico do pasto mostra os totais como "no total".

`aplicacao_varios_itens.js` (V186) confere a aplicação com dois itens do estoque no mesmo lote (ex.: 20 doses de
uma marca + 20 de outra): baixa e custo de cada item, partidas, histórico/Manejo/ficha com os dois nomes, custo
por animal pelo custo médio, tirar um animal (devolve a parte de cada item), excluir a aplicação, bloqueios
(saldo, item repetido) e que a aplicação com um item só continua igual.

`datas_e_contabilidade.js` (V187) confere que data de fato no futuro é bloqueada em castração, evento avulso,
manejo em lote, morte, venda, troca de lote, lançamento financeiro, edição da compra e da venda, manejo e período
do pasto (e que a data de hoje continua valendo); e que reabrir Relatórios não regrava nenhuma partida contábil
(nada fica pendente para a nuvem), lê os lançamentos poucas vezes, acompanha uma mudança real e o balancete fecha.

`idade_bezerros.js` (V188) confere a idade em meses dos nascidos na fazenda (cálculo e onde aparece: ficha, lista,
tela inicial e Avisos) e que animal comprado não mostra.
