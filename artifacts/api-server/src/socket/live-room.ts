import type { Server as HttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";

interface Participant {
  userId: string;
  userName: string;
  role: "broadcaster" | "viewer";
  socketId: string;
  handRaised: boolean;
}

interface ChatMsg {
  id: string;
  userId: string;
  userName: string;
  message: string;
  isHost: boolean;
  timestamp: string;
}

interface Room {
  sessionId: string;
  participants: Map<string, Participant>;
  broadcasterUserId: string | null;
  poll: { question: string; options: string[]; votes: Record<string, string> } | null;
  pinnedMessage: ChatMsg | null;
  bannedUsers: Set<string>;
  msgCounter: number;
}

const rooms = new Map<string, Room>();

function getOrCreateRoom(sessionId: string): Room {
  if (!rooms.has(sessionId)) {
    rooms.set(sessionId, {
      sessionId,
      participants: new Map(),
      broadcasterUserId: null,
      poll: null,
      pinnedMessage: null,
      bannedUsers: new Set(),
      msgCounter: 0,
    });
  }
  return rooms.get(sessionId)!;
}

function viewerCount(room: Room): number {
  return Array.from(room.participants.values()).filter(p => p.role === "viewer").length;
}

export function setupLiveRoomSocket(httpServer: HttpServer) {
  const io = new SocketIOServer(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST"] },
    path: "/api/socket.io",
  });

  io.on("connection", socket => {
    let currentRoomId: string | null = null;
    let currentUserId: string | null = null;
    let currentRole: "broadcaster" | "viewer" | null = null;

    socket.on("join-room", ({ sessionId, userId, userName, role }: {
      sessionId: string; userId: string; userName: string; role: "broadcaster" | "viewer";
    }) => {
      currentRoomId = sessionId;
      currentUserId = userId;
      currentRole = role;

      const room = getOrCreateRoom(sessionId);

      if (role === "viewer" && room.bannedUsers.has(userId)) {
        socket.emit("kicked");
        return;
      }

      const participant: Participant = {
        userId, userName, role, socketId: socket.id, handRaised: false,
      };
      room.participants.set(userId, participant);
      socket.join(sessionId);

      if (role === "broadcaster") {
        room.broadcasterUserId = userId;
        socket.emit("viewer-count", viewerCount(room));
        socket.to(sessionId).emit("broadcaster-ready", { broadcasterId: userId, broadcasterName: userName });
      } else {
        if (room.broadcasterUserId) {
          const bc = room.participants.get(room.broadcasterUserId);
          if (bc) {
            io.to(bc.socketId).emit("new-viewer", { viewerId: userId, viewerName: userName });
            io.to(bc.socketId).emit("viewer-count", viewerCount(room));
          }
          socket.emit("broadcaster-ready", {
            broadcasterId: room.broadcasterUserId,
            broadcasterName: bc?.userName ?? "",
          });
        }
        if (room.pinnedMessage) socket.emit("message-pinned", room.pinnedMessage);
        if (room.poll) socket.emit("poll", { question: room.poll.question, options: room.poll.options });
      }
    });

    socket.on("signal", ({ to, signal }: { to: string; signal: unknown }) => {
      if (!currentRoomId || !currentUserId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const target = room.participants.get(to);
      if (!target) return;
      io.to(target.socketId).emit("signal", { from: currentUserId, signal });
    });

    socket.on("chat-message", ({ message, userName, isHost }: { message: string; userName: string; isHost: boolean }) => {
      if (!currentRoomId || !currentUserId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      room.msgCounter++;
      const msg: ChatMsg = {
        id: String(room.msgCounter),
        userId: currentUserId, userName, message, isHost,
        timestamp: new Date().toISOString(),
      };
      io.to(currentRoomId).emit("chat-message", msg);
    });

    socket.on("raise-hand", ({ raised }: { raised: boolean }) => {
      if (!currentRoomId || !currentUserId) return;
      const room = rooms.get(currentRoomId);
      const p = room?.participants.get(currentUserId);
      if (p) p.handRaised = raised;
      if (room?.broadcasterUserId) {
        const bc = room.participants.get(room.broadcasterUserId);
        if (bc) io.to(bc.socketId).emit("hand-raised", { userId: currentUserId, userName: p?.userName ?? "", raised });
      }
    });

    socket.on("pin-message", (msg: ChatMsg) => {
      if (!currentRoomId || currentRole !== "broadcaster") return;
      const room = rooms.get(currentRoomId);
      if (room) {
        room.pinnedMessage = msg;
        io.to(currentRoomId).emit("message-pinned", msg);
      }
    });

    socket.on("unpin-message", () => {
      if (!currentRoomId || currentRole !== "broadcaster") return;
      const room = rooms.get(currentRoomId);
      if (room) {
        room.pinnedMessage = null;
        io.to(currentRoomId).emit("message-unpinned");
      }
    });

    socket.on("ban-user", ({ targetUserId }: { targetUserId: string }) => {
      if (!currentRoomId || currentRole !== "broadcaster") return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      room.bannedUsers.add(targetUserId);
      const target = room.participants.get(targetUserId);
      if (target) {
        io.to(target.socketId).emit("kicked");
        room.participants.delete(targetUserId);
        if (room.broadcasterUserId) {
          const bc = room.participants.get(room.broadcasterUserId);
          if (bc) io.to(bc.socketId).emit("viewer-count", viewerCount(room));
        }
      }
    });

    socket.on("launch-poll", ({ question, options }: { question: string; options: string[] }) => {
      if (!currentRoomId || currentRole !== "broadcaster") return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      room.poll = { question, options, votes: {} };
      io.to(currentRoomId).emit("poll", { question, options });
    });

    socket.on("poll-vote", ({ option }: { option: string }) => {
      if (!currentRoomId || !currentUserId) return;
      const room = rooms.get(currentRoomId);
      if (!room?.poll) return;
      room.poll.votes[currentUserId] = option;
      const results: Record<string, number> = {};
      room.poll.options.forEach(o => { results[o] = 0; });
      Object.values(room.poll.votes).forEach(v => { if (results[v] !== undefined) results[v]++; });
      io.to(currentRoomId).emit("poll-results", { results, total: Object.keys(room.poll.votes).length });
    });

    socket.on("end-poll", () => {
      if (!currentRoomId || currentRole !== "broadcaster") return;
      const room = rooms.get(currentRoomId);
      if (room) room.poll = null;
      io.to(currentRoomId).emit("poll-ended");
    });

    socket.on("end-session", () => {
      if (!currentRoomId || currentRole !== "broadcaster") return;
      io.to(currentRoomId).emit("session-ended");
      rooms.delete(currentRoomId);
    });

    socket.on("request-offer", () => {
      if (!currentRoomId || !currentUserId || currentRole !== "viewer") return;
      const room = rooms.get(currentRoomId);
      if (!room?.broadcasterUserId) return;
      const bc = room.participants.get(room.broadcasterUserId);
      if (bc) {
        io.to(bc.socketId).emit("new-viewer", { viewerId: currentUserId, viewerName: room.participants.get(currentUserId)?.userName ?? "" });
      }
    });

    socket.on("disconnect", () => {
      if (!currentRoomId || !currentUserId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      room.participants.delete(currentUserId);
      if (currentRole === "broadcaster") {
        io.to(currentRoomId).emit("session-ended");
        rooms.delete(currentRoomId);
      } else {
        if (room.broadcasterUserId) {
          const bc = room.participants.get(room.broadcasterUserId);
          if (bc) {
            io.to(bc.socketId).emit("user-left", { userId: currentUserId });
            io.to(bc.socketId).emit("viewer-count", viewerCount(room));
          }
        }
        if (room.participants.size === 0) rooms.delete(currentRoomId);
      }
    });
  });

  return io;
}
