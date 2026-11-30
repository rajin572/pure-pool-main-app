import { baseApi } from "@/api/baseApi";
import { ENDPOINTS } from "@/api/endpoints";
import type {
  AiReplyResult,
  ChatMessage,
  Conversation,
  ConversationKind,
  MessagesMeta,
  MessagesQuery,
} from "@/api/supportTypes";
import type { ApiResponse } from "@/api/types";

/** Messages are newest first; the newest page is the cache entry `{ id }` (older pages are fetched with `before`). */
type MessagesResponse = ApiResponse<ChatMessage[]> & { meta?: MessagesMeta };

/** Put the messages the server just stored at the top of the newest page, without a refetch. */
export const prependTo =
  (id: string) =>
  (dispatch: (a: unknown) => unknown, fresh: ChatMessage[]) =>
    dispatch(
      supportApi.util.updateQueryData("getConversationMessages", { id }, (draft: MessagesResponse) => {
        const known = new Set(draft.data.map((m) => m._id));
        draft.data.unshift(...fresh.filter((m) => !known.has(m._id)));
      }),
    );

export const supportApi = baseApi.injectEndpoints({
  endpoints: (b) => {
    return {
      getConversations: b.query<ApiResponse<Conversation[]>, { kind: ConversationKind }>({
        query: ({ kind }) => ({ url: ENDPOINTS.conversations, params: { kind } }),
        providesTags: ["Conversation"],
      }),
      /** CUSTOMER_SUPPORT and DIRECT return the existing open thread; AI_SUPPORT is always new */
      createConversation: b.mutation<ApiResponse<Conversation>, { kind: ConversationKind; participants?: string[] }>({
        query: (body) => ({ url: ENDPOINTS.conversations, method: "POST", body }),
        invalidatesTags: ["Conversation"],
      }),
      getConversationMessages: b.query<MessagesResponse, MessagesQuery>({
        query: ({ id, before }) => ({ url: ENDPOINTS.conversationMessages(id), params: before ? { before } : undefined }),
        // the socket bridge invalidates "Conversation" after a reconnect, so messages missed while offline are fetched
        providesTags: (_r, _e, { id }) => [{ type: "Conversation", id }],
      }),
      sendConversationMessage: b.mutation<ApiResponse<ChatMessage>, { id: string; text: string; attachments?: string[] }>({
        query: ({ id, ...body }) => ({ url: ENDPOINTS.conversationMessages(id), method: "POST", body }),
        onQueryStarted: async (arg, { dispatch, queryFulfilled }) => {
          try {
            prependTo(arg.id)(dispatch, [(await queryFulfilled).data.data]);
          } catch {
            /* the screen shows the error */
          }
        },
      }),
      /** stores the customer's message AND the assistant's answer */
      aiReply: b.mutation<ApiResponse<AiReplyResult>, { id: string; text: string }>({
        query: ({ id, text }) => ({ url: ENDPOINTS.conversationAiReply(id), method: "POST", body: { text } }),
        onQueryStarted: async (arg, { dispatch, queryFulfilled }) => {
          try {
            const { reply, userMessage } = (await queryFulfilled).data.data;
            prependTo(arg.id)(dispatch, [reply, userMessage]);
          } catch {
            /* the screen shows the error */
          }
        },
      }),
      /** returns the conversation (handledBy HUMAN); the server adds a SYSTEM message to the thread */
      handoffConversation: b.mutation<ApiResponse<Conversation>, { id: string }>({
        query: ({ id }) => ({ url: ENDPOINTS.conversationHandoff(id), method: "POST", body: {} }),
        invalidatesTags: ["Conversation"],
      }),
      markConversationRead: b.mutation<ApiResponse<{ marked: number }>, { id: string }>({
        query: ({ id }) => ({ url: ENDPOINTS.conversationRead(id), method: "POST" }),
      }),
    };
  },
});

export const {
  useGetConversationsQuery,
  useCreateConversationMutation,
  useGetConversationMessagesQuery,
  useLazyGetConversationMessagesQuery,
  useSendConversationMessageMutation,
  useAiReplyMutation,
  useHandoffConversationMutation,
  useMarkConversationReadMutation,
} = supportApi;
