"use client";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import api from "@/lib/api";

type Msg = { role: "user" | "model"; text: string };

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "model", text: "Hi! Main PayBuddy Assistant hoon. Paise add karne ya bhejne mein help chahiye?" },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, open]);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const next: Msg[] = [...msgs, { role: "user", text }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const r = await api.post("/ai/chat", { messages: next });
      setMsgs([...next, { role: "model", text: r.data.reply }]);
    } catch (err) {
      const m = axios.isAxiosError(err) ? err.response?.data?.message ?? "Kuch gadbad hui" : "Kuch gadbad hui";
      setMsgs([...next, { role: "model", text: m }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {open && (
        <div className="chat-panel">
          <div className="chat-head">
            <span>PayBuddy Assistant</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>✕</button>
          </div>
          <div className="chat-body">
            {msgs.map((m, i) => (
              <div key={i} className={`bubble ${m.role}`}>{m.text}</div>
            ))}
            {busy && <div className="bubble model">Soch raha hoon...</div>}
            <div ref={endRef} />
          </div>
          <div className="chat-input">
            <input
              className="input"
              placeholder="Kuch poochho..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
            />
            <button className="btn btn-primary" onClick={send} disabled={busy}>Send</button>
          </div>
        </div>
      )}
      <button className="chat-fab" onClick={() => setOpen(!open)} aria-label="Open assistant">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2z" />
        </svg>
      </button>
    </>
  );
}
