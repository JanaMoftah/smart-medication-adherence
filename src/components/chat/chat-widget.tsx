"use client";

import React, { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { useAuth } from "@/lib/firebase/auth-context";
import { getClientAuthHeaders } from "@/lib/firebase/auth-headers";
import { useLanguage } from "@/lib/i18n/language-context";

type Message = { role: "user" | "model"; text: string };

// Kept in memory only, so the chat survives page changes but not a reload.
// Tied to one user so another account never sees it.
let cache: { uid: string; messages: Message[] } = { uid: "", messages: [] };

export function ChatWidget() {
  const { language, isRTL } = useLanguage();
  const { profile } = useAuth();
  const uid = profile?.uid ?? "";
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>(() => (cache.uid === uid ? cache.messages : []));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const ar = language === "ar";

  useEffect(() => {
    cache = { uid, messages };
  }, [uid, messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages, loading, open]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    const next: Message[] = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const headers = await getClientAuthHeaders({ "Content-Type": "application/json" });
      // Keep the last 19 turns so the history always starts with a user message
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({ lang: language, messages: next.slice(-19) }),
      });
      if (!res.ok) throw new Error("chat failed");
      const data = await res.json();
      setMessages([...next, { role: "model", text: data.reply }]);
    } catch {
      setMessages(messages);
      setInput(text);
      setError(ar ? "تعذر الحصول على رد. حاول مرة أخرى." : "Could not get a reply. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 end-4 z-40" dir={isRTL ? "rtl" : "ltr"}>
      {open && (
        <div
          role="dialog"
          aria-label={ar ? "المساعد" : "Assistant"}
          className="mb-3 flex h-[28rem] max-h-[70vh] w-[22rem] max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-slate-300 bg-surface-canvas text-label-primary shadow-xl"
        >
          <p className="border-b border-slate-300 p-3 text-xs">
            {ar
              ? "مساعد تثقيفي ولا يغني عن الطبيب. لا تكتب بيانات شخصية حساسة."
              : "Educational assistant, not a doctor. Do not enter sensitive personal data."}
          </p>
          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm" aria-live="polite">
            {messages.map((m, i) => (
              <div
                key={i}
                dir="auto"
                className={`whitespace-pre-wrap rounded-xl p-2 ${m.role === "user" ? "ms-8 bg-blue-600 text-white" : "me-8 border border-slate-300"}`}
              >
                {m.text}
              </div>
            ))}
            {loading && <div>…</div>}
            {error && <div role="alert" className="text-red-600">{error}</div>}
            <div ref={endRef} />
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-slate-300 p-2">
            <input
              dir="auto"
              value={input}
              maxLength={1000}
              onChange={(e) => setInput(e.target.value)}
              placeholder={ar ? "اكتب سؤالك" : "Type your question"}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm"
            />
            <button type="submit" disabled={loading} aria-label={ar ? "إرسال" : "Send"} className="rounded-lg bg-blue-600 p-2 text-white disabled:opacity-50">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={ar ? "فتح أو إغلاق المساعد" : "Toggle assistant"}
        aria-expanded={open}
        className="ms-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
