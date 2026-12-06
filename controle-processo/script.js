// ACETECH - FR-032 Rev.09 - Controle de Processo
const PAGE_TITLE = 'ACETECH EMBALAGENS — Controle de Processo e Inspeção - Impressão';
let activeStation = 1;
let selectedCategory = 'TODAS';
let impressaoTipo = '';
let recursoUtilizado = '';
const bobHoras = {}; const bobDatas = {};
const inspectionValues = {};
const processExtras = { tamborCentral:'', entreCores:'', finalTemp:'', calandra:'', camisa:'', veloc:'' };
let firestoreLots = {};
let currentFichaId = null;
let db = null;

const BASE_CATALOG = [
  {id:"lm-am-bz",category:"COR ANJOCROMIA LM",name:"AM-BZ",lot:"202922-10",supplier:"Anjocromia LM"},
  {id:"lm-az-ft",category:"COR ANJOCROMIA LM",name:"AZ-FT",lot:"202922-11",supplier:"Anjocromia LM"},
  {id:"lm-laca",category:"COR ANJOCROMIA LM",name:"LACA",lot:"202922-12",supplier:"Anjocromia LM"},
  {id:"lm-rubi",category:"COR ANJOCROMIA LM",name:"RUBI",lot:"202922-13",supplier:"Anjocromia LM"},
  {id:"lm-prata",category:"COR ANJOCROMIA LM",name:"PRATA",lot:"202276-03",supplier:"Anjocromia LM"},
  {id:"lm-rosa",category:"COR ANJOCROMIA LM",name:"ROSA",lot:"202922-14",supplier:"Anjocromia LM"},
  {id:"lm-verde",category:"COR ANJOCROMIA LM",name:"VERDE",lot:"202718-20",supplier:"Anjocromia LM"},
  {id:"lm-violet",category:"COR ANJOCROMIA LM",name:"VIOLET",lot:"202718-18",supplier:"Anjocromia LM"},
  {id:"lm-preto",category:"COR ANJOCROMIA LM",name:"PRETO",lot:"202922-05",supplier:"Anjocromia LM"},
  {id:"lm-branco",category:"COR ANJOCROMIA LM",name:"BRANCO",lot:"202922-03",supplier:"Anjocromia LM"},
  {id:"lm-base-corte",category:"COR ANJOCROMIA LM",name:"Base de corte",lot:"202922-04",supplier:"Anjocromia LM"},
  {id:"inx-branco",category:"COR ANJOCROMIA LM",name:"BRANCO INX",lot:"3464007",supplier:"INX"},
  {id:"gl-am-bz",category:"COR ANJOCROMIA GL",name:"AM-BZ",lot:"197502-02",supplier:"Anjocromia GL"},
  {id:"gl-az-ft",category:"COR ANJOCROMIA GL",name:"AZ-FT",lot:"197502-01",supplier:"Anjocromia GL"},
  {id:"gl-laca",category:"COR ANJOCROMIA GL",name:"LACA",lot:"199136-06",supplier:"Anjocromia GL"},
  {id:"gl-rubi",category:"COR ANJOCROMIA GL",name:"RUBI",lot:"195185-06",supplier:"Anjocromia GL"},
  {id:"gl-branco",category:"COR ANJOCROMIA GL",name:"BRANCO",lot:"197272-0",supplier:"Anjocromia GL"},
  {id:"gl-base",category:"COR ANJOCROMIA GL",name:"Base",lot:"198851-07",supplier:"Anjocromia GL"},
  {id:"gl-preto-ch",category:"COR ANJOCROMIA GL",name:"PRETO CH",lot:"197718-03",supplier:"Anjocromia GL"},
  {id:"cromia-lm-am",category:"CROMIAS ANJOCROMIA LM",name:"AM",lot:"202922-08",supplier:"Anjocromia LM"},
  {id:"cromia-lm-cyan",category:"CROMIAS ANJOCROMIA LM",name:"CYAN",lot:"202922-09",supplier:"Anjocromia LM"},
  {id:"cromia-lm-mag",category:"CROMIAS ANJOCROMIA LM",name:"MAG",lot:"202718-15",supplier:"Anjocromia LM"},
  {id:"cromia-lm-preto",category:"CROMIAS ANJOCROMIA LM",name:"PRETO",lot:"202718-16",supplier:"Anjocromia LM"},
  {id:"cromia-gl-am",category:"CROMIAS ANJOCROMIA GL",name:"AM",lot:"202276-02",supplier:"Anjocromia GL"},
  {id:"cromia-gl-cyan",category:"CROMIAS ANJOCROMIA GL",name:"CYAN",lot:"202276-05",supplier:"Anjocromia GL"},
  {id:"cromia-gl-mag",category:"CROMIAS ANJOCROMIA GL",name:"MAG",lot:"198251-05",supplier:"Anjocromia GL"},
  {id:"cromia-gl-preto",category:"CROMIAS ANJOCROMIA GL",name:"PRETO",lot:"202922-07",supplier:"Anjocromia GL"},
  {id:"wk-am-cromia",category:"WIKOFF",name:"AM CROMIA",lot:"75914-26",supplier:"Wikoff"},
  {id:"wk-mg",category:"WIKOFF",name:"MG",lot:"75792-26",supplier:"Wikoff"},
  {id:"wk-cyan",category:"WIKOFF",name:"CYAN",lot:"76259-26",supplier:"Wikoff"},
  {id:"wk-pt",category:"WIKOFF",name:"PT",lot:"74200-26",supplier:"Wikoff"},
  {id:"wk-laca",category:"WIKOFF",name:"LACA",lot:"75008-26",supplier:"Wikoff"},
  {id:"wk-vio",category:"WIKOFF",name:"VIO",lot:"75562-26",supplier:"Wikoff"},
  {id:"wk-am-rt",category:"WIKOFF",name:"AM RT",lot:"75793-26",supplier:"Wikoff"},
  {id:"wk-branco",category:"WIKOFF",name:"Branco",lot:"75941-26",supplier:"Wikoff"},
  {id:"wk-verniz",category:"WIKOFF",name:"Verniz",lot:"75791-26",supplier:"Wikoff"}
];
const GRUPO_PARA_CATEGORIA = {'COR LM':'COR ANJOCROMIA LM','COR GL':'COR ANJOCROMIA GL','CROMIAS LM':'CROMIAS ANJOCROMIA LM','CROMIAS GL':'CROMIAS ANJOCROMIA GL','WIKOFF':'WIKOFF'};

