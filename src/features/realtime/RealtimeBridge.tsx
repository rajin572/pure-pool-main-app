import { useEffect } from "react";
import { AppState } from "react-native";
import { authApi } from "@/api/authApi";
import { baseApi } from "@/api/baseApi";
import type { NotificationItem } from "@/api/types";
import { connectSocket, disconnectSocket, ensureSocketConnected, setSocketTokenRefresher } from "@/lib/socket";
import { successMsg } from "@/lib/toast";
import { useAppDispatch } from "@/store/hooks";
import { activeConversationId } from "./activeConversation";

/**
 * Mounted once in the signed-in layout (`(tabs)/_layout.tsx`, which stays mounted under every pushed screen).
 * Owns the shared socket's lifetime and the app-wide events:
 *  - `notification:new` -> refresh the bell / list (Notification tag; Invoice too for invoice events) + a short toast with the title
 *  - `connect` after a drop -> refresh Conversation and Invoice (what changed while offline)
 *  - AppState "active" -> reconnect when the connection died in the background
 * The session end (baseApi.endSession) closes the socket.
 */
export default function RealtimeBridge() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    // an authenticated call: baseApi refreshes an expired access token (and reconnects the socket) on its 401
    setSocketTokenRefresher(async () => {
      const q = dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }));
      try {
        await q;
      } finally {
        q.unsubscribe();
      }
    });

    const socket = connectSocket();
    let dropped = false;

    const onNotification = (n: Partial<NotificationItem> | undefined) => {
      dispatch(baseApi.util.invalidateTags(["Notification"]));
      // payment confirmed / failed: the invoice changed on the server
      if (n?.resourceType === "Invoice") dispatch(baseApi.util.invalidateTags(["Invoice"]));
      // the office changed a warranty claim (status, note, resolution)
      if (n?.resourceType === "WarrantyClaim") dispatch(baseApi.util.invalidateTags(["WarrantyClaim"]));
      // the open chat shows its own new messages: no toast for them
      const inThisChat = n?.resourceType === "Conversation" && n.resourceId === activeConversationId();
      if (n?.title && !inThisChat) successMsg(n.title);
    };
    const onDisconnect = () => {
      dropped = true;
    };
    const onConnect = () => {
      if (!dropped) return;
      dropped = false;
      dispatch(baseApi.util.invalidateTags(["Notification", "Conversation", "Invoice", "WarrantyClaim"]));
    };

    socket.on("notification:new", onNotification);
    socket.on("disconnect", onDisconnect);
    socket.on("connect", onConnect);
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") ensureSocketConnected();
    });

    return () => {
      appState.remove();
      socket.off("notification:new", onNotification);
      socket.off("disconnect", onDisconnect);
      socket.off("connect", onConnect);
      setSocketTokenRefresher(null);
      // the layout unmounts only when the session ends (sign-out replaces the whole stack)
      disconnectSocket();
    };
  }, [dispatch]);

  return null;
}
