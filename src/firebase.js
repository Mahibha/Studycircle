import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDYoRWuWdW70sv1LrExF_iPO7LJ7ITe12M",
  authDomain: "studycircle-14b94.firebaseapp.com",
  projectId: "studycircle-14b94",
  storageBucket: "studycircle-14b94.firebasestorage.app",
  messagingSenderId: "432332500425",
  appId: "1:432332500425:web:4e097f488fd16e5b2b0c18",
  measurementId: "G-TVCB3FBTVH"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
