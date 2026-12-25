import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from "firebase/auth";
import { auth } from "./firebase";
import { useAuth } from "./AuthContext";

function friendlyError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/invalid-email": "Email address सही नहीं है।",
    "auth/user-not-found": "इस email से कोई account नहीं मिला।",
    "auth/wrong-password": "Password गलत है।",
    "auth/invalid-credential": "Email या password सही नहीं है।",
    "auth/email-already-in-use": "इस email से account पहले से बना हुआ है।",
    "auth/weak-password": "Password कम से कम 6 characters का रखें।",
    "auth/too-many-requests": "बहुत बार कोशिश हुई है। कुछ देर बाद फिर प्रयास करें।",
    "auth/network-request-failed": "Internet connection जाँचकर फिर कोशिश करें।",
    "auth/operation-not-allowed": "Firebase में Email/Password sign-in चालू करें।",
    "auth/unauthorized-domain": "यह website domain Firebase Authorized domains में जोड़ें।",
  };
  return messages[code] || "कुछ समस्या हुई। कृपया दोबारा कोशिश करें।";
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export default function App() {
  const { user, loading } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function clearMessages() {
    setNotice("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    clearMessages();

    const cleanEmail = email.trim().toLowerCase();
    if (!validateEmail(cleanEmail)) {
      setError("कृपया सही email address डालें।");
      return;
    }
    if (mode !== "reset" && password.length < 6) {
      setError("Password कम से कम 6 characters का होना चाहिए।");
      return;
    }
    if (mode === "signup" && !name.trim()) {
      setError("अपना नाम लिखें।");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signup") {
        const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(credential.user, { displayName: name.trim() });
        setNotice("Account बन गया है। StudyCircle में आपका स्वागत है!");
      } else if (mode === "login") {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      } else {
        await sendPasswordResetEmail(auth, cleanEmail);
        setNotice("Password reset link आपके email पर भेज दिया गया है। Inbox और Spam folder जाँचें।");
      }
    } catch (err) {
      console.error(err);
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setError("");
    try {
      await signOut(auth);
      setMode("login");
      setPassword("");
      setNotice("आप logout हो गए हैं।");
    } catch (err) {
      setError(friendlyError(err));
    }
  }

  if (loading) {
    return <main className="center-screen"><div className="loader" /><p>StudyCircle खुल रहा है…</p></main>;
  }

  if (user) {
    return (
      <main className="dashboard-wrap">
        <header className="topbar">
          <a className="brand" href="/" aria-label="StudyCircle home"><span className="brand-mark">S</span> StudyCircle</a>
          <button className="outline-button" onClick={handleLogout}>Logout</button>
        </header>
        <section className="welcome-card">
          <div className="eyebrow">YOUR STUDY SPACE</div>
          <h1>स्वागत है, {user.displayName || user.email?.split("@")[0] || "Student"}!</h1>
          <p>आपका account सफलतापूर्वक login हो गया है।</p>
          <div className="next-step">
            <span className="status-dot" />
            Login system तैयार है। अगला चरण Home Dashboard और Study Groups बनाना है।
          </div>
        </section>
      </main>
    );
  }

  const title = mode === "signup" ? "अपना account बनाएँ" : mode === "reset" ? "Password reset करें" : "वापस स्वागत है";
  const subtitle = mode === "signup"
    ? "दोस्तों के साथ मिलकर पढ़ाई शुरू करें।"
    : mode === "reset"
      ? "हम आपके email पर reset link भेजेंगे।"
      : "अपने StudyCircle account में login करें।";

  return (
    <main className="auth-layout">
      <section className="intro-panel">
        <a className="brand brand-light" href="/"><span className="brand-mark">S</span> StudyCircle</a>
        <div className="intro-content">
          <div className="eyebrow light-eyebrow">STUDY TOGETHER. GROW TOGETHER.</div>
          <h1>पढ़ाई अब<br /><span>अकेले नहीं।</span></h1>
          <p>अपने दोस्तों के साथ जुड़ें, live पढ़ाई करें और अपनी progress को track करें।</p>
          <div className="feature-pills"><span>● Live Study</span><span>● Study Groups</span><span>● Progress Tracking</span></div>
        </div>
        <div className="intro-footer">A focused space for your goals.</div>
      </section>

      <section className="form-panel">
        <div className="form-card">
          <div className="mobile-brand"><span className="brand-mark">S</span> StudyCircle</div>
          <div className="eyebrow">YOUR LEARNING JOURNEY</div>
          <h2>{title}</h2>
          <p className="form-subtitle">{subtitle}</p>

          {error && <div className="alert error" role="alert">{error}</div>}
          {notice && <div className="alert success" role="status">{notice}</div>}

          <form onSubmit={handleSubmit} noValidate>
            {mode === "signup" && (
              <label className="field">
                <span>पूरा नाम</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="अपना नाम लिखें" autoComplete="name" maxLength={60} />
              </label>
            )}
            <label className="field">
              <span>Email address</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" autoComplete="email" inputMode="email" />
            </label>
            {mode !== "reset" && (
              <label className="field">
                <span>Password</span>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="कम से कम 6 characters" autoComplete={mode === "signup" ? "new-password" : "current-password"} />
              </label>
            )}
            {mode === "login" && (
              <div className="form-row">
                <button type="button" className="text-button" onClick={() => { clearMessages(); setMode("reset"); }}>Forgot password?</button>
              </div>
            )}
            <button className="primary-button" type="submit" disabled={busy}>
              {busy ? "कृपया प्रतीक्षा करें…" : mode === "signup" ? "Create Account" : mode === "reset" ? "Send Reset Link" : "Login"}
              {!busy && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <div className="switch-mode">
            {mode === "signup" ? "पहले से account है?" : "नया account बनाना है?"}{" "}
            <button className="text-button" onClick={() => { clearMessages(); setMode(mode === "signup" ? "login" : "signup"); }}>
              {mode === "signup" ? "Login करें" : "Sign up करें"}
            </button>
          </div>
          {mode === "reset" && <button className="back-link" onClick={() => { clearMessages(); setMode("login"); }}>← Login पर वापस जाएँ</button>}
          <p className="terms">आगे बढ़कर आप StudyCircle के उपयोग की शर्तों से सहमत होते हैं।</p>
        </div>
      </section>
    </main>
  );
}
