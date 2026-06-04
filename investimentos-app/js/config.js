// Firebase is auto-initialized by Firebase Hosting via /__/firebase/init.js
// No credentials are hardcoded here. See: https://firebase.google.com/docs/hosting/reserved-urls

const auth = firebase.auth();
const db = firebase.firestore();

auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
