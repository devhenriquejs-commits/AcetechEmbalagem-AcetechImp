/* Acetech - Lotes de Tintas - Painel Mestre. Codigo extraido da pagina na organizacao do codigo. */
window.AcetechAuth.requireAuth({ roles: ['admin', 'lideranca', 'colorista', 'operador'], loginUrl: '../index.html' });
    (function () {
      'use strict';
      const GRUPOS_CONFIG = [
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
      let allLotes = [];
      let searchTerm = '';
      let isLoading = true;
      let seedInProgress = false;
      let pendingDeleteDoc = null;
      const draftValues = new Map();
      const groupsGridEl = document.getElementById('groupsGrid');
      const searchInputEl = document.getElementById('searchInput');
      const clearSearchBtnEl = document.getElementById('clearSearchBtn');
      const summaryStatsEl = document.getElementById('summaryStats');
      const statusBannerEl = document.getElementById('statusBanner');
      const toastContainerEl = document.getElementById('toastContainer');
      const deleteModalEl = document.getElementById('deleteModal');
      const deleteModalTextEl = document.getElementById('deleteModalText');
      const cancelDeleteBtnEl = document.getElementById('cancelDeleteBtn');
      const confirmDeleteBtnEl = document.getElementById('confirmDeleteBtn');
      let firestoreDb = window.db || window.firestoreDb || null;
      if (!firestoreDb && typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length > 0) {
        firestoreDb = firebase.firestore();
        window.db = firestoreDb;
        window.firestoreDb = firestoreDb;
      }
      function showBanner(message, type) { statusBannerEl.textContent = message; statusBannerEl.className = 'status-banner ' + (type || 'info'); }
      function hideBanner() { statusBannerEl.textContent = ''; statusBannerEl.className = 'status-banner'; }
      function showToast(message, variant) {
        const toast = document.createElement('div');
        toast.className = 'toast ' + (variant || 'success');
        toast.textContent = message;
        toastContainerEl.appendChild(toast);
        setTimeout(function () {
          toast.style.opacity = '0';
          toast.style.transform = 'translateY(8px)';
          toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
          setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 200);
        }, 3200);
      }
      const normalizeText = window.AcetechUI.normalizeText;
      function slugify(value) { return normalizeText(value).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''); }
      const escapeHtml = window.AcetechUI.escapeHtml;
      // FUNCAO NOVA - SO ADICIONADA, NADA MAIS MEXIDO
      window.imprimirLotes = function () {
        const area = document.getElementById('print-lotes-area');
        const dataStr = new Date().toLocaleString('pt-BR');
        const total = allLotes.length;
        let groupsHtml = '';
        GRUPOS_CONFIG.forEach(function (g) {
          const items = allLotes.filter(function (it) { return it.grupo === g.nome; }).sort(function (a, b) {
            const oa = typeof a.ordem === 'number' ? a.ordem : 9999;
            const ob = typeof b.ordem === 'number' ? b.ordem : 9999;
            if (oa !== ob) return oa - ob;
            return String(a.cor || '').localeCompare(String(b.cor || ''), 'pt-BR');
          });
          const rows = items.length ? items.map(function (it) { return '<tr><td>' + escapeHtml(it.cor) + '</td><td>' + escapeHtml(it.numeroLote) + '</td></tr>'; }).join('') : '<tr><td colspan="2" style="text-align:center;">Sem lotes</td></tr>';
          groupsHtml += '<div class="print-group"><h3>' + escapeHtml(g.nome) + ' — ' + items.length + ' cores</h3><table><thead><tr><th>COR</th><th style="text-align:right;">Nº DO LOTE</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
        });
        area.innerHTML = '<div class="print-header"><img src="https://tse4.mm.bing.net/th/id/OIP.MotzHD5CnOStTH8RnqntagAAAA?r=0&rs=1&pid=ImgDetMain&o=7&rm=3" /><div><b>ACETECH EMBALAGENS</b><br><span>CASA DE TINTAS • LOTES DE TINTAS - PAINEL MESTRE</span></div><div class="print-meta">' + escapeHtml(dataStr) + '<br>' + total + ' lotes • 5 grupos</div></div><div class="print-grid">' + groupsHtml + '</div><div class="print-sign"><div>Conferido por: ___________________</div><div>Data: ___/___/___</div><div>Assinatura: ___________________</div></div><div class="print-footer">Desenvolvido por Henrique Pereira Lima - Colorista •</div>';
        window.print();
      };
      document.getElementById('printLotesBtn').addEventListener('click', function () { window.imprimirLotes(); });
      async function seedInitialLotesIfEmpty() {
        if (!firestoreDb || seedInProgress) return;
        seedInProgress = true;
        try {
          const checkSnap = await firestoreDb.collection('lotes').limit(1).get();
          if (!checkSnap.empty) { seedInProgress = false; return; }
          const batch = firestoreDb.batch();
          const serverTime = firebase.firestore.FieldValue.serverTimestamp();
          GRUPOS_CONFIG.forEach(function (grupoObj) {
            grupoObj.itens.forEach(function (item, idx) {
              const docId = 'seed_' + slugify(grupoObj.nome) + '__' + slugify(item.cor);
              const docRef = firestoreDb.collection('lotes').doc(docId);
              batch.set(docRef, { grupo: grupoObj.nome, cor: item.cor, numeroLote: item.numeroLote, ordem: idx, dataAtualizacao: serverTime, atualizadoPor: 'Painel Lotes' });
            });
          });
          await batch.commit();
        } catch (err) { console.error('Erro ao popular lotes iniciais:', err); showBanner('Não foi possível inicializar os lotes padrão no Firestore. Verifique as permissões e a conexão.', 'error'); }
        finally { seedInProgress = false; }
      }
      async function handleSaveLote(docId, grupo, cor, inputEl, btnEl) {
        if (!firestoreDb) { showToast('Firestore não conectado.', 'error'); return; }
        const novoLote = inputEl.value.trim();
        if (!novoLote) { showToast('Informe o número do lote antes de salvar.', 'error'); inputEl.focus(); return; }
        btnEl.disabled = true;
        const originalLabel = btnEl.textContent;
        btnEl.textContent = 'Salvando...';
        try {
          await firestoreDb.collection('lotes').doc(docId).set({ grupo: grupo, cor: cor, numeroLote: novoLote, dataAtualizacao: firebase.firestore.FieldValue.serverTimestamp(), atualizadoPor: 'Painel Lotes' }, { merge: true });
          draftValues.delete(docId);
          inputEl.classList.remove('is-dirty');
          showToast('✅ Lote atualizado em todos os setores!', 'success');
        } catch (err) { console.error('Erro ao salvar lote:', err); showToast('Erro ao salvar lote. Tente novamente.', 'error'); }
        finally { btnEl.disabled = false; btnEl.textContent = originalLabel; }
      }
      async function handleAddLote(grupo, corInputEl, loteInputEl, addBtnEl) {
        if (!firestoreDb) { showToast('Firestore não conectado.', 'error'); return; }
        const cor = corInputEl.value.trim();
        const numeroLote = loteInputEl.value.trim();
        if (!cor || !numeroLote) { showToast('Preencha os campos COR e LOTE para adicionar.', 'error'); if (!cor) corInputEl.focus(); else loteInputEl.focus(); return; }
        addBtnEl.disabled = true;
        const originalText = addBtnEl.textContent;
        addBtnEl.textContent = 'Adicionando...';
        try {
          const itensDoGrupo = allLotes.filter(function (item) { return item.grupo === grupo; });
          const maxOrdem = itensDoGrupo.reduce(function (max, item) { return typeof item.ordem === 'number' && item.ordem > max ? item.ordem : max; }, -1);
          await firestoreDb.collection('lotes').add({ grupo: grupo, cor: cor, numeroLote: numeroLote, ordem: maxOrdem + 1, dataAtualizacao: firebase.firestore.FieldValue.serverTimestamp(), atualizadoPor: 'Painel Lotes' });
          corInputEl.value = ''; loteInputEl.value = ''; corInputEl.focus();
          showToast('✅ Lote atualizado em todos os setores!', 'success');
        } catch (err) { console.error('Erro ao adicionar lote:', err); showToast('Erro ao adicionar novo lote.', 'error'); }
        finally { addBtnEl.disabled = false; addBtnEl.textContent = originalText; }
      }
      function openDeleteModal(docItem) {
        pendingDeleteDoc = docItem;
        deleteModalTextEl.innerHTML = 'Deseja excluir a cor <strong>' + escapeHtml(docItem.cor) + '</strong> (Lote <strong>' + escapeHtml(docItem.numeroLote) + '</strong>) do grupo <strong>' + escapeHtml(docItem.grupo) + '</strong>? Essa alteração será aplicada em todos os setores.';
        deleteModalEl.classList.add('open');
        confirmDeleteBtnEl.focus();
      }
      function closeDeleteModal() { pendingDeleteDoc = null; deleteModalEl.classList.remove('open'); }
      async function confirmDeleteLote() {
        if (!pendingDeleteDoc || !firestoreDb) return;
        const targetDoc = pendingDeleteDoc;
        confirmDeleteBtnEl.disabled = true;
        confirmDeleteBtnEl.textContent = 'Excluindo...';
        try {
          await firestoreDb.collection('lotes').doc(targetDoc.id).delete();
          draftValues.delete(targetDoc.id);
          closeDeleteModal();
          showToast('✅ Lote atualizado em todos os setores!', 'success');
        } catch (err) { console.error('Erro ao excluir lote:', err); showToast('Erro ao excluir lote. Tente novamente.', 'error'); }
        finally { confirmDeleteBtnEl.disabled = false; confirmDeleteBtnEl.textContent = 'Excluir'; }
      }
      cancelDeleteBtnEl.addEventListener('click', closeDeleteModal);
      confirmDeleteBtnEl.addEventListener('click', confirmDeleteLote);
      deleteModalEl.addEventListener('click', function (e) { if (e.target === deleteModalEl) closeDeleteModal(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && deleteModalEl.classList.contains('open')) closeDeleteModal(); });
      function renderGroups() {
        const activeEl = document.activeElement;
        const activeDocId = activeEl && activeEl.dataset ? activeEl.dataset.docId : null;
        const activeSelectionStart = activeEl && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;
        const query = normalizeText(searchTerm);
        let totalVisible = 0;
        groupsGridEl.innerHTML = '';
        GRUPOS_CONFIG.forEach(function (grupoObj) {
          const groupItems = allLotes.filter(function (item) { return item.grupo === grupoObj.nome; }).sort(function (a, b) {
            const ordA = typeof a.ordem === 'number' ? a.ordem : 9999;
            const ordB = typeof b.ordem === 'number' ? b.ordem : 9999;
            if (ordA !== ordB) return ordA - ordB;
            return String(a.cor || '').localeCompare(String(b.cor || ''), 'pt-BR');
          });
          const filteredItems = query ? groupItems.filter(function (item) { return normalizeText(item.cor).includes(query) || normalizeText(item.numeroLote).includes(query); }) : groupItems;
          totalVisible += filteredItems.length;
          const card = document.createElement('article');
          card.className = 'group-card';
          const cardHeader = document.createElement('div');
          cardHeader.className = 'group-card-header';
          const titleEl = document.createElement('h2');
          titleEl.className = 'group-title'; titleEl.textContent = grupoObj.nome;
          const countEl = document.createElement('span');
          countEl.className = 'group-count';
          countEl.textContent = query ? filteredItems.length + ' de ' + groupItems.length + ' cores' : groupItems.length + (groupItems.length === 1 ? ' cor' : ' cores');
          cardHeader.appendChild(titleEl); cardHeader.appendChild(countEl); card.appendChild(cardHeader);
          const addForm = document.createElement('form');
          addForm.className = 'add-form'; addForm.setAttribute('novalidate', 'true');
          const corInput = document.createElement('input');
          corInput.type = 'text'; corInput.className = 'form-input'; corInput.placeholder = 'Cor (ex: AZ-FT)'; corInput.setAttribute('aria-label', 'Nova cor para ' + grupoObj.nome);
          const loteInput = document.createElement('input');
          loteInput.type = 'text'; loteInput.className = 'form-input'; loteInput.placeholder = 'Nº do Lote'; loteInput.setAttribute('aria-label', 'Número do lote para ' + grupoObj.nome);
          const addBtn = document.createElement('button');
          addBtn.type = 'submit'; addBtn.className = 'btn-add'; addBtn.textContent = '+ ADICIONAR';
          addForm.addEventListener('submit', function (e) { e.preventDefault(); handleAddLote(grupoObj.nome, corInput, loteInput, addBtn); });
          addForm.appendChild(corInput); addForm.appendChild(loteInput); addForm.appendChild(addBtn);
          card.appendChild(addForm);
          const tableWrap = document.createElement('div');
          tableWrap.className = 'table-wrap';
          const table = document.createElement('table');
          table.className = 'lotes-table';
          const thead = document.createElement('thead');
          thead.innerHTML = '<tr><th>COR</th><th>NÚMERO DO LOTE</th><th>AÇÕES</th></tr>';
          table.appendChild(thead);
          const tbody = document.createElement('tbody');
          if (isLoading) {
            const loadingRow = document.createElement('tr');
            loadingRow.className = 'empty-row';
            loadingRow.innerHTML = '<td colspan="3">Carregando lotes em tempo real...</td>';
            tbody.appendChild(loadingRow);
          } else if (filteredItems.length === 0) {
            const emptyRow = document.createElement('tr');
            emptyRow.className = 'empty-row';
            emptyRow.innerHTML = query ? '<td colspan="3">Nenhum lote encontrado em ' + escapeHtml(grupoObj.nome) + ' para "' + escapeHtml(searchTerm) + '".</td>' : '<td colspan="3">Nenhuma cor cadastrada neste grupo. Adicione acima.</td>';
            tbody.appendChild(emptyRow);
          } else {
            filteredItems.forEach(function (item) {
              const tr = document.createElement('tr');
              const tdCor = document.createElement('td');
              tdCor.className = 'cell-cor'; tdCor.textContent = item.cor;
              const tdLote = document.createElement('td');
              const inputLote = document.createElement('input');
              inputLote.type = 'text'; inputLote.className = 'lot-input'; inputLote.dataset.docId = item.id; inputLote.setAttribute('aria-label', 'Número do lote para ' + item.cor);
              const hasDraft = draftValues.has(item.id);
              const currentValue = hasDraft ? draftValues.get(item.id) : (item.numeroLote || '');
              inputLote.value = currentValue;
              if (hasDraft && currentValue !== (item.numeroLote || '')) inputLote.classList.add('is-dirty');
              const tdActions = document.createElement('td');
              const actionsDiv = document.createElement('div');
              actionsDiv.className = 'actions-cell';
              const saveBtn = document.createElement('button');
              saveBtn.type = 'button'; saveBtn.className = 'btn-save'; saveBtn.textContent = 'SALVAR';
              const deleteBtn = document.createElement('button');
              deleteBtn.type = 'button'; deleteBtn.className = 'btn-delete'; deleteBtn.textContent = 'EXCLUIR';
              inputLote.addEventListener('input', function () {
                const val = inputLote.value;
                if (val !== (item.numeroLote || '')) { draftValues.set(item.id, val); inputLote.classList.add('is-dirty'); }
                else { draftValues.delete(item.id); inputLote.classList.remove('is-dirty'); }
              });
              inputLote.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); handleSaveLote(item.id, item.grupo, item.cor, inputLote, saveBtn); } });
              saveBtn.addEventListener('click', function () { handleSaveLote(item.id, item.grupo, item.cor, inputLote, saveBtn); });
              deleteBtn.addEventListener('click', function () { openDeleteModal(item); });
              tdLote.appendChild(inputLote);
              actionsDiv.appendChild(saveBtn); actionsDiv.appendChild(deleteBtn);
              tdActions.appendChild(actionsDiv);
              tr.appendChild(tdCor); tr.appendChild(tdLote); tr.appendChild(tdActions);
              tbody.appendChild(tr);
            });
          }
          table.appendChild(tbody);
          tableWrap.appendChild(table);
          card.appendChild(tableWrap);
          groupsGridEl.appendChild(card);
        });
        if (isLoading) { summaryStatsEl.innerHTML = '<span>Conectando ao Firestore...</span>'; }
        else { summaryStatsEl.innerHTML = '<span>5 grupos ativos</span><span class="summary-divider">·</span><span>' + totalVisible + (query ? ' resultados encontrados' : ' lotes cadastrados') + '</span>'; }
        if (activeDocId) {
          const targetInput = groupsGridEl.querySelector('input[data-doc-id="' + CSS.escape(activeDocId) + '"]');
          if (targetInput) { targetInput.focus(); if (activeSelectionStart !== null) { try { targetInput.setSelectionRange(activeSelectionStart, activeSelectionStart); } catch (_) {} } }
        }
      }
      searchInputEl.addEventListener('input', function () {
        searchTerm = searchInputEl.value;
        clearSearchBtnEl.classList.toggle('visible', searchTerm.length > 0);
        renderGroups();
      });
      clearSearchBtnEl.addEventListener('click', function () {
        searchTerm = ''; searchInputEl.value = ''; clearSearchBtnEl.classList.remove('visible'); searchInputEl.focus(); renderGroups();
      });
      async function init() {
        renderGroups();
        if (!firestoreDb) {
          isLoading = false;
          renderGroups();
          showBanner('Conexão com o Firebase não encontrada. Certifique-se de que o arquivo ../firebase-config.js está configurado corretamente.', 'error');
          return;
        }
        hideBanner();
        await seedInitialLotesIfEmpty();
        firestoreDb.collection('lotes').onSnapshot(
          function (snapshot) {
            isLoading = false;
            const nextLotes = [];
            snapshot.forEach(function (doc) {
              const data = doc.data() || {};
              nextLotes.push({ id: doc.id, grupo: data.grupo || '', cor: data.cor || '', numeroLote: data.numeroLote || '', ordem: typeof data.ordem === 'number' ? data.ordem : 9999, dataAtualizacao: data.dataAtualizacao || null, atualizadoPor: data.atualizadoPor || '' });
            });
            allLotes = nextLotes;
            renderGroups();
          },
          function (error) {
            isLoading = false;
            console.error('Erro no listener onSnapshot da coleção lotes:', error);
            showBanner('Erro na sincronização em tempo real com o Firestore: ' + error.message, 'error');
            renderGroups();
          }
        );
      }
      init();
    })();
