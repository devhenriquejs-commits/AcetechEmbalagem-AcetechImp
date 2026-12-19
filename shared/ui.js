/*
 * Acetech - utilidades de interface compartilhadas entre os modulos.
 * Sem acesso a dados: apenas texto seguro e avisos de estado na tela.
 */
(function () {
  'use strict';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function setStatus(element, message, type) {
    if (!element) return;
    element.textContent = message || '';
    element.className = 'acetech-status' + (type ? ' is-' + type : '');
    element.hidden = !message;
  }

  function clearStatus(element) {
    setStatus(element, '', '');
  }

  window.AcetechUI = {
    escapeHtml: escapeHtml,
    normalizeText: normalizeText,
    setStatus: setStatus,
    clearStatus: clearStatus
  };
})();
