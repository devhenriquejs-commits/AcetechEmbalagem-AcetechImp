const firebaseConfig = {
  apiKey: "AIzaSyB-K4Q_XGWxc1MK4a-LP-bg_5BT82GrnQ0",
  authDomain: "acetech-modelo.firebaseapp.com",
  projectId: "acetech-modelo",
  storageBucket: "acetech-modelo.firebasestorage.app",
  messagingSenderId: "1036527757223",
  appId: "1:1036527757223:web:9f80724b8f866c6e3a3862",
  measurementId: "G-ED1WL9D46D"
};

window.firebaseConfig = firebaseConfig;

if (typeof firebase !== "undefined" && !firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

if (typeof firebase !== "undefined" && firebase.apps.length) {
  window.db = firebase.firestore();
}