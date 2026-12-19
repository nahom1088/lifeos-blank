// Clean first-run profile for the blank LifeOS edition.
(() => {
  const marker = 'lifeos.blank.seed.v1';
  const previous = new Map();
  const localDate = () => {
    const date = new Date();
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  };
  try {
    if (localStorage.getItem(marker) !== 'done') {
      const yearEnd = (new Date().getFullYear() + 1) + '-12-31';
      const core = {
        score: 0, limit: 0, reported: 0, promo: 0, promoStart: 0,
        apy: 0, deadline: yearEnd, pay: 0, bonus: 0, bonusCount: 0,
        buffer: 0, bills: 0, theme: '0', private: false, logs: [],
        cards: [], snapshots: [], goals: [], name: '', journal: '',
        focusVideos: [], focusLog: [], prefs: {}, setupComplete: false,
        extra: {
          career: [false, false, false, false, false, false, false, false],
          checks: {}, work: [], weights: [], meals: {}, pantry: '', rotation: 'A',
          base: 0, incentive: 0, monthly: 0, returnRate: 0, goal: 100000,
          years: 5, grocery: 0, calories: 0, protein: 0,
          weightStart: 0, weightTarget: 0
        }
      };
      const finance = {
        start: localDate(), checking: 0, secondChecking: 0, card: 0,
        hysa: 0, retirement: 0, deadline: yearEnd, tx: [], weeks: {},
        budget: {
          pay: 0, bonus: 0, gross: 0, contrib: 0, match: 0,
          rent: 0, gas: 0, car: 0, insurance: 0, maintenance: 0,
          utilities: 0, internet: 0, food: 0, dining: 0, medical: 0,
          renters: 0, household: 0, fun: 0, misc: 0
        }
      };
      const records = {
        lifeosCore3: core,
        lifeosFinance3: finance,
        lifeosRoutine3: {week: 'A', day: 0, checks: {}}
      };
      for (const key of Object.keys(records)) previous.set(key, localStorage.getItem(key));
      for (const [key, value] of Object.entries(records)) {
        if (previous.get(key) === null) localStorage.setItem(key, JSON.stringify(value));
      }
      localStorage.setItem(marker, 'done');
    }
  } catch (error) {
    for (const [key, value] of previous) {
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch {}
    }
    document.body.textContent = 'LifeOS could not initialize the blank workspace. Check browser storage and reload.';
    return;
  }
  document.title = 'LifeOS · Blank';
  const workspaceLabel = document.querySelector?.('.workspace-label');
  if (workspaceLabel) workspaceLabel.textContent = 'HARMONY / BLANK';
  const script = document.createElement('script');
  script.src = 'app.js?blank=1';
  document.body.appendChild(script);
})();
