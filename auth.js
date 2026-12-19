/*
 * Acetech - autenticacao e perfis de acesso.
 *
 * O login e feito pelo Firebase Authentication. O perfil de cada pessoa
 * fica no Firestore em usuarios/{uid}, com os campos:
 *   nome: "Nome da pessoa"
 *   email: "pessoa@empresa.com.br"
 *   perfil: "admin" | "lideranca" | "colorista" | "operador" | "estoque"
 *   ativo: true
 *
 * Nenhuma senha fica neste arquivo. A protecao real dos dados esta nas
 * regras do Firestore (firestore.rules); este arquivo cuida da tela.
 */
(function () {
  'use strict';

  var LEADER_ROLES = ['admin', 'lideranca'];
  var currentUser = null;
  var currentProfile = null;
  var authReadyResolve;
  var authReady = new Promise(function (resolve) { authReadyResolve = resolve; });
  var settled = false;

  function normalizeRole(role) {
    return String(role || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function isLeaderProfile(profile) {
    return !!profile && LEADER_ROLES.indexOf(normalizeRole(profile.perfil)) !== -1;
  }

  function revealPage() {
    document.documentElement.style.visibility = 'visible';
  }

  function redirectToLogin(loginUrl, reason) {
    var separator = loginUrl.indexOf('?') === -1 ? '?' : '&';
    window.location.replace(loginUrl + separator + 'acesso=' + encodeURIComponent(reason));
  }

  function loadProfile(user) {
    if (!user) return Promise.resolve(null);
    return firebase.firestore().collection('usuarios').doc(user.uid).get()
      .then(function (doc) {
        if (!doc.exists) return null;
        var data = doc.data() || {};
        if (data.ativo === false) return null;
        return {
          uid: user.uid,
          nome: data.nome || user.displayName || '',
          email: data.email || user.email || '',
          perfil: normalizeRole(data.perfil)
        };
      })
      .catch(function () { return null; });
  }

  function initAuth() {
    if (typeof firebase === 'undefined' || !firebase.apps.length || !firebase.auth) {
      authReadyResolve({ user: null, profile: null, error: 'firebase-auth-indisponivel' });
      return;
    }

    firebase.auth().setPersistence(firebase.auth.Auth.Persistence.SESSION)
      .catch(function () { /* segue com a persistencia padrao */ })
      .then(function () {
        firebase.auth().onAuthStateChanged(function (user) {
          currentUser = user;
          loadProfile(user).then(function (profile) {
            currentProfile = profile;
            if (!settled) {
              settled = true;
              authReadyResolve({ user: currentUser, profile: currentProfile });
            }
            document.dispatchEvent(new CustomEvent('acetech-auth-changed', {
              detail: { user: currentUser, profile: currentProfile }
            }));
          });
        });
      });
  }

  /*
   * Protege uma pagina de modulo.
   * options.roles: perfis aceitos (vazio = qualquer usuario ativo)
   * options.loginUrl: caminho do portal, ex.: '../index.html'
   */
  function requireAuth(options) {
    options = options || {};
    var roles = (options.roles || []).map(normalizeRole);
    var loginUrl = options.loginUrl || '../index.html';
    document.documentElement.style.visibility = 'hidden';

    return authReady.then(function (state) {
      if (!state.user) {
        redirectToLogin(loginUrl, 'sem-login');
        return state;
      }
      if (!state.profile) {
        redirectToLogin(loginUrl, 'sem-perfil');
        return state;
      }
      if (roles.length && roles.indexOf(state.profile.perfil) === -1) {
        redirectToLogin(loginUrl, 'sem-permissao');
        return state;
      }
      revealPage();
      return state;
    });
  }

  function signIn(email, password) {
    return firebase.auth().signInWithEmailAndPassword(String(email || '').trim(), password)
      .then(function (credential) {
        return loadProfile(credential.user).then(function (profile) {
          if (!profile) {
            return firebase.auth().signOut().then(function () {
              var error = new Error('Usuario sem perfil ativo no sistema. Procure o administrador.');
              error.code = 'acetech/sem-perfil';
              throw error;
            });
          }
          currentUser = credential.user;
          currentProfile = profile;
          return { user: currentUser, profile: currentProfile };
        });
      });
  }

  function signOut() {
    currentUser = null;
    currentProfile = null;
    return firebase.auth().signOut();
  }

  window.AcetechAuth = {
    ready: authReady,
    requireAuth: requireAuth,
    signIn: signIn,
    signOut: signOut,
    isLeaderProfile: isLeaderProfile,
    getUser: function () { return currentUser; },
    getProfile: function () { return currentProfile; }
  };

  initAuth();
})();
