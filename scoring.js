(function () {
  function safeCommercial(row) {
    return row.Commercial > 0 ? row.Commercial : row.Residential;
  }

  function investmentGap(row) {
    return Math.max(0, safeCommercial(row) - row.Residential);
  }

  function affordabilityScore(row, budget, area, key) {
    if (!budget) return 0;
    const rate = row[key];
    if (!rate) return -3;
    const estimated = area ? rate * area : rate;
    const ratio = estimated / budget;
    if (ratio <= 0.6) return 16;
    if (ratio <= 1) return 12;
    if (ratio <= 1.2) return 6;
    return -12;
  }

  function purposeScore(row, intent) {
    if (intent === "house") return row.Prime_level * 4 - row.Residential / 7000;
    if (intent === "commercial") return row.Prime_level * 4 + safeCommercial(row) / 18000;
    if (intent === "budget") return row.Prime_level * 3 - row.Residential / 4500;
    if (intent === "premium") return row.Prime_level * 5 + safeCommercial(row) / 22000;
    if (intent === "rental") return row.Prime_level * 4 + safeCommercial(row) / 21000 - row.Residential / 12000;
    return row.Prime_level * 4 + investmentGap(row) / 4500 - row.Residential / 14000;
  }

  function statePreferenceBonus(row, profile) {
    return profile.state && profile.state === row.State ? 7 : 0;
  }

  function profileIntentBonus(intent, profile) {
    return profile.intent && profile.intent === intent ? 4 : 0;
  }

  function finalScore(row, context) {
    const intent = context.intent || "investment";
    const key = intent === "house" || intent === "budget" ? "Residential" : "Commercial";
    return purposeScore(row, intent)
      + affordabilityScore(row, context.budget, context.area, key)
      + statePreferenceBonus(row, context.profile || {})
      + profileIntentBonus(intent, context.profile || {})
      + (row.Prime_level >= 9 ? 4 : 0);
  }

  function confidence(row, intent) {
    let score = 5.8 + row.Prime_level * 0.34;
    if (intent === "commercial" && row.Commercial > 0) score += 0.7;
    if (intent === "house") score += 0.5;
    if (intent === "investment" && investmentGap(row) > 8000) score += 0.4;
    return Math.max(5.8, Math.min(9.8, score)).toFixed(1);
  }

  function shortReason(row, intent) {
    if (intent === "house") return "good livability + resale confidence";
    if (intent === "commercial") return "strong frontage and demand signal";
    if (intent === "budget") return "affordable entry with workable prime score";
    if (intent === "premium") return "high-end address with strong market depth";
    return "strong commercial-residential spread for investment";
  }

  window.PropScanScoring = {
    safeCommercial,
    investmentGap,
    affordabilityScore,
    purposeScore,
    finalScore,
    confidence,
    shortReason
  };
})();
