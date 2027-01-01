(function () {
  // Change this URL to your live Render/cloud URL when deploying
  const API_URL = "https://mediquick-chatbot-71ml.onrender.com/api/chat";
  const messages = [];

  const style = document.createElement("style");
  style.textContent = `
    #mq-launcher {
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #0d9488;
      color: #fff;
      border: none;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
      cursor: pointer;
      font-size: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      transition: transform 0.2s ease;
    }
    #mq-launcher:hover { transform: scale(1.06); }

    #mq-widget {
      position: fixed;
      bottom: 96px;
      right: 24px;
      width: 360px;
      max-width: calc(100vw - 32px);
      height: 500px;
      max-height: calc(100vh - 120px);
      background: #fff;
      border-radius: 14px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
      display: none;
      flex-direction: column;
      overflow: hidden;
      font-family: system-ui, -apple-system, sans-serif;
      z-index: 9999;
    }
    #mq-widget.mq-open { display: flex; }

    .mq-header {
      background: #0d9488;
      color: #fff;
      padding: 14px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .mq-header h3 { margin: 0; font-size: 1rem; }
    .mq-header p { margin: 2px 0 0; font-size: 0.75rem; opacity: 0.9; }
    .mq-close {
      background: transparent;
      border: none;
      color: #fff;
      font-size: 20px;
      cursor: pointer;
      line-height: 1;
    }

    .mq-quick {
      display: flex;
      gap: 6px;
      padding: 8px 12px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      flex-wrap: wrap;
    }
    .mq-quick button {
      background: #e6fffa;
      color: #0f766e;
      border: 1px solid #99f6e4;
      border-radius: 14px;
      padding: 4px 9px;
      font-size: 0.75rem;
      cursor: pointer;
    }
    .mq-quick button:hover { background: #ccfbf1; }

    #mq-log {
      flex: 1;
      padding: 14px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .mq-msg {
      max-width: 82%;
      padding: 9px 12px;
      border-radius: 12px;
      font-size: 0.88rem;
      line-height: 1.4;
      white-space: pre-wrap;
    }
    .mq-msg.user {
      align-self: flex-end;
      background: #0d9488;
      color: #fff;
      border-bottom-right-radius: 2px;
    }
    .mq-msg.assistant {
      align-self: flex-start;
      background: #f1f5f9;
      color: #1e293b;
      border-bottom-left-radius: 2px;
    }
    .mq-msg.error {
      align-self: center;
      background: #fee2e2;
      color: #b91c1c;
      font-size: 0.8rem;
    }

    .mq-form {
      display: flex;
      padding: 10px;
      border-top: 1px solid #e2e8f0;
      gap: 8px;
    }
    .mq-form input {
      flex: 1;
      padding: 9px 10px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.88rem;
      outline: none;
    }
    .mq-form input:focus { border-color: #0d9488; }
    .mq-form button {
      background: #0d9488;
      color: #fff;
      border: none;
      padding: 9px 14px;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
    }
    .mq-form button:disabled { opacity: 0.6; cursor: not-allowed; }
  `;
  document.head.appendChild(style);

  const launcher = document.createElement("button");
  launcher.id = "mq-launcher";
  launcher.setAttribute("aria-label", "Open chat");
  launcher.textContent = "💬";

  const widget = document.createElement("div");
  widget.id = "mq-widget";
  widget.innerHTML = `
    <div class="mq-header">
      <div>
        <h3>MediQuick Pharmacy</h3>
        <p>Customer Support</p>
      </div>
      <button class="mq-close" id="mq-close-btn" aria-label="Close chat">&times;</button>
    </div>
    <div class="mq-quick">
      <button type="button" data-q="How fast is delivery?">Delivery</button>
      <button type="button" data-q="How do I upload a prescription?">Prescriptions</button>
      <button type="button" data-q="Do you have Paracetamol in stock?">Stock</button>
    </div>
    <div id="mq-log">
      <div class="mq-msg assistant">Hello! Welcome to MediQuick Pharmacy. How can I help you today?</div>
    </div>
    <form class="mq-form" id="mq-form">
      <input type="text" id="mq-input" placeholder="Ask a question..." autocomplete="off" required />
      <button type="submit" id="mq-send">Send</button>
    </form>
  `;

  document.body.appendChild(launcher);
  document.body.appendChild(widget);

  const closeBtn = document.getElementById("mq-close-btn");
  const log = document.getElementById("mq-log");
  const form = document.getElementById("mq-form");
  const input = document.getElementById("mq-input");
  const sendBtn = document.getElementById("mq-send");

  function toggleWidget() {
    widget.classList.toggle("mq-open");
    if (widget.classList.contains("mq-open")) {
      input.focus();
    }
  }

  launcher.addEventListener("click", toggleWidget);
  closeBtn.addEventListener("click", toggleWidget);

  widget.querySelectorAll(".mq-quick button").forEach((btn) => {
    btn.addEventListener("click", () => sendMessage(btn.dataset.q));
  });

  function appendMessage(role, text) {
    const div = document.createElement("div");
    div.className = `mq-msg ${role}`;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  async function sendMessage(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    appendMessage("user", trimmed);
    messages.push({ role: "user", content: trimmed });

    input.value = "";
    sendBtn.disabled = true;
    const typing = appendMessage("assistant", "Typing...");

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
      });
      const data = await res.json();

      if (!res.ok) {
        typing.remove();
        appendMessage("error", data.error || "Request failed.");
        messages.pop();
      } else {
        typing.textContent = data.reply;
        messages.push({ role: "assistant", content: data.reply });
      }
    } catch (err) {
      typing.remove();
      appendMessage("error", "Cannot reach support server.");
      messages.pop();
    } finally {
      sendBtn.disabled = false;
      input.focus();
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });
})();