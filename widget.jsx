import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import css from "./widget.css";

const endpoint = new URL("./chat", document.currentScript.src);
const EDGE = 12;
const GAP = 8;
const POSITION_KEY = "portfolio-chat-position";
const arrows = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] };

function clamp(value, max) {
  return Math.max(EDGE, Math.min(value, max));
}

function savedPosition() {
  try {
    const position = JSON.parse(localStorage.getItem(POSITION_KEY));
    if (Number.isFinite(position?.x) && Number.isFinite(position?.y)) return position;
  } catch {
    // Storage is optional when the portfolio restricts browser storage.
  }
  return null;
}

function Chat() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState([]);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [position, setPosition] = useState(savedPosition);
  const widget = useRef(null);
  const panel = useRef(null);
  const drag = useRef(null);
  const dragged = useRef(false);
  const input = useRef(null);
  const toggle = useRef(null);
  const log = useRef(null);

  function move(x, y) {
    const { width, height } = widget.current.getBoundingClientRect();
    const viewport = document.documentElement;
    setPosition({
      x: clamp(x, viewport.clientWidth - width - EDGE),
      y: clamp(y, viewport.clientHeight - height - EDGE),
    });
  }

  function placePanel() {
    if (!panel.current) return;
    const { left, right, top, bottom } = widget.current.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const width = panel.current.offsetWidth;
    const above = top - EDGE - GAP;
    const below = clientHeight - bottom - EDGE - GAP;
    const placeAbove = above >= below;
    const panelLeft = clamp(right - width, clientWidth - width - EDGE);
    panel.current.dataset.side = placeAbove ? "above" : "below";
    panel.current.style.left = `${panelLeft - left}px`;
    panel.current.style.maxHeight = `${Math.max(0, placeAbove ? above : below)}px`;
  }

  useLayoutEffect(placePanel, [open, position]);
  useLayoutEffect(() => {
    function resize() {
      if (widget.current.style.left) {
        const { left, top } = widget.current.getBoundingClientRect();
        move(left, top);
      }
      placePanel();
    }
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    if (!position) return;
    const save = window.setTimeout(() => {
      try {
        localStorage.setItem(POSITION_KEY, JSON.stringify(position));
      } catch {
        // Dragging still works without browser storage.
      }
    }, 150);
    return () => window.clearTimeout(save);
  }, [position]);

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

  function toggleChat() {
    if (open) close();
    else setOpen(true);
  }

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0 || event.target.closest(".close")) return;
    const { left, top } = widget.current.getBoundingClientRect();
    drag.current = { id: event.pointerId, left, top, x: event.clientX, y: event.clientY };
    dragged.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function updateDrag(event) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!dragged.current && Math.hypot(dx, dy) < 5) return;
    dragged.current = true;
    move(start.left + dx, start.top + dy);
  }

  function endDrag(event) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    if (event.type === "pointerup" && event.pointerType === "touch" &&
        event.currentTarget === toggle.current && !dragged.current) {
      // Some touch browsers suppress the click immediately after a drag.
      dragged.current = true;
      toggleChat();
    }
  }

  function moveWithKeys(event) {
    if (!Object.hasOwn(arrows, event.key)) return;
    event.preventDefault();
    const [dx, dy] = arrows[event.key];
    const { left, top } = widget.current.getBoundingClientRect();
    move(left + dx, top + dy);
  }

  const dragHandlers = {
    onPointerDown: startDrag,
    onPointerMove: updateDrag,
    onPointerUp: endDrag,
    onLostPointerCapture: endDrag,
  };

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

  return <div className="chat-widget" ref={widget}
    style={position ? { left: position.x, top: position.y, right: "auto", bottom: "auto" } : undefined}>
    {open && <section ref={panel} aria-labelledby="chat-title" onKeyDown={(event) => {
      if (event.key === "Escape") close();
    }} id="chat-panel">
      <header {...dragHandlers}>
        <button type="button" className="grip" aria-label="Move chat with arrow keys"
          title="Drag to move chat" onKeyDown={moveWithKeys}>⠿</button>
        <h2 id="chat-title">Ikram’s assistant</h2>
        <button type="button" className="close" aria-label="Close chat" onClick={close}>×</button>
      </header>
      <div role="log" aria-label="Conversation" ref={log}>
        <p className="assistant">Hi! I’m Ikram Ullah’s assistant. Ask me about his experience, skills, or projects.</p>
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
      {...dragHandlers} onKeyDown={moveWithKeys}
      aria-controls={open ? "chat-panel" : undefined}
      onClick={(event) => {
        if (dragged.current && event.detail !== 0) return;
        toggleChat();
      }}><span aria-hidden="true">⠿</span>{open ? "Hide chat" : "Chat"}</button>
  </div>;
}

if (!document.getElementById("portfolio-chat-widget")) {
  const host = document.createElement("div");
  host.id = "portfolio-chat-widget";
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = css;
  const mount = document.createElement("div");
  shadow.append(style, mount);
  document.body.append(host);
  createRoot(mount).render(<Chat />);
}
