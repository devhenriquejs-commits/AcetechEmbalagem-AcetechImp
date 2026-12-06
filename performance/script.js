// PERFORMANCE - SEM PAINEL DE ENTRADA (removido conforme pedido)
// 1=Imprimir processo com grafico, 2=Animacao grafico, 3=Soma demorado por turno, 4=Soma total todos turnos
function toggleDarkMode() {
  document.body.classList.toggle('dark');
  const d = document.body.classList.contains('dark');
  const b = document.getElementById('theme-toggle-btn');
  if (b) b.textContent = d ? 'Modo Claro' : 'Modo Escuro';
}
function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab));
  renderApp();
}
function openTutorialModal() { const m = document.getElementById('tutorial-modal'); if (m) m.style.display = 'flex'; }
function closeTutorialModal() { const m = document.getElementById('tutorial-modal'); if (m) m.style.display = 'none'; }

const ACETECH_LOGO_URL = 'https://tse4.mm.bing.net/th/id/OIP.MotzHD5CnOStTH8RnqntagAAAA?r=0&rs=1&pid=ImgDetMain&o=7&rm=3';
const DELTA_E_LIMIT = 3.0;
const DELTA_ESTACAO_LIMIT = 3.0;
const TEMPO_ACERTO_META = 30;
const VISC_LIMIT = 30;

let fichas = [];
let pdfsMap = {};
let activeTab = 'overview';
let selectedColorista = '';
let periodDateFrom = '';
let periodDateTo = '';
let periodTurno = 'TODOS';
let currentPdfBlobUrl = null;
let unsubscribeFichas = null;
let unsubscribePdfs = null;
let cachedLogoDataUrl = null;

