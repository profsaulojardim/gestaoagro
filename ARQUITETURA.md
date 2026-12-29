# Gestão do Rebanho — arquitetura e organização dos arquivos

PWA de arquivo estático (sem build), publicado pelo GitHub Pages a partir da branch `main`.
Os dados ficam no aparelho (IndexedDB) e são sincronizados com o Firebase Realtime Database (V182) quando há internet.

## Pastas

```
index.html              Estrutura da página (topo, tela, menu inferior, janela) e a ordem dos scripts
manifest.json           Dados do app instalado (nome, cores, ícones)
sw.js                   Service worker: cache offline, versão do app e atualização automática
css/estilo.css          Todo o visual do app
img/                    Ícones do app e a imagem do boi
js/app/                 Núcleo do app, dividido por assunto (ver tabela abaixo)
js/modulos/             Módulos que acrescentam ou ajustam funções do núcleo (carregados depois dele)
desativados/            Código guardado e NÃO carregado (Engorda e pesagens — ver LEIA-ME)
testes/                 Testes automáticos no navegador (não fazem parte do app publicado)
ARQUITETURA.md          Este arquivo
CLAUDE.md               Regras de trabalho (versão, publicação, cuidados)
```

## Ordem de carregamento (importa!)

Todos os arquivos são **scripts clássicos**: funções e variáveis de nível superior são globais e
compartilhadas entre arquivos. Por isso a ordem do `index.html` é a ordem de execução:

1. `js/app/01…17` — núcleo (dados, utilidades, telas, histórico de navegação, análise).
2. `js/modulos/01…13` — módulos. Muitos **substituem** uma função do núcleo guardando a original
   (ex.: `const base=window.telaEstoque; window.telaEstoque=async function(){…}`). Um módulo só pode
   ajustar o que já foi carregado antes dele.
3. `js/app/99-iniciar.js` — liga o histórico de navegação, abre o banco, desenha a primeira tela e
   registra o service worker. Fica por último para que a primeira tela já use todos os módulos.

O `sw.js` acrescenta `?v=VERSÃO` a cada `<script src="js/…">` e ao css. Isso força o download da
versão nova e é de onde vem o "Versão N" da tela inicial. Sem service worker (primeira abertura),
os arquivos carregam sem `?v` e a versão é lida direto do `sw.js`.

## Núcleo — `js/app/`

| Arquivo | Conteúdo |
|---|---|
| 01-config-conta.js | Configuração do Firebase (`FIREBASE_CONFIG`), sessão (login), `fbAuth`, `fbFetch` (com renovação do token), permissões de uso |
| 02-banco-local.js | IndexedDB: `abrirDB`, `get`, `getAll`, `put`, `del` (com metadados de sincronização); `getAll("animais")` traz só o rebanho, `getAll("animais",{servico:true})` os animais de serviço |
| 03-utilidades-constantes.js | Datas, moeda, área em alqueire (`alqTxt`, `areaDoCampo`; banco segue em ha), rótulos de animal, raças, categorias, estoque/medicamentos, migração de medicamentos |
| 04-interface-base.js | `registrarEvento`/`excluirEvento`, ícones SVG (`ico`), menu inferior e `render()` das abas, tela de login |
| 05-instalar-primeiros-passos.js | Tela "Instalar o app" e cadastro inicial obrigatório |
| 06-inicio.js | Página inicial: pendências, atalhos, Rebanho hoje, Financeiro, nascidos |
| 07-painel-pastos-avisos.js | Gestão Operacional (módulos), pastos (inclui "Trocar lote de pasto", usado também no atalho do Início; histórico de pasto de cada lote em `periodosPastoDoLote` e `caminhoDoAnimal`), avisos e próximas doses |
| 08-lotes-animais.js | Lotes e Grupos, lote (com "Selecionar vários" para mover ou vender os animais marcados), lista e ficha do animal; **toda troca de lote** passa por `moverAnimal()` (grava `loteDeId`/`loteParaId` no evento) e o lote de cada data sai de `historicoLotesAnimal`/`loteDoAnimalNaData`; **Animais de serviço** (cavalo, burro, cão — V178): lista, cadastro, ficha com gastos, `registrarConsumoServico`, `formGastoServico` |
| 09-perfil-nuvem-sincronizacao.js | Perfil (aberto pela foto do topo): dados do usuário, cadastro/edição de propriedades e marcas, conta, sincronização e cópias de segurança |
| 10-formularios.js | Janela (`abrir`/`fechar`), menu ☰, "Sobre o app" e entrada do Financeiro |
| 11-financeiro.js | Resumo, lançamentos, relatórios e custos de produção por lote |
| 12-estoque.js | Estoque de insumos: página com busca, filtros e ordenação; cadastro (com foto, entrada inicial e bloqueio de item repetido), entradas, consumos, ficha do item; saldo e custo médio recalculados por `reconstruirInsumo` (`calcularSaldoInsumo`) |
| 13-grupos-pastos-cadastros.js | Grupos, cadastro de pastos, cadastro (com peso ao nascer opcional e escolha da mãe pela foto — só fêmeas ativas com 12+ meses, `campoMae`), saída e edição do animal |
| 14-manejo-medicamentos.js | Manejo, aplicação de medicamento integrada ao estoque (também em animal de serviço), troca de lote |
| 15-backup.js | Backup manual em arquivo |
| 16-navegacao.js | Histórico de telas: o "‹ Voltar" volta à tela anterior com filtros, busca e rolagem; `recarregarTelaAtual()` redesenha a tela aberta depois de salvar |
| 17-analise-zootecnica.js | Aba Análise: página inicial e análise individual (dias e meses, peso ganho, GMD, margem de contribuição, custo direto por animal com detalhes, histórico de peso com GMD por período), cartão "Por onde passou" (lotes e pastos com datas), análise por propriedade pelo histórico de lotes (lotação em animais/alqueire com sinal de cor, UA/alq, @/alq/ano, mortalidade, prenhezes indesejadas), registro de pesagem com peso em kg; ligada à página do animal nos dois sentidos |
| 99-iniciar.js | Inicialização e registro do service worker |

