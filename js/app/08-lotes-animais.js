/* Gestão do Rebanho — js/app/08-lotes-animais.js
   Lotes e lista/ficha de animais.
   Script clássico: as funções e variáveis de nível superior são globais e compartilhadas
   com os demais arquivos. A ordem de carregamento está no index.html. */

/* ======================= LOTES ======================= */
async function telaLotes(){
  topoPagina();
  const {propriedades,lotes,animais}=await tudo();
  const conta=id=>animais.filter(a=>a.loteAtualId===id&&a.status==="Ativo").length;
  const qtdNome={};for(const l of lotes){const k=chaveNomeLote(l.nome);qtdNome[k]=(qtdNome[k]||0)+1;}
  const repetido=l=>qtdNome[chaveNomeLote(l.nome)]>1;
  const chipRep=l=>repetido(l)?` <span class="chip chip-off" style="color:var(--perigo)">nome repetido</span>`:"";
  const nRep=lotes.filter(repetido).length;
  let html=`<button class="voltar" onclick="telaLotesGrupos()">‹ Lotes e Grupos</button>
    <div class="sechead"><span class="sic">${ico("cerca")}</span><h2>Lotes</h2></div>
    <button class="btn" onclick="formNovoLote()">+ Novo lote</button>`;
  if(nRep)html+=`<div class="card" style="border-left:4px solid var(--perigo);cursor:default"><b>${nRep} lotes com nome repetido</b><div class="meta" style="margin-top:4px">Foram criados antes desta versão. Abra um deles e toque em ✎ Editar para renomear, ou apague o que estiver vazio.</div></div>`;
  if(lotes.length===0){html+=`<div class="vazio"><div class="big">▤</div><b>Nenhum lote</b><div class="meta">Crie um lote para organizar o rebanho.</div></div>`;}
  else{
    for(const p of propriedades){
      const ls=lotes.filter(l=>l.propriedadeId===p.id);if(!ls.length)continue;
      html+=`<div class="h3">${esc(p.nome)}</div>`;
      for(const l of ls)html+=`<div class="card row rt" onclick="verLote('${l.id}')">
        <div><div class="ti">${esc(l.nome)}${chipRep(l)}</div>${l.descricao?`<div class="meta">${esc(l.descricao)}</div>`:""}</div>
        <span class="badge">${conta(l.id)} 🐄</span></div>`;
    }
    const orfaos=lotes.filter(l=>!propriedades.find(p=>p.id===l.propriedadeId));
    if(orfaos.length){html+=`<div class="h3">Sem propriedade</div>`;
      for(const l of orfaos)html+=`<div class="card row rt" onclick="verLote('${l.id}')">
        <div class="ti">${esc(l.nome)}${chipRep(l)}</div><span class="badge">${conta(l.id)} 🐄</span></div>`;}
  }
  $t.innerHTML=html;
}
async function verLote(id){
  topoPagina();
  const l=await get("lotes",id),p=l.propriedadeId?await get("propriedades",l.propriedadeId):null;
  const _todosAn=await getAll("animais");_animaisPorId=new Map(_todosAn.map(a=>[a.id,a]));
  const animais=_todosAn.filter(a=>a.loteAtualId===id&&a.status==="Ativo");
  const nomeLote=l.nome;
  let lst=animais.length?"":`<div class="meta" style="padding:8px 4px">Nenhum animal ativo neste lote.</div>`;
  for(const a of animais.sort((x,y)=>(x.codigo||0)-(y.codigo||0)||String(x.brinco||"").localeCompare(String(y.brinco||""))))lst+=linhaAnimal(a,nomeLote,false); // V144: animal sem brinco não trava a tela
  $t.innerHTML=`<button class="voltar" onclick="telaLotes()">‹ Lotes</button>
    <div class="card"><div class="row"><div class="ti" style="font-size:19px">${esc(l.nome)}</div>
      <button class="btn-fant" style="padding:4px 8px;color:var(--verde);font-weight:700" onclick="formEditarLote('${id}')">✎ Editar</button></div>
      ${p?`<div class="meta">${esc(p.nome)}</div>`:""}
      ${l.descricao?`<div class="meta">${esc(l.descricao)}</div>`:""}
      <div class="meta">${animais.length} animais ativos</div></div>
    <button class="btn" onclick="formMedicarLote('${id}')">💊 Medicamento aplicado no lote inteiro</button>
    <div class="lado"><button class="btn btn-sec" onclick="formNovoAnimal('${id}')">+ Animal</button>
      <button class="btn btn-perigo" onclick="apagarLote('${id}')">Apagar</button></div>
    <div class="sel-cab"><div class="h3">Animais</div>${animais.length>1?`<button class="btn-fant sel-liga" onclick="loteSelecaoLigar(true)">☑ Selecionar vários</button>`:""}</div>
    <div id="lote_lista" data-lote="${id}">${lst}</div>
    <div class="sel-barra" id="sel_barra">
      <div class="sel-info"><b id="sel_qtd">0</b> selecionado(s) · <button class="btn-fant" onclick="loteSelecionarTodos()">Todos</button></div>
      <div class="lado"><button class="btn btn-sec" onclick="loteSelecaoLigar(false)">Cancelar</button>
        <button class="btn" onclick="formMoverSelecionados()">Mover de lote</button>
        <button class="btn btn-perigo" onclick="venderSelecionadosLote()">Vender</button></div>
    </div>`;
  // V161: no modo "Selecionar vários", tocar no animal marca/desmarca em vez de abrir a ficha.
  document.getElementById("lote_lista").addEventListener("click",e=>{
    const lista=e.currentTarget;if(!lista.classList.contains("selecionando"))return;
    const card=e.target.closest("[data-id]");if(!card)return;
    e.stopPropagation();e.preventDefault();card.classList.toggle("sel");loteSelecaoContar();
  },true);
}

