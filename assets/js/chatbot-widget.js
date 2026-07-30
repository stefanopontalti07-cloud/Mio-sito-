/**
 * Widget chat — file unico da incollare nel sito cliente.
 *
 * <script src="https://.../widget.js"
 *         data-worker-url="https://chatbot-cliente.account.workers.dev"
 *         data-nome="Nome Attività"
 *         data-colore="#5a3e2b"
 *         data-benvenuto="Ciao! Come posso aiutarti?"
 *         data-posizione="destra"></script>   <- "sinistra" se in basso a destra c'è già WhatsApp
 *
 * La conversazione sopravvive al cambio pagina (sessionStorage) e si chiude col tasto Esc.
 */
(function () {
  var script = document.currentScript;
  var WORKER_URL = script.getAttribute("data-worker-url") || "";
  if (!WORKER_URL || WORKER_URL.indexOf("TUO-ACCOUNT") !== -1) return; // worker non ancora configurato: niente widget
  var NOME = script.getAttribute("data-nome") || "Assistente";
  var COLORE = script.getAttribute("data-colore") || "#2563eb";
  var BENVENUTO =
    script.getAttribute("data-benvenuto") ||
    "Ciao! Sono l'assistente di " + NOME + ". Come posso aiutarti?";
  var LATO = script.getAttribute("data-posizione") === "sinistra" ? "left" : "right";

  var MAX_HISTORY = 20; // stesso limite del worker: inutile mandare/salvare di più
  var STORE_KEY = "cbw-history";

  var history = loadHistory(); // {role, content}

  function loadHistory() {
    try {
      var h = JSON.parse(sessionStorage.getItem(STORE_KEY) || "[]");
      return Array.isArray(h) ? h.slice(-MAX_HISTORY) : [];
    } catch (e) {
      return [];
    }
  }
  function saveHistory() {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(history));
    } catch (e) { /* privacy mode: pazienza, si perde la storia tra le pagine */ }
  }
  function pushHistory(role, content) {
    history.push({ role: role, content: content });
    if (history.length > MAX_HISTORY) history = history.slice(-MAX_HISTORY);
    saveHistory();
  }

  // ---------- Stili ----------
  var css =
    "#cbw-bubble{position:fixed;bottom:20px;" + LATO + ":20px;width:60px;height:60px;border-radius:50%;" +
    "background:" + COLORE + ";color:#fff;border:none;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.25);" +
    "font-size:26px;z-index:99998;display:flex;align-items:center;justify-content:center;transition:transform .15s}" +
    "#cbw-bubble:hover{transform:scale(1.08)}" +
    "#cbw-panel{position:fixed;bottom:92px;" + LATO + ":20px;width:340px;max-width:calc(100vw - 40px);height:460px;" +
    "max-height:calc(100vh - 120px);background:#fff;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.3);" +
    "display:none;flex-direction:column;overflow:hidden;z-index:99999;font-family:system-ui,sans-serif}" +
    "#cbw-panel.open{display:flex}" +
    "#cbw-header{background:" + COLORE + ";color:#fff;padding:14px 16px;font-weight:600;font-size:15px;" +
    "display:flex;justify-content:space-between;align-items:center}" +
    "#cbw-close{background:none;border:none;color:#fff;font-size:20px;cursor:pointer;line-height:1}" +
    "#cbw-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f6f7f9}" +
    ".cbw-msg{max-width:85%;padding:9px 12px;border-radius:12px;font-size:14px;line-height:1.4;white-space:pre-wrap;word-wrap:break-word}" +
    ".cbw-user{align-self:flex-end;background:" + COLORE + ";color:#fff;border-bottom-right-radius:4px}" +
    ".cbw-bot{align-self:flex-start;background:#fff;color:#222;border:1px solid #e3e5e8;border-bottom-left-radius:4px}" +
    ".cbw-typing{align-self:flex-start;color:#888;font-size:13px;padding:4px 12px}" +
    "#cbw-form{display:flex;border-top:1px solid #e3e5e8;background:#fff}" +
    "#cbw-input{flex:1;border:none;padding:12px;font-size:14px;outline:none;font-family:inherit}" +
    "#cbw-send{background:none;border:none;color:" + COLORE + ";font-weight:700;padding:0 16px;cursor:pointer;font-size:14px}" +
    "#cbw-send:disabled{opacity:.4;cursor:default}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  // ---------- DOM ----------
  var bubble = document.createElement("button");
  bubble.id = "cbw-bubble";
  bubble.setAttribute("aria-label", "Apri chat");
  bubble.innerHTML = "&#128172;";

  var panel = document.createElement("div");
  panel.id = "cbw-panel";
  panel.innerHTML =
    '<div id="cbw-header"><span>' + esc(NOME) + '</span>' +
    '<button id="cbw-close" aria-label="Chiudi">&times;</button></div>' +
    '<div id="cbw-msgs" role="log" aria-live="polite"></div>' +
    '<form id="cbw-form"><input id="cbw-input" type="text" placeholder="Scrivi un messaggio..." maxlength="1000" autocomplete="off">' +
    '<button id="cbw-send" type="submit">Invia</button></form>';

  document.body.appendChild(bubble);
  document.body.appendChild(panel);

  var msgs = panel.querySelector("#cbw-msgs");
  var form = panel.querySelector("#cbw-form");
  var input = panel.querySelector("#cbw-input");
  var send = panel.querySelector("#cbw-send");

  bubble.addEventListener("click", function () {
    panel.classList.toggle("open");
    if (panel.classList.contains("open")) {
      if (!msgs.children.length) {
        // riprende la conversazione salvata, altrimenti benvenuto
        if (history.length) {
          for (var i = 0; i < history.length; i++) {
            addMsg(history[i].role === "user" ? "user" : "bot", history[i].content);
          }
        } else {
          addMsg("bot", BENVENUTO);
        }
      }
      input.focus();
    }
  });
  panel.querySelector("#cbw-close").addEventListener("click", function () {
    panel.classList.remove("open");
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") panel.classList.remove("open");
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    addMsg("user", text);
    pushHistory("user", text);
    ask();
  });

  function ask() {
    send.disabled = true;
    var typing = document.createElement("div");
    typing.className = "cbw-typing";
    typing.textContent = "Sto scrivendo...";
    msgs.appendChild(typing);
    msgs.scrollTop = msgs.scrollHeight;

    fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        typing.remove();
        var reply = data.reply || data.error || "Errore imprevisto, riprova.";
        addMsg("bot", reply);
        if (data.reply) pushHistory("assistant", data.reply);
      })
      .catch(function () {
        typing.remove();
        addMsg("bot", "Non riesco a connettermi, riprova tra poco.");
      })
      .finally(function () {
        send.disabled = false;
        input.focus();
      });
  }

  function addMsg(who, text) {
    var div = document.createElement("div");
    div.className = "cbw-msg " + (who === "user" ? "cbw-user" : "cbw-bot");
    if (who === "user") {
      div.textContent = text;
    } else {
      // Claude scrive i prezzi in **grassetto**: senza questa riga il visitatore
      // legge gli asterischi (trovato registrando l'hero). esc() prima di tutto,
      // così il testo del modello resta inerte e l'unico tag che entra è lo
      // <strong> che generiamo qui.
      div.innerHTML = esc(text).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    }
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function esc(s) {
    var d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  }
})();
