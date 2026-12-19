// Gestão do Rebanho — teste da aplicação com mais de um item do estoque (V186): ex.: lote vacinado com
// 20 doses de uma marca + 20 de outra, sem saber qual animal tomou qual. Confere baixa de cada item,
// custo de cada um, histórico com os dois nomes, custo por animal, exclusão de um animal e da aplicação,
// bloqueios (saldo, item repetido) e que a aplicação com um item só continua igual.
const {chromium}=require('playwright');
const PORT=process.env.PORT||'8765';
(async()=>{const b=await chromium.launch({args:['--no-proxy-server','--host-resolver-rules=MAP *.firebaseio.com 127.0.0.1:9, MAP *.googleapis.com 127.0.0.1:9']});
const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
await ctx.addInitScript(()=>localStorage.setItem('rebanho_firebase_session',JSON.stringify({idToken:'x',refreshToken:'r',expiresAt:Date.now()+3600e3,user:{id:'u1',email:'t@t.com'}})));
const p=await ctx.newPage();const errs=[],dl=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_|fetch|firebase/i.test(m.text()))errs.push('console: '+m.text())});p.on('dialog',d=>{dl.push(d.message().slice(0,160));d.accept()});
await p.goto(`http://localhost:${PORT}/index.html`);await p.waitForTimeout(1500);
const R=await p.evaluate(async()=>{const R={};const w=ms=>new Promise(r=>setTimeout(r,ms));const tx=()=>document.getElementById('tela').innerText;const nan=t=>/NaN|undefined|\[object/.test(t);R.nan=[];
 const scan=async(nome,fn)=>{await fn();await w(250);if(nan(tx()))R.nan.push(nome);};
 const v=(id,x)=>{document.getElementById(id).value=x;};
 const msgs=[];window.alert=m=>msgs.push(String(m));window.confirm=()=>true;
 await put('perfil',{id:'perfil',nome:'S'});await put('propriedades',{id:'p1',nome:'Fazenda A'});await put('marcas',{id:'m1',sigla:'SJ'});
 await put('lotes',{id:'l1',nome:'Bezerras',propriedadeId:'p1'});
 for(const id of ['a1','a2','a3','a4'])await put('animais',{id,brinco:id,sexo:'F',status:'Ativo',loteAtualId:'l1',marcaId:'m1',nascidoNaPropriedade:true,dataNascimento:'2026-03-01',raca:'Nelore'});
 const entrada=async(id,nome,marca,qtd,valor)=>{await put('insumos',{id,nome,marca,grupo:'gado',categoria:'Vacina',unidade:'dose',saldo:0,custoMedio:0});
   await formEntradaInsumo(id);v('en_qtd',String(qtd));v('en_valor',String(valor));await salvarEntradaInsumo(id);};
 await entrada('i1','Polivalente Clostridiose','StarVac',40,80);   // R$ 2/dose
 await entrada('i2','Polivalente Clostridioses','Bovilis Poli-star',20,60); // R$ 3/dose
 const partidas0=(await getAll('lancamentos')).filter(l=>l.tipo==='partida_contabil').length;
 const abrirLote=async()=>{await formAplicacao({voltar:'pagina'});await w(300);v('ap_alvo','lote');alvoAplicacao();v('ap_lote','l1');v('ap_med','i1');await resumoAplicacao();};
 // 1) bloqueios
 await abrirLote();
 R.temBotao=!!document.getElementById('ap_mais_btn');
 adicionarItemAplicacao();await w(100);
 R.doseOculta=document.getElementById('ap_g_dose').style.display==='none';
 const med2=()=>document.querySelectorAll('.ap_item_med')[0],qtd2=()=>document.querySelectorAll('.ap_item_qtd')[0];
 med2().value='i1';v('ap_qtd1','2');qtd2().value='2';await resumoAplicacao();
 let n0=msgs.length;await salvarAplicacao();R.repetido=msgs.slice(n0).join(' || ');
 med2().value='i2';qtd2().value='25';await resumoAplicacao();R.resumoFalta=document.getElementById('ap_resumo').innerText.replace(/\n/g,' | ');
 n0=msgs.length;await salvarAplicacao();R.semSaldo=msgs.slice(n0).join(' || ');
 R.movsAposBloqueio=(await getAll('insumo_mov')).filter(m=>m.tipo==='consumo').length;
 // 2) a aplicação de hoje: 2 doses de cada para 4 animais
 qtd2().value='2';await resumoAplicacao();R.resumo=document.getElementById('ap_resumo').innerText.replace(/\n/g,' | ');
 n0=msgs.length;await salvarAplicacao();await w(300);R.msg=msgs.slice(n0).join(' || ');
 R.saldos=[(await get('insumos','i1')).saldo,(await get('insumos','i2')).saldo];
 const movs=(await getAll('insumo_mov')).filter(m=>m.tipo==='consumo');
 R.movs=movs.map(m=>[m.insumoId,m.qtd,!!m.aplicacaoId]).sort();R.mesmaAplicacao=new Set(movs.map(m=>m.aplicacaoId)).size;
 const lancs=()=>getAll('lancamentos').then(ls=>ls.filter(l=>l.origem==='consumo_insumo'));
 R.lancs=(await lancs()).map(l=>[l.valor,l.categoria,l.apropriacaoTipo,JSON.stringify(l.rateioLotes)]).sort();
 R.partidas=(await getAll('lancamentos')).filter(l=>l.tipo==='partida_contabil').length-partidas0;
 const evs=(await getAll('eventos')).filter(e=>e.tipo==='Medicamento');
 R.eventos=[evs.length,evs[0].doseQtd,JSON.stringify(evs[0].medicamentoIds),evs[0].dose];
 // 3) telas
 await scan('historico',()=>telaMedicamentosManejo());
 R.hist=tx().match(/Histórico de aplicações[\s\S]*/)[0].replace(/\n/g,' | ').slice(0,400);
 await scan('manejo',()=>telaManejo());R.manejo=/StarVac[\s\S]*Bovilis|Bovilis[\s\S]*StarVac|Clostridiose \/ Polivalente/.test(tx());
 await scan('ficha',()=>verAnimal('a1'));R.ficha=(tx().match(/.*Clostridios.*/g)||[]).join(' | ');
 // 4) custo por animal (análise)
 const dc=await dadosCustos();const cpa=custosPorAnimal(await getAll('animais'),await getAll('eventos'),dc);
 R.custoAnimal=cpa.get('a1').total;R.custoDesc=cpa.get('a1').itens.map(i=>i.descricao).join(' | ');
 // 5) excluir um animal da aplicação: volta meia dose de cada item
 await del('eventos',evs.find(e=>e.animalId==='a4').id);await w(300);
 R.saldosAposUm=[(await get('insumos','i1')).saldo,(await get('insumos','i2')).saldo];
 R.lancsAposUm=(await lancs()).map(l=>l.valor).sort();
 // 6) excluir a aplicação inteira
 const resto=(await getAll('eventos')).filter(e=>e.tipo==='Medicamento').map(e=>e.id);
 await excluirAplicacaoHist(resto.join(','));await w(300);
 R.saldosFim=[(await get('insumos','i1')).saldo,(await get('insumos','i2')).saldo];
 R.fim=[(await getAll('insumo_mov')).filter(m=>m.tipo==='consumo').length,(await lancs()).length];
 // 7) um item só continua como antes
 await abrirLote();v('ap_dose','1');await resumoAplicacao();await salvarAplicacao();await w(300);
 R.umItem=[(await get('insumos','i1')).saldo,(await getAll('insumo_mov')).filter(m=>m.tipo==='consumo').length,(await lancs()).map(l=>l.valor).join(','),
   JSON.stringify((await getAll('eventos')).find(e=>e.tipo==='Medicamento').medicamentoIds||null)];
 // 8) remover a linha extra volta para "dose por animal"
 await abrirLote();adicionarItemAplicacao();await w(50);document.querySelector('.ap_item_rem').click();await w(50);
 R.voltouDose=document.getElementById('ap_g_dose').style.display!=='none'&&!document.querySelectorAll('.ap_item_med').length;
 fechar();
 return R;});
await b.close();
const ok=[];const t=(nome,cond)=>ok.push([nome,!!cond]);
t('botão "+ Usar também outro item"',R.temBotao);
t('com dois itens, some a dose por animal',R.doseOculta);
t('bloqueia o mesmo item duas vezes',/mesmo item/i.test(R.repetido));
t('resumo avisa falta de estoque',/insuficiente/i.test(R.resumoFalta));
t('bloqueia sem saldo',/insuficiente/i.test(R.semSaldo)&&R.movsAposBloqueio===0);
t('resumo mostra 1 dose por animal',/1 dose por animal/.test(R.resumo));
t('saldos 38 e 18',R.saldos[0]===38&&R.saldos[1]===18);
t('duas baixas na mesma aplicação',R.movs.length===2&&R.mesmaAplicacao===1&&R.movs[0][1]===2&&R.movs[1][1]===2);
t('custos 4 e 6 em Sanidade do lote',JSON.stringify(R.lancs.map(l=>[l[0],l[1],l[2]]))===JSON.stringify([[4,'Sanidade','lote'],[6,'Sanidade','lote']]));
t('rateio por lote',R.lancs[0][3]==='{"l1":4}'&&R.lancs[1][3]==='{"l1":6}');
t('partidas contábeis das duas baixas',R.partidas===2);
t('4 eventos, 1 dose, os dois itens',R.eventos[0]===4&&R.eventos[1]===1&&R.eventos[2]==='["i1","i2"]');
t('histórico: uma linha com os dois nomes',/StarVac/.test(R.hist)&&/Bovilis/.test(R.hist)&&/1 aplicação/.test(R.hist));
t('Manejo mostra os dois',R.manejo);
t('ficha do animal mostra os dois',/StarVac/.test(R.ficha)&&/Bovilis/.test(R.ficha));
t('custo por animal R$ 2,50',Math.abs(R.custoAnimal-2.5)<1e-9&&/StarVac/.test(R.custoDesc)&&/Bovilis/.test(R.custoDesc));
t('tirar um animal devolve meia dose de cada',R.saldosAposUm[0]===38.5&&R.saldosAposUm[1]===18.5&&JSON.stringify(R.lancsAposUm)==='[3,4.5]');
t('excluir a aplicação devolve tudo',R.saldosFim[0]===40&&R.saldosFim[1]===20&&R.fim[0]===0&&R.fim[1]===0);
t('um item só continua igual',R.umItem[0]===36&&R.umItem[1]===1&&R.umItem[2]==='8'&&R.umItem[3]==='null');
t('remover a linha volta para dose por animal',R.voltouDose);
t('telas sem NaN/undefined',!R.nan.length);
t('sem erros na página',!errs.length);
for(const [n,c] of ok)console.log((c?'✔ ':'✘ ')+n);
const falhas=ok.filter(x=>!x[1]);
if(falhas.length){console.log(JSON.stringify(R,null,1));console.log(errs);}
console.log(falhas.length?`${falhas.length} FALHA(S)`:`TUDO OK (${ok.length})`);process.exit(falhas.length?1:0);
})();