/* ---- V161: selecionar vários animais do lote e mover para outro lote ---- */
function loteSelecaoLigar(on){
  const lista=document.getElementById("lote_lista");if(!lista)return;
  lista.classList.toggle("selecionando",on);
  if(!on)lista.querySelectorAll(".sel").forEach(c=>c.classList.remove("sel"));
  loteSelecaoContar();
}
function loteSelecionados(){return [...document.querySelectorAll("#lote_lista .sel[data-id]")].map(c=>c.dataset.id);}
function loteSelecaoContar(){const q=document.getElementById("sel_qtd");if(q)q.textContent=loteSelecionados().length;}
function loteSelecionarTodos(){
  const cards=[...document.querySelectorAll("#lote_lista [data-id]")],todos=cards.every(c=>c.classList.contains("sel"));
  cards.forEach(c=>c.classList.toggle("sel",!todos));loteSelecaoContar();
}
// V179: vender os animais marcados — abre direto os dados da venda (fluxo em js/modulos/03-saida-animais.js).
async function venderSelecionadosLote(){
  const ids=loteSelecionados();if(!ids.length)return alert("Toque nos animais que deseja vender.");
  const lista=document.getElementById("lote_lista"),l=await get("lotes",lista.dataset.lote);
  return venderAnimaisSelecionados(ids,`Lote ${l?l.nome:""} · seleção`,lista.dataset.lote);
}
async function formMoverSelecionados(){
  const ids=loteSelecionados();if(!ids.length)return alert("Toque nos animais que deseja mover.");
  if(!(await podeUsarApp("Mover animal de lote")))return;
  const origem=document.getElementById("lote_lista").dataset.lote;
  const {propriedades,lotes}=await tudo();const outros=lotes.filter(l=>l.id!==origem);
  if(!outros.length)return alert("Não há outro lote. Cadastre o lote de destino primeiro.");
  const opt=`<option value="">— selecione —</option>`+outros.map(l=>{const p=propriedades.find(x=>x.id===l.propriedadeId);
    return`<option value="${l.id}">${esc(l.nome)}${p?` — ${esc(p.nome)}`:""}</option>`;}).join("");
  abrir(`<h2>Mover ${ids.length} animal(is)</h2><div class="meta">Cada animal ganha um registro de movimentação no histórico.</div>
    <label>Lote de destino</label><select id="mv_lote_varios">${opt}</select>
    <label>Data da troca</label><input id="mv_data_varios" type="date" value="${hoje()}" max="${hoje()}">
    <div class="lado" style="margin-top:18px"><button class="btn btn-sec" onclick="fechar()">Cancelar</button>
      <button class="btn" onclick="confMoverSelecionados()">Mover</button></div>`);
}
async function confMoverSelecionados(){
  const destino=val("mv_lote_varios");if(!destino)return alert("Selecione o lote de destino.");
  const ids=loteSelecionados(),origem=document.getElementById("lote_lista").dataset.lote;
  const data=val("mv_data_varios")||hoje();if(data>hoje())return alert("A data da troca não pode ser no futuro.");
  const lotes=await getAll("lotes");
  for(const id of ids)await moverAnimal(id,destino,data,null,lotes);
  fechar();
  const l=await get("lotes",destino);
  await verLote(origem);
  const cab=document.querySelector("#tela .card");
  if(cab)cab.insertAdjacentHTML("afterend",`<div class="sel-ok">✓ ${ids.length} animal(is) movido(s) para <b>${esc(l?l.nome:"outro lote")}</b>.</div>`);
}

