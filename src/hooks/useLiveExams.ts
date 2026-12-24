import { useCallback, useEffect, useRef, useState } from "react";
import { LiveExamRoom, LiveLeaderboardEntry } from "../types/exam";
import { resolveApiUrl, resolveWsUrl } from "../utils/env";

export interface IncomingLiveAlert {
  id: string;
  roomId: string;
  examName: string;
  category: string;
  timeWindow: string;
  title: string;
  message: string;
  timestamp: string;
}

export function useLiveExams(onLiveAlert?: (alert: IncomingLiveAlert) => void) {
  const [rooms, setRooms] = useState<LiveExamRoom[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<number>(1);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const alertCallbackRef = useRef(onLiveAlert);
  const seenAlertIdsRef = useRef<Set<string>>(new Set());

  alertCallbackRef.current = onLiveAlert;

  // Initial HTTP fetch so rooms render immediately even while WS connects
  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch(resolveApiUrl(`/api/live-exams?_t=${Date.now()}`), {
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return;
      const contentType = res.headers.get("content-type") ?? "";
      if (contentType.toLowerCase().includes("text/html")) return;
      const data = await res.json().catch(() => null);
      if (Array.isArray(data?.rooms)) {
        setRooms(data.rooms);
      }
      if (typeof data?.onlineUsers === "number") {
        setOnlineUsers(Math.max(1, data.onlineUsers));
      }
    } catch {
      // Offline or transient network error
    }
  }, []);

  useEffect(() => {
    void fetchRooms();

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void fetchRooms();
      }
    };
    const onOnline = () => {
      void fetchRooms();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);

    let closedByCleanup = false;
    let attempt = 0;

    const connect = () => {
      if (closedByCleanup) return;
      const wsUrl = resolveWsUrl("/ws/live-exams");

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          attempt = 0;
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(String(event.data));
            if (msg.type === "live:init" && Array.isArray(msg.rooms)) {
              setRooms(msg.rooms);
              if (typeof msg.onlineUsers === "number") {
                setOnlineUsers(Math.max(1, msg.onlineUsers));
              }
            } else if (msg.type === "presence:update" && typeof msg.onlineUsers === "number") {
              setOnlineUsers(Math.max(1, msg.onlineUsers));
            } else if (msg.type === "live:room_updated" && msg.room?.id) {
              const incomingRoom = msg.room as LiveExamRoom;
              setRooms((prev) => {
                const exists = prev.some((r) => r.id === incomingRoom.id);
                const next = exists
                  ? prev.map((r) => (r.id === incomingRoom.id ? incomingRoom : r))
                  : [incomingRoom, ...prev];
                return [...next].sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""));
              });
            } else if (msg.type === "live:leaderboard_updated" && msg.roomId) {
              const board = msg.leaderboard as LiveLeaderboardEntry[];
              const totalSub = Number(msg.totalSubmissions) || board.length;
              setRooms((prev) =>
                prev.map((r) =>
                  r.id === msg.roomId
                    ? { ...r, leaderboard: board, totalSubmissions: totalSub }
                    : r
                )
              );
            } else if (msg.type === "live:notification" && msg.notification?.id) {
              const alert = msg.notification as IncomingLiveAlert;
              if (!seenAlertIdsRef.current.has(alert.id)) {
                seenAlertIdsRef.current.add(alert.id);
                alertCallbackRef.current?.(alert);
              }
            }
          } catch {
            // Ignore malformed socket frames
          }
        };

        ws.onclose = () => {
          setIsConnected(false);
          if (!closedByCleanup) {
            const delay = Math.min(10000, 1000 * Math.pow(2, attempt));
            attempt += 1;
            reconnectTimerRef.current = window.setTimeout(connect, delay);
          }
        };

        ws.onerror = () => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.close();
          }
        };
      } catch {
        setIsConnected(false);
      }
    };

    connect();

    return () => {
      closedByCleanup = true;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      const ws = wsRef.current;
      if (ws) {
        if (ws.readyState === WebSocket.CONNECTING) {
          ws.onopen = () => ws.close();
          ws.onmessage = null;
          ws.onclose = null;
          ws.onerror = null;
        } else if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      }
    };
  }, [fetchRooms]);

  const joinRoomPresence = useCallback((roomId: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "live:join", roomId }));
    }
  }, []);

  const leaveRoomPresence = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "live:leave" }));
    }
  }, []);

  return {
    rooms,
    onlineUsers,
    isConnected,
    refreshRooms: fetchRooms,
    joinRoomPresence,
    leaveRoomPresence,
  };
}
