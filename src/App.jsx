
import { useState, useEffect } from "react";
import {
  signOut
} from "firebase/auth";
import { auth } from "./firebase";
import { useAuth } from "./AuthContext";

const getSaved = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map(v => String(v).padStart(2, "0")).join(":");
}

export default function App() {
  const { user, loading } = useAuth();

  const [page, setPage] = useState("home");
  const [groups, setGroups] = useState(() => getSaved("sc_groups", []));
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupName, setGroupName] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [sessions, setSessions] = useState(() => getSaved("sc_sessions", []));
  const [notice, setNotice] = useState("");

  const displayName =
    user?.displayName || user?.email?.split("@")[0] || "Student";

  useEffect(() => {
    localStorage.setItem("sc_groups", JSON.stringify(groups));
  }, [groups]);

  useEffect(() => {
    localStorage.setItem("sc_sessions", JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSeconds(value => value + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const today = new Date().toDateString();

  const todaySeconds = sessions
    .filter(s => s.date === today)
    .reduce((sum, s) => sum + s.duration, 0);

  const weekSeconds = sessions
    .filter(s => Date.now() - s.timestamp < 7 * 86400000)
    .reduce((sum, s) => sum + s.duration, 0);

  const monthSeconds = sessions
    .filter(s => {
      const d = new Date(s.timestamp);
      const now = new Date();
      return d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, s) => sum + s.duration, 0);

  function finishSession() {
    setRunning(false);
    if (seconds > 0) {
      setSessions(prev => [
        ...prev,
        {
          duration: seconds,
          date: today,
          timestamp: Date.now()
        }
      ]);
    }
    setSeconds(0);
    setNotice("Study session समाप्त हो गया।");
  }

  function createGroup(e) {
    e.preventDefault();
    const cleanName = groupName.trim();
    if (!cleanName) return;

    const group = {
      id: Date.now().toString(),
      name: cleanName,
      code: Math.random().toString(36).substring(2, 9).toUpperCase(),
      members: [user.uid],
      createdAt: Date.now()
    };

    setGroups(prev => [...prev, group]);
    setGroupName("");
    setShowCreate(false);
    setSelectedGroup(group);
    setPage("group");
    setNotice("Group बन गया है।");
  }

  async function copyInvite(group) {
    const link = `${window.location.origin}/?group=${group.code}`;
    try {
      await navigator.clipboard.writeText(link);
      setNotice("Invite link copy हो गया है।");
    } catch {
      setNotice(`Group Invite Code: ${group.code}`);
    }
  }

  async function logout() {
    setRunning(false);
    await signOut(auth);
  }

  if (loading) {
    return (
      <div className="sc-loading">
        <div className="sc-loader" />
        <p>StudyCircle</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="sc-app">
      <style>{`
        *{box-sizing:border-box}
        .sc-app{min-height:100vh;background:#f5f7fb;color:#172033;font-family:Inter,Arial,sans-serif}
        .sc-topbar{height:70px;background:#fff;border-bottom:1px solid #e9edf4;display:flex;align-items:center;justify-content:space-between;padding:0 5%;position:sticky;top:0;z-index:10}
        .sc-brand{display:flex;align-items:center;gap:10px;font-size:21px;font-weight:800;color:#243b70}
        .sc-logo{height:38px;width:38px;background:#3159c9;color:white;border-radius:12px;display:grid;place-items:center;font-size:22px}
        .sc-top-actions{display:flex;align-items:center;gap:14px}
        .sc-avatar{height:38px;width:38px;border-radius:50%;background:#e8edff;color:#3159c9;display:grid;place-items:center;font-weight:800}
        .sc-button{border:0;border-radius:10px;padding:11px 16px;font-weight:700;cursor:pointer;font-size:14px}
        .sc-primary{background:#3159c9;color:white}
        .sc-primary:hover{background:#2449ad}
        .sc-outline{background:#fff;border:1px solid #dce2ed;color:#34415c}
        .sc-layout{max-width:1250px;margin:auto;padding:28px 22px 100px;display:grid;grid-template-columns:225px minmax(0,1fr);gap:25px}
        .sc-sidebar{background:#fff;border:1px solid #e9edf4;border-radius:17px;padding:18px;height:max-content;position:sticky;top:92px}
        .sc-nav{display:flex;align-items:center;gap:12px;width:100%;padding:13px 12px;border:0;background:transparent;color:#68748a;border-radius:10px;font-size:15px;font-weight:650;text-align:left;cursor:pointer;margin-bottom:5px}
        .sc-nav.active{background:#edf1ff;color:#3159c9}
        .sc-nav-icon{font-size:19px;width:22px;text-align:center}
        .sc-main{min-width:0}
        .sc-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:22px}
        .sc-heading h1{font-size:27px;margin:0 0 7px}
        .sc-muted{color:#7b879a;font-size:14px;margin:0}
        .sc-card{background:#fff;border:1px solid #e9edf4;border-radius:17px;padding:22px;margin-bottom:20px}
        .sc-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px;margin-bottom:20px}
        .sc-stat{background:#fff;border:1px solid #e9edf4;border-radius:15px;padding:19px}
        .sc-stat-label{font-size:13px;color:#7b879a;margin-bottom:12px}
        .sc-stat-value{font-size:25px;font-weight:800;color:#243b70}
        .sc-section-title{font-size:18px;font-weight:800;margin:0 0 5px}
        .sc-session{background:linear-gradient(120deg,#243e83,#4169d8);color:#fff;border-radius:18px;padding:25px;margin-bottom:20px}
        .sc-session .sc-muted{color:#d8e2ff}
        .sc-clock{font-size:39px;font-weight:800;letter-spacing:2px;margin:18px 0}
        .sc-session-actions{display:flex;gap:10px;flex-wrap:wrap}
        .sc-white-button{background:white;color:#294aaf}
        .sc-glass-button{background:#ffffff20;color:white;border:1px solid #ffffff50}
        .sc-empty{text-align:center;padding:28px 12px;color:#7b879a}
        .sc-empty-icon{font-size:35px;margin-bottom:10px}
        .sc-group-item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 0;border-bottom:1px solid #edf0f5}
        .sc-group-item:last-child{border-bottom:0}
        .sc-group-symbol{width:43px;height:43px;border-radius:12px;background:#edf1ff;color:#3159c9;display:grid;place-items:center;font-size:21px}
        .sc-group-info{flex:1;min-width:0}
        .sc-group-info strong{display:block;margin-bottom:5px}
        .sc-group-info span{font-size:12px;color:#8490a2}
        .sc-modal-bg{position:fixed;inset:0;background:#11182780;z-index:30;display:grid;place-items:center;padding:18px}
        .sc-modal{width:100%;max-width:420px;background:#fff;border-radius:18px;padding:25px}
        .sc-modal h2{margin-top:0}
        .sc-input{width:100%;padding:13px;border:1px solid #dce2ed;border-radius:10px;font-size:15px;margin:12px 0 18px;outline:none}
        .sc-input:focus{border-color:#3159c9}
        .sc-notice{position:fixed;bottom:25px;left:50%;transform:translateX(-50%);background:#172033;color:white;padding:12px 20px;border-radius:12px;z-index:50;font-size:14px;max-width:90%;text-align:center}
        .sc-mobile-nav{display:none}
        .sc-loading{min-height:100vh;display:grid;place-content:center;text-align:center;color:#3159c9}
        .sc-loader{width:35px;height:35px;border:4px solid #e2e8f5;border-top-color:#3159c9;border-radius:50%;animation:scspin .8s linear infinite;margin:auto}
        @keyframes scspin{to{transform:rotate(360deg)}}
        @media(max-width:760px){
          .sc-topbar{padding:0 16px;height:62px}
          .sc-layout{display:block;padding:22px 14px 100px}
          .sc-sidebar{display:none}
          .sc-heading h1{font-size:23px}
          .sc-stats{gap:9px}
          .sc-stat{padding:13px 10px}
          .sc-stat-value{font-size:18px}
          .sc-stat-label{font-size:11px}
          .sc-card{padding:17px}
          .sc-session{padding:20px}
          .sc-clock{font-size:32px}
          .sc-mobile-nav{display:flex;position:fixed;bottom:0;left:0;right:0;background:white;border-top:1px solid #e9edf4;justify-content:space-around;padding:9px 4px calc(9px + env(safe-area-inset-bottom));z-index:20}
          .sc-mobile-nav button{border:0;background:transparent;color:#7b879a;font-size:11px;display:grid;gap:4px;justify-items:center}
          .sc-mobile-nav button.active{color:#3159c9;font-weight:800}
          .sc-mobile-nav span{font-size:20px}
        }
        @media(min-width:761px) and (max-width:1050px){
          .sc-layout{grid-template-columns:190px minmax(0,1fr);gap:15px}
        }
      `}</style>

      <header className="sc-topbar">
        <div className="sc-brand">
          <span className="sc-logo">S</span>
          StudyCircle
        </div>
        <div className="sc-top-actions">
          <div className="sc-avatar">{displayName.charAt(0).toUpperCase()}</div>
          <button className="sc-button sc-outline" onClick={logout}>Logout</button>
        </div>
      </header>

      <div className="sc-layout">
        <aside className="sc-sidebar">
          <button className={`sc-nav ${page === "home" ? "active" : ""}`} onClick={() => setPage("home")}>
            <span className="sc-nav-icon">⌂</span> Home
          </button>
          <button className={`sc-nav ${page === "groups" || page === "group" ? "active" : ""}`} onClick={() => setPage("groups")}>
            <span className="sc-nav-icon">♧</span> My Groups
          </button>
          <button className={`sc-nav ${page === "profile" ? "active" : ""}`} onClick={() => setPage("profile")}>
            <span className="sc-nav-icon">◉</span> Profile
          </button>
        </aside>

        <main className="sc-main">
          {page === "home" && (
            <>
              <div className="sc-heading">
                <div>
                  <h1>स्वागत है, {displayName}!</h1>
                  <p className="sc-muted">आज अपनी पढ़ाई का एक नया लक्ष्य पूरा करें।</p>
                </div>
              </div>

              <div className="sc-stats">
                <div className="sc-stat">
                  <div className="sc-stat-label">आज का Study Time</div>
                  <div className="sc-stat-value">{formatTime(todaySeconds)}</div>
                </div>
                <div className="sc-stat">
                  <div className="sc-stat-label">इस सप्ताह</div>
                  <div className="sc-stat-value">{formatTime(weekSeconds)}</div>
                </div>
                <div className="sc-stat">
                  <div className="sc-stat-label">इस महीने</div>
                  <div className="sc-stat-value">{formatTime(monthSeconds)}</div>
                </div>
              </div>

              <section className="sc-session">
                <div className="sc-muted">YOUR STUDY SESSION</div>
                <h2 style={{margin:"9px 0 0"}}>{running ? "आप पढ़ाई कर रहे हैं!" : "पढ़ाई शुरू करने के लिए तैयार?"}</h2>
                <div className="sc-clock">{formatTime(seconds)}</div>
                <div className="sc-session-actions">
                  {!running ? (
                    <button className="sc-button sc-white-button" onClick={() => {setRunning(true);setNotice("");}}>
                      ▶ Start Studying
                    </button>
                  ) : (
                    <>
                      <button className="sc-button sc-white-button" onClick={() => setRunning(false)}>Ⅱ Pause</button>
                      <button className="sc-button sc-glass-button" onClick={finishSession}>■ End Session</button>
                    </>
                  )}
                  {!running && seconds > 0 && (
                    <button className="sc-button sc-glass-button" onClick={finishSession}>Save Session</button>
                  )}
                </div>
              </section>

              <section className="sc-card">
                <h3 className="sc-section-title">Live Study Rooms</h3>
                <p className="sc-muted">अभी पढ़ाई कर रहे सदस्य</p>
                <div className="sc-empty">
                  <div className="sc-empty-icon">🎥</div>
                  <strong>अभी कोई सदस्य Live नहीं है</strong>
                  <p className="sc-muted" style={{marginTop:8}}>Live members यहाँ दिखाई देंगे।</p>
                </div>
              </section>

              <section className="sc-card">
                <div className="sc-heading" style={{marginBottom:0}}>
                  <div>
                    <h3 className="sc-section-title">My Groups</h3>
                    <p className="sc-muted">अपने दोस्तों के साथ private study groups बनाएँ।</p>
                  </div>
                  <button className="sc-button sc-primary" onClick={() => setShowCreate(true)}>+ Create Group</button>
                </div>
                {groups.length === 0 ? (
                  <div className="sc-empty">
                    <div className="sc-empty-icon">👥</div>
                    <strong>अभी कोई Group नहीं है</strong>
                    <p className="sc-muted" style={{marginTop:8}}>अपना पहला Study Group बनाएँ।</p>
                  </div>
                ) : (
                  groups.map(group => (
                    <div className="sc-group-item" key={group.id}>
                      <div className="sc-group-symbol">📚</div>
                      <div className="sc-group-info">
                        <strong>{group.name}</strong>
                        <span>{group.members.length} member · Private Group</span>
                      </div>
                      <button className="sc-button sc-outline" onClick={() => {setSelectedGroup(group);setPage("group");}}>Open</button>
                    </div>
                  ))
                )}
              </section>
            </>
          )}

          {page === "groups" && (
            <>
              <div className="sc-heading">
                <div>
                  <h1>My Groups</h1>
                  <p className="sc-muted">अपने दोस्तों के साथ मिलकर पढ़ाई करें।</p>
                </div>
                <button className="sc-button sc-primary" onClick={() => setShowCreate(true)}>+ Create Group</button>
              </div>

              <section className="sc-card">
                {groups.length === 0 ? (
                  <div className="sc-empty">
                    <div className="sc-empty-icon">👥</div>
                    <h3>आपका कोई Group नहीं है</h3>
                    <p className="sc-muted">एक नया private study group बनाएँ।</p>
                    <button className="sc-button sc-primary" onClick={() => setShowCreate(true)}>Create Your First Group</button>
                  </div>
                ) : groups.map(group => (
                  <div className="sc-group-item" key={group.id}>
                    <div className="sc-group-symbol">📚</div>
                    <div className="sc-group-info">
                      <strong>{group.name}</strong>
                      <span>{group.members.length} member · Code: {group.code}</span>
                    </div>
                    <button className="sc-button sc-primary" onClick={() => {setSelectedGroup(group);setPage("group");}}>Open</button>
                  </div>
                ))}
              </section>
            </>
          )}

          {page === "group" && selectedGroup && (
            <>
              <div className="sc-heading">
                <div>
                  <button className="sc-button sc-outline" onClick={() => setPage("groups")}>← Back</button>
                  <h1 style={{marginTop:15}}>{selectedGroup.name}</h1>
                  <p className="sc-muted">Private Study Group</p>
                </div>
                <button className="sc-button sc-primary" onClick={() => copyInvite(selectedGroup)}>↗ Invite Friends</button>
              </div>

              <section className="sc-card">
                <h3 className="sc-section-title">Group Dashboard</h3>
                <p className="sc-muted">अपने Group की study activity देखें।</p>
                <div className="sc-stats" style={{marginTop:20}}>
                  <div className="sc-stat">
                    <div className="sc-stat-label">Members</div>
                    <div className="sc-stat-value">{selectedGroup.members.length}</div>
                  </div>
                  <div className="sc-stat">
                    <div className="sc-stat-label">Live Members</div>
                    <div className="sc-stat-value">0</div>
                  </div>
                  <div className="sc-stat">
                    <div className="sc-stat-label">Group Status</div>
                    <div className="sc-stat-value" style={{fontSize:17}}>Private</div>
                  </div>
                </div>
              </section>

              <section className="sc-card">
                <h3 className="sc-section-title">Group Members</h3>
                <div className="sc-group-item">
                  <div className="sc-avatar">{displayName.charAt(0).toUpperCase()}</div>
                  <div className="sc-group-info">
                    <strong>{displayName} (You)</strong>
                    <span>Group Creator</span>
                  </div>
                  <span style={{color:"#26945e",fontSize:13}}>● Member</span>
                </div>
              </section>

              <section className="sc-card">
                <h3 className="sc-section-title">Group Study Room</h3>
                <p className="sc-muted">Group के साथ एक साथ पढ़ाई शुरू करें।</p>
                <button className="sc-button sc-primary" style={{marginTop:15}} onClick={() => setNotice("Live Study Room अगला चरण है।")}>▶ Start Group Study</button>
              </section>
            </>
          )}

          {page === "profile" && (
            <>
              <div className="sc-heading">
                <div>
                  <h1>My Profile</h1>
                  <p className="sc-muted">आपकी StudyCircle जानकारी।</p>
                </div>
              </div>
              <section className="sc-card">
                <div style={{display:"flex",alignItems:"center",gap:15,marginBottom:22}}>
                  <div className="sc-avatar" style={{width:60,height:60,fontSize:24}}>{displayName.charAt(0).toUpperCase()}</div>
                  <div>
                    <h2 style={{margin:"0 0 5px"}}>{displayName}</h2>
                    <p className="sc-muted">{user.email}</p>
                  </div>
                </div>
                <div className="sc-group-item"><strong>Total Study Time</strong><strong>{formatTime(sessions.reduce((a,s)=>a+s.duration,0))}</strong></div>
                <div className="sc-group-item"><strong>Completed Sessions</strong><strong>{sessions.length}</strong></div>
                <div className="sc-group-item"><strong>My Groups</strong><strong>{groups.length}</strong></div>
              </section>
            </>
          )}
        </main>
      </div>

      <nav className="sc-mobile-nav">
        <button className={page === "home" ? "active" : ""} onClick={() => setPage("home")}><span>⌂</span>Home</button>
        <button className={page === "groups" || page === "group" ? "active" : ""} onClick={() => setPage("groups")}><span>♧</span>Groups</button>
     
