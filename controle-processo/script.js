(function () {
  var SECONDARY_LOGO_URL =
    'https://media.licdn.com/dms/image/v2/D4D03AQHMgYbFm6BM1w/profile-displayphoto-shrink_200_200/profile-displayphoto-shrink_200_200/0/1704388713579?e=2147483647&v=beta&t=bWHVHgSWVFxSYgIdqttU0X9SE0RwOekJWbq7G-BCLNE';

  function setupLogoFallback(imgId, fallbackId) {
    var img = document.getElementById(imgId);
    var fallback = document.getElementById(fallbackId);
    if (!img || !fallback) return;

    img.addEventListener('error', function () {
      if (img.dataset.fallbackAttempted !== 'true') {
        img.dataset.fallbackAttempted = 'true';
        img.src = SECONDARY_LOGO_URL;
      } else {
        img.style.display = 'none';
        fallback.style.display = 'inline-block';
      }
    });
  }

  setupLogoFallback('header-logo', 'header-logo-fallback');
  setupLogoFallback('entry-logo', 'entry-logo-fallback');

  var GENERAL_USER = 'Acetech Imp';
  var GENERAL_PASS = 'imp2026';
  var PERF_USER = 'CTadm';
  var PERF_PASS = 'ANJOadm';

  var STORAGE_GENERAL = 'acetech_general_auth';
  var STORAGE_PERF = 'acetech_perf_auth';

  var entrySection = document.getElementById('entry-section');
  var portalSection = document.getElementById('portal-section');
  var headerActions = document.getElementById('header-actions');
  var generalForm = document.getElementById('general-login-form');
  var generalUserInput = document.getElementById('general-user');
  var generalPassInput = document.getElementById('general-pass');
  var generalErrorBox = document.getElementById('general-login-error');
  var generalErrorText = document.getElementById('general-login-error-text');

  var restrictedLinks = document.querySelectorAll('.menu-link[data-restricted="true"]');
  var lockIndicators = document.querySelectorAll('.js-leadership-lock');
  var performanceModal = document.getElementById('performance-modal');
  var performanceModalTitle = document.getElementById('performance-modal-title');
  var performanceModalDesc = document.getElementById('performance-modal-desc');
  var performanceForm = document.getElementById('performance-login-form');
  var perfUserInput = document.getElementById('perf-user');
  var perfPassInput = document.getElementById('perf-pass');
  var perfErrorBox = document.getElementById('performance-login-error');
  var perfErrorText = document.getElementById('performance-login-error-text');
  var modalCloseBtn = document.getElementById('modal-close-btn');
  var modalCancelBtn = document.getElementById('modal-cancel-btn');
  var pendingRestrictedHref = './performance/index.html';

  function isGeneralAuthenticated() {
    return sessionStorage.getItem(STORAGE_GENERAL) === 'true';
  }

  function isPerformanceAuthenticated() {
    return sessionStorage.getItem(STORAGE_PERF) === 'true';
  }

  function showError(box, textEl, message) {
    textEl.textContent = message;
    box.classList.add('visible');
  }

  function clearError(box, textEl) {
    textEl.textContent = '';
    box.classList.remove('visible');
  }

  function renderHeaderActions() {
    if (isGeneralAuthenticated()) {
      headerActions.innerHTML =
        '<span class="user-greeting">Olá, <strong>Acetech</strong></span>' +
        '<button type="button" class="btn-header-logout" id="btn-header-logout">Sair</button>';
      var logoutBtn = document.getElementById('btn-header-logout');
      logoutBtn.addEventListener('click', handleLogout);
    } else {
      headerActions.innerHTML =
        '<button type="button" class="btn-header-login" id="btn-header-login">LOGIN</button>';
      var loginBtn = document.getElementById('btn-header-login');
      loginBtn.addEventListener('click', function () {
        generalUserInput.focus();
      });
    }
  }

  var resizeInteractiveBg = null;

  function renderAppState() {
    var loggedIn = isGeneralAuthenticated();
    var perfUnlocked = isPerformanceAuthenticated();

    entrySection.hidden = loggedIn;
    portalSection.hidden = !loggedIn;

    if (!loggedIn && typeof resizeInteractiveBg === 'function') {
      requestAnimationFrame(resizeInteractiveBg);
    }

    lockIndicators.forEach(function (indicator) {
      indicator.style.display = perfUnlocked ? 'none' : 'inline-flex';
    });

    renderHeaderActions();
  }

  function handleLogout() {
    sessionStorage.removeItem(STORAGE_GENERAL);
    sessionStorage.removeItem(STORAGE_PERF);
    generalForm.reset();
    performanceForm.reset();
    clearError(generalErrorBox, generalErrorText);
    clearError(perfErrorBox, perfErrorText);
    closePerformanceModal();
    renderAppState();
    generalUserInput.focus();
  }

  function openPerformanceModal(targetLink) {
    clearError(perfErrorBox, perfErrorText);
    performanceForm.reset();
    if (targetLink) {
      pendingRestrictedHref = targetLink.getAttribute('href') || './performance/index.html';
      performanceModalTitle.textContent =
        targetLink.getAttribute('data-restricted-title') || 'Acesso Restrito';
      performanceModalDesc.textContent =
        targetLink.getAttribute('data-restricted-desc') ||
        'Digite o usuário e a senha da liderança para acessar este módulo restrito.';
    }
    performanceModal.classList.add('open');
    setTimeout(function () {
      perfUserInput.focus();
    }, 40);
  }

  function closePerformanceModal() {
    performanceModal.classList.remove('open');
    clearError(perfErrorBox, perfErrorText);
  }

  var toggleButtons = document.querySelectorAll('.toggle-password-btn');
  toggleButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('data-toggle-target');
      var input = document.getElementById(targetId);
      if (!input) return;
      var isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(isPassword));
    });
  });

  generalForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var userVal = generalUserInput.value.trim();
    var passVal = generalPassInput.value;

    if (userVal === GENERAL_USER && passVal === GENERAL_PASS) {
      clearError(generalErrorBox, generalErrorText);
      sessionStorage.setItem(STORAGE_GENERAL, 'true');
      renderAppState();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      showError(generalErrorBox, generalErrorText, 'Usuário ou senha incorretos');
    }
  });

  generalUserInput.addEventListener('input', function () {
    clearError(generalErrorBox, generalErrorText);
  });
  generalPassInput.addEventListener('input', function () {
    clearError(generalErrorBox, generalErrorText);
  });

  restrictedLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (!isGeneralAuthenticated()) {
        event.preventDefault();
        return;
      }
      if (!isPerformanceAuthenticated()) {
        event.preventDefault();
        openPerformanceModal(link);
      }
    });
  });

  performanceForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var userVal = perfUserInput.value.trim();
    var passVal = perfPassInput.value;

    if (userVal === PERF_USER && passVal === PERF_PASS) {
      clearError(perfErrorBox, perfErrorText);
      sessionStorage.setItem(STORAGE_PERF, 'true');
      renderAppState();
      var destination = pendingRestrictedHref;
      closePerformanceModal();
      window.location.href = destination;
    } else if (userVal === GENERAL_USER || passVal === GENERAL_PASS) {
      showError(
        perfErrorBox,
        perfErrorText,
        'Acesso restrito. Use a senha da liderança.'
      );
    } else {
      showError(perfErrorBox, perfErrorText, 'Usuário ou senha incorretos');
    }
  });

  perfUserInput.addEventListener('input', function () {
    clearError(perfErrorBox, perfErrorText);
  });
  perfPassInput.addEventListener('input', function () {
    clearError(perfErrorBox, perfErrorText);
  });

  modalCloseBtn.addEventListener('click', closePerformanceModal);
  modalCancelBtn.addEventListener('click', closePerformanceModal);

  performanceModal.addEventListener('click', function (event) {
    if (event.target === performanceModal) {
      closePerformanceModal();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && performanceModal.classList.contains('open')) {
      closePerformanceModal();
    }
  });

  function initInteractiveBackground() {
    var canvas = document.getElementById('interactive-bg');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var width = 0;
    var height = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var nodes = [];
    var pointer = { x: -1000, y: -1000, active: false };

    function createNodes() {
      var count = Math.min(48, Math.max(22, Math.floor((width * height) / 28000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          radius: 1.4 + Math.random() * 1.6,
          isBlue: i % 3 === 0
        });
      }
    }

    function resize() {
      var rect = entrySection.getBoundingClientRect();
      width = rect.width || window.innerWidth;
      height = rect.height || window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createNodes();
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      if (pointer.active) {
        var grad = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 260);
        grad.addColorStop(0, 'rgba(0, 102, 204, 0.065)');
        grad.addColorStop(1, 'rgba(0, 102, 204, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
      ctx.lineWidth = 1;
      var gridStep = 96;
      ctx.beginPath();
      for (var gx = gridStep; gx < width; gx += gridStep) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
      }
      for (var gy = gridStep; gy < height; gy += gridStep) {
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
      }
      ctx.stroke();

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (!prefersReducedMotion) {
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;

          if (pointer.active) {
            var dxp = pointer.x - n.x;
            var dyp = pointer.y - n.y;
            var distP = Math.sqrt(dxp * dxp + dyp * dyp);
            if (distP > 18 && distP < 180) {
              n.x += (dxp / distP) * 0.25;
              n.y += (dyp / distP) * 0.25;
            }
          }
        }

        for (var j = i + 1; j < nodes.length; j++) {
          var m = nodes[j];
          var dx = n.x - m.x;
          var dy = n.y - m.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 155) {
            var alpha = (1 - dist / 155) * 0.16;
            ctx.strokeStyle =
              n.isBlue || m.isBlue
                ? 'rgba(0, 75, 147, ' + alpha.toFixed(3) + ')'
                : 'rgba(100, 116, 139, ' + (alpha * 0.85).toFixed(3) + ')';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        if (pointer.active) {
          var pdx = n.x - pointer.x;
          var pdy = n.y - pointer.y;
          var pDist = Math.sqrt(pdx * pdx + pdy * pdy);
          if (pDist < 170) {
            var pAlpha = (1 - pDist / 170) * 0.22;
            ctx.strokeStyle = 'rgba(0, 102, 204, ' + pAlpha.toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = n.isBlue ? 'rgba(0, 75, 147, 0.34)' : 'rgba(100, 116, 139, 0.28)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        window.requestAnimationFrame(drawFrame);
      }
    }

    entrySection.addEventListener('mousemove', function (e) {
      var rect = entrySection.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    });

    entrySection.addEventListener('mouseleave', function () {
      pointer.active = false;
    });

    resizeInteractiveBg = function () {
      if (!entrySection.hidden) {
        resize();
        if (prefersReducedMotion) drawFrame();
      }
    };

    window.addEventListener('resize', resizeInteractiveBg);

    resize();
    drawFrame();
  }

  initInteractiveBackground();
  renderAppState();
})();
