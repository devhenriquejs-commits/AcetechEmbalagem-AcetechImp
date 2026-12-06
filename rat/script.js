if (window.pdfjsLib) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

const ACETECH_LOGO_URL = 'https://tse4.mm.bing.net/th/id/OIP.MotzHD5CnOStTH8RnqntagAAAA?r=0&rs=1&pid=ImgDetMain&o=7&rm=3';

const MOTIVOS = [
  '1 - Acerto de máquina', '2 - Acerto de cor', '3 - Troca de anilox',
  '4 - Troca de dupla face', '5 - Troca de tinta', '6 - Aguardando aprovação',
  '7 - Troca de padrão de cor', '8 - Reacerto de cor', '9 - Outros'
];
const TEMPLATE_NOISE = new Set([
  'ACETECH', 'EMBALAGENS', 'CONTROLE DE PROCESSO E INSPEÇÃO - IMPRESSÃO',
  'CONTROLE DE PROCESSO E INSPECAO - IMPRESSAO',
  'CONTROLE DE ACOMPANHAMENTO CASA DE TINTA E OPERACIONAL',
  'FR-032', 'PÁG 1/2', 'PAG 1/2', 'PÁG 2/2', 'PAG 2/2',
  'O.P:', 'O.P', 'OP:', 'CLIENTE:', 'CLIENTE', 'ITEM :', 'ITEM:', 'ITEM',
  'OPERADOR:', 'OPERADOR', 'PRODUTO:', 'PRODUTO', 'DATA:', 'DATA',
  'TURNO:', 'TURNO', 'IMPRESSORA:', 'IMPRESSORA', 'IMPRESSÃO:', 'IMPRESSAO:',
  'COMEXI GRANDES FORMATOS', 'COMEXI GRANDES', 'FORMATOS', 'COMEXI', 'FLEXOTEC',
  'COMEXI FLEXOTEC', 'CARNEVALLI', 'INTERNA', 'EXTERNA', 'POSIÇÃO', 'POSICAO',
  'COR', 'ANILOX', 'DUPLA FACE', 'DENSIDADE DELTA E', 'VISCOSIDADE', 'SECAGEM',
  'TEMPERATURA', 'VALOR ENCONTRADO', 'TAMBOR', 'CENTRAL', 'TAMBOR CENTRAL',
  'ENTRE CORES', 'FINAL', 'CALANDRA', 'VELOC. TRABALHO', 'CAMISA UTILIZADA:',
  'FOI UTILIZADO RECURSO:', 'SIM', 'NÃO', 'NAO', 'HORÁRIO', 'HORARIO',
  'FORNECEDOR', 'LOTE TINTA', 'DELTA CASA TINTA', 'DELTA MAQUINA',
  'REPOSIÇÃO', 'REPOSICAO', 'N°', 'Nº', 'BOBINAS', 'NOVO -', 'GMG/AMOSTRA',
  'REPETIÇÃO - CARTELA', 'BOB 1', 'BOB 2', 'BOB 3', 'BOB 4', 'BOB 5', 'BOB 6', 'BOB 7',
  'MM', 'TRENA', 'ESPESSIMETRO', 'BOPP/PET', 'TODAS AS BOBINAS', 'PRIMEIRA BOBINA',
  'LADO/VISUAL', 'LEITOR DE BARRAS', 'VISUAL', 'FITA 3M', 'DORSO UNHA', 'OK', 'NOK',
  'LARGURA DO FILME', 'ESPESSURA', 'APROVAÇÃO:', 'LÍDER/OPERADOR',
  'ASSINATURA RESPONSÁVEL PELA LIBERAÇÃO BOBINAS', '1', '2', '3', '4', '5', '6', '7', '8'
]);

let db = null;
let fichasList = [];
let ratsList = [];
let currentRatId = null;
let currentPdfDataUrl = '';
let cachedLogoDataUrl = '';
let introDismissed = false;

function todayBr() {
  const n = new Date();
  return String(n.getDate()).padStart(2, '0') + '/' + String(n.getMonth() + 1).padStart(2, '0') + '/' + n.getFullYear();
}

function initialState() {
  return {
    fichaId: '',
    fichaOriginal: null,
    cliente: '', data: todayBr(), produto: '', op: '', hora: '',
    turno: '', operador: '', maquina: '',
    corFicha: '', loteFicha: '', viscosidadeFicha: '', deltas: '',
    umidade: '', temperatura: '', impressoraNo: '', adesivo: '', gramatura: '',
    velMaquina: '', processo: '', substrato: '', estrutura: '',
    temperaturas: { entreCores: '', final: '', calandra: '', bobina: '', verso: '' },
    stations: Array.from({ length: 9 }, (_, i) => ({
      numero: i + 1, cor: '', lote: '', viscosidade: '', secagem: '',
      aniloxCodigo: '', aniloxLinhas: '', aniloxBcm: '',
      fitaDuplaFace: '', clicheEspessura: '', clicheLinhas: ''
    })),
    tempoAcerto: Array.from({ length: 4 }, () => ({ inicio: '', termino: '', codMotivo: '' })),
    observacoes: '',
    analiseTecnica: '',
    causaRaiz: '',
    acaoCorretiva: '',
    acaoPreventiva: '',
    responsavel: '',
    prazo: '',
    verificacaoEficacia: '',
    resultadoFinal: '',
    assinaturaLider: '',
    assinaturaQualidade: ''
  };
}

let state = initialState();

