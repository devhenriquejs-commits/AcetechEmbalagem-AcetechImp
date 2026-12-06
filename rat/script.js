if (window.pdfjsLib) window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
let db = null, fichasList = [], ratsList = [], currentRatId = null, currentPdfDataUrl = '';
function todayBr(){ const n=new Date(); return String(n.getDate()).padStart(2,'0')+'/'+String(n.getMonth()+1).padStart(2,'0')+'/'+n.getFullYear(); }
function initialState(){ return { fichaId:'', fichaOriginal:null, cliente:'', data:todayBr(), produto:'', op:'', hora:'', turno:'', operador:'', maquina:'', corFicha:'', loteFicha:'', viscosidadeFicha:'', deltas:'', umidade:'', temperatura:'', impressoraNo:'', adesivo:'', gramatura:'', velMaquina:'', processo:'', substrato:'', estrutura:'', temperaturas:{entreCores:'',final:'',calandra:'',bobina:'',verso:''}, stations:Array.from({length:9},(_,i)=>({numero:i+1,cor:'',lote:'',viscosidade:'',secagem:'',aniloxCodigo:'',aniloxLinhas:'',aniloxBcm:'',fitaDuplaFace:'',clicheEspessura:'',clicheLinhas:''})), tempoAcerto:Array.from({length:4},()=>({inicio:'',termino:'',codMotivo:''})), observacoes:'', analiseTecnica:'', causaRaiz:'', acaoCorretiva:'', acaoPreventiva:'', responsavel:'', prazo:'', verificacaoEficacia:'', resultadoFinal:'', assinaturaLider:'', assinaturaQualidade:'' }; }
let state = initialState();
function showNotice(type,msg){ const el=document.getElementById('notice-banner'); el.textContent=msg; el.className='notice-banner no-print '+(type==='error'?'notice-error':type==='warning'?'notice-warning':'notice-success'); el.style.display='block'; clearTimeout(window.__t); window.__t=setTimeout(()=>{el.style.display='none';},6000); }
function esc(v){ return String(v||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function abrirSeletorPdf(){ document.getElementById('pdf-file-input').click(); }
function toggleProcesso(v){ state.processo = state.processo===v?'':v; renderRat(); }
function setResultadoFinal(v){ state.resultadoFinal = state.resultadoFinal===v?'':v; updateResultadoButtons(); }
function updateResultadoButtons(){ const r=state.resultadoFinal||''; const a=document.getElementById('res-btn-aprovado'), b=document.getElementById('res-btn-reprovado'), c=document.getElementById('res-btn-restricao'); if(!a) return; a.className='res-opt'+(r==='APROVADO'?' active-aprovado':''); b.className='res-opt'+(r==='REPROVADO'?' active-reprovado':''); c.className='res-opt'+(r==='LIBERADO COM RESTRIÇÃO'?' active-restricao':''); }
function updatePdfButtonsState(){ const has=Boolean(currentPdfDataUrl); const br=document.getElementById('btn-rever-pdf-form'); const badge=document.getElementById('rat-pdf-salvo-badge'); if(br) br.style.display=has?'inline-flex':'none'; if(badge) badge.style.display=has?'inline-block':'none'; const es=document.getElementById('rat-edit-status'); if(es){ if(currentRatId) es.textContent='Editando RAT salvo'; else if(state.fichaId) es.textContent='Gerando RAT da Ficha'; else es.textContent='Novo RAT'; } const bar=document.getElementById('ficha-vinculada-texto'); if(bar){ if(state.fichaId) bar.textContent='Ficha vinculada • Cliente: '+(state.cliente||'—')+' • Cor: '+(state.corFicha||'—')+' • Lote: '+(state.loteFicha||'—'); else if(currentRatId) bar.textContent='RAT carregado • OP: '+(state.op||'—'); else bar.textContent='FR-094 — Selecione uma ficha acima ou preencha os campos.'; } }
function renderRat(){
  document.querySelectorAll('[data-r]').forEach(el=>{ el.value = state[el.getAttribute('data-r')] || ''; });
  const ci=document.getElementById('r-chk-int'), ce=document.getElementById('r-chk-ext'); if(ci) ci.textContent = state.processo==='INTERNO'?'X':''; if(ce) ce.textContent = state.processo==='EXTERNO'?'X':'';
  document.getElementById('r-stations-body').innerHTML = state.stations.slice(0,9).map((st,idx)=>'<tr><td style="text-align:center;font-weight:800;">'+st.numero+'</td><td><input class="rat-input" value="'+esc(st.cor)+'" oninput="state.stations['+idx+'].cor=this.value" /></td><td><input class="rat-input mono" style="text-align:center;" value="'+esc(st.lote)+'" oninput="state.stations['+idx+'].lote=this.value" /></td><td><input class="rat-input mono" style="text-align:center;" value="'+esc(st.viscosidade)+'" oninput="state.stations['+idx+'].viscosidade=this.value" /></td><td><input class="rat-input mono" style="text-align:center;" value="'+esc(st.secagem)+'" oninput="state.stations['+idx+'].secagem=this.value" /></td><td><input class="rat-input mono" style="text-align:center;" value="'+esc(st.aniloxCodigo)+'" oninput="state.stations['+idx+'].aniloxCodigo=this.value" /></td><td><input class="rat-input mono" style="text-align:center;" value="'+esc(st.aniloxLinhas)+'" oninput="state.stations['+idx+'].aniloxLinhas=this.value" /></td><td><input class="rat-input mono" style="text-align:center;" value="'+esc(st.aniloxBcm)+'" oninput="state.stations['+idx+'].aniloxBcm=this.value" /></td><td><input class="rat-input" value="'+esc(st.fitaDuplaFace)+'" oninput="state.stations['+idx+'].fitaDuplaFace=this.value" /></td><td><input class="rat-input mono" style="text-align:center;" value="'+esc(st.clicheEspessura)+'" oninput="state.stations['+idx+'].clicheEspessura=this.value" /></td><td><input class="rat-input mono" style="text-align:center;" value="'+esc(st.clicheLinhas)+'" oninput="state.stations['+idx+'].clicheLinhas=this.value" /></td></tr>').join('');
  const temps=[['ENTRE CORES','entreCores'],['FINAL','final'],['CALANDRA','calandra'],['BOBINA','bobina'],['VERSO','verso']];
  const motivos=['1 - Acerto de máquina','2 - Acerto de cor','3 - Troca de anilox','4 - Troca de dupla face','5 - Troca de tinta','6 - Aguardando aprovação','7 - Troca de padrão de cor','8 - Reacerto de cor','9 - Outros'];
  let b='<tr class="rat-th"><th colspan="3">TEMPERATURAS (°C)</th><th colspan="6">CONTROLE DO TEMPO DE ACERTO</th><th colspan="2">CÓDIGOS/MOTIVOS</th></tr>';
  temps.forEach(([lbl,key],i)=>{ let tc=''; if(i===0){ tc='<td colspan="2" class="rat-th">INÍCIO</td><td colspan="3" class="rat-th">TÉRMINO</td><td class="rat-th">CÓD MOTIVO</td>'; } else { const ri=i-1; const it=state.tempoAcerto[ri]||{inicio:'',termino:'',codMotivo:''}; tc='<td colspan="2"><input class="rat-input mono" style="text-align:center;" value="'+esc(it.inicio)+'" oninput="state.tempoAcerto['+ri+'].inicio=this.value" /></td><td colspan="3"><input class="rat-input mono" style="text-align:center;" value="'+esc(it.termino)+'" oninput="state.tempoAcerto['+ri+'].termino=this.value" /></td><td><input class="rat-input mono" style="text-align:center;font-weight:800;" value="'+esc(it.codMotivo)+'" placeholder="1 a 9" oninput="state.tempoAcerto['+ri+'].codMotivo=this.value" /></td>'; } b+='<tr><td colspan="2" style="text-align:center;font-size:9px;font-weight:800;">'+lbl+'</td><td><input class="rat-input mono" style="text-align:center;" value="'+esc(state.temperaturas[key])+'" oninput="state.temperaturas.'+key+'=this.value" /></td>'+tc+'<td colspan="2" style="font-size:9px;">'+motivos[i]+'</td></tr>'; });
  b+='<tr><td colspan="9" rowspan="4" style="vertical-align:top;padding:5px 7px;"><div style="font-size:10px;font-weight:800;">Observações:</div><textarea rows="3" style="width:100%;border:none;background:transparent;resize:none;font-size:10.5px;outline:none;" oninput="state.observacoes=this.value">'+esc(state.observacoes)+'</textarea></td><td colspan="2" style="font-size:9px;">'+motivos[5]+'</td></tr><tr><td colspan="2" style="font-size:9px;">'+motivos[6]+'</td></tr><tr><td colspan="2" style="font-size:9px;">'+motivos[7]+'</td></tr><tr><td colspan="2" style="font-size:9px;">'+motivos[8]+'</td></tr>';
  document.getElementById('r-bottom-body').innerHTML=b; updateResultadoButtons(); updatePdfButtonsState();
}
function initFirestore(){ try{ if(typeof window.db!=='undefined'&&window.db){ db=window.db; return db; } if(typeof firebase!=='undefined'){ if(!firebase.apps.length && typeof firebaseConfig!=='undefined') firebase.initializeApp(firebaseConfig); if(firebase.apps.length){ db=firebase.firestore(); return db; } } }catch(e){ console.error(e); } return null; }
function formatFirestoreDate(val){ if(!val) return ''; if(typeof val==='string') return val; if(typeof val.toDate==='function'){ const d=val.toDate(); return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear(); } return ''; }
function getFichaCor(d){ if(d.cor) return d.cor; if(d.corNome) return d.corNome; if(Array.isArray(d.cores)&&d.cores.length){ return d.cores.map(c=>typeof c==='string'?c:(c.cor||'')).filter(Boolean).join(', '); } if(Array.isArray(d.stations)&&d.stations.length){ return d.stations.map(s=>s.cor||'').filter(Boolean).join(', '); } if(Array.isArray(d.tintas)&&d.tintas.length){ return d.tintas.map(s=>s.cor||'').filter(Boolean).join(', '); } return '—'; }
function getFichaLote(d){ if(d.lote) return d.lote; if(d.loteTinta) return d.loteTinta; if(Array.isArray(d.stations)&&d.stations.length){ return d.stations.map(s=>s.lote||s.loteTinta||'').filter(Boolean).join(', '); } if(Array.isArray(d.tintas)&&d.tintas.length){ return d.tintas.map(s=>s.lote||s.loteTinta||'').filter(Boolean).join(', '); } return '—'; }
function getFichaVisc(d){ if(d.viscosidade) return d.viscosidade; if(d.visc) return d.visc; if(Array.isArray(d.stations)&&d.stations.length){ return d.stations.map(s=>s.viscosidade||'').filter(Boolean).join(', '); } if(Array.isArray(d.tintas)&&d.tintas.length){ return d.tintas.map(s=>s.viscosidade||'').filter(Boolean).join(', '); } return ''; }
function formatStatus(raw){ const s=String(raw||'').toLowerCase(); if(s==='aprovado') return ['Aprovado','st-aprovado']; if(s==='reprovado') return ['Reprovado','st-reprovado']; if(s.includes('rat')) return ['RAT Concluído','st-concluido']; return ['Aguardando','st-aguardando']; }
function startRealtimeListeners(){
  if(!db){ document.getElementById('fichas-tbody').innerHTML='<tr><td colspan="7" class="empty-state">Firebase não conectado.</td></tr>'; return; }
  db.collection('fichas_controle').onSnapshot((snap)=>{ fichasList = snap.docs.map(d=>({ id:d.id, ...d.data() })); renderFichasList(); }, (err)=>{ console.error(err); document.getElementById('fichas-tbody').innerHTML='<tr><td colspan="7" class="empty-state">Erro: '+esc(err.message)+'</td></tr>'; });
  db.collection('rats').onSnapshot((snap)=>{ ratsList = snap.docs.map(d=>({ id:d.id, ...d.data() })); renderRatsList(); });
}
function renderFichasList(){
  const tbody=document.getElementById('fichas-tbody'); const countEl=document.getElementById('fichas-count'); const term=(document.getElementById('filtro-fichas')?.value||'').trim().toLowerCase();
  const filtered=fichasList.filter(f=>{ if(!term) return true; const hay=[f.data,formatFirestoreDate(f.dataHora),getFichaCor(f),getFichaLote(f),f.operador,f.cliente,f.produto,f.op,f.status].join(' ').toLowerCase(); return hay.includes(term); });
  if(countEl) countEl.textContent=String(filtered.length);
  if(!filtered.length){ tbody.innerHTML='<tr><td colspan="7" class="empty-state">Nenhuma ficha em fichas_controle.</td></tr>'; return; }
  tbody.innerHTML=filtered.map(f=>{ const st=formatStatus(f.status); const sel=state.fichaId===f.id?' selected':''; const dataStr=f.data||formatFirestoreDate(f.dataHora)||'—'; return '<tr class="ficha-row'+sel+'" onclick="selecionarFicha(\''+esc(f.id)+'\')"><td class="mono">'+esc(dataStr)+'</td><td><strong>'+esc(f.cliente||'—')+'</strong></td><td><strong>'+esc(getFichaCor(f))+'</strong></td><td class="mono">'+esc(getFichaLote(f))+'</td><td>'+esc(f.operador||'—')+'</td><td><span class="status-badge '+st[1]+'">'+esc(st[0])+'</span></td><td><div class="mini-actions"><button type="button" class="mini-btn mini-btn-blue" onclick="event.stopPropagation();selecionarFicha(\''+esc(f.id)+'\')">GERAR / ABRIR RAT</button><button type="button" class="mini-btn mini-btn-red" onclick="event.stopPropagation();excluirFicha(\''+esc(f.id)+'\')">EXCLUIR</button></div></td></tr>'; }).join('');
}
async function excluirFicha(fichaId){
  if(!confirm('Excluir esta ficha de controle? A RAT já salva NÃO será apagada.')) return;
  try{ await db.collection('fichas_controle').doc(fichaId).delete(); showNotice('success','Ficha excluída!'); }
  catch(e){ showNotice('error','Erro ao excluir ficha: '+e.message); }
}
function _normKey(k){ return String(k||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,''); }
function _walk(obj, cb, path, seen){ if(!obj||typeof obj!=='object') return; if(seen.has(obj)) return; seen.add(obj); if(Array.isArray(obj)){ obj.forEach((v,i)=>{ cb(path+'['+i+']', i, v, obj); _walk(v, cb, path+'['+i+']', seen); }); } else { Object.keys(obj).forEach(k=>{ const v=obj[k]; cb(path+'.'+k, k, v, obj); _walk(v, cb, path+'.'+k, seen); }); } }
function _findAll(ficha, needles){ const out=[]; const ns=needles.map(_normKey); _walk(ficha, (path,key,val)=>{ const nk=_normKey(key); if(ns.some(n=>nk.includes(n))){ if(val!==null&&val!==undefined&&String(val).trim()!==''&&typeof val!=='object') out.push({path:path, key:key, val:String(val)}); } }, 'ficha', new Set()); return out; }
function _findFirst(ficha, needles){ const a=_findAll(ficha, needles); return a.length?a[0].val:''; }
function _findInStation(st, needles){ if(!st||typeof st!=='object') return ''; const ns=needles.map(_normKey); for(const k of Object.keys(st)){ if(ns.some(n=>_normKey(k).includes(n))){ const v=st[k]; if(v!==null&&v!==undefined&&String(v).trim()!==''&&typeof v!=='object') return String(v); } } return ''; }
function _getStationsRaw(ficha){ const cands=[ficha.stations, ficha.estacoes, ficha.tintas, ficha.cores, ficha.linhas, ficha.coresTinta, ficha.itens]; for(const c of cands){ if(Array.isArray(c)&&c.length) return c; if(c&&typeof c==='object'&&!Array.isArray(c)){ const vals=Object.values(c); if(vals.length&&typeof vals[0]==='object') return vals; } } return null; }
function _parseTemperaturasDeep(ficha){
  const out={entreCores:'',final:'',calandra:'',bobina:'',verso:''};
  const found=_findAll(ficha, ['temperatura','temp','calandra','bobina','verso','entrecores','entre cores']);
  const byLabel={};
  _walk(ficha, (path,key,val)=>{ if(val&&typeof val==='object'){ const label=_normKey(val.label||val.nome||val.descricao||val.tipo||val.local||val.ponto||val.titulo||''); const valor=val.valor||val.valorEncontrado||val.temperatura||val.temp||val.value||val.resultado; if(label&&valor!==undefined&&valor!==null&&String(valor).trim()!=='') byLabel[label]=String(valor); } }, 'ficha', new Set());
  for(const k of Object.keys(byLabel)){ if(k.includes('entrecores')) out.entreCores=byLabel[k]; else if(k.includes('final')) out.final=byLabel[k]; else if(k.includes('calandra')) out.calandra=byLabel[k]; else if(k.includes('bobina')) out.bobina=byLabel[k]; else if(k.includes('verso')) out.verso=byLabel[k]; }
  if(!out.entreCores) out.entreCores=_findFirst(ficha, ['entreCores','entrecores','tempEntreCores'])||'';
  if(!out.final){ const f=found.find(x=>_normKey(x.key).includes('final')||_normKey(x.key).includes('tempfinal')); if(f) out.final=f.val; }
  if(!out.calandra){ const f=found.find(x=>_normKey(x.key).includes('calandra')); if(f) out.calandra=f.val; }
  if(!out.bobina){ const f=found.find(x=>_normKey(x.key).includes('bobina')); if(f) out.bobina=f.val; }
  if(!out.verso){ const f=found.find(x=>_normKey(x.key).includes('verso')); if(f) out.verso=f.val; }
  if(ficha.temperaturas&&typeof ficha.temperaturas==='object'&&!Array.isArray(ficha.temperaturas)){ for(const k of Object.keys(ficha.temperaturas)){ const nk=_normKey(k); const v=ficha.temperaturas[k]; if(v===''||v===null||v===undefined) continue; if(nk.includes('entrecores')) out.entreCores=String(v); else if(nk.includes('final')) out.final=String(v); else if(nk.includes('calandra')) out.calandra=String(v); else if(nk.includes('bobina')) out.bobina=String(v); else if(nk.includes('verso')) out.verso=String(v); } }
  return out;
}
function _parseObservacoesDeep(ficha){
  const parts=[]; const add=(v)=>{ const s=String(v||'').trim(); if(s&&!parts.includes(s)) parts.push(s); };
  _walk(ficha, (path,key,val)=>{ const nk=_normKey(key); if((nk.includes('obs')||nk.includes('nota')||nk.includes('comentario')||nk.includes('observacao'))&&typeof val==='string') add(val); if((nk.includes('obs')||nk.includes('nota'))&&Array.isArray(val)) val.forEach(add); }, 'ficha', new Set());
  return parts.join(' | ');
}
function verDadosFicha(){
  if(!state.fichaOriginal){ alert('Selecione uma ficha primeiro.'); return; }
  const w=window.open('','_blank'); w.document.write('<pre style="font-family:monospace;white-space:pre-wrap;word-break:break-all;">'+esc(JSON.stringify(state.fichaOriginal,null,2))+'</pre>'); w.document.title='Dados da ficha - '+state.fichaId;
}
function copiarDadosFicha(){
  if(!state.fichaOriginal){ showNotice('error','Selecione uma ficha primeiro.'); return; }
  const txt=JSON.stringify(state.fichaOriginal,null,2);
  if(navigator.clipboard) navigator.clipboard.writeText(txt).then(()=>showNotice('success','Dados da ficha copiados! Cole aqui no chat.')).catch(()=>{ prompt('Copie os dados da ficha:', txt); });
  else prompt('Copie os dados da ficha:', txt);
}
function selecionarFicha(fichaId){
  const ficha=fichasList.find(f=>f.id===fichaId); if(!ficha) return;
  console.log('FICHA CRUA QUE CHEGOU:', JSON.parse(JSON.stringify(ficha)));
  const existing=ratsList.find(r=>r.fichaId===fichaId); if(existing){ carregarRatSalvo(existing.id,true); showNotice('success','RAT já existente carregado.'); return; }
  currentRatId=null; currentPdfDataUrl=''; const next=initialState(); next.fichaId=ficha.id; next.fichaOriginal=JSON.parse(JSON.stringify(ficha));
  next.data=_findFirst(ficha, ['data'])||formatFirestoreDate(ficha.dataHora)||todayBr();
  next.cliente=_findFirst(ficha, ['cliente'])||'';
  next.produto=_findFirst(ficha, ['produto','item'])||'';
  next.op=_findFirst(ficha, ['op','ordemproducao'])||'';
  next.turno=_findFirst(ficha, ['turno'])||'';
  next.operador=_findFirst(ficha, ['operador'])||'';
  next.maquina=_findFirst(ficha, ['maquina','impressora'])||''; next.impressoraNo=next.maquina;
  next.hora=_findFirst(ficha, ['hora','horario'])||'';
  next.umidade=_findFirst(ficha, ['umidade'])||'';
  next.temperatura=_findFirst(ficha, ['temperaturaambiente'])||'';
  next.estrutura=_findFirst(ficha, ['estrutura'])||'';
  next.velMaquina=_findFirst(ficha, ['velmaquina','velocidade','veloc','vel','veltrabalho','veloctrabalho'])||'';
  next.adesivo=_findFirst(ficha, ['adesivo'])||'';
  next.gramatura=_findFirst(ficha, ['gramatura'])||'';
  next.substrato=_findFirst(ficha, ['substrato','material'])||'';
  let procRaw=String(_findFirst(ficha, ['processo','tipo','tipoProcesso','origem','local'])||'').toUpperCase();
  if(procRaw.includes('INTER')) next.processo='INTERNO'; else if(procRaw.includes('EXTER')) next.processo='EXTERNO'; else next.processo='';
  next.observacoes=_parseObservacoesDeep(ficha);
  const temps=_parseTemperaturasDeep(ficha);
  next.temperaturas={ entreCores:temps.entreCores||'', final:temps.final||'', calandra:temps.calandra||'', bobina:temps.bobina||'', verso:temps.verso||'' };
  const rawStations=_getStationsRaw(ficha);
  if(rawStations){
    next.stations=next.stations.map((s,i)=>{
      const f=rawStations[i]||{}; if(typeof f==='string') return {...s,cor:f};
      const lote=_findInStation(f, ['lote','lotetinta'])||'';
      const deltaCasa=_findInStation(f, ['deltacasa','deltacasatinta'])||'';
      const deltaMaq=_findInStation(f, ['deltamaquina','deltamaq'])||'';
      return { numero:i+1, cor:_findInStation(f, ['cor','cornome'])||'', lote:lote, viscosidade:_findInStation(f, ['viscosidade','visc'])||'', secagem:_findInStation(f, ['secagem','seca','temposecagem'])||'', aniloxCodigo:_findInStation(f, ['aniloxcodigo','anilox','aniloxcod'])||'', aniloxLinhas:_findInStation(f, ['aniloxlinhas','linhas','lpi','lineatura'])||'', aniloxBcm:_findInStation(f, ['aniloxbcm','bcm'])||'', fitaDuplaFace:_findInStation(f, ['fitaduplaface','fita','duplaface','dupla'])||'', clicheEspessura:_findInStation(f, ['clicheespessura','cliche','espessura'])||'', clicheLinhas:_findInStation(f, ['clichelinhas','clicheLpi','linhascliche'])||'', _deltaCasa:deltaCasa, _deltaMaq:deltaMaq };
    });
    next.corFicha=next.stations.map(s=>s.cor).filter(Boolean).join(', ');
    next.loteFicha=next.stations.map(s=>s.lote).filter(Boolean).join(', ');
    next.viscosidadeFicha=next.stations.map(s=>s.viscosidade).filter(Boolean).join(', ');
    const deltasArr=next.stations.map(s=>{ const a=[s._deltaCasa,s._deltaMaq].filter(Boolean); return a.length?a.join(' / '):''; }).filter(Boolean);
    if(deltasArr.length) next.deltas=deltasArr.join(' | ');
    else next.deltas=_findFirst(ficha, ['deltas','delta','deltae'])||'';
    next.stations=next.stations.map(({_deltaCasa,_deltaMaq,...rest})=>rest);
  } else {
    next.corFicha=getFichaCor(ficha)==='—'?'':getFichaCor(ficha); next.loteFicha=getFichaLote(ficha)==='—'?'':getFichaLote(ficha); next.viscosidadeFicha=getFichaVisc(ficha);
    next.deltas=_findFirst(ficha, ['deltas','delta','deltae'])||'';
  }
  if(Array.isArray(ficha.tempoAcerto)&&ficha.tempoAcerto.length){ next.tempoAcerto=next.tempoAcerto.map((t,i)=>{ const f=ficha.tempoAcerto[i]||{}; return { inicio:_findInStation(f, ['inicio','horainicio'])||t.inicio, termino:_findInStation(f, ['termino','fim','horafim'])||t.termino, codMotivo:_findInStation(f, ['codmotivo','codigo','motivo','cod'])||t.codMotivo }; }); }
  state=next; renderRat(); renderFichasList(); document.getElementById('aba-rat').scrollIntoView({behavior:'smooth'}); showNotice('success','Ficha carregada! Se ainda faltar algo, clique em VER DADOS DA FICHA e me mande o print.');
}
function carregarRatSalvo(ratId,scroll=true){
  const rat=ratsList.find(r=>r.id===ratId); if(!rat) return; const base=initialState();
  state={...base,...rat,fichaId:rat.fichaId||'',corFicha:rat.cor||rat.corFicha||'',loteFicha:rat.lote||rat.loteFicha||'',viscosidadeFicha:rat.viscosidade||rat.viscosidadeFicha||'',temperaturas:{...base.temperaturas,...(rat.temperaturas||{})},stations:Array.isArray(rat.stations)?base.stations.map((s,i)=>({...s,...(rat.stations[i]||{}),numero:i+1})):base.stations,tempoAcerto:Array.isArray(rat.tempoAcerto)?base.tempoAcerto.map((t,i)=>({...t,...(rat.tempoAcerto[i]||{})})):base.tempoAcerto};
  currentRatId=rat.id; currentPdfDataUrl=rat.pdfDataUrl||''; renderRat(); renderFichasList(); if(scroll) document.getElementById('aba-rat').scrollIntoView({behavior:'smooth'});
}
function getFirstStationField(f){ const found=(state.stations||[]).find(s=>s&&String(s[f]||'').trim()); return found?String(found[f]).trim():''; }
function syncFields(){ if(state.maquina&&!state.impressoraNo) state.impressoraNo=state.maquina; if(state.impressoraNo&&!state.maquina) state.maquina=state.impressoraNo; }
async function salvarRat(){
  if(!db){ showNotice('error','Firestore não conectado.'); return; }
  syncFields();
  if(!String(state.cliente||'').trim()&&!String(state.op||'').trim()&&!String(state.corFicha||'').trim()&&!state.fichaId){ showNotice('error','Selecione uma ficha ou preencha Cliente, OP ou Cor.'); return; }
  const b1=document.getElementById('btn-salvar-rat'), b2=document.getElementById('footer-btn-salvar'); if(b1){ b1.disabled=true; b1.textContent='Salvando...'; } if(b2){ b2.disabled=true; b2.textContent='SALVANDO...'; }
  try{
    let target=currentRatId||null; if(state.fichaId){ const q=await db.collection('rats').where('fichaId','==',state.fichaId).limit(1).get(); if(!q.empty) target=q.docs[0].id; }
    const payload={ fichaId:state.fichaId||null, fichaDados:state.fichaOriginal||null, data:state.data||'', turno:state.turno||'', operador:state.operador||'', maquina:state.maquina||state.impressoraNo||'', impressoraNo:state.impressoraNo||state.maquina||'', cliente:state.cliente||'', produto:state.produto||'', op:state.op||'', cor:state.corFicha||getFirstStationField('cor'), lote:state.loteFicha||getFirstStationField('lote'), viscosidade:state.viscosidadeFicha||getFirstStationField('viscosidade'), deltas:state.deltas||'', hora:state.hora||'', umidade:state.umidade||'', temperatura:state.temperatura||'', estrutura:state.estrutura||'', velMaquina:state.velMaquina||'', adesivo:state.adesivo||'', gramatura:state.gramatura||'', substrato:state.substrato||'', processo:state.processo||'', temperaturas:{...state.temperaturas}, stations:state.stations.map(s=>({...s})), tempoAcerto:state.tempoAcerto.map(t=>({...t})), observacoes:state.observacoes||'', analiseTecnica:state.analiseTecnica||'', causaRaiz:state.causaRaiz||'', acaoCorretiva:state.acaoCorretiva||'', acaoPreventiva:state.acaoPreventiva||'', responsavel:state.responsavel||'', prazo:state.prazo||'', verificacaoEficacia:state.verificacaoEficacia||'', resultadoFinal:state.resultadoFinal||'', assinaturaLider:state.assinaturaLider||'', assinaturaQualidade:state.assinaturaQualidade||'', dataHora:firebase.firestore.FieldValue.serverTimestamp(), status:'rat_finalizado' };
    if(target){ await db.collection('rats').doc(target).set(payload,{merge:true}); } else { const added=await db.collection('rats').add(payload); target=added.id; }
    currentRatId=target;
    if(state.fichaId){ try{ await db.collection('fichas_controle').doc(state.fichaId).update({status:'rat_concluido',ratId:target,ratResultado:state.resultadoFinal||'',ratAtualizadoEm:firebase.firestore.FieldValue.serverTimestamp()}); }catch(e){ console.log('Ficha não atualizou, mas RAT salvou:',e.message); } }
    try{ const r=await gerarESalvarPdfNoFirestore(target,payload); if(r&&r.pdfDataUrl) currentPdfDataUrl=r.pdfDataUrl; }catch(e){ console.log('PDF falhou mas RAT salvou:',e.message); }
    updatePdfButtonsState(); showNotice('success','✅ RAT salvo! Aparece em RATs Salvos abaixo.');
  }catch(err){ console.error(err); showNotice('error','Erro ao salvar RAT: '+(err.message||err)); }
  finally{ if(b1){ b1.disabled=false; b1.textContent='SALVAR RAT'; } if(b2){ b2.disabled=false; b2.textContent='SALVAR RAT'; } }
}
function renderRatsList(){
  const tbody=document.getElementById('rats-tbody'); const countEl=document.getElementById('rats-count'); const term=(document.getElementById('filtro-rats')?.value||'').trim().toLowerCase();
  const filtered=ratsList.filter(r=>{ if(!term) return true; return [r.data,formatFirestoreDate(r.dataHora),r.op,r.cliente,r.produto,r.cor,r.lote,r.operador,r.resultadoFinal].join(' ').toLowerCase().includes(term); });
  if(countEl) countEl.textContent=String(filtered.length);
  if(!filtered.length){ tbody.innerHTML='<tr><td colspan="6" class="empty-state">Nenhum RAT salvo ainda.</td></tr>'; return; }
  tbody.innerHTML=filtered.map(r=>{ const dataStr=r.data||formatFirestoreDate(r.dataHora)||'—'; const badge=String(r.resultadoFinal||'').toUpperCase()==='APROVADO'?['APROVADO','st-aprovado']:String(r.resultadoFinal||'').toUpperCase()==='REPROVADO'?['REPROVADO','st-reprovado']:String(r.resultadoFinal||'').includes('RESTRI')?['LIBERADO COM RESTRIÇÃO','st-restricao']:['FINALIZADO','st-concluido']; const temPdf=Boolean(r.pdfDataUrl); return '<tr><td class="mono">'+esc(dataStr)+'</td><td><div style="font-weight:800;">'+esc((r.op?'OP '+r.op+' - ':'')+(r.cliente||''))+'</div><div style="font-size:11px;color:#475569;">'+esc(r.produto||'')+'</div></td><td>'+esc((r.cor||'—')+' • Lote: '+(r.lote||'—'))+'</td><td>'+esc(r.operador||'—')+'</td><td><span class="status-badge '+badge[1]+'">'+esc(badge[0])+'</span></td><td><div class="mini-actions"><button type="button" class="mini-btn mini-btn-outline" onclick="carregarRatSalvo(\''+esc(r.id)+'\',true)">ABRIR</button>'+(temPdf?'<button type="button" class="mini-btn mini-btn-yellow" onclick="reverPdfSalvo(\''+esc(r.id)+'\')">REVER PDF</button>':'')+'<button type="button" class="mini-btn mini-btn-green" onclick="baixarPdfDoRat(\''+esc(r.id)+'\')">BAIXAR PDF</button><button type="button" class="mini-btn mini-btn-yellow" onclick="imprimirRat(\''+esc(r.id)+'\')">IMPRIMIR</button><button type="button" class="mini-btn mini-btn-red" onclick="excluirRat(\''+esc(r.id)+'\')">EXCLUIR</button></div></td></tr>'; }).join('');
}
function imprimirRatAtual(){ syncFields(); window.print(); }
async function imprimirRat(ratId){ carregarRatSalvo(ratId,true); setTimeout(()=>window.print(),600); }
async function excluirRat(ratId){ if(!db) return; if(!confirm('Excluir esta RAT? A ficha original NÃO será apagada.')) return; try{ const rat=ratsList.find(r=>r.id===ratId); const fid=rat?rat.fichaId:null; await db.collection('rats').doc(ratId).delete(); if(fid){ try{ await db.collection('fichas_controle').doc(fid).update({status:'aguardando',ratId:null,ratResultado:'',ratAtualizadoEm:firebase.firestore.FieldValue.serverTimestamp()}); }catch(e){} } if(currentRatId===ratId){ currentRatId=null; currentPdfDataUrl=''; state=initialState(); renderRat(); } showNotice('success','RAT excluída!'); }catch(e){ showNotice('error','Erro ao excluir: '+e.message); } }
function buildPdfFilename(d){ return 'RAT_'+String(d.op||'SEM-OP').replace(/[^a-zA-Z0-9_-]/g,'_')+'_'+String(d.cliente||'ACETECH').slice(0,15).replace(/[^a-zA-Z0-9_-]/g,'_')+'.pdf'; }
function buildPdfHtml(d){
  const rows=(Array.isArray(d.stations)?d.stations:[]).filter(s=>s&&(s.cor||s.lote||s.viscosidade)).slice(0,9); const t=d.temperaturas||{}; const res=String(d.resultadoFinal||'PENDENTE').toUpperCase();
  return '<div style="width:1000px;background:#fff;color:#0f172a;font-family:Arial;padding:18px;">'
  +'<h2 style="text-align:center;background:#0f2a4a;color:#fff;padding:12px;margin:0;">RELATÓRIO DE ACOMPANHAMENTO TÉCNICO - FR-094</h2>'
  +'<p><b>CLIENTE:</b> '+esc(d.cliente)+' | <b>DATA:</b> '+esc(d.data)+' | <b>OP:</b> '+esc(d.op)+' | <b>PRODUTO:</b> '+esc(d.produto)+'</p>'
  +'<p><b>OPERADOR:</b> '+esc(d.operador)+' | <b>TURNO:</b> '+esc(d.turno)+' | <b>MÁQUINA:</b> '+esc(d.maquina||d.impressoraNo)+'</p>'
  +'<p><b>COR:</b> '+esc(d.cor||d.corFicha)+' | <b>LOTE:</b> '+esc(d.lote||d.loteFicha)+' | <b>VISC:</b> '+esc(d.viscosidade||d.viscosidadeFicha)+' | <b>DELTAS:</b> '+esc(d.deltas)+'</p>'
  +'<table style="width:100%;border-collapse:collapse;font-size:11px;"><tr style="background:#e2e8f0;"><th style="border:1px solid #000;padding:4px;">Nº</th><th style="border:1px solid #000;padding:4px;">COR</th><th style="border:1px solid #000;padding:4px;">LOTE</th><th style="border:1px solid #000;padding:4px;">VISC</th><th style="border:1px solid #000;padding:4px;">SECAGEM</th><th style="border:1px solid #000;padding:4px;">ANILOX</th></tr>'+rows.map(s=>'<tr><td style="border:1px solid #000;padding:4px;text-align:center;">'+s.numero+'</td><td style="border:1px solid #000;padding:4px;">'+esc(s.cor)+'</td><td style="border:1px solid #000;padding:4px;text-align:center;">'+esc(s.lote)+'</td><td style="border:1px solid #000;padding:4px;text-align:center;">'+esc(s.viscosidade)+'</td><td style="border:1px solid #000;padding:4px;text-align:center;">'+esc(s.secagem)+'</td><td style="border:1px solid #000;padding:4px;text-align:center;">'+esc([s.aniloxCodigo,s.aniloxLinhas,s.aniloxBcm].filter(Boolean).join(' / '))+'</td></tr>').join('')+'</table>'
  +'<p><b>TEMPERATURAS:</b> Entre Cores '+esc(t.entreCores)+' | Final '+esc(t.final)+' | Calandra '+esc(t.calandra)+' | Bobina '+esc(t.bobina)+' | Verso '+esc(t.verso)+'</p>'
  +'<p><b>VELOCIDADE:</b> '+esc(d.velMaquina)+' | <b>UMIDADE:</b> '+esc(d.umidade)+' | <b>PROCESSO:</b> '+esc(d.processo)+'</p>'
  +'<p><b>OBS:</b> '+esc(d.observacoes)+'</p>'
  +'<h3>ANÁLISE TÉCNICA</h3><p><b>Análise:</b> '+esc(d.analiseTecnica)+'</p><p><b>Causa Raiz:</b> '+esc(d.causaRaiz)+'</p><p><b>Corretiva:</b> '+esc(d.acaoCorretiva)+'</p><p><b>Preventiva:</b> '+esc(d.acaoPreventiva)+'</p><p><b>Verificação:</b> '+esc(d.verificacaoEficacia)+'</p>'
  +'<p><b>Responsável:</b> '+esc(d.responsavel)+' | <b>Prazo:</b> '+esc(d.prazo)+' | <b>RESULTADO:</b> '+esc(res)+'</p>'
  +'<p><b>Líder:</b> '+esc(d.assinaturaLider)+' | <b>Qualidade:</b> '+esc(d.assinaturaQualidade)+'</p></div>';
}
async function gerarPdfDataUrlFromDados(dados){
  if(!window.html2canvas||!window.jspdf) throw new Error('jsPDF não carregou');
  const host=document.createElement('div'); host.style.position='fixed'; host.style.left='-12000px'; host.style.top='0'; host.style.background='#fff'; host.innerHTML=buildPdfHtml(dados); document.body.appendChild(host);
  try{ const target=host.firstElementChild; const canvas=await window.html2canvas(target,{scale:1.4,useCORS:true,backgroundColor:'#ffffff'}); const img=canvas.toDataURL('image/jpeg',0.8); const {jsPDF}=window.jspdf; const doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'}); const pw=doc.internal.pageSize.getWidth(); const ph=doc.internal.pageSize.getHeight(); const m=8; const iw=pw-m*2; const ih=(canvas.height*iw)/canvas.width; doc.addImage(img,'JPEG',m,m,iw,ih,undefined,'FAST'); return {pdfDataUrl:doc.output('datauristring'),paginas:1}; } finally { document.body.removeChild(host); }
}
async function gerarESalvarPdfNoFirestore(ratId,dados){ const gen=await gerarPdfDataUrlFromDados(dados); const fn=buildPdfFilename(dados); const upd={pdfSalvo:true,pdfNome:fn,pdfGeradoEm:firebase.firestore.FieldValue.serverTimestamp()}; if(gen.pdfDataUrl&&gen.pdfDataUrl.length<880000) upd.pdfDataUrl=gen.pdfDataUrl; if(db&&ratId) await db.collection('rats').doc(ratId).update(upd); return {pdfDataUrl:gen.pdfDataUrl,fileName:fn}; }
function dataUriToBytes(uri){ const b64=String(uri||'').split(',')[1]||''; const raw=atob(b64); const arr=new Uint8Array(raw.length); for(let i=0;i<raw.length;i++) arr[i]=raw.charCodeAt(i); return arr; }
function triggerDownload(url,fn){ const blob=new Blob([dataUriToBytes(url)],{type:'application/pdf'}); const u=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=u; a.download=fn||'RAT.pdf'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(()=>URL.revokeObjectURL(u),3000); }
async function abrirModalComPdf(url,fn,extra){ const back=document.getElementById('pdf-modal-backdrop'); const body=document.getElementById('pdf-modal-body'); const title=document.getElementById('pdf-modal-title'); const dl=document.getElementById('pdf-modal-download'); title.textContent=(fn||'RAT.pdf')+(extra?' - '+extra:''); dl.onclick=()=>triggerDownload(url,fn); body.innerHTML='<div style="padding:30px;font-weight:800;">Carregando PDF...</div>'; back.style.display='flex'; try{ if(window.pdfjsLib){ const pdfDoc=await window.pdfjsLib.getDocument({data:dataUriToBytes(url)}).promise; body.innerHTML=''; for(let p=1;p<=pdfDoc.numPages;p++){ const page=await pdfDoc.getPage(p); const vp=page.getViewport({scale:1.5}); const cv=document.createElement('canvas'); cv.className='pdf-page-canvas'; cv.width=vp.width; cv.height=vp.height; await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise; body.appendChild(cv); } } else { body.innerHTML='<iframe src="'+url+'" style="width:100%;height:70vh;border:none;"></iframe>'; } }catch(e){ body.innerHTML='<div style="padding:20px;font-weight:800;">PDF pronto! Clique em BAIXAR PDF.</div>'; } }
function fecharModalPdf(){ document.getElementById('pdf-modal-backdrop').style.display='none'; }
function getSnapshot(){ syncFields(); return {...state,cor:state.corFicha||getFirstStationField('cor'),lote:state.loteFicha||getFirstStationField('lote'),viscosidade:state.viscosidadeFicha||getFirstStationField('viscosidade')}; }
async function verPdfRatAtual(){ try{ if(currentPdfDataUrl&&currentRatId){ await abrirModalComPdf(currentPdfDataUrl,buildPdfFilename(state),'PDF Salvo'); return; } const dados=getSnapshot(); if(currentRatId&&db){ const r=await gerarESalvarPdfNoFirestore(currentRatId,dados); currentPdfDataUrl=r.pdfDataUrl; updatePdfButtonsState(); await abrirModalComPdf(r.pdfDataUrl,r.fileName,'PDF Salvo'); } else { const g=await gerarPdfDataUrlFromDados(dados); await abrirModalComPdf(g.pdfDataUrl,buildPdfFilename(dados),'Pré-visualização'); } }catch(e){ showNotice('error','Erro PDF: '+e.message); } }
async function reverPdfRatAtual(){ if(!currentPdfDataUrl){ await verPdfRatAtual(); return; } await abrirModalComPdf(currentPdfDataUrl,buildPdfFilename(state),'PDF Salvo'); }
async function baixarPdfRatAtual(){ try{ const dados=getSnapshot(); const fn=buildPdfFilename(dados); if(currentPdfDataUrl&&currentRatId){ triggerDownload(currentPdfDataUrl,fn); return; } if(currentRatId&&db){ const r=await gerarESalvarPdfNoFirestore(currentRatId,dados); currentPdfDataUrl=r.pdfDataUrl; updatePdfButtonsState(); triggerDownload(r.pdfDataUrl,r.fileName); } else { const g=await gerarPdfDataUrlFromDados(dados); triggerDownload(g.pdfDataUrl,fn); } showNotice('success','PDF baixado!'); }catch(e){ showNotice('error','Erro baixar PDF: '+e.message); } }
async function reverPdfSalvo(ratId){ const rat=ratsList.find(r=>r.id===ratId); if(!rat) return; if(rat.pdfDataUrl){ await abrirModalComPdf(rat.pdfDataUrl,rat.pdfNome||buildPdfFilename(rat),'PDF Salvo'); return; } await verPdfDoRat(ratId); }
async function verPdfDoRat(ratId){ const rat=ratsList.find(r=>r.id===ratId); if(!rat) return; try{ if(rat.pdfDataUrl){ await abrirModalComPdf(rat.pdfDataUrl,rat.pdfNome||buildPdfFilename(rat),'PDF Salvo'); return; } const r=await gerarESalvarPdfNoFirestore(rat.id,rat); await abrirModalComPdf(r.pdfDataUrl,r.fileName,'PDF Salvo'); }catch(e){ showNotice('error','Erro PDF: '+e.message); } }
async function baixarPdfDoRat(ratId){ const rat=ratsList.find(r=>r.id===ratId); if(!rat) return; try{ if(rat.pdfDataUrl){ triggerDownload(rat.pdfDataUrl,rat.pdfNome||buildPdfFilename(rat)); return; } const r=await gerarESalvarPdfNoFirestore(rat.id,rat); triggerDownload(r.pdfDataUrl,r.fileName); }catch(e){ showNotice('error','Erro baixar: '+e.message); } }
async function lerPdfFr032(file){
  if(!window.pdfjsLib){ showNotice('error','PDF.js não carregou.'); return; }
  const btn=document.getElementById('btn-pick-pdf'); if(btn){ btn.textContent='Lendo PDF...'; btn.disabled=true; }
  try{
    const buf=await file.arrayBuffer(); const pdfDoc=await window.pdfjsLib.getDocument({data:new Uint8Array(buf),verbosity:0}).promise; let fullText='';
    for(let p=1;p<=pdfDoc.numPages;p++){ const page=await pdfDoc.getPage(p); const tc=await page.getTextContent(); fullText+='\n'+tc.items.map(i=>i.str).join(' '); }
    const getVal=(re)=>{ const m=fullText.match(re); return m?(m[1]||'').trim():''; };
    currentRatId=null; currentPdfDataUrl=''; const next=initialState();
    next.op=getVal(/O\.?\s*P\.?\s*:?\s*([A-Z0-9\-\/]+)/i)||'';
    next.cliente=getVal(/CLIENTE\s*:?\s*([^\n]+?)(?=\s*(?:PRODUTO|ITEM|OP|DATA|TURNO|OPERADOR|$))/i)||'';
    next.produto=getVal(/(?:PRODUTO|ITEM)\s*:?\s*([^\n]+?)(?=\s*(?:CLIENTE|OP|DATA|TURNO|OPERADOR|$))/i)||'';
    next.operador=getVal(/OPERADOR\s*:?\s*([A-Za-zÀ-ú ]+)/i)||'';
    next.data=getVal(/DATA\s*:?\s*(\d{2}\/\d{2}\/\d{4})/)||next.data;
    next.maquina=getVal(/IMPRESSORA\s*:?\s*([^\n]+)/i)||''; next.impressoraNo=next.maquina;
    if(/INTERNA/i.test(fullText)) next.processo='INTERNO'; else if(/EXTERNA/i.test(fullText)) next.processo='EXTERNO';
    next.observacoes='Importado do PDF FR-032: '+file.name;
    state=next; renderRat(); renderFichasList();
    const meta=document.getElementById('upload-meta'); if(meta){ meta.textContent='Arquivo: '+file.name+' - '+pdfDoc.numPages+' pág(s)'; meta.style.display='inline-block'; }
    showNotice('success','PDF lido! FR-094 preenchido.');
  }catch(e){ showNotice('error','Erro ao ler PDF: '+e.message); }
  finally{ if(btn){ btn.textContent='SELECIONAR PDF FR-032'; btn.disabled=false; } }
}
function limparTudo(){ currentRatId=null; currentPdfDataUrl=''; state=initialState(); renderRat(); renderFichasList(); const m=document.getElementById('upload-meta'); if(m) m.style.display='none'; showNotice('success','Formulário limpo.'); }
window.addEventListener('DOMContentLoaded',()=>{
  if(!String(state.data||'').trim()) state.data=todayBr();
  document.querySelectorAll('[data-r]').forEach(el=>{ const key=el.getAttribute('data-r'); const sync=()=>{ state[key]=el.value; if(key==='maquina'){ state.impressoraNo=el.value; const ie=document.getElementById('r-impressora'); if(ie) ie.value=el.value; } else if(key==='impressoraNo'){ state.maquina=el.value; const me=document.getElementById('r-maquina'); if(me) me.value=el.value; } }; el.addEventListener('input',sync); el.addEventListener('change',sync); });
  const fi=document.getElementById('pdf-file-input'); if(fi) fi.addEventListener('change',(e)=>{ const f=e.target.files&&e.target.files[0]; if(f) lerPdfFr032(f); e.target.value=''; });
  const dz=document.getElementById('drop-zone'); if(dz){ dz.addEventListener('dragover',(e)=>{ e.preventDefault(); dz.classList.add('dragover'); }); dz.addEventListener('dragleave',()=>dz.classList.remove('dragover')); dz.addEventListener('drop',(e)=>{ e.preventDefault(); dz.classList.remove('dragover'); const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0]; if(f) lerPdfFr032(f); }); }
  renderRat(); initFirestore(); startRealtimeListeners();
});
