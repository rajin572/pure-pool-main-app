import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect } from "expo-router";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, TextInput, View } from "react-native";
import { useGetMeQuery } from "@/api/authApi";
import { useAppDispatch } from "@/store/hooks";
import {
  useAiReplyMutation,
  useGetConversationMessagesQuery,
  useHandoffConversationMutation,
  useLazyGetConversationMessagesQuery,
  prependTo,
  supportApi,
  useMarkConversationReadMutation,
  useSendConversationMessageMutation,
} from "@/api/supportApi";
import type { ChatMessage } from "@/api/supportTypes";
import { MAX_FILES_PER_UPLOAD, uploadImages, useUploadFilesMutation } from "@/api/uploadApi";
import { AppText, fontFamily } from "@/components/ui/AppText";
import FlutterIcon from "@/components/ui/FlutterIcon";
import { GradientView } from "@/components/ui/Gradient";
import QueryState from "@/components/ui/QueryState";
import SvgIcon from "@/components/ui/SvgIcon";
import { ImagesLink } from "@/config/images";
import { getErrorMessage, getErrorStatus } from "@/lib/errors";
import { FLUTTER_INPUT_ML } from "@/lib/flutterText";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg, successMsg } from "@/lib/toast";
import { useConversationRoom } from "@/features/realtime/useConversationRoom";
import { BUBBLE_GRADIENT, DateSeparator, MessageBubble, SystemNote, dayKey, dayLabel, senderIdOf } from "./chatView";
import { type ChatMode, useThread } from "./useThread";

const EMPTY: Record<ChatMode, string> = {
  assistant: "Ask the assistant about your visits, invoices, contracts or your pool.",
  office: "Write to our support team. We will answer here.",
  technician: "Write to your technician about your pool.",
};

interface Props {
  mode: ChatMode;
  technicianId?: string;
}

/** One conversation: finds / creates the thread, then shows its messages and sends with the right endpoint. */
export default function ChatThread({ mode, technicianId }: Props) {
  const thread = useThread(mode, technicianId);
  if (!thread.id) {
    return <QueryState isLoading={!thread.error} error={thread.error} onRetry={thread.retry} />;
  }
  return <Messages id={thread.id} mode={mode} />;
}

