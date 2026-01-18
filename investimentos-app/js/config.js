// Configuração do Firebase
// IMPORTANTE: Substitua as credenciais abaixo pelas do seu projeto Firebase
const firebaseConfig = {
  apiKey: "AIzaSyC8kvLMRppFCb56qmTv5ZjU1QDt1HS0rOA",
  authDomain: "investimentos-3ab39.firebaseapp.com",
  projectId: "investimentos-3ab39",
  storageBucket: "investimentos-3ab39.firebasestorage.app",
  messagingSenderId: "970098435285",
  appId: "1:970098435285:web:822b7644f3b9479105ee5c",
  measurementId: "G-TN14BPLGLR"
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);

// Exportar instâncias
const auth = firebase.auth();
const db = firebase.firestore();

// Configurar persistência
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