function esc(str) { return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function showFeedback(msg, tipo = 'info') {
  const el = document.getElementById('status-feedback'); if (!el) return;
  const styles = { ok: { bg: '#ecfdf5', border: '#86efac', color: '#166534' }, error: { bg: '#fef2f2', border: '#fca5a5', color: '#991b1b' }, warn: { bg: '#fffbeb', border: '#fcd34d', color: '#92400e' }, info: { bg: '#eff6ff', border: '#93c5fd', color: '#1e40af' } };
  const st = styles[tipo] || styles.info; el.style.display = 'block'; el.style.background = st.bg; el.style.border = `1px solid ${st.border}`; el.style.color = st.color; el.innerHTML = msg;
}
function parseNum(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const c = String(raw).replace(',', '.').replace(/[^\d.-]/g, ''); if (!c || c === '-' || c === '.') return null;
  const n = parseFloat(c); return Number.isFinite(n) ? n : null;
}
function parseMinutes(raw) {
  if (raw === null || raw === undefined || raw === '') return 0;
  if (typeof raw === 'number') return Number.isFinite(raw) && raw >= 0 ? raw : 0;
  const s = String(raw).trim().toLowerCase();
  const hm = s.match(/(\d+)\s*[h:]\s*(\d{1,2})/); if (hm) return parseInt(hm[1], 10) * 60 + parseInt(hm[2], 10);
  const hOnly = s.match(/^(\d+(?:[.,]\d+)?)\s*h$/); if (hOnly) return Math.round(parseFloat(hOnly[1].replace(',', '.')) * 60);
  const n = parseNum(s); return n !== null && n >= 0 ? n : 0;
}
function formatMinutes(min) {
  const m = Math.round(Number(min) || 0); if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60); const rest = m % 60; return `${h}h ${String(rest).padStart(2, '0')}m (${m}m)`;
}
function normalizeTurno(raw) {
  const s = String(raw || '').toLowerCase();
  if (s.includes('2')) return '2º Turno'; if (s.includes('3')) return '3º Turno'; if (s.includes('geral')) return 'Geral'; return '1º Turno';
}
function parseDateValue(val, fallback) {
  let dt = null;
  if (val && typeof val.toDate === 'function') dt = val.toDate();
  else if (val && typeof val.seconds === 'number') dt = new Date(val.seconds * 1000);
  else if (typeof val === 'number') dt = new Date(val);
  else if (typeof val === 'string' && val.trim()) {
    const s = val.trim(); const br = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (br) { const y = br[3].length === 2 ? `20${br[3]}` : br[3]; dt = new Date(`${y}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}T12:00:00`); }
    else { const parsed = new Date(s); if (!isNaN(parsed.getTime())) dt = parsed; }
  }
  if (!dt && fallback) return parseDateValue(fallback, null);
  if (!dt || isNaN(dt.getTime())) return { dt: null, iso: '', br: '—', horaBr: '', mesLabel: 'Sem Mês', ts: 0 };
  const y = dt.getFullYear(); const m = String(dt.getMonth() + 1).padStart(2, '0'); const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0'); const mm = String(dt.getMinutes()).padStart(2, '0');
  return { dt, iso: `${y}-${m}-${d}`, br: `${d}/${m}/${y}`, horaBr: `${d}/${m}/${y} ${hh}:${mm}`, mesLabel: `${m}/${y}`, ts: dt.getTime() };
}
function getTodayIsoLocal() { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; }
function normalizeStations(raw) {
  const list = raw.stations || raw.estacoes || raw.tintas || []; if (!Array.isArray(list)) return [];
  return list.map((item, idx) => {
    let lote = ''; if (Array.isArray(item.inks) && item.inks.length) lote = item.inks.map(i => i.lot || '').filter(Boolean).join(', ');
    if (!lote) lote = item.lote || item.loteTinta || item.lot || '';
    return { estacao: item.estacao || item.numero || (idx + 1), cor: item.cor || item.nomeCor || item.tinta || '', fornecedor: item.fornecedor || '', loteTinta: lote, deltaCasaTinta: parseNum(item.delta ?? item.deltaCasaTinta ?? item.deltaCasa ?? item.deltaE), deltaMaquina: parseNum(item.deltaMaquina ?? item.deltaMaq), viscosidade: parseNum(item.viscosidade ?? item.visc), secagem: item.secagem || item.sec || '' };
  });
}
// ===== NOVO: SOMA DE TEMPO DEMORADO =====
// Demorado = tudo que passou de 30 min no acerto. Soma = soma dos excedentes (ex: acerto 45 = 15 demorado)
function somaDemoradoDeLista(list){
  let somaExcedente = 0, somaAcertoDemorados = 0, qtd = 0;
  list.forEach(f=>{
    if(f.tempoAcertoMin > TEMPO_ACERTO_META){ qtd++; somaExcedente += (f.tempoAcertoMin - TEMPO_ACERTO_META); somaAcertoDemorados += f.tempoAcertoMin; }
  });
  return { qtd, somaExcedente, somaAcertoDemorados };
}
function normalizeFichaDoc(doc) {
  const d = doc.data() || {};
  const dtInfo = parseDateValue(d.atualizadoEm || d.dataHora, d.data || d.dataRegistro || d.criadoEm || d.dataCriacao);
  const stations = normalizeStations(d);
  let deltaE = parseNum(d.deltaE ?? d.delta_e);
  if (deltaE === null && stations.length) { const vals = []; stations.forEach(s => { if (s.deltaMaquina !== null) vals.push(s.deltaMaquina); if (s.deltaCasaTinta !== null) vals.push(s.deltaCasaTinta); }); if (vals.length) deltaE = +Math.max(...vals).toFixed(2); }
  const deltaL = parseNum(d.deltaL ?? d.delta_l); const deltaA = parseNum(d.deltaA ?? d.delta_a); const deltaB = parseNum(d.deltaB ?? d.delta_b);
  const tempoSetupMin = parseMinutes(d.acertoMin ?? d.tempoAcerto ?? d.tempoSetup ?? d.setupMin ?? 0);
  const tempoAjusteMin = parseMinutes(d.ajusteMin ?? d.tempoAjuste ?? d.ajuste ?? 0);
  const tempoAcertoTotal = tempoSetupMin + tempoAjusteMin;
  const tempoProducaoMin = parseMinutes(d.tempoProducao ?? d.producaoMin ?? d.tempoImpressao ?? 0);
  const tempoParadoMin = parseMinutes(d.tempoParado ?? d.paradoMin ?? d.tempoParada ?? 0);
  const tempoTotalMin = tempoAcertoTotal + tempoProducaoMin + tempoParadoMin;
  const corFromStations = stations.map(s => s.cor).filter(Boolean).join(', ');
  const loteFromStations = stations.map(s => s.loteTinta).filter(Boolean).join(', ');
  const cor = d.cor || d.nomeCor || corFromStations || 'Não informado';
  const lote = d.lote || d.loteTinta || loteFromStations || '—';
  const operador = d.colorista || d.coloristaNome || d.operador || d.responsavel || 'Não informado';
  const maquina = d.maquina || d.impressora || 'Não informada';
  const op = d.op || d.ordemProducao || 'S/N';
  const cliente = d.cliente || 'Não informado'; const produto = d.produto || 'Não informado';
  const turno = normalizeTurno(d.turno);
  const rawStatus = String(d.status || '').trim().toLowerCase();
  let status = 'pendente'; if (rawStatus === 'aprovado' || rawStatus === 'aprovada') status = 'aprovado'; else if (rawStatus === 'reprovado' || rawStatus === 'reprovada') status = 'reprovado';
  const observacaoLider = d.observacaoLider || d.obsLider || ''; const observacoes = d.observacoes || d.obs || d.ajusteCores || '';
  const analiseInfo = parseDateValue(d.dataAnaliseLider || d.dataAnaliseIso, null);
  const deltaStatus = deltaE === null ? 'sem_medicao' : (deltaE >= DELTA_E_LIMIT ? 'reprovado' : 'aprovado');
  const alerts = [];
  if (deltaE !== null && deltaE >= DELTA_E_LIMIT) alerts.push({ severidade: 'Crítico', msg: `Delta ${deltaE.toFixed(2)} ALTO (limite abaixo de 3) na cor ${cor} (Lote ${lote})` });
  stations.forEach(s => {
    if (s.deltaMaquina !== null && s.deltaMaquina >= DELTA_ESTACAO_LIMIT) alerts.push({ severidade: 'Crítico', msg: `Estação ${s.estacao} (${s.cor || 'Tinta'}) com Delta Máquina ${s.deltaMaquina}` });
    if (s.deltaCasaTinta !== null && s.deltaCasaTinta >= DELTA_ESTACAO_LIMIT) alerts.push({ severidade: 'Crítico', msg: `Estação ${s.estacao} (${s.cor || 'Tinta'}) com Delta Casa ${s.deltaCasaTinta}` });
    if (s.viscosidade !== null && s.viscosidade >= VISC_LIMIT) alerts.push({ severidade: 'Crítico', msg: `Estação ${s.estacao} (${s.cor || 'Tinta'}) Viscosidade ${s.viscosidade}s (>= 30)` });
  });
  if (tempoAcertoTotal > TEMPO_ACERTO_META) alerts.push({ severidade: 'Atenção', msg: `Acerto de cor demorou ${tempoAcertoTotal} min (meta 30 min) na OP ${op}` });
  return { id: doc.id, raw: d, op, cliente, produto, cor, lote, operador, maquina, turno, dataBr: dtInfo.br, dataHoraBr: dtInfo.horaBr || dtInfo.br, dataIso: dtInfo.iso, mesLabel: dtInfo.mesLabel, ts: dtInfo.ts, deltaE, deltaL, deltaA, deltaB, deltaStatus, tempoSetupMin: tempoAcertoTotal, tempoAcertoMin: tempoAcertoTotal, tempoAjusteMin, tempoProducaoMin, tempoParadoMin, tempoTotalMin, status, observacaoLider, observacoes, dataAnaliseBr: analiseInfo.horaBr || analiseInfo.br, stations, alerts, pdfSalvoField: d.pdfSalvo || null };
}
function getFirestoreDb() {
  try { if (typeof db !== 'undefined' && db) return db; } catch (_) {}
  if (window.firebase) { try { if (!firebase.apps.length && typeof firebaseConfig !== 'undefined') firebase.initializeApp(firebaseConfig); if (firebase.apps.length) return firebase.firestore(); } catch (e) { console.error('Erro Firebase:', e); } }
  return null;
}
function iniciarListenersFirestore() {
  const firestore = getFirestoreDb();
  if (!firestore) { showFeedback('Conexão Firebase não encontrada. Verifique ../firebase-config.js', 'warn'); renderApp(); return; }
  if (unsubscribeFichas) unsubscribeFichas(); if (unsubscribePdfs) unsubscribePdfs();
  const processar = (snapshot) => {
    const lista = []; snapshot.forEach(doc => lista.push(normalizeFichaDoc(doc))); lista.sort((a, b) => (b.ts || 0) - (a.ts || 0)); fichas = lista; syncFilterOptions(); renderApp();
    if (!lista.length) showFeedback('Conectado, mas coleção fichas_controle veio vazia. Salve uma ficha nova no Controle.', 'warn');
    else showFeedback(`Conectado! ${lista.length} ficha(s) carregada(s) da coleção fichas_controle.`, 'ok');
  };
  unsubscribeFichas = firestore.collection('fichas_controle').onSnapshot(processar, (err) => { showFeedback('Erro ao ler fichas_controle: ' + esc(err.message), 'error'); });
  unsubscribePdfs = firestore.collection('pdfs').onSnapshot((snapshot) => { const nextMap = {}; snapshot.forEach(doc => { nextMap[doc.id] = doc.data(); }); pdfsMap = nextMap; renderApp(); }, () => {});
}
function syncFilterOptions() {
  const fill = (id, vals, def) => { const el = document.getElementById(id); if (!el) return; const prev = el.value; const clean = [...new Set(vals.filter(Boolean))]; el.innerHTML = `<option value="TODOS">${def}</option>` + clean.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join(''); if (clean.includes(prev)) el.value = prev; };
  fill('filter-operador', fichas.map(f => f.operador), 'Todos os Coloristas'); fill('filter-maquina', fichas.map(f => f.maquina), 'Todas as Máquinas'); fill('filter-mes', fichas.map(f => f.mesLabel), 'Todos os Meses');
}
function getFiltered() {
  const q = (document.getElementById('filter-search')?.value || '').trim().toLowerCase();
  const t = document.getElementById('filter-turno')?.value || 'TODOS'; const op = document.getElementById('filter-operador')?.value || 'TODOS'; const m = document.getElementById('filter-maquina')?.value || 'TODOS'; const st = document.getElementById('filter-status')?.value || 'TODOS'; const mes = document.getElementById('filter-mes')?.value || 'TODOS';
  return fichas.filter(f => {
    if (t !== 'TODOS' && f.turno !== t) return false; if (op !== 'TODOS' && f.operador !== op) return false; if (m !== 'TODOS' && f.maquina !== m) return false; if (st !== 'TODOS' && f.status !== st) return false; if (mes !== 'TODOS' && f.mesLabel !== mes) return false;
    if (q) { const hay = `${f.op} ${f.cliente} ${f.produto} ${f.cor} ${f.lote} ${f.operador} ${f.maquina} ${f.observacaoLider} ${f.observacoes}`.toLowerCase(); if (!hay.includes(q)) return false; }
    return true;
  });
}
function calcularIndicadores(list) {
  const total = list.length; const comDelta = list.filter(f => f.deltaE !== null);
  const deltaBaixo = comDelta.filter(f => f.deltaE < DELTA_E_LIMIT).length; const deltaAlto = comDelta.filter(f => f.deltaE >= DELTA_E_LIMIT).length;
  const pctDeltaOk = comDelta.length ? ((deltaBaixo / comDelta.length) * 100).toFixed(1) : '0.0';
  const mediaDeltaE = comDelta.length ? (comDelta.reduce((s, f) => s + f.deltaE, 0) / comDelta.length).toFixed(2) : '—';
  const tempoOk = list.filter(f => f.tempoAcertoMin <= TEMPO_ACERTO_META).length; const tempoDemorou = list.filter(f => f.tempoAcertoMin > TEMPO_ACERTO_META).length;
  const mediaAcerto = total ? (list.reduce((s, f) => s + f.tempoAcertoMin, 0) / total) : 0;
  const mediaProducao = total ? (list.reduce((s, f) => s + f.tempoProducaoMin, 0) / total) : 0;
  const mediaParado = total ? (list.reduce((s, f) => s + f.tempoParadoMin, 0) / total) : 0;
  const aprovadas = list.filter(f => f.status === 'aprovado' || (f.status === 'pendente' && f.deltaE !== null && f.deltaE < DELTA_E_LIMIT)).length;
  const pctAprovadas = total ? ((aprovadas / total) * 100).toFixed(1) : '0.0';
  const dem = somaDemoradoDeLista(list);
  return { total, aprovadas, pctAprovadas, mediaDeltaE, deltaBaixo, deltaAlto, pctDeltaOk, tempoOk, tempoDemorou, mediaAcerto, mediaProducao, mediaParado, somaDemoradoExcedente: dem.somaExcedente, somaAcertoDemorados: dem.somaAcertoDemorados, qtdDemorados: dem.qtd };
}
function hasSavedPdf(f) { if (pdfsMap[f.id] && pdfsMap[f.id].pdfBase64) return true; if (typeof f.pdfSalvoField === 'string' && f.pdfSalvoField.length > 50) return true; return false; }
function getSavedPdfString(f) { if (pdfsMap[f.id] && pdfsMap[f.id].pdfBase64) return pdfsMap[f.id].pdfBase64; if (typeof f.pdfSalvoField === 'string' && f.pdfSalvoField.length > 50) return f.pdfSalvoField; return null; }
function renderDeltaBadge(f) { if (f.deltaE === null) return '<span class="badge badge-muted">Δ —</span>'; if (f.deltaE >= DELTA_E_LIMIT) return `<span class="badge badge-danger">ALTO · Δ ${f.deltaE.toFixed(2)}</span>`; return `<span class="badge badge-ok">OK · Δ ${f.deltaE.toFixed(2)}</span>`; }
function renderTempoBadge(f) { if (f.tempoAcertoMin > TEMPO_ACERTO_META) return `<span class="badge badge-danger">DEMOROU · ${f.tempoAcertoMin}m</span>`; return `<span class="badge badge-ok">OK · ${f.tempoAcertoMin}m</span>`; }
function renderLeaderStatusBadge(status) { if (status === 'aprovado') return '<span class="badge badge-ok">APROVADO (Líder)</span>'; if (status === 'reprovado') return '<span class="badge badge-danger">REPROVADO (Líder)</span>'; return '<span class="badge badge-warn">PENDENTE</span>'; }
async function excluirFicha(fichaId) {
  if (!confirm('Apagar esta ficha da Performance? Isso apaga também da lista de fichas. A RAT já salva NÃO será apagada.')) return;
  const firestore = getFirestoreDb(); if (!firestore) { showFeedback('Firebase não conectado.', 'error'); return; }
  try { await firestore.collection('fichas_controle').doc(fichaId).delete(); showFeedback('Ficha apagada!', 'ok'); } catch (e) { showFeedback('Erro ao apagar: ' + esc(e.message), 'error'); }
}
// ===== NOVO: IMPRIMIR TODO O PROCESSO COM IMAGEM GRAFICA =====
function svgParaImgDataUrl(svgEl){
  try{
    const xml = new XMLSerializer().serializeToString(svgEl).replace(/currentColor/g,'#0f172a');
    const svg64 = btoa(unescape(encodeURIComponent(xml)));
    return 'data:image/svg+xml;base64,' + svg64;
  }catch(e){ return ''; }
}
function imprimirProcessoCompleto(){
  const list = getFiltered();
  const kpis = calcularIndicadores(list);
  const shifts = ['1º Turno','2º Turno','3º Turno'].map(t=>{ const sub=list.filter(f=>f.turno===t); const dem=somaDemoradoDeLista(sub); return {t, ops:sub.length, dem}; });
  const totalDem = somaDemoradoDeLista(list);
  // Captura os graficos atuais como imagem (se existirem na tela)
  let imgsHtml = '';
  document.querySelectorAll('svg').forEach((svg,i)=>{
    const url = svgParaImgDataUrl(svg);
    if(url) imgsHtml += `<h3>Gráfico ${i+1}</h3><img src="${url}" />`;
  });
  if(!imgsHtml) imgsHtml = '<p>Sem gráficos para exibir neste filtro.</p>';
  const area = document.getElementById('print-processo-area');
  area.innerHTML = `
    <h2>ACETECH Embalagens — Processo Completo</h2>
    <p style="font-size:12px;color:#555;">CASA DE TINTAS E OPERAÇÃO DE IMPRESSÃO • Gerado em ${new Date().toLocaleString('pt-BR')} • Filtro atual aplicado</p>
    <div class="print-kpi">
      <div><b>Total Fichas</b><br>${kpis.total}</div>
      <div><b>Delta Médio</b><br>${kpis.mediaDeltaE}</div>
      <div><b>% Delta OK</b><br>${kpis.pctDeltaOk}%</div>
      <div><b>Tempo Médio Acerto</b><br>${formatMinutes(kpis.mediaAcerto)}</div>
      <div><b>SOMA TOTAL DEMORADO<br>Todos os Turnos</b><br><span style="color:#dc2626;font-size:16px;">${formatMinutes(kpis.somaDemoradoExcedente)} excedente</span><br><small>${kpis.qtdDemorados} fichas demoraram • Soma acertos demorados: ${formatMinutes(kpis.somaAcertoDemorados)}</small></div>
    </div>
    <h3>Soma Total de Tempo Demorado por Turno</h3>
    <table><thead><tr><th>Turno</th><th>Fichas</th><th>Qtd Demorou</th><th>Soma Excedente (acima de 30min)</th><th>Soma Acertos Demorados</th></tr></thead><tbody>
      ${shifts.map(s=>`<tr><td><b>${s.t}</b></td><td>${s.ops}</td><td>${s.dem.qtd}</td><td><b>${formatMinutes(s.dem.somaExcedente)}</b></td><td>${formatMinutes(s.dem.somaAcertoDemorados)}</td></tr>`).join('')}
      <tr><td><b>TOTAL GERAL</b></td><td><b>${list.length}</b></td><td><b>${totalDem.qtd}</b></td><td><b>${formatMinutes(totalDem.somaExcedente)}</b></td><td><b>${formatMinutes(totalDem.somaAcertoDemorados)}</b></td></tr>
    </tbody></table>
    <h3>Gráficos do Processo (imagem)</h3>${imgsHtml}
    <h3>Fichas do Processo</h3>
    <table><thead><tr><th>Data</th><th>Cor</th><th>Lote</th><th>Colorista</th><th>Turno</th><th>Máquina</th><th>Delta</th><th>Acerto</th><th>Status</th></tr></thead><tbody>
    ${list.map(f=>`<tr><td>${esc(f.dataHoraBr)}</td><td>${esc(f.cor)}</td><td>${esc(f.lote)}</td><td>${esc(f.operador)}</td><td>${esc(f.turno)}</td><td>${esc(f.maquina)}</td><td>${f.deltaE!==null?f.deltaE.toFixed(2):'—'}</td><td>${f.tempoAcertoMin}m ${f.tempoAcertoMin>30?'(DEMOROU)':'(OK)'}</td><td>${esc(f.status)}</td></tr>`).join('') || '<tr><td colspan="9">Sem fichas</td></tr>'}
    </tbody></table>
    <p style="font-size:11px;color:#666;text-align:center;margin-top:14px;">Sistema desenvolvido por Henrique Pereira Lima</p>`;
  window.print();
}
function renderApp() {
  const list = getFiltered();
  const ov = document.getElementById('tab-overview'); const tr = document.getElementById('tab-turnos'); const es = document.getElementById('tab-estacoes'); const co = document.getElementById('tab-coloristas'); const me = document.getElementById('tab-mensal');
  if (!ov) return;
  const kpis = calcularIndicadores(list);
  const deltaMediaNum = parseNum(kpis.mediaDeltaE); const deltaMediaCls = deltaMediaNum === null ? '' : (deltaMediaNum >= DELTA_E_LIMIT ? 'text-danger' : 'text-ok');
  ov.innerHTML = `
    <div class="kpi-grid">
      <div class="card"><div class="kpi-title">Total de Fichas</div><div class="kpi-value">${kpis.total}</div><div class="kpi-sub">Tempo real (fichas_controle)</div></div>
      <div class="card"><div class="kpi-title">Delta Médio</div><div class="kpi-value ${deltaMediaCls}">${kpis.mediaDeltaE}</div><div class="kpi-sub">Meta: abaixo de 3 • ${kpis.deltaBaixo} OK / ${kpis.deltaAlto} ALTO</div></div>
      <div class="card"><div class="kpi-title">% Delta OK (abaixo de 3)</div><div class="kpi-value text-ok">${kpis.pctDeltaOk}%</div><div class="kpi-sub">${kpis.deltaBaixo} de ${kpis.deltaBaixo + kpis.deltaAlto} com medição</div></div>
      <div class="card"><div class="kpi-title">Tempo Médio de Acerto</div><div class="kpi-value">${formatMinutes(kpis.mediaAcerto)}</div><div class="kpi-sub">Meta 30 min • ${kpis.tempoOk} OK / ${kpis.tempoDemorou} DEMOROU</div></div>
      <div class="card"><div class="kpi-title">Tempo Médio de Produção</div><div class="kpi-value">${formatMinutes(kpis.mediaProducao)}</div><div class="kpi-sub">Parado médio: ${Math.round(kpis.mediaParado)}m • Aprovadas: ${kpis.pctAprovadas}%</div></div>
      <div class="card" style="border-color:#fdba74;background:#fff7ed;"><div class="kpi-title">SOMA TOTAL DEMORADO — Todos os Turnos Juntos</div><div class="kpi-value text-danger">${formatMinutes(kpis.somaDemoradoExcedente)}</div><div class="kpi-sub">Excedente acima de 30 min • ${kpis.qtdDemorados} fichas demoraram • Soma dos acertos demorados: ${formatMinutes(kpis.somaAcertoDemorados)}</div></div>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;"><strong>Fichas do Controle de Processo (${list.length})</strong><div style="display:flex;gap:6px;flex-wrap:wrap;"><button type="button" class="btn btn-blue" onclick="imprimirProcessoCompleto()">🖨️ IMPRIMIR PROCESSO COMPLETO</button><button type="button" class="btn btn-blue" onclick="baixarBackupDoDia()">💾 BAIXAR BACKUP DO DIA</button></div></div>
      <div class="table-scroll"><table><thead><tr><th>Data</th><th>Cor</th><th>Lote</th><th>Colorista</th><th>Máquina</th><th>Status</th><th>Delta</th><th>Acerto de Cor</th><th>Tempos (Acerto / Prod. / Parado / Total)</th><th>Ações</th></tr></thead>
      <tbody>${list.length ? list.map(f => { const savedPdf = hasSavedPdf(f); return `<tr><td class="mono">${esc(f.dataHoraBr)}<br><small style="color:var(--muted);">OP ${esc(f.op)} · ${esc(f.turno)}</small></td><td><b>${esc(f.cor)}</b><br><small style="color:var(--muted);">${esc(f.cliente)}</small></td><td class="mono">${esc(f.lote)}</td><td>${esc(f.operador)}</td><td>${esc(f.maquina)}</td><td>${renderLeaderStatusBadge(f.status)}</td><td>${renderDeltaBadge(f)}<div class="mono" style="font-size:11px;color:var(--muted);">ΔL: ${f.deltaL !== null ? f.deltaL.toFixed(2) : '—'} | Δa: ${f.deltaA !== null ? f.deltaA.toFixed(2) : '—'} | Δb: ${f.deltaB !== null ? f.deltaB.toFixed(2) : '—'}</div></td><td>${renderTempoBadge(f)}<div style="font-size:11px;color:var(--muted);">Meta 30 min</div></td><td class="mono" style="font-size:11px;">Acerto: <b>${f.tempoAcertoMin}m</b><br>Prod.: <b>${f.tempoProducaoMin}m</b><br>Parado: <b class="${f.tempoParadoMin > 0 ? 'text-warn' : ''}">${f.tempoParadoMin}m</b><br>Total: <b>${formatMinutes(f.tempoTotalMin)}</b></td><td><div class="leader-box"><input type="text" id="obs-lider-${esc(f.id)}" class="leader-input" placeholder="Observação do líder..." value="${esc(f.observacaoLider)}" /><div class="action-row"><button type="button" class="btn btn-green" style="padding:4px 8px;font-size:11px;" onclick="salvarDecisaoLider('${esc(f.id)}', 'aprovado')">APROVAR</button><button type="button" class="btn btn-red" style="padding:4px 8px;font-size:11px;" onclick="salvarDecisaoLider('${esc(f.id)}', 'reprovado')">REPROVAR</button></div><div class="action-row">${savedPdf ? `<button type="button" class="btn btn-amber" style="padding:4px 8px;font-size:11px;" onclick="verPdfFicha('${esc(f.id)}', false)">REVER PDF</button><button type="button" class="btn" style="padding:4px 7px;font-size:11px;" onclick="verPdfFicha('${esc(f.id)}', true)">↻</button>` : `<button type="button" class="btn btn-blue" style="padding:4px 8px;font-size:11px;" onclick="verPdfFicha('${esc(f.id)}', true)">VER PDF</button>`}<button type="button" class="btn" style="padding:4px 8px;font-size:11px;" onclick="baixarPdfFicha('${esc(f.id)}')">BAIXAR PDF</button><button type="button" class="btn btn-red" style="padding:4px 8px;font-size:11px;" onclick="excluirFicha('${esc(f.id)}')">APAGAR</button></div></div></td></tr>`; }).join('') : '<tr><td colspan="10" style="text-align:center;color:var(--muted);padding:24px;">Nenhuma ficha encontrada no Firestore (fichas_controle).</td></tr>'} </tbody></table></div></div>`;
  const buildShiftStats = (src) => ['1º Turno', '2º Turno', '3º Turno'].map(t => {
    const sub = src.filter(f => f.turno === t);
    const avgAcerto = sub.length ? +(sub.reduce((s, f) => s + f.tempoAcertoMin, 0) / sub.length).toFixed(1) : 0;
    const avgProd = sub.length ? +(sub.reduce((s, f) => s + f.tempoProducaoMin, 0) / sub.length).toFixed(1) : 0;
    const avgTotal = sub.length ? +(sub.reduce((s, f) => s + f.tempoTotalMin, 0) / sub.length).toFixed(1) : 0;
    const dVals = sub.map(f => f.deltaE).filter(v => v !== null);
    const deltaAlto = dVals.filter(v => v >= DELTA_E_LIMIT).length; const deltaBaixo = dVals.filter(v => v < DELTA_E_LIMIT).length;
    const tempoDemorou = sub.filter(f => f.tempoAcertoMin > TEMPO_ACERTO_META).length; const tempoOk = sub.filter(f => f.tempoAcertoMin <= TEMPO_ACERTO_META).length;
    const maxDelta = dVals.length ? Math.max(...dVals) : 0; const slow = [...sub].sort((a, b) => b.tempoTotalMin - a.tempoTotalMin)[0];
    const dem = somaDemoradoDeLista(sub);
    return { t, ops: sub.length, avgAcerto, avgProd, avgTotal, deltaAlto, deltaBaixo, tempoDemorou, tempoOk, maxDelta, slow, somaDemoradoExcedente: dem.somaExcedente, somaAcertoDemorados: dem.somaAcertoDemorados, qtdDemorados: dem.qtd };
  });
  const buildOperatorPerf = (src) => {
    const map = new Map(); src.forEach(f => { const k = `${f.turno}|||${f.operador || 'Não informado'}`; if (!map.has(k)) map.set(k, []); map.get(k).push(f); });
    const arr = [...map.entries()].map(([k, sub]) => {
      const [turno, operador] = k.split('|||');
      const avgAcerto = +(sub.reduce((s, f) => s + f.tempoAcertoMin, 0) / sub.length).toFixed(1);
      const avgProd = +(sub.reduce((s, f) => s + f.tempoProducaoMin, 0) / sub.length).toFixed(1);
      const avgTotal = +(sub.reduce((s, f) => s + f.tempoTotalMin, 0) / sub.length).toFixed(1);
      const comDelta = sub.filter(f => f.deltaE !== null); const okDelta = comDelta.filter(f => f.deltaE < DELTA_E_LIMIT).length;
      const conf = comDelta.length ? +((okDelta / comDelta.length) * 100).toFixed(1) : 100;
      return { turno, operador, ops: sub.length, avgSetup: avgAcerto, avgProd, avgTotal, conf };
    });
    const byFastest = [...arr].sort((a, b) => a.avgTotal - b.avgTotal); const fastest = byFastest[0]; const slowest = byFastest.length > 1 ? byFastest[byFastest.length - 1] : null;
    return arr.map(x => ({ ...x, isFastest: Boolean(fastest && fastest.turno === x.turno && fastest.operador === x.operador), isSlowest: Boolean(slowest && slowest.turno === x.turno && slowest.operador === x.operador && !(fastest && fastest.turno === x.turno && fastest.operador === x.operador)) }));
  };
  const renderOperatorSvg = (perfs, chartId) => {
    if (!perfs.length) return '<p style="color:var(--muted);">Sem dados de coloristas.</p>';
    const w = Math.max(560, perfs.length * 95 + 60), h = 215, pL = 38, pB = 50, pT = 30, pH = h - pT - pB;
    const maxM = Math.max(40, ...perfs.map(p => p.avgTotal + 6)); const gW = (w - pL - 20) / perfs.length;
    return `<div class="svg-scroll chart-anim"><svg id="${chartId}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${perfs.map((p, i) => {
      const cx = pL + i * gW + gW / 2, bH = (p.avgTotal / maxM) * pH; const fillCol = p.isFastest ? '#16a34a' : (p.isSlowest ? '#dc2626' : '#1d4ed8');
      return `<rect class="bar-anim" style="animation-delay:${(i*0.12).toFixed(2)}s" x="${cx - 14}" y="${pT + pH - bH}" width="28" height="${Math.max(2, bH)}" rx="2" fill="${fillCol}" />` + (p.isFastest ? `<text x="${cx}" y="14" text-anchor="middle" font-size="9" font-weight="bold" fill="#16a34a">MENOR TEMPO</text>` : '') + (p.isSlowest ? `<text x="${cx}" y="14" text-anchor="middle" font-size="9" font-weight="bold" fill="#dc2626">MAIOR TEMPO</text>` : '') + `<text class="bar-label-anim" x="${cx}" y="${pT + pH - bH - 4}" text-anchor="middle" font-size="10" font-family="monospace" fill="currentColor">${p.avgTotal}m</text>` + `<text x="${cx}" y="${pT + pH + 14}" text-anchor="middle" font-size="10" font-weight="bold" fill="currentColor">${esc(p.operador.slice(0, 13))}</text>` + `<text x="${cx}" y="${pT + pH + 27}" text-anchor="middle" font-size="9" fill="#64748b">${esc(p.turno)} (${p.conf}%)</text>`;
    }).join('')}</svg></div><div class="no-print" style="margin-top:8px;display:flex;justify-content:flex-end;"><button type="button" class="btn btn-blue" onclick="exportStandaloneSvgPng('${chartId}', 'desempenho-turnos-coloristas.png')">Exportar Gráfico (PNG)</button></div>`;
  };
  const renderDeltaSvg = (sh) => {
    const w = 580, h = 200, pL = 38, pB = 45, pT = 24, pH = h - pT - pB;
    const maxD = Math.max(4, ...sh.map(s => s.maxDelta + 0.8)); const limY = pT + pH - (DELTA_E_LIMIT / maxD) * pH; const gW = (w - pL - 20) / sh.length;
    return `<div class="svg-scroll chart-anim"><svg viewBox="0 0 ${w} ${h}">` + sh.map((s, i) => {
      const cx = pL + i * gW + gW / 2, bH = (s.maxDelta / maxD) * pH; const col = s.maxDelta >= DELTA_E_LIMIT ? '#dc2626' : '#16a34a';
      return `<rect class="bar-anim" style="animation-delay:${(i*0.15).toFixed(2)}s" x="${cx - 16}" y="${pT + pH - bH}" width="32" height="${Math.max(2, bH)}" rx="2" fill="${col}" />` + `<text class="bar-label-anim" x="${cx}" y="${pT + pH - bH - 4}" text-anchor="middle" font-size="10" font-family="monospace" font-weight="bold" fill="currentColor">${s.maxDelta.toFixed(2)}</text>` + `<text x="${cx}" y="${pT + pH + 14}" text-anchor="middle" font-size="10" font-weight="bold" fill="currentColor">${esc(s.t)}</text>` + `<text x="${cx}" y="${pT + pH + 27}" text-anchor="middle" font-size="9" fill="#dc2626">${s.deltaAlto} alto(s) / ${s.deltaBaixo} baixo(s)</text>`;
    }).join('') + `<line x1="${pL}" y1="${limY}" x2="${w - 10}" y2="${limY}" stroke="#dc2626" stroke-dasharray="5 3" /><text x="${w - 14}" y="${limY - 4}" text-anchor="end" font-size="9" font-family="monospace" fill="#dc2626">LIMITE Δ &lt; 3.0</text></svg></div>`;
  };
  const shifts = buildShiftStats(list); const perfs = buildOperatorPerf(list);
  const totalDemGeral = somaDemoradoDeLista(list);
  const machines = [...new Set(list.map(f => f.maquina))];
  const machineCards = machines.map(mq => {
    const sub = list.filter(f => f.maquina === mq); const avgProd = (sub.reduce((s, f) => s + f.tempoProducaoMin, 0) / sub.length).toFixed(1);
    const cols = [...new Set(sub.map(f => `${f.operador} (${f.turno})`))].map(k => { const mList = sub.filter(f => `${f.operador} (${f.turno})` === k); return { k, ops: mList.length, acerto: (mList.reduce((s, f) => s + f.tempoAcertoMin, 0) / mList.length).toFixed(1), prod: (mList.reduce((s, f) => s + f.tempoProducaoMin, 0) / mList.length).toFixed(1), parado: (mList.reduce((s, f) => s + f.tempoParadoMin, 0) / mList.length).toFixed(1), tot: (mList.reduce((s, f) => s + f.tempoTotalMin, 0) / mList.length).toFixed(1) }; });
    return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong>${esc(mq)}</strong><span class="mono">Produção Média: <b>${avgProd}m</b></span></div><div class="table-scroll"><table><thead><tr><th>Colorista / Turno</th><th>Fichas</th><th>Acerto Médio</th><th>Prod. Média</th><th>Parado Médio</th><th>Total Médio</th></tr></thead><tbody>${cols.map(c => `<tr><td>${esc(c.k)}</td><td class="mono">${c.ops}</td><td class="mono">${c.acerto}m</td><td class="mono">${c.prod}m</td><td class="mono text-warn">${c.parado}m</td><td class="mono"><b>${c.tot}m</b></td></tr>`).join('')}</tbody></table></div></div>`;
  }).join('');
  tr.innerHTML = `
    <div class="total-demorado-bar"><div><strong>⏱️ SOMA TOTAL DE TEMPO DEMORADO — Todos os Turnos Juntos</strong><div style="font-size:12px;color:var(--muted);">Excedente acima de 30 min no acerto • ${totalDemGeral.qtd} fichas demoraram</div></div><div style="text-align:right;"><b class="text-danger">${formatMinutes(totalDemGeral.somaExcedente)}</b><div style="font-size:11px;color:var(--muted);">Soma acertos demorados: ${formatMinutes(totalDemGeral.somaAcertoDemorados)}</div></div></div>
    <div class="kpi-grid">${shifts.map(s => `<div class="card"><strong>${s.t}</strong><div style="margin-top:8px;">Fichas: <b class="mono">${s.ops}</b> · Acerto Médio: <b class="mono">${s.avgAcerto}m</b> · Prod. Média: <b class="mono">${s.avgProd}m</b></div><div style="margin-top:6px;">Delta: <b class="mono text-ok">${s.deltaBaixo} BAIXO</b> / <b class="mono text-danger">${s.deltaAlto} ALTO</b> (Máx ${s.maxDelta.toFixed(2)})</div><div style="margin-top:6px;">Acerto: <b class="mono text-ok">${s.tempoOk} até 30 min</b> / <b class="mono text-danger">${s.tempoDemorou} demorou</b></div><div class="soma-demorado-line">Soma demorado: <b>${formatMinutes(s.somaDemoradoExcedente)} excedente</b> • ${s.qtdDemorados} fichas • Soma acertos: ${formatMinutes(s.somaAcertoDemorados)}</div><div style="margin-top:6px;color:var(--muted);">Maior tempo total: ${s.slow ? `${esc(s.slow.cor)} · Lote ${esc(s.slow.lote)} (${s.slow.tempoTotalMin}m)` : '—'}</div></div>`).join('')}</div>
    <div class="card"><strong>Coloristas por Turno — Tempo Total Médio</strong>${renderOperatorSvg(perfs, 'svg-turnos-coloristas')}</div>
    <div class="card"><strong>Máximo Delta por Turno (Limite &lt; 3.0)</strong>${renderDeltaSvg(shifts)}</div>${machineCards}`;
  const alertsHtml = list.flatMap(f => f.alerts.map(a => `<div class="alert-card"><strong class="${a.severidade === 'Crítico' ? 'text-danger' : 'text-warn'}">${a.severidade} · ${esc(f.cor)} (Lote ${esc(f.lote)} · ${esc(f.turno)})</strong><div style="margin-top:4px;">${esc(a.msg)}</div></div>`)).join('');
  const deltaRows = list.map(f => `<tr><td class="mono">${esc(f.dataBr)}</td><td>${esc(f.cor)}</td><td class="mono">${esc(f.lote)}</td><td>${esc(f.maquina)}</td><td class="mono">${f.deltaE !== null ? f.deltaE.toFixed(2) : '—'}</td><td class="mono">${f.deltaL !== null ? f.deltaL.toFixed(2) : '—'}</td><td class="mono">${f.deltaA !== null ? f.deltaA.toFixed(2) : '—'}</td><td class="mono">${f.deltaB !== null ? f.deltaB.toFixed(2) : '—'}</td><td>${renderDeltaBadge(f)}</td></tr>`).join('');
  es.innerHTML = `<div class="card"><strong>Alertas Automáticos</strong><div class="alert-grid" style="margin-top:10px;">${alertsHtml || '<div class="text-ok">Nenhum alerta ativo.</div>'}</div></div><div class="card"><strong>Detalhamento de Deltas (Critério Delta &lt; 3.0)</strong><div class="table-scroll" style="margin-top:10px;"><table><thead><tr><th>Data</th><th>Cor</th><th>Lote</th><th>Máquina</th><th>Delta</th><th>Delta L</th><th>Delta a</th><th>Delta b</th><th>Classificação</th></tr></thead><tbody>${deltaRows || '<tr><td colspan="9">Sem medições registradas.</td></tr>'}</tbody></table></div></div>`;
  const cols = [...new Set(list.map(f => f.operador))]; if (!cols.includes(selectedColorista)) selectedColorista = cols[0] || '';
  const cList = list.filter(f => f.operador === selectedColorista); const cKpis = calcularIndicadores(cList);
  co.innerHTML = `<div class="card no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><div style="display:flex;gap:6px;flex-wrap:wrap;">${cols.map(c => `<button type="button" class="btn ${c === selectedColorista ? 'btn-blue' : 'btn-outline'}" onclick="selectedColorista='${esc(c).replace(/'/g, "\\'")}';renderApp()">${esc(c)}</button>`).join('')}</div><button type="button" class="btn btn-blue" onclick="window.print()">Imprimir Relatório do Colorista</button></div><div class="card"><strong>Relatório Individual — ${esc(selectedColorista || 'Nenhum')}</strong><p style="color:var(--muted);">Fichas: ${cKpis.total} · % Delta OK: ${cKpis.pctDeltaOk}% · Média Δ: ${cKpis.mediaDeltaE} · Acerto Médio: ${formatMinutes(cKpis.mediaAcerto)} · ${cKpis.tempoDemorou} vez(es) demorou acima de 30 min · Soma demorado: <b class="text-danger">${formatMinutes(cKpis.somaDemoradoExcedente)}</b></p><div class="table-scroll"><table><thead><tr><th>Data</th><th>Cor</th><th>Lote</th><th>Máquina</th><th>Δ</th><th>Acerto</th><th>Produção</th><th>Parado</th><th>Status</th></tr></thead><tbody>${cList.length ? cList.map(f => `<tr><td class="mono">${esc(f.dataBr)}</td><td>${esc(f.cor)}</td><td class="mono">${esc(f.lote)}</td><td>${esc(f.maquina)}</td><td class="mono">${f.deltaE !== null ? f.deltaE.toFixed(2) : '—'}</td><td class="mono">${f.tempoAcertoMin}m</td><td class="mono">${f.tempoProducaoMin}m</td><td class="mono">${f.tempoParadoMin}m</td><td>${renderLeaderStatusBadge(f.status)}</td></tr>`).join('') : '<tr><td colspan="9">Sem fichas para este colorista.</td></tr>'}</tbody></table></div></div>`;
  const pList = fichas.filter(f => { const iso = f.dataIso || ''; if (periodDateFrom && iso < periodDateFrom) return false; if (periodDateTo && iso > periodDateTo) return false; if (periodTurno !== 'TODOS' && f.turno !== periodTurno) return false; return true; });
  const pShifts = buildShiftStats(pList); const pPerfs = buildOperatorPerf(pList); const pKpis = calcularIndicadores(pList); const pTotalDem = somaDemoradoDeLista(pList);
  me.innerHTML = `
    <div class="card no-print"><div class="period-controls"><div><label>Do dia</label><input type="date" value="${esc(periodDateFrom)}" onchange="periodDateFrom=this.value;renderApp()" /></div><div><label>Até o dia</label><input type="date" value="${esc(periodDateTo)}" onchange="periodDateTo=this.value;renderApp()" /></div><div><label>Turno para Impressão</label><select onchange="periodTurno=this.value;renderApp()"><option value="TODOS" ${periodTurno === 'TODOS' ? 'selected' : ''}>Todos os Turnos</option><option value="1º Turno" ${periodTurno === '1º Turno' ? 'selected' : ''}>1º Turno</option><option value="2º Turno" ${periodTurno === '2º Turno' ? 'selected' : ''}>2º Turno</option><option value="3º Turno" ${periodTurno === '3º Turno' ? 'selected' : ''}>3º Turno</option></select></div><div style="display:flex;align-items:flex-end;"><button type="button" class="btn btn-blue" style="width:100%;justify-content:center;" onclick="imprimirProcessoCompleto()">🖨️ Imprimir Processo Completo</button></div></div></div>
    <div class="total-demorado-bar"><div><strong>⏱️ SOMA TOTAL DEMORADO — Período (Todos os Turnos)</strong><div style="font-size:12px;color:var(--muted);">${pTotalDem.qtd} fichas demoraram no período</div></div><div style="text-align:right;"><b class="text-danger">${formatMinutes(pTotalDem.somaExcedente)}</b><div style="font-size:11px;color:var(--muted);">Soma acertos: ${formatMinutes(pTotalDem.somaAcertoDemorados)}</div></div></div>
    <div class="card"><strong>ACETECH Embalagens — Consolidado por Período (${esc(periodTurno)})</strong>
      <p style="color:var(--muted);">Fichas: ${pKpis.total} · Delta OK: ${pKpis.pctDeltaOk}% (${pKpis.deltaBaixo} baixo / ${pKpis.deltaAlto} alto) · Média Δ: ${pKpis.mediaDeltaE} · Acerto Médio: ${formatMinutes(pKpis.mediaAcerto)} (${pKpis.tempoOk} OK / ${pKpis.tempoDemorou} demorou) · Soma demorado: <b class="text-danger">${formatMinutes(pKpis.somaDemoradoExcedente)}</b> · Prod. Média: ${formatMinutes(pKpis.mediaProducao)} · Período: ${periodDateFrom || 'Início'} até ${periodDateTo || 'Atual'}</p>
      <div style="margin-top:12px;"><strong>Coloristas por Turno — Tempo Total Médio</strong>${renderOperatorSvg(pPerfs, 'svg-periodo-coloristas')}</div>
      <div style="margin-top:16px;"><strong>Máximo Delta por Turno</strong>${renderDeltaSvg(pShifts)}</div>
      <div style="margin-top:16px;"><strong>Resumo por Turno — com Soma Demorado</strong><div class="table-scroll"><table><thead><tr><th>Turno</th><th>Fichas</th><th>Delta Baixo</th><th>Delta Alto</th><th>Acerto até 30 min</th><th>Acerto Demorou</th><th>Acerto Médio</th><th>Soma Demorado (excedente)</th><th>Soma Acertos Demorados</th></tr></thead><tbody>${pShifts.map(s => `<tr><td><b>${s.t}</b></td><td class="mono">${s.ops}</td><td class="mono text-ok">${s.deltaBaixo}</td><td class="mono text-danger">${s.deltaAlto}</td><td class="mono text-ok">${s.tempoOk}</td><td class="mono text-danger">${s.tempoDemorou}</td><td class="mono">${s.avgAcerto}m</td><td class="mono text-danger"><b>${formatMinutes(s.somaDemoradoExcedente)}</b></td><td class="mono">${formatMinutes(s.somaAcertoDemorados)}</td></tr>`).join('')}<tr><td><b>TOTAL GERAL</b></td><td class="mono"><b>${pList.length}</b></td><td colspan="4"></td><td class="mono"><b>${formatMinutes(pKpis.mediaAcerto)}</b></td><td class="mono text-danger"><b>${formatMinutes(pTotalDem.somaExcedente)}</b></td><td class="mono"><b>${formatMinutes(pTotalDem.somaAcertoDemorados)}</b></td></tr></tbody></table></div></div>
      <div style="margin-top:16px;padding-top:10px;border-top:1px solid var(--border);text-align:center;font-size:11px;color:var(--muted);">Sistema desenvolvido por Henrique Pereira Lima</div></div>`;
}
async function salvarDecisaoLider(fichaId, novoStatus) {
  const firestore = getFirestoreDb(); if (!firestore) { showFeedback('Firebase não conectado.', 'error'); return; }
  const inputObs = document.getElementById('obs-lider-' + fichaId); const obsTexto = inputObs ? inputObs.value.trim() : '';
  try { await firestore.collection('fichas_controle').doc(fichaId).update({ status: novoStatus, observacaoLider: obsTexto, dataAnaliseLider: firebase.firestore.FieldValue.serverTimestamp(), dataAnaliseIso: new Date().toISOString() }); showFeedback(`Ficha atualizada para <b>${novoStatus.toUpperCase()}</b>.`, 'ok'); } catch (e) { showFeedback('Erro ao atualizar: ' + esc(e.message), 'error'); }
}
async function obterLogoSeguraParaCanvas() {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  try { const dataUrl = await new Promise((resolve, reject) => { const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => { try { const c = document.createElement('canvas'); c.width = img.naturalWidth || 180; c.height = img.naturalHeight || 60; const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0); resolve(c.toDataURL('image/png')); } catch (err) { reject(err); } }; img.onerror = reject; img.src = ACETECH_LOGO_URL; setTimeout(() => reject(new Error('timeout')), 2500); }); cachedLogoDataUrl = dataUrl; return dataUrl; } catch (_) { return null; }
}
async function gerarESalvarPdf(ficha) {
  const firestore = getFirestoreDb(); if (!window.html2canvas || !window.jspdf || !window.jspdf.jsPDF) throw new Error('jsPDF ou html2canvas não carregaram.');
  showFeedback('Gerando PDF da ficha e salvando no Firestore...', 'info');
  const logoDataUrl = await obterLogoSeguraParaCanvas();
  const obsAtual = document.getElementById('obs-lider-' + ficha.id)?.value.trim() ?? ficha.observacaoLider;
  const sandbox = document.getElementById('pdf-render-sandbox');
  const deltaBadgeHtml = ficha.deltaE === null ? '<span style="padding:4px 10px;border-radius:6px;background:#f1f5f9;color:#475569;font-weight:700;">SEM MEDIÇÃO</span>' : (ficha.deltaE >= DELTA_E_LIMIT ? `<span style="padding:4px 10px;border-radius:6px;background:#fee2e2;color:#991b1b;font-weight:700;">ALTO (Δ ${ficha.deltaE.toFixed(2)} ≥ 3.0)</span>` : `<span style="padding:4px 10px;border-radius:6px;background:#dcfce7;color:#166534;font-weight:700;">OK (Δ ${ficha.deltaE.toFixed(2)} &lt; 3.0)</span>`);
  const statusLiderTexto = ficha.status === 'aprovado' ? '<span style="color:#166534;font-weight:800;">APROVADO</span>' : (ficha.status === 'reprovado' ? '<span style="color:#991b1b;font-weight:800;">REPROVADO</span>' : '<span style="color:#92400e;font-weight:800;">PENDENTE</span>');
  const logoHtml = logoDataUrl ? `<img src="${logoDataUrl}" alt="ACETECH" style="height:54px;width:auto;object-fit:contain;" />` : `<div style="font-size:20px;font-weight:900;color:#0f172a;border:2px solid #0f172a;padding:6px 12px;border-radius:6px;">ACETECH Embalagens</div>`;
  const stationsHtml = ficha.stations.length ? `<h3 style="margin:18px 0 8px;font-size:13px;color:#0f172a;border-bottom:2px solid #1d4ed8;padding-bottom:4px;">ESTAÇÕES / TINTAS</h3><table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="background:#f1f5f9;"><th style="border:1px solid #cbd5e1;padding:6px;">Est.</th><th style="border:1px solid #cbd5e1;padding:6px;">Cor</th><th style="border:1px solid #cbd5e1;padding:6px;">Lote</th><th style="border:1px solid #cbd5e1;padding:6px;">Δ Casa</th><th style="border:1px solid #cbd5e1;padding:6px;">Δ Máquina</th><th style="border:1px solid #cbd5e1;padding:6px;">Viscosidade</th></tr></thead><tbody>${ficha.stations.map(s => `<tr><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${s.estacao}</td><td style="border:1px solid #cbd5e1;padding:5px;">${esc(s.cor || '—')}</td><td style="border:1px solid #cbd5e1;padding:5px;">${esc(s.loteTinta || '—')}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${s.deltaCasaTinta ?? '—'}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${s.deltaMaquina ?? '—'}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${s.viscosidade ?? '—'}</td></tr>`).join('')}</tbody></table>` : '';
  sandbox.innerHTML = `<div style="border:2px solid #0f172a;border-radius:10px;padding:20px;background:#fff;color:#0f172a;"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:16px;"><div style="display:flex;align-items:center;gap:12px;">${logoHtml}<div><div style="font-size:15px;font-weight:900;">ACETECH EMBALAGENS</div><div style="font-size:12px;font-weight:700;color:#1d4ed8;">CASA DE TINTAS E OPERAÇÃO DE IMPRESSÃO</div></div></div><div style="text-align:right;font-size:11px;color:#475569;"><div><b>FICHA DE PERFORMANCE</b></div><div>ID: ${esc(ficha.id)}</div><div>Emitido em: ${new Date().toLocaleString('pt-BR')}</div></div></div><h3 style="margin:0 0 8px;font-size:13px;border-bottom:2px solid #1d4ed8;padding-bottom:4px;">DADOS DA FICHA</h3><table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px;"><tr><td style="border:1px solid #cbd5e1;padding:7px;"><b>Data / Hora:</b> ${esc(ficha.dataHoraBr)}</td><td style="border:1px solid #cbd5e1;padding:7px;"><b>OP:</b> ${esc(ficha.op)} · <b>Turno:</b> ${esc(ficha.turno)}</td></tr><tr><td style="border:1px solid #cbd5e1;padding:7px;"><b>Cor:</b> ${esc(ficha.cor)}</td><td style="border:1px solid #cbd5e1;padding:7px;"><b>Lote:</b> ${esc(ficha.lote)}</td></tr><tr><td style="border:1px solid #cbd5e1;padding:7px;"><b>Colorista:</b> ${esc(ficha.operador)}</td><td style="border:1px solid #cbd5e1;padding:7px;"><b>Máquina:</b> ${esc(ficha.maquina)}</td></tr><tr><td style="border:1px solid #cbd5e1;padding:7px;"><b>Cliente:</b> ${esc(ficha.cliente)}</td><td style="border:1px solid #cbd5e1;padding:7px;"><b>Produto:</b> ${esc(ficha.produto)}</td></tr>${ficha.observacoes ? `<tr><td colspan="2" style="border:1px solid #cbd5e1;padding:7px;"><b>Observações:</b> ${esc(ficha.observacoes)}</td></tr>` : ''}</table><h3 style="margin:0 0 8px;font-size:13px;border-bottom:2px solid #1d4ed8;padding-bottom:4px;">ANÁLISE DE DELTA (META ABAIXO DE 3)</h3><table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px;text-align:center;"><tr style="background:#f1f5f9;"><th style="border:1px solid #cbd5e1;padding:7px;">Delta</th><th style="border:1px solid #cbd5e1;padding:7px;">Delta L</th><th style="border:1px solid #cbd5e1;padding:7px;">Delta a</th><th style="border:1px solid #cbd5e1;padding:7px;">Delta b</th><th style="border:1px solid #cbd5e1;padding:7px;">Resultado</th></tr><tr><td style="border:1px solid #cbd5e1;padding:8px;font-weight:800;">${ficha.deltaE !== null ? ficha.deltaE.toFixed(2) : '—'}</td><td style="border:1px solid #cbd5e1;padding:8px;">${ficha.deltaL !== null ? ficha.deltaL.toFixed(2) : '—'}</td><td style="border:1px solid #cbd5e1;padding:8px;">${ficha.deltaA !== null ? ficha.deltaA.toFixed(2) : '—'}</td><td style="border:1px solid #cbd5e1;padding:8px;">${ficha.deltaB !== null ? ficha.deltaB.toFixed(2) : '—'}</td><td style="border:1px solid #cbd5e1;padding:8px;">${deltaBadgeHtml}</td></tr></table><h3 style="margin:0 0 8px;font-size:13px;border-bottom:2px solid #1d4ed8;padding-bottom:4px;">ANÁLISE DE TEMPOS (META ACERTO 30 MIN)</h3><table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px;text-align:center;"><tr style="background:#f1f5f9;"><th style="border:1px solid #cbd5e1;padding:7px;">Acerto de Cor</th><th style="border:1px solid #cbd5e1;padding:7px;">Produção</th><th style="border:1px solid #cbd5e1;padding:7px;">Parado</th><th style="border:1px solid #cbd5e1;padding:7px;">Total</th></tr><tr><td style="border:1px solid #cbd5e1;padding:8px;">${formatMinutes(ficha.tempoAcertoMin)} ${ficha.tempoAcertoMin > 30 ? '(DEMOROU)' : '(OK)'}</td><td style="border:1px solid #cbd5e1;padding:8px;">${formatMinutes(ficha.tempoProducaoMin)}</td><td style="border:1px solid #cbd5e1;padding:8px;">${formatMinutes(ficha.tempoParadoMin)}</td><td style="border:1px solid #cbd5e1;padding:8px;font-weight:800;">${formatMinutes(ficha.tempoTotalMin)}</td></tr></table>${stationsHtml}<h3 style="margin:18px 0 8px;font-size:13px;border-bottom:2px solid #1d4ed8;padding-bottom:4px;">ANÁLISE DO LÍDER</h3><div style="border:1px solid #cbd5e1;border-radius:6px;padding:12px;background:#f8fafc;font-size:12px;"><div style="margin-bottom:6px;"><b>Status:</b> ${statusLiderTexto} &nbsp;|&nbsp; <b>Data:</b> ${esc(ficha.dataAnaliseBr || '—')}</div><div><b>Observação:</b> ${esc(obsAtual || 'Nenhuma.')}</div></div><div style="margin-top:20px;padding-top:10px;border-top:1px solid #cbd5e1;display:flex;justify-content:space-between;font-size:10px;color:#64748b;"><span>ACETECH Embalagens</span><span>Sistema desenvolvido por Henrique Pereira Lima</span></div></div>`;
  const canvas = await window.html2canvas(sandbox, { scale: 2, useCORS: true, allowTaint: false, backgroundColor: '#ffffff' });
  const imgData = canvas.toDataURL('image/jpeg', 0.86); const { jsPDF } = window.jspdf; const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth(); const pageHeight = pdf.internal.pageSize.getHeight(); const margin = 8; const maxW = pageWidth - margin * 2; const imgH = (canvas.height * maxW) / canvas.width;
  if (imgH <= pageHeight - margin * 2) pdf.addImage(imgData, 'JPEG', margin, margin, maxW, imgH); else { let heightLeft = imgH; let position = margin; pdf.addImage(imgData, 'JPEG', margin, position, maxW, imgH); heightLeft -= (pageHeight - margin * 2); while (heightLeft > 0) { position = heightLeft - imgH + margin; pdf.addPage(); pdf.addImage(imgData, 'JPEG', margin, position, maxW, imgH); heightLeft -= (pageHeight - margin * 2); } }
  const pdfDataUri = pdf.output('datauristring'); sandbox.innerHTML = '';
  if (firestore) { await firestore.collection('pdfs').doc(ficha.id).set({ fichaId: ficha.id, op: ficha.op, cor: ficha.cor, lote: ficha.lote, operador: ficha.operador, colorista: ficha.operador, maquina: ficha.maquina, status: ficha.status, pdfBase64: pdfDataUri, criadoEm: firebase.firestore.FieldValue.serverTimestamp(), criadoEmIso: new Date().toISOString() }); await firestore.collection('fichas_controle').doc(ficha.id).update({ pdfSalvo: true, pdfSalvoEm: firebase.firestore.FieldValue.serverTimestamp() }).catch(() => {}); }
  return pdfDataUri;
}
function pdfDataUriParaBlobUrl(dataUri) { const base64Part = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri; const binStr = atob(base64Part); const bytes = new Uint8Array(binStr.length); for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i); return URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); }
function abrirPdfNoModal(ficha, pdfDataUri) { if (currentPdfBlobUrl) { URL.revokeObjectURL(currentPdfBlobUrl); currentPdfBlobUrl = null; } const blobUrl = pdfDataUriParaBlobUrl(pdfDataUri); currentPdfBlobUrl = blobUrl; const modal = document.getElementById('modal-pdf-viewer'); const title = document.getElementById('pdf-modal-title'); const frame = document.getElementById('pdf-modal-frame'); const dlBtn = document.getElementById('pdf-modal-download-btn'); if (title) title.textContent = `PDF Ficha — ${ficha.cor} (Lote ${ficha.lote} · OP ${ficha.op})`; if (frame) frame.src = blobUrl; if (dlBtn) dlBtn.onclick = () => triggerDownloadPdf(pdfDataUri, `ficha-${ficha.op}-${ficha.lote}.pdf`); if (modal) modal.style.display = 'flex'; }
function fecharModalPdf() { const modal = document.getElementById('modal-pdf-viewer'); const frame = document.getElementById('pdf-modal-frame'); if (frame) frame.src = 'about:blank'; if (modal) modal.style.display = 'none'; if (currentPdfBlobUrl) { URL.revokeObjectURL(currentPdfBlobUrl); currentPdfBlobUrl = null; } }
function triggerDownloadPdf(pdfDataUri, fileName) { const blobUrl = pdfDataUriParaBlobUrl(pdfDataUri); const a = document.createElement('a'); a.href = blobUrl; a.download = fileName.replace(/[^a-zA-Z0-9._-]/g, '_'); document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(() => URL.revokeObjectURL(blobUrl), 2000); }
async function verPdfFicha(fichaId, forcarGerar = false) { const ficha = fichas.find(f => f.id === fichaId); if (!ficha) return; try { let pdfDataUri = !forcarGerar ? getSavedPdfString(ficha) : null; if (!pdfDataUri) { pdfDataUri = await gerarESalvarPdf(ficha); showFeedback('PDF gerado e salvo!', 'ok'); } else showFeedback('PDF salvo carregado.', 'info'); abrirPdfNoModal(ficha, pdfDataUri); } catch (e) { showFeedback('Erro ao abrir/gerar PDF: ' + esc(e.message), 'error'); } }
async function baixarPdfFicha(fichaId) { const ficha = fichas.find(f => f.id === fichaId); if (!ficha) return; try { let pdfDataUri = getSavedPdfString(ficha); if (!pdfDataUri) { pdfDataUri = await gerarESalvarPdf(ficha); showFeedback('PDF gerado, salvo e baixado!', 'ok'); } else showFeedback('Baixando PDF salvo.', 'info'); triggerDownloadPdf(pdfDataUri, `ficha-${ficha.op}-${ficha.lote}.pdf`); } catch (e) { showFeedback('Erro ao baixar PDF: ' + esc(e.message), 'error'); } }
function baixarBackupDoDia() {
  const hojeIso = getTodayIsoLocal(); const fichasDoDia = fichas.filter(f => f.dataIso === hojeIso);
  if (!fichasDoDia.length) { showFeedback(`Nenhuma ficha com data de hoje (${hojeIso.split('-').reverse().join('/')}) para backup.`, 'warn'); return; }
  const payload = { empresa: 'ACETECH Embalagens', modulo: 'Performance', dataBackup: hojeIso, geradoEm: new Date().toISOString(), totalFichas: fichasDoDia.length, indicadores: calcularIndicadores(fichasDoDia), fichas: fichasDoDia.map(f => ({ id: f.id, dataHora: f.dataHoraBr, op: f.op, cliente: f.cliente, produto: f.produto, cor: f.cor, lote: f.lote, colorista: f.operador, maquina: f.maquina, turno: f.turno, status: f.status, observacaoLider: f.observacaoLider, deltas: { delta: f.deltaE, deltaL: f.deltaL, deltaA: f.deltaA, deltaB: f.deltaB }, temposMinutos: { acerto: f.tempoAcertoMin, producao: f.tempoProducaoMin, parado: f.tempoParadoMin, total: f.tempoTotalMin }, estacoes: f.stations, temPdfSalvo: hasSavedPdf(f) })) };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `backup-performance-${hojeIso}.json`; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url); showFeedback(`Backup do dia baixado com ${fichasDoDia.length} ficha(s).`, 'ok');
}
function exportStandaloneSvgPng(svgId, fileName) {
  const svg = document.getElementById(svgId); if (!svg) return; const vb = svg.viewBox.baseVal; const w = vb.width || 620, h = vb.height || 220;
  const xml = new XMLSerializer().serializeToString(svg).replace(/currentColor/g, '#0f172a'); const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }); const url = URL.createObjectURL(blob); const img = new Image();
  img.onload = function () { const c = document.createElement('canvas'); c.width = (w + 40) * 2; c.height = (h + 70) * 2; const ctx = c.getContext('2d'); ctx.scale(2, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w + 40, h + 70); ctx.fillStyle = '#0f172a'; ctx.font = 'bold 13px Arial'; ctx.fillText('CASA DE TINTAS - ACETECH Embalagens', 20, 22); ctx.drawImage(img, 20, 34, w, h); ctx.fillStyle = '#64748b'; ctx.font = '10px Arial'; ctx.fillText('Sistema desenvolvido por Henrique Pereira Lima', 20, h + 56); URL.revokeObjectURL(url); const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = fileName; document.body.appendChild(a); a.click(); document.body.removeChild(a); }; img.src = url;
}
iniciarListenersFirestore();
renderApp();
