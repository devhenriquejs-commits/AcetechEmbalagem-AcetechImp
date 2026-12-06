// AceTech Embalagens — FR-032 Rev.09 · Planilha desenvolvida por Henrique Pereira Lima
const PAGE_TITLE = 'ACETECH EMBALAGENS — Controle de Processo e Inspeção - Impressão';
const REPORT_RECIPIENT = 'devhenrique.js@gmail.com';
const REPORT_SUBJECT = 'ALTERAÇÃO NOS LOTES DE TINTAS - CONTROLE DE PROCESSO ACETECH IMPRESÃO';
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyOHYLsnsXLtG-L2OWMGI2WDQNOcJJKc8S2IuQRSTr3rxcJ5MX-wupLU846lSmI79ustw/exec';
let operatorEmail = localStorage.getItem('acetech_operator_email') || '';
const BASE_CATALOG = [
  { "id": "lm-am-bz", "category": "COR ANJO LM", "name": "AM-BZ", "lot": "202922-10", "supplier": "Anjo LM", "swatchHex": "#FACC15" },
  { "id": "lm-az-ft", "category": "COR ANJO LM", "name": "AZ-FT", "lot": "202922-11", "supplier": "Anjo LM", "swatchHex": "#1D4ED8" },
  { "id": "lm-laca", "category": "COR ANJO LM", "name": "LACA", "lot": "202922-12", "supplier": "Anjo LM", "swatchHex": "#E11D48" },
  { "id": "lm-rubi", "category": "COR ANJO LM", "name": "RUBI", "lot": "202922-13", "supplier": "Anjo LM", "swatchHex": "#9F1239" },
  { "id": "lm-prata", "category": "COR ANJO LM", "name": "PRATA", "lot": "202276-03", "supplier": "Anjo LM", "swatchHex": "#94A3B8" },
  { "id": "lm-rosa", "category": "COR ANJO LM", "name": "ROSA", "lot": "202922-14", "supplier": "Anjo LM", "swatchHex": "#F472B6" },
  { "id": "lm-verde", "category": "COR ANJO LM", "name": "VERDE", "lot": "202718-20", "supplier": "Anjo LM", "swatchHex": "#16A34A" },
  { "id": "lm-violet", "category": "COR ANJO LM", "name": "VIOLET", "lot": "202718-18", "supplier": "Anjo LM", "swatchHex": "#7C3AED" },
  { "id": "lm-preto", "category": "COR ANJO LM", "name": "PRETO", "lot": "202922-05", "supplier": "Anjo LM", "swatchHex": "#0F172A" },
  { "id": "lm-branco", "category": "COR ANJO LM", "name": "BRANCO", "lot": "202922-03", "supplier": "Anjo LM", "swatchHex": "#F8FAFC" },
  { "id": "lm-base-corte", "category": "COR ANJO LM", "name": "Base de corte", "lot": "202922-04", "supplier": "Anjo LM", "swatchHex": "#E2E8F0" },
  { "id": "inx-branco", "category": "COR ANJO LM", "name": "BRANCO INX", "lot": "3464007", "supplier": "INX", "swatchHex": "#F1F5F9" },
  { "id": "gl-am-bz", "category": "COR ANJO GL", "name": "AM-BZ", "lot": "197502-02", "supplier": "Anjo GL", "swatchHex": "#FACC15" },
  { "id": "gl-az-ft", "category": "COR ANJO GL", "name": "AZ-FT", "lot": "197502-01", "supplier": "Anjo GL", "swatchHex": "#1D4ED8" },
  { "id": "gl-laca", "category": "COR ANJO GL", "name": "LACA", "lot": "199136-06", "supplier": "Anjo GL", "swatchHex": "#E11D48" },
  { "id": "gl-rubi", "category": "COR ANJO GL", "name": "RUBI", "lot": "195185-06", "supplier": "Anjo GL", "swatchHex": "#9F1239" },
  { "id": "gl-branco", "category": "COR ANJO GL", "name": "BRANCO", "lot": "197272-0", "supplier": "Anjo GL", "swatchHex": "#F8FAFC" },
  { "id": "gl-base", "category": "COR ANJO GL", "name": "Base", "lot": "198851-07", "supplier": "Anjo GL", "swatchHex": "#E2E8F0" },
  { "id": "gl-preto-ch", "category": "COR ANJO GL", "name": "PRETO CH", "lot": "197718-03", "supplier": "Anjo GL", "swatchHex": "#0F172A" },
  { "id": "cromia-lm-am", "category": "CROMIAS ANJO LM", "name": "AM", "lot": "202922-08", "supplier": "Anjo LM", "swatchHex": "#FDE047" },
  { "id": "cromia-lm-cyan", "category": "CROMIAS ANJO LM", "name": "CYAN", "lot": "202922-09", "supplier": "Anjo LM", "swatchHex": "#06B6D4" },
  { "id": "cromia-lm-mag", "category": "CROMIAS ANJO LM", "name": "MAG", "lot": "202718-15", "supplier": "Anjo LM", "swatchHex": "#EC4899" },
  { "id": "cromia-lm-preto", "category": "CROMIAS ANJO LM", "name": "PRETO", "lot": "202718-16", "supplier": "Anjo LM", "swatchHex": "#0F172A" },
  { "id": "cromia-gl-am", "category": "CROMIAS ANJO GL", "name": "AM", "lot": "202276-02", "supplier": "Anjo GL", "swatchHex": "#FDE047" },
  { "id": "cromia-gl-cyan", "category": "CROMIAS ANJO GL", "name": "CYAN", "lot": "202276-05", "supplier": "Anjo GL", "swatchHex": "#06B6D4" },
  { "id": "cromia-gl-mag", "category": "CROMIAS ANJO GL", "name": "MAG", "lot": "198251-05", "supplier": "Anjo GL", "swatchHex": "#EC4899" },
  { "id": "cromia-gl-preto", "category": "CROMIAS ANJO GL", "name": "PRETO", "lot": "202922-07", "supplier": "Anjo GL", "swatchHex": "#0F172A" },
  { "id": "wk-am-cromia", "category": "WIKOFF", "name": "AM CROMIA", "lot": "75914-26", "supplier": "Wikoff", "swatchHex": "#FDE047" },
  { "id": "wk-mg", "category": "WIKOFF", "name": "MG", "lot": "75792-26", "supplier": "Wikoff", "swatchHex": "#EC4899" },
  { "id": "wk-cyan", "category": "WIKOFF", "name": "CYAN", "lot": "76259-26", "supplier": "Wikoff", "swatchHex": "#06B6D4" },
  { "id": "wk-pt", "category": "WIKOFF", "name": "PT", "lot": "74200-26", "supplier": "Wikoff", "swatchHex": "#0F172A" },
  { "id": "wk-laca", "category": "WIKOFF", "name": "LACA", "lot": "75008-26", "supplier": "Wikoff", "swatchHex": "#E11D48" },
  { "id": "wk-vio", "category": "WIKOFF", "name": "VIO", "lot": "75562-26", "supplier": "Wikoff", "swatchHex": "#7C3AED" },
  { "id": "wk-am-rt", "category": "WIKOFF", "name": "AM RT", "lot": "75793-26", "supplier": "Wikoff", "swatchHex": "#F59E0B" },
  { "id": "wk-branco", "category": "WIKOFF", "name": "Branco", "lot": "75941-26", "supplier": "Wikoff", "swatchHex": "#F8FAFC" },
  { "id": "wk-verniz", "category": "WIKOFF", "name": "Verniz", "lot": "75791-26", "supplier": "Wikoff", "swatchHex": "#CBD5E1" }
];
const DRYING_OPTIONS = ["1s","2s","3s","4s","5s","6s","7s","8s","9s","10s","11s","12s","13s","14s","15s","16s","17s","18s","19s","20s","21s","22s","23s","24s","25s","26s","27s","28s","29s","30s","31s","32s","33s","34s","35s","36s","37s","38s","39s","40s","41s","42s","43s","44s","45s","46s","47s","48s","49s","50s","51s","52s","53s","54s","55s","56s","57s","58s","59s","1 min","1 min 05s","1 min 10s","1 min 15s","1 min 20s","1 min 25s","1 min 30s","1 min 35s","1 min 40s","1 min 45s","1 min 50s","1 min 55s","2 min","2 min 05s","2 min 10s","2 min 15s","2 min 20s","2 min 25s","2 min 30s","2 min 35s","2 min 40s","2 min 45s","2 min 50s","2 min 55s","3 min","3 min 05s","3 min 10s","3 min 15s","3 min 20s","3 min 25s","3 min 30s","3 min 35s","3 min 40s","3 min 45s","3 min 50s","3 min 55s","4 min"];
const BOB_COLUMNS = [
  { "key": "novo", "title": "NOVO - GMG/AMOSTRA", "subtitle": "REPETIÇÃO - CARTELA", "footerLabel": "Líder/Operador" },
  { "key": "bob1", "title": "BOB 1", "subtitle": "", "footerLabel": "Operador" },
  { "key": "bob2", "title": "BOB 2", "subtitle": "", "footerLabel": "Operador" },
  { "key": "bob3", "title": "BOB 3", "subtitle": "", "footerLabel": "Operador" },
  { "key": "bob4", "title": "BOB 4", "subtitle": "", "footerLabel": "Operador" },
  { "key": "bob5", "title": "BOB 5", "subtitle": "", "footerLabel": "Operador" },
  { "key": "bob6", "title": "BOB 6", "subtitle": "", "footerLabel": "Operador" },
  { "key": "bob7", "title": "BOB 7", "subtitle": "", "footerLabel": "Operador" }
];
const INSPECTION_ROWS = [
  { "key": "lado_tratamento", "num": "1", "item": "Lado Tratamento", "method": "Caneta", "frequency": "Todas as bobinas", "type": "pair", "pairOptions": ["INT","EXT"] },
  { "key": "lado_reserva", "num": "2", "item": "Conferir lado Reserva", "method": "Passar caneta largura total", "frequency": "Todas as bobinas", "type": "pair", "pairOptions": ["DIR","ESQ"], "subbandPairBefore": ["DIR","ESQ"] },
  { "key": "largura_filme", "num": "3", "item": "Largura do Filme", "method": "Trena", "frequency": "Todas as bobinas", "type": "text", "dividerBefore": "VALOR ENCONTRADO" },
  { "key": "espessura", "num": "4", "item": "Espessura", "method": "Espessimetro", "frequency": "BOPP/PET", "type": "text" },
  { "key": "passo", "num": "4", "item": "Passo", "method": "Trena", "frequency": "Todas as bobinas", "type": "text" },
  { "key": "aferir_amostra", "num": "5", "item": "Aferir amostra conforme a print", "method": "Trena", "frequency": "Todas as bobinas", "type": "text" },
  { "key": "fotocelula", "num": "6", "item": "Fotocélula", "method": "Lado/Visual", "frequency": "Primeira bobina", "type": "pair", "pairOptions": ["OK","NOK"], "subbandPairBefore": ["OK","NOK"] },
  { "key": "codigo_barras", "num": "7", "item": "Código de barras", "method": "Leitor de barras", "frequency": "Todas as bobinas", "type": "pair", "pairOptions": ["OK","NOK"] },
  { "key": "riscos_vinco", "num": "8", "item": "Riscos / Vinco", "method": "Visual", "frequency": "Todas as bobinas", "type": "pair", "pairOptions": ["OK","NOK"] },
  { "key": "texto_pressao", "num": "9", "item": "Texto (pressão)", "method": "Visual", "frequency": "Todas as bobinas", "type": "pair", "pairOptions": ["OK","NOK"] },
  { "key": "encaixe_cores", "num": "10", "item": "Encaixe das cores", "method": "Visual", "frequency": "Todas as bobinas", "type": "pair", "pairOptions": ["OK","NOK"] },
  { "key": "teste_adesao", "num": "11", "item": "Teste de Adesão Imp. Externa", "method": "Fita 3m", "frequency": "Todas as bobinas", "type": "pair", "pairOptions": ["OK","NOK"] },
  { "key": "teste_atrito", "num": "12", "item": "Teste de Atrito", "method": "Dorso unha", "frequency": "Todas as bobinas", "type": "pair", "pairOptions": ["OK","NOK"] }
];
(function initIntro() {
  const overlay = document.getElementById('intro-overlay');
  if (!overlay) return;
  try { if (sessionStorage.getItem('acetech_intro_seen') === 'true') { overlay.style.display = 'none'; overlay.style.pointerEvents = 'none'; return; } } catch (_) {}
  const canvas = document.getElementById('intro-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let w = window.innerWidth, h = window.innerHeight;
  const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
  resize(); window.addEventListener('resize', resize);
  const colors = ['rgba(0,180,230,0.6)', 'rgba(230,0,126,0.6)', 'rgba(255,214,0,0.6)', 'rgba(20,24,36,0.8)'];
  const blobs = Array.from({ length: 8 }, (_, i) => ({ x: w/2, y: h/2, r: Math.min(w,h)*0.2, c: colors[i%4], a: i*0.9 }));
  let t = 0;
  function loop() {
    if (overlay.style.display === 'none') return;
    t += 0.015; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(4,4,7,0.22)'; ctx.fillRect(0,0,w,h); ctx.globalCompositeOperation = 'screen';
    blobs.forEach((b,i) => { const bx = w/2 + Math.cos(t*(i%2?1:-1)+b.a)*w*0.16; const by = h/2 + Math.sin(t*1.2+b.a)*h*0.14; const g = ctx.createRadialGradient(bx,by,10,bx,by,b.r); g.addColorStop(0,b.c); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(bx,by,b.r,0,Math.PI*2); ctx.fill(); });
    requestAnimationFrame(loop);
  } loop();
})();
function enterApp() { try { sessionStorage.setItem('acetech_intro_seen','true'); } catch(_){} const o=document.getElementById('intro-overlay'); if(o){ o.style.display='none'; o.style.pointerEvents='none'; } }
document.addEventListener('contextmenu', (e) => { const tag=e.target&&e.target.tagName; if(!['INPUT','TEXTAREA','SELECT'].includes(tag)) e.preventDefault(); });
document.addEventListener('keydown', (e) => { const tag=e.target&&e.target.tagName; const editable=['INPUT','TEXTAREA','SELECT'].includes(tag); if(e.key==='F12' || ((e.ctrlKey||e.metaKey)&&e.shiftKey&&['I','J','C','K'].includes(e.key.toUpperCase())) || ((e.ctrlKey||e.metaKey)&&['u','s'].includes(e.key.toLowerCase())) || ((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='c'&&!editable)) e.preventDefault(); });
function escAttr(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
let activeStation = 1;
let selectedCategory = 'TODAS';
let lotEditMode = false;
let addInkMode = false;
let draftLots = {};
let lotOverrides = {};
let customInks = [];
try { lotOverrides = JSON.parse(localStorage.getItem('acetech_lot_overrides_v1') || '{}'); customInks = JSON.parse(localStorage.getItem('acetech_custom_inks_v1') || '[]'); } catch(_) { lotOverrides={}; customInks=[]; }
let pendingReportChanges = null;
let pendingNewInkObj = null;
let impressaoTipo = '';
let recursoUtilizado = '';
const bobHoras = {}; const bobDatas = {};
const inspectionValues = {};
const processExtras = { tamborCentral: '', entreCores: '', finalTemp: '', calandra: '', camisa: '', veloc: '' };
const CATEGORY_FILTERS = [{key:'TODAS',label:'Todas'},{key:'COR ANJO LM',label:'Anjo LM'},{key:'COR ANJO GL',label:'Anjo GL'},{key:'CROMIAS ANJO LM',label:'Cromia LM'},{key:'CROMIAS ANJO GL',label:'Cromia GL'},{key:'WIKOFF',label:'Wikoff'},{key:'INX',label:'INX'}];
function getCatalog() { return [...BASE_CATALOG, ...customInks].map((item) => ({ ...item, lot: lotOverrides[item.id] !== undefined ? lotOverrides[item.id] : item.lot })); }
function createEmptyStation(n) {
  return { n, cor: '', fornecedor: '', inks: [], delta: '', deltaMaquina: '', visc: '', sec: '', repVisc1: '', repSec1: '', repVisc2: '', repSec2: '', anilox: '', duplaFace: '' };
}
const stations = Array.from({length:8}, (_,i) => createEmptyStation(i+1));
document.getElementById('data').value = new Date().toISOString().slice(0,10);
function getPdfTitle() { const clean=(s)=>(s||'').trim().replace(/[\\/:*?"<>|]/g,'-').replace(/\s+/g,'_'); const dt=(document.getElementById('data').value||'').split('-').reverse().join('-'); const parts=[clean(document.getElementById('cliente').value),clean(document.getElementById('produto').value),dt].filter(Boolean); return parts.length?parts.join('_'):'AceTech_Embalagens_FR032'; }
function renderGmailBox() {
  const box = document.getElementById('gmail-box'); if(!box) return;
  box.innerHTML =
    '<div style="font-weight:700;margin-bottom:4px;">Quem está alterando os lotes?</div>' +
    '<p style="margin:0 0 6px;font-size:10.5px;color:#475569;">Digite seu e-mail. Ao salvar, <b>1 e-mail só</b> vai para <b>'+REPORT_RECIPIENT+'</b> com todas as alterações.</p>' +
    '<input id="operator-email-input" value="'+escAttr(operatorEmail)+'" placeholder="ex: joao@acetech.com" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:4px;" oninput="operatorEmail=this.value; localStorage.setItem(\'acetech_operator_email\', this.value);" />' +
    '<div style="font-size:10px;color:#16a34a;margin-top:4px;">✅ Sem login do Google. Sem erro de GOOGLE_CLIENT_ID.</div>';
}
function requireGmailConnected() {
  if(!operatorEmail || !operatorEmail.includes('@')){ alert('Digite seu e-mail antes de alterar os lotes.'); renderGmailBox(); return false; }
  return true;
}
function connectGmail(){ renderGmailBox(); }
function disconnectGmail(){}
function encodeBase64Utf8(str){ const bytes=new TextEncoder().encode(str); let binary=''; for(let i=0;i<bytes.length;i++) binary+=String.fromCharCode(bytes[i]); return btoa(binary); }
function selectMaquina(val) {
  const sel = document.getElementById('maquina');
  if (sel) sel.value = val;
  syncAll();
}
function updateImpressaoButtons() {
  const intBtn = document.getElementById('btn-imp-int');
  const extBtn = document.getElementById('btn-imp-ext');
  if (intBtn) intBtn.textContent = 'INTERNA ' + (impressaoTipo === 'INTERNA' ? '[X]' : '[ ]');
  if (extBtn) extBtn.textContent = 'EXTERNA ' + (impressaoTipo === 'EXTERNA' ? '[X]' : '[ ]');
}
function toggleImpressao(tipo) {
  impressaoTipo = impressaoTipo === tipo ? '' : tipo;
  updateImpressaoButtons();
  saveState();
}
function toggleRecurso(val) {
  recursoUtilizado = recursoUtilizado === val ? '' : val;
  const simBtn = document.getElementById('btn-rec-sim');
  const naoBtn = document.getElementById('btn-rec-nao');
  if (simBtn) simBtn.textContent = (recursoUtilizado === 'SIM' ? '[X] ' : '[ ] ') + 'SIM';
  if (naoBtn) naoBtn.textContent = (recursoUtilizado === 'NAO' ? '[X] ' : '[ ] ') + 'NÃO';
  saveState();
}
function toggleLotEditMode() {
  if (!lotEditMode) {
    if (!requireGmailConnected()) return;
    draftLots = {};
    getCatalog().forEach((item) => { draftLots[item.id] = item.lot; });
    addInkMode = false;
    document.getElementById('add-ink-bar').style.display = 'none';
    lotEditMode = true;
  } else {
    saveAllLotEdits();
    return;
  }
  updateLotEditUI();
  renderCatalog();
}
function cancelLotEditMode() { lotEditMode = false; draftLots = {}; updateLotEditUI(); renderCatalog(); }
function saveAllLotEdits() {
  if (!requireGmailConnected()) return;
  const catalog = getCatalog();
  const changes = [];
  catalog.forEach((item) => {
    if (draftLots[item.id] !== undefined && draftLots[item.id].trim() !== item.lot) {
      changes.push({ id: item.id, name: item.name, category: item.category, supplier: item.supplier, oldLot: item.lot, newLot: draftLots[item.id].trim(), isNew: false });
    }
  });
  if (changes.length === 0) { cancelLotEditMode(); return; }
  pendingNewInkObj = null;
  openLotConfirmModal(changes);
}
function toggleAddInkForm() {
  if (!addInkMode && !requireGmailConnected()) return;
  addInkMode = !addInkMode;
  const bar = document.getElementById('add-ink-bar');
  if (!addInkMode) { bar.style.display = 'none'; return; }
  lotEditMode = false; updateLotEditUI();
  bar.style.display = 'block';
  bar.innerHTML =
    '<div><b>Adicionar Nova Tinta e Lote</b></div>' +
    '<div style="display:grid;gap:5px;margin-top:6px;">' +
    '<select id="new-ink-cat"><option value="COR ANJO LM">COR ANJO LM</option><option value="COR ANJO GL">COR ANJO GL</option><option value="CROMIAS ANJO LM">CROMIAS ANJO LM</option><option value="CROMIAS ANJO GL">CROMIAS ANJO GL</option><option value="WIKOFF">WIKOFF</option></select>' +
    '<input id="new-ink-name" placeholder="Nome da Tinta (ex: AZUL ROYAL)" />' +
    '<input id="new-ink-sup" placeholder="Fornecedor (ex: Anjo LM)" />' +
    '<input id="new-ink-lot" placeholder="Número do Lote" />' +
    '<div style="display:flex;gap:6px;"><button type="button" class="btn btn-outline" style="flex:1;" onclick="toggleAddInkForm()">Cancelar</button><button type="button" class="btn btn-blue" style="flex:1;" onclick="saveNewInk()">Adicionar e Enviar</button></div></div>';
}
function saveNewInk() {
  if (!requireGmailConnected()) return;
  const category = document.getElementById('new-ink-cat').value;
  const name = (document.getElementById('new-ink-name').value || '').trim();
  const supplier = (document.getElementById('new-ink-sup').value || '').trim();
  const lot = (document.getElementById('new-ink-lot').value || '').trim();
  if (!name || !supplier || !lot) return;
  const newItem = { id: 'custom-' + Date.now(), category, name, lot, supplier, swatchHex: '#64748B' };
  pendingNewInkObj = newItem;
  openLotConfirmModal([{ id: newItem.id, name, category, supplier, oldLot: '', newLot: lot, isNew: true }]);
}
function openLotConfirmModal(changes) {
  pendingReportChanges = changes;
  const nowStr = new Date().toLocaleString('pt-BR');
  const details = document.getElementById('lot-confirm-details');
  details.innerHTML =
    '<div style="background:#f8fafc;border:1px solid #cbd5e1;padding:8px;border-radius:4px;margin-bottom:8px;font-size:11px;">' +
    '<div><b>De (Operador):</b> ' + escAttr(operatorEmail) + '</div>' +
    '<div><b>Para:</b> ' + REPORT_RECIPIENT + '</div>' +
    '<div><b>Assunto:</b> ' + REPORT_SUBJECT + '</div>' +
    '<div><b>Data / Hora:</b> ' + nowStr + '</div>' +
    '<div><b>Total de alterações:</b> ' + changes.length + ' — será enviado <b>1 e-mail só</b></div>' +
    '</div>' +
    '<div style="max-height:200px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:4px;padding:6px;font-size:11px;">' +
    changes.map((c) => c.isNew
      ? '<div style="padding:4px 0;border-bottom:1px solid #f1f5f9;"><b>[NOVA TINTA]</b> ' + escAttr(c.name) + ' (' + escAttr(c.category) + ' · ' + escAttr(c.supplier) + ') → Lote: <b>' + escAttr(c.newLot) + '</b></div>'
      : '<div style="padding:4px 0;border-bottom:1px solid #f1f5f9;"><b>[ALTERAÇÃO]</b> ' + escAttr(c.name) + ' (' + escAttr(c.category) + ' · ' + escAttr(c.supplier) + '): ' + escAttr(c.oldLot) + ' → <b>' + escAttr(c.newLot) + '</b></div>'
    ).join('') +
    '</div>' +
    '<div id="lot-confirm-error" style="display:none;margin-top:8px;padding:6px;background:#fef2f2;border:1px solid #fca5a5;color:#b91c1c;border-radius:4px;font-size:11px;"></div>';
  document.getElementById('lot-confirm-modal').style.display = 'flex';
}
function closeLotConfirmModal() { document.getElementById('lot-confirm-modal').style.display = 'none'; pendingReportChanges = null; pendingNewInkObj = null; }
async function confirmAndSendGmail() {
  if (!pendingReportChanges) return;
  const btn = document.getElementById('confirm-send-gmail-btn');
  const errEl = document.getElementById('lot-confirm-error');
  btn.disabled = true; btn.textContent = 'Salvando e enviando...';
  if (errEl) errEl.style.display = 'none';
  const nowStr = new Date().toLocaleString('pt-BR');
  try {
    if (pendingNewInkObj) {
      customInks.push(pendingNewInkObj);
      localStorage.setItem('acetech_custom_inks_v1', JSON.stringify(customInks));
      addInkMode = false; document.getElementById('add-ink-bar').style.display = 'none';
    } else {
      pendingReportChanges.forEach((c) => { lotOverrides[c.id] = c.newLot; });
      localStorage.setItem('acetech_lot_overrides_v1', JSON.stringify(lotOverrides));
      stations.forEach((st) => st.inks.forEach((ink) => { if (lotOverrides[ink.id] !== undefined) ink.lot = lotOverrides[ink.id]; }));
      lotEditMode = false; draftLots = {}; updateLotEditUI();
    }
    if (APPS_SCRIPT_URL && APPS_SCRIPT_URL.startsWith('http')) {
      await fetch(APPS_SCRIPT_URL, {
        method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: REPORT_RECIPIENT, subject: REPORT_SUBJECT, operator: operatorEmail, date: nowStr, changes: pendingReportChanges })
      });
    }
    const banner = document.getElementById('report-success-banner');
    if (banner) {
      banner.style.display = 'block';
      banner.innerHTML = '<div><b>✅ Salvo! Relatório enviado para ' + REPORT_RECIPIENT + '!</b> (' + nowStr + ' - ' + pendingReportChanges.length + ' alterações em 1 e-mail)</div>';
    }
    closeLotConfirmModal(); renderAll();
  } catch (err) {
    if (errEl) { errEl.textContent = 'Salvo no computador, mas o e-mail falhou. Verifique o link do Apps Script.'; errEl.style.display = 'block'; }
  } finally { btn.disabled = false; btn.textContent = 'Confirmar e Enviar para devhenrique.js@gmail.com'; }
}
function updateLotEditUI() {
  const btn = document.getElementById('edit-lots-btn');
  const bar = document.getElementById('lot-bulk-bar');
  btn.textContent = lotEditMode ? 'Salvar Lotes' : 'Alterar Lotes';
  btn.classList.toggle('btn-blue', lotEditMode); btn.classList.toggle('btn-outline', !lotEditMode);
  if (lotEditMode) {
    bar.style.display = 'block';
    bar.innerHTML = '<div><b>Edição em lote</b> — Altere os números que precisar e clique em Salvar Lotes (1 vez só).</div>' +
      '<div style="display:flex;gap:6px;margin-top:6px;"><button type="button" class="btn btn-outline" style="flex:1;" onclick="cancelLotEditMode()">Cancelar</button><button type="button" class="btn btn-blue" style="flex:1;" onclick="saveAllLotEdits()">Salvar Lotes</button></div>';
  } else { bar.style.display = 'none'; }
}
function loadExternalScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-ext-src="' + src + '"]');
    if (existing) {
      if (existing.dataset.loaded === 'true') { resolve(); return; }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Falha ao carregar ' + src)), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.dataset.extSrc = src;
    s.onload = () => { s.dataset.loaded = 'true'; resolve(); };
    s.onerror = () => reject(new Error('Falha ao carregar ' + src));
    document.head.appendChild(s);
  });
}
function syncAll() {
  const maqEl = document.getElementById('maquina');
  let maq = maqEl ? maqEl.value : 'Comexi 01 Grandes Formatos';
  if (maq !== 'Comexi 01 Grandes Formatos' && maq !== 'Comexi 02 Imp') {
    maq = 'Comexi 01 Grandes Formatos';
    if (maqEl) maqEl.value = maq;
  }
  const op = document.getElementById('op').value || '________';
  const turno = document.getElementById('turno').value;
  const data = document.getElementById('data').value || '';
  const dataBr = data ? data.split('-').reverse().join('/') : '__/__/____';
  document.getElementById('head-summary').textContent = maq + ' · OP ' + op + ' · ' + turno + ' · ' + dataBr;
  document.getElementById('v-op').textContent = op;
  document.getElementById('v-cliente').textContent = document.getElementById('cliente').value;
  document.getElementById('v-produto').textContent = document.getElementById('produto').value;

  const isGF = maq === 'Comexi 01 Grandes Formatos';
  const is02 = maq === 'Comexi 02 Imp';

  const fGf = document.getElementById('f-maq-gf');
  const f02 = document.getElementById('f-maq-02');
  if (fGf) fGf.textContent = (isGF ? '[X] ' : '[ ] ') + 'COMEXI GRANDES FORMATOS';
  if (f02) f02.textContent = (is02 ? '[X] ' : '[ ] ') + 'COMEXI';

  const vGf = document.getElementById('v-maq-gf');
  const v02 = document.getElementById('v-maq-02');
  if (vGf) vGf.textContent = (isGF ? '[X] ' : '[ ] ') + 'COMEXI GRANDES FORMATOS';
  if (v02) v02.textContent = (is02 ? '[X] ' : '[ ] ') + 'COMEXI';

  updateImpressaoButtons();
  document.title = PAGE_TITLE;
  renderVersoRows();
  saveState();
}
function setActive(n, e) {
  if (e && e.target && e.target.closest && e.target.closest('input, select, textarea, button')) return;
  activeStation = n;
  document.querySelectorAll('#station-buttons .st-btn').forEach((btn, idx) => { btn.classList.toggle('active', idx + 1 === activeStation); });
  document.querySelectorAll('#main-rows tr').forEach((tr, idx) => { tr.classList.toggle('active-row', idx + 1 === activeStation); });
}
function pickInk(id) {
  const ink = getCatalog().find((x) => x.id === id); if (!ink) return;
  const st = stations[activeStation - 1];
  st.inks.push({ ...ink });
  if (!st.cor.trim()) st.cor = ink.name;
  st.fornecedor = [...new Set(st.inks.map((x) => x.supplier))].join(' / ');
  renderAll();
}
function removeInk(sIdx, iIdx, e) { if (e) e.stopPropagation(); const st = stations[sIdx]; st.inks.splice(iIdx, 1); st.fornecedor = [...new Set(st.inks.map((x) => x.supplier))].join(' / '); renderAll(); }
function clearStation(sIdx, e) { if (e) e.stopPropagation(); stations[sIdx] = createEmptyStation(sIdx + 1); renderAll(); }
function applyCmyk(preset) {
  const map = preset === 'WIKOFF' ? { 1: ['Amarelo', 'AM CROMIA'], 3: ['Cyan', 'CYAN'], 5: ['Magenta', 'MG'], 7: ['Preto', 'PT'] } : { 1: ['Amarelo', 'AM'], 3: ['Cyan', 'CYAN'], 5: ['Magenta', 'MAG'], 7: ['Preto', 'PRETO'] };
  const catalog = getCatalog();
  Object.entries(map).forEach(([num, [label, name]]) => {
    const found = catalog.find((x) => x.category === preset && x.name.toUpperCase() === name);
    if (found) { const st = stations[Number(num) - 1]; st.cor = label; st.fornecedor = found.supplier; st.inks = [{ ...found }]; }
  });
  renderAll();
}
function toggleInspPair(cellKey, opt) { inspectionValues[cellKey] = inspectionValues[cellKey] === opt ? '' : opt; renderVersoRows(); saveState(); }
function formatHoraMasked(prev, raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (!digits) return '';
  const isDeleting = raw.length < prev.length;
  if (digits.length <= 2) return isDeleting ? digits : (digits.length === 2 ? digits + ':' : digits);
  return digits.slice(0, 2) + ':' + digits.slice(2, 4);
}
function formatDataMasked(prev, raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (!digits) return '';
  const isDeleting = raw.length < prev.length;
  if (digits.length <= 2) return isDeleting ? digits : (digits.length === 2 ? digits + '/' : digits);
  if (digits.length <= 4) return isDeleting ? digits.slice(0, 2) + '/' + digits.slice(2, 4) : (digits.length === 4 ? digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' : digits.slice(0, 2) + '/' + digits.slice(2, 4));
  return digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4, 8);
}
function handleBobHoraInput(colKey, inputEl) {
  const formatted = formatHoraMasked(bobHoras[colKey] || '', inputEl.value);
  bobHoras[colKey] = formatted; if (inputEl.value !== formatted) inputEl.value = formatted; saveState();
}
function handleBobDataInput(colKey, inputEl) {
  const formatted = formatDataMasked(bobDatas[colKey] || '', inputEl.value);
  bobDatas[colKey] = formatted; if (inputEl.value !== formatted) inputEl.value = formatted; saveState();
}
function renderVersoRows() {
  const tempRows = {
    0: { label: 'TAMBOR CENTRAL', field: 'tamborCentral', id: 'v-tambor-central' },
    2: { label: 'ENTRE CORES', field: 'entreCores', id: 'v-entre-cores' },
    4: { label: 'FINAL', field: 'finalTemp', id: 'v-final' },
    6: { label: 'CALANDRA', field: 'calandra', id: 'v-calandra' }
  };

  let procHtml = stations.map((s, idx) => {
    const corLabel = s.cor || s.inks.map((i) => i.name).join(' / ');
    const deltaVal = s.deltaMaquina || s.delta || '';
    const tempCfg = tempRows[idx];
    const tempCols = tempCfg
      ? '<td rowspan="2" class="temp-label">' + tempCfg.label + '</td><td rowspan="2" class="temp-val"><input id="' + tempCfg.id + '" value="' + escAttr(processExtras[tempCfg.field]) + '" oninput="processExtras[\'' + tempCfg.field + '\']=this.value;saveState()" /></td>'
      : '';
    return '<tr>' +
      '<td style="text-align:center;font-weight:700;">' + s.n + '</td>' +
      '<td>' + escAttr(corLabel) + '</td>' +
      '<td><input value="' + escAttr(s.anilox) + '" oninput="stations[' + idx + '].anilox=this.value;saveState()" /></td>' +
      '<td><input value="' + escAttr(s.duplaFace) + '" oninput="stations[' + idx + '].duplaFace=this.value;saveState()" /></td>' +
      '<td style="text-align:center;">' + escAttr(deltaVal) + '</td>' +
      '<td style="text-align:center;">' + escAttr(s.visc) + '</td>' +
      '<td style="text-align:center;">' + escAttr(s.sec) + '</td>' +
      tempCols +
      '</tr>';
  }).join('');

  const simText = (recursoUtilizado === 'SIM' ? '[X] ' : '[ ] ') + 'SIM';
  const naoText = (recursoUtilizado === 'NAO' ? '[X] ' : '[ ] ') + 'NÃO';
  procHtml += '<tr>' +
    '<td colspan="3" class="camisa-cell"><div class="camisa-cell-wrap"><span>CAMISA UTILIZADA:</span><input id="v-camisa" value="' + escAttr(processExtras.camisa) + '" oninput="processExtras.camisa=this.value;saveState()" /></div></td>' +
    '<td colspan="4" class="recurso-cell"><span>FOI UTILIZADO RECURSO:</span> <button type="button" id="btn-rec-sim" class="inline-check-btn" onclick="toggleRecurso(\'SIM\')">' + simText + '</button> <button type="button" id="btn-rec-nao" class="inline-check-btn" onclick="toggleRecurso(\'NAO\')">' + naoText + '</button></td>' +
    '<td class="temp-label">VELOC. TRABALHO</td>' +
    '<td class="temp-val"><input id="v-veloc" value="' + escAttr(processExtras.veloc) + '" oninput="processExtras.veloc=this.value;saveState()" /></td>' +
    '</tr>';

  document.getElementById('verso-process-rows').innerHTML = procHtml;

  // Tabela 1: INSPEÇÃO (cabeçalho FR-032 + sub-bandas + itens 1 ao 12, sem APROVAÇÃO)
  document.getElementById('verso-inspection-head').innerHTML =
    '<tr><th colspan="2" rowspan="5" style="width:18%;text-align:center;">ITENS DE CONTROLE &nbsp;↓</th><th colspan="2" class="hora-data-label" style="width:14%;">HORÁRIO</th>' + BOB_COLUMNS.map((c) => '<th class="hora-data-cell" style="width:8.5%;"><input inputmode="numeric" maxlength="5" class="hora-data-input" placeholder="Hora" value="' + escAttr(bobHoras[c.key] || '') + '" oninput="handleBobHoraInput(\'' + c.key + '\',this)" /></th>').join('') + '</tr>' +
    '<tr><th colspan="2" class="hora-data-label">DATA</th>' + BOB_COLUMNS.map((c) => '<th class="hora-data-cell" style="width:8.5%;"><input inputmode="numeric" maxlength="10" class="hora-data-input" placeholder="Data" value="' + escAttr(bobDatas[c.key] || '') + '" oninput="handleBobDataInput(\'' + c.key + '\',this)" /></th>').join('') + '</tr>' +
    '<tr><th colspan="2" style="width:14%;text-align:center;">BOBINAS</th><th colspan="8" style="width:68%;text-align:center;">RESULTADO DA INSPEÇÃO DA IMPRESSÃO</th></tr>' +
    '<tr><th rowspan="2" style="width:7%;text-align:center;">MÉTODO</th><th rowspan="2" style="width:7%;text-align:center;">FREQUÊNCIA:</th>' + BOB_COLUMNS.map((c) => '<th style="width:8.5%;text-align:center;vertical-align:middle;padding:2px;overflow-wrap:anywhere;"><div style="font-size:' + (c.key === 'novo' ? '6.5px' : '7.5px') + ';line-height:1.12;">' + c.title + '</div>' + (c.subtitle ? '<div style="font-size:6px;font-weight:600;line-height:1.08;">' + c.subtitle + '</div>' : '') + '</th>').join('') + '</tr>' +
    '<tr class="subband-row">' + BOB_COLUMNS.map(() => '<th class="subband-mm" style="padding:0;"><div class="subpair-split"><span>INT</span><span>EXT</span></div></th>').join('') + '</tr>';

  let html = '';
  INSPECTION_ROWS.forEach((row) => {
    if (row.subbandPairBefore) {
      const [pA, pB] = row.subbandPairBefore;
      html += '<tr class="subband-row"><td colspan="4" class="subband-mm"></td>' + BOB_COLUMNS.map(() => '<td class="subband-mm"><div class="subpair-split"><span>' + pA + '</span><span>' + pB + '</span></div></td>').join('') + '</tr>';
    }
    if (row.dividerBefore) {
      html += '<tr class="subband-row"><td colspan="4" class="subband-th">' + row.dividerBefore + '</td>' + BOB_COLUMNS.map(() => '<td class="subband-mm">MM</td>').join('') + '</tr>';
    }
    html += '<tr><td style="width:2.5%;text-align:center;font-weight:700;">' + row.num + '</td><td style="width:15.5%;font-weight:600;">' + row.item + '</td><td style="width:7%;text-align:center;">' + row.method + '</td><td style="width:7%;text-align:center;">' + row.frequency + '</td>';
    BOB_COLUMNS.forEach((col) => {
      const ck = row.key + '__' + col.key; const val = inspectionValues[ck] || '';
      if (row.type === 'pair' && row.pairOptions) {
        const [a, b] = row.pairOptions;
        const clsA = val === a ? (a === 'OK' ? 'bob-btn sel-ok' : 'bob-btn sel-blue') : 'bob-btn';
        const clsB = val === b ? (b === 'NOK' ? 'bob-btn sel-nok' : 'bob-btn sel-blue') : 'bob-btn';
        const pCls = val === 'OK' ? 'print-filled-val print-filled-ok' : (val === 'NOK' ? 'print-filled-val print-filled-nok' : 'print-filled-val print-filled-blue');
        html += '<td class="insp-cell"><div class="bob-btn-group no-print"><button type="button" class="' + clsA + '" onclick="toggleInspPair(\'' + ck + '\',\'' + a + '\')">' + a + '</button><button type="button" class="' + clsB + '" onclick="toggleInspPair(\'' + ck + '\',\'' + b + '\')">' + b + '</button></div><div class="print-only">' + (val ? '<span class="' + pCls + '">' + val + '</span>' : '<div class="print-pair-empty"><span></span><span></span></div>') + '</div></td>';
      } else {
        html += '<td class="insp-cell"><input class="bob-free-input no-print" value="' + escAttr(val) + '" oninput="inspectionValues[\'' + ck + '\']=this.value;saveState()" /><div class="print-only">' + (val.trim() ? '<span class="print-free-filled">' + escAttr(val.trim()) + '</span>' : '<div class="print-free-empty"></div>') + '</div></td>';
      }
    });
    html += '</tr>';
  });
  document.getElementById('verso-inspection-rows').innerHTML = html;

  // Tabela 2: APROVAÇÃO (tabela separada, sem HORA/DATA e sem repetir ITENS DE CONTROLE)
  const aprovEl = document.getElementById('verso-aprovacao-rows');
  if (aprovEl) {
    let aprovHtml = '';
    aprovHtml += '<tr><td class="aprovacao-role-cell" style="width:32%;text-align:right;padding-right:8px;">APROVAÇÃO:</td>' + BOB_COLUMNS.map((c) => '<td class="aprovacao-role-cell" style="width:8.5%;">' + c.footerLabel + '</td>').join('') + '</tr>';
    aprovHtml += '<tr class="aprovacao-sign-row"><td style="width:32%;font-weight:700;text-align:center;font-size:8.5px;">ASSINATURA RESPONSÁVEL PELA LIBERAÇÃO BOBINAS</td>' + BOB_COLUMNS.map(() => '<td class="aprovacao-sign-cell" style="width:8.5%;"></td>').join('') + '</tr>';
    aprovEl.innerHTML = aprovHtml;
  }
}
function buildDryingOptions(selectedVal) {
  return '<option value="">Sel.</option>' + DRYING_OPTIONS.map((o) => '<option value="' + o + '"' + (o === selectedVal ? ' selected' : '') + '>' + o + '</option>').join('');
}
function renderAll() {
  renderGmailBox();
  document.getElementById('station-buttons').innerHTML = stations.map((s) => '<button type="button" class="st-btn ' + (s.n === activeStation ? 'active' : '') + '" onclick="setActive(' + s.n + ')">0' + s.n + '</button>').join('');
  document.getElementById('main-rows').innerHTML = stations.map((s, idx) => {
    const chips = s.inks.map((ink, iIdx) => '<span class="chip"><b>' + escAttr(ink.name) + '</b> (' + escAttr(ink.lot) + ') <button type="button" class="chip-remove no-print" onclick="removeInk(' + idx + ',' + iIdx + ',event)">×</button></span>').join(' ');
    return '<tr class="' + (s.n === activeStation ? 'active-row' : '') + '" onclick="setActive(' + s.n + ',event)">' +
      '<td style="text-align:center;font-weight:700;">' + s.n + '</td>' +
      '<td><input value="' + escAttr(s.cor) + '" oninput="stations[' + idx + '].cor=this.value;syncAll()" /></td>' +
      '<td><input value="' + escAttr(s.fornecedor) + '" oninput="stations[' + idx + '].fornecedor=this.value;saveState()" /></td>' +
      '<td>' + chips + '</td>' +
      '<td><input style="text-align:center;" value="' + escAttr(s.delta) + '" oninput="stations[' + idx + '].delta=this.value;syncAll()" /></td>' +
      '<td><input style="text-align:center;" value="' + escAttr(s.deltaMaquina) + '" oninput="stations[' + idx + '].deltaMaquina=this.value;syncAll()" /></td>' +
      '<td><input style="text-align:center;" value="' + escAttr(s.visc) + '" oninput="stations[' + idx + '].visc=this.value;syncAll()" /></td>' +
      '<td><select class="no-print" onchange="stations[' + idx + '].sec=this.value;syncAll()">' + buildDryingOptions(s.sec) + '</select><div class="sec-print">' + escAttr(s.sec) + '</div></td>' +
      '<td><input style="text-align:center;" value="' + escAttr(s.repVisc1) + '" oninput="stations[' + idx + '].repVisc1=this.value;saveState()" /></td>' +
      '<td><select class="no-print" onchange="stations[' + idx + '].repSec1=this.value;syncAll()">' + buildDryingOptions(s.repSec1) + '</select><div class="sec-print">' + escAttr(s.repSec1) + '</div></td>' +
      '<td><input style="text-align:center;" value="' + escAttr(s.repVisc2) + '" oninput="stations[' + idx + '].repVisc2=this.value;saveState()" /></td>' +
      '<td><select class="no-print" onchange="stations[' + idx + '].repSec2=this.value;syncAll()">' + buildDryingOptions(s.repSec2) + '</select><div class="sec-print">' + escAttr(s.repSec2) + '</div></td>' +
      '<td class="no-print" style="text-align:center;"><button type="button" onclick="clearStation(' + idx + ',event)">×</button></td>' +
      '</tr>';
  }).join('');
  renderCatalog(); syncAll();
}
function setCategoryFilter(catKey) { selectedCategory = catKey; renderCatalog(); }
function renderCatalog() {
  const q = (document.getElementById('ink-search').value || '').trim().toLowerCase();
  const catEl = document.getElementById('cat-filters');
  if (catEl) { catEl.innerHTML = CATEGORY_FILTERS.map((c) => '<button type="button" class="cat-filter-btn ' + (selectedCategory === c.key ? 'active' : '') + '" onclick="setCategoryFilter(\'' + c.key + '\')">' + c.label + '</button>').join(''); }
  const list = getCatalog().filter((i) => {
    if (selectedCategory === 'INX') { if (i.supplier.toUpperCase() !== 'INX') return false; }
    else if (selectedCategory !== 'TODAS') { if (i.category !== selectedCategory) return false; }
    if (!q) return true;
    const lotVal = (lotEditMode && draftLots[i.id] !== undefined ? draftLots[i.id] : i.lot).toLowerCase();
    return i.name.toLowerCase().includes(q) || lotVal.includes(q) || i.supplier.toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
  });
  const countEl = document.getElementById('cat-count'); if (countEl) { countEl.textContent = list.length + (list.length === 1 ? ' tinta encontrada' : ' tintas encontradas'); }
  document.getElementById('ink-catalog').innerHTML = list.map((i) => {
    if (lotEditMode) { const val = draftLots[i.id] !== undefined ? draftLots[i.id] : i.lot; return '<div class="ink-edit-card"><div><b>' + escAttr(i.name) + '</b> · ' + escAttr(i.supplier) + '</div><input value="' + escAttr(val) + '" oninput="draftLots[\'' + i.id + '\']=this.value" /></div>'; }
    return '<button type="button" class="ink-btn" onclick="pickInk(\'' + i.id + '\')"><div><b>' + escAttr(i.name) + '</b></div><div style="font-family:monospace;color:#475569;">' + escAttr(i.lot) + ' · ' + escAttr(i.supplier) + '</div></button>';
  }).join('');
}
function saveState() {
  try {
    const getVal = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
    localStorage.setItem('acetech_standalone_v1', JSON.stringify({
      cliente: getVal('cliente'), data: getVal('data'), produto: getVal('produto'), op: getVal('op'),
      turno: getVal('turno'), maquina: getVal('maquina'), operador: getVal('v-operador'),
      acertoMin: getVal('acerto-min'), acertoCores: getVal('acerto-cores'),
      ajusteMin: getVal('ajuste-min'), ajusteCores: getVal('ajuste-cores'),
      colorista: getVal('colorista'), obs: getVal('obs'),
      impressaoTipo, recursoUtilizado, processExtras,
      stations, lotOverrides, customInks, bobHoras, bobDatas, inspectionValues
    }));
  } catch (_) {}
}
function loadState() {
  try {
    const raw = localStorage.getItem('acetech_standalone_v1');
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    const setVal = (id, val) => { const el = document.getElementById(id); if (el && typeof val === 'string') el.value = val; };
    setVal('cliente', saved.cliente);
    if (saved.data) setVal('data', saved.data);
    setVal('produto', saved.produto);
    setVal('op', saved.op);
    if (saved.turno) setVal('turno', saved.turno);
    if (saved.maquina === 'Comexi 01 Grandes Formatos' || saved.maquina === 'Comexi 02 Imp') setVal('maquina', saved.maquina);
    setVal('v-operador', saved.operador);
    setVal('acerto-min', saved.acertoMin);
    setVal('acerto-cores', saved.acertoCores);
    setVal('ajuste-min', saved.ajusteMin);
    setVal('ajuste-cores', saved.ajusteCores);
    setVal('colorista', saved.colorista);
    setVal('obs', saved.obs);
    if (typeof saved.impressaoTipo === 'string') impressaoTipo = saved.impressaoTipo;
    if (typeof saved.recursoUtilizado === 'string') recursoUtilizado = saved.recursoUtilizado;
    if (saved.processExtras && typeof saved.processExtras === 'object') Object.assign(processExtras, saved.processExtras);
    if (Array.isArray(saved.stations)) {
      saved.stations.forEach((st, idx) => {
        if (stations[idx] && st && typeof st === 'object') Object.assign(stations[idx], createEmptyStation(idx + 1), st, { n: idx + 1 });
      });
    }
    if (saved.bobHoras && typeof saved.bobHoras === 'object') Object.assign(bobHoras, saved.bobHoras);
    if (saved.bobDatas && typeof saved.bobDatas === 'object') Object.assign(bobDatas, saved.bobDatas);
    if (saved.inspectionValues && typeof saved.inspectionValues === 'object') Object.assign(inspectionValues, saved.inspectionValues);
  } catch (_) {}
}
async function exportSavedPdf() {
  saveState();
  const btn = document.getElementById('export-pdf-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Gerando PDF...'; }
  try {
    if (!window.html2canvas) {
      await loadExternalScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
    }
    if (!window.jspdf || !window.jspdf.jsPDF) {
      await loadExternalScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    }
    const frontEl = document.querySelector('.print-page-front');
    const backEl = document.querySelector('.print-page-back');
    if (!frontEl || !backEl || !window.html2canvas || !window.jspdf || !window.jspdf.jsPDF) {
      savePdfSheet();
      return;
    }

    const liveInputs = Array.from(document.querySelectorAll('input'));
    const liveSelects = Array.from(document.querySelectorAll('select'));

    const prepareClone = (clonedDoc) => {
      clonedDoc.body.classList.remove('dark');
      clonedDoc.body.classList.add('pdf-export-mode');

      const clonedInputs = Array.from(clonedDoc.querySelectorAll('input'));
      clonedInputs.forEach((inp, idx) => {
        const live = liveInputs[idx];
        let val = live ? (live.value || '') : (inp.value || '');
        if (inp.type === 'date' && val && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
          val = val.split('-').reverse().join('/');
        }
        const span = clonedDoc.createElement('span');
        span.className = 'pdf-text-span';
        span.textContent = val;
        if (inp.style && inp.style.textAlign) span.style.textAlign = inp.style.textAlign;
        else if (inp.closest && inp.closest('.verso-process-table, .front-ink-table, .hora-data-cell')) span.style.textAlign = 'center';
        inp.replaceWith(span);
      });

      const clonedSelects = Array.from(clonedDoc.querySelectorAll('select'));
      clonedSelects.forEach((sel, idx) => {
        const live = liveSelects[idx];
        const text = live && live.selectedIndex >= 0 ? (live.options[live.selectedIndex]?.text || '') : '';
        const span = clonedDoc.createElement('span');
        span.className = 'pdf-text-span';
        span.textContent = text === 'Sel.' ? '' : text;
        sel.replaceWith(span);
      });
    };

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    const canvasFront = await window.html2canvas(frontEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      onclone: prepareClone
    });
    pdf.addImage(canvasFront.toDataURL('image/png'), 'PNG', 0, 0, 297, 210);

    const canvasBack = await window.html2canvas(backEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      onclone: prepareClone
    });
    pdf.addPage('a4', 'landscape');
    pdf.addImage(canvasBack.toDataURL('image/png'), 'PNG', 0, 0, 297, 210);

    pdf.save(getPdfTitle() + '.pdf');
  } catch (_) {
    savePdfSheet();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Exportar PDF Salvo'; }
  }
}
function toggleDarkMode() { document.body.classList.toggle('dark'); document.getElementById('theme-btn').textContent = document.body.classList.contains('dark') ? 'Modo Claro' : 'Modo Noturno'; }
function clearAllSheet() {
  stations.forEach((_, i) => { stations[i] = createEmptyStation(i + 1); });
  ['cliente', 'produto', 'op', 'acerto-min', 'acerto-cores', 'ajuste-min', 'ajuste-cores', 'colorista', 'obs', 'v-operador'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; });
  Object.keys(processExtras).forEach((k) => { processExtras[k] = ''; });
  impressaoTipo = '';
  recursoUtilizado = '';
  Object.keys(bobHoras).forEach((k) => delete bobHoras[k]);
  Object.keys(bobDatas).forEach((k) => delete bobDatas[k]);
  Object.keys(inspectionValues).forEach((k) => delete inspectionValues[k]);
  renderAll();
}
function printSheet(mode) { document.title = getPdfTitle(); const body = document.body; body.classList.remove('print-only-front', 'print-only-back'); if (mode === 'front') body.classList.add('print-only-front'); if (mode === 'back') body.classList.add('print-only-back'); const cleanup = () => { body.classList.remove('print-only-front', 'print-only-back'); document.title = PAGE_TITLE; }; window.addEventListener('afterprint', cleanup, { once: true }); window.print(); window.setTimeout(cleanup, 10000); }
function savePdfSheet() { printSheet('all'); }
let devTapCount = 0;
let devTapTimer = null;
function registerDevCodeTap() {
  devTapCount += 1;
  clearTimeout(devTapTimer);
  devTapTimer = setTimeout(() => { devTapCount = 0; }, 1800);
  if (devTapCount >= 5) { devTapCount = 0; openCodeModal(); }
}
function openCodeModal() {
  const modal = document.getElementById('code-modal');
  if (!modal) return;
  modal.style.display = 'flex';
  showSourceCode('html');
}
function closeCodeModal() {
  const modal = document.getElementById('code-modal');
  if (modal) modal.style.display = 'none';
}
async function showSourceCode(kind) {
  ['html', 'js', 'css'].forEach((k) => {
    const b = document.getElementById('code-tab-' + k);
    if (b) {
      b.classList.toggle('btn-blue', k === kind);
      b.classList.toggle('btn-outline', k !== kind);
    }
  });
  const ta = document.getElementById('code-modal-textarea');
  const copyBtn = document.getElementById('copy-code-action-btn');
  if (copyBtn) copyBtn.textContent = 'Copiar Código';
  if (!ta) return;
  ta.value = 'Carregando...';
  const fileMap = { html: window.location.pathname || 'index.html', js: 'script.js?v=20261136', css: 'style.css?v=20261136' };
  try {
    const res = await fetch(fileMap[kind] || 'index.html', { cache: 'no-store' });
    let txt = await res.text();
    if (kind === 'html') {
      txt = txt.replace(/\s*<script[^>]*\/@vite\/client[^>]*><\/script>\s*/gi, '\n');
    }
    ta.value = txt;
  } catch (_) {
    ta.value = 'Não foi possível carregar o arquivo.';
  }
}
async function copyCurrentSourceCode() {
  const ta = document.getElementById('code-modal-textarea');
  const btn = document.getElementById('copy-code-action-btn');
  if (!ta) return;
  try {
    await navigator.clipboard.writeText(ta.value);
  } catch (_) {
    ta.select();
    document.execCommand('copy');
  }
  if (btn) { btn.textContent = 'Copiado!'; setTimeout(() => { btn.textContent = 'Copiar Código'; }, 2000); }
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'h') {
    e.preventDefault();
    openCodeModal();
  }
});
if (new URLSearchParams(window.location.search).get('codigos') === '1') {
  openCodeModal();
}
loadState();
renderAll();