/* ======================= ANIMAIS ======================= */
let _dadosAnimais=null;
async function telaAnimais(){
  topoPagina();
  const {propriedades,lotes,animais,marcas,medicamentos,pastos,grupos,grupo_animais}=await tudo();
  const eventos=await getAll("eventos");
  const nomeLote=id=>(lotes.find(l=>l.id===id)||{}).nome||"—";
  const marcaSigla=id=>{const m=marcas.find(x=>x.id===id);return m?(m.sigla||m.nome||""):"";};
  // conjunto de medicamentos aplicados a cada animal
  const medPorAnimal={};
  for(const e of eventos){if(e.tipo==="Medicamento")for(const m of medicamentosDoEvento(e))(medPorAnimal[e.animalId]=medPorAnimal[e.animalId]||new Set()).add(m);}
  // grupos podem conter o mesmo animal simultaneamente
  const gruposPorAnimal={};
  for(const v of grupo_animais){(gruposPorAnimal[v.animalId]=gruposPorAnimal[v.animalId]||new Set()).add(v.grupoId);}
  // pasto atual é inferido pelo lote que está ocupando o pasto
  const pastosPorLote={};
  for(const pt of pastos){if(pt.loteId){(pastosPorLote[pt.loteId]=pastosPorLote[pt.loteId]||new Set()).add(pt.id);}}
  _dadosAnimais={animais,nomeLote,marcaSigla,medPorAnimal,gruposPorAnimal,pastosPorLote,marcas,medicamentos,lotes,pastos,grupos};

  let html=`<button class="voltar" onclick="irAba('painel')">‹ Gestão Operacional</button>
    <button class="btn" onclick="formNovoAnimal()">+ Novo animal</button>
    <button class="btn btn-sec" onclick="formDesmama()">🍼 Registrar desmama</button>`;
  if(lotes.length===0){html+=`<div class="vazio"><div class="big">🐄</div><b>Crie um lote primeiro</b><div class="meta">Todo animal pertence a um lote.</div></div>`;return void($t.innerHTML=html);}
  if(animais.length===0){html+=`<div class="vazio"><div class="big">🐄</div><b>Nenhum animal</b><div class="meta">Cadastre um animal ou registre um nascimento.</div></div>`;return void($t.innerHTML=html);}
  html+=`<input id="busca" placeholder="Buscar por brinco, nome ou nº…" oninput="filtrarAnimais()" style="margin-bottom:10px">
    <div class="filtros-animais">
      <select id="f_tipo" onchange="atualizarCriterioFiltroAnimais()">
        <option value="">Escolher tipo de filtro</option>
        <option value="marca">Marca / dono</option>
        <option value="med">Medicação</option>
        <option value="nasc">Nascimento</option>
        <option value="desmama">Desmama</option>
        <option value="grupo">Grupo</option>
        <option value="pasto">Pasto</option>
        <option value="lote">Lote</option>
        <option value="sexo">Sexo</option>
        <option value="raca">Raça</option>
        <option value="status">Situação do animal</option>
      </select>
      <select id="f_criterio" onchange="filtrarAnimais()" disabled>
        <option value="">Primeiro escolha o tipo de filtro</option>
      </select>
    </div>
    <div class="row" style="margin:0 4px 8px"><span id="animais_count" class="meta"></span>
      <button id="limpar_filtros_animais" class="btn-fant" style="padding:2px 6px;color:var(--verde);display:none" onclick="limparFiltrosAnimais()">Limpar filtro</button></div>
    <div id="lista"></div>`;
  $t.innerHTML=html;
  filtrarAnimais();
}
function atualizarCriterioFiltroAnimais(){
  if(!_dadosAnimais)return;
  const tipo=(document.getElementById("f_tipo")||{}).value||"";
  const c=document.getElementById("f_criterio");if(!c)return;
  const {marcas,medicamentos,lotes,pastos,grupos}=_dadosAnimais;
  let opts=[];
  if(tipo==="marca"){
    opts=marcas.map(m=>[m.id,(m.sigla?m.sigla+" · ":"")+(m.nome||m.sigla||"Marca")]);
    opts.push(["__sem","Sem marca / dono"]);
  }else if(tipo==="med"){
    opts=medicamentos.map(m=>[m.id,m.nome||"Medicamento"]);opts.push(["__sem","Sem medicação registrada"]);
  }else if(tipo==="nasc"){
    opts=[["1","Último 1 mês"],["3","Últimos 3 meses"],["5","Últimos 5 meses"],["7","Últimos 7 meses"],["12","Últimos 12 meses"],["__sem","Sem data de nascimento"]];
  }else if(tipo==="desmama"){
    opts=[["todos","Todos os nascidos na propriedade"],["desmamados","Desmamados"],["adesmamar","Vão desmamar (ainda com a mãe)"]];
  }else if(tipo==="grupo"){
    opts=grupos.map(g=>[g.id,g.nome||"Grupo"]);opts.push(["__sem","Sem grupo"]);
  }else if(tipo==="pasto"){
    opts=pastos.map(pt=>[pt.id,pt.nome||"Pasto"]);opts.push(["__sem","Sem pasto atual"]);
  }else if(tipo==="lote"){
    opts=lotes.map(l=>[l.id,l.nome||"Lote"]);opts.push(["__sem","Sem lote"]);
  }else if(tipo==="sexo"){
    opts=[["F","Fêmea"],["M","Macho"]];
  }else if(tipo==="raca"){
    const outras=[...new Set((_dadosAnimais.animais||[]).map(a=>a.raca).filter(r=>r&&!RACAS.includes(r)))].sort();
    opts=[...RACAS.map(r=>[r,r]),...outras.map(r=>[r,r]),["__sem","Raça não informada"]];
  }else if(tipo==="status"){
    opts=[["Ativo","Ativo"],["Vendido","Vendido"],["Morto","Morto"]];
  }
  if(!tipo){c.innerHTML='<option value="">Primeiro escolha o tipo de filtro</option>';c.disabled=true;}
  else if(!opts.length){c.innerHTML='<option value="">Nenhuma opção cadastrada</option>';c.disabled=true;}
  else{c.innerHTML='<option value="">Escolha o critério</option>'+opts.map(([v,n])=>`<option value="${esc(v)}">${esc(n)}</option>`).join("");c.disabled=false;}
  filtrarAnimais();
}
function limparFiltrosAnimais(){
  const tipo=document.getElementById("f_tipo");if(tipo)tipo.value="";
  const c=document.getElementById("f_criterio");if(c){c.innerHTML='<option value="">Primeiro escolha o tipo de filtro</option>';c.value="";c.disabled=true;}
  const b=document.getElementById("busca");if(b)b.value="";
  filtrarAnimais();
}
function filtrarAnimais(){
  if(!_dadosAnimais)return;
  const {animais,nomeLote,marcaSigla,medPorAnimal,gruposPorAnimal,pastosPorLote}=_dadosAnimais;
  const t=(val("busca")||"").toLowerCase();
  const tipo=(document.getElementById("f_tipo")||{}).value||"";
  const criterio=(document.getElementById("f_criterio")||{}).value||"";
  let limite=null;
  if(tipo==="nasc"&&criterio&&criterio!=="__sem"){const d=new Date();d.setMonth(d.getMonth()-Number(criterio));limite=d.getTime();}
  const lista=animais.slice().sort((x,y)=>(x.codigo||0)-(y.codigo||0)).filter(a=>{
    if(t){const blob=((a.brinco||"")+" "+(a.nome||"")+" "+codAnimal(a)).toLowerCase();if(!blob.includes(t))return false;}
    if(!tipo||!criterio)return true;
    if(tipo==="marca")return criterio==="__sem"?!a.marcaId:a.marcaId===criterio;
    if(tipo==="med"){
      const s=medPorAnimal[a.id];return criterio==="__sem"?(!s||s.size===0):!!(s&&s.has(criterio));
    }
    if(tipo==="nasc"){
      if(criterio==="__sem")return !a.dataNascimento;
      if(!a.dataNascimento)return false;const dn=dataParaTs(a.dataNascimento);return dn!=null&&dn>=limite;
    }
    if(tipo==="desmama"){
      if(a.nascidoNaPropriedade!==true)return false;
      if(criterio==="desmamados")return !!a.desmamado;
      if(criterio==="adesmamar")return !a.desmamado;
      return true;
    }
    if(tipo==="grupo"){
      const s=gruposPorAnimal[a.id];return criterio==="__sem"?(!s||s.size===0):!!(s&&s.has(criterio));
    }
    if(tipo==="pasto"){
      const s=pastosPorLote[a.loteAtualId];return criterio==="__sem"?(!s||s.size===0):!!(s&&s.has(criterio));
    }
    if(tipo==="lote")return criterio==="__sem"?!a.loteAtualId:a.loteAtualId===criterio;
    if(tipo==="sexo")return a.sexo===criterio;
    if(tipo==="raca")return criterio==="__sem"?!a.raca:a.raca===criterio;
    if(tipo==="status")return a.status===criterio;
    return true;
  });
  if(tipo==="desmama"&&criterio==="adesmamar")lista.sort((x,y)=>{const dx=desmamaInfo(x),dy=desmamaInfo(y);return (dx.semData?1e9:dx.diasRestantes)-(dy.semData?1e9:dy.diasRestantes);});
  const cont=document.getElementById("lista");
  if(cont)cont.innerHTML=lista.length?lista.map(a=>{a._marcaSigla=marcaSigla(a.marcaId);return linhaAnimal(a,nomeLote(a.loteAtualId),true);}).join(""):`<div class="meta" style="padding:12px 4px">Nenhum animal com esse filtro.</div>`;
  const cEl=document.getElementById("animais_count");if(cEl)cEl.textContent=`${lista.length} de ${animais.length} animal(is)`;
  const limpar=document.getElementById("limpar_filtros_animais");if(limpar)limpar.style.display=(t||tipo||criterio)?"block":"none";
}
// V123: "Nasc. dd/mm/aaaa" ou "Compra dd/mm/aaaa" ao lado do nome / código
function dataAquisicao(a){
  if(!a)return "";
  if(a.dataCompra)return a.dataCompra;
  return a.criadoEm?tsData(a.criadoEm):"";
}
/* ======================= TROCA DE LOTE E HISTÓRICO (V177) =======================
   Toda troca de lote passa por moverAnimal(): muda o lote atual e grava o evento "Movimentação"
   com loteDeId/loteParaId. Com isso o app sabe em que lote — e, pelo histórico dos pastos, em que
   pasto e propriedade — o animal estava em cada data (usado na Análise).
   Movimentações antigas (sem os ids) são lidas pelo texto 'De "X" para "Y"' (nome do lote). */
