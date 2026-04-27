(function () {
  function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function lineBreaks(text) {
    return escapeHtml(text).replace(/\n/g, "<br>");
  }

  function welcomeMarkup(payload, featuredMarkup) {
    return (
      '<div class="welcome-card">' +
      '<strong>' + escapeHtml(payload.text) + '</strong>' +
      '<p>' + escapeHtml(payload.body) + '</p>' +
      '<div class="welcome-list">' + payload.examples.map(function (item) { return "• " + escapeHtml(item); }).join("<br>") + '</div>' +
      (payload.memoryHint ? '<p>' + escapeHtml(payload.memoryHint) + '</p>' : "") +
      '</div>' +
      featuredMarkup
    );
  }

  function featuredSectionMarkup() {
    return (
      '<div class="panel">' +
      '<div class="featured-controls panel-title">' +
      '<strong id="featuredTitle">Top Localities in Bihar</strong>' +
      '<button class="panel-link" type="button" data-action="toggle-featured">View all ›</button>' +
      '</div>' +
      '<div class="featured-selector" id="featuredSelector" hidden>' +
      '<label for="featuredState">State</label>' +
      '<select id="featuredState" class="dropdown-select">' +
      window.PropScanData.STATE_OPTIONS.map(function (state) {
        return '<option value="' + escapeHtml(state) + '">' + escapeHtml(state) + '</option>';
      }).join("") +
      '</select>' +
      '</div>' +
      '<div class="locality-stack" id="featuredLocalities"></div>' +
      '</div>'
    );
  }

  function messageWrapper(role, inner, timestamp) {
    return (
      '<div class="msg ' + role + '">' +
      '<div class="avatar ' + role + '">' + (role === "ai" ? "AI" : "YOU") + '</div>' +
      '<div class="bubble">' +
      '<div class="message-title"><strong>' + (role === "ai" ? "PropScan Advisor" : "You") + '</strong><span>' + escapeHtml(timestamp || "") + '</span></div>' +
      inner +
      '</div></div>'
    );
  }

  function rankedCards(cards) {
    return '<div class="locality-stack">' + cards.map(function (card, index) {
      return (
        '<div class="locality-card">' +
        '<div class="locality-thumb"></div>' +
        '<div class="locality-head">' +
        '<div class="locality-title"><div class="locality-index">' + (index + 1) + '</div><div><h4>' + escapeHtml(card.name) + '</h4><p>' + escapeHtml(card.state) + '</p></div></div>' +
        '<span class="prime-badge ' + (card.prime >= 9 ? "high" : "") + '">Prime ' + card.prime + '/10</span>' +
        '</div>' +
        '<div class="locality-meta">' +
        '<div><span>Commercial</span><strong>' + escapeHtml(card.commercial) + '</strong></div>' +
        '<div><span>Residential</span><strong>' + escapeHtml(card.residential) + '</strong></div>' +
        '<div><span>Why it fits</span><strong>' + escapeHtml(card.reason) + '</strong></div>' +
        '</div></div>'
      );
    }).join("") + '</div>';
  }

  function summaryRows(rows) {
    return '<div class="summary-grid">' + rows.map(function (row) {
      return (
        '<div class="summary-row">' +
        '<div><span>State</span><strong>' + escapeHtml(row.state) + '</strong></div>' +
        '<div class="summary-side"><span>' + row.count + ' localities · Prime 10: ' + row.prime10 + '</span><strong>' + escapeHtml(row.avgCommercial) + ' C | ' + escapeHtml(row.avgResidential) + ' R</strong></div>' +
        '</div>'
      );
    }).join("") + '</div>';
  }

  function compareTable(rows) {
    return (
      '<div class="table-wrap"><table><thead><tr><th>Locality</th><th>Commercial</th><th>Residential</th><th>Prime</th><th>Confidence</th></tr></thead><tbody>' +
      rows.map(function (row) {
        return '<tr><td>' + escapeHtml(row.locality) + '</td><td>' + escapeHtml(row.commercial) + '</td><td>' + escapeHtml(row.residential) + '</td><td>' + escapeHtml(row.prime) + '</td><td>' + escapeHtml(row.confidence) + '</td></tr>';
      }).join("") +
      '</tbody></table></div>'
    );
  }

  function dealMarkup(payload) {
    return (
      '<div class="assistant-copy">' + escapeHtml(payload.title) + '</div>' +
      '<div class="panel" style="padding:10px 10px 12px;">' +
      '<div class="panel-title"><strong>' + escapeHtml(payload.title) + '</strong><span class="tag ' + payload.verdictTone + '">' + escapeHtml(payload.verdict) + '</span></div>' +
      '<div class="deal-grid">' +
      payload.metrics.map(function (item) {
        return '<div class="metric-cell ' + (item.className || "") + '"><span>' + escapeHtml(item.label) + '</span><strong class="' + (item.className || "") + '">' + escapeHtml(item.value) + '</strong></div>';
      }).join("") +
      '</div></div>'
    );
  }

  function leadForm(payload) {
    return (
      '<div class="assistant-copy">' + escapeHtml(payload.body) + '</div>' +
      '<div class="lead-form">' +
      '<input id="leadName" placeholder="Your name">' +
      '<input id="leadPhone" placeholder="Phone number">' +
      '<textarea id="leadNeed" placeholder="Need, e.g. Bihar investment under 50 lakh"></textarea>' +
      '<button class="save-lead-btn" type="button" data-action="save-lead">Save Callback Request</button>' +
      '</div>'
    );
  }

  function renderPayload(payload) {
    if (payload.kind === "welcome") return welcomeMarkup(payload, featuredSectionMarkup());
    if (payload.kind === "deal") return dealMarkup(payload);
    if (payload.kind === "ranked") {
      return '<div class="assistant-copy"><strong>' + escapeHtml(payload.title) + '</strong><br>' + escapeHtml(payload.subtitle || "") + '</div>' + rankedCards(payload.cards) + (payload.followup ? '<div class="assistant-copy" style="margin-top:8px;">' + escapeHtml(payload.followup) + '</div>' : "");
    }
    if (payload.kind === "dashboard") {
      return '<div class="summary-panel"><div class="panel-title"><strong>' + escapeHtml(payload.title) + '</strong><span>Live data summary</span></div>' + summaryRows(payload.summaryRows) + (payload.insight ? '<div class="assistant-copy" style="margin-top:10px;">' + escapeHtml(payload.insight) + '</div>' : "") + '</div>';
    }
    if (payload.kind === "compare") {
      return '<div class="assistant-copy"><strong>' + escapeHtml(payload.title) + '</strong></div>' + compareTable(payload.table) + (payload.verdict ? '<div class="assistant-copy" style="margin-top:8px;">' + escapeHtml(payload.verdict) + '</div>' : "");
    }
    if (payload.kind === "lead") return leadForm(payload);
    return '<div class="assistant-copy"><strong>' + escapeHtml(payload.title || "PropScan Advisor") + '</strong><br>' + lineBreaks(payload.body || "") + '</div>';
  }

  function renderMessage(message) {
    const time = message.time || "";
    if (message.role === "system" && message.payload.kind === "welcome") {
      return message.payload ? renderPayload(message.payload) : "";
    }
    if (message.role === "user") return messageWrapper("user", '<div class="assistant-copy">' + lineBreaks(message.text) + '</div>', time);
    return messageWrapper("ai", renderPayload(message.payload), time);
  }

  window.PropScanUI = {
    escapeHtml,
    renderMessage,
    renderPayload,
    featuredSectionMarkup
  };
})();
