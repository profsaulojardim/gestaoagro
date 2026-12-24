// Gestão do Rebanho — teste da V187: (1) datas de fatos no futuro são bloqueadas em todos os formulários;
// (2) refazer a contabilidade (abertura do app, Relatórios, Histórico contábil) não regrava partidas que não
// mudaram (nada sobe de novo para a nuvem) e lê os lançamentos poucas vezes; mudança real continua indo.
const {chromium}=require('playwright');
const PORT=process.env.PORT||'8765';
(async()=>{const b=await chromium.launch({args:['--no-proxy-server','--host-resolver-rules=MAP *.firebaseio.com 127.0.0.1:9, MAP *.googleapis.com 127.0.0.1:9']});
const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
await ctx.addInitScript(()=>localStorage.setItem('rebanho_firebase_session',JSON.stringify({idToken:'x',refreshToken:'r',expiresAt:Date.now()+3600e3,user:{id:'u1',email:'t@t.com'}})));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_|fetch|firebase/i.test(m.text()))errs.push('console: '+m.text())});
await p.goto(`http://localhost:${PORT}/index.html`);await p.waitForTimeout(1500);
const R=await p.evaluate(async()=>{const R={datas:{}};const w=ms=>new Promise(r=>setTimeout(r,ms));
 const msgs=[];window.alert=m=>msgs.push(String(m));window.confirm=()=>true;
 const v=(id,x)=>{const e=document.getElementById(id);if(!e)throw new Error('campo '+id+' não existe');e.value=x;};
 const am=somarDias(hoje(),1);
 await put('perfil',{id:'perfil',nome:'S'});await put('propriedades',{id:'p1',nome:'Fazenda A'});await put('marcas',{id:'m1',sigla:'SJ'});
 await put('lotes',{id:'l1',nome:'L1',propriedadeId:'p1'});await put('lotes',{id:'l2',nome:'L2',propriedadeId:'p1'});
 await put('pastos',{id:'pa1',nome:'Pasto 1',propriedadeId:'p1',areaHa:10,status:'Ocupado',loteId:'l1',statusDesde:dataParaTs('2026-06-01')});
 for(const id of ['a1','a2','a3'])await put('animais',{id,brinco:id,sexo:'M',status:'Ativo',loteAtualId:'l1',marcaId:'m1',nascidoNaPropriedade:false,
   dataCompra:'2026-02-01',pesoCompraKg:300,pesoBrutoCompraKg:300,descontoArrobaCompraKg:0,taraCompraKg:0,precoArrobaCompra:300,valorCompra:6000,raca:'Nelore'});
 await w(300);
 // ---------- 1) datas no futuro
 const caso=async(nome,abrirForm,campo,salvar,mudou)=>{try{await abrirForm();await w(150);v(campo,am);const n0=msgs.length;await salvar();await w(200);
   const m=msgs.slice(n0).join(' | ');R.datas[nome]={bloqueou:/futuro/i.test(m),gravou:await mudou(),msg:m.slice(0,90)};}catch(e){R.datas[nome]={erro:e.message};}try{fechar()}catch(_){}};
 const nEv=async()=>(await getAll('eventos')).length,nL=async()=>(await getAll('lancamentos')).filter(l=>l.tipo!=='partida_contabil').length;
 let e0=await nEv();
 await caso('castração',()=>castrarAnimal('a1'),'ct_data',()=>salvarCastracao('a1'),async()=>!!(await get('animais','a1')).castrado||await nEv()!==e0);
 await caso('evento avulso',()=>formEvento('a1'),'e_data',()=>salvarEvento('a1'),async()=>await nEv()!==e0);
 await caso('manejo em lote',async()=>{await formManejo('Marcação');await w(100);v('mj_alvo','animal');document.getElementById('mj_alvo').dispatchEvent(new Event('change'));await w(100);v('mj_animal','a1');},'mj_data',()=>salvarManejo('Marcação'),async()=>await nEv()!==e0);
 await caso('morte',async()=>{await formSaida('a1');await w(100);await saidaV92Morte();},'sx_data',()=>salvarMorteV92(),async()=>(await get('animais','a1')).status!=='Ativo'||await nEv()!==e0);
 await caso('venda',async()=>{await venderAnimaisSelecionados(['a2'],'Teste');await w(150);v('sx_bruto','450');v('sx_desc_arroba','0');v('sx_tara','0');v('sx_preco','300');const t=document.getElementById('sx_tara_qtd');if(t)t.value='0';},
   'sx_data',async()=>{await saidaV92Revisar();await w(150);if(!/futuro/i.test(msgs.slice(-1)[0]||''))await salvarVendaV92();},async()=>(await get('animais','a2')).status!=='Ativo');
 await caso('troca de lote',async()=>{await telaTrocaLote();await escolherModoTrocaV81('lote');await w(100);v('tl_origem_v81','l1');await prepararOrigemTrocaV81();await w(150);v('tl_destino_v81','l2');},
   'tl_data_v81',async()=>{await revisarTrocaV81();await w(150);if(!/futuro/i.test(msgs.slice(-1)[0]||''))await executarTrocaV81();},async()=>(await get('animais','a3')).loteAtualId!=='l1');
 let l0=await nL();
 await caso('lançamento financeiro',async()=>{await formLancamento();await finNovoClassificado('despesa');await w(150);v('lc_valor','100');const pr=document.getElementById('lc_prop');if(pr)pr.value='p1';},
   'lc_data',()=>salvarLancamento(),async()=>await nL()!==l0);
 await caso('editar compra',()=>editarCompraAnimalV116('a3'),'v116_ca_data',()=>salvarCompraAnimalV116('a3'),async()=>(await get('animais','a3')).dataCompra!=='2026-02-01');
 await caso('manejo do pasto',()=>formEventoPasto('pa1'),'ep_data',()=>salvarEventoPasto('pa1'),async()=>((await get('pastos','pa1')).manejos||[]).length>0);
 await caso('período do pasto',()=>editarPeriodoPasto('pa1','atual'),'pp_ini',()=>salvarPeriodoPasto('pa1','atual'),async()=>(await get('pastos','pa1')).statusDesde!==dataParaTs('2026-06-01'));
 // venda válida (hoje) para testar a edição da venda
 await venderAnimaisSelecionados(['a2'],'Teste');await w(150);v('sx_bruto','450');v('sx_desc_arroba','0');v('sx_tara','0');v('sx_preco','300');{const t=document.getElementById('sx_tara_qtd');if(t)t.value='0';}
 await saidaV92Revisar();await w(150);await salvarVendaV92();await w(300);
 R.vendaHoje=(await get('animais','a2')).status;
 const lv=(await getAll('lancamentos')).find(l=>l.origem==='venda_animais'||l.origem==='venda_animal');
 const dv=lv&&lv.data;
 await caso('editar venda',()=>editarVendaV116(lv.id),'v116_v_data',()=>salvarVendaEditadaV116(lv.id,1),async()=>(await get('lancamentos',lv.id)).data!==dv);
 // a data de hoje continua aceita
 msgs.length=0;{const x=await get('animais','a3');x.castrado=false;await put('animais',x);}await castrarAnimal('a3');await w(100);await salvarCastracao('a3');R.castrouHoje=!!(await get('animais','a3')).castrado;
 // ---------- 2) contabilidade
 await put('lancamentos',{id:'lx',tipo:'despesa',natureza:'custo',classe:'custo',categoria:'Sanidade',valor:50,data:hoje(),descricao:'Vacina',propriedadeId:'p1',pago:true,origem:'manual',criadoEm:Date.now()});
 await w(300);await finRelatorios();await w(300);
 for(const x of await getAllRaw('lancamentos')){x.sync_status='synced';await putRaw('lancamentos',x);}
 const antes=new Map((await getAllRaw('lancamentos')).map(x=>[x.id,JSON.stringify([x.updated_at,x.valor,x.debito,x.credito,x.data,x.estornado||false])]));
 await w(1100);
 const og=getAllRaw;let leituras=0;window.getAllRaw=getAllRaw=async(s,...a)=>{if(s==='lancamentos')leituras++;return og(s,...a)};
 await finRelatorios();await w(300);
 window.getAllRaw=getAllRaw=og;
 const depois=await getAllRaw('lancamentos');
 R.regravadas=depois.filter(x=>antes.get(x.id)!==JSON.stringify([x.updated_at,x.valor,x.debito,x.credito,x.data,x.estornado||false])).map(x=>x.descricao);
 R.pendentes=depois.filter(x=>x.sync_status!=='synced').length;R.leituras=leituras;R.partidasAtivas=depois.filter(x=>x.tipo==='partida_contabil'&&!x.estornado&&!x.estornoDe).length;
 // mudança real: o valor do lançamento muda e a partida acompanha
 const lx=await get('lancamentos','lx');lx.valor=80;await put('lancamentos',lx);await w(300);await finRelatorios();await w(300);
 R.partidaLx=(await getAll('lancamentos')).filter(x=>x.tipo==='partida_contabil'&&x.refId==='lx'&&!x.estornado&&!x.estornoDe).map(x=>x.valor);
 // balancete fecha
 const sal={};for(const x of await getAll('lancamentos')){if(x.tipo!=='partida_contabil')continue;const q=Number(x.valor)||0;sal[x.debito]=(sal[x.debito]||0)+q;sal[x.credito]=(sal[x.credito]||0)-q;}
 R.balancete=Math.round(Object.values(sal).reduce((a,b)=>a+b,0)*100)/100;
 return R;});
await b.close();
const ok=[];const t=(nome,cond)=>ok.push([nome,!!cond]);
for(const [n,r] of Object.entries(R.datas))t(`data futura bloqueada: ${n}`,r.bloqueou&&!r.gravou&&!r.erro);
t('venda com data de hoje continua funcionando',R.vendaHoje==='Vendido');
t('castração com data de hoje continua funcionando',R.castrouHoje);
t('reabrir Relatórios não regrava partidas',R.regravadas.length===0&&R.pendentes===0);
t('lê os lançamentos poucas vezes',R.leituras<=6);
t('mudança real atualiza a partida',JSON.stringify(R.partidaLx)==='[80]');
t('balancete fecha',R.balancete===0);
t('sem erros na página',!errs.length);
for(const [n,c] of ok)console.log((c?'✔ ':'✘ ')+n);
const falhas=ok.filter(x=>!x[1]);
if(falhas.length){console.log(JSON.stringify(R,null,1));console.log(errs);}
console.log(falhas.length?`${falhas.length} FALHA(S)`:`TUDO OK (${ok.length})`);process.exit(falhas.length?1:0);
})();
