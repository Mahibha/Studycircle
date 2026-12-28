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
  arrayRemove,
  collection,
  deleteDoc,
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
import { createStudyRoom, joinStudyRoom } from "./webrtc";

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
main{width:100%;max-width:1500px;margin:auto;padding:30px;min-width:0}h1{font-size:27px;margin-top:0}.muted,small{color:#7b8494}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:15px;margin:22px 0}
.stat,.panel,.group{background:white;border:1px solid #e8ebf2;border-radius:14px;padding:20px}.stat{display:flex;flex-direction:column;gap:9px}.stat strong{font-size:24px}
.panel{margin:18px 0}.center{text-align:center}.timer{font-size:48px;color:#4f46e5;font-weight:bold;letter-spacing:2px;margin:20px}
.row{display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap}.camera{max-width:520px;height:260px;margin:18px auto;background:#171b2b;border-radius:12px;overflow:hidden;display:grid;place-items:center;color:white}.camera video{width:100%;height:100%;object-fit:cover}.camera-controls{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:10px}
.groups{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:20px}.group{display:flex;flex-direction:column;align-items:flex-start;gap:10px;text-align:left;color:#202938}.group-icon{width:42px;height:42px;font-size:22px}.invite{background:#f4f5ff;padding:16px;border-radius:10px;margin:20px 0}
.live-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:18px}.live-card{background:#fff;border:1px solid #e8ebf2;border-radius:13px;padding:12px;min-width:0}.live-video{height:190px;background:#171b2b;border-radius:9px;overflow:hidden;display:grid;place-items:center;color:white}.live-video video{width:100%;height:100%;object-fit:cover}.live-name{font-weight:bold;margin:10px 0 4px;overflow-wrap:anywhere}.live-meta{font-size:12px;color:#7b8494}

.group-actions{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px}.group-actions button{min-height:42px}.group-chat-button{display:inline-flex;align-items:center;justify-content:center;gap:6px}
.chat-icon-button{width:42px;height:42px;padding:0;border:1px solid #e2e5ee;border-radius:12px;background:#eef0ff;color:#4f46e5;font-size:21px;display:grid;place-items:center}.chat-page .chat-box{margin-top:12px}.chat-page .chat-messages{height:calc(100vh - 330px);min-height:300px;max-height:720px}.chat-box{border:1px solid #e5e8f0;border-radius:12px;overflow:hidden;background:#fff;margin-top:18px}
.chat-head{padding:14px 16px;background:#f7f8fc;border-bottom:1px solid #e8ebf2;display:flex;justify-content:space-between;align-items:center;gap:10px}
.chat-messages{height:360px;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:12px;background:#fbfcff}
.chat-empty{margin:auto;text-align:center;color:#7b8494}
.chat-message{max-width:86%;align-self:flex-start;background:#fff;border:1px solid #e8ebf2;border-radius:12px;padding:10px 12px;overflow-wrap:anywhere;box-shadow:0 2px 7px #18234a08}
.chat-message.mine{align-self:flex-end;background:#eef0ff;border-color:#e0e3ff}
.chat-meta{font-size:11px;color:#7b8494;margin-bottom:5px;display:flex;gap:8px;flex-wrap:wrap}
.chat-text{white-space:pre-wrap;line-height:1.45}
.chat-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.typing-indicator{display:flex;align-items:center;gap:7px;padding:7px 14px;color:#7b8494;font-size:12px;background:#fbfcff}.typing-dots{display:inline-flex;align-items:center;gap:3px;height:14px}.typing-dots i{width:5px;height:5px;border-radius:50%;background:#7b8494;animation:typingBounce .8s infinite ease-in-out}.typing-dots i:nth-child(2){animation-delay:.15s}.typing-dots i:nth-child(3){animation-delay:.3s}@keyframes typingBounce{0%,60%,100%{transform:translateY(0);opacity:.55}30%{transform:translateY(-5px);opacity:1}}.chat-message{touch-action:pan-y;user-select:none;-webkit-user-select:none}
.chat-actions button,.sticker-grid button{border:1px solid #e2e5ee;background:#fff;border-radius:8px;padding:5px 8px;font-size:12px}
.chat-compose{display:flex;gap:8px;padding:12px;border-top:1px solid #e8ebf2}
.chat-compose input{margin:0;min-width:0;flex:1}
.sticker-grid{display:flex;gap:7px;flex-wrap:wrap;padding:10px 12px;border-top:1px solid #e8ebf2}
.sticker-grid button{font-size:24px;min-width:42px}
.chat-reactions{font-size:13px;margin-top:7px;color:#4f46e5}
.calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px;margin-top:14px}.calendar-day{min-height:54px;border:1px solid #e5e8f0;background:#fff;border-radius:9px;padding:7px 3px;color:#202938;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px}.calendar-day.muted-day{opacity:.38}.calendar-day.selected{border:2px solid #4f46e5;background:#eeeeff;color:#4f46e5}.calendar-day.today{box-shadow:inset 0 0 0 1px #818cf8}.calendar-day small{font-size:9px}.calendar-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.calendar-head button{border:0;border-radius:8px;background:#eef0ff;color:#4f46e5;padding:9px 12px}.calendar-weekdays{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));text-align:center;color:#7b8494;font-size:12px}.mobile{display:none}
@media(max-width:850px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.groups,.live-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:650px){.top{height:60px;padding:0 14px}.layout{display:block}aside{display:none}main{padding:22px 14px 90px}h1{font-size:23px}.stats{grid-template-columns:1fr}.groups,.live-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.group{padding:14px;overflow-wrap:anywhere}.camera{height:220px}.live-video{height:145px}.mobile{display:flex;position:fixed;bottom:0;left:0;right:0;height:64px;background:white;border-top:1px solid #e8ebf2;justify-content:space-around;align-items:center;z-index:5}.mobile button{border:0;background:none;color:#4f46e5;display:flex;flex-direction:column;gap:3px;align-items:center} .mobile span{font-size:11px}}
/* StudyCircle premium midnight theme */
:root{color-scheme:dark;--sc-bg:#101225;--sc-panel:#1a1d35;--sc-panel2:#222541;--sc-border:#34385c;--sc-text:#f4f3ff;--sc-muted:#a6a9c6;--sc-purple:#9b8cff;--sc-teal:#48d9c4;--sc-pink:#ff7eb6;--sc-gold:#ffd166}
body{background:radial-gradient(circle at 12% 0%,#29204c 0,transparent 34%),radial-gradient(circle at 90% 18%,#123d49 0,transparent 30%),var(--sc-bg);color:var(--sc-text)}
.auth{background:radial-gradient(circle at 15% 10%,#3b2869,transparent 40%),radial-gradient(circle at 90% 80%,#14505a,transparent 38%),#101225}
.auth-card,.top,aside,.stat,.panel,.group,.live-card,.chat-box{background:rgba(26,29,53,.96);border-color:var(--sc-border);color:var(--sc-text);box-shadow:0 12px 35px #05071355}
.top{border-bottom-color:var(--sc-border)}aside{border-right-color:var(--sc-border)}
.logo,.small-logo,.group-icon{background:linear-gradient(135deg,#9b8cff,#48d9c4);color:#111329}
.avatar{background:linear-gradient(135deg,#48d9c4,#9b8cff);color:#111329}
.tabs{background:#12152a}.tabs button{color:var(--sc-muted)}.tabs .sel{background:#303052;color:#c5baff}
input{background:#12152a;border-color:#414568;color:var(--sc-text)}input::placeholder{color:#8589aa}input:focus{border-color:var(--sc-teal);box-shadow:0 0 0 3px #48d9c422}
.primary{background:linear-gradient(135deg,#8b7cff,#6c5ce7);color:#fff;box-shadow:0 5px 16px #7968ed44}.primary:hover{filter:brightness(1.1)}
.secondary{background:#243c4a;color:#6ce6d2;border:1px solid #356174}.danger,.logout{background:#48283e;color:#ff9bc4;border:1px solid #70405b}
.link{color:#65e2d0}.nav{color:var(--sc-muted)}.nav.active{background:linear-gradient(90deg,#38305f,#1d3e4b);color:#c8c0ff}
.muted,small{color:var(--sc-muted)}.stat strong,.timer{color:var(--sc-teal)}h1,h2,strong{color:var(--sc-text)}
.calendar-day{background:#202440;border-color:#3b4167;color:var(--sc-text)}.calendar-day.selected{background:#3b3269;border-color:var(--sc-purple);color:#ded8ff}.calendar-day.today{box-shadow:inset 0 0 0 1px var(--sc-teal)}.calendar-head button{background:#283d4b;color:#72e6d2}
.invite,.chat-head,.chat-messages,.typing-indicator{background:#151a30;border-color:var(--sc-border)}.chat-message{background:#252944;border-color:#414568;color:var(--sc-text)}.chat-message.mine{background:#35305b;border-color:#6658a5}.chat-actions button,.sticker-grid button{background:#252944;border-color:#414568;color:var(--sc-text)}
.goal-card{background:linear-gradient(135deg,#252047,#153b45);border:1px solid #4a527a;border-radius:14px;padding:18px;margin:16px 0}.goal-countdown{font-size:34px;font-weight:800;color:var(--sc-gold);letter-spacing:1px}.goal-track{height:9px;background:#353957;border-radius:99px;overflow:hidden;margin:12px 0}.goal-track>div{height:100%;background:linear-gradient(90deg,#9b8cff,#48d9c4);border-radius:99px}.reward-card{background:linear-gradient(135deg,#392c63,#15505a);border:1px solid #655b9d;border-radius:16px;padding:22px;text-align:center}.reward-points{font-size:42px;font-weight:800;color:var(--sc-gold)}
@media(max-width:650px){.goal-countdown{font-size:29px}.goal-card{padding:15px}}
`;

function VideoTile({ stream, muted = false, label, mirror = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream || null;
  }, [stream]);
  return <div className="live-video">{stream ? <video ref={ref} autoPlay playsInline muted={muted} style={{ transform: mirror ? "scaleX(-1)" : "none" }} /> : <span>{label || "Camera unavailable"}</span>}</div>;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [page, setPage] = useState("home");
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; });
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [groups, setGroups] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [selected, setSelected] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [goalHours, setGoalHours] = useState(0);
  const [goalInputHours, setGoalInputHours] = useState("2");
  const [goalRemainingSeconds, setGoalRemainingSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraFacing, setCameraFacing] = useState("user");
  const [mirrorCamera, setMirrorCamera] = useState(true);
  const [cameraError, setCameraError] = useState("");
  const [activeRoom, setActiveRoom] = useState(null);
  const [liveMembers, setLiveMembers] = useState([]);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [joiningLive, setJoiningLive] = useState(false);
  const [profileMember, setProfileMember] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [hiddenMessageIds, setHiddenMessageIds] = useState([]);
  const [messageReactions, setMessageReactions] = useState({});
  const [stickerOpen, setStickerOpen] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [typingMembers, setTypingMembers] = useState([]);
  const [activeChatActions, setActiveChatActions] = useState(null);
  const videoRef = useRef(null);
  const hiddenStops = useRef([]);
  const reactionStops = useRef([]);
  const longPressTimer = useRef(null);
  const typingTimer = useRef(null);
  const streamRef = useRef(null);
  const leaveRoomRef = useRef(null);
  const sessionStartRef = useRef(null);
  const goalRemainingRef = useRef(goalRemainingSeconds);
  goalRemainingRef.current = goalRemainingSeconds;
  const exitHandledRef = useRef(false);
  const exitStateRef = useRef({});
  exitStateRef.current = { activeSessionId, running, seconds, sessionStartMs: sessionStartRef.current };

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
      setGoalHours(0);
      setGoalRemainingSeconds(0);
      return;
    }
    getDoc(doc(db, "users", user.uid)).then((snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      const savedHours = Math.max(0, Number(data.studyGoalHours) || 0);
      setGoalHours(savedHours);
      setGoalInputHours(String(savedHours || 2));
      setGoalRemainingSeconds(Math.max(0, Number(data.goalRemainingSeconds) || savedHours * 3600));
    }).catch((error) => setMessage("Unable to load your study goal: " + error.message));
    const groupsQuery = query(collection(db, "groups"), where("members", "array-contains", user.uid));
    const stopGroups = onSnapshot(groupsQuery, (snapshot) => {
      setGroups(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    }, (error) => setMessage("Unable to load groups: " + error.message));
    const sessionsQuery = query(collection(db, "studySessions"), where("userId", "==", user.uid));
    const stopSessions = onSnapshot(sessionsQuery, (snapshot) => {
      setSessions(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    }, (error) => setMessage("Unable to load study data: " + error.message));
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
    if (!running || goalHours <= 0 || goalRemainingSeconds <= 0) return;
    const timer = setInterval(() => setGoalRemainingSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [running, goalHours, goalRemainingSeconds > 0]);

  useEffect(() => {
    if (!user || goalHours <= 0) return;
    const saveGoalTimer = setInterval(() => {
      setDoc(doc(db, "users", user.uid), { studyGoalHours: goalHours, goalRemainingSeconds: goalRemainingRef.current }, { merge: true })
        .catch((error) => setMessage("Unable to save goal timer: " + error.message));
    }, 15000);
    return () => clearInterval(saveGoalTimer);
  }, [user, goalHours]);

  useEffect(() => {
    if (!running || !activeSessionId) return;
    const saveTimer = setInterval(async () => {
      try {
        const elapsed = Math.floor((Date.now() - sessionStartRef.current) / 1000);
        await updateDoc(doc(db, "studySessions", activeSessionId), { durationSeconds: elapsed, updatedAt: serverTimestamp() });
      } catch (error) {
        setMessage("Unable to save study time: " + error.message);
      }
    }, 15000);
    return () => clearInterval(saveTimer);
  }, [running, activeSessionId]);

  useEffect(() => {
    if (videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current;
  }, [cameraOn, page]);

  useEffect(() => {
    if (!user || !["group", "chat"].includes(page) || !selected?.id) {
      setActiveRoom(null);
      return;
    }
    const roomsQuery = query(collection(db, "rooms"), where("groupId", "==", selected.id), where("status", "==", "active"));
    const stop = onSnapshot(roomsQuery, (snapshot) => {
      const rooms = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      rooms.sort((a, b) => {
        const at = a.createdAt?.toMillis?.() || 0;
        const bt = b.createdAt?.toMillis?.() || 0;
        return bt - at;
      });
      setActiveRoom(rooms[0] || null);
    }, (error) => setMessage("Unable to load the live room: " + error.message));
    return stop;
  }, [user, page, selected?.id]);

  // Live group chat listener. Hidden-message and reaction records are private
  // per-user subcollections, so one member cannot change another member's state.
  useEffect(() => {
    if (!user || !["group", "chat"].includes(page) || !selected?.id) {
      setChatMessages([]);
      setHiddenMessageIds([]);
      setMessageReactions({});
      return;
    }
    const messagesRef = collection(db, "groups", selected.id, "messages");
    const stopMessages = onSnapshot(messagesRef, (snapshot) => {
      const items = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      items.sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
      setChatMessages(items);

      // Replace listeners whenever the message list changes.
      hiddenStops.current.forEach((stop) => stop());
      reactionStops.current.forEach((stop) => stop());
      hiddenStops.current = [];
      reactionStops.current = [];

      items.forEach((item) => {
        const hiddenRef = doc(db, "groups", selected.id, "messages", item.id, "hiddenFor", user.uid);
        hiddenStops.current.push(onSnapshot(hiddenRef, (hiddenSnap) => {
          setHiddenMessageIds((current) => hiddenSnap.exists()
            ? (current.includes(item.id) ? current : [...current, item.id])
            : current.filter((id) => id !== item.id));
        }));

        const reactionsRef = collection(db, "groups", selected.id, "messages", item.id, "reactions");
        reactionStops.current.push(onSnapshot(reactionsRef, (reactionSnap) => {
          setMessageReactions((current) => ({
            ...current,
            [item.id]: reactionSnap.docs.map((reaction) => reaction.data().emoji).filter(Boolean)
          }));
        }));
      });
    }, (error) => setMessage("Unable to load group chat: " + error.message));

    return () => {
      stopMessages();
      hiddenStops.current.forEach((stop) => stop());
      reactionStops.current.forEach((stop) => stop());
      hiddenStops.current = [];
      reactionStops.current = [];
    };
  }, [user, page, selected?.id]);

  // Live typing presence for the selected group.
  useEffect(() => {
    if (!user || !["group", "chat"].includes(page) || !selected?.id) {
      setTypingMembers([]);
      return;
    }
    const typingRef = collection(db, "groups", selected.id, "typing");
    const stop = onSnapshot(typingRef, (snapshot) => {
      const now = Date.now();
      const members = snapshot.docs
        .map((item) => ({ uid: item.id, ...item.data() }))
        .filter((item) => item.uid !== user.uid && item.typing === true)
        .filter((item) => {
          const updated = item.updatedAt?.toMillis?.() || 0;
          return updated && now - updated < 6000;
        });
      setTypingMembers(members);
    }, (error) => setMessage("Unable to load typing status: " + error.message));
    return stop;
  }, [user, page, selected?.id]);

  // Publish this user's typing state; automatically clear it after a short pause.
  useEffect(() => {
    if (!user || !["group", "chat"].includes(page) || !selected?.id || !chatText.trim()) {
      if (typingTimer.current) clearTimeout(typingTimer.current);
      if (user && selected?.id) {
        deleteDoc(doc(db, "groups", selected.id, "typing", user.uid)).catch(() => {});
      }
      return;
    }
    const typingDoc = doc(db, "groups", selected.id, "typing", user.uid);
    setDoc(typingDoc, {
      uid: user.uid,
      name: user.displayName || user.email || "Study Member",
      typing: true,
      updatedAt: serverTimestamp()
    }).catch((error) => setMessage("Unable to update typing status: " + error.message));

    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      deleteDoc(typingDoc).catch(() => {});
      typingTimer.current = null;
    }, 2200);

    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
  }, [chatText, user, page, selected?.id]);

  useEffect(() => {
    const cleanupOnExit = () => {
      if (exitHandledRef.current) return;
      exitHandledRef.current = true;

      // Close WebRTC peers and start Firestore cleanup without waiting for the page to unload.
      if (leaveRoomRef.current?.cleanupOnExit) {
        leaveRoomRef.current.cleanupOnExit();
      } else if (leaveRoomRef.current) {
        leaveRoomRef.current().catch(() => {});
      }

      // Stop every local media track immediately so the camera is released.
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      // Finalize the active study record. Browser shutdown may interrupt this request,
      // so the regular 15-second autosave remains enabled as a fallback.
      const state = exitStateRef.current;
      if (state.activeSessionId) {
        const elapsed = state.running && state.sessionStartMs
          ? Math.max(0, Math.floor((Date.now() - state.sessionStartMs) / 1000))
          : Math.max(0, Number(state.seconds) || 0);
        updateDoc(doc(db, "studySessions", state.activeSessionId), {
          durationSeconds: elapsed,
          status: "completed",
          endedAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }).catch(() => {});
      }
    };

    window.addEventListener("pagehide", cleanupOnExit);
    window.addEventListener("beforeunload", cleanupOnExit);
    return () => {
      window.removeEventListener("pagehide", cleanupOnExit);
      window.removeEventListener("beforeunload", cleanupOnExit);
      // Also release resources if React unmounts without a browser page-exit event.
      if (!exitHandledRef.current) {
        if (leaveRoomRef.current) leaveRoomRef.current().catch(() => {});
        if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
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
        if (!name.trim()) throw new Error("Please enter your name.");
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(credential.user, { displayName: name.trim() });
        await setDoc(doc(db, "users", credential.user.uid), {
          uid: credential.user.uid, name: name.trim(), email: credential.user.email, createdAt: serverTimestamp()
        });
      } else {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        const profileRef = doc(db, "users", credential.user.uid);
        const profile = await getDoc(profileRef);
        if (!profile.exists()) {
          await setDoc(profileRef, {
            uid: credential.user.uid, name: credential.user.displayName || "Study Member",
            email: credential.user.email, createdAt: serverTimestamp()
          });
        }
      }
    } catch (error) {
      setMessage("Something went wrong: " + error.message);
    }
  };

  const resetPassword = async () => {
    try {
      if (!email.trim()) throw new Error("Please enter your email address first.");
      await sendPasswordResetEmail(auth, email);
      setMessage("A password reset link has been sent to your email.");
    } catch (error) {
      setMessage("Something went wrong: " + error.message);
    }
  };

  const createGroup = async (event) => {
    event.preventDefault();
    if (!groupName.trim() || !user) return;
    setMessage("");
    try {
      const code = Math.random().toString(36).slice(2, 8).toUpperCase();
      const groupRef = await addDoc(collection(db, "groups"), {
        name: groupName.trim(), code, createdBy: user.uid, members: [user.uid], createdAt: serverTimestamp()
      });
      await setDoc(doc(db, "groupInvites", code), { groupId: groupRef.id, createdBy: user.uid, createdAt: serverTimestamp() });
      const newGroup = { id: groupRef.id, name: groupName.trim(), code, createdBy: user.uid, members: [user.uid] };
      setSelected(newGroup);
      setGroupName("");
      setPage("group");
    } catch (error) {
      setMessage("Unable to create the group: " + error.message);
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
      if (!inviteSnap.exists()) throw new Error("The invite code is invalid or has expired.");
      const groupId = inviteSnap.data().groupId;
      const groupRef = doc(db, "groups", groupId);
      const groupSnap = await getDoc(groupRef);
      if (!groupSnap.exists()) throw new Error("This group is no longer available.");
      const memberIds = groupSnap.data().members || [];
      if (!memberIds.includes(user.uid)) await updateDoc(groupRef, { members: arrayUnion(user.uid) });
      setSelected({ id: groupId, ...groupSnap.data(), members: [...new Set([...memberIds, user.uid])] });
      setInviteCode("");
      setPage("group");
      setMessage("You have successfully joined the group.");
    } catch (error) {
      setMessage("Unable to join the group: " + error.message);
    } finally {
      setJoining(false);
    }
  };

  const startStudy = async () => {
    if (activeSessionId || running) return true;
    setMessage("");
    try {
      const startTime = Date.now();
      const sessionRef = await addDoc(collection(db, "studySessions"), {
        userId: user.uid, groupId: null, startedAt: serverTimestamp(), durationSeconds: 0, status: "active"
      });
      sessionStartRef.current = startTime;
      setActiveSessionId(sessionRef.id);
      setSeconds(0);
      setRunning(true);
      return true;
    } catch (error) {
      setMessage("Unable to start the study session: " + error.message);
      return false;
    }
  };

  const pauseStudy = async () => {
    setRunning(false);
    if (!activeSessionId) return;
    try {
      const elapsed = Math.floor((Date.now() - sessionStartRef.current) / 1000);
      await updateDoc(doc(db, "studySessions", activeSessionId), {
        durationSeconds: elapsed, status: "paused", updatedAt: serverTimestamp()
      });
      if (goalHours > 0) await setDoc(doc(db, "users", user.uid), {
        studyGoalHours: goalHours, goalRemainingSeconds: goalRemainingRef.current
      }, { merge: true });
    } catch (error) {
      setMessage("Unable to save the study session: " + error.message);
    }
  };

  const resetStudy = async () => {
    setRunning(false);
    if (activeSessionId) {
      try {
        const elapsed = Math.floor((Date.now() - sessionStartRef.current) / 1000);
        await updateDoc(doc(db, "studySessions", activeSessionId), {
          durationSeconds: elapsed, status: "completed", endedAt: serverTimestamp(), updatedAt: serverTimestamp()
        });
      } catch (error) {
        setMessage("Unable to save the study session: " + error.message);
      }
    }
    setActiveSessionId(null);
    setSeconds(0);
  };

  const saveStudyGoal = async (event) => {
    event.preventDefault();
    const hours = Number(goalInputHours);
    if (!Number.isFinite(hours) || hours < 1 || hours > 24) {
      setMessage("Please set a goal between 1 and 24 hours.");
      return;
    }
    const remaining = Math.round(hours * 3600);
    try {
      await setDoc(doc(db, "users", user.uid), {
        studyGoalHours: hours,
        goalRemainingSeconds: remaining,
        goalUpdatedAt: serverTimestamp()
      }, { merge: true });
      setGoalHours(hours);
      setGoalRemainingSeconds(remaining);
      setMessage(`Your ${hours}-hour study goal is set.`);
    } catch (error) {
      setMessage("Unable to save your goal: " + error.message);
    }
  };

  const startCamera = async () => {
    try {
      setCameraError("");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: cameraFacing } }, audio: false });
      streamRef.current = stream;
      setCameraOn(true);
      if (videoRef.current) videoRef.current.srcObject = stream;
      return stream;
    } catch {
      setCameraError("Camera permission was denied. Please check your browser settings.");
      throw new Error("Camera permission was not granted.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  const toggleLiveCamera = async () => {
    try {
      setCameraError("");
      if (cameraOn) {
        if (leaveRoomRef.current?.replaceLocalStream) await leaveRoomRef.current.replaceLocalStream(null);
        if (leaveRoomRef.current?.setCameraEnabled) await leaveRoomRef.current.setCameraEnabled(false);
        if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setCameraOn(false);
      } else {
        const stream = await startCamera();
        if (leaveRoomRef.current?.replaceLocalStream) await leaveRoomRef.current.replaceLocalStream(stream);
        if (leaveRoomRef.current?.setCameraEnabled) await leaveRoomRef.current.setCameraEnabled(true);
      }
    } catch (error) {
      setCameraError("Unable to change the camera: " + (error.message || "Please try again."));
    }
  };

  const switchCamera = async () => {
    if (!cameraOn || !streamRef.current) return;
    const previousFacing = cameraFacing;
    const nextFacing = previousFacing === "user" ? "environment" : "user";
    const oldStream = streamRef.current;
    try {
      setCameraError("");
      // Release the current camera first; this is more reliable on Android devices.
      oldStream.getTracks().forEach((track) => track.stop());
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextFacing } }, audio: false
      });
      if (leaveRoomRef.current?.replaceLocalStream) {
        await leaveRoomRef.current.replaceLocalStream(nextStream);
      }
      streamRef.current = nextStream;
      setCameraFacing(nextFacing);
      setCameraOn(true);
      if (videoRef.current) videoRef.current.srcObject = nextStream;
    } catch (error) {
      setCameraError("Unable to switch the camera. Please try again: " + (error.message || "Camera unavailable"));
      streamRef.current = null;
      setCameraOn(false);
    }
  };

  const joinLiveRoom = async (roomId) => {
    if (!user || joiningLive) return;
    setJoiningLive(true);
    setMessage("");
    try {
      const stream = streamRef.current || await startCamera();
      const leave = await joinStudyRoom(
        db,
        roomId,
        user,
        stream,
        (remoteId, remoteStream) => setRemoteStreams((current) => {
          const next = { ...current };
          if (remoteStream) next[remoteId] = remoteStream;
          else delete next[remoteId];
          return next;
        }),
        setLiveMembers
      );
      leaveRoomRef.current = leave;
      if (!running && !activeSessionId) await startStudy();
      setMessage("You have joined the live study room. The study timer has started.");
    } catch (error) {
      stopCamera();
      setMessage("Unable to join the live session: " + error.message);
    } finally {
      setJoiningLive(false);
    }
  };

  const createAndJoinLiveRoom = async () => {
    if (!selected || !user || joiningLive) return;
    setJoiningLive(true);
    setMessage("");
    try {
      const stream = streamRef.current || await startCamera();
      const roomId = await createStudyRoom(db, selected, user);
      const leave = await joinStudyRoom(
        db,
        roomId,
        user,
        stream,
        (remoteId, remoteStream) => setRemoteStreams((current) => {
          const next = { ...current };
          if (remoteStream) next[remoteId] = remoteStream;
          else delete next[remoteId];
          return next;
        }),
        setLiveMembers
      );
      leaveRoomRef.current = leave;
      if (!running && !activeSessionId) await startStudy();
      setMessage("The live study session has started. The study timer is running.");
    } catch (error) {
      stopCamera();
      setMessage("Unable to start the live session: " + error.message);
    } finally {
      setJoiningLive(false);
    }
  };


  const beginMessagePress = (messageId) => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    longPressTimer.current = setTimeout(() => {
      setActiveChatActions(messageId);
      longPressTimer.current = null;
    }, 500);
  };

  const cancelMessagePress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const sendGroupMessage = async (event) => {
    event?.preventDefault?.();
    const text = chatText.trim();
    if (!text || !selected?.id || !user || chatBusy) return;
    setChatBusy(true);
    try {
      await addDoc(collection(db, "groups", selected.id, "messages"), {
        senderId: user.uid,
        senderName: user.displayName || user.email || "Study Member",
        type: "text",
        text,
        createdAt: serverTimestamp()
      });
      setChatText("");
      if (typingTimer.current) clearTimeout(typingTimer.current);
      deleteDoc(doc(db, "groups", selected.id, "typing", user.uid)).catch(() => {});
    } catch (error) {
      setMessage("Unable to send message: " + error.message);
    } finally {
      setChatBusy(false);
    }
  };

  const sendSticker = async (emoji) => {
    if (!selected?.id || !user || chatBusy) return;
    setChatBusy(true);
    try {
      await addDoc(collection(db, "groups", selected.id, "messages"), {
        senderId: user.uid,
        senderName: user.displayName || user.email || "Study Member",
        type: "sticker",
        mediaUrl: "emoji:" + emoji,
        createdAt: serverTimestamp()
      });
      setStickerOpen(false);
    } catch (error) {
      setMessage("Unable to send sticker: " + error.message);
    } finally {
      setChatBusy(false);
    }
  };

  const hideMessageForMe = async (messageId) => {
    try {
      await setDoc(doc(db, "groups", selected.id, "messages", messageId, "hiddenFor", user.uid), { uid: user.uid });
    } catch (error) {
      setMessage("Unable to delete message for you: " + error.message);
    }
  };

  const deleteMessageForEveryone = async (messageId) => {
    if (!window.confirm("Delete this message for everyone?")) return;
    try {
      await deleteDoc(doc(db, "groups", selected.id, "messages", messageId));
    } catch (error) {
      setMessage("Unable to delete message: " + error.message);
    }
  };

  const toggleMessageReaction = async (messageId, emoji) => {
    const reactionRef = doc(db, "groups", selected.id, "messages", messageId, "reactions", user.uid);
    try {
      const current = await getDoc(reactionRef);
      if (current.exists() && current.data().emoji === emoji) {
        await deleteDoc(reactionRef);
      } else {
        await setDoc(reactionRef, { emoji });
      }
    } catch (error) {
      setMessage("Unable to add reaction: " + error.message);
    }
  };

  const leaveGroup = async (group) => {
    if (!window.confirm(`Are you sure you want to leave the '${group.name}' group?`)) return;
    try {
      if (isInLiveRoom && selected?.id === group.id) await leaveLiveRoom();
      await updateDoc(doc(db, "groups", group.id), { members: arrayRemove(user.uid) });
      if (selected?.id === group.id) { setSelected(null); setPage("groups"); }
      setMessage("You have left the group.");
    } catch (error) { setMessage("Unable to leave the group: " + error.message); }
  };

  const deleteGroup = async (group) => {
    if (!window.confirm(`Are you sure you want to permanently delete the '${group.name}' group?`)) return;
    try {
      if (isInLiveRoom && selected?.id === group.id) await leaveLiveRoom();
      if (group.code) await deleteDoc(doc(db, "groupInvites", group.code));
      await deleteDoc(doc(db, "rooms", `group_${group.id}`)).catch(() => {});
      await deleteDoc(doc(db, "groups", group.id));
      if (selected?.id === group.id) { setSelected(null); setPage("groups"); }
      setMessage("The group has been deleted.");
    } catch (error) { setMessage("Unable to delete the group: " + error.message); }
  };

  const leaveLiveRoom = async () => {
    if (activeSessionId) await resetStudy();
    if (leaveRoomRef.current) {
      try {
        await leaveRoomRef.current();
      } catch (error) {
        setMessage("Unable to leave the room: " + error.message);
      }
      leaveRoomRef.current = null;
    }
    setRemoteStreams({});
    setLiveMembers([]);
    stopCamera();
    setMessage("You have left the live session.");
  };

  const logout = async () => {
    if (running) await pauseStudy();
    await leaveLiveRoom();
    stopCamera();
    await signOut(auth);
  };

  const getSessionStartMs = (session) => {
    const value = session.startedAt;
    if (value?.toDate) return value.toDate().getTime();
    if (value instanceof Date) return value.getTime();
    if (typeof value === "number") return value;
    return value ? new Date(value).getTime() : 0;
  };
  const getSessionSeconds = (session) => session.id === activeSessionId && running
    ? seconds
    : Math.max(0, Number(session.durationSeconds) || 0);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();
  const totalSavedSeconds = sessions.reduce((total, session) => total + getSessionSeconds(session), 0);
  const rewardPoints = Math.floor(totalSavedSeconds / 3600) * 100;
  const nextRewardProgress = Math.floor((totalSavedSeconds % 3600) / 3600 * 100);
  const dailyStudySeconds = sessions.reduce((total, session) =>
    total + (getSessionStartMs(session) >= todayStart ? getSessionSeconds(session) : 0), 0);
  const weeklyStudySeconds = sessions.reduce((total, session) =>
    total + (getSessionStartMs(session) >= weekStart ? getSessionSeconds(session) : 0), 0);
  const isInLiveRoom = Boolean(leaveRoomRef.current);
  const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const studyByDate = sessions.reduce((totals, session) => {
    const started = getSessionStartMs(session);
    if (!started) return totals;
    const key = dateKey(new Date(started));
    totals[key] = (totals[key] || 0) + getSessionSeconds(session);
    return totals;
  }, {});
  const calendarStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const calendarOffset = calendarStart.getDay();
  const calendarDays = Array.from({ length: 42 }, (_, index) => new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), index - calendarOffset + 1));
  const selectedDaySeconds = studyByDate[selectedCalendarDate] || 0;
  const selectedDateLabel = new Date(`${selectedCalendarDate}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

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
    <header className="top"><div className="brand"><div className="small-logo">S</div>StudyCircle</div><button className="secondary" onClick={() => setPage("rewards")}>🏆 Rewards · {rewardPoints}</button></header>
    <div className="layout">
      <aside><div className="user"><div className="avatar">{(user.email || "U")[0].toUpperCase()}</div><strong>{user.displayName || user.email}</strong><p className="muted">Study member</p></div>
        <button className={"nav " + (page === "home" ? "active" : "")} onClick={() => setPage("home")}>⌂ Home</button>
        <button className={"nav " + (["groups", "group"].includes(page) ? "active" : "")} onClick={() => setPage("groups")}>♧ My Groups</button>
        <button className={"nav " + (page === "calendar" ? "active" : "")} onClick={() => setPage("calendar")}>▦ Study Calendar</button>
        <button className={"nav " + (page === "profile" ? "active" : "")} onClick={() => setPage("profile")}>◉ Profile</button>
      </aside>
      <main>
        {message && <p className="message">{message}</p>}
        {page === "home" && <>
          <h1>Welcome to StudyCircle</h1><p className="muted">Your study journey starts here.</p>
          <div className="stats">
            <div className="stat"><span>This session</span><strong>{formatTime(seconds)}</strong><small>Current study time</small></div>
            <div className="stat"><span>Today</span><strong>{formatTime(dailyStudySeconds)}</strong><small>Daily study time</small></div>
            <div className="stat"><span>Last 7 days</span><strong>{formatTime(weeklyStudySeconds)}</strong><small>Weekly study time</small></div>
            <div className="stat"><span>Total</span><strong>{formatTime(totalSavedSeconds)}</strong><small>All saved study time</small></div>
          </div>
          <section className="panel center"><h2>Study Session</h2><p className="muted">Start, pause and save your study time.</p><div className="timer">{formatTime(seconds)}</div>
            <div className="row">
              {!running && !activeSessionId && <button className="primary" onClick={startStudy}>Start Studying</button>}
              {running && <button className="secondary" onClick={pauseStudy}>Pause Study</button>}
              {activeSessionId && !running && <button className="primary" onClick={async () => { sessionStartRef.current = Date.now() - seconds * 1000; setRunning(true); try { await updateDoc(doc(db, "studySessions", activeSessionId), { status: "active", updatedAt: serverTimestamp() }); } catch (error) { setMessage("Something went wrong: " + error.message); } }}>Resume Study</button>}
              {(seconds > 0 || activeSessionId) && <button className="danger" onClick={resetStudy}>End & Save</button>}
            </div>
          </section>
          <section className="goal-card">
            <div className="row" style={{ justifyContent: "space-between" }}><div><h2 style={{ margin: "0 0 5px" }}>🎯 Study Goal</h2><p className="muted" style={{ margin: 0 }}>Set your target. The session timer will keep counting up separately.</p></div><div className="goal-countdown">{goalHours > 0 ? formatTime(goalRemainingSeconds) : "--:--:--"}</div></div>
            <form className="row" style={{ justifyContent: "flex-start", marginTop: 14 }} onSubmit={saveStudyGoal}>
              <label htmlFor="study-goal-hours">Daily goal (hours)</label>
              <input id="study-goal-hours" type="number" min="1" max="24" step="0.5" value={goalInputHours} onChange={(event) => setGoalInputHours(event.target.value)} style={{ width: 110, margin: 0 }} />
              <button className="primary" type="submit">Set Goal</button>
            </form>
            {goalHours > 0 && <><div className="goal-track"><div style={{ width: `${Math.max(0, Math.min(100, ((goalHours * 3600 - goalRemainingSeconds) / (goalHours * 3600)) * 100))}%` }} /></div><small>{goalRemainingSeconds === 0 ? "🎉 Goal completed! Great work." : `${goalHours} hour goal · ${running ? "Countdown running" : "Countdown paused until you start studying"}`}</small></>}
          </section>
          <section className="panel center"><h2>My Camera</h2><p className="muted">Microphone remains off.</p>
            <div className="camera">{cameraOn ? <video ref={videoRef} autoPlay muted playsInline style={{ transform: mirrorCamera ? "scaleX(-1)" : "none" }} /> : <span>Camera preview will appear here</span>}</div>
            <div className="row">{cameraOn ? <button className="danger" onClick={isInLiveRoom ? toggleLiveCamera : stopCamera}>Turn Camera Off</button> : <button className="primary" onClick={isInLiveRoom ? toggleLiveCamera : startCamera}>Turn Camera On</button>}</div>
            {cameraOn && <div className="camera-controls"><button className="secondary" onClick={() => setMirrorCamera((value) => !value)}>Mirror: {mirrorCamera ? "ON" : "OFF"}</button><button className="secondary" onClick={switchCamera}>Switch Front / Back</button></div>}
            {cameraError && <p className="message">{cameraError}</p>}
          </section>
        </>}
        {page === "calendar" && <>
          <h1>Study Calendar</h1><p className="muted">Choose any day to see how long you studied.</p>
          <section className="panel">
            <div className="calendar-head">
              <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}>←</button>
              <h2 style={{ margin: 0 }}>{calendarMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
              <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}>→</button>
            </div>
            <div className="calendar-weekdays" style={{ marginTop: 16 }}>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div key={day}>{day}</div>)}</div>
            <div className="calendar-grid">
              {calendarDays.map((day) => {
                const key = dateKey(day);
                const inMonth = day.getMonth() === calendarMonth.getMonth();
                const isToday = key === dateKey(new Date());
                return <button key={key} className={`calendar-day${inMonth ? "" : " muted-day"}${selectedCalendarDate === key ? " selected" : ""}${isToday ? " today" : ""}`} onClick={() => setSelectedCalendarDate(key)}>
                  <strong>{day.getDate()}</strong>{(studyByDate[key] || 0) > 0 && <small>{formatTime(studyByDate[key])}</small>}
                </button>;
              })}
            </div>
          </section>
          <section className="panel center"><p className="muted">{selectedDateLabel}</p><h2 style={{ fontSize: 32, color: "#4f46e5" }}>{formatTime(selectedDaySeconds)}</h2><p className="muted">Total study time on this day</p></section>
        </>}
        {page === "groups" && <>
          <h1>My Groups</h1><p className="muted">Groups are saved online and update in real time.</p>
          <form className="row" onSubmit={createGroup}><input style={{ maxWidth: 420 }} placeholder="Enter group name" value={groupName} onChange={(event) => setGroupName(event.target.value)} required /><button className="primary" type="submit">+ Create Group</button></form>
          <section className="panel"><h2>Join a Group</h2><p className="muted">Ask a friend for an invite code and enter it here.</p>
            <form className="row" onSubmit={joinGroup}><input style={{ maxWidth: 300, textTransform: "uppercase" }} placeholder="Enter invite code" value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} maxLength="12" required /><button className="primary" type="submit" disabled={joining}>{joining ? "Joining..." : "Join Group"}</button></form>
          </section>
          {groups.length === 0 ? <p className="panel muted">No groups yet. Create your first group or join with an invite code.</p> : <div className="groups">{groups.map((group) => <div className="group" key={group.id}><button className="link" onClick={() => { setSelected(group); setPage("group"); }}>♧ {group.name} · Open group</button><small>Invite code: {group.code}</small>{group.createdBy === user.uid ? <button className="danger" onClick={() => deleteGroup(group)}>Delete Group</button> : <button className="danger" onClick={() => leaveGroup(group)}>Leave Group</button>}</div>)}</div>}
        </>}
        {page === "group" && selected && <>
          <button className="link" onClick={() => { if (leaveRoomRef.current) leaveLiveRoom(); setPage("groups"); }}>← Back to groups</button>
          <section className="panel center"><div className="group-icon" style={{ margin: "auto" }}>♧</div><h1>{selected.name}</h1><p className="muted">Study group</p>
            <div className="invite"><p>Invite code</p><strong>{selected.code}</strong><p><button className="secondary" onClick={() => { navigator.clipboard?.writeText(selected.code); setMessage("Invite code copied."); }}>Copy Code</button></p></div>
            <p className="muted">Members: {(selected.members || []).length}</p>
            <div className="group-actions">
              {!activeRoom && !isInLiveRoom && <button className="primary" disabled={joiningLive} onClick={createAndJoinLiveRoom}>{joiningLive ? "Starting..." : "Start Live Study"}</button>}
              {activeRoom && !isInLiveRoom && <button className="primary" disabled={joiningLive} onClick={() => joinLiveRoom(activeRoom.id)}>{joiningLive ? "Joining..." : "Join Live Study"}</button>}
              {isInLiveRoom && <button className="danger" onClick={leaveLiveRoom}>End My Live Session</button>}
              <button type="button" className="secondary group-chat-button" title="Open group chat" aria-label="Open group chat" onClick={() => setPage("chat")}>💬 Chat</button>
              {selected.createdBy === user.uid
                ? <button className="danger" onClick={() => deleteGroup(selected)}>Delete Group</button>
                : <button className="danger" onClick={() => leaveGroup(selected)}>Leave Group</button>}
            </div>
            <p className="muted">Allow camera access in your browser to use video. Your microphone will remain off.</p>
          </section>
          <section className="panel">
            <h2>{activeRoom ? "Live Members" : "Live Study"}</h2>
            {!activeRoom && <p className="muted">There is no active live room in this group. Select Start Live Study to create one.</p>}
            {activeRoom && <p className="muted">The room is active. Members can join whenever they are ready.</p>}
            {isInLiveRoom && <>
              <div className="camera-controls">
                <button className={cameraOn ? "danger" : "primary"} onClick={toggleLiveCamera}>{cameraOn ? "Turn Camera Off" : "Turn Camera On"}</button>
                <button className="secondary" onClick={() => setMirrorCamera((value) => !value)}>Mirror: {mirrorCamera ? "ON" : "OFF"}</button>
                {cameraOn && <button className="secondary" onClick={switchCamera}>Switch Front / Back</button>}
              </div>
              {cameraError && <p className="message">{cameraError}</p>}
              <div className="live-grid">
              <div className="live-card"><VideoTile stream={cameraOn ? streamRef.current : null} muted label="Camera off" mirror={mirrorCamera} /><div className="live-name">{user.displayName || user.email} (You)</div><div className="live-meta">{cameraOn ? "Your camera is on" : "Your camera is off"}</div></div>
              {liveMembers.filter((member) => member.userId !== user.uid).map((member) => <button className="live-card" key={member.userId} onClick={() => setProfileMember(member)}><VideoTile stream={member.cameraOn === false ? null : remoteStreams[member.userId]} label={member.cameraOn === false ? "Camera off" : "Camera unavailable"} /><div className="live-name">{member.name || "Study Member"}</div><div className="live-meta">{member.cameraOn === false ? "Camera is off" : "Tap to view profile"}</div></button>)}
              </div>
            </>}
            {!isInLiveRoom && activeRoom && <p className="muted">Connected members will appear here after you join the live room.</p>}
          </section>

          {profileMember && <section className="panel"><h2>{profileMember.name || "Study Member"}</h2><p className="muted">Group member</p><button className="secondary" onClick={() => setProfileMember(null)}>Close Profile</button></section>}
        </>}

        {page === "chat" && selected && <>
          <button className="link" onClick={() => setPage("group")}>← Back to group</button>
          <div className="chat-page">
            <h1>{selected.name} · Chat</h1>
            <p className="muted">Only members of this group can read and send messages.</p>
            <section className="panel">
            <p className="muted">Only members of this group can read and send messages.</p>
            <div className="chat-box">
              <div className="chat-head"><strong>{selected.name} · Chat</strong><small>{chatMessages.length} messages</small></div>
              <div className="chat-messages">
                {chatMessages.filter((item) => !hiddenMessageIds.includes(item.id)).length === 0
                  ? <div className="chat-empty">No messages yet. Start the conversation!</div>
                  : chatMessages.filter((item) => !hiddenMessageIds.includes(item.id)).map((item) => {
                    const mine = item.senderId === user.uid;
                    const canDeleteEveryone = mine || selected.createdBy === user.uid;
                    return <div
                      className={"chat-message" + (mine ? " mine" : "")}
                      key={item.id}
                      onTouchStart={() => beginMessagePress(item.id)}
                      onTouchEnd={cancelMessagePress}
                      onTouchMove={cancelMessagePress}
                      onMouseDown={() => beginMessagePress(item.id)}
                      onMouseUp={cancelMessagePress}
                      onMouseLeave={cancelMessagePress}
                      onContextMenu={(event) => { event.preventDefault(); setActiveChatActions(item.id); }}
                    >
                      <div className="chat-meta"><strong>{mine ? "You" : item.senderName || "Study Member"}</strong><span>{item.createdAt?.toDate ? item.createdAt.toDate().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Sending..."}</span></div>
                      {item.type === "sticker" && item.mediaUrl?.startsWith("emoji:")
                        ? <div style={{ fontSize: 42 }}>{item.mediaUrl.slice(6)}</div>
                        : <div className="chat-text">{item.text || "Unsupported message"}</div>}
                      {messageReactions[item.id]?.length > 0 && <div className="chat-reactions">{messageReactions[item.id].join(" ")}</div>}
                      {activeChatActions === item.id && <div className="chat-actions">
                        {["👍", "❤️", "😂", "👏", "🔥"].map((emoji) => <button type="button" key={emoji} onClick={() => { toggleMessageReaction(item.id, emoji); setActiveChatActions(null); }}>{emoji}</button>)}
                        <button type="button" onClick={() => { hideMessageForMe(item.id); setActiveChatActions(null); }}>Delete for me</button>
                        {canDeleteEveryone && <button type="button" onClick={() => { deleteMessageForEveryone(item.id); setActiveChatActions(null); }}>Delete for everyone</button>}
                      </div>}
                    </div>;
                  })}
              </div>
              {typingMembers.length > 0 && <div className="typing-indicator">
                <span>{typingMembers.length === 1 ? `${typingMembers[0].name || "Someone"} is typing` : "Someone is typing"}</span>
                <span className="typing-dots"><i/><i/><i/></span>
              </div>}
              {stickerOpen && <div className="sticker-grid">
                {["⭐", "🌟", "❤️", "🔥", "🎉", "👏", "💯", "📚", "✍️", "☕", "😊", "😂", "🚀", "🌈", "🐱", "🐼"].map((emoji) =>
                  <button type="button" key={emoji} disabled={chatBusy} onClick={() => sendSticker(emoji)}>{emoji}</button>)}
              </div>}
              <form className="chat-compose" onSubmit={sendGroupMessage}>
                <button type="button" className="secondary" disabled={chatBusy} onClick={() => setStickerOpen((value) => !value)}>☺</button>
                <input value={chatText} onChange={(event) => setChatText(event.target.value)} placeholder="Write a message..." maxLength={2000} />
                <button className="primary" type="submit" disabled={chatBusy || !chatText.trim()}>{chatBusy ? "Sending..." : "Send"}</button>
              </form>
            </div>
            <p className="muted">Stickers and emoji reactions are available. GIF search will be connected in the next step.</p>
          </section>
          </div>
        </>}
        {page === "rewards" && <>
          <h1>🏆 Study Rewards</h1><p className="muted">Your consistency earns points. Every complete hour of study gives you 100 points.</p>
          <section className="reward-card"><div className="muted">Your total points</div><div className="reward-points">{rewardPoints}</div><strong>StudyCircle Points</strong><div className="goal-track" style={{ maxWidth: 520, margin: "18px auto 8px" }}><div style={{ width: `${nextRewardProgress}%` }} /></div><p className="muted">{Math.floor(totalSavedSeconds % 3600 / 60)} minutes completed toward your next 100 points</p></section>
          <section className="panel"><h2>How points are earned</h2><p>📚 1 complete hour of saved study time = <strong style={{ color: "var(--sc-gold)" }}>100 points</strong></p><p className="muted">Points are calculated from your saved study sessions, so they remain consistent across logins and devices.</p><button className="secondary" onClick={() => setPage("profile")}>View in My Profile</button></section>
        </>}
        {page === "profile" && <>
          <h1>My Profile</h1><section className="panel center"><div className="avatar" style={{ width: 70, height: 70, margin: "auto", fontSize: 25 }}>{(user.email || "U")[0].toUpperCase()}</div>
            <h2>{user.displayName || "Study Member"}</h2><p className="muted">{user.email}</p><p>Saved study time: <strong>{formatTime(totalSavedSeconds)}</strong></p><p>Groups: <strong>{groups.length}</strong></p><div className="reward-card" style={{ margin: "18px auto", maxWidth: 360 }}><div>🏆 Your Rewards</div><div className="reward-points">{rewardPoints}</div><strong>Points</strong><p className="muted">100 points for every complete hour of study</p></div><p>Current study goal: <strong>{goalHours > 0 ? `${goalHours} hours` : "Not set"}</strong></p><button className="danger" onClick={logout}>Logout</button>
          </section>
        </>}
      </main>
    </div>
    <nav className="mobile"><button onClick={() => setPage("home")}>⌂<span>Home</span></button><button onClick={() => setPage("groups")}>♧<span>Groups</span></button><button onClick={() => setPage("calendar")}>▦<span>Calendar</span></button><button onClick={() => setPage("profile")}>◉<span>Profile</span></button></nav>
  </div>;
}
