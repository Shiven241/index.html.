(function () {
  const PROFILE_KEY = "propscan.profile.v2";
  const PATTERN_KEY = "propscan.pattern.v2";
  const storage = window.PropScanStorage;

  const defaultProfile = {
    state: "",
    intent: "",
    budget: 0,
    area: 0,
    shortlist: [],
    recentLocalities: [],
    tone: "professional",
    rejectedLocalities: [],
    lastLeadScore: 0
  };

  const defaultPattern = {
    queries: 0,
    states: {},
    intents: {},
    budgets: [],
    compared: [],
    viewedLocalities: {}
  };

  function loadProfile() {
    return Object.assign({}, defaultProfile, storage.safeGet(PROFILE_KEY, defaultProfile));
  }

  function saveProfile(profile) {
    storage.safeSet(PROFILE_KEY, Object.assign({}, defaultProfile, profile));
  }

  function loadPattern() {
    return Object.assign({}, defaultPattern, storage.safeGet(PATTERN_KEY, defaultPattern));
  }

  function savePattern(pattern) {
    storage.safeSet(PATTERN_KEY, Object.assign({}, defaultPattern, pattern));
  }

  function updateFromParsed(profile, parsed) {
    if (parsed.state) profile.state = parsed.state;
    if (parsed.intent && parsed.intent !== "investment") profile.intent = parsed.intent;
    if (parsed.budget) profile.budget = parsed.budget;
    if (parsed.area) profile.area = parsed.area;
    saveProfile(profile);
    return profile;
  }

  function rememberLocality(profile, localityName) {
    if (!localityName) return;
    profile.recentLocalities = [localityName].concat(profile.recentLocalities.filter(function (x) { return x !== localityName; })).slice(0, 6);
    saveProfile(profile);
  }

  function toggleShortlist(profile, localityName, remove) {
    if (!localityName) return profile.shortlist || [];
    const shortlist = new Set(profile.shortlist || []);
    if (remove) shortlist.delete(localityName);
    else shortlist.add(localityName);
    profile.shortlist = Array.from(shortlist);
    saveProfile(profile);
    return profile.shortlist;
  }

  function trackPattern(pattern, parsed) {
    pattern.queries += 1;
    if (parsed.state) pattern.states[parsed.state] = (pattern.states[parsed.state] || 0) + 1;
    if (parsed.intent) pattern.intents[parsed.intent] = (pattern.intents[parsed.intent] || 0) + 1;
    if (parsed.budget) pattern.budgets = pattern.budgets.concat(parsed.budget).slice(-8);
    if (parsed.localityMatches && parsed.localityMatches.length) {
      parsed.localityMatches.slice(0, 3).forEach(function (row) {
        pattern.viewedLocalities[row.Locality] = (pattern.viewedLocalities[row.Locality] || 0) + 1;
      });
    }
    if (parsed.compareTargets && parsed.compareTargets.length >= 2) {
      pattern.compared = pattern.compared.concat([parsed.compareTargets.map(function (x) { return x.Locality; }).join(" vs ")]).slice(-6);
    }
    savePattern(pattern);
    return pattern;
  }

  function topKey(map) {
    const entries = Object.entries(map || {}).sort(function (a, b) { return b[1] - a[1]; });
    return entries.length ? entries[0][0] : "";
  }

  function lastBudget(pattern) {
    return pattern.budgets && pattern.budgets.length ? pattern.budgets[pattern.budgets.length - 1] : 0;
  }

  function suggestionFromMemory(profile, pattern, moneyFn) {
    const state = profile.state || topKey(pattern.states);
    const intent = profile.intent || topKey(pattern.intents) || "investment";
    const budget = profile.budget || lastBudget(pattern);
    if (state && budget) return 'Try "' + state + ' ' + intent + ' under ' + moneyFn(budget) + '"';
    if (state) return 'Try "top ' + intent + ' areas in ' + state + '"';
    return 'Try "compare two localities for investment"';
  }

  window.PropScanProfile = {
    loadProfile,
    saveProfile,
    loadPattern,
    savePattern,
    updateFromParsed,
    rememberLocality,
    toggleShortlist,
    trackPattern,
    topKey,
    lastBudget,
    suggestionFromMemory
  };
})();