## Módulos — `js/modulos/`

| Arquivo | O que faz | Funções que substitui/cria |
|---|---|---|
| 01-troca-lote-ajustes.js | Correções visuais da troca de lote no iPhone | (CSS e textos) |
| 02-troca-lote.js | Fluxo guiado de troca de lote (a única tela de troca de lote; a antiga do núcleo foi apagada na V187) | `telaTrocaLote` e auxiliares |
| 03-saida-animais.js | Venda/morte individual, múltipla (escolhendo pela foto, V179), por lote ou grupo; `venderAnimaisSelecionados(ids, rótulo, lote)` abre a venda com animais já escolhidos. Visual em css/estilo.css. É o único formulário de saída (o antigo do núcleo foi apagado na V187) | cria `formSaida`, `blocoSaida` |
| 04-calculadora-pecuaria.js | Calculadora da Pecuária (visual em css/estilo.css): valor da negociação, ponto de equilíbrio da recria/engorda e macho ou fêmea | `telaPainel`, `telaCalculadora*`, `ptEquilibrio`, `compararMachoFemea` |
| 05-saida-menu.js | Página Venda / Morte de Animal | `telaVendaMorteAnimal` |
| 06-venda-financeiro.js | Cálculo único da venda (tara só nos animais informados, padrão 7,5 kg) e integração com o Financeiro | `saidaV92Dados`, `saidaV92Revisar`, `salvarVendaV92`, `finNovaVendaAnimais` |
| 07-financeiro-classificacao.js | Natureza (receita/custo/despesa/investimento) e apropriação; é o único formulário de lançamento (V187) | cria `formLancamento`, `salvarLancamento`; `finResumo`, `finLancamentos` |
| 08-animais-baixados.js | Vendidos/mortos fora da lista ativa | `telaAnimais`, `telaAnimaisBaixados` |
| 09-lancamentos-estoque-ui.js | Filtros do financeiro, pagamentos, consumo do estoque com destino | `salvarConsumoInsumo`, `finLancamentos` |
| 10-compra-animal.js | Cálculo da compra no cadastro do animal | `formNovoAnimal`, `salvarAnimal` |
| 11-contabilidade.js | Livro Diário: partidas automáticas, estornos, baixa por morte | `put`, `del`, `finRelatorios`, `formNovoAnimal` |
| 12-busca-versao.js | Busca no Livro Diário e "Versão N" na tela inicial | `telaInicio`, `finHistoricoContabil` |
| 13-gestao-dados.js | Edição de operações e reinício dos dados | `editarOperacaoV116`, `resetTotalV116` |

## Navegação e botão "‹ Voltar" (V157)

- Toda função que desenha uma tela inteira está em `TELAS_NAVEGACAO` (`16-navegacao.js`). Ao abrir uma
  tela, a anterior vai para uma pilha com o valor dos campos (filtros, busca, marcações) e a rolagem.
- Qualquer botão `class="voltar"` da tela usa essa pilha. O `onclick` escrito no botão só vale quando não há
  histórico (ex.: entrou pelo menu de baixo) e indica a tela "mãe".
- Menu de baixo (Início, Operacional, Financeiro, Análise), tela Início e Perfil (aberto pela foto do
  usuário no topo) começam pilha nova; as abas do Financeiro contam como uma tela só.
- Tela nova: incluir o nome em `TELAS_NAVEGACAO` e o título em `TITULOS_NAVEGACAO`.

## Dados e sincronização

- Stores do IndexedDB que sincronizam: `SYNC_STORES` em `02-banco-local.js`. **Não criar store nova**
  (a lista de stores define o que vai para a nuvem); campos novos vão dentro dos registros (payload).
- Cada registro tem `updated_at`, `deleted_at` (exclusão lógica), `sync_status` e `sync_version`.
- Sincronização (`09-perfil-nuvem-sincronizacao.js`): envia pendências → recebe novidades.
  Regra de conflito: **vale a versão mais nova do registro inteiro** (pelo `updated_at`). Antes de
  enviar, o app confere a nuvem (V154): se lá já existe versão mais nova, ela é baixada e a local
  antiga não é enviada. Edições em campos diferentes do mesmo registro, feitas ao mesmo tempo em dois
  aparelhos, não são mescladas: fica a mais recente.
