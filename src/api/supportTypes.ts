/** Support chat (task 11 CA): `/conversations*`. Shapes from the Postman examples and backend services/support.service.js. */
export type ConversationKind = "DIRECT" | "GROUP" | "CUSTOMER_SUPPORT" | "AI_SUPPORT";

export interface ChatUser {
  _id: string;
  name?: string;
  role?: string;
  avatarUrl?: string | null;
}

export interface Conversation {
  _id: string;
  kind: ConversationKind;
  name?: string;
  /** populated `{_id,name,role,avatarUrl}` in lists, plain ids in create / handoff responses */
  participants: (ChatUser | string)[];
  status: "OPEN" | "CLOSED";
  /** AI_SUPPORT threads answer with the assistant until handed to the office */
  handledBy: "AI" | "HUMAN";
  lastMessageAt?: string;
  updatedAt?: string;
}

export interface ChatMessage {
  _id: string;
  conversationId: string;
  /** populated user in `GET .../messages`, plain id in send / ai-reply responses, null for AI and SYSTEM messages */
  senderId?: ChatUser | string | null;
  source: "HUMAN" | "AI" | "SYSTEM";
  text: string;
  attachments?: string[];
  readBy?: string[];
  createdAt: string;
}

/** `GET /conversations/:id/messages` → `data` (newest first) + `meta` */
export interface MessagesMeta {
  conversation?: Conversation;
  hasMore?: boolean;
}

export interface MessagesQuery {
  id: string;
  /** ISO `createdAt` of the oldest loaded message */
  before?: string;
}

/** `POST /conversations/:id/ai-reply` → `data` */
export interface AiReplyResult {
  userMessage: ChatMessage;
  reply: ChatMessage;
}
