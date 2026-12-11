(() => {
  const endpoint = new URL("./chat", document.currentScript.src);
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host { position: fixed; right: 1rem; bottom: 1rem; z-index: 9999; font: 15px system-ui; }
      button { cursor: pointer; font: inherit; }
      #toggle, #send { background: #233b77; color: white; border: 0; padding: .65rem 1rem; }
      #toggle { display: block; margin-left: auto; border-radius: 999px; min-height: 44px; }
      #panel { width: min(22rem, calc(100vw - 4rem)); margin-bottom: .6rem; padding: 1rem;
        background: white; color: #111827; border: 1px solid #cbd5e1; border-radius: .75rem;
        box-shadow: 0 4px 24px #0002; }
      #panel h2 { font-size: 1rem; margin: 0 0 .7rem; }
      #answer { max-height: min(45vh, 16rem); min-height: 2.5rem; overflow: auto;
        white-space: pre-wrap; overflow-wrap: anywhere; margin: 0 0 .75rem; }
      form { display: flex; gap: .4rem; }
      input { flex: 1; min-width: 0; border: 1px solid #64748b; border-radius: .35rem;
        padding: .55rem; font: inherit; }
      #send { border-radius: .35rem; }
      #send:disabled { opacity: .65; cursor: wait; }
    </style>
    <section id="panel" aria-labelledby="heading" hidden>
      <h2 id="heading">Ask about my work</h2>
      <p id="answer" role="status"></p>
      <form>
        <input aria-label="Your question" placeholder="Ask a question…" maxlength="500" required>
        <button id="send" type="submit">Send</button>
      </form>
    </section>
    <button id="toggle" type="button" aria-controls="panel" aria-expanded="false">Chat</button>
  `;
  document.body.append(host);

  const panel = root.querySelector("#panel");
  const toggle = root.querySelector("#toggle");
  const input = root.querySelector("input");
  const answer = root.querySelector("#answer");
  const send = root.querySelector("#send");

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close chat" : "Chat";
    (open ? input : toggle).focus();
  }

  toggle.addEventListener("click", () => setOpen(panel.hidden));
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });
  root.querySelector("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || send.disabled) return;
    send.disabled = true;
    answer.textContent = "Thinking…";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      if (response.status === 503) {
        answer.textContent = "The portfolio chat is not configured yet.";
      } else if (!response.ok) {
        throw new Error("Chat request failed");
      } else {
        answer.textContent = (await response.json()).answer;
      }
    } catch {
      answer.textContent = "Couldn't get an answer. Please try again.";
    } finally {
      send.disabled = false;
    }
  });
})();
