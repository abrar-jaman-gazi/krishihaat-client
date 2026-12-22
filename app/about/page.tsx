
"use client";

import Link from "next/link";
import {
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type ChatRole = "user" | "model";

type Message = {
  role: ChatRole;
  text: string;
};

const API_ROOT = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const CHAT_ENDPOINT = API_ROOT.endsWith("/api")
  ? `${API_ROOT}/ai/chat`
  : `${API_ROOT}/api/ai/chat`;

const suggestions = [
  "What harvest batches are currently available?",
  "How do I pre-order crops on KrishiHaat?",
  "How does payment and order tracking work?",
  "How can I become a verified farmer?",
];

export default function AiAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);

  const canSend = useMemo(
    () => draft.trim().length > 0 && !busy,
    [draft, busy]
  );

  // Automatically scroll to the latest message.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, busy]);

  async function sendMessage(value?: string) {
    const message = (value ?? draft).trim();

    if (!message || busy) return;

    if (message.length > 2000) {
      setError("Please keep your message under 2,000 characters.");
      return;
    }

    setError("");
    setDraft("");
    setBusy(true);

    const previousMessages = messages.slice(-10);

    const nextMessages: Message[] = [
      ...messages,
      { role: "user", text: message },
    ];

    setMessages(nextMessages);

    try {
      const response = await fetch(CHAT_ENDPOINT, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          history: previousMessages,
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (response.status === 401) {
        throw new Error(
          "Please log in to use the KrishiHaat AI Assistant."
        );
      }

      if (!response.ok || payload?.success === false) {
        throw new Error(
          payload?.message ||
            payload?.error?.message ||
            "The assistant could not reply. Please try again."
        );
      }

      const answer =
        payload?.data?.answer ??
        payload?.answer ??
        payload?.data?.data?.answer;

      if (typeof answer !== "string" || !answer.trim()) {
        throw new Error(
          "The assistant returned an empty response. Please try again."
        );
      }

      setMessages((current) => [
        ...current,
        {
          role: "model",
          text: answer.trim(),
        },
      ]);
    } catch (err) {
      setMessages((current) =>
        current.filter(
          (item, index) =>
            !(
              index === current.length - 1 &&
              item.role === "user" &&
              item.text === message
            )
        )
      );

      setDraft(message);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  function startNewChat() {
    if (busy) return;

    setMessages([]);
    setDraft("");
    setError("");
  }

  return (
    <main className="min-h-screen bg-[#f6f8f2] text-[#1c2d21]">
      {/* Main AI Assistant Layout */}
      {/* Global Navbar is already provided by app/layout.tsx */}

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-12">
        {/* Left Information Panel */}
        <aside className="space-y-6">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#e7f2e3] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#39733b]">
              <span className="h-2 w-2 rounded-full bg-[#55a34c]" />
              KrishiHaat AI
            </div>

            <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">
              Your farming &
              <br />
              <span className="text-[#4d8b45]">
                harvest guide.
              </span>
            </h1>

            <p className="mt-4 max-w-md leading-7 text-[#657366]">
              Ask about available harvests, crops, pre-orders,
              payments, and how KrishiHaat works. Answers about
              availability use current platform data.
            </p>
          </div>

          {/* Assistant Information Card */}
          <div className="rounded-3xl border border-[#e1e9dc] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#edf5e9] text-2xl">
                🌱
              </div>

              <div>
                <h2 className="font-bold">
                  Ask me anything
                </h2>

                <p className="text-xs text-[#7a8778]">
                  Simple, practical answers
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-[#657366]">
              I can help explain the platform and share information
              about open harvest batches. I cannot place orders,
              change account details, or confirm a payment for you.
            </p>
          </div>

          {/* Suggested Questions */}
          <div>
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#829080]">
              Try asking
            </h2>

            <div className="grid gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={busy}
                  onClick={() => void sendMessage(suggestion)}
                  className="group flex items-center justify-between rounded-2xl border border-[#e1e9dc] bg-white px-4 py-3 text-left text-sm font-medium text-[#455647] transition hover:border-[#9fbd96] hover:bg-[#fafff7] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>{suggestion}</span>

                  <span className="ml-3 text-[#6b9a60] transition group-hover:translate-x-1">
                    ↗
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Return to Harvests */}
          <Link
            href="/batches"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#397b3e] transition hover:text-[#245b2b]"
          >
            Explore available harvests
            <span aria-hidden="true">→</span>
          </Link>
        </aside>

        {/* Chat Interface */}
        <section className="flex min-h-[650px] flex-col overflow-hidden rounded-[2rem] border border-[#e1e9dc] bg-white shadow-[0_20px_60px_rgba(34,65,35,0.08)]">
          {/* Chat Header */}
          <div className="flex items-center justify-between border-b border-[#edf1e9] px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="relative grid h-11 w-11 place-items-center rounded-2xl bg-[#eaf4e6] text-2xl">
                🤖

                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#58a64f]" />
              </div>

              <div>
                <h2 className="font-bold">
                  KrishiHaat Assistant
                </h2>

                <p className="text-xs text-[#7b887a]">
                  Powered by Google Gemini
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={startNewChat}
              disabled={busy || messages.length === 0}
              className="rounded-full px-3 py-2 text-xs font-bold text-[#57844e] transition hover:bg-[#f1f7ee] disabled:cursor-not-allowed disabled:opacity-40"
            >
              + New chat
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            role="log"
            aria-label="Conversation with KrishiHaat AI"
            aria-live="polite"
            aria-relevant="additions"
            className="flex-1 space-y-5 overflow-y-auto bg-[#fcfdfb] px-4 py-6 sm:px-6"
          >
            {messages.length === 0 ? (
              <div className="flex min-h-[440px] flex-col items-center justify-center px-4 text-center">
                <div className="mb-5 grid h-20 w-20 place-items-center rounded-[2rem] bg-[#edf5e9] text-4xl">
                  🌾
                </div>

                <h3 className="text-xl font-extrabold">
                  Hello! How can I help?
                </h3>

                <p className="mt-2 max-w-sm text-sm leading-6 text-[#7a8778]">
                  Ask a question or choose one of the suggestions
                  to get started.
                </p>
              </div>
            ) : (
              messages.map((item, index) => (
                <div
                  key={`${index}-${item.role}`}
                  className={`flex ${
                    item.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-7 shadow-sm sm:max-w-[80%] ${
                      item.role === "user"
                        ? "rounded-br-md bg-[#397b3e] text-white"
                        : "rounded-bl-md border border-[#e8eee4] bg-white text-[#354638]"
                    }`}
                  >
                    {item.role === "model" && (
                      <div className="mb-1 text-[10px] font-extrabold uppercase tracking-widest text-[#6c9b61]">
                        KrishiHaat AI
                      </div>
                    )}

                    <p className="whitespace-pre-wrap break-words">
                      {item.text}
                    </p>
                  </div>
                </div>
              ))
            )}

            {/* Loading Indicator */}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-3xl rounded-bl-md border border-[#e8eee4] bg-white px-4 py-3 text-sm text-[#748273] shadow-sm">
                  <span className="mr-2 inline-block h-2 w-2 animate-bounce rounded-full bg-[#78a66d]" />

                  Thinking...
                </div>
              </div>
            )}
          </div>

          {/* Message Input */}
          <div className="border-t border-[#edf1e9] bg-white p-4 sm:p-5">
            {/* Error Message */}
            {error && (
              <div
                role="alert"
                className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                <span>{error}</span>

                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                  className="font-bold"
                >
                  ×
                </button>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-2 rounded-2xl border border-[#dfe8da] bg-[#fbfdf9] p-2 transition focus-within:border-[#8eb384] focus-within:ring-4 focus-within:ring-[#eaf3e6]"
            >
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey
                  ) {
                    event.preventDefault();
                    void sendMessage();
                  }
                }}
                maxLength={2000}
                rows={2}
                placeholder="Ask about crops, harvests, orders..."
                aria-label="Your message"
                className="max-h-36 min-h-[48px] flex-1 resize-y bg-transparent px-3 py-2 text-sm leading-6 text-[#26372a] outline-none placeholder:text-[#9aa698]"
              />

              <button
                type="submit"
                disabled={!canSend}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#397b3e] text-xl font-bold text-white transition hover:bg-[#2d6833] disabled:cursor-not-allowed disabled:bg-[#b7c8b3]"
                aria-label="Send message"
              >
                ➤
              </button>
            </form>

            <div className="mt-2 flex justify-between px-1 text-[11px] text-[#9aa698]">
              <span>
                AI can make mistakes. Check important information.
              </span>

              <span>{draft.length}/2000</span>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
