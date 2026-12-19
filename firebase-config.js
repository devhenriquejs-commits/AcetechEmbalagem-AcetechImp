const firebaseConfig = {
  apiKey: "AIzaSyB-K4g_XBCWxc1MK4a-LP-bg_50T02GfnQ",
  authDomain: "acetech-modelo.firebaseapp.com",
  projectId: "acetech-modelo",
  storageBucket: "acetech-modelo.firebasestorage.app",
  messagingSenderId: "1036527757223",
  appId: "1:1036527757223:web:9f80724b8f866c6e3a3882",
  measurementId: "G-ED1WL9D46D"
};

window.firebaseConfig = firebaseConfig;

if (typeof firebase !== "undefined" && !firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

if (typeof firebase !== "undefined" && firebase.apps.length) {
  window.db = firebase.firestore();
}