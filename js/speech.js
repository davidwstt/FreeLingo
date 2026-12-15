// Voz: falar japonês (TTS) e ouvir o microfone (reconhecimento de fala)
window.FL = window.FL || {};

(function () {
  const synth = window.speechSynthesis;
  let voices = [];

  function loadVoices() {
    if (!synth) return;
    voices = synth.getVoices().filter((v) => /^ja/i.test(v.lang));
  }
  if (synth) {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
  }

  function pickVoice() {
    const wanted = FL.store.state.settings.voice;
    if (wanted) {
      const v = voices.find((x) => x.name === wanted);
      if (v) return v;
    }
    // vozes que costumam soar melhor
    const pref = ['Nanami', 'Google 日本語', 'Kyoko', 'Haruka', 'Ayumi', 'Keita', 'Otoya'];
    for (const p of pref) {
      const v = voices.find((x) => x.name.includes(p));
      if (v) return v;
    }
    return voices[0] || null;
  }

  function canSpeak() { return !!synth; }

  function speak(text, opts = {}) {
    if (!synth || !text) return Promise.resolve();
    return new Promise((resolve) => {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      const v = pickVoice();
      if (v) u.voice = v;
      u.rate = opts.slow ? 0.6 : (FL.store.state.settings.rate || 0.9);
      u.onend = resolve;
      u.onerror = resolve;
      synth.speak(u);
      // alguns navegadores não disparam onend
      setTimeout(resolve, 8000);
    });
  }

  // ---------- Reconhecimento de fala ----------
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  function canListen() { return !!Rec; }

  let current = null;
  // Retorna uma lista de possibilidades do que foi falado
  function listen() {
    return new Promise((resolve, reject) => {
      if (!Rec) { reject(new Error('sem-suporte')); return; }
      try { if (current) current.abort(); } catch (e) { /* ignora */ }
      const r = new Rec();
      current = r;
      r.lang = 'ja-JP';
      r.interimResults = false;
      r.maxAlternatives = 5;
      r.continuous = false;
      let done = false;
      r.onresult = (ev) => {
        done = true;
        const res = ev.results[0];
        const alts = [];
        for (let i = 0; i < res.length; i++) alts.push(res[i].transcript);
        resolve(alts);
      };
      r.onerror = (ev) => { done = true; reject(new Error(ev.error || 'erro')); };
      r.onend = () => { if (!done) resolve([]); current = null; };
      r.start();
    });
  }
  function stop() { try { if (current) current.stop(); } catch (e) { /* ignora */ } }

  function listVoices() { return voices.slice(); }

  FL.speech = { speak, canSpeak, listen, stop, canListen, listVoices };
})();
