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
  var estado = {
    ano: hoje.getFullYear(), mes: hoje.getMonth() + 1, semana: semanaDoDia(hoje.getDate()),
    compA: { ano: hoje.getFullYear(), mes: 1 },
    compB: { ano: hoje.getFullYear() + 1, mes: 1 },
    de: { ano: hoje.getFullYear(), mes: 1 },
    ate: { ano: hoje.getFullYear() + 1, mes: 3 }
  };
  var ultimaAssinatura = '';
  var restauracao = null; // previa/resultado da restauracao de backup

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

  window.bmMudarPeriodo = function (periodo, campo, valor) {
    estado[periodo][campo] = parseInt(valor, 10);
    // No intervalo, o fim nunca fica antes do inicio.
    if (chaveMes(estado.de) > chaveMes(estado.ate)) {
      if (periodo === 'de') estado.ate = { ano: estado.de.ano, mes: estado.de.mes };
      else estado.de = { ano: estado.ate.ano, mes: estado.ate.mes };
    }
    ultimaAssinatura = '';
    renderizar(true);
  };

  // Anos sempre selecionaveis: faixa fixa 2025-2028, ano atual e proximo,
  // mais qualquer ano que exista nas fichas. A lista nunca encolhe ao trocar
  // de ano, entao sempre da para voltar ao ano anterior.
  function anosDisponiveis() {
    var anos = [];
    function incluir(a) { if (anos.indexOf(a) === -1) anos.push(a); }
    for (var a = 2025; a <= 2028; a++) incluir(a);
    incluir(hoje.getFullYear());
    incluir(hoje.getFullYear() + 1);
    todasFichas().forEach(function (x) { incluir(x.data.ano); });
    incluir(estado.ano); incluir(estado.compA.ano); incluir(estado.compB.ano);
    incluir(estado.de.ano); incluir(estado.ate.ano);
    return anos.sort(function (x, y) { return x - y; });
  }

  function chaveMes(p) { return p.ano * 12 + (p.mes - 1); }
  function rotuloMes(p) { return MESES_LABEL[p.mes - 1] + ' de ' + p.ano; }
  function rotuloCurto(p) { return MESES_LABEL[p.mes - 1].slice(0, 3) + '/' + String(p.ano).slice(2); }

  function fichasIntervalo(de, ate) {
    var ini = chaveMes(de), fim = chaveMes(ate);
    return todasFichas().filter(function (x) {
      var k = x.data.ano * 12 + (x.data.mes - 1);
      return k >= ini && k <= fim;
    }).sort(function (a, b) { return a.data.iso < b.data.iso ? -1 : 1; });
  }

  function mesesDoIntervalo(de, ate) {
    var lista = [], k = chaveMes(de), fim = chaveMes(ate);
    while (k <= fim && lista.length < 60) {
      lista.push({ ano: Math.floor(k / 12), mes: (k % 12) + 1 });
      k++;
    }
    return lista;
  }

  function opcoesAno(selecionado) {
    return anosDisponiveis().map(function (a) {
      return '<option value="' + a + '"' + (a === selecionado ? ' selected' : '') + '>' + a + '</option>';
    }).join('');
  }
  function opcoesMes(selecionado) {
    return MESES_LABEL.map(function (m, i) {
      return '<option value="' + (i + 1) + '"' + (i + 1 === selecionado ? ' selected' : '') + '>' + m + '</option>';
    }).join('');
  }
  function seletorPeriodo(titulo, periodo) {
    var p = estado[periodo];
    return '<div><label>' + titulo + ' — mês</label><select onchange="bmMudarPeriodo(\'' + periodo + '\',\'mes\',this.value)">' +
      opcoesMes(p.mes) + '</select></div>' +
      '<div><label>' + titulo + ' — ano</label><select onchange="bmMudarPeriodo(\'' + periodo + '\',\'ano\',this.value)">' +
      opcoesAno(p.ano) + '</select></div>';
  }

  function diferenca(a, b, formatar) {
    if (a === null || a === undefined || b === null || b === undefined) return '—';
    var dif = b - a;
    var sinal = dif > 0 ? '+' : (dif < 0 ? '−' : '');
    var texto = sinal + formatar(Math.abs(dif));
    if (a !== 0) texto += ' (' + sinal + fmt(Math.abs(dif / a) * 100, 1) + '%)';
    return texto;
  }

  function graficoIntervalo(resumos) {
    var max = Math.max.apply(null, resumos.map(function (r) { return r.ind.total; }).concat([1]));
    var larguraBarra = 60, w = Math.max(360, resumos.length * larguraBarra), h = 220, base = 180;
    var barras = resumos.map(function (r, i) {
      var altura = Math.max(2, (r.ind.total / max) * 140);
      var x = i * larguraBarra + larguraBarra / 2;
      return '<rect x="' + (x - 18) + '" y="' + (base - altura) + '" width="36" height="' + altura + '" rx="3" fill="#1d4ed8"/>' +
        '<text x="' + x + '" y="' + (base - altura - 6) + '" text-anchor="middle" font-size="11" font-weight="bold">' + r.ind.total + '</text>' +
        '<text x="' + x + '" y="' + (base + 18) + '" text-anchor="middle" font-size="10">' + rotuloCurto(r) + '</text>';
    }).join('');
    return '<div class="bm-chart"><svg viewBox="0 0 ' + w + ' ' + h + '" style="min-width:' + w + 'px;width:100%">' + barras +
      '<line x1="0" y1="' + base + '" x2="' + w + '" y2="' + base + '" stroke="#94a3b8"/></svg></div>' +
      '<p class="bm-note">Barras = total de fichas em cada mês do intervalo.</p>';
  }

  function ehAdmin() {
    if (window.__bmPreviewAdmin) return true; // somente no preview simulado
    try {
      var perfil = window.AcetechAuth && window.AcetechAuth.getProfile && window.AcetechAuth.getProfile();
      return !!perfil && String(perfil.perfil || '').toLowerCase() === 'admin';
    } catch (e) { return false; }
  }
  function modoSimulado() { return !!window.__bmSimulado; }

  function idsExistentes() {
    var ids = {};
    var lista = (typeof fichas !== 'undefined' && Array.isArray(fichas)) ? fichas : [];
    lista.forEach(function (f) { if (f && f.id) ids[String(f.id)] = true; });
    (window.__bmSimuladosIds || []).forEach(function (id) { ids[String(id)] = true; });
    return ids;
  }

  window.bmArquivoRestauracao = function (input) {
    var arquivo = input && input.files && input.files[0];
    if (!arquivo) return;
    var leitor = new FileReader();
    leitor.onload = function () {
      try {
        var payload = JSON.parse(String(leitor.result || ''));
        if (!payload || !Array.isArray(payload.fichas)) {
          throw new Error('Esse arquivo não parece um backup gerado pelo sistema (faltou a lista de fichas).');
        }
        var existentes = idsExistentes();
        var vistos = {}, novas = [], jaExistem = 0, invalidas = 0;
        payload.fichas.forEach(function (item) {
          if (!item || !item.id || !item.dadosCompletos || typeof item.dadosCompletos !== 'object') { invalidas++; return; }
          var id = String(item.id);
          if (vistos[id]) { invalidas++; return; }
          vistos[id] = true;
          if (existentes[id]) jaExistem++;
          else novas.push({ id: id, dados: item.dadosCompletos });
        });
        var periodo = payload.periodo || {};
        restauracao = {
          status: 'previa', nomeArquivo: arquivo.name,
          periodoTexto: periodo.mesNome && periodo.ano
            ? periodo.mesNome + ' de ' + periodo.ano + (periodo.semana ? ' — ' + (periodo.semana === 'mês completo' ? 'mês completo' : 'Semana ' + pad(periodo.semana)) : '')
            : 'período não informado no arquivo',
          total: payload.fichas.length, jaExistem: jaExistem, invalidas: invalidas, novas: novas
        };
      } catch (e) {
        restauracao = { status: 'erro', nomeArquivo: arquivo.name, erro: e.message };
      }
      ultimaAssinatura = '';
      renderizar(true);
    };
    leitor.readAsText(arquivo);
  };

  window.bmCancelarRestauracao = function () {
    restauracao = null;
    ultimaAssinatura = '';
    renderizar(true);
  };

  window.bmConfirmarRestauracao = function () {
    if (!restauracao || restauracao.status !== 'previa' || !restauracao.novas.length) return;
    if (!ehAdmin()) { alert('Somente o admin pode restaurar backup.'); return; }
    var novas = restauracao.novas;
    var puladas = restauracao.jaExistem;
    restauracao = { status: 'gravando', nomeArquivo: restauracao.nomeArquivo, total: restauracao.total, jaExistem: puladas, novas: novas };
    ultimaAssinatura = '';
    renderizar(true);

    function concluir(restauradas, erro) {
      restauracao = { status: erro ? 'erro' : 'concluida', nomeArquivo: restauracao.nomeArquivo,
        restauradas: restauradas, puladas: puladas, erro: erro || '' };
      ultimaAssinatura = '';
      renderizar(true);
    }

    if (modoSimulado()) {
      window.__bmSimuladosIds = (window.__bmSimuladosIds || []).concat(novas.map(function (n) { return n.id; }));
      setTimeout(function () { concluir(novas.length, ''); }, 400);
      return;
    }

    var db = window.db || (window.firebase && firebase.apps && firebase.apps.length ? firebase.firestore() : null);
    if (!db) { concluir(0, 'Banco de dados não disponível nesta página.'); return; }
    var gravadas = 0;
    var fila = novas.slice();
    (function proximoLote() {
      if (!fila.length) { concluir(gravadas, ''); return; }
      var lote = fila.splice(0, 400);
      var batch = db.batch();
      lote.forEach(function (n) { batch.set(db.collection('fichas_controle').doc(n.id), n.dados); });
      batch.commit().then(function () {
        gravadas += lote.length;
        proximoLote();
      }).catch(function (e) {
        concluir(gravadas, 'Erro ao gravar: ' + (e && e.message ? e.message : e));
      });
    })();
  };

  function cardRestauracao() {
    var html = '<div class="card"><strong>♻️ Restaurar backup das fichas</strong>';
    if (!ehAdmin()) {
      return html + '<p class="bm-note">A restauração de backup é liberada somente para o perfil <strong>admin</strong>.</p></div>';
    }
    html += '<p class="bm-note">Escolha o arquivo JSON de backup gerado pelo próprio sistema. ' +
      'Antes de gravar, o sistema mostra quantas fichas já existem e quantas são novas. ' +
      'As que já existem são <strong>puladas</strong> (nada é duplicado, atualizado ou apagado); só as novas voltam para o banco.' +
      (modoSimulado() ? ' <strong>Modo simulado do preview: nada é gravado em banco real.</strong>' : '') + '</p>' +
      '<div class="bm-actions"><label class="btn btn-blue" style="cursor:pointer">📂 Escolher arquivo de backup (JSON)' +
      '<input type="file" accept=".json,application/json" style="display:none" onchange="bmArquivoRestauracao(this)"></label></div>';
    if (restauracao) {
      if (restauracao.status === 'previa') {
        html += '<div class="bm-path">Arquivo: ' + esc(restauracao.nomeArquivo) + '<br>Período do backup: ' + esc(restauracao.periodoTexto) +
          '<br>Fichas no arquivo: <strong>' + restauracao.total + '</strong>' +
          '<br>Já existem no banco (serão puladas): <strong>' + restauracao.jaExistem + '</strong>' +
          '<br>Novas (serão restauradas): <strong>' + restauracao.novas.length + '</strong>' +
          (restauracao.invalidas ? '<br>Itens inválidos/repetidos no arquivo (ignorados): <strong>' + restauracao.invalidas + '</strong>' : '') + '</div>' +
          '<div class="bm-actions">' +
          (restauracao.novas.length
            ? '<button type="button" class="btn btn-green" onclick="bmConfirmarRestauracao()">✅ Confirmar restauração de ' + restauracao.novas.length + ' ficha(s)</button>'
            : '<span class="bm-note">Nenhuma ficha nova para restaurar.</span>') +
          '<button type="button" class="btn" onclick="bmCancelarRestauracao()">Cancelar</button></div>';
      } else if (restauracao.status === 'gravando') {
        html += '<p class="bm-note">⏳ Restaurando ' + restauracao.novas.length + ' ficha(s)...</p>';
      } else if (restauracao.status === 'concluida') {
        html += '<div class="bm-path">✅ Restauração concluída' + (modoSimulado() ? ' (simulada)' : '') +
          ': <strong>' + restauracao.restauradas + '</strong> ficha(s) restaurada(s), ' +
          '<strong>' + restauracao.puladas + '</strong> pulada(s) por já existirem. Nada foi apagado.</div>' +
          '<div class="bm-actions"><button type="button" class="btn" onclick="bmCancelarRestauracao()">Fechar</button></div>';
      } else if (restauracao.status === 'erro') {
        html += '<div class="bm-path">⚠️ ' + esc(restauracao.erro || 'Não foi possível restaurar.') +
          (restauracao.restauradas ? '<br>Fichas gravadas antes do erro: <strong>' + restauracao.restauradas + '</strong>' : '') + '</div>' +
          '<div class="bm-actions"><button type="button" class="btn" onclick="bmCancelarRestauracao()">Fechar</button></div>';
      }
    }
    return html + '</div>';
  }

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
    var assinatura = todasFichas().length + '|' + JSON.stringify(estado);
    if (!forcar && assinatura === ultimaAssinatura) return;
    ultimaAssinatura = assinatura;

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

    var indCompA = indicadores(fichasDoPeriodo(estado.compA.ano, estado.compA.mes, 0));
    var indCompB = indicadores(fichasDoPeriodo(estado.compB.ano, estado.compB.mes, 0));
    function linhaComparacao(rotulo, a, b, formatar) {
      return '<tr><td>' + rotulo + '</td><td>' + formatar(a) + '</td><td>' + formatar(b) +
        '</td><td>' + diferenca(a, b, formatar) + '</td></tr>';
    }
    var fmtInteiro = function (n) { return n === null || n === undefined ? '—' : String(Math.round(n)); };
    var fmtDelta = function (n) { return fmt(n); };

    var mesesIntervalo = mesesDoIntervalo(estado.de, estado.ate);
    var indIntervalo = indicadores(fichasIntervalo(estado.de, estado.ate));
    var resumosIntervalo = mesesIntervalo.map(function (p) {
      return { ano: p.ano, mes: p.mes, ind: indicadores(fichasDoPeriodo(p.ano, p.mes, 0)) };
    });

    painel.innerHTML =
      '<div class="card"><strong>💾 Backup das fichas — por semana e mês</strong>' +
      '<p class="bm-note">Escolha o período e baixe o arquivo completo das fichas do Controle de Processo. ' +
      'Semana 01 = dias 1 a 7, Semana 02 = dias 8 a 14, e assim por diante. Nada é apagado do banco.</p>' +
      '<div class="bm-controls">' +
        '<div><label>Ano</label><select onchange="bmMudar(\'ano\',this.value)">' + opcoesAno(estado.ano) + '</select></div>' +
        '<div><label>Mês</label><select onchange="bmMudar(\'mes\',this.value)">' + opcoesMes(estado.mes) + '</select></div>' +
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

      cardRestauracao() +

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

      '<div class="card"><strong>🔀 Comparar dois meses</strong>' +
      '<p class="bm-note">Escolha dois meses para ver lado a lado, por exemplo janeiro de um ano contra janeiro do ano seguinte. ' +
      'A diferença mostra quanto o segundo mês mudou em relação ao primeiro.</p>' +
      '<div class="bm-controls">' + seletorPeriodo('Primeiro mês', 'compA') + seletorPeriodo('Segundo mês', 'compB') + '</div>' +
      '<div class="bm-table-wrap"><table><thead><tr><th>Indicador</th><th>' + rotuloMes(estado.compA) + '</th><th>' +
        rotuloMes(estado.compB) + '</th><th>Diferença</th></tr></thead><tbody>' +
        linhaComparacao('Fichas', indCompA.total, indCompB.total, fmtInteiro) +
        linhaComparacao('Delta Casa médio', indCompA.deltaCasaMedio, indCompB.deltaCasaMedio, fmtDelta) +
        linhaComparacao('Delta Máquina médio', indCompA.deltaMaquinaMedio, indCompB.deltaMaquinaMedio, fmtDelta) +
        linhaComparacao('Tempo de acerto médio', indCompA.tempoAcertoMedio, indCompB.tempoAcertoMedio, fmtMin) +
        linhaComparacao('Dentro da meta (até 30 min)', indCompA.dentroMeta, indCompB.dentroMeta, fmtInteiro) +
        linhaComparacao('Aprovadas', indCompA.aprovadas, indCompB.aprovadas, fmtInteiro) +
      '</tbody></table></div></div>' +

      '<div class="card"><strong>🗓️ Período de um mês até outro</strong>' +
      '<p class="bm-note">Escolha o mês inicial e o mês final, por exemplo de janeiro de 2026 até março de 2027, ' +
      'para ver o resultado junto de todo o período e o gráfico mês a mês.</p>' +
      '<div class="bm-controls">' + seletorPeriodo('De', 'de') + seletorPeriodo('Até', 'ate') + '</div>' +
      '<p><strong>' + rotuloMes(estado.de) + ' até ' + rotuloMes(estado.ate) + '</strong> — ' +
        mesesIntervalo.length + ' mês(es) no período.</p>' +
      '<div class="kpi-grid">' +
        '<div class="card"><div class="kpi-title">Fichas no período</div><div class="kpi-value">' + indIntervalo.total + '</div>' +
          '<div class="kpi-sub">Média de ' + fmt(mesesIntervalo.length ? indIntervalo.total / mesesIntervalo.length : null, 1) + ' por mês</div></div>' +
        '<div class="card"><div class="kpi-title">Delta Casa médio</div><div class="kpi-value">' + fmt(indIntervalo.deltaCasaMedio) + '</div></div>' +
        '<div class="card"><div class="kpi-title">Delta Máquina médio</div><div class="kpi-value">' + fmt(indIntervalo.deltaMaquinaMedio) + '</div></div>' +
        '<div class="card"><div class="kpi-title">Tempo de acerto médio</div><div class="kpi-value">' + fmtMin(indIntervalo.tempoAcertoMedio) + '</div></div>' +
        '<div class="card"><div class="kpi-title">Dentro da meta (até 30 min)</div><div class="kpi-value">' + indIntervalo.dentroMeta + '/' + indIntervalo.total + '</div>' +
          '<div class="kpi-sub">Aprovadas: ' + indIntervalo.aprovadas + ' (' + fmt(indIntervalo.pctAprovadas, 1) + '%)</div></div>' +
      '</div>' + graficoIntervalo(resumosIntervalo) +
      '<div class="bm-month-grid">' + resumosIntervalo.map(function (r) {
        return '<div class="bm-month"><strong>' + MESES_LABEL[r.mes - 1] + ' de ' + r.ano + '</strong><div class="big">' + r.ind.total + '</div>' +
          '<div class="bm-note">ficha(s)<br>Δ Casa ' + fmt(r.ind.deltaCasaMedio) + ' • Δ Máq ' + fmt(r.ind.deltaMaquinaMedio) +
          '<br>Acerto médio ' + fmtMin(r.ind.tempoAcertoMedio) + '</div></div>';
      }).join('') + '</div></div>' +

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
