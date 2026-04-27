(function () {
  const dataMod = window.PropScanData;
  const scoring = window.PropScanScoring;

  function filterRows(parsed, profile) {
    let rows = parsed.state
      ? dataMod.DATA.filter(function (row) { return row.State === parsed.state; })
      : dataMod.DATA.slice();
    if (parsed.wantsPrime10) rows = rows.filter(function (row) { return row.Prime_level === 10; });
    if (parsed.wantsAffordable && parsed.budget) {
      const key = parsed.intent === "house" || parsed.intent === "budget" ? "Residential" : "Commercial";
      rows = rows.filter(function (row) { return row[key] > 0 && row[key] <= parsed.budget; });
    }
    return rows;
  }

  function rankRows(parsed, profile) {
    const rows = filterRows(parsed, profile);
    return rows.map(function (row) {
      return {
        row: row,
        score: scoring.finalScore(row, {
          intent: parsed.intent,
          budget: parsed.budget,
          area: parsed.area,
          profile: profile
        }),
        confidence: scoring.confidence(row, parsed.intent),
        gap: scoring.investmentGap(row),
        reason: scoring.shortReason(row, parsed.intent)
      };
    }).sort(function (a, b) {
      return b.score - a.score || b.gap - a.gap || b.row.Prime_level - a.row.Prime_level;
    });
  }

  function topByState(state, limit) {
    return dataMod.DATA
      .filter(function (row) { return row.State === state; })
      .sort(function (a, b) {
        return b.Prime_level - a.Prime_level || b.Commercial - a.Commercial || b.Residential - a.Residential;
      })
      .slice(0, limit || 6);
  }

  window.PropScanRanking = { rankRows, topByState };
})();