async function moverAnimal(id,novoLote,data,hora,lotesCache){
  const a=await get("animais",id);if(!a||!novoLote||a.loteAtualId===novoLote)return false;
  const lotes=lotesCache||await getAll("lotes"),nome=lid=>(lotes.find(l=>l.id===lid)||{}).nome||"—";
  const de=a.loteAtualId||null;
  a.loteAtualId=novoLote;await put("animais",a);
  await registrarEvento(id,"Movimentação",data||hoje(),`De "${nome(de)}" para "${nome(novoLote)}"`,
    {hora:hora||horaAgora(),loteDeId:de,loteParaId:novoLote});
  return true;
}
// Períodos do animal em cada lote: [{loteId, ini, fim}] (datas "aaaa-mm-dd"; ini null = desde a entrada
// sem data; fim null = até hoje). O último período é sempre o lote atual do animal.
function historicoLotesAnimal(a,eventos,lotes){
  const idPorNome=n=>{const l=lotes.find(x=>x.nome===n);return l?l.id:null;};
  const movs=eventos.filter(e=>e.animalId===a.id&&e.tipo==="Movimentação"&&e.data).map(e=>{
    let de=e.loteDeId,para=e.loteParaId;
    if(de===undefined&&para===undefined){const m=/De "(.*)" para "(.*)"/.exec(e.detalhes||"");if(m){de=idPorNome(m[1]);para=idPorNome(m[2]);}}
    return {data:e.data,criadoEm:e.criadoEm||0,de:de||null,para:para||null};
  }).sort((x,y)=>x.data.localeCompare(y.data)||x.criadoEm-y.criadoEm);
  const entrada=(a.nascidoNaPropriedade===true?a.dataNascimento:dataAquisicao(a))||null;
  const saida=a.status!=="Ativo"&&a.saida&&a.saida.data?a.saida.data:null;
  const per=[];let lote=movs.length?movs[0].de:a.loteAtualId,ini=entrada;
  for(const m of movs){
    if(entrada&&m.data<entrada)continue; // movimentação antes da entrada (data errada): ignora
    if(m.data!==ini||per.length||ini==null)per.push({loteId:lote,ini,fim:m.data});
    lote=m.para;ini=m.data;
  }
  per.push({loteId:a.loteAtualId||lote,ini,fim:saida});
  // Lote que não se sabe mais (nome mudou ou foi apagado): usa o lote do período seguinte.
  for(let i=per.length-2;i>=0;i--)if(!per[i].loteId)per[i].loteId=per[i+1].loteId;
  return per.filter(p=>!(p.ini&&p.fim&&p.fim<p.ini));
}
// Lote em que o animal estava numa data.
function loteDoAnimalNaData(a,data,eventos,lotes){
  const per=historicoLotesAnimal(a,eventos,lotes);
  const p=per.find(p=>(!p.ini||p.ini<=data)&&(!p.fim||data<p.fim))||per[per.length-1];
  return p?p.loteId:null;
}

