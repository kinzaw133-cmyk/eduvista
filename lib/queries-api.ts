"use client";

import type { ChatbotSuggestion } from "./chatbot";
import type { QueryStatus, QueryThread } from "./queries-store";

export interface QueriesPayload {
  threads: QueryThread[];
  thread?: QueryThread;
  currentUser?: { id: string; name: string; role: string };
}

export interface ChatbotPayload {
  reply?: string;
  suggestions: ChatbotSuggestion[];
  user?: { id: string; name: string; role: string };
}

async function parseResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === "string" ? data.error : "Request failed");
  }
  return data as T;
}

export async function fetchChatbotInit(): Promise<ChatbotPayload> {
  return parseResponse(await fetch("/api/chatbot", { cache: "no-store" }));
}

export async function askChatbot(message: string): Promise<ChatbotPayload> {
  return parseResponse(
    await fetch("/api/chatbot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    })
  );
}

export async function fetchQueries(): Promise<QueriesPayload> {
  return parseResponse(await fetch("/api/queries", { cache: "no-store" }));
}

export async function createQuery(input: {
  subject: string;
  category: string;
  message: string;
}): Promise<QueriesPayload> {
  return parseResponse(
    await fetch("/api/queries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", ...input }),
    })
  );
}

export async function replyQuery(threadId: string, text: string): Promise<QueriesPayload> {
  return parseResponse(
    await fetch("/api/queries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reply", threadId, text }),
    })
  );
}

export async function askBotInThread(threadId: string, prompt?: string): Promise<QueriesPayload> {
  return parseResponse(
    await fetch("/api/queries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "bot", threadId, prompt }),
    })
  );
}

export async function setQueryStatus(threadId: string, status: QueryStatus): Promise<QueriesPayload> {
  return parseResponse(
    await fetch("/api/queries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ threadId, status }),
    })
  );
}

export async function removeQuery(threadId: string): Promise<QueriesPayload> {
  return parseResponse(
    await fetch("/api/queries", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ threadId }),
    })
  );
}
