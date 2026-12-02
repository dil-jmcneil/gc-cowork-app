import { Box, Stack, Typography } from "@mui/material";
import { useEffect } from "react";
import { useNavigate } from "react-router";

import type { A2uiActionEvent } from "@/chat/a2ui";
import { useChatMessagesStore } from "@/chat/chatMessagesStore";
import { createTextMessage } from "@/chat/chatMessageUtils";
import { useChatStore } from "@/chat/chatStore";
import type { CannedReply, ChatMessage } from "@/chat/chatTypes";
import { PrototypeChatThread, type SurfaceActionResult } from "@/components/chat/PrototypeChatThread";
import { DemoSettingsFab } from "@/components/demo/DemoSettingsFab";
import { COMPANY } from "@/company/company";
import { SPACE } from "@/lib/layout";
import { onboardingStep, welcomeParts } from "@/onboarding/onboardingScript";

export const ONBOARDING_CHAT_TITLE = "Getting started";

/** Longest we wait for Cowork's last reply before moving on. */
const NAVIGATE_TIMEOUT_MS = 4000;

function messageFromReply(reply: CannedReply, chatId: string): ChatMessage {
  if (typeof reply === "string") return createTextMessage("assistant", reply, chatId);
  const message = createTextMessage("assistant", reply.text, chatId);
  return { ...message, parts: [...message.parts, ...(reply.parts ?? [])] };
}

/** Reuse the Getting started chat or create it, and seed the welcome only when it has no messages. */
function ensureOnboardingChat(): void {
  const chats = useChatStore.getState();
  let chat = chats.chats.find((c) => c.title === ONBOARDING_CHAT_TITLE);
  if (!chat) {
    chat = chats.createChat();
    // Mark it initialized so opening it from History doesn't add the generic welcome.
    chats.updateChat(chat.id, { title: ONBOARDING_CHAT_TITLE, preview: ONBOARDING_CHAT_TITLE, threadInitialized: true });
  }
  const messages = useChatMessagesStore.getState();
  if ((messages.messagesByChatId[chat.id] ?? []).length === 0) {
    messages.setMessages(
      chat.id,
      welcomeParts(COMPANY).map((reply) => messageFromReply(reply, chat.id)),
    );
  }
}

/** Run `go` once Cowork's reply has finished streaming (or after a short timeout). */
function afterReply(chatId: string, go: () => void): void {
  let started = false;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    unsubscribe();
    clearTimeout(timer);
    go();
  };
  const unsubscribe = useChatMessagesStore.subscribe((state) => {
    const streaming = Boolean(state.streamingChatIds[chatId]);
    if (streaming) started = true;
    else if (started) finish();
  });
  const timer = setTimeout(finish, NAVIGATE_TIMEOUT_MS);
}

/** First-run onboarding: a full-page chat with Cowork, no side nav. */
export default function OnboardingPage() {
  const navigate = useNavigate();
  const chatId = useChatStore((s) => s.chats.find((c) => c.title === ONBOARDING_CHAT_TITLE)?.id);

  useEffect(() => ensureOnboardingChat(), []);

  const onSurfaceAction = (event: A2uiActionEvent): SurfaceActionResult | undefined => {
    const result = onboardingStep(event, new Date());
    if (!result) return undefined;
    if (result.navigate && chatId) {
      const target = result.navigate;
      // Wait a tick so the thread has posted your message and started Cowork's reply.
      setTimeout(() => afterReply(chatId, () => navigate(target)), 0);
    }
    return { userText: result.userText, reply: result.reply };
  };

  return (
    <Box
      sx={({ tokens }) => ({
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        backgroundColor: tokens.semantic.color.surface.subtle.value,
      })}
    >
      <Stack
        direction="row"
        alignItems="center"
        gap={SPACE.item}
        sx={{ flexShrink: 0, px: SPACE.section, py: SPACE.group }}
      >
        <Box component="img" src={COMPANY.logo} alt="" sx={{ width: 24, height: 24, borderRadius: 0.5 }} />
        <Typography
          variant="body1"
          sx={({ tokens }) => ({
            fontWeight: tokens.semantic.fontWeight.emphasis.value,
            color: tokens.semantic.color.type.default.value,
          })}
        >
          {COMPANY.name}
        </Typography>
      </Stack>
      <Box sx={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
        {chatId ? (
          <PrototypeChatThread
            chatId={chatId}
            hideMessageFooter
            onUserMessage={() => "Use the card above to keep going."}
            onSurfaceAction={onSurfaceAction}
          />
        ) : null}
      </Box>
      <DemoSettingsFab />
    </Box>
  );
}
