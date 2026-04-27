(function () {
  const parser = window.PropScanParser;
  const ai = window.PropScanAI;
  const history = window.PropScanHistory;
  const profileMod = window.PropScanProfile;
  const ui = window.PropScanUI;
  const ranking = window.PropScanRanking;
  const storage = window.PropScanStorage;

  const leadsKey = "propscan.leads.v2";
  let profile = profileMod.loadProfile();
  let pattern = profileMod.loadPattern();

  const chat = document.getElementById("chat");
  const input = document.getElementById("messageInput");
  const sendBtn = document.getElementById("sendBtn");
  const quickChips = document.getElementById("quickChips");
  const memoryRibbon = document.getElementById("memoryRibbon");

  function nowLabel() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function money(n) {
    return parser.moneyValue(n);
  }

  function baseChips() {
    return [
      { label: "Investment picks", query: "best investment options" },
      { label: "Compare shortlist", query: "compare my shortlist" },
      { label: "EMI planner", query: "loan 50 lakh 9 percent 20 years" },
      { label: "Dealer callback", query: "lead callback" },
      { label: "State summary", query: "dashboard" }
    ];
  }

  function renderChips() {
    const suggestion = profileMod.suggestionFromMemory(profile, pattern, money);
    const personalized = suggestion ? [{ label: "Suggested for you", query: suggestion.replace(/^Try "/, "").replace(/"$/, "") }] : [];
    quickChips.innerHTML = personalized.concat(baseChips()).map(function (chip) {
      return '<button class="chip" type="button" data-query="' + ui.escapeHtml(chip.query) + '">' + ui.escapeHtml(chip.label) + '</button>';
    }).join("");
  }

  function renderMemoryRibbon() {
    const state = profile.state || profileMod.topKey(pattern.states);
    const intent = profile.intent || profileMod.topKey(pattern.intents);
    const budget = profile.budget || profileMod.lastBudget(pattern);
    if (!state && !intent && !budget) {
      memoryRibbon.hidden = true;
      memoryRibbon.innerHTML = "";
      return;
    }
    memoryRibbon.hidden = false;
    memoryRibbon.innerHTML = "I remember: " +
      [state ? state : null, intent ? intent : null, budget ? money(budget) : null].filter(Boolean).join(" · ");
  }

  function saveMessages(messages) {
    history.save(messages);
  }

  function loadMessages() {
    return history.load();
  }

  function renderAll() {
    const messages = loadMessages();
    chat.innerHTML = messages.map(ui.renderMessage).join("");
    renderFeaturedLocalities(document.getElementById("featuredState")?.value || "Bihar");
    renderChips();
    renderMemoryRibbon();
    scrollBottom();
  }

  function ensureWelcome() {
    const messages = loadMessages();
    if (messages.length) return;
    const welcome = {
      role: "system",
      payload: ai.analyze("", profile, pattern),
      time: nowLabel()
    };
    saveMessages([welcome]);
  }

  function pushMessage(message) {
    const messages = loadMessages();
    messages.push(message);
    saveMessages(messages.slice(-80));
  }

  function scrollBottom() {
    setTimeout(function () {
      chat.scrollTop = chat.scrollHeight;
    }, 30);
  }

  function resizeInput() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 120) + "px";
  }

  function typingMessage() {
    return '<div class="msg ai" id="typingIndicator"><div class="avatar ai">AI</div><div class="bubble"><div class="typing"><span></span><span></span><span></span></div></div></div>';
  }

  function showTyping() {
    if (document.getElementById("typingIndicator")) return;
    chat.insertAdjacentHTML("beforeend", typingMessage());
    scrollBottom();
  }

  function hideTyping() {
    const node = document.getElementById("typingIndicator");
    if (node) node.remove();
  }

  function renderFeaturedLocalities(state) {
    const host = document.getElementById("featuredLocalities");
    const title = document.getElementById("featuredTitle");
    const select = document.getElementById("featuredState");
    if (!host || !title) return;
    const rows = ranking.topByState(state || "Bihar", 6);
    title.textContent = "Top Localities in " + (state || "Bihar");
    if (select && select.value !== state) select.value = state || "Bihar";
    host.innerHTML = rows.map(function (row, index) {
      return (
        '<div class="locality-card">' +
        '<div class="locality-thumb"></div>' +
        '<div class="locality-head">' +
        '<div class="locality-title"><div class="locality-index">' + (index + 1) + '</div><div><h4>' + ui.escapeHtml(row.Locality) + '</h4><p>' + ui.escapeHtml(row.State) + '</p></div></div>' +
        '<span class="prime-badge ' + (row.Prime_level >= 9 ? "high" : "") + '">Prime ' + row.Prime_level + '/10</span>' +
        '</div>' +
        '<div class="locality-meta">' +
        '<div><span>Commercial</span><strong>' + (row.Commercial ? money(row.Commercial) + '/sqft' : 'N/A') + '</strong></div>' +
        '<div><span>Residential</span><strong>' + money(row.Residential) + '/sqft</strong></div>' +
        '</div></div>'
      );
    }).join("");
  }

  function saveLead() {
    const lead = {
      name: document.getElementById("leadName")?.value.trim() || "",
      phone: document.getElementById("leadPhone")?.value.trim() || "",
      need: document.getElementById("leadNeed")?.value.trim() || "",
      time: new Date().toLocaleString()
    };
    if (!lead.name || !lead.phone || !lead.need) {
      alert("Fill name, phone number, and requirement.");
      return;
    }
    const leads = storage.safeGet(leadsKey, []);
    leads.push(lead);
    storage.safeSet(leadsKey, leads);
    pushMessage({
      role: "ai",
      payload: {
        kind: "text",
        title: "Callback saved",
        body: "Your callback request has been saved on this device.\nName: " + lead.name + "\nNeed: " + lead.need
      },
      time: nowLabel()
    });
    renderAll();
  }

  async function handleQuery(rawQuery) {
    const query = String(rawQuery || "").trim();
    if (!query) return;
    const parsed = parser.parseQuery(query);
    pattern = profileMod.trackPattern(pattern, parsed);
    profile = profileMod.updateFromParsed(profile, parsed);
    if (parsed.localityMatches.length) profileMod.rememberLocality(profile, parsed.localityMatches[0].Locality);

    pushMessage({ role: "user", text: query, time: nowLabel() });
    renderAll();
    showTyping();

    await new Promise(function (resolve) { setTimeout(resolve, 280); });

    if (/\bsave\b/.test(parsed.query) && parsed.localityMatches.length) {
      profileMod.toggleShortlist(profile, parsed.localityMatches[0].Locality, false);
      pushMessage({
        role: "ai",
        payload: { kind: "text", title: "Saved", body: parsed.localityMatches[0].Locality + " added to your shortlist." },
        time: nowLabel()
      });
    } else if (/\b(remove|delete)\b/.test(parsed.query) && parsed.localityMatches.length) {
      profileMod.toggleShortlist(profile, parsed.localityMatches[0].Locality, true);
      pushMessage({
        role: "ai",
        payload: { kind: "text", title: "Removed", body: parsed.localityMatches[0].Locality + " removed from your shortlist." },
        time: nowLabel()
      });
    } else {
      const reply = ai.analyze(query, profile, pattern);
      pushMessage({ role: "ai", payload: reply, time: nowLabel() });
    }

    profile.lastLeadScore = window.PropScanLead.scoreLead(parsed, profile).score;
    profileMod.saveProfile(profile);
    hideTyping();
    renderAll();
  }

  function delegateClicks(event) {
    const queryButton = event.target.closest("[data-query]");
    if (queryButton) {
      handleQuery(queryButton.getAttribute("data-query"));
      return;
    }
    const action = event.target.getAttribute("data-action");
    if (!action) return;
    if (action === "toggle-featured") {
      const selector = document.getElementById("featuredSelector");
      if (selector) selector.hidden = !selector.hidden;
      return;
    }
    if (action === "save-lead") {
      saveLead();
      return;
    }
    if (action === "show-how") {
      handleQuery("dashboard");
    }
  }

  function bindEvents() {
    sendBtn.addEventListener("click", function () {
      handleQuery(input.value);
      input.value = "";
      resizeInput();
    });
    input.addEventListener("input", resizeInput);
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendBtn.click();
      }
    });
    document.addEventListener("click", delegateClicks);
    document.addEventListener("change", function (event) {
      if (event.target && event.target.id === "featuredState") {
        renderFeaturedLocalities(event.target.value);
      }
    });
  }

  function init() {
    ensureWelcome();
    bindEvents();
    renderAll();
  }

  window.renderFeaturedLocalities = renderFeaturedLocalities;
  window.PropScanApp = { init, handleQuery };
  init();
})();