- Contabilidade: partidas ficam em `lancamentos` com `tipo:"partida_contabil"` — toda soma/lista de
  lançamentos deve filtrá-las.
- Estoque de insumos (V177): `reconstruirInsumo(id, alteracao)` soma os movimentos em ordem de data sem
  travar o saldo em zero no meio (aplicação com data anterior à compra continua contando) e mantém o
  saldo que o item tinha sem movimento (itens antigos/migrados). Mudanças em movimentos vão dentro de `alteracao`.
- Idade dos nascidos na fazenda (V188): `idadeEmMeses(dataNascimento, ate)` em `js/app/07-painel-pastos-avisos.js`
  (meses de calendário + dias; de 24 meses em diante, anos e meses), usada na ficha, na desmama da lista, no início e em Avisos.
- Contabilidade (V187): `salvarPartida` não regrava partida igual à já gravada (nada sobe de novo à nuvem) e,
  enquanto `migrarHistoricoExistente` refaz tudo (ao abrir o app, Relatórios e Histórico contábil), as partidas
  ativas ficam num índice em memória por operação de origem (`_indicePartidas`).
- Datas de fatos (V187): todo formulário com data de fato tem `max="${hoje()}"` no campo e confere `data>hoje()` ao salvar.
- Aplicação com vários itens (V186): `registrarAplicacaoEstoque({itens:[{it,qtd}],...})`. Cada item tem o seu
  `insumo_mov` e o seu custo `consumo_insumo` (refId = mov), todos com o mesmo `aplicacaoId`; o evento de cada
  animal leva a dose por animal (total ÷ animais) e, com mais de um item, `medicamentoIds`/`movIds`. Nomes nas
  telas: `nomeAplicacaoEvento(e, lista, nomeUm)`; `ajustarAplicacaoAposExclusao` devolve cada item na mesma proporção.
- Trocas de lote (V177): não mudar `loteAtualId` direto; usar `moverAnimal(id, lote, data, hora)`.
- Animais de serviço (V178): ficam na store `animais` com `servico:true` (sem store nova). `getAll("animais")` não
  os traz, então ficam fora do rebanho, da lotação/UA, da análise, da venda e da troca de lote, e a contabilidade
  não os trata como estoque de semoventes. Gastos = lançamentos de custo de produção, categoria
  "Animais de serviço", `apropriacaoTipo:"servico"` e `animalServicoId` (remédio do estoque: `insumo_mov` com
  `animalServicoId` + `consumo_insumo`).

## Como incluir um arquivo .js novo

1. Criar em `js/app/` (núcleo) ou `js/modulos/` (ajuste de função existente), com cabeçalho explicando.
2. Incluir a tag `<script src="…">` no `index.html` na posição certa.
3. Incluir o caminho na lista `ARQUIVOS` do `sw.js`, na mesma ordem.
4. Rodar `python3 testes/conferir_arquivos.py` (confere index × sw.js × disco).

## Nuvem (Firebase, V182)
Projeto único `rebanho-2026` (plano Spark, gratuito, não pausa). Login: Firebase Auth por e-mail/senha (REST).
Banco: Realtime Database (REST, sem biblioteca), regras "cada conta só lê e grava em `/contas/{uid}`":

```json
{ "rules": { "contas": { "$uid": {
  ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid",
  "registros": { "$store": { ".indexOn": ["record_updated_at"] } } } } } }
```

Árvore de cada conta: `fazenda` (o `organization_id` que os registros do aparelho já usam), `manifesto/{store}/{chave}`
= `{u, v, d}` (leve, diz o que mudou), `registros/{store}/{chave}` = `{p: registro em texto JSON, u, v, d, dev}`,
`backups/{aparelho}`, `perfil` e `alteradoEm` (hora do servidor da última gravação: se não mudou desde a última
leitura, a sincronização não baixa os manifestos — economia no limite gratuito de 10 GB/mês de download). Chaves com `. # $ [ ] / %` são codificadas por `chaveFirebase()`/`idDaChave()`.
O registro vai como texto JSON porque o Firebase apaga listas vazias e campos `null`.
App de teste e app em uso usam o MESMO projeto: no app de teste entra-se com OUTRO e-mail (dados separados por conta).
Primeira entrada de um aparelho numa conta (`prepararContaLocal(modo)`): se a nuvem já tem dados e o aparelho também,
o app pergunta (V183) "Usar os dados da nuvem" (apaga do aparelho o que não veio da nuvem) ou "Juntar"; senão,
tudo do aparelho fica pendente e sobe. Depois abre a "Conferência"
(aparelho × nuvem), que também fica em Perfil › Conta e nuvem › Conferir dados na nuvem.
Desenho e plano da migração: `docs/superpowers/specs/2026-11-20-migracao-firebase-design.md` e
`docs/superpowers/plans/2026-11-20-migracao-firebase.md`.