/* Intro Animation */
try { (function () {
  const ov = document.getElementById('intro-overlay');
  const cv = document.getElementById('intro-canvas');
  const ctx = cv && cv.getContext('2d');
  if (!ctx) return;
  let w = window.innerWidth, h = window.innerHeight;
  const res = () => { w = cv.width = window.innerWidth; h = cv.height = window.innerHeight; };
  res(); window.addEventListener('resize', res);
  const cols = ['rgba(0,180,230,0.55)', 'rgba(230,0,126,0.52)', 'rgba(245,168,0,0.58)', 'rgba(15,42,74,0.85)'];
  const blobs = Array.from({ length: 8 }, (_, i) => ({ c: cols[i % 4], a: i * 0.9 }));
  let t = 0;
  (function loop() {
    if (introDismissed || ov.style.display === 'none') return;
    t += 0.015;
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(7,17,32,0.28)'; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'screen';
    blobs.forEach((b, i) => {
      const bx = w / 2 + Math.cos(t * (i % 2 ? 1 : -1) + b.a) * w * 0.17;
      const by = h / 2 + Math.sin(t * 1.15 + b.a) * h * 0.14;
      const r = Math.min(w, h) * 0.22;
      const g = ctx.createRadialGradient(bx, by, 10, bx, by, r);
      g.addColorStop(0, b.c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
    });
    requestAnimationFrame(loop);
  })();
})(); } catch (_) {}

function enterApp() {
  introDismissed = true;
  const ov = document.getElementById('intro-overlay');
  if (ov) {
    ov.style.display = 'none';
    ov.classList.add('is-hidden');
  }
}
function showIntro() {
  introDismissed = false;
  const ov = document.getElementById('intro-overlay');
  if (ov) {
    ov.classList.remove('is-hidden');
    ov.style.display = 'flex';
  }
}
window.enterApp = enterApp;
window.showIntro = showIntro;

function showNotice(type, msg) {
  const el = document.getElementById('notice-banner');
  el.textContent = msg;
  el.className = 'notice-banner no-print ' + (type === 'error' ? 'notice-error' : type === 'warning' ? 'notice-warning' : 'notice-success');
  el.style.display = 'block';
  clearTimeout(window.__noticeTimer);
  window.__noticeTimer = setTimeout(() => { el.style.display = 'none'; }, 7000);
}

function esc(v) {
  return String(v || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function abrirSeletorPdf() {
  document.getElementById('pdf-file-input').click();
}

function toggleProcesso(val) {
  state.processo = state.processo === val ? '' : val;
  renderRat();
}

function setResultadoFinal(val) {
  state.resultadoFinal = state.resultadoFinal === val ? '' : val;
  updateResultadoButtons();
}

function updateResultadoButtons() {
  const r = state.resultadoFinal || '';
  const bApr = document.getElementById('res-btn-aprovado');
  const bRep = document.getElementById('res-btn-reprovado');
  const bRes = document.getElementById('res-btn-restricao');
  if (!bApr) return;
  bApr.className = 'res-opt' + (r === 'APROVADO' ? ' active-aprovado' : '');
  bRep.className = 'res-opt' + (r === 'REPROVADO' ? ' active-reprovado' : '');
  bRes.className = 'res-opt' + (r === 'LIBERADO COM RESTRIÇÃO' ? ' active-restricao' : '');
}

function updatePdfButtonsState() {
  const hasSaved = Boolean(currentPdfDataUrl);
  const btnRever = document.getElementById('btn-rever-pdf-form');
  const badgeSaved = document.getElementById('rat-pdf-salvo-badge');
  const footerVer = document.getElementById('footer-btn-ver-pdf');
  const editStatus = document.getElementById('rat-edit-status');

  if (btnRever) btnRever.style.display = hasSaved ? 'inline-flex' : 'none';
  if (badgeSaved) badgeSaved.style.display = hasSaved ? 'inline-block' : 'none';
  if (footerVer) footerVer.textContent = hasSaved ? 'REVER PDF SALVO' : 'VER PDF';
  if (editStatus) {
    if (currentRatId) editStatus.textContent = 'Editando RAT salvo (' + currentRatId.slice(0, 6) + ')';
    else if (state.fichaId) editStatus.textContent = 'Gerando RAT da Ficha ' + state.fichaId.slice(0, 6);
    else editStatus.textContent = 'Novo RAT';
  }

  const barText = document.getElementById('ficha-vinculada-texto');
  if (barText) {
    if (state.fichaId) {
      barText.textContent = `Ficha vinculada (${state.fichaId}) • Cliente: ${state.cliente || '—'} • Cor: ${state.corFicha || '—'} • Lote: ${state.loteFicha || '—'}`;
    } else if (currentRatId) {
      barText.textContent = `RAT carregado (${currentRatId}) • OP: ${state.op || '—'} • Cliente: ${state.cliente || '—'}`;
    } else {
      barText.textContent = 'FR-094 — Selecione uma ficha do Controle de Processo acima ou preencha os campos do RAT.';
    }
  }
}

function renderRat() {
  document.querySelectorAll('[data-r]').forEach((el) => {
    el.value = state[el.getAttribute('data-r')] || '';
  });
  document.getElementById('r-chk-int').textContent = state.processo === 'INTERNO' ? 'X' : '';
  document.getElementById('r-chk-ext').textContent = state.processo === 'EXTERNO' ? 'X' : '';

  document.getElementById('r-stations-body').innerHTML = state.stations.slice(0, 9).map((st, idx) => `
    <tr>
      <td class="mono" style="text-align:center;font-weight:800;">${st.numero}</td>
      <td><input class="rat-input" value="${esc(st.cor)}" oninput="state.stations[${idx}].cor=this.value" /></td>
      <td><input class="rat-input mono" style="text-align:center;" value="${esc(st.lote)}" oninput="state.stations[${idx}].lote=this.value" /></td>
      <td><input class="rat-input mono" style="text-align:center;" value="${esc(st.viscosidade)}" oninput="state.stations[${idx}].viscosidade=this.value" /></td>
      <td><input class="rat-input mono" style="text-align:center;" value="${esc(st.secagem)}" oninput="state.stations[${idx}].secagem=this.value" /></td>
      <td><input class="rat-input mono" style="text-align:center;" value="${esc(st.aniloxCodigo)}" oninput="state.stations[${idx}].aniloxCodigo=this.value" /></td>
      <td><input class="rat-input mono" style="text-align:center;" value="${esc(st.aniloxLinhas)}" oninput="state.stations[${idx}].aniloxLinhas=this.value" /></td>
      <td><input class="rat-input mono" style="text-align:center;" value="${esc(st.aniloxBcm)}" oninput="state.stations[${idx}].aniloxBcm=this.value" /></td>
      <td><input class="rat-input" value="${esc(st.fitaDuplaFace)}" oninput="state.stations[${idx}].fitaDuplaFace=this.value" /></td>
      <td class="rat-editable"><input class="rat-input mono" style="text-align:center;" value="${esc(st.clicheEspessura)}" oninput="state.stations[${idx}].clicheEspessura=this.value" /></td>
      <td class="rat-editable"><input class="rat-input mono" style="text-align:center;" value="${esc(st.clicheLinhas)}" oninput="state.stations[${idx}].clicheLinhas=this.value" /></td>
    </tr>
  `).join('');

  const temps = [
    ['ENTRE CORES', 'entreCores'],
    ['FINAL', 'final'],
    ['CALANDRA', 'calandra'],
    ['BOBINA', 'bobina'],
    ['VERSO', 'verso']
  ];

  let bHtml = `<tr class="rat-th"><th colspan="3">TEMPERATURAS (°C)</th><th colspan="6">CONTROLE DO TEMPO DE ACERTO</th><th colspan="2">CÓDIGOS/MOTIVOS</th></tr>`;
  temps.forEach(([lbl, key], i) => {
    let tempoCells = '';
    if (i === 0) {
      tempoCells = `<td colspan="2" class="rat-th">INÍCIO</td><td colspan="3" class="rat-th">TÉRMINO</td><td class="rat-th" style="background:#fef3c7;">CÓD MOTIVO</td>`;
    } else {
      const rIdx = i - 1;
      const item = state.tempoAcerto[rIdx] || { inicio: '', termino: '', codMotivo: '' };
      tempoCells = `
        <td colspan="2"><input class="rat-input mono" style="text-align:center;" value="${esc(item.inicio)}" oninput="state.tempoAcerto[${rIdx}].inicio=this.value" /></td>
        <td colspan="3"><input class="rat-input mono" style="text-align:center;" value="${esc(item.termino)}" oninput="state.tempoAcerto[${rIdx}].termino=this.value" /></td>
        <td class="rat-editable"><input class="rat-input mono" style="text-align:center;font-weight:800;" value="${esc(item.codMotivo)}" placeholder="1 a 9" oninput="state.tempoAcerto[${rIdx}].codMotivo=this.value" /></td>
      `;
    }
    bHtml += `<tr>
      <td colspan="2" style="background:#f8fafc;text-align:center;font-size:9px;font-weight:800;">${lbl}</td>
      <td><input class="rat-input mono" style="text-align:center;" value="${esc(state.temperaturas[key])}" oninput="state.temperaturas.${key}=this.value" /></td>
      ${tempoCells}
      <td colspan="2" class="motivo-cell">${MOTIVOS[i]}</td>
    </tr>`;
  });

  bHtml += `
    <tr>
      <td colspan="9" rowspan="4" style="vertical-align:top;padding:5px 7px;">
        <div style="font-size:10px;font-weight:800;">Observações:</div>
        <textarea rows="3" style="width:100%;border:none;background:transparent;resize:none;font-size:10.5px;line-height:1.35;margin-top:3px;outline:none;" oninput="state.observacoes=this.value">${esc(state.observacoes)}</textarea>
      </td>
      <td colspan="2" class="motivo-cell">${MOTIVOS[5]}</td>
    </tr>
    <tr><td colspan="2" class="motivo-cell">${MOTIVOS[6]}</td></tr>
    <tr><td colspan="2" class="motivo-cell">${MOTIVOS[7]}</td></tr>
    <tr><td colspan="2" class="motivo-cell">${MOTIVOS[8]}</td></tr>
  `;
  document.getElementById('r-bottom-body').innerHTML = bHtml;
  updateResultadoButtons();
  updatePdfButtonsState();
}

/* ==================== FIREBASE: INIT & LISTENERS ==================== */
function initFirestore() {
  try {
    if (typeof window.db !== 'undefined' && window.db) {
      db = window.db;
      return db;
    }
    if (typeof firebase !== 'undefined') {
      if (!firebase.apps.length && typeof firebaseConfig !== 'undefined') {
        firebase.initializeApp(firebaseConfig);
      }
      if (firebase.apps.length) {
        db = firebase.firestore();
        return db;
      }
    }
  } catch (err) {
    console.error('Erro ao inicializar Firestore:', err);
  }
  return null;
}

function formatFirestoreDate(val) {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val.toDate === 'function') {
    const d = val.toDate();
    return String(d.getDate()).padStart(2, '0') + '/' +
      String(d.getMonth() + 1).padStart(2, '0') + '/' +
      d.getFullYear();
  }
  if (val instanceof Date) {
    return String(val.getDate()).padStart(2, '0') + '/' +
      String(val.getMonth() + 1).padStart(2, '0') + '/' +
      val.getFullYear();
  }
  return '';
}

function extractFieldFromArray(d, arrayKeys, propNames) {
  for (const arrKey of arrayKeys) {
    const arr = d && d[arrKey];
    if (Array.isArray(arr) && arr.length) {
      const vals = arr.map((item) => {
        if (typeof item === 'string') return item;
        if (!item || typeof item !== 'object') return '';
        for (const p of propNames) {
          if (item[p] !== undefined && item[p] !== null && String(item[p]).trim() !== '') {
            return String(item[p]).trim();
          }
        }
        return '';
      }).filter(Boolean);
      if (vals.length) return vals.join(', ');
    }
  }
  return '';
}

function extractDeltasFromDoc(d) {
  if (!d) return '';
  if (d.deltas !== undefined && d.deltas !== null && String(d.deltas).trim() !== '') {
    if (typeof d.deltas === 'object') {
      return Object.entries(d.deltas)
        .filter(([, v]) => v !== '' && v !== null && v !== undefined)
        .map(([k, v]) => `${k}: ${v}`)
        .join(' | ');
    }
    return String(d.deltas).trim();
  }
  const parts = [];
  if (d.deltaE !== undefined && d.deltaE !== '') parts.push('ΔE: ' + d.deltaE);
  if (d.deltaCasaTinta !== undefined && d.deltaCasaTinta !== '') parts.push('Casa Tinta: ' + d.deltaCasaTinta);
  if (d.deltaMaquina !== undefined && d.deltaMaquina !== '') parts.push('Máquina: ' + d.deltaMaquina);
  if (d.delta !== undefined && d.delta !== '') parts.push('Delta: ' + d.delta);
  const fromArr = extractFieldFromArray(d, ['cores', 'stations', 'itens'], ['deltaE', 'delta', 'deltaMaquina', 'deltaCasaTinta']);
  if (fromArr && !parts.length) return fromArr;
  return parts.join(' | ');
}

function getFichaCor(d) {
  return d.cor || d.corNome || d.tinta || extractFieldFromArray(d, ['cores', 'stations', 'itens'], ['cor', 'tinta']) || '—';
}

function getFichaLote(d) {
  return d.lote || d.loteTinta || extractFieldFromArray(d, ['cores', 'stations', 'itens'], ['lote', 'loteTinta']) || '—';
}

function getFichaViscosidade(d) {
  return d.viscosidade || d.visc || extractFieldFromArray(d, ['cores', 'stations', 'itens'], ['viscosidade', 'visc']) || '';
}

function formatFichaStatus(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'aprovado') return { label: 'Aprovado', cls: 'st-aprovado' };
  if (s === 'reprovado') return { label: 'Reprovado', cls: 'st-reprovado' };
  if (s === 'rat_concluido' || s === 'rat_finalizado') return { label: 'RAT Concluído', cls: 'st-concluido' };
  return { label: 'Aguardando', cls: 'st-aguardando' };
}

function formatResultadoBadge(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'APROVADO') return { label: 'APROVADO', cls: 'st-aprovado' };
  if (s === 'REPROVADO') return { label: 'REPROVADO', cls: 'st-reprovado' };
  if (s.includes('RESTRI')) return { label: 'LIBERADO COM RESTRIÇÃO', cls: 'st-restricao' };
  return { label: s || 'FINALIZADO', cls: 'st-concluido' };
}

function startRealtimeListeners() {
  if (!db) {
    document.getElementById('fichas-tbody').innerHTML =
      '<tr><td colspan="6" class="empty-state">Firebase não configurado (verifique ../firebase-config.js).</td></tr>';
    document.getElementById('rats-tbody').innerHTML =
      '<tr><td colspan="6" class="empty-state">Firebase não configurado (verifique ../firebase-config.js).</td></tr>';
    showNotice('warning', 'Não foi possível conectar ao Firestore. Verifique o arquivo ../firebase-config.js.');
    return;
  }

  db.collection('fichas_controle')
    .orderBy('dataHora', 'desc')
    .onSnapshot(
      (snapshot) => {
        fichasList = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        renderFichasList();
      },
      (err) => {
        console.error('Erro onSnapshot fichas_controle:', err);
        document.getElementById('fichas-tbody').innerHTML =
          `<tr><td colspan="6" class="empty-state">Erro ao carregar fichas: ${esc(err.message)}</td></tr>`;
      }
    );

  db.collection('rats')
    .orderBy('dataHora', 'desc')
    .onSnapshot(
      (snapshot) => {
        ratsList = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        if (currentRatId) {
          const active = ratsList.find((r) => r.id === currentRatId);
          if (active && active.pdfDataUrl) {
            currentPdfDataUrl = active.pdfDataUrl;
            updatePdfButtonsState();
          }
        }
        renderRatsList();
      },
      (err) => {
        console.error('Erro onSnapshot rats:', err);
        document.getElementById('rats-tbody').innerHTML =
          `<tr><td colspan="6" class="empty-state">Erro ao carregar RATs: ${esc(err.message)}</td></tr>`;
      }
    );
}

