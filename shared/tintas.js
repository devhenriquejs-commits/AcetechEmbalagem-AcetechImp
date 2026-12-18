/* Acetech - Lista mestre de tintas.
   Fonte unica dos grupos e cores usada por Lotes, Estoque e Pedido,
   para as tres telas nao divergirem. A ordem dos grupos e das cores
   aqui e a ordem de exibicao nas telas. */
(function () {
  'use strict';
  var grupos = [
    { nome: 'COR LM', itens: [
      { cor: 'AM-BZ', numeroLote: '200941-05' },
      { cor: 'AZ-FT', numeroLote: '201267-04' },
      { cor: 'LACA', numeroLote: '201267-10' },
      { cor: 'RUBI', numeroLote: '201267-11' },
      { cor: 'PRATA', numeroLote: '200941-02' },
      { cor: 'ROSA', numeroLote: '199399-01' },
      { cor: 'VERDE', numeroLote: '200649-06' },
      { cor: 'VIOLET', numeroLote: '201267-08' },
      { cor: 'PRETO', numeroLote: '200457-04' },
      { cor: 'BRANCO', numeroLote: '201267-01' },
      { cor: 'Base de corte', numeroLote: '201267-12' },
      { cor: 'BRANCO INX', numeroLote: '3464007' }
    ]},
    { nome: 'COR GL', itens: [
      { cor: 'AM-BZ', numeroLote: '197502-02' },
      { cor: 'AZ-FT', numeroLote: '197502-01' },
      { cor: 'LACA', numeroLote: '199136-06' },
      { cor: 'RUBI', numeroLote: '195185-06' },
      { cor: 'BRANCO', numeroLote: '197272-0' },
      { cor: 'Base', numeroLote: '198851-07' },
      { cor: 'PRETO CH', numeroLote: '197718-03' }
    ]},
    { nome: 'CROMIAS LM', itens: [
      { cor: 'AM', numeroLote: '201267-06' },
      { cor: 'CYAN', numeroLote: '199523-04' },
      { cor: 'MAG', numeroLote: '200649-09' },
      { cor: 'PRETO', numeroLote: '201267-07' }
    ]},
    { nome: 'CROMIAS GL', itens: [
      { cor: 'AM', numeroLote: '198251-02' },
      { cor: 'CYAN', numeroLote: '198251-08' },
      { cor: 'MAG', numeroLote: '192650-28' },
      { cor: 'PRETO', numeroLote: '192650-29' }
    ]},
    { nome: 'WIKOFF', itens: [
      { cor: 'AM CROMIA', numeroLote: '75914-26' },
      { cor: 'MG', numeroLote: '75792-26' },
      { cor: 'CYAN', numeroLote: '76259-26' },
      { cor: 'PT', numeroLote: '74200-26' },
      { cor: 'LACA', numeroLote: '75008-26' },
      { cor: 'VIO', numeroLote: '75562-26' },
      { cor: 'AM RT', numeroLote: '75793-26' },
      { cor: 'Branco', numeroLote: '75941-26' },
      { cor: 'Verniz', numeroLote: '75791-26' }
    ]}
  ];

  function ordemGrupo(nome) {
    for (var i = 0; i < grupos.length; i++) {
      if (grupos[i].nome === nome) return i;
    }
    return grupos.length; // grupo antigo/legado: aparece depois dos 5
  }

  function ordemCor(grupo, cor) {
    for (var i = 0; i < grupos.length; i++) {
      if (grupos[i].nome !== grupo) continue;
      for (var j = 0; j < grupos[i].itens.length; j++) {
        if (grupos[i].itens[j].cor === cor) return j;
      }
      return grupos[i].itens.length;
    }
    return 9999;
  }

  // Ordena registros de estoque/pedido: grupo na ordem de Lotes
  // (legados depois, em ordem alfabetica), cor na ordem da lista
  // mestre (campo ordem do registro tem prioridade quando existe).
  function compararEstoque(a, b) {
    var ga = ordemGrupo(a.fornecedor);
    var gb = ordemGrupo(b.fornecedor);
    if (ga !== gb) return ga - gb;
    if (ga === grupos.length) {
      var porGrupo = String(a.fornecedor || '').localeCompare(String(b.fornecedor || ''), 'pt-BR');
      if (porGrupo) return porGrupo;
    }
    var oa = typeof a.ordem === 'number' ? a.ordem : ordemCor(a.fornecedor, a.nome);
    var ob = typeof b.ordem === 'number' ? b.ordem : ordemCor(b.fornecedor, b.nome);
    if (oa !== ob) return oa - ob;
    return String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
  }

  function compararGrupos(a, b) {
    var ga = ordemGrupo(a);
    var gb = ordemGrupo(b);
    if (ga !== gb) return ga - gb;
    return String(a || '').localeCompare(String(b || ''), 'pt-BR');
  }

  // Lista achatada para o cadastro inicial do estoque: 36 cores,
  // nos 5 grupos e na ordem de Lotes, com o campo ordem preenchido.
  function iniciaisEstoque() {
    var lista = [];
    grupos.forEach(function (grupo) {
      grupo.itens.forEach(function (item, indice) {
        lista.push({ nome: item.cor, fornecedor: grupo.nome, ordem: indice });
      });
    });
    return lista;
  }

  window.AcetechTintas = {
    grupos: grupos,
    ordemGrupo: ordemGrupo,
    ordemCor: ordemCor,
    compararEstoque: compararEstoque,
    compararGrupos: compararGrupos,
    iniciaisEstoque: iniciaisEstoque
  };
})();
