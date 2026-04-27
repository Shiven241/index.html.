(function () {
  const dataMod = window.PropScanData;
  const DATA = dataMod.DATA;
  const aliases = dataMod.STATE_ALIASES;

  function clean(text) {
    return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function moneyValue(n) {
    return "₹" + Number(n).toLocaleString("en-IN");
  }

  function findState(query) {
    const keys = Object.keys(aliases).sort(function (a, b) { return b.length - a.length; });
    const match = keys.find(function (key) {
      const re = new RegExp("\\b" + key.replace(/\s+/g, "\\s+") + "\\b", "i");
      return re.test(query);
    });
    return match ? aliases[match] : "";
  }

  function extractBudget(query) {
    const matches = Array.from(query.matchAll(/(?:₹|rs\.?|inr)?\s*([\d,]+)\s*(lakh|lac|cr|crore|k)?/gi));
    let best = 0;
    matches.forEach(function (m) {
      const after = query.slice(m.index + m[0].length, m.index + m[0].length + 12);
      let n = Number(m[1].replace(/,/g, ""));
      const unit = (m[2] || "").toLowerCase();
      if (!unit && /sqft|sq ft|square/i.test(after)) return;
      if (unit === "k") n *= 1000;
      if (unit === "lakh" || unit === "lac") n *= 100000;
      if (unit === "cr" || unit === "crore") n *= 10000000;
      if (n > best) best = n;
    });
    return best > 1000 ? best : 0;
  }

  function extractArea(query) {
    const m = query.match(/([\d,]+)\s*(sqft|sq ft|square feet|square foot)/i);
    return m ? Number(m[1].replace(/,/g, "")) : 0;
  }

  function getIntent(query) {
    if (/rental|tenant|yield/.test(query)) return "rental";
    if (/premium|luxury|posh/.test(query)) return "premium";
    if (/house|home|family|flat|apartment|residential/.test(query)) return "house";
    if (/commercial|shop|office|business/.test(query)) return "commercial";
    if (/budget|cheap|affordable/.test(query)) return "budget";
    return "investment";
  }

  function extractOfferedRate(query) {
    const matches = Array.from(query.matchAll(/(?:₹|rs\.?|inr)?\s*([\d,]+)\s*(lakh|lac|cr|crore|k)?/gi));
    let best = 0;
    matches.forEach(function (m) {
      let n = Number(m[1].replace(/,/g, ""));
      const unit = (m[2] || "").toLowerCase();
      if (unit === "k") n *= 1000;
      if (unit === "lakh" || unit === "lac") n *= 100000;
      if (unit === "cr" || unit === "crore") n *= 10000000;
      if (n > best) best = n;
    });
    return best;
  }

  function stopWords() {
    return new Set(["best","top","areas","area","budget","cheap","affordable","commercial","residential","investment","invest","loan","emi","compare","versus","price","prices","state","locality","localities","for","under","below","above","need","want","show","tell","about","my","the","and","with","home","house","property"]);
  }

  function meaningfulWords(text) {
    const stop = stopWords();
    return clean(text).split(" ").filter(function (w) {
      return w && w.length > 2 && !stop.has(w) && !aliases[w];
    });
  }

  function editDistance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    const dp = Array.from({ length: a.length + 1 }, function () { return Array(b.length + 1).fill(0); });
    for (let i = 0; i <= a.length; i += 1) dp[i][0] = i;
    for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;
    for (let i = 1; i <= a.length; i += 1) {
      for (let j = 1; j <= b.length; j += 1) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[a.length][b.length];
  }

  function wordMatches(a, b) {
    if (a.length <= 3) return a === b;
    return a.includes(b) || b.includes(a) || editDistance(a, b) <= (a.length <= 5 ? 1 : 2);
  }

  function findLocalities(query) {
    const compact = clean(query);
    const direct = DATA.filter(function (row) {
      return compact.includes(clean(row.Locality));
    });
    if (direct.length) return direct;
    const words = meaningfulWords(compact);
    if (!words.length) return [];
    return DATA.filter(function (row) {
      const locWords = clean(row.Locality).split(" ").filter(Boolean);
      return locWords.length && locWords.every(function (word) {
        return words.some(function (candidate) { return wordMatches(word, candidate); });
      });
    });
  }

  function parseQuery(query) {
    const text = String(query || "");
    const lowered = text.toLowerCase();
    let localityMatches = findLocalities(lowered);
    const parsedState = findState(lowered);
    if (parsedState && localityMatches.length > 1) {
      const filteredByState = localityMatches.filter(function (row) { return row.State === parsedState; });
      if (filteredByState.length) localityMatches = filteredByState;
    }
    return {
      raw: text,
      query: lowered,
      state: parsedState,
      budget: extractBudget(lowered),
      area: extractArea(lowered),
      intent: getIntent(lowered),
      wantsLoan: /\b(loan|emi|mortgage)\b/.test(lowered),
      wantsCompare: /\b(compare|vs|versus|better|which one|between)\b/.test(lowered),
      wantsDeal: /\b(getting|offer|quoted|quote|deal|undervalued|overpriced|fair)\b/.test(lowered) && extractOfferedRate(lowered) > 0,
      wantsReport: /\b(report|summary report|generate report)\b/.test(lowered),
      wantsSummary: /\b(summary|overview|dashboard|state summary|market summary)\b/.test(lowered),
      wantsShortlist: /\b(shortlist|saved|favorite|favourite)\b/.test(lowered),
      wantsLead: /\b(lead|callback|dealer callback|contact me|call me)\b/.test(lowered),
      wantsChecklist: /\b(checklist|documents|verify|registry|due diligence)\b/.test(lowered),
      wantsOnboarding: /\b(start onboarding|onboarding|quiz)\b/.test(lowered),
      wantsPrime10: /\b(prime 10|prime level 10|level 10)\b/.test(lowered),
      wantsAffordable: /\b(affordable|cheap|budget|under|below)\b/.test(lowered),
      wantsPremium: /\b(expensive|premium|costliest|luxury)\b/.test(lowered),
      wantsInvestment: /\b(best investment|investment picks|best investment picks|investment options|top investment)\b/.test(lowered) || /\binvest|investment\b/.test(lowered),
      localityMatches: localityMatches,
      compareTargets: localityMatches.slice(0, 4),
      offeredRate: extractOfferedRate(lowered)
    };
  }

  window.PropScanParser = {
    clean,
    parseQuery,
    findState,
    extractBudget,
    extractArea,
    getIntent,
    findLocalities,
    moneyValue
  };
})();
