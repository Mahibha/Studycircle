import React, { useEffect, useRef, useState } from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut
} from "firebase/auth";
import { auth } from "./firebase";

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
  const [user,setUser]=useState(null),[loading,setLoading]=useState(true);
  const [mode,setMode]=useState("login"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState(""),[message,setMessage]=useState("");
  const [page,setPage]=useState("home"),[groups,setGroups]=useState(()=>{try{return JSON.parse(localStorage.getItem("sc_groups")||"[]")}catch{return[]}});
  const [groupName,setGroupName]=useState(""),[selected,setSelected]=useState(null),[seconds,setSeconds]=useState(0),[running,setRunning]=useState(false),[cameraOn,setCameraOn]=useState(false),[cameraError,setCameraError]=useState("");
  const videoRef=useRef(null),streamRef=useRef(null);

  useEffect(()=>onAuthStateChanged(auth,u=>{setUser(u);setLoading(false)}),[]);
  useEffect(()=>{localStorage.setItem("sc_groups",JSON.stringify(groups))},[groups]);
  useEffect(()=>{if(!running)return;const t=setInterval(()=>setSeconds(s=>s+1),1000);return()=>clearInterval(t)},[running]);
  useEffect(()=>{if(videoRef.current&&streamRef.current)videoRef.current.srcObject=streamRef.current},[cameraOn,page]);
  useEffect(()=>()=>{if(streamRef.current)streamRef.current.getTracks().forEach(t=>t.stop())},[]);
  const time=s=>[Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(v=>String(v).padStart(2,"0")).join(":");
  const authSubmit=async e=>{e.preventDefault();setMessage("");try{if(mode==="signup"){if(!name.trim())throw Error("Enter your name");await createUserWithEmailAndPassword(auth,email,password)}else await signInWithEmailAndPassword(auth,email,password)}catch(err){setMessage(err.message)}};
  const reset=async()=>{try{if(!email.trim())throw Error("Enter your email first");await sendPasswordResetEmail(auth,email);setMessage("Password reset link sent to your email.")}catch(err){setMessage(err.message)}};
  const stopCamera=()=>{if(streamRef.current)streamRef.current.getTracks().forEach(t=>t.stop());streamRef.current=null;setCameraOn(false)};
  const startCamera=async()=>{try{setCameraError("");const s=await navigator.mediaDevices.getUserMedia({video:true,audio:false});streamRef.current=s;setCameraOn(true);if(videoRef.current)videoRef.current.srcObject=s}catch{setCameraError("Camera permission nahi mili. Browser settings check karo.")}};
  const createGroup=e=>{e.preventDefault();if(!groupName.trim())return;const g={id:Date.now().toString(),name:groupName.trim(),code:Math.random().toString(36).slice(2,8).toUpperCase()};setGroups(old=>[...old,g]);setSelected(g);setGroupName("");setPage("group")};
  const logout=async()=>{setRunning(false);stopCamera();await signOut(auth)};
  if(loading)return <div className="loading">StudyCircle loading...</div>;
  if(!user)return <div className="auth"><style>{styles}</style><div className="auth-card"><div className="logo">S</div><h1>StudyCircle</h1><p className="muted">Study together. Grow together.</p><div className="tabs"><button className={mode==="login"?"sel":""} onClick={()=>{setMode("login");setMessage("")}}>Login</button><button className={mode==="signup"?"sel":""} onClick={()=>{setMode("signup");setMessage("")}}>Create Account</button></div><form onSubmit={authSubmit}>{mode==="signup"&&<input placeholder="Your name" value={name} onChange={e=>setName(e.target.value)} required/>}<input type="email" placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)} required/><input type="password" placeholder="Password (minimum 6 characters)" value={password} onChange={e=>setPassword(e.target.value)} minLength="6" required/><button className="primary full" type="submit">{mode==="login"?"Login":"Create Account"}</button></form>{mode==="login"&&<button className="link" onClick={reset}>Forgot password?</button>}{message&&<p className="message">{message}</p>}</div></div>;

  return <div><style>{styles}</style><header className="top"><div className="brand"><div className="small-logo">S</div>StudyCircle</div><button className="logout" onClick={logout}>Logout</button></header>
    <div className="layout"><aside><div className="user"><div className="avatar">{(user.email||"U")[0].toUpperCase()}</div><strong>{user.displayName||user.email}</strong><p className="muted">Study member</p></div>
      <button className={"nav "+(page==="home"?"active":"")} onClick={()=>setPage("home")}>⌂ Home</button>
      <button className={"nav "+(["groups","group"].includes(page)?"active":"")} onClick={()=>setPage("groups")}>♧ My Groups</button>
      <button className={"nav "+(page==="profile"?"active":"")} onClick={()=>setPage("profile")}>◉ Profile</button>
    </aside>
    <main>
      {page==="home"&&<><h1>Welcome to StudyCircle</h1><p className="muted">Your study journey starts here.</p>
        <div className="stats"><div className="stat"><span>Current study time</span><strong>{time(seconds)}</strong><small>This session</small></div><div className="stat"><span>My groups</span><strong>{groups.length}</strong><small>Created on this device</small></div><div className="stat"><span>Status</span><strong>{running?"Studying":"Not studying"}</strong><small>Study session</small></div></div>
        <section className="panel center"><h2>Study Session</h2><p className="muted">Focus on your study and track your time.</p><div className="timer">{time(seconds)}</div><div className="row"><button className="primary" onClick={()=>setRunning(v=>!v)}>{running?"Pause Study":"Start Studying"}</button><button className="secondary" onClick={()=>{setRunning(false);setSeconds(0)}}>Reset</button></div></section>
        <section className="panel center"><h2>My Camera</h2><p className="muted">Microphone remains off.</p><div className="camera">{cameraOn?<video ref={videoRef} autoPlay muted playsInline/>:<span>Camera preview will appear here</span>}</div><div className="row">{cameraOn?<button className="danger" onClick={stopCamera}>Turn Camera Off</button>:<button className="primary" onClick={startCamera}>Turn Camera On</button>}</div>{cameraError&&<p className="message">{cameraError}</p>}</section>
        <section className="panel"><h2>My Groups</h2>{groups.length===0?<p className="muted">No groups created yet.</p>:<div className="groups">{groups.slice(0,3).map(g=><button className="group" key={g.id} onClick={()=>{setSelected(g);setPage("group")}}><div className="group-icon">♧</div><strong>{g.name}</strong><small>Code: {g.code}</small></button>)}</div>}<button className="link" onClick={()=>setPage("groups")}>View all groups →</button></section></>}
      {page==="groups"&&<><h1>My Groups</h1><p className="muted">Create groups for studying with selected friends.</p><form className="row" onSubmit={createGroup}><input style={{maxWidth:420}} placeholder="Enter group name" value={groupName} onChange={e=>setGroupName(e.target.value)} required/><button className="primary" type="submit">+ Create Group</button></form>{groups.length===0?<p className="panel muted">No groups yet. Create your first group.</p>:<div className="groups">{groups.map(g=><button className="group" key={g.id} onClick={()=>{setSelected(g);setPage("group")}}><div className="group-icon">♧</div><strong>{g.name}</strong><small>Invite code: {g.code}</small>Open group →</button>)}</div>}</>}
      {page==="group"&&selected&&<><button className="link" onClick={()=>setPage("groups")}>← Back to groups</button><section className="panel center"><div className="group-icon" style={{margin:"auto"}}>♧</div><h1>{selected.name}</h1><p className="muted">Your study group</p><div className="invite"><p>Invite code</p><strong>{selected.code}</strong><p><button className="secondary" onClick={()=>{navigator.clipboard?.writeText(selected.code);alert("Code copied")}}>Copy Code</button></p></div><p className="muted">Shared members and live group sessions require a connected database.</p><button className="danger" onClick={()=>{setGroups(old=>old.filter(g=>g.id!==selected.id));setSelected(null);setPage("groups")}}>Delete Group</button></section></>}
      {page==="profile"&&<><h1>My Profile</h1><section className="panel center"><div className="avatar" style={{width:70,height:70,margin:"auto",fontSize:25}}>{(user.email||"U")[0].toUpperCase()}</div><h2>{user.displayName||"Study Member"}</h2><p className="muted">{user.email}</p><p>Current session: <strong>{time(seconds)}</strong></p><p>Groups: <strong>{groups.length}</strong></p><button className="danger" onClick={logout}>Logout</button></section></>}
    </main></div>
    <nav className="mobile"><button onClick={()=>setPage("home")}>⌂<span>Home</span></button><button onClick={()=>setPage("groups")}>♧<span>Groups</span></button><button onClick={()=>setPage("profile")}>◉<span>Profile</span></button></nav>
  </div>;
}
