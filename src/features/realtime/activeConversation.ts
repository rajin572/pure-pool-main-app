let active: string | null = null;

/** The conversation whose chat screen is open (set by useConversationRoom), so its notifications are not toasted. */
export const setActiveConversation = (id: string | null) => {
  active = id;
};
export const activeConversationId = () => active;