function origemTag(a){
  if(!a)return "";
  if(a.nascidoNaPropriedade===true)return `<span class="origem-tag">Nasc. ${a.dataNascimento?fmt(a.dataNascimento):"—"}</span>`;
  if(a.nascidoNaPropriedade===false){const d=dataAquisicao(a);return `<span class="origem-tag">Compra ${d?fmt(d):"—"}</span>`;}
  return "";
}
function desmamaLinhaLista(a){
  if(a.nascidoNaPropriedade!==true||a.status!=="Ativo")return "";
  const d=desmamaInfo(a);
  const atras=!d.desmamado&&!d.semData&&d.diasRestantes<0;
  return `<div class="meta" style="margin-top:6px${atras?";color:#c0392b;font-weight:600":d.desmamado?";color:var(--verde)":""}">${desmamaLabel(a)}</div>`;
}
function linhaAnimal(a,nomeLote,mostraLote){
  const sx=sexoChip(a.sexo);
  const st=a.status!=="Ativo"?`<span class="chip chip-off">${a.status}</span>`:"";
  const idchip=(a.brinco||a.nome)?`${(a.brinco||a.nome)?`<span class="chip chip-id">${codAnimal(a)}</span>`:""}`:"";
  return `<div class="card rt" data-id="${a.id}" data-b="${esc(((a.brinco||"")+" "+(a.nome||"")+" "+codAnimal(a)).toLowerCase())}" onclick="verAnimal('${a.id}')">
    <div style="display:flex;gap:12px;align-items:center">
      ${animalThumb(a,46)}
      <div style="flex:1;min-width:0">
        <div class="ti">${esc(rotulo(a))}${a.brinco&&a.nome?` · ${esc(a.nome)}`:""}${origemTag(a)}</div>
        <div class="meta chips-linha" style="margin-top:8px">${sx}${st}${idchip}${mostraLote?`<span class="chip chip-lote">▦ ${esc(nomeLote)}</span>`:""}
          ${a._marcaSigla?`<span class="chip chip-marca">${esc(a._marcaSigla)}</span>`:""}</div>
        ${a.nascidoNaPropriedade===true?`<div class="meta" style="margin-top:6px">Mãe: <b>${esc(maeTexto(a))}</b></div>`:""}
        ${desmamaLinhaLista(a)}
      </div>
    </div></div>`;
}
async function verAnimal(id){
  topoPagina();
  const a=await get("animais",id),{lotes,marcas}=await tudo();
  const nomeLote=(lotes.find(l=>l.id===a.loteAtualId)||{}).nome||"—";
  const marca=marcas.find(m=>m.id===a.marcaId);
  const mae=a.maeId?await get("animais",a.maeId):null;
  const filhos=(await getAll("animais")).filter(f=>f.maeId===id);
  const gruposTodos=await getAll("grupos");
  const vinculosGrupo=(await getAll("grupo_animais")).filter(v=>v.animalId===id);
  const gruposAnimal=vinculosGrupo.map(v=>gruposTodos.find(g=>g.id===v.grupoId)).filter(Boolean);
  const gruposChips=gruposAnimal.map(g=>`<span class="chip chip-marca">👥 ${esc(g.nome)}</span>`).join("");
  const eventos=(await getAll("eventos")).filter(e=>e.animalId===id)
    .sort((x,y)=>y.data.localeCompare(x.data)||y.criadoEm-x.criadoEm);
  const {medicamentos}=await tudo();
  const nomeMed=id=>{const m=medicamentos.find(x=>x.id===id);return m?m.nome:"";};
  const evItens=eventos.map(e=>{
    const quando=fmt(e.data)+(e.hora?` ${e.hora}`:"");
    const med=e.medicamentoId?`${esc(nomeAplicacaoEvento(e,medicamentos,nomeMed))}${e.via?` (${esc(e.via)})`:""}${e.dose?` · ${esc(e.dose)}`:""}`:"";
    return `<div class="evt"><div class="row"><div class="tp">${esc(e.tipo)}</div>
      <button class="btn-fant" style="padding:2px 6px;color:var(--perigo)" onclick="excluirEvento('${e.id}','${id}')">✕</button></div>
      <div class="dt">${quando}</div>${med?`<div class="de">${med}</div>`:""}${e.detalhes?`<div class="de">${esc(e.detalhes)}</div>`:""}</div>`;
  });
  let tl=eventos.length?verMais(evItens,"evento(s)"):`<div class="meta">Sem eventos ainda.</div>`;
  $t.innerHTML=`<button class="voltar" onclick="telaAnimais()">‹ Animais</button>
    <div class="card">
      <div style="display:flex;gap:14px;align-items:flex-start">
        <div class="an-thumb" style="width:84px;height:84px;font-size:34px${a.foto?';cursor:zoom-in':''}" ${a.foto?`onclick="ampliarFotoAnimal('${id}')"`:""}>${a.foto?`<img src="${esc(a.foto)}" alt="">`:"🐄"}</div>
        <div style="flex:1;min-width:0">
          <div class="ti" style="font-size:20px">${esc(rotulo(a))}${a.brinco&&a.nome?` · ${esc(a.nome)}`:""} ${(a.brinco||a.nome)?`<span class="chip chip-id">${codAnimal(a)}</span>`:""}${origemTag(a)}</div>
          <div class="meta chips-linha" style="margin-top:8px">
            ${sexoChip(a.sexo)}
            <span class="chip chip-lote">▦ ${esc(nomeLote)}</span>
            ${marca?`<span class="chip chip-marca">${esc(marca.sigla)}</span>`:""}
            ${a.castrado?`<span class="chip chip-off">✂️ Castrado</span>`:""}
            ${a.status!=="Ativo"?`<span class="chip chip-off">${a.status}</span>`:""}
            ${gruposChips}</div>
        </div>
      </div>
      <div class="meta" style="margin-top:8px">
        ${a.nascidoNaPropriedade?`Origem: nascido na propriedade<br>`:(a.nascidoNaPropriedade===false?`Origem: comprado em ${dataAquisicao(a)?fmt(dataAquisicao(a)):"—"}${a.pesoCompraKg?` — ${a.pesoCompraKg} kg vivo`:""}<br>`:"")}
        ${a.custoEstoque?`Custo de estoque: ${moeda(a.custoEstoque)}<br>`:""}
        ${a.raca?`Raça: ${esc(a.raca)}<br>`:`Raça: não informada<br>`}
        ${a.dataNascimento?`Nascimento: ${fmt(a.dataNascimento)}${Number(a.pesoNascimentoKg)>0?` — ${numFmt(a.pesoNascimentoKg)} kg ao nascer`:""}<br>`:""}
        ${mae?`Mãe: <b onclick="verAnimal('${mae.id}')" style="color:var(--verde);cursor:pointer">${esc(nomeMae(mae))}</b><br>`:(a.nascidoNaPropriedade===true?`Mãe: não informada<br>`:"")}
        ${filhos.length?`Filhos: ${filhos.length}`:""}</div>
      ${a.saida?blocoSaida(a.saida):""}</div>
    ${a.nascidoNaPropriedade===true?blocoDesmamaFicha(a):""}
    <div class="animal-actions">
      <button class="btn btn-sec" onclick="formEditarAnimal('${id}')">✎ Editar dados</button>
      <button class="btn btn-sec" onclick="gerenciarGruposAnimal('${id}')">👥 Grupos (${gruposAnimal.length})</button>
      <button class="btn btn-sec btn-ico" onclick="analiseAnimal('${id}')">${ico("grafico")} Análise do animal (GMD e margem)</button>
      ${a.status==="Ativo"?`<div class="lado"><button class="btn" onclick="formMedicarAnimal('${id}')">💊 Medicar</button>
        <button class="btn btn-sec" onclick="formMover('${id}')">↷ Mover lote</button></div>
      <button class="btn btn-sec" onclick="formEvento('${id}')">+ Registrar evento de manejo</button>
      ${a.sexo==="M"&&!a.castrado?`<button class="btn btn-sec" onclick="castrarAnimal('${id}')">✂️ Registrar castração</button>`:""}`
      :`<div class="meta" style="margin:2px 4px 12px">Animal ${String(a.status||"baixado").toLowerCase()}: manejo, medicação e troca de lote não se aplicam mais.</div>`}
    </div>
    ${a.status==="Ativo"?`<button class="btn btn-perigo animal-saida" onclick="formSaida('${id}')">↩ Registrar saída (morte/venda)</button>`:""}
    <div class="h3">Histórico</div>${tl}
    <button class="btn-fant" onclick="apagarAnimal('${id}')">Apagar animal</button>`;
}

