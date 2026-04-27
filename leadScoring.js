(function () {
  function scoreLead(parsed, profile) {
    let score = 20;
    if (parsed.budget) score += 18;
    if (parsed.state) score += 12;
    if (parsed.localityMatches.length) score += 15;
    if (parsed.wantsCompare) score += 12;
    if (parsed.wantsLead) score += 22;
    if (profile.shortlist && profile.shortlist.length) score += Math.min(16, profile.shortlist.length * 4);
    if (parsed.intent === "investment" || parsed.intent === "commercial") score += 6;
    score = Math.min(100, score);
    return {
      score: score,
      temperature: score >= 75 ? "hot" : score >= 50 ? "warm" : "cold"
    };
  }

  function summary(parsed, profile, money) {
    const lead = scoreLead(parsed, profile);
    return {
      lead: lead,
      text: "Lead score: " + lead.score + "/100 (" + lead.temperature + "). " +
        "Budget: " + (parsed.budget ? money(parsed.budget) : "not fixed") + ", state: " + (parsed.state || profile.state || "not fixed") +
        ", purpose: " + (parsed.intent || profile.intent || "investment") + "."
    };
  }

  window.PropScanLead = { scoreLead, summary };
})();
