
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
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
  const roomRef = await addDoc(collection(db, "rooms"), {
    groupId: group.id,
    createdBy: user.uid,
    status: "active",
    createdAt: serverTimestamp()
  });

  return roomRef.id;
}

export async function joinStudyRoom(db, roomId, user, localStream, onRemoteStream, onMembers) {
  const peers = new Map();
  const pendingCandidates = new Map();
  const unsubscribers = [];

  const participantsRef = collection(db, "rooms", roomId, "participants");
  const signalsRef = collection(db, "rooms", roomId, "signals");

  await setDoc(doc(participantsRef, user.uid), {
    userId: user.uid,
    name: user.displayName || user.email || "Study Member",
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

    localStream.getTracks().forEach((track) => {
      pc.addTrack(track, localStream);
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal(remoteId, "ice", event.candidate.toJSON()).catch(() => {});
      }
    };

    pc.ontrack = (event) => {
      onRemoteStream(remoteId, event.streams[0]);
    };

    pc.onconnectionstatechange = () => {
      if (["failed", "closed"].includes(pc.connectionState)) {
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
    await sendSignal(remoteId, "offer", {
      type: offer.type,
      sdp: offer.sdp
    });
  }

  const membersQuery = query(participantsRef);

  unsubscribers.push(onSnapshot(membersQuery, async (snapshot) => {
    const members = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    onMembers(members);

    for (const member of members) {
      if (member.userId !== user.uid && user.uid < member.userId) {
        try {
          await makeOffer(member.userId);
        } catch (error) {
          console.error(error);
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
  }));

  const incomingQuery = query(
    signalsRef,
    where("toUserId", "==", user.uid)
  );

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

          await sendSignal(remoteId, "answer", {
            type: answer.type,
            sdp: answer.sdp
          });
        }

        if (signal.type === "answer") {
          const pc = peers.get(remoteId);
          if (pc && pc.signalingState === "have-local-offer") {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.payload));
            await flushCandidates(remoteId, pc);
          }
        }

        if (signal.type === "ice") {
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
  }));

  return async function leaveRoom() {
    unsubscribers.forEach((unsubscribe) => unsubscribe());

    for (const pc of peers.values()) {
      pc.close();
    }

    peers.clear();

    await deleteDoc(doc(participantsRef, user.uid));
  };
}