// V123: desmama fica na ficha de quem nasceu na propriedade (a página "Nascimentos" foi removida)
function blocoDesmamaFicha(a){
  const d=desmamaInfo(a);
  const atras=!d.desmamado&&!d.semData&&d.diasRestantes<0;
  const botoes=a.desmamado
    ?`<button class="btn-fant" style="padding:6px 10px 0 0;color:var(--verde);font-weight:600" onclick="formDesmama('${a.id}')">✎ Editar desmama</button>`
    :(a.status==="Ativo"?`<button class="btn btn-sec" style="margin:10px 0 0" onclick="formDesmama('${a.id}')">🍼 Registrar desmama</button>`:"");
  return `<div class="card" style="cursor:default;border-left:4px solid ${atras?"#c0392b":"var(--verde)"}">
    <div class="meta">Desmama</div>
    <div class="ti" style="font-size:16px;${atras?"color:#c0392b":""}">${desmamaLabel(a)}</div>
    ${botoes}</div>`;
}

/* ======================= ANIMAIS DE SERVIÇO (V178) =======================
   Cavalo, burro, cão... que ajudam no manejo. Ficam na store "animais" com servico:true e NÃO
   fazem parte do rebanho: getAll("animais") não os traz (02-banco-local.js), então ficam fora de
   contagens, lotação, UA, análise, venda e troca de lote. Lidos com getAll("animais",{servico:true}).
   Gastos: lançamentos de custo de produção na categoria "Animais de serviço", com
   apropriacaoTipo:"servico" e animalServicoId (custo indireto da propriedade, não vai para nenhum boi).
   - Remédio do estoque: formAplicacao (alvo "Animal de serviço") → registrarConsumoServico() — baixa no estoque (insumo_mov com animalServicoId)
     e custo (consumo_insumo, partida D Custo de produção / C Estoque de insumos).
   - Outros gastos (veterinário, ferrador, sela...): formGastoServico() — lançamento manual à vista ou a prazo. */
const ESPECIES_SERVICO=["Cavalo","Égua","Burro","Mula","Cão","Outro"];
const TIPOS_GASTO_SERVICO=["Medicamento / vacina","Veterinário","Ferrageamento","Alimentação","Arreio / sela","Outros"];
const CATEGORIA_SERVICO="Animais de serviço";

// Tipo de gasto de um item do estoque usado no animal de serviço.
const tipoGastoDoItem=it=>!it?"Outros":ehMedicamentoEstoque(it)?"Medicamento / vacina":(it.grupo==="manutencao"?"Outros":"Alimentação");
const nomeServico=s=>s?(s.nome||s.especie||"Animal de serviço"):"Animal de serviço";
const thumbServico=(s,size)=>`<div class="an-thumb" style="width:${size}px;height:${size}px">${s.foto?`<img src="${esc(s.foto)}" alt="">`:ico("ferradura")}</div>`;
// Gastos de um animal de serviço: lançamentos ligados a ele + baixas do estoque sem valor (custo médio zero).
function gastosDoServico(id,lancamentos,movs,insumos){
  const lancs=lancamentos.filter(l=>l.tipo!=="partida_contabil"&&l.animalServicoId===id);
  const comLanc=new Set(lancs.filter(l=>l.origem==="consumo_insumo").map(l=>l.refId));
  const itens=lancs.map(l=>({id:l.id,lancId:l.id,movId:l.origem==="consumo_insumo"?l.refId:null,data:l.data,valor:Number(l.valor)||0,
    tipo:l.tipoGasto||(l.origem==="consumo_insumo"?"Medicamento / vacina":"Outros"),descricao:l.descricao||"",aPrazo:l.aVista===false}));
  for(const m of movs)if(m.animalServicoId===id&&!comLanc.has(m.id)){
    const it=insumos.find(i=>i.id===m.insumoId);
    itens.push({id:m.id,lancId:null,movId:m.id,data:m.data,valor:0,tipo:tipoGastoDoItem(it),
      descricao:`${it?it.nome:"Item do estoque"} (${numFmt(m.qtd)} ${m.unidade||"un"}) · sem custo no estoque`});
  }
  return itens.sort((x,y)=>String(y.data).localeCompare(String(x.data)));
}
async function dadosServico(){
  const [servicos,lancamentos,movs,insumos,propriedades]=await Promise.all([getAll("animais",{servico:true}),
    getAll("lancamentos"),getAll("insumo_mov"),getAll("insumos"),getAll("propriedades")]);
  return {servicos,lancamentos,movs,insumos,propriedades};
}

async function telaAnimaisServico(){
  topoPagina();
  const d=await dadosServico(),ano=hoje().slice(0,4);
  const nomeProp=id=>(d.propriedades.find(p=>p.id===id)||{}).nome||"";
  const card=s=>{const g=gastosDoServico(s.id,d.lancamentos,d.movs,d.insumos).filter(i=>String(i.data).slice(0,4)===ano).reduce((t,i)=>t+i.valor,0);
    return `<div class="card rt an-item" onclick="verAnimalServico('${s.id}')"><div class="an-item-cab">${thumbServico(s,46)}
      <div class="ti" style="flex:1;min-width:0">${esc(nomeServico(s))}<div class="meta">${esc(s.especie||"")}${d.propriedades.length>1&&nomeProp(s.propriedadeId)?` · ${esc(nomeProp(s.propriedadeId))}`:""}</div></div>
      <div style="text-align:right"><b>${moeda(g)}</b><div class="meta">em ${ano}</div></div></div></div>`;};
  const ativos=d.servicos.filter(s=>s.status!=="Inativo").sort((x,y)=>nomeServico(x).localeCompare(nomeServico(y),'pt-BR'));
  const inativos=d.servicos.filter(s=>s.status==="Inativo");
  $t.innerHTML=`<button class="voltar" onclick="telaPainel()">‹ Gestão Operacional</button>
    <div class="sechead"><span class="sic" data-ico="ferradura"></span><h2>Animais de serviço</h2></div>
    <div class="meta" style="margin:-4px 4px 14px">Cavalos, burros e cães que ajudam no manejo. Não entram no rebanho, na lotação nem na análise; os gastos com eles são custo de produção da propriedade.</div>
    <button class="btn" style="margin:0 0 14px" onclick="formAnimalServico()">+ Cadastrar animal de serviço</button>
    ${ativos.map(card).join("")||`<div class="vazio"><b>Nenhum animal de serviço cadastrado.</b></div>`}
    ${inativos.length?`<details class="card"><summary class="ti" style="font-size:15px">Não estão mais na propriedade (${inativos.length})</summary>${inativos.map(card).join("")}</details>`:""}`;
}