function Messages({ id, mode }: { id: string; mode: ChatMode }) {
  const me = useGetMeQuery().data?.data.id;
  const dispatch = useAppDispatch();
  const [focused, setFocused] = useState(true);
    const [older, setOlder] = useState<ChatMessage[]>([]);
  const [olderHasMore, setOlderHasMore] = useState<boolean | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const stick = useRef(true);
  const markedFor = useRef<string | undefined>(undefined);

  const [fetchOlder] = useLazyGetConversationMessagesQuery();
  const [sendMessage] = useSendConversationMessageMutation();
  const [aiReply] = useAiReplyMutation();
  const [handoff, handoffState] = useHandoffConversationMutation();
  const [markRead] = useMarkConversationReadMutation();
  const [upload] = useUploadFilesMutation();

  const conversation = useGetConversationMessagesQuery({ id }, { refetchOnMountOrArgChange: true });
  const handledBy = conversation.data?.meta?.conversation?.handledBy;
  const aiActive = mode === "assistant" && handledBy === "AI";
  const humanNow = mode !== "assistant" || handledBy === "HUMAN";
  const newest = conversation.data?.data;
  const hasMore = olderHasMore ?? conversation.data?.meta?.hasMore ?? false;

  const refetch = conversation.refetch;
  const loaded = conversation.isSuccess;
  // live: join the conversation room while this human thread is in front
  useConversationRoom(id, focused && humanNow, {
    onMessage: (m) => {
      // our own message is added by the send response; skip the echo while that is in flight (no duplicate bubble)
      if (pending !== null && senderIdOf(m) === me) return;
      prependTo(id)(dispatch, [m]);
    },
    onRead: (userId) => {
      const mark = (list: ChatMessage[]) => list.map((m) => (m.readBy?.includes(userId) ? m : { ...m, readBy: [...(m.readBy ?? []), userId] }));
      dispatch(
        supportApi.util.updateQueryData("getConversationMessages", { id }, (draft) => {
          draft.data = mark(draft.data);
        }),
      );
      setOlder(mark);
    },
    onFirstJoin: () => refetch(),
  });

  // oldest first for display
  const messages = useMemo(() => {
    const seen = new Set<string>();
    const merged = [...(newest ?? []), ...older].filter((m) => {
      if (seen.has(m._id)) return false;
      seen.add(m._id);
      return true;
    });
    return merged.reverse();
  }, [newest, older]);

  // refresh when the screen comes back to the front
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      if (firstFocus.current) firstFocus.current = false;
      else if (loaded) refetch();
      return () => setFocused(false);
    }, [loaded, refetch]),
  );

  // mark what the customer has seen as read (once per newest message)
  const topId = newest?.[0]?._id;
  useEffect(() => {
    if (!me || !newest || !topId || markedFor.current === topId) return;
    markedFor.current = topId;
    if (newest.some((m) => m.source === "HUMAN" && senderIdOf(m) !== me && !(m.readBy ?? []).includes(me))) {
      markRead({ id });
    }
  }, [me, newest, topId, id, markRead]);

  const loadOlder = async () => {
    const oldest = messages[0];
    if (!oldest || loadingOlder) return;
    setLoadingOlder(true);
    stick.current = false;
    try {
      const res = await fetchOlder({ id, before: oldest.createdAt }).unwrap();
      setOlder((prev) => [...prev, ...res.data]);
      setOlderHasMore(res.meta?.hasMore ?? false);
    } catch (e) {
      errorMsg("Could not load older messages", getErrorMessage(e));
    } finally {
      setLoadingOlder(false);
    }
  };

  const pickPhotos = async () => {
    const slots = MAX_FILES_PER_UPLOAD - photos.length;
    if (slots <= 0) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: slots,
        quality: 0.8,
      });
      if (result.canceled) return;
      setPhotos((p) => [...p, ...result.assets.slice(0, slots).map((a) => a.uri)]);
    } catch {
      errorMsg("Error", "Could not open the gallery. Please try again.");
    }
  };

  const sendHuman = async (text: string, files: string[]) => {
    const attachments = files.length ? await uploadImages(upload, files, "chat") : undefined;
    await sendMessage({ id, text, attachments }).unwrap();
  };

  const send = async () => {
    const text = draft.trim();
    if (!text || pending !== null) return;
    const files = photos;
    setPending(text);
    setDraft("");
    setPhotos([]);
    stick.current = true;
    try {
      if (aiActive) {
        setTyping(true);
        try {
          await aiReply({ id, text }).unwrap();
        } catch (e) {
          const status = getErrorStatus(e);
          // 503: the server has no AI key -> hand over to the office; 409: the thread is already with a human
          if (status !== 503 && status !== 409) throw e;
          if (status === 503) {
            await handoff({ id }).unwrap();
            successMsg("Connecting you to our support team");
          }
          await sendHuman(text, []);
          refetch();
        }
      } else {
        await sendHuman(text, files);
      }
    } catch (e) {
      setDraft(text);
      setPhotos(files);
      errorMsg("Message not sent", getErrorMessage(e));
    } finally {
      setPending(null);
      setTyping(false);
    }
  };

  const talkToHuman = async () => {
    try {
      await handoff({ id }).unwrap();
      successMsg("Our support team will reply here");
      refetch();
    } catch (e) {
      errorMsg("Could not contact the team", getErrorMessage(e));
    }
  };

  const showEmpty = conversation.isSuccess && messages.length === 0 && pending === null;
  const showState = conversation.isLoading || (!newest && !!conversation.error) || showEmpty;

  return (
    <KeyboardAvoidingView style={tw`flex-1`} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {aiActive ? (
        <View style={tw`px-4 pb-2 items-end`}>
          <Pressable
            onPress={talkToHuman}
            disabled={handoffState.isLoading}
            style={tw`h-8 px-3 rounded-full border border-primary flex-row items-center`}
          >
            <FlutterIcon name="headset_mic_outlined" size={16} color={colors.primary} />
            <AppText weight="bold" cls="ml-1.5 text-xs text-primary">
              {handoffState.isLoading ? "Please wait..." : "Talk to a human"}
            </AppText>
          </Pressable>
        </View>
      ) : null}
      <View style={tw`h-px bg-line`} />

      {showState ? (
        <QueryState
          isLoading={conversation.isLoading}
          error={newest ? undefined : conversation.error}
          onRetry={refetch}
          isEmpty={showEmpty}
          emptyText={EMPTY[mode]}
        />
      ) : (
        <FlatList
          ref={listRef}
          style={tw`flex-1`}
          contentContainerStyle={tw`pt-2 px-4 pb-3`}
          data={messages}
          keyExtractor={(m) => m._id}
          refreshControl={
            <RefreshControl
              refreshing={conversation.isFetching && pending === null}
              onRefresh={() => refetch()}
              tintColor={colors.primary}
            />
          }
          onContentSizeChange={() => stick.current && listRef.current?.scrollToEnd({ animated: false })}
          onScroll={(e) => {
            const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
            stick.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 80;
          }}
          scrollEventThrottle={100}
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          ListHeaderComponent={
            hasMore ? (
              <Pressable onPress={loadOlder} disabled={loadingOlder} style={tw`py-2 items-center`}>
                {loadingOlder ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <AppText weight="semibold" cls="text-xs text-primary">
                    Load older messages
                  </AppText>
                )}
              </Pressable>
            ) : null
          }
          renderItem={({ item, index }) => {
            const prev = messages[index - 1];
            const sep = !prev || dayKey(prev.createdAt) !== dayKey(item.createdAt);
            return (
              <Fragment>
                {sep ? <DateSeparator label={dayLabel(item.createdAt)} /> : null}
                {item.source === "SYSTEM" ? (
                  <SystemNote text="This chat was handed over to our support team." />
                ) : (
                  <MessageBubble msg={item} isMe={item.source === "HUMAN" && !!me && senderIdOf(item) === me} />
                )}
              </Fragment>
            );
          }}
          ListFooterComponent={
            <>
              {pending !== null ? <MessageBubble pendingText={pending} isMe /> : null}
              {typing ? (
                <View style={tw`pb-[14px] items-start`}>
                  <AppText weight="medium" cls="text-xs text-muted">
                    Assistant is typing...
                  </AppText>
                </View>
              ) : null}
            </>
          }
        />
      )}

      <View style={tw`border-t border-line px-4 pt-3 pb-4`}>
        <View
          style={[
            tw`p-3 bg-white rounded-3xl border border-line`,
            { shadowColor: "#101828", shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
          ]}
        >
          {photos.length ? (
            <View style={tw`flex-row flex-wrap mb-2`}>
              {photos.map((uri) => (
                <View key={uri} style={tw`mr-2 mb-1`}>
                  <Image source={{ uri }} style={tw`w-14 h-14 rounded-lg bg-line`} contentFit="cover" />
                  <Pressable
                    onPress={() => setPhotos((p) => p.filter((x) => x !== uri))}
                    hitSlop={6}
                    style={tw`absolute -top-1 -right-1 w-5 h-5 rounded-full bg-ink items-center justify-center`}
                  >
                    <FlutterIcon name="close" size={12} color="#FFFFFF" />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
          <View style={tw`flex-row items-start`}>
            {!aiActive ? (
              <>
                <Pressable onPress={pickPhotos} hitSlop={6} style={tw`pt-0.5`}>
                  <SvgIcon source={ImagesLink.attachIcon} size={24} />
                </Pressable>
                <View style={tw`w-[6px]`} />
              </>
            ) : null}
            <TextInput
              value={draft}
              onChangeText={setDraft}
              multiline
              maxLength={aiActive ? 3000 : 8000}
              placeholder="Send a message..."
              placeholderTextColor={colors.muted}
              textAlignVertical="top"
              style={[
                FLUTTER_INPUT_ML,
                tw`flex-1 p-0 pt-[3px] text-sm text-ink min-h-[45px] max-h-[87px]`,
                { fontFamily: fontFamily(draft ? "medium" : "regular"), lineHeight: 21 },
              ]}
            />
          </View>
          <View style={tw`h-2`} />
          <View style={tw`items-end`}>
            <Pressable onPress={send} disabled={pending !== null} style={{ opacity: pending !== null || !draft.trim() ? 0.6 : 1 }}>
              <GradientView {...BUBBLE_GRADIENT} cls="h-[38px] px-4 rounded-[18px] flex-row items-center">
                <AppText weight="bold" cls="text-sm text-white">
                  Send
                </AppText>
                <View style={tw`w-[6px]`} />
                <SvgIcon source={ImagesLink.sendIcon} height={20} width={20} />
              </GradientView>
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
