(() => {
  "use strict";
  if (window.__DK7_AI_WIDGET__) return;
  window.__DK7_AI_WIDGET__ = true;
  const API = "https://dk7-portfolio-ai.dropping-ai.workers.dev/chat";
  const history = [];
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = "/assets/dk7-ai.css?v=1";
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "dk7-ai-root";
  const anchor = document.createElement("span");
  anchor.id = "dk7-ai";
  anchor.setAttribute("aria-hidden", "true");
  root.appendChild(anchor);
  root.innerHTML = `
    <button class="dk7-ai-launcher" type="button" aria-label="Chat with Dilshan" aria-expanded="false">
      <span class="dk7-ai-launcher-spark">✦</span><span class="dk7-ai-launcher-label">Ask Dilshan</span><span class="dk7-ai-launcher-dot"></span>
    </button>
    <section class="dk7-ai-panel" aria-label="Dilshan chat" aria-hidden="true">
      <header class="dk7-ai-head">
        <div class="dk7-ai-avatar">✦</div><div class="dk7-ai-head-copy"><strong>Dilshan</strong><small>Portfolio RAG · aapke saath</small></div>
        <button class="dk7-ai-close" type="button" aria-label="Close chat">×</button>
      </header>
      <div class="dk7-ai-intro"><span class="dk7-ai-kicker">WELCOME TO MY WORLD</span><h2>Hii, main Dilshan hoon</h2><p>Tum meri kaam, projects, prices ya build ke baare mein poochho — main yahin hoon.</p></div>
      <div class="dk7-ai-suggestions"><button type="button">Who are you?</button><button type="button">Show me your projects</button><button type="button">What can you build?</button></div>
      <div class="dk7-ai-messages" aria-live="polite" aria-label="Conversation"></div>
      <form class="dk7-ai-form"><label class="dk7-ai-sr" for="dk7-ai-input">Your message</label><textarea id="dk7-ai-input" rows="1" maxlength="1200" placeholder="Meri baat mein poochho..." required></textarea><button type="submit" aria-label="Send message">↗</button></form>
      <div class="dk7-ai-foot">Answers grounded in public portfolio. Important details ke liye linked site check karo.</div>
    </section>`;
  document.body.appendChild(root);

  const launcher = root.querySelector(".dk7-ai-launcher");
  const panel = root.querySelector(".dk7-ai-panel");
  const close = root.querySelector(".dk7-ai-close");
  const form = root.querySelector(".dk7-ai-form");
  const input = root.querySelector("#dk7-ai-input");
  const messages = root.querySelector(".dk7-ai-messages");
  const suggestions = root.querySelector(".dk7-ai-suggestions");
  let busy = false;

  function openChat() {
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    launcher.setAttribute("aria-expanded", "true");
    launcher.classList.add("is-hidden");
    setTimeout(() => input.focus(), 180);
  }
  function closeChat() {
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    launcher.setAttribute("aria-expanded", "false");
    launcher.classList.remove("is-hidden");
  }
  launcher.addEventListener("click", openChat);
  close.addEventListener("click", closeChat);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && panel.classList.contains("is-open")) closeChat(); });
  function openFromHash() { if (window.location.hash === "#dk7-ai") openChat(); }
  window.addEventListener("hashchange", openFromHash);
  if (window.location.hash === "#dk7-ai") openFromHash();

  function addMessage(role, text, project) {
    const row = document.createElement("div");
    row.className = "dk7-ai-message " + (role === "user" ? "is-user" : "is-assistant");
    const bubble = document.createElement("div");
    bubble.className = "dk7-ai-bubble";
    const safe = String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    bubble.innerHTML = safe.replace(/(https:\/\/[^\s<]+)/g, url => {
      const clean = url.replace(/[),.]+$/, "");
      return '<a href="' + clean + '" target="_blank" rel="noopener noreferrer">' + clean + '</a>' + url.slice(clean.length);
    }).replace(/\n/g, "<br>");
    row.appendChild(bubble);
    if (project && project.url) {
      const link = document.createElement("a");
      link.className = "dk7-ai-project-link";
      link.href = project.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open " + project.name + " ↗";
      row.appendChild(link);
    }
    messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;
  }
  function showTyping() {
    const row = document.createElement("div");
    row.className = "dk7-ai-message is-assistant dk7-ai-typing";
    row.innerHTML = '<div class="dk7-ai-bubble"><i></i><i></i><i></i></div>';
    messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;
    return row;
  }
  async function send(text) {
    const message = (text || "").trim();
    if (!message || busy) return;
    busy = true;
    suggestions.hidden = true;
    addMessage("user", message);
    history.push({ role: "user", content: message });
    input.value = "";
    input.style.height = "auto";
    form.querySelector("button").disabled = true;
    const typing = showTyping();
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history: history.slice(-6, -1) }),
        signal: AbortSignal.timeout(25000)
      });
      const data = await response.json();
      typing.remove();
      if (!response.ok) throw new Error(data.error || "Could not get a reply.");
      addMessage("assistant", data.answer, data.project);
      history.push({ role: "assistant", content: data.answer });
      if (history.length > 12) history.splice(0, history.length - 12);
    } catch (error) {
      typing.remove();
      addMessage("assistant", error.name === "TimeoutError" ? "That took too long. Please try once more." : (error.message || "DK7 AI is taking a short break. Please try again."));
    } finally {
      busy = false;
      form.querySelector("button").disabled = false;
      input.focus();
    }
  }
  form.addEventListener("submit", e => { e.preventDefault(); send(input.value); });
  input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 110) + "px"; });
  suggestions.addEventListener("click", e => { const button = e.target.closest("button"); if (button) send(button.textContent); });
  addMessage("assistant", "Hii! Main Dilshan hoon. Tum meri kaam, projects ya build ke baare mein poochho.");
})();