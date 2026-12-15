// Progresso salvo no navegador (localStorage) + repetição espaçada (SRS)
window.FL = window.FL || {};

(function () {
  const KEY = 'freelingo:v1';
  const DAY = 24 * 60 * 60 * 1000;

  const DEFAULTS = {
    xp: 0,
    streak: { count: 0, last: '' },   // ofensiva: dias seguidos
    daily: { date: '', xp: 0 },
    goal: 30,                          // meta diária de XP
    lessons: {},                       // lessonId -> vezes concluída
    srs: {},                           // itemId -> { reps, interval, ease, due, lapses, seen }
    mistakes: [],                      // últimos erros
    history: {},                       // 'AAAA-MM-DD' -> xp do dia
    settings: {
      furigana: true,
      romaji: true,
      autoplay: true,
      mic: true,
      voice: '',
      rate: 0.9,
      ollamaUrl: 'http://localhost:11434',
      model: 'qwen2.5:7b',
    },
  };

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULTS);
      const s = JSON.parse(raw);
      return { ...structuredClone(DEFAULTS), ...s, settings: { ...DEFAULTS.settings, ...(s.settings || {}) } };
    } catch (e) {
      return structuredClone(DEFAULTS);
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* sem espaço ou bloqueado */ }
  }

  function today(d = new Date()) {
    const z = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }
  function yesterday() { return today(new Date(Date.now() - DAY)); }

  // Ofensiva: zera se passou mais de um dia sem estudar
  function checkStreak() {
    const t = today();
    if (state.streak.last && state.streak.last !== t && state.streak.last !== yesterday()) {
      state.streak.count = 0; save();
    }
  }

  function addXp(n) {
    const t = today();
    state.xp += n;
    if (state.daily.date !== t) state.daily = { date: t, xp: 0 };
    state.daily.xp += n;
    state.history[t] = (state.history[t] || 0) + n;
    if (state.streak.last !== t) {
      state.streak.count = state.streak.last === yesterday() ? state.streak.count + 1 : 1;
      state.streak.last = t;
    }
    save();
  }

  function dailyXp() { return state.daily.date === today() ? state.daily.xp : 0; }

  // ---------- SRS ----------
  function srsGet(id) { return state.srs[id]; }

  // correct: acertou de primeira? (false = errou pelo menos uma vez)
  function srsGrade(id, correct) {
    const now = Date.now();
    let c = state.srs[id];
    if (!c) {
      c = { reps: 0, interval: 0, ease: 2.5, due: now, lapses: 0, seen: now };
      state.srs[id] = c;
    }
    if (correct) {
      c.reps += 1;
      if (c.reps === 1) c.interval = 1;
      else if (c.reps === 2) c.interval = 3;
      else c.interval = Math.round(c.interval * c.ease);
      c.ease = Math.min(3, c.ease + 0.05);
      c.due = now + c.interval * DAY;
    } else {
      c.lapses += 1;
      c.reps = 0;
      c.interval = 0;
      c.ease = Math.max(1.3, c.ease - 0.2);
      c.due = now + 10 * 60 * 1000; // volta em 10 minutos
    }
  }

  function dueItems() {
    const now = Date.now();
    return Object.entries(state.srs)
      .filter(([id, c]) => c.due <= now && FL.course.items[id])
      .sort((a, b) => a[1].due - b[1].due)
      .map(([id]) => id);
  }
  function seenItems() { return Object.keys(state.srs).filter((id) => FL.course.items[id]); }

  // "Força" do item de 0 a 4 (pra mostrar barrinhas)
  function strength(id) {
    const c = state.srs[id];
    if (!c) return 0;
    if (c.interval >= 21) return 4;
    if (c.interval >= 7) return 3;
    if (c.interval >= 3) return 2;
    return 1;
  }

  function addMistake(m) {
    state.mistakes.unshift({ ...m, when: Date.now() });
    state.mistakes = state.mistakes.slice(0, 200);
    save();
  }

  function lessonDone(id) { return (state.lessons[id] || 0) > 0; }
  function completeLesson(id) { state.lessons[id] = (state.lessons[id] || 0) + 1; save(); }

  function isUnlocked(lessonId) {
    const order = FL.course.order;
    const i = order.indexOf(lessonId);
    if (i <= 0) return true;
    return lessonDone(order[i - 1]) || lessonDone(lessonId);
  }

  function exportData() { return JSON.stringify(state, null, 2); }
  function importData(json) {
    const s = JSON.parse(json);
    if (typeof s !== 'object' || !s) throw new Error('arquivo inválido');
    state = { ...structuredClone(DEFAULTS), ...s, settings: { ...DEFAULTS.settings, ...(s.settings || {}) } };
    save();
  }
  function reset() { state = structuredClone(DEFAULTS); save(); }

  FL.store = {
    get state() { return state; },
    save, today, checkStreak, addXp, dailyXp,
    srsGet, srsGrade, dueItems, seenItems, strength,
    addMistake, lessonDone, completeLesson, isUnlocked,
    exportData, importData, reset,
  };
})();
