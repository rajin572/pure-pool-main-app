import { useSyncExternalStore } from "react";
import { isSocketConnected, subscribeSocketStatus } from "@/lib/socket";

/** true while the shared Socket.IO connection is up (re-renders on connect / disconnect). */
export const useSocketConnected = () => useSyncExternalStore(subscribeSocketStatus, isSocketConnected, () => false);