function initFirestore(){
  try{
    if(typeof firebase==='undefined'||!firebase.firestore){ console.log('Firebase nao carregou'); return; }
    if(!firebase.apps||!firebase.apps.length){
      if(window.firebaseConfig) firebase.initializeApp(window.firebaseConfig);
      else { console.log('window.firebaseConfig nao achado'); return; }
    }
    db = firebase.firestore();
    db.collection('lotes').onSnapshot(snap=>{
      firestoreLots={};
      snap.forEach(doc=>{
        const d=doc.data()||{};
        const grupo=(d.grupo||d.categoria||'').toString().trim().toUpperCase();
        const cor=(d.cor||d.name||d.nome||'').toString().trim().toUpperCase();
        const lote=(d.numeroLote||d.lote||d.numero||'').toString().trim();
        if(grupo&&cor&&lote) firestoreLots[grupo+'|'+cor]=lote;
      });
      stations.forEach(st=>st.inks.forEach(ink=>{
        const grupo=Object.keys(GRUPO_PARA_CATEGORIA).find(g=>GRUPO_PARA_CATEGORIA[g]===ink.category);
        if(grupo){ const novo=firestoreLots[grupo+'|'+ink.name.toUpperCase()]; if(novo) ink.lot=novo; }
      }));
      renderCatalog(); renderLoteSelect(); renderAll();
    },err=>{ console.log('Erro lotes:',err); });
    initFichasSalvas();
  }catch(e){ console.log(e); }
}
function getCatalog(){
  return BASE_CATALOG.map(item=>{
    const grupo=Object.keys(GRUPO_PARA_CATEGORIA).find(g=>GRUPO_PARA_CATEGORIA[g]===item.category);
    let lot=item.lot;
    if(grupo){ const novo=firestoreLots[grupo+'|'+item.name.toUpperCase()]; if(novo) lot=novo; }
    return {...item,lot};
  });
}
function renderLoteSelect(){
  const sel=document.getElementById('select-lote'); if(!sel) return;
  const atual=sel.value; const cat=getCatalog();
  sel.innerHTML='<option value="">Selecione o lote (tempo real)...</option>'+cat.map(i=>'<option value="'+i.id+'">'+i.name+' - '+i.lot+' ('+i.supplier+')</option>').join('');
  if(atual) sel.value=atual;
}
function onSelectLoteChange(sel){}
function aplicarLoteSelecionadoNaEstacao(){
  const sel=document.getElementById('select-lote');
  if(!sel||!sel.value){ alert('Selecione um lote primeiro'); return; }
  pickInk(sel.value);
}
const DRYING_OPTIONS=["1s","2s","3s","4s","5s","6s","7s","8s","9s","10s","11s","12s","13s","14s","15s","16s","17s","18s","19s","20s","21s","22s","23s","24s","25s","26s","27s","28s","29s","30s","31s","32s","33s","34s","35s","36s","37s","38s","39s","40s","41s","42s","43s","44s","45s","46s","47s","48s","49s","50s","51s","52s","53s","54s","55s","56s","57s","58s","59s","1 min","1 min 05s","1 min 10s","1 min 15s","1 min 20s","1 min 25s","1 min 30s","1 min 35s","1 min 40s","1 min 45s","1 min 50s","1 min 55s","2 min","2 min 05s","2 min 10s","2 min 15s","2 min 20s","2 min 25s","2 min 30s","2 min 35s","2 min 40s","2 min 45s","2 min 50s","2 min 55s","3 min","3 min 05s","3 min 10s","3 min 15s","3 min 20s","3 min 25s","3 min 30s","3 min 35s","3 min 40s","3 min 45s","3 min 50s","3 min 55s","4 min"];
const BOB_COLUMNS=[{key:"novo",title:"NOVO - GMG/AMOSTRA",subtitle:"REPETIÇÃO - CARTELA",footerLabel:"Líder/Operador"},{key:"bob1",title:"BOB 1",subtitle:"",footerLabel:"Operador"},{key:"bob2",title:"BOB 2",subtitle:"",footerLabel:"Operador"},{key:"bob3",title:"BOB 3",subtitle:"",footerLabel:"Operador"},{key:"bob4",title:"BOB 4",subtitle:"",footerLabel:"Operador"},{key:"bob5",title:"BOB 5",subtitle:"",footerLabel:"Operador"},{key:"bob6",title:"BOB 6",subtitle:"",footerLabel:"Operador"},{key:"bob7",title:"BOB 7",subtitle:"",footerLabel:"Operador"}];
const INSPECTION_ROWS=[
  {key:"lado_tratamento",num:"1",item:"Lado Tratamento",method:"Caneta",frequency:"Todas as bobinas",type:"pair",pairOptions:["INT","EXT"]},
  {key:"lado_reserva",num:"2",item:"Conferir lado Reserva",method:"Passar caneta largura total",frequency:"Todas as bobinas",type:"pair",pairOptions:["DIR","ESQ"],subbandPairBefore:["DIR","ESQ"]},
  {key:"largura_filme",num:"3",item:"Largura do Filme",method:"Trena",frequency:"Todas as bobinas",type:"text",dividerBefore:"VALOR ENCONTRADO"},
  {key:"espessura",num:"4",item:"Espessura",method:"Espessimetro",frequency:"BOPP/PET",type:"text"},
  {key:"passo",num:"4",item:"Passo",method:"Trena",frequency:"Todas as bobinas",type:"text"},
  {key:"aferir_amostra",num:"5",item:"Aferir amostra conforme a print",method:"Trena",frequency:"Todas as bobinas",type:"text"},
  {key:"fotocelula",num:"6",item:"Fotocélula",method:"Lado/Visual",frequency:"Primeira bobina",type:"pair",pairOptions:["OK","NOK"],subbandPairBefore:["OK","NOK"]},
  {key:"codigo_barras",num:"7",item:"Código de barras",method:"Leitor de barras",frequency:"Todas as bobinas",type:"pair",pairOptions:["OK","NOK"]},
  {key:"riscos_vinco",num:"8",item:"Riscos / Vinco",method:"Visual",frequency:"Todas as bobinas",type:"pair",pairOptions:["OK","NOK"]},
  {key:"texto_pressao",num:"9",item:"Texto (pressão)",method:"Visual",frequency:"Todas as bobinas",type:"pair",pairOptions:["OK","NOK"]},
  {key:"encaixe_cores",num:"10",item:"Encaixe das cores",method:"Visual",frequency:"Todas as bobinas",type:"pair",pairOptions:["OK","NOK"]},
  {key:"teste_adesao",num:"11",item:"Teste de Adesão Imp. Externa",method:"Fita 3m",frequency:"Todas as bobinas",type:"pair",pairOptions:["OK","NOK"]},
  {key:"teste_atrito",num:"12",item:"Teste de Atrito",method:"Dorso unha",frequency:"Todas as bobinas",type:"pair",pairOptions:["OK","NOK"]}
];
function escAttr(s){ return String(s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function createEmptyStation(n){ return {n,cor:'',fornecedor:'',inks:[],delta:'',deltaMaquina:'',visc:'',sec:'',repVisc1:'',repSec1:'',repVisc2:'',repSec2:'',anilox:'',duplaFace:''}; }
const stations = Array.from({length:8},(_,i)=>createEmptyStation(i+1));
document.getElementById('data').value = new Date().toISOString().slice(0,10);
function getPdfTitle(){ const clean=(s)=>(s||'').trim().replace(/[\\/:*?"<>|]/g,'-').replace(/\s+/g,'_'); const dt=(document.getElementById('data').value||'').split('-').reverse().join('-'); const parts=[clean(document.getElementById('cliente').value),clean(document.getElementById('produto').value),dt].filter(Boolean); return parts.length?parts.join('_'):'AceTech_Embalagens_FR032'; }
function selectMaquina(val){ const sel=document.getElementById('maquina'); if(sel) sel.value=val; syncAll(); }
function updateImpressaoButtons(){ const i=document.getElementById('btn-imp-int'); const e=document.getElementById('btn-imp-ext'); if(i) i.textContent='INTERNA '+(impressaoTipo==='INTERNA'?'[X]':'[ ]'); if(e) e.textContent='EXTERNA '+(impressaoTipo==='EXTERNA'?'[X]':'[ ]'); }
function toggleImpressao(t){ impressaoTipo=impressaoTipo===t?'':t; updateImpressaoButtons(); saveState(); }
function toggleRecurso(v){ recursoUtilizado=recursoUtilizado===v?'':v; const s=document.getElementById('btn-rec-sim'); const n=document.getElementById('btn-rec-nao'); if(s) s.textContent=(recursoUtilizado==='SIM'?'[X] ':'[ ] ')+'SIM'; if(n) n.textContent=(recursoUtilizado==='NAO'?'[X] ':'[ ] ')+'NÃO'; saveState(); }
function syncAll(){
  const maqEl=document.getElementById('maquina'); let maq=maqEl?maqEl.value:'Comexi 01 Grandes Formatos';
  if(maq!=='Comexi 01 Grandes Formatos'&&maq!=='Comexi 02 Imp'){ maq='Comexi 01 Grandes Formatos'; if(maqEl) maqEl.value=maq; }
  const op=document.getElementById('op').value||'________'; const turno=document.getElementById('turno').value; const data=document.getElementById('data').value||''; const dataBr=data?data.split('-').reverse().join('/'):'__/__/____';
  document.getElementById('head-summary').textContent=maq+' · OP '+op+' · '+turno+' · '+dataBr;
  document.getElementById('v-op').textContent=op; document.getElementById('v-cliente').textContent=document.getElementById('cliente').value; document.getElementById('v-produto').textContent=document.getElementById('produto').value;
  const isGF=maq==='Comexi 01 Grandes Formatos'; const is02=maq==='Comexi 02 Imp';
  const fGf=document.getElementById('f-maq-gf'); const f02=document.getElementById('f-maq-02'); if(fGf) fGf.textContent=(isGF?'[X] ':'[ ] ')+'COMEXI GRANDES FORMATOS'; if(f02) f02.textContent=(is02?'[X] ':'[ ] ')+'COMEXI';
  const vGf=document.getElementById('v-maq-gf'); const v02=document.getElementById('v-maq-02'); if(vGf) vGf.textContent=(isGF?'[X] ':'[ ] ')+'COMEXI GRANDES FORMATOS'; if(v02) v02.textContent=(is02?'[X] ':'[ ] ')+'COMEXI';
  updateImpressaoButtons(); document.title=PAGE_TITLE; renderVersoRows(); saveState();
}
function setActive(n,e){ if(e&&e.target&&e.target.closest&&e.target.closest('input, select, textarea, button')) return; activeStation=n; document.querySelectorAll('#station-buttons .st-btn').forEach((btn,idx)=>{btn.classList.toggle('active',idx+1===activeStation);}); document.querySelectorAll('#main-rows tr').forEach((tr,idx)=>{tr.classList.toggle('active-row',idx+1===activeStation);}); }
function pickInk(id){ const ink=getCatalog().find(x=>x.id===id); if(!ink) return; const st=stations[activeStation-1]; st.inks.push({...ink}); if(!st.cor.trim()) st.cor=ink.name; st.fornecedor=[...new Set(st.inks.map(x=>x.supplier))].join(' / '); renderAll(); }
function removeInk(sIdx,iIdx,e){ if(e) e.stopPropagation(); const st=stations[sIdx]; st.inks.splice(iIdx,1); st.fornecedor=[...new Set(st.inks.map(x=>x.supplier))].join(' / '); renderAll(); }
function clearStation(sIdx,e){ if(e) e.stopPropagation(); stations[sIdx]=createEmptyStation(sIdx+1); renderAll(); }
// ===== CMYK AUTOMATICO - ANJOCROMIA LM / ANJOCROMIA GL / WIKOFF =====
// ORDEM CERTA: 1 = AM, 3 = CYAN, 5 = MAG, 7 = PRETO
// Wikoff: AM CROMIA, CYAN, MG, PT
function applyCmyk(preset){
  const categoria = preset === 'WIKOFF' ? 'WIKOFF' : preset === 'CROMIAS GL' ? 'CROMIAS ANJOCROMIA GL' : 'CROMIAS ANJOCROMIA LM';
  let nomes;
  if (preset === 'WIKOFF') {
    nomes = { 1:['Amarelo','AM CROMIA'], 3:['Cyan','CYAN'], 5:['Magenta','MG'], 7:['Preto','PT'] };
  } else {
    nomes = { 1:['Amarelo','AM'], 3:['Cyan','CYAN'], 5:['Magenta','MAG'], 7:['Preto','PRETO'] };
  }
  const catalog = getCatalog();
  Object.entries(nomes).forEach(([num, [label, name]]) => {
    const found = catalog.find(x => x.category === categoria && x.name.toUpperCase() === name);
    if (found) {
      const st = stations[Number(num)-1];
      st.cor = label;
      st.fornecedor = found.supplier;
      st.inks = [{...found}];
    } else {
      console.log('CMYK nao achou:', categoria, name);
    }
  });
  renderAll();
}
function toggleInspPair(k,opt){ inspectionValues[k]=inspectionValues[k]===opt?'':opt; renderVersoRows(); saveState(); }
function formatHoraMasked(prev,raw){ const d=raw.replace(/\D/g,'').slice(0,4); if(!d) return ''; const del=raw.length<prev.length; if(d.length<=2) return del?d:(d.length===2?d+':':d); return d.slice(0,2)+':'+d.slice(2,4); }
function formatDataMasked(prev,raw){ const d=raw.replace(/\D/g,'').slice(0,8); if(!d) return ''; const del=raw.length<prev.length; if(d.length<=2) return del?d:(d.length===2?d+'/':d); if(d.length<=4) return del?d.slice(0,2)+'/'+d.slice(2,4):(d.length===4?d.slice(0,2)+'/'+d.slice(2,4)+'/':d.slice(0,2)+'/'+d.slice(2,4)); return d.slice(0,2)+'/'+d.slice(2,4)+'/'+d.slice(4,8); }
function handleBobHoraInput(k,el){ const f=formatHoraMasked(bobHoras[k]||'',el.value); bobHoras[k]=f; if(el.value!==f) el.value=f; saveState(); }
function handleBobDataInput(k,el){ const f=formatDataMasked(bobDatas[k]||'',el.value); bobDatas[k]=f; if(el.value!==f) el.value=f; saveState(); }
function renderVersoRows(){
  const tempRows={0:{label:'TAMBOR CENTRAL',field:'tamborCentral',id:'v-tambor-central'},2:{label:'ENTRE CORES',field:'entreCores',id:'v-entre-cores'},4:{label:'FINAL',field:'finalTemp',id:'v-final'},6:{label:'CALANDRA',field:'calandra',id:'v-calandra'}};
  let procHtml=stations.map((s,idx)=>{
    const corLabel=s.cor||s.inks.map(i=>i.name).join(' / '); const deltaVal=s.deltaMaquina||s.delta||''; const tempCfg=tempRows[idx];
    const tempCols=tempCfg?'<td rowspan="2" class="temp-label">'+tempCfg.label+'</td><td rowspan="2" class="temp-val"><input id="'+tempCfg.id+'" value="'+escAttr(processExtras[tempCfg.field])+'" oninput="processExtras[\''+tempCfg.field+'\']=this.value;saveState()" /></td>':'';
    return '<tr><td style="text-align:center;font-weight:700;">'+s.n+'</td><td>'+escAttr(corLabel)+'</td><td><input value="'+escAttr(s.anilox)+'" oninput="stations['+idx+'].anilox=this.value;saveState()" /></td><td><input value="'+escAttr(s.duplaFace)+'" oninput="stations['+idx+'].duplaFace=this.value;saveState()" /></td><td style="text-align:center;">'+escAttr(deltaVal)+'</td><td style="text-align:center;">'+escAttr(s.visc)+'</td><td style="text-align:center;">'+escAttr(s.sec)+'</td>'+tempCols+'</tr>';
  }).join('');
  const simText=(recursoUtilizado==='SIM'?'[X] ':'[ ] ')+'SIM'; const naoText=(recursoUtilizado==='NAO'?'[X] ':'[ ] ')+'NÃO';
  procHtml+='<tr><td colspan="3" class="camisa-cell"><div class="camisa-cell-wrap"><span>CAMISA UTILIZADA:</span><input id="v-camisa" value="'+escAttr(processExtras.camisa)+'" oninput="processExtras.camisa=this.value;saveState()" /></div></td><td colspan="4" class="recurso-cell"><span>FOI UTILIZADO RECURSO:</span> <button type="button" id="btn-rec-sim" class="inline-check-btn" onclick="toggleRecurso(\'SIM\')">'+simText+'</button> <button type="button" id="btn-rec-nao" class="inline-check-btn" onclick="toggleRecurso(\'NAO\')">'+naoText+'</button></td><td class="temp-label">VELOC. TRABALHO</td><td class="temp-val"><input id="v-veloc" value="'+escAttr(processExtras.veloc)+'" oninput="processExtras.veloc=this.value;saveState()" /></td></tr>';
  document.getElementById('verso-process-rows').innerHTML=procHtml;
  document.getElementById('verso-inspection-head').innerHTML='<tr><th colspan="2" rowspan="5" style="width:18%;text-align:center;">ITENS DE CONTROLE</th><th colspan="2" class="hora-data-label" style="width:14%;">HORÁRIO</th>'+BOB_COLUMNS.map(c=>'<th class="hora-data-cell" style="width:8.5%;"><input inputmode="numeric" maxlength="5" class="hora-data-input" placeholder="Hora" value="'+escAttr(bobHoras[c.key]||'')+'" oninput="handleBobHoraInput(\''+c.key+'\',this)" /></th>').join('')+'</tr><tr><th colspan="2" class="hora-data-label">DATA</th>'+BOB_COLUMNS.map(c=>'<th class="hora-data-cell" style="width:8.5%;"><input inputmode="numeric" maxlength="10" class="hora-data-input" placeholder="Data" value="'+escAttr(bobDatas[c.key]||'')+'" oninput="handleBobDataInput(\''+c.key+'\',this)" /></th>').join('')+'</tr><tr><th colspan="2" style="width:14%;text-align:center;">BOBINAS</th><th colspan="8" style="width:68%;text-align:center;">RESULTADO DA INSPEÇÃO DA IMPRESSÃO</th></tr><tr><th rowspan="2" style="width:7%;text-align:center;">MÉTODO</th><th rowspan="2" style="width:7%;text-align:center;">FREQUÊNCIA:</th>'+BOB_COLUMNS.map(c=>'<th style="width:8.5%;text-align:center;">'+c.title+'</th>').join('')+'</tr><tr class="subband-row">'+BOB_COLUMNS.map(()=>'<th class="subband-mm"><div class="subpair-split"><span>INT</span><span>EXT</span></div></th>').join('')+'</tr>';
  let html=''; INSPECTION_ROWS.forEach(row=>{
    if(row.subbandPairBefore){ const [pA,pB]=row.subbandPairBefore; html+='<tr class="subband-row"><td colspan="4" class="subband-mm"></td>'+BOB_COLUMNS.map(()=>'<td class="subband-mm"><div class="subpair-split"><span>'+pA+'</span><span>'+pB+'</span></div></td>').join('')+'</tr>'; }
    if(row.dividerBefore){ html+='<tr class="subband-row"><td colspan="4" class="subband-th">'+row.dividerBefore+'</td>'+BOB_COLUMNS.map(()=>'<td class="subband-mm">MM</td>').join('')+'</tr>'; }
    html+='<tr><td style="text-align:center;font-weight:700;">'+row.num+'</td><td style="font-weight:600;">'+row.item+'</td><td style="text-align:center;">'+row.method+'</td><td style="text-align:center;">'+row.frequency+'</td>';
    BOB_COLUMNS.forEach(col=>{ const ck=row.key+'__'+col.key; const val=inspectionValues[ck]||''; if(row.type==='pair'&&row.pairOptions){ const [a,b]=row.pairOptions; const clsA=val===a?(a==='OK'?'bob-btn sel-ok':'bob-btn sel-blue'):'bob-btn'; const clsB=val===b?(b==='NOK'?'bob-btn sel-nok':'bob-btn sel-blue'):'bob-btn'; html+='<td class="insp-cell"><div class="bob-btn-group no-print"><button type="button" class="'+clsA+'" onclick="toggleInspPair(\''+ck+'\',\''+a+'\')">'+a+'</button><button type="button" class="'+clsB+'" onclick="toggleInspPair(\''+ck+'\',\''+b+'\')">'+b+'</button></div><div class="print-only">'+val+'</div></td>'; } else { html+='<td class="insp-cell"><input class="bob-free-input no-print" value="'+escAttr(val)+'" oninput="inspectionValues[\''+ck+'\']=this.value;saveState()" /><div class="print-only">'+escAttr(val)+'</div></td>'; } });
    html+='</tr>';
  });
  document.getElementById('verso-inspection-rows').innerHTML=html;
  const aprovEl=document.getElementById('verso-aprovacao-rows'); if(aprovEl){ aprovEl.innerHTML='<tr><td class="aprovacao-role-cell" style="width:32%;text-align:right;">APROVAÇÃO:</td>'+BOB_COLUMNS.map(c=>'<td class="aprovacao-role-cell">'+c.footerLabel+'</td>').join('')+'</tr><tr class="aprovacao-sign-row"><td style="font-weight:700;text-align:center;font-size:8.5px;">ASSINATURA RESPONSÁVEL PELA LIBERAÇÃO BOBINAS</td>'+BOB_COLUMNS.map(()=>'<td class="aprovacao-sign-cell"></td>').join('')+'</tr>'; }
}
function buildDryingOptions(sel){ return '<option value="">Sel.</option>'+DRYING_OPTIONS.map(o=>'<option value="'+o+'"'+(o===sel?' selected':'')+'>'+o+'</option>').join(''); }
function renderAll(){
  document.getElementById('station-buttons').innerHTML=stations.map(s=>'<button type="button" class="st-btn '+(s.n===activeStation?'active':'')+'" onclick="setActive('+s.n+')">0'+s.n+'</button>').join('');
  document.getElementById('main-rows').innerHTML=stations.map((s,idx)=>{
    const chips=s.inks.map((ink,iIdx)=>'<span class="chip"><b>'+escAttr(ink.name)+'</b> ('+escAttr(ink.lot)+') <button type="button" class="chip-remove no-print" onclick="removeInk('+idx+','+iIdx+',event)">×</button></span>').join(' ');
    return '<tr class="'+(s.n===activeStation?'active-row':'')+'" onclick="setActive('+s.n+',event)"><td style="text-align:center;font-weight:700;">'+s.n+'</td><td><input value="'+escAttr(s.cor)+'" oninput="stations['+idx+'].cor=this.value;syncAll()" /></td><td><input value="'+escAttr(s.fornecedor)+'" oninput="stations['+idx+'].fornecedor=this.value;saveState()" /></td><td>'+chips+'</td><td><input style="text-align:center;" value="'+escAttr(s.delta)+'" oninput="stations['+idx+'].delta=this.value;syncAll()" /></td><td><input style="text-align:center;" value="'+escAttr(s.deltaMaquina)+'" oninput="stations['+idx+'].deltaMaquina=this.value;syncAll()" /></td><td><input style="text-align:center;" value="'+escAttr(s.visc)+'" oninput="stations['+idx+'].visc=this.value;syncAll()" /></td><td><select class="no-print" onchange="stations['+idx+'].sec=this.value;syncAll()">'+buildDryingOptions(s.sec)+'</select><div class="sec-print">'+escAttr(s.sec)+'</div></td><td><input style="text-align:center;" value="'+escAttr(s.repVisc1)+'" oninput="stations['+idx+'].repVisc1=this.value;saveState()" /></td><td><select class="no-print" onchange="stations['+idx+'].repSec1=this.value;syncAll()">'+buildDryingOptions(s.repSec1)+'</select><div class="sec-print">'+escAttr(s.repSec1)+'</div></td><td><input style="text-align:center;" value="'+escAttr(s.repVisc2)+'" oninput="stations['+idx+'].repVisc2=this.value;saveState()" /></td><td><select class="no-print" onchange="stations['+idx+'].repSec2=this.value;syncAll()">'+buildDryingOptions(s.repSec2)+'</select><div class="sec-print">'+escAttr(s.repSec2)+'</div></td><td class="no-print" style="text-align:center;"><button type="button" onclick="clearStation('+idx+',event)">×</button></td></tr>';
  }).join('');
  renderCatalog(); syncAll();
}
function setCategoryFilter(c){ selectedCategory=c; renderCatalog(); }
function renderCatalog(){
  const q=(document.getElementById('ink-search').value||'').trim().toLowerCase();
  const catEl=document.getElementById('cat-filters'); if(catEl){ const filters=[{key:'TODAS',label:'Todas'},{key:'COR ANJOCROMIA LM',label:'Anjocromia LM'},{key:'COR ANJOCROMIA GL',label:'Anjocromia GL'},{key:'CROMIAS ANJOCROMIA LM',label:'Cromia LM'},{key:'CROMIAS ANJOCROMIA GL',label:'Cromia GL'},{key:'WIKOFF',label:'Wikoff'},{key:'INX',label:'INX'}]; catEl.innerHTML=filters.map(c=>'<button type="button" class="cat-filter-btn '+(selectedCategory===c.key?'active':'')+'" onclick="setCategoryFilter(\''+c.key+'\')">'+c.label+'</button>').join(''); }
  const list=getCatalog().filter(i=>{ if(selectedCategory==='INX'){ if(i.supplier.toUpperCase()!=='INX') return false; } else if(selectedCategory!=='TODAS'){ if(i.category!==selectedCategory) return false; } if(!q) return true; return i.name.toLowerCase().includes(q)||i.lot.toLowerCase().includes(q)||i.supplier.toLowerCase().includes(q)||i.category.toLowerCase().includes(q); });
  const countEl=document.getElementById('cat-count'); if(countEl) countEl.textContent=list.length+(list.length===1?' tinta encontrada':' tintas encontradas');
  document.getElementById('ink-catalog').innerHTML=list.map(i=>'<button type="button" class="ink-btn" onclick="pickInk(\''+i.id+'\')"><div><b>'+escAttr(i.name)+'</b></div><div style="font-family:monospace;color:#475569;">'+escAttr(i.lot)+' · '+escAttr(i.supplier)+'</div></button>').join('');
}
function saveState(){
  try{
    const g=(id)=>{ const el=document.getElementById(id); return el?el.value:''; };
    localStorage.setItem('acetech_standalone_v1', JSON.stringify({cliente:g('cliente'),data:g('data'),produto:g('produto'),op:g('op'),turno:g('turno'),maquina:g('maquina'),operador:g('v-operador'),acertoMin:g('acerto-min'),acertoCores:g('acerto-cores'),ajusteMin:g('ajuste-min'),ajusteCores:g('ajuste-cores'),colorista:g('colorista'),obs:g('obs'),impressaoTipo:impressaoTipo,recursoUtilizado:recursoUtilizado,processExtras:processExtras,stations:stations,bobHoras:bobHoras,bobDatas:bobDatas,inspectionValues:inspectionValues}));
  }catch(_){}
}
function loadState(){
  try{
    const raw=localStorage.getItem('acetech_standalone_v1'); if(!raw) return;
    const saved=JSON.parse(raw); if(!saved||typeof saved!=='object') return;
    const s=(id,v)=>{ const el=document.getElementById(id); if(el&&typeof v==='string') el.value=v; };
    s('cliente',saved.cliente); if(saved.data) s('data',saved.data); s('produto',saved.produto); s('op',saved.op);
    if(saved.turno) s('turno',saved.turno);
    if(saved.maquina==='Comexi 01 Grandes Formatos'||saved.maquina==='Comexi 02 Imp') s('maquina',saved.maquina);
    s('v-operador',saved.operador); s('acerto-min',saved.acertoMin); s('acerto-cores',saved.acertoCores);
    s('ajuste-min',saved.ajusteMin); s('ajuste-cores',saved.ajusteCores); s('colorista',saved.colorista); s('obs',saved.obs);
    if(typeof saved.impressaoTipo==='string') impressaoTipo=saved.impressaoTipo;
    if(typeof saved.recursoUtilizado==='string') recursoUtilizado=saved.recursoUtilizado;
    if(saved.processExtras&&typeof saved.processExtras==='object') Object.assign(processExtras,saved.processExtras);
    if(Array.isArray(saved.stations)){ saved.stations.forEach((st,idx)=>{ if(stations[idx]&&st&&typeof st==='object') Object.assign(stations[idx],createEmptyStation(idx+1),st,{n:idx+1}); }); }
    if(saved.bobHoras&&typeof saved.bobHoras==='object') Object.assign(bobHoras,saved.bobHoras);
    if(saved.bobDatas&&typeof saved.bobDatas==='object') Object.assign(bobDatas,saved.bobDatas);
    if(saved.inspectionValues&&typeof saved.inspectionValues==='object') Object.assign(inspectionValues,saved.inspectionValues);
  }catch(_){}
}
function coletarFicha(){
  const g=(id)=>{ const el=document.getElementById(id); return el?el.value:''; };
  return {cliente:g('cliente'),data:g('data'),produto:g('produto'),op:g('op'),turno:g('turno'),maquina:g('maquina'),operador:g('v-operador'),acertoMin:g('acerto-min'),acertoCores:g('acerto-cores'),ajusteMin:g('ajuste-min'),ajusteCores:g('ajuste-cores'),colorista:g('colorista'),obs:g('obs'),impressaoTipo:impressaoTipo,recursoUtilizado:recursoUtilizado,processExtras:processExtras,stations:stations,bobHoras:bobHoras,bobDatas:bobDatas,inspectionValues:inspectionValues,atualizadoEm:new Date().toISOString(),dataHora:new Date().toISOString(),status:'salvo'};
}
async function salvarFichaFirestore(){
  if(!db){ alert('Firestore não conectado. Recarregue a página e veja o Console (F12).'); return; }
  const btn=document.getElementById('btn-salvar-ficha'); if(btn){ btn.disabled=true; btn.textContent='Salvando...'; }
  try{
    const ficha=coletarFicha();
    if(currentFichaId){ await db.collection('fichas_controle').doc(currentFichaId).set(ficha,{merge:true}); }
    else { const ref=await db.collection('fichas_controle').add(ficha); currentFichaId=ref.id; const b=document.getElementById('ficha-atual-badge'); if(b) b.textContent='Ficha: '+ref.id.slice(0,8); }
    alert('Ficha salva! Ela já aparece no Performance.');
  }catch(e){ console.log(e); alert('Erro ao salvar: '+e.message); }
  finally{ if(btn){ btn.disabled=false; btn.textContent='💾 SALVAR FICHA'; } }
}
function novaFicha(){
  currentFichaId=null; const b=document.getElementById('ficha-atual-badge'); if(b) b.textContent='';
  stations.forEach((_,i)=>{ stations[i]=createEmptyStation(i+1); });
  ['cliente','produto','op','acerto-min','acerto-cores','ajuste-min','ajuste-cores','colorista','obs','v-operador'].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=''; });
  Object.keys(processExtras).forEach(k=>{ processExtras[k]=''; }); impressaoTipo=''; recursoUtilizado='';
  Object.keys(bobHoras).forEach(k=>delete bobHoras[k]); Object.keys(bobDatas).forEach(k=>delete bobDatas[k]); Object.keys(inspectionValues).forEach(k=>delete inspectionValues[k]);
  zerarCronometro('acerto'); zerarCronometro('ajuste');
  renderAll();
}
function carregarFicha(id,dados){
  currentFichaId=id; const b=document.getElementById('ficha-atual-badge'); if(b) b.textContent='Ficha: '+id.slice(0,8);
  const s=(elId,v)=>{ const el=document.getElementById(elId); if(el&&typeof v==='string') el.value=v; };
  s('cliente',dados.cliente); s('data',dados.data); s('produto',dados.produto); s('op',dados.op); if(dados.turno) s('turno',dados.turno); if(dados.maquina) s('maquina',dados.maquina); s('v-operador',dados.operador); s('acerto-min',dados.acertoMin); s('acerto-cores',dados.acertoCores); s('ajuste-min',dados.ajusteMin); s('ajuste-cores',dados.ajusteCores); s('colorista',dados.colorista); s('obs',dados.obs);
  if(typeof dados.impressaoTipo==='string') impressaoTipo=dados.impressaoTipo; if(typeof dados.recursoUtilizado==='string') recursoUtilizado=dados.recursoUtilizado;
  if(dados.processExtras) Object.assign(processExtras,dados.processExtras);
  if(Array.isArray(dados.stations)) dados.stations.forEach((st,idx)=>{ if(stations[idx]) Object.assign(stations[idx],createEmptyStation(idx+1),st,{n:idx+1}); });
  Object.keys(bobHoras).forEach(k=>delete bobHoras[k]); if(dados.bobHoras) Object.assign(bobHoras,dados.bobHoras);
  Object.keys(bobDatas).forEach(k=>delete bobDatas[k]); if(dados.bobDatas) Object.assign(bobDatas,dados.bobDatas);
  Object.keys(inspectionValues).forEach(k=>delete inspectionValues[k]); if(dados.inspectionValues) Object.assign(inspectionValues,dados.inspectionValues);
  renderAll(); window.scrollTo({top:0,behavior:'smooth'});
}
function initFichasSalvas(){
  if(!db) return; const tbody=document.getElementById('saved-fichas-tbody'); if(!tbody) return;
  db.collection('fichas_controle').orderBy('atualizadoEm','desc').limit(30).onSnapshot(snap=>{
    if(snap.empty){ tbody.innerHTML='<tr><td colspan="6" style="text-align:center;color:#64748b;padding:12px;">Nenhuma ficha salva ainda.</td></tr>'; return; }
    tbody.innerHTML=''; snap.forEach(doc=>{
      const d=doc.data()||{}; const tr=document.createElement('tr');
      const dataBr=d.data?String(d.data).split('-').reverse().join('/'):'-';
      const cor=(d.stations||[]).map(s=>s.cor).filter(Boolean).join(', ')||'-';
      const lote=(d.stations||[]).flatMap(s=>(s.inks||[]).map(i=>i.lot)).filter(Boolean).join(', ')||'-';
      tr.innerHTML='<td>'+escAttr(dataBr)+'</td><td>'+escAttr(cor)+'</td><td>'+escAttr(lote)+'</td><td>'+escAttr(d.operador||'')+'</td><td style="text-align:center;"><span class="status-badge status-concluido">'+escAttr(d.status||'salvo')+'</span></td><td style="text-align:center;"><button type="button" class="btn btn-outline">Abrir</button></td>';
      tr.querySelector('button').onclick=()=>carregarFicha(doc.id,d);
      tbody.appendChild(tr);
    });
  });
}
function toggleDarkMode(){ document.body.classList.toggle('dark'); document.getElementById('theme-btn').textContent=document.body.classList.contains('dark')?'Modo Claro':'Modo Noturno'; }
function clearAllSheet(){ novaFicha(); }
function printSheet(mode){ document.title=getPdfTitle(); const body=document.body; body.classList.remove('print-only-front','print-only-back'); if(mode==='front') body.classList.add('print-only-front'); if(mode==='back') body.classList.add('print-only-back'); const cleanup=()=>{ body.classList.remove('print-only-front','print-only-back'); document.title=PAGE_TITLE; }; window.addEventListener('afterprint',cleanup,{once:true}); window.print(); window.setTimeout(cleanup,10000); }
function savePdfSheet(){ printSheet('all'); }
function exportSavedPdf(){ savePdfSheet(); }
function closePdfPreviewModal(){ const m=document.getElementById('pdf-preview-modal'); if(m) m.style.display='none'; }
function closeLotConfirmModal(){ const m=document.getElementById('lot-confirm-modal'); if(m) m.style.display='none'; }
function confirmAndSaveLotesFirestore(){ alert('Lote não se altera aqui. Altere no painel de Lotes.'); closeLotConfirmModal(); }
function enterApp(){ try{ sessionStorage.setItem('acetech_intro_seen','true'); }catch(_){} const o=document.getElementById('intro-overlay'); if(o){ o.style.display='none'; o.style.pointerEvents='none'; } }
let devTapCount=0; let devTapTimer=null;
function registerDevCodeTap(){ devTapCount+=1; clearTimeout(devTapTimer); devTapTimer=setTimeout(()=>{devTapCount=0;},1800); if(devTapCount>=5){ devTapCount=0; openCodeModal(); } }
function openCodeModal(){ const m=document.getElementById('code-modal'); if(m) m.style.display='flex'; }
function closeCodeModal(){ const m=document.getElementById('code-modal'); if(m) m.style.display='none'; }
async function copyCurrentSourceCode(){ const ta=document.getElementById('code-modal-textarea'); const btn=document.getElementById('copy-code-action-btn'); if(!ta) return; try{ await navigator.clipboard.writeText(ta.value); }catch(_){ ta.select(); document.execCommand('copy'); } if(btn){ btn.textContent='Copiado!'; setTimeout(()=>{btn.textContent='Copiar Código';},2000); } }
(function initIntro(){
  const overlay=document.getElementById('intro-overlay'); if(!overlay) return;
  try{ if(sessionStorage.getItem('acetech_intro_seen')==='true'){ overlay.style.display='none'; overlay.style.pointerEvents='none'; return; } }catch(_){}
  const canvas=document.getElementById('intro-canvas'); if(!canvas) return;
  const ctx=canvas.getContext('2d'); if(!ctx) return;
  let w=window.innerWidth,h=window.innerHeight;
  const resize=()=>{ w=canvas.width=window.innerWidth; h=canvas.height=window.innerHeight; };
  resize(); window.addEventListener('resize',resize);
  const colors=['rgba(0,180,230,0.6)','rgba(230,0,126,0.6)','rgba(255,214,0,0.6)','rgba(20,24,36,0.8)'];
  const blobs=Array.from({length:8},(_,i)=>({x:w/2,y:h/2,r:Math.min(w,h)*0.2,c:colors[i%4],a:i*0.9}));
  let t=0;
  function loop(){
    if(overlay.style.display==='none') return;
    t+=0.015; ctx.globalCompositeOperation='source-over'; ctx.fillStyle='rgba(4,4,7,0.22)'; ctx.fillRect(0,0,w,h); ctx.globalCompositeOperation='screen';
    blobs.forEach((b,i)=>{ const bx=w/2+Math.cos(t*(i%2?1:-1)+b.a)*w*0.16; const by=h/2+Math.sin(t*1.2+b.a)*h*0.14; const g=ctx.createRadialGradient(bx,by,10,bx,by,b.r); g.addColorStop(0,b.c); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(bx,by,b.r,0,Math.PI*2); ctx.fill(); });
    requestAnimationFrame(loop);
  } loop();
})();
// ===== CRONOMETRO ACERTO / AJUSTE =====
// INICIAR depois de PARAR CONTINUA, nunca reinicia. Só ZERAR volta pro zero.
const cronometros = {
  acerto: { rodando:false, inicio:0, acumulado:0, interval:null },
  ajuste: { rodando:false, inicio:0, acumulado:0, interval:null }
};
function formatarCronoDisplay(ms){
  const totalSeg = Math.floor(ms / 1000);
  const min = Math.floor(totalSeg / 60);
  const seg = totalSeg % 60;
  return String(min).padStart(2,'0') + ':' + String(seg).padStart(2,'0');
}
function formatarTempoCampo(ms){
  const totalSeg = Math.floor(ms / 1000);
  const min = Math.floor(totalSeg / 60);
  const seg = totalSeg % 60;
  if (min === 0) return seg + 's';
  if (seg === 0) return min + ' min';
  return min + ' min ' + String(seg).padStart(2,'0') + 's';
}
function atualizarCronoDisplay(tipo){
  const c = cronometros[tipo];
  const agora = c.rodando ? (Date.now() - c.inicio + c.acumulado) : c.acumulado;
  const el = document.getElementById('crono-' + tipo + '-display');
  if (el) { el.textContent = formatarCronoDisplay(agora); el.classList.toggle('rodando', c.rodando); }
  const btnIniciar = document.getElementById('crono-' + tipo + '-iniciar');
  const btnParar = document.getElementById('crono-' + tipo + '-parar');
  if (btnIniciar) {
    btnIniciar.disabled = c.rodando;
    btnIniciar.textContent = c.acumulado > 0 ? '▶ CONTINUAR' : '▶ INICIAR';
  }
  if (btnParar) btnParar.disabled = !c.rodando;
}
function iniciarCronometro(tipo){
  const c = cronometros[tipo];
  if (!c || c.rodando) return;
  c.rodando = true;
  c.inicio = Date.now();
  clearInterval(c.interval);
  c.interval = setInterval(function(){ atualizarCronoDisplay(tipo); }, 250);
  atualizarCronoDisplay(tipo);
}
function pararCronometro(tipo){
  const c = cronometros[tipo]; if (!c || !c.rodando) return;
  c.acumulado += Date.now() - c.inicio;
  c.rodando = false; clearInterval(c.interval); c.interval = null;
  atualizarCronoDisplay(tipo);
  const campoId = tipo === 'acerto' ? 'acerto-min' : 'ajuste-min';
  const campo = document.getElementById(campoId);
  if (campo) { campo.value = formatarTempoCampo(c.acumulado); }
  try { saveState(); } catch(_){}
}
function zerarCronometro(tipo){
  const c = cronometros[tipo]; if (!c) return;
  c.rodando = false; c.acumulado = 0; c.inicio = 0;
  clearInterval(c.interval); c.interval = null;
  atualizarCronoDisplay(tipo);
  const campoId = tipo === 'acerto' ? 'acerto-min' : 'ajuste-min';
  const campo = document.getElementById(campoId);
  if (campo) { campo.value = ''; }
  try { saveState(); } catch(_){}
}
loadState();
initFirestore();
renderAll();
renderLoteSelect();
