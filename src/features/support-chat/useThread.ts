import { useEffect, useRef, useState } from "react";
import { useCreateConversationMutation, useGetConversationsQuery } from "@/api/supportApi";
import type { ConversationKind } from "@/api/supportTypes";

export type ChatMode = "assistant" | "office" | "technician";

/**
 * Finds (or creates) the conversation of a mode and returns its id.
 *  - assistant: the customer's open AI_SUPPORT thread from `GET /conversations?kind=AI_SUPPORT`, else a new one
 *    (the backend never dedups AI threads).
 *  - office: `POST {kind:"CUSTOMER_SUPPORT"}` (the backend returns the open thread if there is one).
 *  - technician: `POST {kind:"DIRECT", participants:[technicianId]}` (also deduped by the backend).
 */
export function useThread(mode: ChatMode, technicianId?: string) {
  const [createdId, setId] = useState<string>();
  const [createError, setCreateError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);
  const started = useRef(-1);
  const [create] = useCreateConversationMutation();
  const list = useGetConversationsQuery({ kind: "AI_SUPPORT" }, { skip: mode !== "assistant", refetchOnMountOrArgChange: true });

  const existing = mode === "assistant" ? list.data?.data.find((c) => c.kind === "AI_SUPPORT" && c.status === "OPEN")?._id : undefined;
  const id = createdId ?? existing;

  useEffect(() => {
    if (id || started.current === attempt) return;
    let body: { kind: ConversationKind; participants?: string[] };
    if (mode === "assistant") {
      if (!list.data) return;
      body = { kind: "AI_SUPPORT" };
    } else if (mode === "office") body = { kind: "CUSTOMER_SUPPORT" };
    else {
      if (!technicianId) return;
      body = { kind: "DIRECT", participants: [technicianId] };
    }
    started.current = attempt;
    create(body)
      .unwrap()
      .then((r) => setId(r.data._id))
      .catch(setCreateError);
  }, [id, mode, technicianId, list.data, attempt, create]);

  const error = createError ?? (mode === "assistant" && !list.data ? list.error : undefined);
  const retry = () => {
    setCreateError(undefined);
    if (mode === "assistant" && list.error) list.refetch();
    setAttempt((a) => a + 1);
  };
  return { id, error, retry };
}
