import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import css from "./widget.css";

const endpoint = new URL("./chat", document.currentScript.src);

function Chat() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState([]);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const input = useRef(null);
  const toggle = useRef(null);
  const log = useRef(null);

  useEffect(() => {
    if (open) input.current.focus();
  }, [open]);

  useEffect(() => {
    if (open) log.current.scrollTop = log.current.scrollHeight;
  }, [open, turns, pending]);

  function close() {
    setOpen(false);
    toggle.current.focus();
  }

  async function submit(event) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || pending) return;
    setDraft("");
    setError("");
    setPending(question);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history: turns.slice(-4) }),
      });
      if (response.status === 429) {
        throw new Error("Chat is busy. Try again in a minute.");
      }
      if (response.status === 503) {
        throw new Error("Chat is temporarily unavailable.");
      }
      if (!response.ok) throw new Error();
      const { answer } = await response.json();
      setTurns((previous) => [...previous, { question, answer }]);
    } catch (failure) {
      setError(failure.message || "Couldn't send your question. Try again.");
      setDraft((current) => current || question);
    } finally {
      setPending("");
    }
  }

  return <>
    {open && <section aria-labelledby="chat-title" onKeyDown={(event) => {
      if (event.key === "Escape") close();
    }} id="chat-panel">
      <header>
        <h2 id="chat-title">Portfolio chat</h2>
        <button type="button" aria-label="Close chat" onClick={close}>×</button>
      </header>
      <div role="log" aria-label="Conversation" ref={log}>
        <p className="assistant">Hi! Ask me about my experience, skills, or projects.</p>
        {turns.map(({ question, answer }, index) => <React.Fragment key={index}>
          <p className="visitor">{question}</p>
          <p className="assistant">{answer}</p>
        </React.Fragment>)}
        {pending && <><p className="visitor">{pending}</p><p className="assistant">Thinking…</p></>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <form onSubmit={submit}>
        <input ref={input} aria-label="Your question" placeholder="Ask a question…" maxLength={500}
          value={draft} onChange={(event) => setDraft(event.target.value)} required />
        <button type="submit" disabled={Boolean(pending)}>Send</button>
      </form>
    </section>}
    <button ref={toggle} className="fab" type="button" aria-expanded={open}
      aria-controls={open ? "chat-panel" : undefined}
      onClick={open ? close : () => setOpen(true)}>{open ? "Hide chat" : "Chat"}</button>
  </>;
}

const host = document.createElement("div");
const shadow = host.attachShadow({ mode: "open" });
const style = document.createElement("style");
style.textContent = css;
const mount = document.createElement("div");
shadow.append(style, mount);
document.body.append(host);
createRoot(mount).render(<Chat />);
