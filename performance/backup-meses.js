/* Acetech - Backup das fichas por semana/mes e performance mensal.
 * Usa as fichas ja carregadas pelo modulo Performance (colecao fichas_controle).
 * Nao apaga nem altera nada no banco: apenas baixa arquivos pelo navegador.
 * A pagina Performance ja e restrita a admin/lideranca pelo auth.js.
 */
(function () {
  'use strict';
  var MESES = ['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  var MESES_LABEL = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  var hoje = new Date();
  var estado = { ano: hoje.getFullYear(), mes: hoje.getMonth() + 1, semana: semanaDoDia(hoje.getDate()) };
  var ultimaAssinatura = '';

  function semanaDoDia(dia) { return Math.min(5, Math.ceil(dia / 7)); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  // Data da ficha: prefere o campo "data" preenchido no Controle de Processo;
  // se nao houver, usa a data normalizada pelo Performance.
  function dataDaFicha(f) {
    var raw = (f && f.raw) || {};
    var candidatos = [raw.data, f && f.dataIso, raw.dataHora, raw.atualizadoEm, raw.criadoEm];
    for (var i = 0; i < candidatos.length; i++) {
      var v = candidatos[i];
      if (!v) continue;
      if (typeof v === 'string') {
        var m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) return { ano: +m[1], mes: +m[2], dia: +m[3], iso: m[1] + '-' + m[2] + '-' + m[3] };
        var br = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (br) return { ano: +br[3], mes: +br[2], dia: +br[1], iso: br[3] + '-' + pad(+br[2]) + '-' + pad(+br[1]) };
      }
      var dt = null;
      if (v && typeof v.toDate === 'function') dt = v.toDate();
      else if (v && typeof v.seconds === 'number') dt = new Date(v.seconds * 1000);
      if (dt && !isNaN(dt.getTime())) {
        return { ano: dt.getFullYear(), mes: dt.getMonth() + 1, dia: dt.getDate(),
                 iso: dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()) };
      }
    }
    return null;
  }

  function todasFichas() {
    var lista = (typeof fichas !== 'undefined' && Array.isArray(fichas)) ? fichas : [];
    return lista.map(function (f) { return { ficha: f, data: dataDaFicha(f) }; })
                .filter(function (x) { return !!x.data; });
  }

  function fichasDoPeriodo(ano, mes, semana) {
    return todasFichas().filter(function (x) {
      return x.data.ano === ano && x.data.mes === mes &&
             (semana === 0 || semanaDoDia(x.data.dia) === semana);
    }).sort(function (a, b) { return a.data.iso < b.data.iso ? -1 : 1; });
  }

  function media(valores) {
    var v = valores.filter(function (n) { return typeof n === 'number' && isFinite(n); });
    return v.length ? v.reduce(function (s, n) { return s + n; }, 0) / v.length : null;
  }
  function fmt(n, casas) { return n === null || n === undefined ? '—' : Number(n).toFixed(casas == null ? 2 : casas).replace('.', ','); }
  function fmtMin(n) { return n === null || n === undefined ? '—' : Math.round(n) + ' min'; }

  function indicadores(itens) {
    var fs = itens.map(function (x) { return x.ficha; });
    var deltaCasa = [], deltaMaq = [];
    fs.forEach(function (f) {
      (f.stations || []).forEach(function (s) {
        if (s.deltaCasaPreenchido && typeof s.deltaCasaValorReal === 'number') deltaCasa.push(s.deltaCasaValorReal);
        if (s.deltaMaqPreenchido && typeof s.deltaMaquina === 'number') deltaMaq.push(s.deltaMaquina);
      });
    });
    var aprovadas = fs.filter(function (f) { return f.status === 'aprovado'; }).length;
    return {
      total: fs.length,
      aprovadas: aprovadas,
      pctAprovadas: fs.length ? (aprovadas / fs.length) * 100 : null,
      deltaCasaMedio: media(deltaCasa),
      deltaMaquinaMedio: media(deltaMaq),
      tempoAcertoMedio: media(fs.map(function (f) { return f.tempoAcertoMin; })),
      tempoAcertoTotal: fs.reduce(function (s, f) { return s + (f.tempoAcertoMin || 0); }, 0),
      dentroMeta: fs.filter(function (f) { return (f.tempoAcertoMin || 0) <= 30; }).length
    };
  }

  function nomeArquivo(ext) {
    var semana = estado.semana === 0 ? 'mes-completo' : 'semana-' + pad(estado.semana);
    return 'backup-fichas-' + estado.ano + '-' + pad(estado.mes) + '-' + MESES[estado.mes - 1] + '-' + semana + '.' + ext;
  }
  function caminhoSugerido(ext) {
    var semana = estado.semana === 0 ? 'mes-completo' : 'semana-' + pad(estado.semana);
    return 'backup-fichas/' + estado.ano + '/' + pad(estado.mes) + '-' + MESES[estado.mes - 1] + '/' + semana + '.' + ext;
  }

  function baixar(nome, conteudo, tipo) {
    var blob = new Blob([conteudo], { type: tipo });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function serializar(valor) {
    if (valor && typeof valor.toDate === 'function') return valor.toDate().toISOString();
    if (valor && typeof valor.seconds === 'number' && Object.keys(valor).length <= 2) {
      return new Date(valor.seconds * 1000).toISOString();
    }
    if (Array.isArray(valor)) return valor.map(serializar);
    if (valor && typeof valor === 'object') {
      var out = {};
      Object.keys(valor).forEach(function (k) { out[k] = serializar(valor[k]); });
      return out;
    }
    return valor;
  }

  window.baixarBackupFichasJson = function () {
    var itens = fichasDoPeriodo(estado.ano, estado.mes, estado.semana);
    if (!itens.length) { alert('Nenhuma ficha nesse período.'); return; }
    var payload = {
      empresa: 'ACETECH Embalagens',
      tipo: 'Backup das fichas do Controle de Processo',
      periodo: {
        ano: estado.ano, mes: estado.mes, mesNome: MESES_LABEL[estado.mes - 1],
        semana: estado.semana === 0 ? 'mês completo' : estado.semana,
        organizacaoSugerida: caminhoSugerido('json')
      },
      geradoEm: new Date().toISOString(),
      totalFichas: itens.length,
      indicadores: indicadores(itens),
      fichas: itens.map(function (x) {
        return { id: x.ficha.id, dataFicha: x.data.iso, dadosCompletos: serializar(x.ficha.raw || {}) };
      })
    };
    baixar(nomeArquivo('json'), JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  };

  window.baixarBackupFichasCsv = function () {
    var itens = fichasDoPeriodo(estado.ano, estado.mes, estado.semana);
    if (!itens.length) { alert('Nenhuma ficha nesse período.'); return; }
    var cab = ['data','semana','op','cliente','produto','colorista','maquina','turno','status','delta_casa','delta_maquina','tempo_acerto_min','tempo_total_min','id'];
    var linhas = itens.map(function (x) {
      var f = x.ficha;
      return [x.data.iso, semanaDoDia(x.data.dia), f.op, f.cliente, f.produto, f.operador, f.maquina, f.turno,
              f.status, f.deltaCasaE, f.deltaMaqE == null ? '' : f.deltaMaqE, f.tempoAcertoMin, f.tempoTotalMin, f.id]
        .map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(';');
    });
    baixar(nomeArquivo('csv'), '\ufeff' + cab.join(';') + '\n' + linhas.join('\n'), 'text/csv;charset=utf-8');
  };

  window.bmMudar = function (campo, valor) {
    estado[campo] = parseInt(valor, 10);
    ultimaAssinatura = '';
    renderizar(true);
  };

  function graficoMeses(resumos) {
    var max = Math.max.apply(null, resumos.map(function (r) { return r.ind.total; }).concat([1]));
    var w = 720, h = 220, base = 180, largura = w / 12;
    var barras = resumos.map(function (r, i) {
      var altura = Math.max(2, (r.ind.total / max) * 140);
      var x = i * largura + largura / 2;
      var cor = (i + 1 === estado.mes) ? '#16a34a' : '#1d4ed8';
      return '<rect x="' + (x - 18) + '" y="' + (base - altura) + '" width="36" height="' + altura + '" rx="3" fill="' + cor + '"/>' +
        '<text x="' + x + '" y="' + (base - altura - 6) + '" text-anchor="middle" font-size="11" font-weight="bold">' + r.ind.total + '</text>' +
        '<text x="' + x + '" y="' + (base + 18) + '" text-anchor="middle" font-size="10">' + MESES_LABEL[i].slice(0, 3) + '</text>';
    }).join('');
    return '<div class="bm-chart"><svg viewBox="0 0 ' + w + ' ' + h + '" style="min-width:640px;width:100%">' + barras +
      '<line x1="0" y1="' + base + '" x2="' + w + '" y2="' + base + '" stroke="#94a3b8"/></svg></div>' +
      '<p class="bm-note">Barras = total de fichas por mês em ' + estado.ano + '. A barra verde é o mês selecionado.</p>';
  }

  function renderizar(forcar) {
    var painel = document.getElementById('tab-backup-meses');
    if (!painel) return;
    var assinatura = todasFichas().length + '|' + estado.ano + '|' + estado.mes + '|' + estado.semana;
    if (!forcar && assinatura === ultimaAssinatura) return;
    ultimaAssinatura = assinatura;

    var anos = [];
    todasFichas().forEach(function (x) { if (anos.indexOf(x.data.ano) === -1) anos.push(x.data.ano); });
    if (anos.indexOf(estado.ano) === -1) anos.push(estado.ano);
    anos.sort();

    var itensPeriodo = fichasDoPeriodo(estado.ano, estado.mes, estado.semana);
    var itensMes = fichasDoPeriodo(estado.ano, estado.mes, 0);
    var indMes = indicadores(itensMes);
    var mesAnterior = estado.mes === 1 ? { ano: estado.ano - 1, mes: 12 } : { ano: estado.ano, mes: estado.mes - 1 };
    var indAnterior = indicadores(fichasDoPeriodo(mesAnterior.ano, mesAnterior.mes, 0));

    var semanas = [1,2,3,4,5].map(function (s) {
      return { semana: s, ind: indicadores(fichasDoPeriodo(estado.ano, estado.mes, s)) };
    }).filter(function (s) { return s.ind.total > 0; });
    var semanasComTempo = semanas.filter(function (s) { return s.ind.tempoAcertoMedio !== null; });
    var melhor = semanasComTempo.slice().sort(function (a, b) { return a.ind.tempoAcertoMedio - b.ind.tempoAcertoMedio; })[0];
    var pior = semanasComTempo.slice().sort(function (a, b) { return b.ind.tempoAcertoMedio - a.ind.tempoAcertoMedio; })[0];

    var resumosAno = MESES_LABEL.map(function (_, i) {
      return { mes: i + 1, ind: indicadores(fichasDoPeriodo(estado.ano, i + 1, 0)) };
    });

    function comparacao(atual, anterior, menorMelhor) {
      if (atual === null || anterior === null || anterior === 0) return 'sem comparação';
      var dif = ((atual - anterior) / anterior) * 100;
      var seta = dif > 0 ? '▲' : (dif < 0 ? '▼' : '●');
      return seta + ' ' + fmt(Math.abs(dif), 1) + '% vs. mês anterior';
    }

    painel.innerHTML =
      '<div class="card"><strong>💾 Backup das fichas — por semana e mês</strong>' +
      '<p class="bm-note">Escolha o período e baixe o arquivo completo das fichas do Controle de Processo. ' +
      'Semana 01 = dias 1 a 7, Semana 02 = dias 8 a 14, e assim por diante. Nada é apagado do banco.</p>' +
      '<div class="bm-controls">' +
        '<div><label>Ano</label><select onchange="bmMudar(\'ano\',this.value)">' +
          anos.map(function (a) { return '<option value="' + a + '"' + (a === estado.ano ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></div>' +
        '<div><label>Mês</label><select onchange="bmMudar(\'mes\',this.value)">' +
          MESES_LABEL.map(function (m, i) { return '<option value="' + (i + 1) + '"' + (i + 1 === estado.mes ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div>' +
        '<div><label>Semana</label><select onchange="bmMudar(\'semana\',this.value)">' +
          '<option value="0"' + (estado.semana === 0 ? ' selected' : '') + '>Mês completo</option>' +
          [1,2,3,4,5].map(function (s) { return '<option value="' + s + '"' + (s === estado.semana ? ' selected' : '') + '>Semana ' + pad(s) + '</option>'; }).join('') +
        '</select></div>' +
      '</div>' +
      '<p><strong>' + itensPeriodo.length + ' ficha(s)</strong> nesse período.</p>' +
      '<div class="bm-path">Organização sugerida: ' + esc(caminhoSugerido('json')) + '</div>' +
      '<div class="bm-actions">' +
        '<button type="button" class="btn btn-blue" onclick="baixarBackupFichasJson()">⬇️ Baixar arquivo completo (JSON)</button>' +
        '<button type="button" class="btn" onclick="baixarBackupFichasCsv()">⬇️ Baixar planilha (CSV)</button>' +
      '</div></div>' +

      '<div class="card"><strong>📅 Performance de ' + MESES_LABEL[estado.mes - 1] + ' de ' + estado.ano + '</strong>' +
      '<div class="kpi-grid" style="margin-top:12px">' +
        '<div class="card"><div class="kpi-title">Fichas no mês</div><div class="kpi-value">' + indMes.total + '</div><div class="kpi-sub">' + comparacao(indMes.total, indAnterior.total) + '</div></div>' +
        '<div class="card"><div class="kpi-title">Delta Casa médio</div><div class="kpi-value">' + fmt(indMes.deltaCasaMedio) + '</div><div class="kpi-sub">' + comparacao(indMes.deltaCasaMedio, indAnterior.deltaCasaMedio, true) + '</div></div>' +
        '<div class="card"><div class="kpi-title">Delta Máquina médio</div><div class="kpi-value">' + fmt(indMes.deltaMaquinaMedio) + '</div><div class="kpi-sub">' + comparacao(indMes.deltaMaquinaMedio, indAnterior.deltaMaquinaMedio, true) + '</div></div>' +
        '<div class="card"><div class="kpi-title">Tempo de acerto médio</div><div class="kpi-value">' + fmtMin(indMes.tempoAcertoMedio) + '</div><div class="kpi-sub">' + comparacao(indMes.tempoAcertoMedio, indAnterior.tempoAcertoMedio, true) + '</div></div>' +
        '<div class="card"><div class="kpi-title">Dentro da meta (até 30 min)</div><div class="kpi-value">' + indMes.dentroMeta + '/' + indMes.total + '</div><div class="kpi-sub">Aprovadas: ' + indMes.aprovadas + ' (' + fmt(indMes.pctAprovadas, 1) + '%)</div></div>' +
      '</div>' +
      (melhor ? '<p>🏆 <strong>Melhor semana:</strong> Semana ' + pad(melhor.semana) + ' — acerto médio de ' + fmtMin(melhor.ind.tempoAcertoMedio) +
        ' em ' + melhor.ind.total + ' ficha(s).<br>⚠️ <strong>Semana que mais demorou:</strong> Semana ' + pad(pior.semana) +
        ' — acerto médio de ' + fmtMin(pior.ind.tempoAcertoMedio) + ' em ' + pior.ind.total + ' ficha(s).</p>' : '<p class="bm-note">Sem fichas nesse mês ainda.</p>') +
      '</div>' +

      '<div class="card"><strong>📈 Evolução mês a mês — ' + estado.ano + '</strong>' + graficoMeses(resumosAno) +
      '<div class="bm-month-grid">' + resumosAno.map(function (r) {
        return '<div class="bm-month"><strong>' + MESES_LABEL[r.mes - 1] + '</strong><div class="big">' + r.ind.total + '</div>' +
          '<div class="bm-note">ficha(s)<br>Δ Casa ' + fmt(r.ind.deltaCasaMedio) + ' • Δ Máq ' + fmt(r.ind.deltaMaquinaMedio) +
          '<br>Acerto médio ' + fmtMin(r.ind.tempoAcertoMedio) + '</div></div>';
      }).join('') + '</div></div>';
  }

  document.addEventListener('DOMContentLoaded', function () { renderizar(true); });
  setInterval(function () { renderizar(false); }, 1500);
})();