async function formAnimalServico(id){
  if(!(await podeUsarApp("Cadastrar animal de serviço")))return;
  const s=id?await get("animais",id):null;
  const propriedades=await getAll("propriedades");
  if(!propriedades.length)return alert("Cadastre uma propriedade primeiro (Perfil › Propriedades).");
  _animalFoto=s&&s.foto||"";
  const opt=(arr,sel)=>arr.map(x=>`<option value="${esc(x)}" ${x===sel?"selected":""}>${esc(x)}</option>`).join("");
  abrir(`<h2>${s?"Editar animal de serviço":"Cadastrar animal de serviço"}</h2>
    <div style="display:flex;justify-content:center;margin:6px 0 10px">
      <div class="avatar-wrap" style="width:74px;height:74px" onclick="document.getElementById('an_file').click()">
        <div class="avatar" id="an_avatar" style="width:74px;height:74px;border-radius:14px">${_animalFoto?`<img src="${_animalFoto}" alt="">`:ico("ferradura")}</div>
        <div class="avatar-cam">📷</div></div></div>
    <input type="file" id="an_file" accept="image/*" style="display:none" onchange="pickFotoAnimal(this)">
    <div class="meta" style="text-align:center;margin:-4px 0 10px">Foto (opcional)</div>
    <label>Nome *</label><input id="sv_nome" value="${esc(s&&s.nome||"")}" placeholder="Ex: Trovão">
    <label>Espécie</label><select id="sv_especie">${opt(ESPECIES_SERVICO,s?s.especie:"Cavalo")}</select>
    <label>Propriedade *</label><select id="sv_prop">${propriedades.map(p=>`<option value="${p.id}" ${s&&s.propriedadeId===p.id?"selected":""}>${esc(p.nome)}</option>`).join("")}</select>
    <label>Desde quando está com você (opcional)</label><input id="sv_entrada" type="date" value="${s&&s.dataEntrada||""}" max="${hoje()}">
    <label>Observação (opcional)</label><input id="sv_obs" value="${esc(s&&s.obs||"")}" placeholder="Ex: pelagem, idade, cuidados">
    ${s?`<label>Situação</label><select id="sv_status"><option value="Ativo">Na propriedade</option><option value="Inativo" ${s.status==="Inativo"?"selected":""}>Não está mais (vendido, morreu, doado…)</option></select>`:""}
    <div class="lado" style="margin-top:18px"><button class="btn btn-sec" onclick="fechar()">Cancelar</button>
      <button class="btn" onclick="salvarAnimalServico(${s?`'${s.id}'`:""})">Salvar</button></div>
    ${s?`<button class="btn-fant" style="margin-top:12px;color:var(--perigo)" onclick="apagarAnimalServico('${s.id}')">Apagar cadastro</button>`:""}`);
}
async function salvarAnimalServico(id){
  const nome=val("sv_nome").trim();if(!nome)return alert("Informe o nome do animal.");
  const entrada=val("sv_entrada");if(entrada&&entrada>hoje())return alert("A data não pode ser no futuro.");
  const s=id?await get("animais",id):{id:uid(),servico:true,status:"Ativo",criadoEm:Date.now()};
  Object.assign(s,{nome,especie:val("sv_especie"),propriedadeId:val("sv_prop"),dataEntrada:entrada||"",obs:val("sv_obs"),foto:_animalFoto||""});
  if(id&&document.getElementById("sv_status"))s.status=val("sv_status");
  await put("animais",s);fechar();verAnimalServico(s.id);
}
async function apagarAnimalServico(id){
  const d=await dadosServico();
  if(gastosDoServico(id,d.lancamentos,d.movs,d.insumos).length)return alert("Este animal tem gastos registrados. Para guardar o histórico, marque a situação como \"Não está mais\" em vez de apagar.");
  if(!confirm("Apagar o cadastro deste animal de serviço?"))return;
  await del("animais",id);fechar();telaAnimaisServico();
}

async function verAnimalServico(id){
  topoPagina();
  const s=await get("animais",id);if(!s||!s.servico)return telaAnimaisServico();
  const d=await dadosServico(),ano=hoje().slice(0,4);
  const itens=gastosDoServico(id,d.lancamentos,d.movs,d.insumos);
  const doAno=itens.filter(i=>String(i.data).slice(0,4)===ano);
  const porTipo={};doAno.forEach(i=>{porTipo[i.tipo]=(porTipo[i.tipo]||0)+i.valor;});
  const prop=(d.propriedades.find(p=>p.id===s.propriedadeId)||{}).nome||"";
  $t.innerHTML=`<button class="voltar" onclick="telaAnimaisServico()">‹ Animais de serviço</button>
    <div class="card"><div class="an-item-cab">${thumbServico(s,56)}<div style="flex:1;min-width:0">
        <div class="ti" style="font-size:20px">${esc(nomeServico(s))}</div>
        <div class="meta">${esc(s.especie||"")}${prop?` · ${esc(prop)}`:""}${s.dataEntrada?` · desde ${fmt(s.dataEntrada)}`:""}</div></div>
      ${s.status==="Inativo"?`<span class="chip chip-off">Não está mais</span>`:""}</div>
      ${s.obs?`<div class="meta" style="margin-top:8px">${esc(s.obs)}</div>`:""}
      <button class="btn btn-sec" style="margin:12px 0 0" onclick="formAnimalServico('${id}')">✎ Editar dados</button></div>
    <div class="an-destaques">
      <div><span>Gasto em ${ano}</span><b>${moeda(doAno.reduce((t,i)=>t+i.valor,0))}</b><small>${doAno.length} registro(s)</small></div>
      <div><span>Gasto total</span><b>${moeda(itens.reduce((t,i)=>t+i.valor,0))}</b><small>desde o cadastro</small></div>
    </div>
    ${Object.keys(porTipo).length?`<div class="card"><div class="h3" style="margin-top:0">${ano} por tipo de gasto</div>
      <div class="an-custo-cats">${Object.entries(porTipo).sort((x,y)=>y[1]-x[1]).map(([k,v])=>`<div><span>${esc(k)}</span><b>${moeda(v)}</b></div>`).join("")}</div></div>`:""}
    ${s.status!=="Inativo"?`<div class="lado" style="margin:0 0 12px">
      <button class="btn btn-ico" onclick="formAplicacao({voltar:'servico',servicoId:'${id}'})">${ico("seringa")} Remédio do estoque</button>
      <button class="btn btn-sec btn-ico" onclick="formGastoServico('${id}')">${ico("carteira")} Lançar gasto</button></div>`:""}
    <div class="card"><div class="h3" style="margin-top:0">Histórico de gastos</div>
      ${itens.map(i=>`<div class="an-custo-item"><div style="flex:1;min-width:0"><b>${esc(i.tipo)}</b>
          <div class="meta">${fmt(i.data)}${i.descricao?` · ${esc(i.descricao)}`:""}${i.aPrazo?" · a prazo":""}</div></div>
        <b>${moeda(i.valor)}</b><button class="btn-fant" style="padding:2px 8px;color:var(--perigo)" onclick="excluirGastoServico('${id}','${i.lancId||""}','${i.movId||""}')">✕</button></div>`).join("")
        ||`<div class="meta">Nenhum gasto registrado ainda.</div>`}
      <div class="meta" style="margin-top:10px">Os gastos entram no Financeiro como <b>custo de produção</b> da propriedade, na categoria "${CATEGORIA_SERVICO}". Remédio tirado do estoque dá baixa no estoque com o custo médio do item.</div></div>`;
}

