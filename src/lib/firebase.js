// Conexión a Firebase para el modo dueto. Funciona en web, EXE y APK.
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyD85Nio3hH1nz97DU2lx2AUUgz3k80qhpI",
  authDomain: "marcstudy-ee07f.firebaseapp.com",
  databaseURL: "https://marcstudy-ee07f-default-rtdb.firebaseio.com",
  projectId: "marcstudy-ee07f",
  storageBucket: "marcstudy-ee07f.firebasestorage.app",
  messagingSenderId: "158392811266",
  appId: "1:158392811266:web:2e55976cf50bf42e490c1b",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);

let sesionPromesa = null;

// Devuelve el usuario anónimo actual; si no hay, lo crea.
export function asegurarSesion() {
  // Con Google iniciado (o ya anónimo) se usa esa sesión.
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  sesionPromesa = null;
  return crearSesion();
}

function crearSesion() {
  if (!sesionPromesa) {
    sesionPromesa = new Promise((resolve, reject) => {
      let quitar = null;
      quitar = onAuthStateChanged(
        auth,
        async (user) => {
          if (quitar) quitar();
          if (user) return resolve(user);
          try {
            const cred = await signInAnonymously(auth);
            resolve(cred.user);
          } catch (e) {
            sesionPromesa = null;
            reject(e);
          }
        },
        reject
      );
    });
  }
  return sesionPromesa;
}
