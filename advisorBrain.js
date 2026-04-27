(function () {
  const parser = window.PropScanParser;
  const ranking = window.PropScanRanking;
  const compare = window.PropScanCompare;
  const lead = window.PropScanLead;
  const dataMod = window.PropScanData;
  const profileMod = window.PropScanProfile;

  function money(n) {
    return parser.moneyValue(n);
  }

  function shortlistRows(profile) {
    return (profile.shortlist || []).map(function (name) {
      return dataMod.DATA.find(function (row) { return row.Locality === name; });
    }).filter(Boolean);
  }

  function topMemoryState(pattern, profile) {
    return profile.state || profileMod.topKey(pattern.states) || "";
  }

  function topMemoryIntent(pattern, profile) {
    return profile.intent || profileMod.topKey(pattern.intents) || "investment";
  }

  function memoryBudget(pattern, profile) {
    return profile.budget || profileMod.lastBudget(pattern) || 0;
  }

  function welcomeReply(profile, pattern, suggestion) {
    return {
      kind: "welcome",
      text: "Welcome to PropScan AI - your real estate advisor.",
      body: "I scan market data, detect undervalued deals, and guide your decisions with confidence scores.",
      examples: [
        "Best areas under Rs 30,000",
        "Compare Delhi vs Gurgaon",
        "Loan 50 lakh EMI"
      ],
      memoryHint: profile.state || profile.budget ? "I already remember some of your preferences. " + suggestion : ""
    };
  }

  function dashboardReply(profile) {
    const states = compare.stateSummary(dataMod.DATA, money);
    const bestInvest = ranking.rankRows(parser.parseQuery("best investment options"), profile).slice(0, 1)[0];
    return {
      kind: "dashboard",
      title: "Market Dashboard",
      summaryRows: states.slice(0, 5),
      insight: bestInvest ? "Best investment signal right now: " + bestInvest.row.Locality + ", " + bestInvest.row.State + "." : ""
    };
  }

  function dealReply(parsed, row) {
    const market = parsed.intent === "commercial" ? row.Commercial : row.Residential;
    const diff = ((parsed.offeredRate - market) / market) * 100;
    const verdict = diff <= -8 ? "Undervalued" : diff <= 8 ? "Fair Value" : "Overpriced";
    return {
      kind: "deal",
      title: row.Locality + " deal analyzer",
      verdict: verdict,
      verdictTone: diff <= -8 ? "good" : diff <= 8 ? "warn" : "bad",
      metrics: [
        { label: "Offer Price", value: money(parsed.offeredRate), className: "price" },
        { label: "Market Price", value: money(market) },
        { label: "Gap", value: Math.round(diff) + "%", className: diff <= 0 ? "positive" : "negative" },
        { label: "Verdict", value: verdict },
        { label: "Action", value: diff <= -8 ? "Move fast, verify docs" : diff <= 8 ? "Negotiate slightly" : "Push back hard" },
        { label: "Confidence", value: "9.2/10", className: "positive" }
      ]
    };
  }

  function rankingReply(parsed, profile, customTitle, customSubtitle, customFollowup) {
    const ranked = ranking.rankRows(parsed, profile).slice(0, 6);
    if (!ranked.length) {
      return {
        kind: "text",
        title: "No strong matches",
        body: "I could not find a solid match for that filter. Try a wider budget, another state, or tell me your property size."
      };
    }
    return {
      kind: "ranked",
      title: customTitle || ((parsed.wantsInvestment ? "Best investment picks" : parsed.wantsAffordable ? "Affordable picks" : "Top recommendations") + (parsed.state ? " in " + parsed.state : "")),
      subtitle: customSubtitle || "Ranked using prime score, affordability, commercial-residential spread, and your past preferences.",
      cards: ranked.map(function (item) {
        return {
          name: item.row.Locality,
          state: item.row.State,
          commercial: item.row.Commercial ? money(item.row.Commercial) + "/sqft" : "N/A",
          residential: money(item.row.Residential) + "/sqft",
          prime: item.row.Prime_level,
          reason: item.reason
        };
      }),
      followup: customFollowup || ("My pick: " + ranked[0].row.Locality + " because it gives the strongest " + ranked[0].reason + ".")
    };
  }

  function compareReply(parsed) {
    if (parsed.compareTargets.length < 2) {
      return {
        kind: "text",
        title: "Need two places",
        body: "Tell me two localities or two states to compare, like: compare Bailey Road vs Kankarbagh."
      };
    }
    const result = compare.compareRows(parsed.compareTargets, parsed.intent);
    return {
      kind: "compare",
      title: "Comparison",
      table: result.rows.map(function (item) {
        return {
          locality: item.row.Locality + ", " + item.row.State,
          commercial: item.row.Commercial ? money(item.row.Commercial) : "N/A",
          residential: money(item.row.Residential),
          prime: item.row.Prime_level + "/10",
          confidence: item.confidence + "/10"
        };
      }),
      verdict: result.best ? result.best.Locality + " looks strongest overall for " + parsed.intent + "." : ""
    };
  }

  function localityChoiceReply(parsed, profile) {
    const result = compare.compareRows(parsed.compareTargets, parsed.intent);
    return {
      kind: "compare",
      title: "Locality choice",
      table: result.rows.map(function (item) {
        return {
          locality: item.row.Locality + ", " + item.row.State,
          commercial: item.row.Commercial ? money(item.row.Commercial) : "N/A",
          residential: money(item.row.Residential),
          prime: item.row.Prime_level + "/10",
          confidence: item.confidence + "/10"
        };
      }),
      verdict: result.best
        ? "If I had to choose between these, I would lean toward " + result.best.Locality + " for " + parsed.intent + "."
        : ""
    };
  }

  function localityDetailReply(row, parsed) {
    return {
      kind: "text",
      title: row.Locality + ", " + row.State,
      body:
        "Commercial: " + (row.Commercial ? money(row.Commercial) : "N/A") + "\n" +
        "Residential: " + money(row.Residential) + "\n" +
        "Prime: " + row.Prime_level + "/10\n\n" +
        "This locality is useful for " + parsed.intent + " because it has a " + row.Prime_level + "/10 prime score."
    };
  }

  function loanReply(parsed) {
    const rateMatch = parsed.query.match(/\b(\d+(?:\.\d+)?)\s*(%|percent)\b/i);
    const yearMatch = parsed.query.match(/\b(\d+(?:\.\d+)?)\s*(year|years|yr|yrs)\b/i);
    if (!parsed.budget || !rateMatch || !yearMatch) {
      return {
        kind: "text",
        title: "EMI planner",
        body: "Send loan like this: loan 50 lakh 9 percent 20 years. I will calculate a rough EMI and affordability view."
      };
    }
    const rate = Number(rateMatch[1]);
    const years = Number(yearMatch[1]);
    const monthly = rate / 12 / 100;
    const months = years * 12;
    const emi = parsed.budget * monthly * Math.pow(1 + monthly, months) / (Math.pow(1 + monthly, months) - 1);
    return {
      kind: "text",
      title: "EMI estimate",
      body: "Loan: " + money(parsed.budget) + " | Rate: " + rate + "% | Tenure: " + years + " years\nApprox EMI: " + money(Math.round(emi)) + "/month\nSuggested household income: " + money(Math.round(emi / 0.4)) + "/month if EMI is 40% of income."
    };
  }

  function shortlistReply(profile) {
    const rows = shortlistRows(profile);
    if (!rows.length) {
      return { kind: "text", title: "Shortlist", body: "Your shortlist is empty. Save a locality first or ask me to recommend one." };
    }
    return {
      kind: "ranked",
      title: "Your shortlist",
      subtitle: "Saved from previous chats on this device.",
      cards: rows.map(function (row) {
        return {
          name: row.Locality,
          state: row.State,
          commercial: row.Commercial ? money(row.Commercial) + "/sqft" : "N/A",
          residential: money(row.Residential) + "/sqft",
          prime: row.Prime_level,
          reason: "saved for follow-up"
        };
      }),
      followup: "You can ask: compare my shortlist, remove Bailey Road, or generate report."
    };
  }

  function leadReply(parsed, profile) {
    const info = lead.summary(parsed, profile, money);
    return {
      kind: "lead",
      title: "Dealer Callback",
      body: info.text,
      temperature: info.lead.temperature,
      score: info.lead.score
    };
  }

  function profileReply(profile, pattern) {
    return {
      kind: "text",
      title: "Advisor memory",
      body:
        "State: " + (profile.state || "not fixed") + "\n" +
        "Purpose: " + (profile.intent || "not fixed") + "\n" +
        "Budget: " + (profile.budget ? money(profile.budget) : "not fixed") + "\n" +
        "Frequent state: " + (profileMod.topKey(pattern.states) || "not enough history") + "\n" +
        "Frequent purpose: " + (profileMod.topKey(pattern.intents) || "not enough history")
    };
  }

  function checklistReply() {
    return {
      kind: "text",
      title: "Buyer checklist",
      body: "1. Verify title chain and owner identity\n2. Check registry, mutation, and tax receipts\n3. Confirm road width, drainage, parking, and approach road\n4. Compare final rate with nearby transactions\n5. Pay token only after written terms and document check"
    };
  }

  function onboardingReply() {
    return {
      kind: "text",
      title: "Let me match you properly",
      body: "Send your requirement in one line like:\nBihar, 50 lakh, 1000 sqft, investment\nor\nDelhi, family house, 3 crore, 1400 sqft"
    };
  }

  function isVagueDecisionQuery(query) {
    return /\b(what should i choose|what should i do|what should i buy|which should i choose|which one should i choose|suggest me|recommend me|guide me|help me choose|what do you suggest|what is best for me|what should i select)\b/.test(query)
      || /\bwhat should i\b/.test(query)
      || /\bwhich should i\b/.test(query)
      || /\bschoose\b/.test(query)
      || ((/\b(choose|suggest|recommend|guide|confused|help)\b/.test(query)) && query.trim().split(/\s+/).length <= 7);
  }

  function contextualDecisionReply(profile, pattern) {
    const inferred = parser.parseQuery("");
    inferred.state = topMemoryState(pattern, profile);
    inferred.intent = topMemoryIntent(pattern, profile);
    inferred.budget = memoryBudget(pattern, profile);
    inferred.wantsInvestment = inferred.intent === "investment";
    inferred.wantsAffordable = inferred.intent === "budget";
    inferred.wantsPremium = inferred.intent === "premium";
    return rankingReply(
      inferred,
      profile,
      "What I would choose for you",
      "Using your past chat memory" +
        (inferred.state ? " in " + inferred.state : "") +
        (inferred.budget ? " around " + money(inferred.budget) : "") + ".",
      "My current pick is based on your past interest pattern. If you want, next ask me: compare options, check EMI, or tell me house vs investment."
    );
  }

  function clarifierReply(profile, pattern) {
    const state = topMemoryState(pattern, profile);
    const budget = memoryBudget(pattern, profile);
    const intent = topMemoryIntent(pattern, profile);
    const hints = [];
    if (state) hints.push("You often explore " + state + ".");
    if (budget) hints.push("Your remembered budget is around " + money(budget) + ".");
    if (intent) hints.push("Your likely purpose is " + intent + ".");
    return {
      kind: "text",
      title: "Let me narrow it properly",
      body: (hints.join(" ") || "I can guide you properly.") +
        "\nTell me your state, budget, or purpose in one line.\nExample: Bihar under 50 lakh for investment."
    };
  }

  function softFallbackReply(suggestion) {
    return {
      kind: "text",
      title: "I can help with that",
      body: "Tell me either your state, budget, or purpose and I will turn it into a recommendation.\n\nExamples:\nBihar under 50 lakh\nDelhi for premium house\nCompare Delhi vs Uttar Pradesh\n\n" + suggestion
    };
  }

  function analyze(query, profile, pattern) {
    const parsed = parser.parseQuery(query);
    const suggestion = profileMod.suggestionFromMemory(profile, pattern, money);

    if (!query) return welcomeReply(profile, pattern, suggestion);
    if (/\b(my profile|what do you remember|memory)\b/.test(parsed.query)) return profileReply(profile, pattern);
    if (parsed.compareTargets.length >= 2 && (parsed.wantsCompare || /\b(choose|between|which|better)\b/.test(parsed.query))) {
      return localityChoiceReply(parsed, profile);
    }
    if (parsed.localityMatches.length === 1 && !parsed.wantsCompare) {
      return localityDetailReply(parsed.localityMatches[0], parsed);
    }
    if (isVagueDecisionQuery(parsed.query)) {
      const hasMemory = topMemoryState(pattern, profile) || memoryBudget(pattern, profile) || topMemoryIntent(pattern, profile);
      return hasMemory ? contextualDecisionReply(profile, pattern) : clarifierReply(profile, pattern);
    }
    if (parsed.wantsOnboarding) return onboardingReply();
    if (parsed.wantsLoan) return loanReply(parsed);
    if (parsed.wantsLead) return leadReply(parsed, profile);
    if (parsed.wantsChecklist) return checklistReply();
    if (parsed.wantsShortlist && !/\b(save|remove|delete)\b/.test(parsed.query)) return shortlistReply(profile);
    if (parsed.wantsSummary) return dashboardReply(profile);
    if (parsed.wantsCompare) return compareReply(parsed);
    if (parsed.wantsDeal && parsed.localityMatches.length) return dealReply(parsed, parsed.localityMatches[0]);
    if (parsed.wantsInvestment || parsed.wantsAffordable || parsed.wantsPremium || parsed.localityMatches.length || parsed.state || parsed.budget) {
      return rankingReply(parsed, profile);
    }
    return softFallbackReply(suggestion);
  }

  window.PropScanAI = { analyze, welcomeReply };
})();