/* ---------- Remédio do estoque no animal de serviço ----------
   O formulário é o mesmo da aplicação no gado (formAplicacao, alvo "Animal de serviço", em 14). */
// Baixa no estoque + custo de produção ligado ao animal de serviço (usado na ficha e no Consumo do Estoque).
async function registrarConsumoServico({it,servicoId,qtd,data,obs}){
  const s=await get("animais",servicoId),un=it.unidade||"un",custoUnit=it.custoMedio||0,valor=qtd*custoUnit,movId=uid();
  it.saldo=Math.max(0,(it.saldo||0)-qtd);await put("insumos",it);
  await put("insumo_mov",{id:movId,insumoId:it.id,tipo:"consumo",qtd,unidade:un,custoUnit,data,
    obs:obs||`Usado em ${nomeServico(s)}`,origem:"servico",animalServicoId:servicoId,apropriacaoTipo:"servico",apropriacaoId:servicoId,criadoEm:Date.now()});
  if(valor>0)await put("lancamentos",{id:uid(),tipo:"despesa",natureza:"custo",classe:"custo",categoria:CATEGORIA_SERVICO,tipoGasto:tipoGastoDoItem(it),
    valor,data,descricao:`${it.nome} (${numFmt(qtd)} ${un}) · ${nomeServico(s)}${obs?` · ${obs}`:""}`,propriedadeId:s&&s.propriedadeId||null,pago:true,
    origem:"consumo_insumo",refId:movId,contaV144:true,apropriacaoTipo:"servico",apropriacaoId:servicoId,animalServicoId:servicoId,criadoEm:Date.now()});
}

/* ---------- Outros gastos (veterinário, ferrador, remédio comprado só para ele...) ---------- */
async function formGastoServico(id){
  if(!(await podeUsarApp("Criar lançamento financeiro")))return;
  const s=await get("animais",id);if(!s)return;
  abrir(`<h2>Gasto — ${esc(nomeServico(s))}</h2>
    <label>Tipo de gasto</label><select id="sg_tipo">${TIPOS_GASTO_SERVICO.map(t=>`<option>${esc(t)}</option>`).join("")}</select>
    <label>Valor (R$) *</label><input id="sg_valor" inputmode="decimal" placeholder="Ex: 150">
    <label>Data *</label><input id="sg_data" type="date" value="${hoje()}" max="${hoje()}">
    <label>Descrição (opcional)</label><input id="sg_desc" placeholder="Ex: ferrador João, antibiótico comprado na loja">
    <label>Forma</label><select id="sg_pago"><option value="1">À vista (pago na data)</option><option value="0">A prazo (fica a pagar)</option></select>
    <div class="meta" style="margin-top:6px">Vai para o Financeiro como custo de produção, categoria "${CATEGORIA_SERVICO}". Para remédio que já está no estoque, use "Remédio do estoque".</div>
    <div class="lado" style="margin-top:18px"><button class="btn btn-sec" onclick="fechar()">Cancelar</button>
      <button class="btn" onclick="salvarGastoServico('${id}')">Salvar</button></div>`);
}
async function salvarGastoServico(id){
  const s=await get("animais",id);if(!s)return;
  const valor=numBR("sg_valor"),data=val("sg_data"),tipo=val("sg_tipo"),desc=val("sg_desc");
  if(!(valor>0))return alert("Informe o valor.");
  if(!data)return alert("Informe a data.");
  if(data>hoje())return alert("A data não pode ser no futuro.");
  await put("lancamentos",{id:uid(),tipo:"despesa",natureza:"custo",classe:"custo",categoria:CATEGORIA_SERVICO,tipoGasto:tipo,valor,data,
    descricao:`${tipo} · ${nomeServico(s)}${desc?` · ${desc}`:""}`,propriedadeId:s.propriedadeId||null,pago:val("sg_pago")==="1",
    apropriacaoTipo:"servico",apropriacaoId:id,animalServicoId:id,origem:"manual",refId:null,criadoEm:Date.now()});
  fechar();verAnimalServico(id);
}
// Excluir um gasto: remédio do estoque devolve a quantidade ao estoque; lançamento é estornado no Livro Diário.
async function excluirGastoServico(id,lancId,movId){
  if(!confirm(movId?"Excluir este registro? A quantidade volta para o estoque e o custo é estornado.":"Excluir este gasto? O lançamento é estornado no Financeiro."))return;
  if(movId){const m=await get("insumo_mov",movId);
    if(m)await reconstruirInsumo(m.insumoId,async()=>{if(lancId)await del("lancamentos",lancId);await del("insumo_mov",movId);});
    else if(lancId)await del("lancamentos",lancId);}
  else if(lancId)await del("lancamentos",lancId);
  verAnimalServico(id);
}
