import React, { useEffect, useRef, useState } from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile
} from "firebase/auth";
import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from "firebase/firestore";
import { auth, db } from "./firebase";

const styles = `
*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;background:#f5f7fb;color:#202938}button,input{font:inherit}button{cursor:pointer}
.loading{min-height:100vh;display:grid;place-items:center}.auth{min-height:100vh;display:grid;place-items:center;padding:20px;background:#eef2ff}
.auth-card{width:100%;max-width:420px;background:white;padding:30px;border-radius:18px;box-shadow:0 10px 35px #18234a14;text-align:center}
.logo,.small-logo,.avatar,.group-icon{display:grid;place-items:center;background:#4f46e5;color:white;font-weight:bold;border-radius:12px}
.logo{width:54px;height:54px;margin:auto;font-size:27px}.tabs{display:flex;background:#f1f3f9;padding:5px;border-radius:9px;margin:22px 0}
.tabs button{flex:1;border:0;padding:11px;background:transparent;border-radius:7px}.tabs .sel{background:white;color:#4f46e5}
input{width:100%;padding:13px;margin:7px 0;border:1px solid #dce1eb;border-radius:9px;outline:none}
.primary,.secondary,.danger,.logout{border:0;border-radius:9px;padding:12px 17px;font-weight:600}.primary{background:#4f46e5;color:white}.secondary{background:#eef0ff;color:#4f46e5}.danger,.logout{background:#fff0f0;color:#c93645}.full{width:100%;margin-top:10px}.link{border:0;background:none;color:#4f46e5;padding:12px}.message{color:#c93645;font-size:13px;overflow-wrap:anywhere}
.top{height:66px;background:white;border-bottom:1px solid #e8ebf2;display:flex;align-items:center;justify-content:space-between;padding:0 25px}
.brand{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:bold}.small-logo{width:38px;height:38px}
.layout{display:flex;min-height:calc(100vh - 66px)}aside{width:230px;background:white;border-right:1px solid #e8ebf2;padding:20px 14px;flex-shrink:0}
.user{padding:8px 5px 20px;border-bottom:1px solid #eee;margin-bottom:12px;overflow-wrap:anywhere}.nav{display:block;width:100%;text-align:left;padding:13px;border:0;background:transparent;border-radius:8px;color:#687284;margin:4px 0}.nav.active{background:#eeeeff;color:#4f46e5;font-weight:bold}
.avatar{width:40px;height:40px;display:inline-grid;border-radius:50%;margin-right:8px;background:#e8eaff;color:#4f46e5}
main{width:100%;max-width:1500px;margin:auto;padding:30px;min-width:0}h1{font-size:27px;margin-top:0}.muted,small{color:#7b8494}.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px;margin:22px 0}
.stat,.panel,.group{background:white;border:1px solid #e8ebf2;border-radius:14px;padding:20px}.stat{display:flex;flex-direction:column;gap:9px}.stat strong{font-size:24px}
.panel{margin:18px 0}.center{text-align:center}.timer{font-size:48px;color:#4f46e5;font-weight:bold;letter-spacing:2px;margin:20px}
.row{display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap}.camera{max-width:520px;height:260px;margin:18px auto;background:#171b2b;border-radius:12px;overflow:hidden;display:grid;place-items:center;color:white}.camera video{width:100%;height:100%;object-fit:cover}
.groups{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:20px}.group{display:flex;flex-direction:column;align-items:flex-start;gap:10px;text-align:left;color:#202938}.group-icon{width:42px;height:42px;font-size:22px}.invite{background:#f4f5ff;padding:16px;border-radius:10px;margin:20px 0}
.mobile{display:none}
@media(max-width:850px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.groups{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:650px){.top{height:60px;padding:0 14px}.layout{display:block}aside{display:none}main{padding:22px 14px 90px}h1{font-size:23px}.stats{grid-template-columns:1fr}.groups{grid-template-columns:repeat(2,minmax(0,1fr))}.group{padding:14px;overflow-wrap:anywhere}.camera{height:220px}.mobile{display:flex;position:fixed;bottom:0;left:0;right:0;height:64px;background:white;border-top:1px solid #e8ebf2;justify-content:space-around;align-items:center;z-index:5}.mobile button{border:0;background:none;color:#4f46e5;display:flex;flex-direction:column;gap:3px;align-items:center}.mobile span{font-size:11px}}
`;

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [page, setPage] = useState("home");
  const [groups, setGroups] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [selected, setSelected] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const sessionStartRef = useRef(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) {
      setGroups([]);
      setSessions([]);
      return;
    }
    const groupsQuery = query(
      collection(db, "groups"),
      where("members", "array-contains", user.uid)
    );
    const stopGroups = onSnapshot(groupsQuery, (snapshot) => {
      setGroups(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    }, (error) => setMessage("Groups load nahi hue: " + error.message));

    const sessionsQuery = query(
      collection(db, "studySessions"),
      where("userId", "==", user.uid)
    );
    const stopSessions = onSnapshot(sessionsQuery, (snapshot) => {
      setSessions(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    }, (error) => setMessage("Study data load nahi hua: " + error.message));

    return () => {
      stopGroups();
      stopSessions();
    };
  }, [user]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!running || !activeSessionId) return;
    const saveTimer = setInterval(async () => {
      try {
        const elapsed = Math.floor((Date.now() - sessionStartRef.current) / 1000);
        await updateDoc(doc(db, "studySessions", activeSessionId), {
          durationSeconds: elapsed,
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        setMessage("Study time save nahi hua: " + error.message);
      }
    }, 15000);
    return () => clearInterval(saveTimer);
  }, [running, activeSessionId]);

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOn, page]);

  useEffect(() => () => {
    if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
  }, []);

  const formatTime = (value) => [
    Math.floor(value / 3600),
    Math.floor((value % 3600) / 60),
    value % 60
  ].map((part) => String(part).padStart(2, "0")).join(":");

  const authSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    try {
      if (mode === "signup") {
        if (!name.trim()) throw new Error("Apna naam likho.");
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(credential.user, { displayName: name.trim() });
        await setDoc(doc(db, "users", credential.user.uid), {
          uid: credential.user.uid,
          name: name.trim(),
          email: credential.user.email,
          createdAt: serverTimestamp()
        });
      } else {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        const profileRef = doc(db, "users", credential.user.uid);
        const profile = await getDoc(profileRef);
        if (!profile.exists()) {
          await setDoc(profileRef, {
            uid: credential.user.uid,
            name: credential.user.displayName || "Study Member",
            email: credential.user.email,
            createdAt: serverTimestamp()
          });
        }
      }
    } catch (error) {
      setMessage(error.message);
    }
  };

  const resetPassword = async () => {
    try {
      if (!email.trim()) throw new Error("Pehle email address likho.");
      await sendPasswordResetEmail(auth, email);
      setMessage("Password reset link email par bhej diya gaya hai.");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const createGroup = async (event) => {
    event.preventDefault();
    if (!groupName.trim() || !user) return;
    setMessage("");
    try {
      const code = Math.random().toString(36).slice(2, 8).toUpperCase();
      const groupRef = await addDoc(collection(db, "groups"), {
        name: groupName.trim(),
        code,
        createdBy: user.uid,
        members: [user.uid],
        createdAt: serverTimestamp()
      });
      await setDoc(doc(db, "groupInvites", code), {
        groupId: groupRef.id,
        createdBy: user.uid,
        createdAt: serverTimestamp()
      });
      const newGroup = { id: groupRef.id, name: groupName.trim(), code, createdBy: user.uid, members: [user.uid] };
      setSelected(newGroup);
      setGroupName("");
      setPage("group");
    } catch (error) {
      setMessage("Group create nahi hua: " + error.message);
    }
  };


  const joinGroup = async (event) => {
    event.preventDefault();
    const code = inviteCode.trim().toUpperCase();
    if (!code || !user) return;
    setJoining(true);
    setMessage("");
    try {
      const inviteSnap = await getDoc(doc(db, "groupInvites", code));
      if (!inviteSnap.exists()) throw new Error("Invite code galat hai ya expire ho chuka hai.");
      const groupId = inviteSnap.data().groupId;
      const groupRef = doc(db, "groups", groupId);
      const groupSnap = await getDoc(groupRef);
      if (!groupSnap.exists()) throw new Error("Ye group ab available nahi hai.");
      const memberIds = groupSnap.data().members || [];
      if (!memberIds.includes(user.uid)) {
        await updateDoc(groupRef, { members: arrayUnion(user.uid) });
      }
      setSelected({ id: groupId, ...groupSnap.data(), members: [...memberIds, user.uid] });
      setInviteCode("");
      setPage("group");
      setMessage("Group successfully join ho gaya!");
    } catch (error) {
      setMessage("Group join nahi hua: " + error.message);
    } finally {
      setJoining(false);
    }
  };

  const startStudy = async () => {
    setMessage("");
    try {
      const startTime = Date.now();
      const sessionRef = await addDoc(collection(db, "studySessions"), {
        userId: user.uid,
        groupId: null,
        startedAt: serverTimestamp(),
        durationSeconds: 0,
        status: "active"
      });
      sessionStartRef.current = startTime;
      setActiveSessionId(sessionRef.id);
      setSeconds(0);
      setRunning(true);
    } catch (error) {
      setMessage("Study session start nahi hua: " + error.message);
    }
  };

  const pauseStudy = async () => {
    setRunning(false);
    if (!activeSessionId) return;
    try {
      const elapsed = Math.floor((Date.now() - sessionStartRef.current) / 1000);
      await updateDoc(doc(db, "studySessions", activeSessionId), {
        durationSeconds: elapsed,
        status: "paused",
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      setMessage("Study session save nahi hua: " + error.message);
    }
  };

  const resetStudy = async () => {
    setRunning(false);
    if (activeSessionId) {
      try {
        const elapsed = Math.floor((Date.now() - sessionStartRef.current) / 1000);
        await updateDoc(doc(db, "studySessions", activeSessionId), {
          durationSeconds: elapsed,
          status: "completed",
          endedAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        setMessage("Study session save nahi hua: " + error.message);
      }
    }
    setActiveSessionId(null);
    setSeconds(0);
  };

  const stopCamera = () => {
    if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  const startCamera = async () => {
    try {
      setCameraError("");
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setCameraOn(true);
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      setCameraError("Camera permission nahi mili. Browser settings check karo.");
    }
  };

  const logout = async () => {
    if (running) await pauseStudy();
    stopCamera();
    await signOut(auth);
  };

  const totalSavedSeconds = sessions.reduce((total, session) => total + (Number(session.durationSeconds) || 0), 0);

  if (loading) return <div className="loading">StudyCircle loading...</div>;

  if (!user) return <div className="auth"><style>{styles}</style><div className="auth-card">
    <div className="logo">S</div><h1>StudyCircle</h1><p className="muted">Study together. Grow together.</p>
    <div className="tabs">
      <button className={mode === "login" ? "sel" : ""} onClick={() => { setMode("login"); setMessage(""); }}>Login</button>
      <button className={mode === "signup" ? "sel" : ""} onClick={() => { setMode("signup"); setMessage(""); }}>Create Account</button>
    </div>
    <form onSubmit={authSubmit}>
      {mode === "signup" && <input placeholder="Your name" value={name} onChange={(event) => setName(event.target.value)} required />}
      <input type="email" placeholder="Email address" value={email} onChange={(event) => setEmail(event.target.value)} required />
      <input type="password" placeholder="Password (minimum 6 characters)" value={password} onChange={(event) => setPassword(event.target.value)} minLength="6" required />
      <button className="primary full" type="submit">{mode === "login" ? "Login" : "Create Account"}</button>
    </form>
    {mode === "login" && <button className="link" onClick={resetPassword}>Forgot password?</button>}
    {message && <p className="message">{message}</p>}
  </div></div>;

  return <div><style>{styles}</style>
    <header className="top"><div className="brand"><div className="small-logo">S</div>StudyCircle</div><button className="logout" onClick={logout}>Logout</button></header>
    <div className="layout">
      <aside><div className="user"><div className="avatar">{(user.email || "U")[0].toUpperCase()}</div><strong>{user.displayName || user.email}</strong><p className="muted">Study member</p></div>
        <button className={"nav " + (page === "home" ? "active" : "")} onClick={() => setPage("home")}>⌂ Home</button>
        <button className={"nav " + (["groups", "group"].includes(page) ? "active" : "")} onClick={() => setPage("groups")}>♧ My Groups</button>
        <button className={"nav " + (page === "profile" ? "active" : "")} onClick={() => setPage("profile")}>◉ Profile</button>
      </aside>
      <main>
        {message && <p className="message">{message}</p>}
        {page === "home" && <>
          <h1>Welcome to StudyCircle</h1><p className="muted">Your study journey starts here.</p>
          <div className="stats">
            <div className="stat"><span>This session</span><strong>{formatTime(seconds)}</strong><small>Current study time</small></div>
            <div className="stat"><span>Saved study time</span><strong>{formatTime(totalSavedSeconds)}</strong><small>Across saved sessions</small></div>
            <div className="stat"><span>My groups</span><strong>{groups.length}</strong><small>Synced with Firestore</small></div>
          </div>
          <section className="panel center"><h2>Study Session</h2><p className="muted">Start, pause and save your study time.</p><div className="timer">{formatTime(seconds)}</div>
            <div className="row">
              {!running && !activeSessionId && <button className="primary" onClick={startStudy}>Start Studying</button>}
              {running && <button className="secondary" onClick={pauseStudy}>Pause Study</button>}
              {activeSessionId && !running && <button className="primary" onClick={async () => { sessionStartRef.current = Date.now() - seconds * 1000; setRunning(true); try { await updateDoc(doc(db, "studySessions", activeSessionId), { status: "active", updatedAt: serverTimestamp() }); } catch (error) { setMessage(error.message); } }}>Resume Study</button>}
              {(seconds > 0 || activeSessionId) && <button className="danger" onClick={resetStudy}>End & Save</button>}
            </div>
          </section>
          <section className="panel center"><h2>My Camera</h2><p className="muted">Microphone remains off.</p>
            <div className="camera">{cameraOn ? <video ref={videoRef} autoPlay muted playsInline /> : <span>Camera preview will appear here</span>}</div>
            <div className="row">{cameraOn ? <button className="danger" onClick={stopCamera}>Turn Camera Off</button> : <button className="primary" onClick={startCamera}>Turn Camera On</button>}</div>
            {cameraError && <p className="message">{cameraError}</p>}
          </section>
          <section className="panel"><h2>My Groups</h2>
            {groups.length === 0 ? <p className="muted">No groups created yet.</p> : <div className="groups">{groups.slice(0, 3).map((group) => <button className="group" key={group.id} onClick={() => { setSelected(group); setPage("group"); }}><div className="group-icon">♧</div><strong>{group.name}</strong><small>Code: {group.code}</small></button>)}</div>}
            <button className="link" onClick={() => setPage("groups")}>View all groups →</button>
          </section>
        </>}
        {page === "groups" && <>
          <h1>My Groups</h1><p className="muted">Groups are saved online and update in real time.</p>
          <form className="row" onSubmit={createGroup}><input style={{ maxWidth: 420 }} placeholder="Enter group name" value={groupName} onChange={(event) => setGroupName(event.target.value)} required /><button className="primary" type="submit">+ Create Group</button></form>
          <section className="panel">
            <h2>Join a Group</h2>
            <p className="muted">Apne friend se invite code lekar yahan enter karo.</p>
            <form className="row" onSubmit={joinGroup}>
              <input style={{ maxWidth: 300, textTransform: "uppercase" }} placeholder="Enter invite code" value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} maxLength="12" required />
              <button className="primary" type="submit" disabled={joining}>{joining ? "Joining..." : "Join Group"}</button>
            </form>
          </section>
          {groups.length === 0 ? <p className="panel muted">No groups yet. Create your first group or join with an invite code.</p> : <div className="groups">{groups.map((group) => <button className="group" key={group.id} onClick={() => { setSelected(group); setPage("group"); }}><div className="group-icon">♧</div><strong>{group.name}</strong><small>Invite code: {group.code}</small>Open group →</button>)}</div>}
        </>}
        {page === "group" && selected && <>
          <button className="link" onClick={() => setPage("groups")}>← Back to groups</button>
          <section className="panel center"><div className="group-icon" style={{ margin: "auto" }}>♧</div><h1>{selected.name}</h1><p className="muted">Study group</p>
            <div className="invite"><p>Invite code</p><strong>{selected.code}</strong><p><button className="secondary" onClick={() => { navigator.clipboard?.writeText(selected.code); setMessage("Invite code copied."); }}>Copy Code</button></p></div>
            <p className="muted">Members: {(selected.members || []).length}</p>
            <p className="muted">Share this code with friends so they can join your group.</p>
          </section>
        </>}
        {page === "profile" && <>
          <h1>My Profile</h1><section className="panel center"><div className="avatar" style={{ width: 70, height: 70, margin: "auto", fontSize: 25 }}>{(user.email || "U")[0].toUpperCase()}</div>
            <h2>{user.displayName || "Study Member"}</h2><p className="muted">{user.email}</p><p>Saved study time: <strong>{formatTime(totalSavedSeconds)}</strong></p><p>Groups: <strong>{groups.length}</strong></p><button className="danger" onClick={logout}>Logout</button>
          </section>
        </>}
      </main>
    </div>
    <nav className="mobile"><button onClick={() => setPage("home")}>⌂<span>Home</span></button><button onClick={() => setPage("groups")}>♧<span>Groups</span></button><button onClick={() => setPage("profile")}>◉<span>Profile</span></button></nav>
  </div>;
}
