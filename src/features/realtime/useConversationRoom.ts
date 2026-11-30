import { useEffect, useRef } from "react";
import type { ChatMessage } from "@/api/supportTypes";
import { getSocket, joinConversation, leaveConversation } from "@/lib/socket";
import { setActiveConversation } from "./activeConversation";

interface Handlers {
  onMessage: (message: ChatMessage) => void;
  onRead: (userId: string) => void;
  /** first successful join of this mount (covers messages sent between the first fetch and the join) */
  onFirstJoin?: () => void;
}

/**
 * While `enabled`, the socket is in `conversation:<id>`: joins (and re-joins after every reconnect, since rooms are
 * lost with the connection), forwards `message:new` / `conversation:read` for this conversation, leaves on cleanup.
 */
export function useConversationRoom(id: string, enabled: boolean, handlers: Handlers) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;
    const socket = getSocket();
    let alive = true;
    let joining = false;
    let first = true;
    setActiveConversation(id);

    const join = async () => {
      if (joining) return;
      joining = true;
      try {
        const ok = await joinConversation(id);
        if (alive && ok && first) {
          first = false;
          ref.current.onFirstJoin?.();
        }
      } finally {
        joining = false;
      }
    };
    const onMessage = (p?: { conversationId?: string; message?: ChatMessage }) => {
      if (p?.conversationId === id && p.message?._id) ref.current.onMessage(p.message);
    };
    const onRead = (p?: { conversationId?: string; userId?: string }) => {
      if (p?.conversationId === id && p.userId) ref.current.onRead(p.userId);
    };

    socket.on("message:new", onMessage);
    socket.on("conversation:read", onRead);
    socket.on("connect", join);
    join();

    return () => {
      alive = false;
      socket.off("message:new", onMessage);
      socket.off("conversation:read", onRead);
      socket.off("connect", join);
      setActiveConversation(null);
      leaveConversation(id);
    };
  }, [id, enabled]);
}
