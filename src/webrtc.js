import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  query,
  where
} from "firebase/firestore";

const rtcConfig = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ]
};

export async function createStudyRoom(db, group, user) {
  const roomId = `group_${group.id}`;
  const roomRef = doc(db, "rooms", roomId);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);
    if (!roomSnap.exists()) {
      transaction.set(roomRef, {
        groupId: group.id,
        visibility: "private",
        createdBy: user.uid,
        status: "active",
        createdAt: serverTimestamp()
      });
      return;
    }

    const roomData = roomSnap.data();
    if (roomData.groupId !== group.id) {
      throw new Error("The group room data does not match this group.");
    }
    if (roomData.status !== "active") {
      throw new Error("The previous room for this group has ended. The group creator must start a new room.");
    }
  });

  return roomId;
}

export async function createPublicStudyRoom(db, user) {
  const roomRef = await addDoc(collection(db, "rooms"), {
    groupId: null,
    visibility: "public",
    createdBy: user.uid,
    hostName: user.displayName || user.email || "Study Member",
    status: "active",
    createdAt: serverTimestamp()
  });
  return roomRef.id;
}

export async function joinStudyRoom(db, roomId, user, localStream, onRemoteStream, onMembers) {
  const peers = new Map();
  const pendingCandidates = new Map();
  const unsubscribers = [];
  let leaving = false;

  const participantsRef = collection(db, "rooms", roomId, "participants");
  const signalsRef = collection(db, "rooms", roomId, "signals");

  await setDoc(doc(participantsRef, user.uid), {
    userId: user.uid,
    name: user.displayName || user.email || "Study Member",
    cameraOn: true,
    joinedAt: serverTimestamp()
  });

  function sendSignal(toUserId, type, payload) {
    return addDoc(signalsRef, {
      fromUserId: user.uid,
      toUserId,
      type,
      payload,
      createdAt: serverTimestamp()
    });
  }

  function getPeer(remoteId) {
    if (peers.has(remoteId)) return peers.get(remoteId);

    const pc = new RTCPeerConnection(rtcConfig);
    let hasVideoTrack = false;
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        const sender = pc.addTrack(track, localStream);
        if (track.kind === "video") {
          sender._studyVideoSender = true;
          hasVideoTrack = true;
        }
      });
    }
    // Keep a video sender ready even when this participant has camera turned off.
    if (!hasVideoTrack) {
      const videoTransceiver = pc.addTransceiver("video", { direction: "sendrecv" });
      videoTransceiver.sender._studyVideoSender = true;
    }

    pc.onicecandidate = (event) => {
      if (event.candidate && !leaving) {
        sendSignal(remoteId, "ice", event.candidate.toJSON()).catch(() => {});
      }
    };

    pc.ontrack = (event) => onRemoteStream(remoteId, event.streams[0]);
    pc.onconnectionstatechange = () => {
      if (["failed", "closed", "disconnected"].includes(pc.connectionState)) {
        onRemoteStream(remoteId, null);
      }
    };

    peers.set(remoteId, pc);
    return pc;
  }

  async function flushCandidates(remoteId, pc) {
    const candidates = pendingCandidates.get(remoteId) || [];
    pendingCandidates.delete(remoteId);
    for (const candidate of candidates) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
  }

  async function makeOffer(remoteId) {
    const pc = getPeer(remoteId);
    if (pc.signalingState !== "stable") return;
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await sendSignal(remoteId, "offer", { type: offer.type, sdp: offer.sdp });
  }

  unsubscribers.push(onSnapshot(query(participantsRef), async (snapshot) => {
    const members = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    onMembers(members);

    for (const member of members) {
      if (member.userId !== user.uid && user.uid < member.userId) {
        try {
          await makeOffer(member.userId);
        } catch (error) {
          console.error("Offer error:", error);
        }
      }
    }

    for (const [remoteId, pc] of peers) {
      if (!members.some((member) => member.userId === remoteId)) {
        pc.close();
        peers.delete(remoteId);
        onRemoteStream(remoteId, null);
      }
    }
  }, (error) => console.error("Participants listener error:", error)));

  const incomingQuery = query(signalsRef, where("toUserId", "==", user.uid));
  unsubscribers.push(onSnapshot(incomingQuery, async (snapshot) => {
    for (const change of snapshot.docChanges()) {
      if (change.type !== "added") continue;
      const signalDoc = change.doc;
      const signal = signalDoc.data();
      const remoteId = signal.fromUserId;

      try {
        if (signal.type === "offer") {
          const pc = getPeer(remoteId);
          await pc.setRemoteDescription(new RTCSessionDescription(signal.payload));
          await flushCandidates(remoteId, pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await sendSignal(remoteId, "answer", { type: answer.type, sdp: answer.sdp });
        } else if (signal.type === "answer") {
          const pc = peers.get(remoteId);
          if (pc && pc.signalingState === "have-local-offer") {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.payload));
            await flushCandidates(remoteId, pc);
          }
        } else if (signal.type === "ice") {
          const pc = peers.get(remoteId);
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.payload));
          } else {
            const pending = pendingCandidates.get(remoteId) || [];
            pending.push(signal.payload);
            pendingCandidates.set(remoteId, pending);
          }
        }
        await deleteDoc(signalDoc.ref);
      } catch (error) {
        console.error("Signaling error:", error);
      }
    }
  }, (error) => console.error("Signals listener error:", error)));

  const leaveRoom = async function () {
    if (leaving) return;
    leaving = true;
    unsubscribers.forEach((unsubscribe) => unsubscribe());
    for (const pc of peers.values()) pc.close();
    peers.clear();
    await deleteDoc(doc(participantsRef, user.uid));
    try {
      const { getDoc, updateDoc } = await import("firebase/firestore");
      const roomSnap = await getDoc(doc(db, "rooms", roomId));
      if (roomSnap.exists() && roomSnap.data().visibility === "public" && roomSnap.data().createdBy === user.uid) {
        await updateDoc(doc(db, "rooms", roomId), { status: "ended", endedAt: serverTimestamp() });
      }
    } catch (error) { console.warn("Room status update failed:", error); }
  };

  // Synchronous best-effort cleanup for browser tab/window close.
  // Firestore requests are started immediately but may be interrupted by the browser.
  leaveRoom.cleanupOnExit = () => {
    if (leaving) return;
    leaving = true;
    unsubscribers.forEach((unsubscribe) => unsubscribe());
    for (const pc of peers.values()) pc.close();
    peers.clear();
    deleteDoc(doc(participantsRef, user.uid)).catch(() => {});
    if (roomId && user.uid) {
      getDoc(doc(db, "rooms", roomId)).then((roomSnap) => {
        if (roomSnap.exists() && roomSnap.data().visibility === "public" && roomSnap.data().createdBy === user.uid) {
          return updateDoc(doc(db, "rooms", roomId), { status: "ended", endedAt: serverTimestamp() });
        }
      }).catch(() => {});
    }
  };

  // Replace camera track for all connected peers and use the new stream for future peers.
  leaveRoom.replaceLocalStream = async (newStream) => {
    localStream = newStream;
    const newVideoTrack = newStream?.getVideoTracks?.()[0] || null;
    for (const pc of peers.values()) {
      const sender = pc.getSenders().find((item) => item._studyVideoSender || item.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(newVideoTrack);
      } else if (newVideoTrack && newStream) {
        const addedSender = pc.addTrack(newVideoTrack, newStream);
        addedSender._studyVideoSender = true;
      }
    }
  };

  leaveRoom.setCameraEnabled = async (enabled) => {
    await setDoc(doc(participantsRef, user.uid), { cameraOn: Boolean(enabled) }, { merge: true });
  };

  return leaveRoom;
}