function renderFichasList() {
  const tbody = document.getElementById('fichas-tbody');
  const countEl = document.getElementById('fichas-count');
  const term = (document.getElementById('filtro-fichas')?.value || '').trim().toLowerCase();

  const filtered = fichasList.filter((f) => {
    if (!term) return true;
    const hay = [
      f.data, formatFirestoreDate(f.dataHora), getFichaCor(f), getFichaLote(f),
      f.operador, f.cliente, f.produto, f.op, f.status
    ].join(' ').toLowerCase();
    return hay.includes(term);
  });

  if (countEl) countEl.textContent = String(filtered.length);

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Nenhuma ficha encontrada em fichas_controle.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map((f) => {
    const dataStr = f.data || formatFirestoreDate(f.dataHora) || '—';
    const corStr = getFichaCor(f);
    const loteStr = getFichaLote(f);
    const opStr = f.operador || '—';
    const st = formatFichaStatus(f.status);
    const selCls = state.fichaId === f.id ? ' selected' : '';
    return `
      <tr class="ficha-row${selCls}" onclick="selecionarFicha('${esc(f.id)}')">
        <td class="mono">${esc(dataStr)}</td>
        <td><strong>${esc(corStr)}</strong></td>
        <td class="mono">${esc(loteStr)}</td>
        <td>${esc(opStr)}</td>
        <td><span class="status-badge ${st.cls}">${esc(st.label)}</span></td>
        <td>
          <button type="button" class="mini-btn mini-btn-blue" onclick="event.stopPropagation();selecionarFicha('${esc(f.id)}')">
            GERAR / ABRIR RAT
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function selecionarFicha(fichaId) {
  const ficha = fichasList.find((f) => f.id === fichaId);
  if (!ficha) return;

  // Se já existir RAT salvo para esta ficha, carrega o RAT existente sem duplicar
  const existingRat = ratsList.find((r) => r.fichaId === fichaId);
  if (existingRat) {
    carregarRatSalvo(existingRat.id, true);
    showNotice('success', 'RAT já existente para esta ficha foi carregado para edição/visualização.');
    return;
  }

  currentRatId = null;
  currentPdfDataUrl = '';
  const next = initialState();
  next.fichaId = ficha.id;
  next.fichaOriginal = JSON.parse(JSON.stringify(ficha));

  const cor = ficha.cor || ficha.corNome || ficha.tinta || extractFieldFromArray(ficha, ['cores', 'stations', 'itens'], ['cor', 'tinta']) || '';
  const lote = ficha.lote || ficha.loteTinta || extractFieldFromArray(ficha, ['cores', 'stations', 'itens'], ['lote', 'loteTinta']) || '';
  const visc = getFichaViscosidade(ficha);
  const deltas = extractDeltasFromDoc(ficha);
  const maq = ficha.maquina || ficha.impressora || ficha.impressoraNo || '';

  next.data = ficha.data || formatFirestoreDate(ficha.dataHora) || todayBr();
  next.turno = ficha.turno || '';
  next.operador = ficha.operador || '';
  next.maquina = maq;
  next.impressoraNo = maq;
  next.cliente = ficha.cliente || '';
  next.produto = ficha.produto || ficha.item || '';
  next.op = ficha.op || '';
  next.corFicha = cor;
  next.loteFicha = lote;
  next.viscosidadeFicha = visc;
  next.deltas = deltas;

  next.hora = ficha.hora || ficha.horario || '';
  next.umidade = ficha.umidade || '';
  next.temperatura = ficha.temperatura || '';
  next.estrutura = ficha.estrutura || '';
  next.velMaquina = ficha.velMaquina || ficha.velocidade || '';
  next.adesivo = ficha.adesivo || '';
  next.gramatura = ficha.gramatura || '';
  next.substrato = ficha.substrato || '';
  next.processo = ficha.processo || '';
  if (ficha.temperaturas && typeof ficha.temperaturas === 'object') {
    next.temperaturas = { ...next.temperaturas, ...ficha.temperaturas };
  }
  if (Array.isArray(ficha.tempoAcerto)) {
    next.tempoAcerto = next.tempoAcerto.map((t, i) => ({ ...t, ...(ficha.tempoAcerto[i] || {}) }));
  }

  if (Array.isArray(ficha.stations) && ficha.stations.length) {
    next.stations = next.stations.map((s, i) => ({ ...s, ...(ficha.stations[i] || {}), numero: i + 1 }));
  } else if (Array.isArray(ficha.cores) && ficha.cores.length) {
    ficha.cores.slice(0, 9).forEach((c, i) => {
      if (typeof c === 'string') {
        next.stations[i].cor = c;
      } else if (c && typeof c === 'object') {
        next.stations[i] = {
          ...next.stations[i],
          cor: c.cor || '',
          lote: c.lote || c.loteTinta || '',
          viscosidade: c.viscosidade || c.visc || '',
          secagem: c.secagem || '',
          aniloxCodigo: c.aniloxCodigo || c.anilox || '',
          aniloxLinhas: c.aniloxLinhas || '',
          aniloxBcm: c.aniloxBcm || '',
          fitaDuplaFace: c.fitaDuplaFace || c.duplaFace || '',
          clicheEspessura: c.clicheEspessura || '',
          clicheLinhas: c.clicheLinhas || ''
        };
      }
    });
  } else if (cor || lote || visc) {
    next.stations[0].cor = cor;
    next.stations[0].lote = lote;
    next.stations[0].viscosidade = visc;
    next.stations[0].secagem = ficha.secagem || '';
    next.stations[0].aniloxCodigo = ficha.anilox || ficha.aniloxCodigo || '';
    next.stations[0].fitaDuplaFace = ficha.duplaFace || ficha.fitaDuplaFace || '';
  }

  const obsExtra = [];
  if (ficha.observacoes) obsExtra.push(ficha.observacoes);
  if (next.operador) obsExtra.push('Operador: ' + next.operador);
  if (next.turno) obsExtra.push('Turno: ' + next.turno);
  if (next.deltas) obsExtra.push('Deltas: ' + next.deltas);
  next.observacoes = obsExtra.join(' | ');

  state = next;
  renderRat();
  renderFichasList();
  document.getElementById('aba-rat').scrollIntoView({ behavior: 'smooth', block: 'start' });
  showNotice('success', 'Ficha carregada no formulário do RAT! Preencha a Análise Técnica e clique em SALVAR RAT.');
}

function carregarRatSalvo(ratId, scrollToForm = true) {
  const rat = ratsList.find((r) => r.id === ratId);
  if (!rat) return;

  const base = initialState();
  state = {
    ...base,
    ...rat,
    fichaId: rat.fichaId || '',
    fichaOriginal: rat.fichaDados || null,
    corFicha: rat.cor || rat.corFicha || '',
    loteFicha: rat.lote || rat.loteFicha || '',
    viscosidadeFicha: rat.viscosidade || rat.viscosidadeFicha || '',
    temperaturas: { ...base.temperaturas, ...(rat.temperaturas || {}) },
    stations: Array.isArray(rat.stations)
      ? base.stations.map((s, i) => ({ ...s, ...(rat.stations[i] || {}), numero: i + 1 }))
      : base.stations,
    tempoAcerto: Array.isArray(rat.tempoAcerto)
      ? base.tempoAcerto.map((t, i) => ({ ...t, ...(rat.tempoAcerto[i] || {}) }))
      : base.tempoAcerto
  };
  currentRatId = rat.id;
  currentPdfDataUrl = rat.pdfDataUrl || '';

  renderRat();
  renderFichasList();
  if (scrollToForm) {
    document.getElementById('aba-rat').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function getFirstStationField(field) {
  const found = (state.stations || []).find((s) => s && String(s[field] || '').trim());
  return found ? String(found[field]).trim() : '';
}

function syncFichaFieldsFromState() {
  // Garante sincronia entre campos da ficha e 1ª estação caso editados pelo usuário
  if (state.maquina && !state.impressoraNo) state.impressoraNo = state.maquina;
  if (state.impressoraNo && !state.maquina) state.maquina = state.impressoraNo;
  if (state.corFicha && !state.stations[0].cor) state.stations[0].cor = state.corFicha;
  if (state.loteFicha && !state.stations[0].lote) state.stations[0].lote = state.loteFicha;
  if (state.viscosidadeFicha && !state.stations[0].viscosidade) state.stations[0].viscosidade = state.viscosidadeFicha;
}

async function salvarRat() {
  if (!db) {
    showNotice('error', 'Firestore não conectado. Verifique ../firebase-config.js.');
    return;
  }
  syncFichaFieldsFromState();

  if (!String(state.cliente || '').trim() && !String(state.op || '').trim() && !String(state.corFicha || '').trim() && !state.fichaId) {
    showNotice('error', 'Selecione uma ficha ou preencha pelo menos Cliente, OP ou Cor antes de salvar o RAT.');
    return;
  }

  const btnSave = document.getElementById('btn-salvar-rat');
  const btnFooter = document.getElementById('footer-btn-salvar');
  if (btnSave) { btnSave.disabled = true; btnSave.textContent = 'Salvando...'; }
  if (btnFooter) { btnFooter.disabled = true; btnFooter.textContent = 'SALVANDO...'; }

  try {
    // Garante não criar RAT duplicado para a mesma ficha
    let targetDocId = currentRatId || null;
    if (state.fichaId) {
      const dupQuery = await db.collection('rats')
        .where('fichaId', '==', state.fichaId)
        .limit(1)
        .get();
      if (!dupQuery.empty) {
        targetDocId = dupQuery.docs[0].id;
      }
    }

    const payload = {
      fichaId: state.fichaId || null,
      fichaDados: state.fichaOriginal || null,
      data: state.data || '',
      turno: state.turno || '',
      operador: state.operador || '',
      maquina: state.maquina || state.impressoraNo || '',
      impressoraNo: state.impressoraNo || state.maquina || '',
      cliente: state.cliente || '',
      produto: state.produto || '',
      op: state.op || '',
      cor: state.corFicha || getFirstStationField('cor'),
      lote: state.loteFicha || getFirstStationField('lote'),
      viscosidade: state.viscosidadeFicha || getFirstStationField('viscosidade'),
      deltas: state.deltas || '',
      hora: state.hora || '',
      umidade: state.umidade || '',
      temperatura: state.temperatura || '',
      estrutura: state.estrutura || '',
      velMaquina: state.velMaquina || '',
      adesivo: state.adesivo || '',
      gramatura: state.gramatura || '',
      substrato: state.substrato || '',
      processo: state.processo || '',
      temperaturas: { ...state.temperaturas },
      stations: state.stations.map((s) => ({ ...s })),
      tempoAcerto: state.tempoAcerto.map((t) => ({ ...t })),
      observacoes: state.observacoes || '',
      analiseTecnica: state.analiseTecnica || '',
      causaRaiz: state.causaRaiz || '',
      acaoCorretiva: state.acaoCorretiva || '',
      acaoPreventiva: state.acaoPreventiva || '',
      responsavel: state.responsavel || '',
      prazo: state.prazo || '',
      verificacaoEficacia: state.verificacaoEficacia || '',
      resultadoFinal: state.resultadoFinal || '',
      assinaturaLider: state.assinaturaLider || '',
      assinaturaQualidade: state.assinaturaQualidade || '',
      dataHora: firebase.firestore.FieldValue.serverTimestamp(),
      status: 'rat_finalizado'
    };

    if (targetDocId) {
      await db.collection('rats').doc(targetDocId).set(payload, { merge: true });
    } else {
      const added = await db.collection('rats').add(payload);
      targetDocId = added.id;
    }
    currentRatId = targetDocId;

    // Gera e salva o PDF no Firestore para poder REVER depois sem gerar de novo
    const pdfResult = await gerarESalvarPdfNoFirestore(targetDocId, payload);
    if (pdfResult && pdfResult.pdfDataUrl) {
      currentPdfDataUrl = pdfResult.pdfDataUrl;
    }

    // Atualiza o status da ficha original em 'fichas_controle' para 'rat_concluido'
    if (state.fichaId) {
      await db.collection('fichas_controle').doc(state.fichaId).update({
        status: 'rat_concluido',
        ratId: targetDocId,
        ratResultado: state.resultadoFinal || '',
        ratAtualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    updatePdfButtonsState();
    showNotice('success', '✅ RAT salvo! Já está disponível para rever depois.');
  } catch (err) {
    console.error('Erro ao salvar RAT:', err);
    showNotice('error', 'Erro ao salvar RAT no Firestore: ' + (err && err.message ? err.message : err));
  } finally {
    if (btnSave) { btnSave.disabled = false; btnSave.textContent = 'SALVAR RAT'; }
    if (btnFooter) { btnFooter.disabled = false; btnFooter.textContent = 'SALVAR RAT'; }
  }
}

function renderRatsList() {
  const tbody = document.getElementById('rats-tbody');
  const countEl = document.getElementById('rats-count');
  const term = (document.getElementById('filtro-rats')?.value || '').trim().toLowerCase();

  const filtered = ratsList.filter((r) => {
    if (!term) return true;
    const hay = [
      r.data, formatFirestoreDate(r.dataHora), r.op, r.cliente, r.produto,
      r.cor, r.lote, r.operador, r.responsavel, r.resultadoFinal
    ].join(' ').toLowerCase();
    return hay.includes(term);
  });

  if (countEl) countEl.textContent = String(filtered.length);

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Nenhum RAT salvo ainda na coleção rats.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map((r) => {
    const dataStr = r.data || formatFirestoreDate(r.dataHora) || '—';
    const opCli = [r.op ? 'OP ' + r.op : '', r.cliente || ''].filter(Boolean).join(' · ') || '—';
    const corLote = [r.cor || '—', r.lote ? 'Lote: ' + r.lote : ''].filter(Boolean).join(' · ');
    const respStr = [r.operador || '', r.responsavel ? 'Líder: ' + r.responsavel : ''].filter(Boolean).join(' | ') || '—';
    const resBadge = formatResultadoBadge(r.resultadoFinal);
    const temPdfSalvo = Boolean(r.pdfDataUrl || r.pdfSalvo || r.pdfReferencia);

    return `
      <tr>
        <td class="mono">${esc(dataStr)}</td>
        <td>
          <div style="font-weight:800;color:#0f2a4a;">${esc(opCli)}</div>
          <div style="font-size:11px;color:#475569;">${esc(r.produto || '')}</div>
        </td>
        <td>${esc(corLote)}</td>
        <td>${esc(respStr)}</td>
        <td><span class="status-badge ${resBadge.cls}">${esc(resBadge.label)}</span></td>
        <td>
          <div class="mini-actions">
            <button type="button" class="mini-btn mini-btn-outline" onclick="carregarRatSalvo('${esc(r.id)}', true)">
              ABRIR
            </button>
            ${temPdfSalvo ? `
              <button type="button" class="mini-btn mini-btn-yellow" onclick="reverPdfSalvo('${esc(r.id)}')">
                REVER PDF SALVO
              </button>
            ` : ''}
            <button type="button" class="mini-btn mini-btn-blue" onclick="verPdfDoRat('${esc(r.id)}')">
              VER PDF
            </button>
            <button type="button" class="mini-btn mini-btn-green" onclick="baixarPdfDoRat('${esc(r.id)}')">
              BAIXAR PDF
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/* ==================== PDF: GERAÇÃO (jsPDF + html2canvas), SALVAMENTO E REVISÃO ==================== */
async function preloadLogoDataUrl() {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  return new Promise((resolve) => {
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const timer = setTimeout(() => done(''), 1500);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      clearTimeout(timer);
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || 180;
        c.height = img.naturalHeight || 60;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        cachedLogoDataUrl = c.toDataURL('image/png');
        done(cachedLogoDataUrl);
      } catch (_) {
        done('');
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      done('');
    };
    img.src = ACETECH_LOGO_URL;
  });
}

function buildPdfFilename(d) {
  const op = String(d.op || 'SEM-OP').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cli = String(d.cliente || 'ACETECH').trim().slice(0, 18).replace(/[^a-zA-Z0-9_-]/g, '_');
  return `RAT_${op}_${cli}.pdf`;
}

function buildPdfHtmlTemplate(d, logoDataUrl) {
  const stations = Array.isArray(d.stations) ? d.stations.slice(0, 9) : [];
  const activeStations = stations.filter((s) =>
    s && (s.cor || s.lote || s.viscosidade || s.secagem || s.aniloxCodigo || s.aniloxLinhas || s.aniloxBcm || s.fitaDuplaFace || s.clicheEspessura || s.clicheLinhas)
  );
  const rowsToShow = activeStations.length ? activeStations : stations.slice(0, 4);
  const temps = d.temperaturas || {};

  const logoBlock = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="ACETECH Embalagens" style="max-height:46px;max-width:140px;object-fit:contain;" />`
    : `<div style="border:2px solid #0f2a4a;border-radius:6px;padding:6px 10px;background:#fff;text-align:center;">
         <div style="font-size:15px;font-weight:900;color:#0f2a4a;letter-spacing:0.06em;">ACETECH</div>
         <div style="font-size:8px;font-weight:800;color:#b91c1c;letter-spacing:0.18em;">EMBALAGENS</div>
       </div>`;

  const resUpper = String(d.resultadoFinal || 'PENDENTE').toUpperCase();
  const resBg = resUpper === 'APROVADO' ? '#dcfce7' : resUpper === 'REPROVADO' ? '#fee2e2' : resUpper.includes('RESTRI') ? '#ffedd5' : '#e2e8f0';
  const resColor = resUpper === 'APROVADO' ? '#166534' : resUpper === 'REPROVADO' ? '#991b1b' : resUpper.includes('RESTRI') ? '#9a3412' : '#0f172a';

  return `
    <div style="width:1000px;background:#ffffff;color:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;padding:18px;border:2px solid #0f2a4a;">
      <!-- TOPO COM LOGO ACETECH -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:10px;">
        <tr>
          <td style="width:22%;border:1.5px solid #0f2a4a;padding:8px;text-align:center;vertical-align:middle;">
            ${logoBlock}
          </td>
          <td style="width:56%;border:1.5px solid #0f2a4a;padding:8px;text-align:center;background:#0f2a4a;color:#fff;">
            <div style="font-size:10px;font-weight:800;letter-spacing:0.16em;color:#f5a800;">ACETECH EMBALAGENS · CASA DE TINTAS E OPERAÇÃO DE IMPRESSÃO</div>
            <div style="font-size:15px;font-weight:800;margin-top:4px;">RELATÓRIO DE ACOMPANHAMENTO TÉCNICO/OPERACIONAL (RAT)</div>
          </td>
          <td style="width:22%;border:1.5px solid #0f2a4a;padding:8px;text-align:center;font-weight:800;font-size:12px;">
            <div>FR - 094 · Rev.00</div>
            <div style="margin-top:4px;padding:4px 6px;border-radius:4px;background:${resBg};color:${resColor};font-size:11px;">${esc(resUpper)}</div>
          </td>
        </tr>
      </table>

      <!-- DADOS DA FICHA E PROCESSO -->
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:10px;">
        <tr>
          <td colspan="2" style="background:#e2e8f0;border:1px solid #0f172a;padding:4px 6px;font-weight:800;">DADOS DA FICHA &amp; PRODUÇÃO</td>
        </tr>
        <tr>
          <td style="width:65%;border:1px solid #0f172a;padding:5px 7px;"><strong>CLIENTE:</strong> ${esc(d.cliente || '—')}</td>
          <td style="width:35%;border:1px solid #0f172a;padding:5px 7px;"><strong>DATA:</strong> ${esc(d.data || '—')}</td>
        </tr>
        <tr>
          <td style="border:1px solid #0f172a;padding:5px 7px;"><strong>PRODUTO:</strong> ${esc(d.produto || '—')}</td>
          <td style="border:1px solid #0f172a;padding:5px 7px;"><strong>OP:</strong> ${esc(d.op || '—')}</td>
        </tr>
        <tr>
          <td style="border:1px solid #0f172a;padding:5px 7px;"><strong>OPERADOR:</strong> ${esc(d.operador || '—')} &nbsp;|&nbsp; <strong>TURNO:</strong> ${esc(d.turno || '—')}</td>
          <td style="border:1px solid #0f172a;padding:5px 7px;"><strong>MÁQUINA:</strong> ${esc(d.maquina || d.impressoraNo || '—')}</td>
        </tr>
        <tr>
          <td style="border:1px solid #0f172a;padding:5px 7px;"><strong>COR:</strong> ${esc(d.cor || d.corFicha || '—')} &nbsp;|&nbsp; <strong>LOTE:</strong> ${esc(d.lote || d.loteFicha || '—')}</td>
          <td style="border:1px solid #0f172a;padding:5px 7px;"><strong>VISCOSIDADE:</strong> ${esc(d.viscosidade || d.viscosidadeFicha || '—')} &nbsp;|&nbsp; <strong>DELTAS:</strong> ${esc(d.deltas || '—')}</td>
        </tr>
        <tr>
          <td style="border:1px solid #0f172a;padding:5px 7px;"><strong>ESTRUTURA:</strong> ${esc(d.estrutura || '—')} &nbsp;|&nbsp; <strong>SUBSTRATO:</strong> ${esc(d.substrato || '—')} &nbsp;|&nbsp; <strong>TIPO:</strong> ${esc(d.processo || '—')}</td>
          <td style="border:1px solid #0f172a;padding:5px 7px;"><strong>VEL. MÁQ.:</strong> ${esc(d.velMaquina || '—')} m/min &nbsp;|&nbsp; <strong>UMID.:</strong> ${esc(d.umidade || '—')}% &nbsp;|&nbsp; <strong>TEMP.:</strong> ${esc(d.temperatura || '—')}°C</td>
        </tr>
      </table>

      <!-- TABELA DE CORES / ESTAÇÕES -->
      <table style="width:100%;border-collapse:collapse;font-size:10px;margin-bottom:10px;">
        <tr style="background:#e2e8f0;font-weight:800;text-align:center;">
          <th style="border:1px solid #0f172a;padding:4px;">Nº</th>
          <th style="border:1px solid #0f172a;padding:4px;">COR</th>
          <th style="border:1px solid #0f172a;padding:4px;">LOTE</th>
          <th style="border:1px solid #0f172a;padding:4px;">VISCOSIDADE</th>
          <th style="border:1px solid #0f172a;padding:4px;">SECAGEM</th>
          <th style="border:1px solid #0f172a;padding:4px;">ANILOX (CÓD / LIN / BCM)</th>
          <th style="border:1px solid #0f172a;padding:4px;">DUPLA FACE</th>
          <th style="border:1px solid #0f172a;padding:4px;">CLICHÊ</th>
        </tr>
        ${rowsToShow.map((s) => `
          <tr>
            <td style="border:1px solid #0f172a;padding:4px;text-align:center;font-weight:800;">${s.numero || ''}</td>
            <td style="border:1px solid #0f172a;padding:4px;">${esc(s.cor || '')}</td>
            <td style="border:1px solid #0f172a;padding:4px;text-align:center;">${esc(s.lote || '')}</td>
            <td style="border:1px solid #0f172a;padding:4px;text-align:center;">${esc(s.viscosidade || '')}</td>
            <td style="border:1px solid #0f172a;padding:4px;text-align:center;">${esc(s.secagem || '')}</td>
            <td style="border:1px solid #0f172a;padding:4px;text-align:center;">${esc([s.aniloxCodigo, s.aniloxLinhas, s.aniloxBcm].filter(Boolean).join(' / '))}</td>
            <td style="border:1px solid #0f172a;padding:4px;">${esc(s.fitaDuplaFace || '')}</td>
            <td style="border:1px solid #0f172a;padding:4px;text-align:center;">${esc([s.clicheEspessura, s.clicheLinhas].filter(Boolean).join(' / '))}</td>
          </tr>
        `).join('')}
        <tr>
          <td colspan="8" style="border:1px solid #0f172a;padding:5px 7px;background:#f8fafc;">
            <strong>TEMPERATURAS (°C):</strong> Entre Cores: ${esc(temps.entreCores || '—')} | Final: ${esc(temps.final || '—')} | Calandra: ${esc(temps.calandra || '—')} | Bobina: ${esc(temps.bobina || '—')} | Verso: ${esc(temps.verso || '—')}
            <br/><strong>OBSERVAÇÕES:</strong> ${esc(d.observacoes || '—')}
          </td>
        </tr>
      </table>

      <!-- ANÁLISE TÉCNICA E AÇÕES -->
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:14px;">
        <tr>
          <td colspan="2" style="background:#0f2a4a;color:#fff;border:1px solid #0f2a4a;padding:5px 8px;font-weight:800;">
            ANÁLISE TÉCNICA DO LÍDER &amp; PLANO DE AÇÃO
          </td>
        </tr>
        <tr>
          <td colspan="2" style="border:1px solid #0f172a;padding:6px 8px;">
            <strong>ANÁLISE TÉCNICA DO LÍDER:</strong><br/>${esc(d.analiseTecnica || '—')}
          </td>
        </tr>
        <tr>
          <td style="width:50%;border:1px solid #0f172a;padding:6px 8px;vertical-align:top;">
            <strong>CAUSA RAIZ:</strong><br/>${esc(d.causaRaiz || '—')}
          </td>
          <td style="width:50%;border:1px solid #0f172a;padding:6px 8px;vertical-align:top;">
            <strong>AÇÃO CORRETIVA:</strong><br/>${esc(d.acaoCorretiva || '—')}
          </td>
        </tr>
        <tr>
          <td style="border:1px solid #0f172a;padding:6px 8px;vertical-align:top;">
            <strong>AÇÃO PREVENTIVA:</strong><br/>${esc(d.acaoPreventiva || '—')}
          </td>
          <td style="border:1px solid #0f172a;padding:6px 8px;vertical-align:top;">
            <strong>VERIFICAÇÃO DE EFICÁCIA:</strong><br/>${esc(d.verificacaoEficacia || '—')}
          </td>
        </tr>
        <tr>
          <td style="border:1px solid #0f172a;padding:6px 8px;">
            <strong>RESPONSÁVEL:</strong> ${esc(d.responsavel || '—')} &nbsp;|&nbsp; <strong>PRAZO:</strong> ${esc(d.prazo || '—')}
          </td>
          <td style="border:1px solid #0f172a;padding:6px 8px;background:${resBg};color:${resColor};font-weight:800;">
            RESULTADO FINAL: ${esc(resUpper)}
          </td>
        </tr>
      </table>

      <!-- ASSINATURA DO LÍDER / QUALIDADE -->
      <table style="width:100%;border-collapse:collapse;font-size:11px;">
        <tr>
          <td style="width:50%;border:1px solid #0f172a;padding:12px 14px;text-align:center;">
            <div style="min-height:22px;font-weight:800;color:#0f2a4a;">${esc(d.assinaturaLider || '')}</div>
            <div style="border-top:1px solid #0f172a;padding-top:4px;font-size:10px;font-weight:800;">
              ASSINATURA DO LÍDER DE IMPRESSÃO
            </div>
          </td>
          <td style="width:50%;border:1px solid #0f172a;padding:12px 14px;text-align:center;">
            <div style="min-height:22px;font-weight:800;color:#0f2a4a;">${esc(d.assinaturaQualidade || '')}</div>
            <div style="border-top:1px solid #0f172a;padding-top:4px;font-size:10px;font-weight:800;">
              ASSINATURA QUALIDADE
            </div>
          </td>
        </tr>
      </table>
      <div style="display:flex;justify-content:space-between;font-size:9px;color:#64748b;margin-top:6px;">
        <span>ACETECH Embalagens · FR-094 Rev.00</span>
        <span>Documento gerado via Sistema RAT · ${esc(todayBr())}</span>
      </div>
    </div>
  `;
}

async function gerarPdfDataUrlFromDados(dadosRat) {
  if (!window.html2canvas || !window.jspdf || !window.jspdf.jsPDF) {
    throw new Error('Bibliotecas jsPDF / html2canvas não carregaram.');
  }

  const logoDataUrl = await preloadLogoDataUrl();
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-12000px';
  host.style.top = '0';
  host.style.background = '#ffffff';
  host.innerHTML = buildPdfHtmlTemplate(dadosRat, logoDataUrl);
  document.body.appendChild(host);

  try {
    const target = host.firstElementChild;
    const renderToPdf = async (scale, quality) => {
      const canvas = await window.html2canvas(target, {
        scale,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        logging: false
      });
      const imgData = canvas.toDataURL('image/jpeg', quality);
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 6;
      const imgW = pageW - margin * 2;
      const imgH = (canvas.height * imgW) / canvas.width;

      let heightLeft = imgH;
      let position = margin;
      doc.addImage(imgData, 'JPEG', margin, position, imgW, imgH, undefined, 'FAST');
      heightLeft -= (pageH - margin * 2);

      while (heightLeft > 2) {
        position = heightLeft - imgH + margin;
        doc.addPage();
        doc.addImage(imgData, 'JPEG', margin, position, imgW, imgH, undefined, 'FAST');
        heightLeft -= (pageH - margin * 2);
      }

      return {
        pdfDataUrl: doc.output('datauristring'),
        paginas: doc.getNumberOfPages()
      };
    };

    let result = await renderToPdf(1.45, 0.80);
    if (result.pdfDataUrl.length > 820000) {
      result = await renderToPdf(1.15, 0.65);
    }
    if (result.pdfDataUrl.length > 820000) {
      result = await renderToPdf(0.95, 0.52);
    }
    return result;
  } finally {
    document.body.removeChild(host);
  }
}

async function gerarESalvarPdfNoFirestore(ratId, dadosRat) {
  const generated = await gerarPdfDataUrlFromDados(dadosRat);
  const fileName = buildPdfFilename(dadosRat);
  const pdfRef = {
    docId: ratId,
    arquivo: fileName,
    formato: 'application/pdf',
    paginas: generated.paginas,
    geradoEm: new Date().toISOString()
  };

  const updateObj = {
    pdfSalvo: true,
    pdfNome: fileName,
    pdfReferencia: pdfRef,
    pdfGeradoEm: firebase.firestore.FieldValue.serverTimestamp()
  };

  // Armazena o PDF em Base64 no Firestore se dentro do limite seguro do documento (< 880 KB)
  if (generated.pdfDataUrl && generated.pdfDataUrl.length < 880000) {
    updateObj.pdfDataUrl = generated.pdfDataUrl;
  }

  if (db && ratId) {
    await db.collection('rats').doc(ratId).update(updateObj);
  }

  return { pdfDataUrl: generated.pdfDataUrl, fileName };
}

function dataUriToUint8Array(dataUri) {
  const base64 = String(dataUri || '').split(',')[1] || '';
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

function triggerPdfDownload(pdfDataUrl, fileName) {
  const bytes = dataUriToUint8Array(pdfDataUrl);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || 'RAT_ACETECH.pdf';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function abrirModalComPdf(pdfDataUrl, fileName, tituloExtra) {
  const backdrop = document.getElementById('pdf-modal-backdrop');
  const body = document.getElementById('pdf-modal-body');
  const titleEl = document.getElementById('pdf-modal-title');
  const dlBtn = document.getElementById('pdf-modal-download');

  titleEl.textContent = (fileName || 'RAT.pdf') + (tituloExtra ? ' · ' + tituloExtra : '');
  dlBtn.onclick = () => triggerPdfDownload(pdfDataUrl, fileName);
  body.innerHTML = '<div style="padding:32px;font-weight:800;color:#0f2a4a;">Carregando visualização do PDF...</div>';
  backdrop.style.display = 'flex';

  try {
    if (window.pdfjsLib) {
      const bytes = dataUriToUint8Array(pdfDataUrl);
      const pdfDoc = await window.pdfjsLib.getDocument({ data: bytes, verbosity: 0 }).promise;
      body.innerHTML = '';
      for (let p = 1; p <= pdfDoc.numPages; p++) {
        const page = await pdfDoc.getPage(p);
        const vp = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.className = 'pdf-page-canvas';
        canvas.width = vp.width;
        canvas.height = vp.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        body.appendChild(canvas);
      }
    } else {
      body.innerHTML = `<iframe src="${pdfDataUrl}" style="width:100%;height:72vh;border:none;border-radius:8px;"></iframe>`;
    }
  } catch (err) {
    console.error('Erro ao renderizar preview PDF:', err);
    body.innerHTML = `
      <div style="padding:24px;text-align:center;">
        <p style="font-weight:800;color:#0f2a4a;">PDF pronto! Clique em BAIXAR PDF acima para abrir o arquivo completo.</p>
      </div>`;
  }
}

function fecharModalPdf() {
  document.getElementById('pdf-modal-backdrop').style.display = 'none';
}

function getCurrentRatDataSnapshot() {
  syncFichaFieldsFromState();
  return {
    ...state,
    cor: state.corFicha || getFirstStationField('cor'),
    lote: state.loteFicha || getFirstStationField('lote'),
    viscosidade: state.viscosidadeFicha || getFirstStationField('viscosidade')
  };
}

async function verPdfRatAtual() {
  try {
    if (currentPdfDataUrl && currentRatId) {
      await abrirModalComPdf(currentPdfDataUrl, buildPdfFilename(state), 'PDF Salvo no Firestore');
      return;
    }
    showNotice('warning', 'Gerando PDF oficial com jsPDF + html2canvas...');
    const dados = getCurrentRatDataSnapshot();
    if (currentRatId && db) {
      const res = await gerarESalvarPdfNoFirestore(currentRatId, dados);
      currentPdfDataUrl = res.pdfDataUrl;
      updatePdfButtonsState();
      await abrirModalComPdf(res.pdfDataUrl, res.fileName, 'PDF Salvo no Firestore');
    } else {
      const gen = await gerarPdfDataUrlFromDados(dados);
      await abrirModalComPdf(gen.pdfDataUrl, buildPdfFilename(dados), 'Pré-visualização');
    }
  } catch (err) {
    showNotice('error', 'Erro ao gerar/abrir PDF: ' + (err && err.message ? err.message : err));
  }
}

async function reverPdfRatAtual() {
  if (!currentPdfDataUrl) {
    await verPdfRatAtual();
    return;
  }
  await abrirModalComPdf(currentPdfDataUrl, buildPdfFilename(state), 'PDF Salvo (Firestore)');
}

async function baixarPdfRatAtual() {
  try {
    const dados = getCurrentRatDataSnapshot();
    const fileName = buildPdfFilename(dados);
    if (currentPdfDataUrl && currentRatId) {
      triggerPdfDownload(currentPdfDataUrl, fileName);
      return;
    }
    showNotice('warning', 'Gerando PDF para download...');
    if (currentRatId && db) {
      const res = await gerarESalvarPdfNoFirestore(currentRatId, dados);
      currentPdfDataUrl = res.pdfDataUrl;
      updatePdfButtonsState();
      triggerPdfDownload(res.pdfDataUrl, res.fileName);
    } else {
      const gen = await gerarPdfDataUrlFromDados(dados);
      triggerPdfDownload(gen.pdfDataUrl, fileName);
    }
    showNotice('success', 'PDF baixado com sucesso!');
  } catch (err) {
    showNotice('error', 'Erro ao baixar PDF: ' + (err && err.message ? err.message : err));
  }
}

async function reverPdfSalvo(ratId) {
  const rat = ratsList.find((r) => r.id === ratId);
  if (!rat) return;
  if (rat.pdfDataUrl) {
    await abrirModalComPdf(rat.pdfDataUrl, rat.pdfNome || buildPdfFilename(rat), 'PDF Salvo (sem regenerar)');
    return;
  }
  // Fallback caso tenha apenas pdfReferencia sem base64
  await verPdfDoRat(ratId);
}

async function verPdfDoRat(ratId) {
  const rat = ratsList.find((r) => r.id === ratId);
  if (!rat) return;
  try {
    if (rat.pdfDataUrl) {
      await abrirModalComPdf(rat.pdfDataUrl, rat.pdfNome || buildPdfFilename(rat), 'PDF Salvo');
      return;
    }
    showNotice('warning', 'Gerando e salvando referência do PDF no Firestore...');
    const res = await gerarESalvarPdfNoFirestore(rat.id, rat);
    await abrirModalComPdf(res.pdfDataUrl, res.fileName, 'PDF Salvo');
  } catch (err) {
    showNotice('error', 'Erro ao visualizar PDF: ' + (err && err.message ? err.message : err));
  }
}

async function baixarPdfDoRat(ratId) {
  const rat = ratsList.find((r) => r.id === ratId);
  if (!rat) return;
  try {
    if (rat.pdfDataUrl) {
      triggerPdfDownload(rat.pdfDataUrl, rat.pdfNome || buildPdfFilename(rat));
      return;
    }
    showNotice('warning', 'Gerando e salvando PDF para download...');
    const res = await gerarESalvarPdfNoFirestore(rat.id, rat);
    triggerPdfDownload(res.pdfDataUrl, res.fileName);
    showNotice('success', 'PDF baixado e salvo no Firestore!');
  } catch (err) {
    showNotice('error', 'Erro ao baixar PDF: ' + (err && err.message ? err.message : err));
  }
}

/* ==================== LEITOR PDF FR-032 (MANTIDO 100%) ==================== */
function normalizeKey(s) {
  return String(s || '').trim().toUpperCase().replace(/\s+/g, ' ');
}

function isNoise(s) {
  const k = normalizeKey(s);
  return !k || TEMPLATE_NOISE.has(k);
}

function stripLeading(text, patterns) {
  let out = String(text || '').trim();
  (patterns || []).forEach((re) => { out = out.replace(re, '').trim(); });
  return out;
}

function itemCenterX(it, colWidthHint) {
  const w = it.x2 - it.x;
  if (it.source === 'ann' && w > (colWidthHint || 180) * 1.15) return it.x + 4;
  return w > 0 ? (it.x + it.x2) / 2 : it.x + 2;
}

function itemCenterY(it) {
  if (it.source === 'ann') return it.y;
  return it.y - Math.max(1.8, Math.min(4.5, (it.h || 8) * 0.28));
}

function dedupeStrings(arr) {
  const out = [];
  for (const v of arr) {
    const t = String(v || '').trim();
    if (!t || isNoise(t)) continue;
    const norm = normalizeKey(t);
    if (!out.some((p) => normalizeKey(p) === norm)) out.push(t);
  }
  return out.join(' ').trim();
}

function collectBox(items, xMin, xMax, yMin, yMax, stripRes) {
  const colW = Math.max(30, xMax - xMin);
  const hits = items
    .filter((it) => {
      const cx = itemCenterX(it, colW);
      const cy = itemCenterY(it);
      return cx >= xMin && cx <= xMax && ((it.y >= yMin && it.y <= yMax) || (cy >= yMin && cy <= yMax));
    })
    .sort((a, b) => (a.y - b.y) || (a.x - b.x));
  return dedupeStrings(hits.map((h) => stripLeading(h.str, stripRes)));
}

function findAnchor(items, re, yMin, yMax, xMin, xMax) {
  return items.find((it) => it.y >= (yMin ?? 0) && it.y <= (yMax ?? 600) && it.x >= (xMin ?? 0) && it.x <= (xMax ?? 850) && re.test(it.str.trim()));
}

function hasMark(items, xMin, xMax, yMin, yMax) {
  return items.some((it) => {
    const cx = (it.x + it.x2) / 2;
    if (cx < xMin || cx > xMax || it.y < yMin || it.y > yMax) return false;
    const s = it.str.trim().toUpperCase();
    return s === 'X' || s === '✓' || s === '✔' || s === 'SIM' || s === 'ON' || s === 'YES';
  });
}

function splitFieldFromLine(items, labelRe, stopItemRe, stopSplitRe, yMin, yMax, xMax) {
  const anchor = findAnchor(items, labelRe, yMin, yMax);
  if (!anchor) return '';
  const same = anchor.str.match(/:\s*(.+)$/);
  if (same && same[1].trim() && !isNoise(same[1])) {
    const val = same[1].split(stopSplitRe)[0].trim();
    if (val && !isNoise(val)) return val;
  }
  const right = items
    .filter((it) => it !== anchor && Math.abs(it.y - anchor.y) <= 6 && it.x >= anchor.x2 - 2 && it.x < (xMax || 840))
    .sort((a, b) => a.x - b.x);
  const parts = [];
  for (const it of right) {
    const t = it.str.trim();
    if (stopItemRe.test(t)) break;
    if (!isNoise(t)) parts.push(t);
  }
  return dedupeStrings(parts);
}

async function extractPageGrid(page, vp, sx, sy) {
  const hSegs = [], vSegs = [];
  try {
    const ops = await page.getOperatorList();
    const constructOp = window.pdfjsLib && window.pdfjsLib.OPS ? window.pdfjsLib.OPS.constructPath : null;
    if (!constructOp) return { hSegs, vSegs };
    for (let i = 0; i < ops.fnArray.length; i++) {
      if (ops.fnArray[i] !== constructOp) continue;
      const bbox = ops.argsArray[i] && ops.argsArray[i][2];
      if (!bbox || bbox.length < 4) continue;
      const [vx1, vy1] = vp.convertToViewportPoint(bbox[0], bbox[1]);
      const [vx2, vy2] = vp.convertToViewportPoint(bbox[2], bbox[3]);
      const x1 = Math.min(vx1, vx2) * sx, x2 = Math.max(vx1, vx2) * sx;
      const y1 = Math.min(vy1, vy2) * sy, y2 = Math.max(vy1, vy2) * sy;
      if (Math.abs(y2 - y1) <= 2 && x2 - x1 >= 15) hSegs.push({ y: (y1 + y2) / 2, x1, x2 });
      if (Math.abs(x2 - x1) <= 2 && y2 - y1 >= 8) vSegs.push({ x: (x1 + x2) / 2, y1, y2 });
    }
  } catch (_) {}
  return { hSegs, vSegs };
}

function uniqueSorted(nums, tol) {
  const sorted = [...nums].sort((a, b) => a - b);
  const out = [];
  for (const n of sorted) {
    if (!out.length || n - out[out.length - 1] > tol) out.push(n);
  }
  return out;
}

function getVDividersAtY(grid, y) {
  return uniqueSorted(grid.vSegs.filter((s) => s.y1 <= y + 1 && s.y2 >= y - 1).map((s) => s.x), 2.5);
}

function getHLinesBetween(grid, yMin, yMax, minSpan) {
  return uniqueSorted(grid.hSegs.filter((s) => s.y >= yMin && s.y <= yMax && (s.x2 - s.x1) >= (minSpan || 200)).map((s) => s.y), 2.0);
}

function buildRowBounds(vectorLines, anchors, defaultStep, isCenteredLabel) {
  if (vectorLines.length === 9) {
    return Array.from({ length: 8 }, (_, i) => ({ top: vectorLines[i], bot: vectorLines[i + 1], mid: (vectorLines[i] + vectorLines[i + 1]) / 2 }));
  }
  if (vectorLines.length > 9) {
    for (let s = 0; s <= vectorLines.length - 9; s++) {
      const sl = vectorLines.slice(s, s + 9);
      const step = (sl[8] - sl[0]) / 8;
      if (Math.abs(step - defaultStep) <= defaultStep * 0.35 && sl.every((v, idx) => idx === 0 || Math.abs(v - sl[idx - 1] - step) <= step * 0.25)) {
        return Array.from({ length: 8 }, (_, i) => ({ top: sl[i], bot: sl[i + 1], mid: (sl[i] + sl[i + 1]) / 2 }));
      }
    }
  }
  const step = anchors[7] > anchors[0] ? (anchors[7] - anchors[0]) / 7 : defaultStep;
  return Array.from({ length: 8 }, (_, i) => {
    const mid = isCenteredLabel ? anchors[i] - 1.5 : anchors[i] - step * 0.19;
    return { top: mid - step / 2, bot: mid + step / 2, mid };
  });
}

function bucketItemsByNearestRow(items, rowBounds) {
  const buckets = Array.from({ length: 8 }, () => []);
  const minB = rowBounds[0].top - 4, maxB = rowBounds[7].bot + 4;
  for (const it of items) {
    const cy = itemCenterY(it);
    if (cy < minB || cy > maxB) continue;
    let bestIdx = 0, bestDist = Infinity;
    for (let i = 0; i < 8; i++) {
      const d = Math.abs(cy - rowBounds[i].mid);
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }
    if (bestDist <= (rowBounds[bestIdx].bot - rowBounds[bestIdx].top) * 0.72) buckets[bestIdx].push(it);
  }
  return buckets;
}

function collectFromRowBucket(bucket, xMin, xMax) {
  const colW = Math.max(25, xMax - xMin);
  const hits = bucket.filter((it) => { const cx = itemCenterX(it, colW); return cx >= xMin && cx <= xMax; }).sort((a, b) => (a.y - b.y) || (a.x - b.x));
  return dedupeStrings(hits.map((h) => h.str));
}

async function lerPdfFr032(file) {
  if (!window.pdfjsLib) {
    showNotice('error', 'Biblioteca PDF.js não carregou. Verifique a conexão com a internet.');
    return;
  }
  const btn = document.getElementById('btn-pick-pdf');
  btn.textContent = 'Lendo PDF...';
  btn.disabled = true;

  try {
    const buf = await file.arrayBuffer();
    const pdfDoc = await window.pdfjsLib.getDocument({ data: new Uint8Array(buf), verbosity: 0 }).promise;
    const baseW = 841.92, baseH = 595.32;
    const pageItems = [], pageGrids = [], pageTexts = [];
    const namedFields = {};

    for (let p = 1; p <= pdfDoc.numPages; p++) {
      const page = await pdfDoc.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      const sx = baseW / (vp.width || baseW);
      const sy = baseH / (vp.height || baseH);
      const items = [];
      const grid = await extractPageGrid(page, vp, sx, sy);

      const tc = await page.getTextContent();
      for (const it of tc.items) {
        if (!it.str || !it.str.trim()) continue;
        const tx = it.transform[4], ty = it.transform[5];
        const [vx1, vy1] = vp.convertToViewportPoint(tx, ty);
        const [vx2] = vp.convertToViewportPoint(tx + (it.width || 0), ty);
        const h = (it.height || Math.hypot(it.transform[2], it.transform[3]) || 8) * sy;
        items.push({ str: it.str.trim(), x: Math.min(vx1, vx2) * sx, x2: Math.max(vx1, vx2) * sx, y: vy1 * sy, h, source: 'text' });
      }

      const anns = await page.getAnnotations();
      for (const ann of anns) {
        let val = '';
        if (typeof ann.fieldValue === 'string' && ann.fieldValue.trim()) val = ann.fieldValue.trim();
        else if (ann.contentsObj && typeof ann.contentsObj.str === 'string' && ann.contentsObj.str.trim()) val = ann.contentsObj.str.trim();
        else if (typeof ann.contents === 'string' && ann.contents.trim()) val = ann.contents.trim();
        else if (ann.checkBox && ann.fieldValue && ann.fieldValue !== 'Off') val = 'X';

        if (ann.fieldName && val && val !== 'Off') namedFields[ann.fieldName.toLowerCase()] = val;
        if (val && val !== 'Off' && Array.isArray(ann.rect) && ann.rect.length === 4) {
          const [vx1, vy1] = vp.convertToViewportPoint(ann.rect[0], ann.rect[1]);
          const [vx2, vy2] = vp.convertToViewportPoint(ann.rect[2], ann.rect[3]);
          const minY = Math.min(vy1, vy2) * sy, maxY = Math.max(vy1, vy2) * sy;
          items.push({ str: val, x: Math.min(vx1, vx2) * sx, x2: Math.max(vx1, vx2) * sx, y: (minY + maxY) / 2, h: Math.max(6, maxY - minY), source: 'ann', fieldName: ann.fieldName || '' });
        }
      }

      pageItems.push(items);
      pageGrids.push(grid);
      pageTexts.push([...items].sort((a, b) => (a.y - b.y) || (a.x - b.x)).map((i) => i.str).join('\n'));
    }

    let p1Idx = -1, p2Idx = -1;
    pageTexts.forEach((txt, i) => {
      const u = txt.toUpperCase();
      if (u.includes('CASA DE TINTA') || u.includes('LOTE TINTA')) p2Idx = i;
      else if (u.includes('POSIÇÃO') || u.includes('POSICAO') || u.includes('TAMBOR') || u.includes('ANILOX')) p1Idx = i;
    });
    if (p1Idx === -1 && p2Idx === -1) { p1Idx = 0; if (pdfDoc.numPages > 1) p2Idx = 1; }

    const p1 = p1Idx >= 0 ? (pageItems[p1Idx] || []) : [];
    const p2 = p2Idx >= 0 ? (pageItems[p2Idx] || []) : [];
    const g1 = p1Idx >= 0 ? pageGrids[p1Idx] : { hSegs: [], vSegs: [] };
    const g2 = p2Idx >= 0 ? pageGrids[p2Idx] : { hSegs: [], vSegs: [] };
    const fromNamed = (...keys) => {
      for (const [k, v] of Object.entries(namedFields)) {
        if (keys.some((n) => k.includes(n))) return v;
      }
      return '';
    };

    const p1OpA = findAnchor(p1, /^O\.?P\.?\s*:?/i, 25, 130, 15, 180);
    const p1CliA = findAnchor(p1, /^CLIENTE\s*:?/i, 25, 130, 120, 330);
    const p1ItemA = findAnchor(p1, /^ITEM\s*:?/i, 25, 130, 240, 500);
    const p1OperA = findAnchor(p1, /^OPERADOR\s*:?/i, 25, 130, 460, 760);

    const p1HY = (p1CliA && p1CliA.y) || (p1OpA && p1OpA.y) || 63.8;
    const p1HV = getVDividersAtY(g1, p1HY - 1);
    const p1XS = (p1OpA && p1OperA && p1OperA.x > p1OpA.x) ? (p1OperA.x - p1OpA.x) / (603 - 44.5) : 1;
    const p1XO = p1OpA ? p1OpA.x - 44.5 * p1XS : 0;
    const mapX1 = (ox) => ox * p1XS + p1XO;

    let x1OpS = p1OpA ? p1OpA.x - 2 : mapX1(43.1);
    let x1CliS = p1CliA ? p1CliA.x - 2 : mapX1(207.0);
    let x1ItemS = p1ItemA ? p1ItemA.x - 2 : mapX1(338.5);
    let x1OperS = p1OperA ? p1OperA.x - 2 : mapX1(601.5);
    let x1End = mapX1(798.9);
    if (p1HV.length >= 5) {
      x1OpS = p1HV[0]; x1CliS = p1HV[1]; x1ItemS = p1HV[2]; x1OperS = p1HV[3]; x1End = p1HV[p1HV.length - 1];
    }
    const p1HH = getHLinesBetween(g1, p1HY - 14, p1HY + 10, 300);
    const p1HYMin = p1HH.length >= 2 ? p1HH[0] - 1 : p1HY - 9;
    const p1HYMax = p1HH.length >= 2 ? p1HH[1] + 1 : p1HY + 6;

    const p2CliA = findAnchor(p2, /^CLIENTE\s*:?/i, 20, 125, 15, 200);
    const p2DataA = findAnchor(p2, /^DATA\s*:?/i, 20, 125, 150, 360);
    const p2ProdA = findAnchor(p2, /^PRODUTO\s*:?/i, 20, 125, 310, 560);
    const p2OpA = findAnchor(p2, /^O\.?P\.?\s*:?/i, 20, 125, 510, 770);
    const p2TurnoA = findAnchor(p2, /^TURNO\s*:?/i, 45, 140, 15, 200);
    const p2ImpA = findAnchor(p2, /^IMPRESSORA\s*:?/i, 45, 140, 150, 380);

    const p2HY = (p2CliA && p2CliA.y) || (p2DataA && p2DataA.y) || 62.2;
    const p2HV = getVDividersAtY(g2, p2HY - 1);
    const p2XS = (p2CliA && p2OpA && p2OpA.x > p2CliA.x) ? (p2OpA.x - p2CliA.x) / (635.9 - 44.5) : 1;
    const p2XO = p2CliA ? p2CliA.x - 44.5 * p2XS : 0;
    const mapX2 = (ox) => ox * p2XS + p2XO;

    let x2CliS = p2CliA ? p2CliA.x - 2 : mapX2(43.1);
    let x2DataS = p2DataA ? p2DataA.x - 2 : mapX2(228.3);
    let x2ProdS = p2ProdA ? p2ProdA.x - 2 : mapX2(404.2);
    let x2OpS = p2OpA ? p2OpA.x - 2 : mapX2(634.4);
    let x2End = mapX2(798.9);
    if (p2HV.length >= 5) {
      x2CliS = p2HV[0]; x2DataS = p2HV[1]; x2ProdS = p2HV[2]; x2OpS = p2HV[3]; x2End = p2HV[p2HV.length - 1];
    }
    const p2HH = getHLinesBetween(g2, p2HY - 14, p2HY + 10, 300);
    const p2HYMin = p2HH.length >= 2 ? p2HH[0] - 1 : p2HY - 10;
    const p2HYMax = p2HH.length >= 2 ? p2HH[1] + 1 : p2HY + 7;

    const STOP_ITEM = /^(?:O\.?P\.?|CLIENTE|ITEM|PRODUTO|OPERADOR|DATA|TURNO|IMPRESSORA)\b/i;
    const STOP_SPLIT = /\b(?:O\.?P\.?|CLIENTE|ITEM|PRODUTO|OPERADOR|DATA|TURNO|IMPRESSORA)\s*:/i;

    currentRatId = null;
    currentPdfDataUrl = '';
    const next = initialState();
    next.op =
      collectBox(p1, x1OpS, x1CliS - 0.5, p1HYMin, p1HYMax, [/^(?:O\.?P\.?\s*:|O\.?P\.?(?=\s|$))/i]) ||
      splitFieldFromLine(p1, /^O\.?P\.?\s*:?/i, STOP_ITEM, STOP_SPLIT, 25, 130, x1CliS) ||
      collectBox(p2, x2OpS, x2End + 10, p2HYMin, p2HYMax, [/^(?:O\.?P\.?\s*:|O\.?P\.?(?=\s|$))/i]) ||
      splitFieldFromLine(p2, /^O\.?P\.?\s*:?/i, STOP_ITEM, STOP_SPLIT, 20, 125, x2End + 15) ||
      fromNamed('op', 'ordem');

    next.cliente =
      collectBox(p1, x1CliS, x1ItemS - 0.5, p1HYMin, p1HYMax, [/^CLIENTE\s*(?::|(?=\s|$))/i]) ||
      splitFieldFromLine(p1, /^CLIENTE\s*:?/i, STOP_ITEM, STOP_SPLIT, 25, 130, x1ItemS) ||
      collectBox(p2, x2CliS, x2DataS - 0.5, p2HYMin, p2HYMax, [/^CLIENTE\s*(?::|(?=\s|$))/i]) ||
      splitFieldFromLine(p2, /^CLIENTE\s*:?/i, STOP_ITEM, STOP_SPLIT, 20, 125, x2DataS) ||
      fromNamed('cliente');

    next.produto =
      collectBox(p1, x1ItemS, x1OperS - 0.5, p1HYMin, p1HYMax, [/^ITEM\s*(?::|(?=\s|$))/i]) ||
      splitFieldFromLine(p1, /^ITEM\s*:?/i, STOP_ITEM, STOP_SPLIT, 25, 130, x1OperS) ||
      collectBox(p2, x2ProdS, x2OpS - 0.5, p2HYMin, p2HYMax, [/^PRODUTO\s*(?::|(?=\s|$))/i]) ||
      splitFieldFromLine(p2, /^PRODUTO\s*:?/i, STOP_ITEM, STOP_SPLIT, 20, 125, x2OpS) ||
      fromNamed('produto', 'item');

    const operador =
      collectBox(p1, x1OperS, x1End + 15, p1HYMin, p1HYMax, [/^OPERADOR\s*(?::|(?=\s|$))/i]) ||
      splitFieldFromLine(p1, /^OPERADOR\s*:?/i, STOP_ITEM, STOP_SPLIT, 25, 130, x1End + 20) ||
      fromNamed('operador');
    next.operador = operador;

    const p2TY = (p2TurnoA && p2TurnoA.y) || 80;
    const turno =
      collectBox(p2, p2TurnoA ? p2TurnoA.x - 2 : x2CliS, p2ImpA ? p2ImpA.x - 0.5 : x2DataS, p2TY - 12, p2TY + 10, [/^TURNO\s*(?::|(?=\s|$))/i]) ||
      splitFieldFromLine(p2, /^TURNO\s*:?/i, STOP_ITEM, STOP_SPLIT, 45, 140, p2ImpA ? p2ImpA.x : x2DataS) ||
      fromNamed('turno');
    next.turno = turno;

    const horA = findAnchor(p1, /^HOR[ÁA]RIO$/i, 190, 265, 140, 280);
    const data1A = findAnchor(p1, /^DATA$/i, 200, 280, 140, 280);
    const horY = (horA && horA.y) || 222.5;
    const data1Y = (data1A && data1A.y) || 233.6;

    const dataPdf =
      collectBox(p2, x2DataS, x2ProdS - 0.5, p2HYMin, p2HYMax, [/^DATA\s*(?::|(?=\s|$))/i]) ||
      splitFieldFromLine(p2, /^DATA\s*:?/i, STOP_ITEM, STOP_SPLIT, 20, 125, x2ProdS) ||
      collectBox(p1, mapX1(272.7), mapX1(338.5), data1Y - 8, data1Y + 5, [/^DATA\s*(?::|(?=\s|$))/i]) ||
      collectBox(p1, mapX1(272.7), x1End + 10, data1Y - 8, data1Y + 5, [/^DATA\s*(?::|(?=\s|$))/i]) ||
      fromNamed('data');
    if (dataPdf) next.data = dataPdf;

    next.hora =
      collectBox(p1, mapX1(272.7), mapX1(338.5), horY - 8, horY + 5, [/^HOR[ÁA]RIO\s*(?::|(?=\s|$))/i]) ||
      collectBox(p1, mapX1(272.7), x1End + 10, horY - 8, horY + 5, [/^HOR[ÁA]RIO\s*(?::|(?=\s|$))/i]) ||
      fromNamed('hora', 'horario');
    if (next.hora) next.tempoAcerto[0].inicio = next.hora;

    let imp = fromNamed('impressora');
    if (!imp) {
      const impRowY = p1HY + 11;
      if (hasMark(p1, mapX1(43), mapX1(150), impRowY - 8, impRowY + 7) || hasMark(p2, mapX2(335), mapX2(365), p2TY - 10, p2TY + 8)) {
        imp = 'COMEXI GRANDES FORMATOS';
      } else if (hasMark(p1, mapX1(151), mapX1(272), impRowY - 8, impRowY + 7) || hasMark(p1, mapX1(273), mapX1(437), impRowY - 8, impRowY + 7) || hasMark(p2, mapX2(398), mapX2(536), p2TY - 10, p2TY + 8)) {
        imp = 'COMEXI FLEXOTEC';
      } else if (hasMark(p2, mapX2(270), mapX2(335), p2TY - 10, p2TY + 8)) {
        imp = 'CARNEVALLI';
      }
    }
    next.impressoraNo = imp;
    next.maquina = imp;

    const np = fromNamed('processo').toUpperCase();
    if (np.includes('INT')) next.processo = 'INTERNO';
    else if (np.includes('EXT')) next.processo = 'EXTERNO';
    else {
      const impRowY = p1HY + 11;
      if (hasMark(p1, mapX1(503), mapX1(634), impRowY - 8, impRowY + 7)) next.processo = 'INTERNO';
      else if (hasMark(p1, mapX1(635), mapX1(799), impRowY - 8, impRowY + 7)) next.processo = 'EXTERNO';
    }

    const tamborA = findAnchor(p1, /^TAMBOR/i, 88, 130, 540, 680);
    const entreA = findAnchor(p1, /^ENTRE CORES$/i, 100, 175, 540, 680);
    const finalA = findAnchor(p1, /^FINAL$/i, 120, 195, 540, 680);
    const calA = findAnchor(p1, /^CALANDRA$/i, 140, 215, 540, 680);
    const velA = findAnchor(p1, /^VELOC/i, 165, 240, 540, 680);

    const valXMin = mapX1(667.4), valXMax = x1End + 10;
    const tempCenters = [
      { key: 'tambor', y: ((tamborA && tamborA.y) || 106.6) - 2 },
      { key: 'entreCores', y: ((entreA && entreA.y) || 128.7) - 2 },
      { key: 'final', y: ((finalA && finalA.y) || 150.7) - 2 },
      { key: 'calandra', y: ((calA && calA.y) || 172.8) - 2 },
      { key: 'velocidade', y: ((velA && velA.y) || 194.9) - 2 }
    ];
    const tempVals = { tambor: [], entreCores: [], final: [], calandra: [], velocidade: [] };
    for (const it of p1) {
      const cx = itemCenterX(it, valXMax - valXMin);
      const cy = itemCenterY(it);
      if (cx < valXMin || cx > valXMax || cy < tempCenters[0].y - 14 || cy > tempCenters[4].y + 14 || isNoise(it.str)) continue;
      let bestK = 'entreCores', bestD = Infinity;
      for (const tc of tempCenters) {
        const d = Math.abs(cy - tc.y);
        if (d < bestD) { bestD = d; bestK = tc.key; }
      }
      if (bestD <= 13) tempVals[bestK].push(it.str.trim());
    }
    next.temperaturas.entreCores = dedupeStrings(tempVals.entreCores) || fromNamed('entre_cores', 'entrecore');
    next.temperaturas.final = dedupeStrings(tempVals.final) || fromNamed('secagem_final', 'final');
    next.temperaturas.calandra = dedupeStrings(tempVals.calandra) || fromNamed('calandra');
    next.velMaquina = dedupeStrings(tempVals.velocidade) || fromNamed('veloc', 'vel_');

    const largA = findAnchor(p1, /^Largura do Filme/i, 260, 450, 30, 180);
    const espA = findAnchor(p1, /^Espessura/i, 280, 470, 30, 180);
    const assA = findAnchor(p1, /^ASSINATURA RESPONS[ÁA]VEL/i, 430, 595, 30, 290);
    const camA = findAnchor(p1, /^CAMISA UTILIZADA/i, 160, 265, 30, 150);

    const largY = (largA && largA.y) || 350.8;
    const espY = (espA && espA.y) || 368.1;
    const assY = (assA && assA.y) || 556.4;
    const camY = (camA && camA.y) || 211.5;

    const largura = collectBox(p1, mapX1(272.7), x1End + 10, largY - 9, largY + 6) || fromNamed('largura');
    const espessura = collectBox(p1, mapX1(272.7), x1End + 10, espY - 9, espY + 6) || fromNamed('espessura');
    const assinaturaP1 =
      collectBox(p1, mapX1(272.7), x1End + 10, assY - 12, assY + 8) ||
      collectBox(p1, assA ? assA.x - 2 : mapX1(43.1), x1End + 10, assY - 12, assY + 8, [/^ASSINATURA RESPONS[ÁA]VEL PELA LIBERA[ÇC][ÃA]O BOBINAS\s*:?/i]) ||
      fromNamed('assinatura');
    const camisa = camA
      ? (collectBox(p1, camA.x2 + 1, mapX1(380), camY - 8, camY + 6, [/^CAMISA UTILIZADA\s*:?/i]) ||
         collectBox(p1, camA.x - 2, mapX1(380), camY - 8, camY + 6, [/^CAMISA UTILIZADA\s*:?/i]))
      : '';

    next.umidade = fromNamed('umidade');
    next.temperatura = fromNamed('temperatura_ambiente', 'temp_ambiente');
    next.substrato = fromNamed('substrato');
    next.estrutura = fromNamed('estrutura');
    next.adesivo = fromNamed('adesivo');
    next.gramatura = fromNamed('gramatura');

    const obsParts = [];
    if (operador) obsParts.push('Operador: ' + operador);
    if (turno) obsParts.push('Turno: ' + turno);
    if (largura) obsParts.push('Largura: ' + largura);
    if (espessura) obsParts.push('Espessura: ' + espessura);
    if (camisa) obsParts.push('Camisa: ' + camisa);
    if (assinaturaP1) obsParts.push('Responsável: ' + assinaturaP1);
    next.observacoes = obsParts.join(' | ');

    const p1DefaultY = [101.4, 112.5, 123.5, 134.5, 145.6, 156.6, 167.7, 178.7];
    const p1RowAnchors = Array.from({ length: 8 }, (_, i) => {
      const f = findAnchor(p1, new RegExp('^' + (i + 1) + '$'), 88, 200, mapX1(42), mapX1(78));
      return f ? f.y : p1DefaultY[i];
    });
    const p1VecH = getHLinesBetween(g1, p1RowAnchors[0] - 14, p1RowAnchors[7] + 10, 450);
    const p1Bounds = buildRowBounds(p1VecH, p1RowAnchors, 11.04, false);
    const p1Buckets = bucketItemsByNearestRow(p1, p1Bounds);
    const p1TV = getVDividersAtY(g1, p1Bounds[2].mid);
    let p1CorMin = mapX1(77.8), p1AnxMin = mapX1(249.5), p1DupMin = mapX1(305.6), p1DenMin = mapX1(371.3), p1VisMin = mapX1(437.1), p1SecMin = mapX1(502.9), p1TmpMin = mapX1(568.6);
    if (p1TV.length >= 9) {
      const ci = p1TV.findIndex((x) => x > mapX1(65) && x < mapX1(120));
      if (ci >= 1 && ci + 6 < p1TV.length) {
        p1CorMin = p1TV[ci]; p1AnxMin = p1TV[ci + 1]; p1DupMin = p1TV[ci + 2]; p1DenMin = p1TV[ci + 3];
        p1VisMin = p1TV[ci + 4]; p1SecMin = p1TV[ci + 5]; p1TmpMin = p1TV[ci + 6];
      }
    }

    const p2DefaultY = [132.7, 187.9, 243.2, 298.4, 353.6, 408.8, 464.0, 519.2];
    const p2RowAnchors = Array.from({ length: 8 }, (_, i) => {
      const f = findAnchor(p2, new RegExp('^' + (i + 1) + '$'), 100, 546, mapX2(40), mapX2(65));
      return f ? f.y : p2DefaultY[i];
    });
    const p2VecH = getHLinesBetween(g2, p2RowAnchors[0] - 35, p2RowAnchors[7] + 35, 450);
    const p2Bounds = buildRowBounds(p2VecH, p2RowAnchors, 55.2, true);
    const p2Buckets = bucketItemsByNearestRow(p2, p2Bounds);
    const p2TV = getVDividersAtY(g2, p2Bounds[0].mid);
    let p2CorMin = mapX2(62.0), p2ForMin = mapX2(100.6), p2VisMin = mapX2(404.2), p2SecMin = mapX2(470.0), p2R1VisMin = mapX2(535.8), p2R1SecMin = mapX2(601.5), p2R2VisMin = mapX2(667.3);
    if (p2TV.length >= 11) {
      const ci = p2TV.findIndex((x) => x > mapX2(55) && x < mapX2(80));
      if (ci >= 1 && ci + 9 < p2TV.length) {
        p2CorMin = p2TV[ci]; p2ForMin = p2TV[ci + 1];
        p2VisMin = p2TV[ci + 5]; p2SecMin = p2TV[ci + 6]; p2R1VisMin = p2TV[ci + 7]; p2R1SecMin = p2TV[ci + 8]; p2R2VisMin = p2TV[ci + 9];
      }
    }

    function splitAnilox(raw) {
      const clean = String(raw || '').trim();
      if (!clean) return { codigo: '', linhas: '', bcm: '' };
      const parts = clean.split(/\s*(?:\/(?![cC][mM]\b)|\|)\s*/).map((s) => s.trim()).filter(Boolean);
      if (parts.length >= 3) return { codigo: parts[0], linhas: parts[1], bcm: parts[2] };
      if (parts.length === 2) {
        if (/^\d+(?:\s*l\/cm)?$/i.test(parts[0])) return { codigo: '', linhas: parts[0], bcm: parts[1] };
        return { codigo: parts[0], linhas: parts[1], bcm: '' };
      }
      if (/bcm/i.test(clean)) return { codigo: '', linhas: '', bcm: clean };
      if (/l\s*\/\s*cm|lin/i.test(clean)) return { codigo: '', linhas: clean, bcm: '' };
      return { codigo: clean, linhas: '', bcm: '' };
    }

    let stationsCount = 0;
    for (let i = 0; i < 8; i++) {
      const b1 = p1Buckets[i], b2 = p2Buckets[i];
      const p1Cor = collectFromRowBucket(b1, p1CorMin, p1AnxMin - 0.5);
      const p1Anx = collectFromRowBucket(b1, p1AnxMin, p1DupMin - 0.5);
      const p1Df = collectFromRowBucket(b1, p1DupMin, p1DenMin - 0.5);
      const p1Vis = collectFromRowBucket(b1, p1VisMin, p1SecMin - 0.5);
      const p1Sec = collectFromRowBucket(b1, p1SecMin, p1TmpMin - 0.5);

      const p2Cor = collectFromRowBucket(b2, p2CorMin, p2ForMin - 0.5);
      const p2Vis = collectFromRowBucket(b2, p2VisMin, p2SecMin - 0.5) || collectFromRowBucket(b2, p2R1VisMin, p2R1SecMin - 0.5);
      const p2Sec = collectFromRowBucket(b2, p2SecMin, p2R1VisMin - 0.5) || collectFromRowBucket(b2, p2R1SecMin, p2R2VisMin - 0.5);

      const cor = p1Cor || p2Cor;
      const visc = p2Vis || p1Vis;
      const sec = p2Sec || p1Sec;
      if (cor || p1Anx || p1Df || visc || sec) stationsCount++;
      const anx = splitAnilox(p1Anx);
      next.stations[i] = {
        numero: i + 1, cor, lote: '', viscosidade: visc, secagem: sec,
        aniloxCodigo: anx.codigo, aniloxLinhas: anx.linhas, aniloxBcm: anx.bcm,
        fitaDuplaFace: p1Df, clicheEspessura: '', clicheLinhas: ''
      };
    }

    next.corFicha = next.stations.map((s) => s.cor).filter(Boolean).join(', ');
    next.viscosidadeFicha = next.stations.map((s) => s.viscosidade).filter(Boolean).join(', ');

    state = next;
    renderRat();
    renderFichasList();

    const filledCount = [next.op, next.cliente, next.produto, dataPdf, next.hora, next.impressoraNo, next.velMaquina, next.processo, next.temperaturas.entreCores, next.temperaturas.final, next.temperaturas.calandra, operador, turno, largura, espessura].filter(Boolean).length;
    const meta = document.getElementById('upload-meta');
    meta.textContent = `Arquivo: ${file.name} • ${pdfDoc.numPages} pág(s) • ${filledCount} campos e ${stationsCount} cor(es) extraídos`;
    meta.style.display = 'inline-block';

    if (filledCount === 0 && stationsCount === 0) {
      showNotice('warning', 'PDF lido pelo PDF.js, mas nenhum campo preenchido em texto ou formulário foi detectado.');
    } else {
      showNotice('success', `PDF "${file.name}" lido com PDF.js! FR-094 preenchido automaticamente.`);
    }
  } catch (err) {
    showNotice('error', 'Erro ao ler o PDF com PDF.js: ' + (err && err.message ? err.message : err));
  } finally {
    btn.textContent = 'SELECIONAR PDF FR-032';
    btn.disabled = false;
  }
}

function limparTudo() {
  currentRatId = null;
  currentPdfDataUrl = '';
  state = initialState();
  renderRat();
  renderFichasList();
  document.getElementById('upload-meta').style.display = 'none';
  showNotice('success', 'Formulário limpo. Selecione uma ficha ou envie um PDF do FR-032.');
}

window.addEventListener('DOMContentLoaded', () => {
  const enterBtn = document.getElementById('intro-enter-btn');
  if (enterBtn) enterBtn.addEventListener('click', enterApp);
  if (!String(state.data || '').trim()) state.data = todayBr();

  document.querySelectorAll('[data-r]').forEach((el) => {
    const key = el.getAttribute('data-r');
    const sync = () => {
      state[key] = el.value;
      if (key === 'maquina') {
        state.impressoraNo = el.value;
        const impEl = document.getElementById('r-impressora');
        if (impEl) impEl.value = el.value;
      } else if (key === 'impressoraNo') {
        state.maquina = el.value;
        const maqEl = document.getElementById('r-maquina');
        if (maqEl) maqEl.value = el.value;
      }
    };
    el.addEventListener('input', sync);
    el.addEventListener('change', sync);
  });

  const fileInput = document.getElementById('pdf-file-input');
  fileInput.addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) lerPdfFr032(f);
    e.target.value = '';
  });

  const dz = document.getElementById('drop-zone');
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault(); dz.classList.remove('dragover');
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) lerPdfFr032(f);
  });

  renderRat();
  initFirestore();
  startRealtimeListeners();
});
