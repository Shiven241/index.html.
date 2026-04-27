(function () {
  const scoring = window.PropScanScoring;

  function compareRows(rows, intent) {
    const scored = rows.map(function (row) {
      return {
        row: row,
        investmentGap: scoring.investmentGap(row),
        confidence: scoring.confidence(row, intent)
      };
    });

    const best = scored.slice().sort(function (a, b) {
      return scoring.finalScore(b.row, { intent: intent, profile: {} }) - scoring.finalScore(a.row, { intent: intent, profile: {} });
    })[0];

    return {
      rows: scored,
      best: best ? best.row : null,
      intent: intent
    };
  }

  function stateSummary(data, money) {
    const states = Array.from(new Set(data.map(function (row) { return row.State; })));
    return states.map(function (state) {
      const rows = data.filter(function (row) { return row.State === state; });
      const commercialRows = rows.filter(function (row) { return row.Commercial > 0; });
      const avgCommercial = Math.round(commercialRows.reduce(function (sum, row) { return sum + row.Commercial; }, 0) / commercialRows.length);
      const avgResidential = Math.round(rows.reduce(function (sum, row) { return sum + row.Residential; }, 0) / rows.length);
      return {
        state: state,
        count: rows.length,
        avgCommercial: money(avgCommercial),
        avgResidential: money(avgResidential),
        prime10: rows.filter(function (row) { return row.Prime_level === 10; }).length
      };
    });
  }

  window.PropScanCompare = { compareRows, stateSummary };
})();
