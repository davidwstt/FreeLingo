// Tela de lição: roda a fila de exercícios, mostra acerto/erro e salva o progresso
window.FL = window.FL || {};

(function () {
  const C = () => FL.course;
  const esc = (s) => FL.ex.esc(s);

  // Sonzinho de acerto/erro (sem arquivo de áudio)
  let actx = null;
  function beep(ok) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const notes = ok ? [660, 880] : [220, 180];
      notes.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = ok ? 'sine' : 'square';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, actx.currentTime + i * 0.09);
        g.gain.exponentialRampToValueAtTime(ok ? 0.15 : 0.05, actx.currentTime + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + i * 0.09 + 0.16);
        o.connect(g); g.connect(actx.destination);
        o.start(actx.currentTime + i * 0.09); o.stop(actx.currentTime + i * 0.09 + 0.18);
      });
    } catch (e) { /* sem áudio */ }
  }

  // Texto do exercício (usado pra pedir explicação à IA)
  function questionText(ex) {
    const it = C().items[ex.itemId];
    if (ex.type === 'choice') {
      if (ex.dir === 'k2r') return `Qual é o som de ${it.jp}?`;
      if (ex.dir === 'r2k') return `Qual letra tem o som "${it.romaji}"?`;
      if (ex.dir === 'j2p') return `O que significa ${it.jp} (${it.kana})?`;
      if (ex.dir === 'p2j') return `Como se diz "${it.pt}" em japonês?`;
      if (ex.dir === 'listen') return `Ouvir o áudio "${it.kana}" e escolher a palavra certa`;
    }
    if (ex.type === 'type') return `Escrever a leitura de ${it.jp}`;
    if (ex.type === 'build') return ex.lang === 'pt' ? `Traduzir pro português: ${it.jp}` : `Montar em japonês: "${it.pt}"`;
    if (ex.type === 'speak') return `Falar em japonês a palavra "${it.pt}" (${it.jp})`;
    return '';
  }

  function start(opts) {
    const root = document.getElementById('app');
    const queue = opts.exercises.slice();
    if (!queue.length) { opts.onExit && opts.onExit(); return; }
    const total = queue.length;
    let solved = 0, pos = 0, combo = 0, bestCombo = 0, attempts = 0, firstOk = 0;
    const firstResult = {}; // itemId -> acertou na primeira?
    const t0 = Date.now();
    let phase = 'answer';
    let current = null;

    root.innerHTML = `
      <div class="lesson">
        <header class="l-head">
          <button class="icon x" title="Sair">✕</button>
          <div class="bar"><div class="fill"></div></div>
          <span class="combo"></span>
        </header>
        <main class="ex-area"></main>
        <footer class="foot">
          <div class="fb"></div>
          <div class="foot-row"><button class="btn primary main-btn" disabled>Verificar</button></div>
        </footer>
      </div>`;
    const area = root.querySelector('.ex-area');
    const foot = root.querySelector('.foot');
    const fb = root.querySelector('.fb');
    const btn = root.querySelector('.main-btn');
    const fill = root.querySelector('.fill');
    const comboEl = root.querySelector('.combo');

    root.querySelector('.x').onclick = () => {
      if (confirm('Sair da lição? O progresso desta lição será perdido.')) cleanup(true);
    };

    function setProgress() { fill.style.width = Math.round((solved / total) * 100) + '%'; }

    const ctx = {
      ready(on, label) {
        if (label === null) { btn.style.visibility = 'hidden'; return; }
        btn.style.visibility = 'visible';
        btn.disabled = !on;
        btn.textContent = label || 'Verificar';
      },
      done(result) { showResult(result); },
    };

    function next() {
      phase = 'answer';
      foot.className = 'foot';
      fb.innerHTML = '';
      FL.speech.stop();
      if (pos >= queue.length) return finish();
      current = queue[pos++];
      // "Não posso falar agora": pula os outros cards de fala desta lição
      if (current.type === 'speak' && FL.micPausedUntil > Date.now()) { solved++; setProgress(); return next(); }
      area.innerHTML = '';
      area.classList.remove('slide-in'); void area.offsetWidth; area.classList.add('slide-in');
      ctx.ready(false);
      FL.ex.render(current, area, ctx);
    }

    function record(itemId, ok) {
      if (!(itemId in firstResult)) firstResult[itemId] = ok;
      else if (!ok) firstResult[itemId] = false;
    }

    function showResult(r) {
      phase = 'feedback';
      const ex = current;
      if (r.intro) { solved++; setProgress(); next(); return; }
      attempts++;
      if (r.match) {
        ex.itemIds.forEach((id) => record(id, !r.wrongIds.includes(id)));
      } else if (!r.skipped) {
        record(ex.itemId, r.ok);
      }
      if (r.ok) {
        solved++; combo++; firstOk++;
        bestCombo = Math.max(bestCombo, combo);
      } else {
        combo = 0;
        ex.fails = (ex.fails || 0) + 1;
        // volta no final da lição (sem perder vida). Card de fala volta só uma vez.
        if (ex.type !== 'speak' || ex.fails < 2) queue.push(ex);
        else solved++;
        FL.store.addMistake({ itemId: ex.itemId, type: ex.type, given: r.given || '', expected: r.expected || '' });
      }
      setProgress();
      comboEl.textContent = combo >= 3 ? `🔥 ${combo} seguidas` : '';
      beep(r.ok);
      area.querySelectorAll('button.opt, button.tile, .type-in').forEach((b) => { b.disabled = true; });
      if (ex.type === 'choice') {
        area.querySelectorAll('.opt').forEach((b) => {
          if (b.dataset.id === ex.itemId) b.classList.add('right');
          else if (b.dataset.id === r.pickedId) b.classList.add('wrong');
        });
      }

      const it = C().items[ex.itemId];
      const parts = [];
      if (r.ok) {
        const praise = ['Muito bem!', 'Isso aí!', 'Perfeito!', 'Mandou bem!', 'Certo!'];
        parts.push(`<div class="fb-title">✅ ${r.skipped ? 'Sem problema, depois a gente pratica a fala.' : praise[Math.floor(Math.random() * praise.length)]}</div>`);
        if (r.warn) parts.push(`<div class="fb-line">${r.warn}</div>`);
        if (ex.type === 'build' && ex.lang === 'pt' && FL.ex.normPt(r.given) !== FL.ex.normPt(it.pt)) {
          parts.push(`<div class="fb-line">Outra forma: <b>${esc(it.pt)}</b></div>`);
        }
        if (ex.type === 'speak' || (ex.type === 'build' && ex.lang === 'pt')) {
          parts.push(`<div class="fb-line jp-line">${FL.ex.jpHtml(it)} <span class="muted">${esc(it.romaji || '')}</span></div>`);
        }
      } else {
        parts.push('<div class="fb-title">❌ Resposta certa:</div>');
        if (r.diff) {
          parts.push(`<div class="fb-line big">${r.diff.expected}</div>`);
          parts.push(`<div class="fb-line">Você: ${r.diff.given || '<i>(vazio)</i>'}</div>`);
        } else {
          parts.push(`<div class="fb-line big">${it.type === 'sentence' && ex.lang === 'pt' ? esc(it.pt) : (ex.type === 'choice' && (ex.dir === 'k2r' || ex.dir === 'j2p')) ? esc(r.expected) : FL.ex.jpHtml(it)}</div>`);
          if (r.given) parts.push(`<div class="fb-line">Você: ${esc(r.given)}</div>`);
        }
        const extra = [];
        if (it.type !== 'kana' && !(ex.type === 'choice' && ex.dir === 'j2p')) extra.push(`<b>${esc(it.romaji || '')}</b> = ${esc(it.pt)}`);
        if (it.type === 'kana') extra.push(`<b>${esc(it.jp)}</b> = ${esc(it.romaji)}`);
        if (ex.type === 'choice' && r.pickedId && r.pickedId !== it.id) {
          const p = C().items[r.pickedId];
          if (p) extra.push(`Você escolheu <b>${p.type === 'kana' ? esc(p.jp) + ' (' + esc(p.romaji) + ')' : esc(p.jp) + ' = ' + esc(p.pt)}</b>`);
        }
        extra.forEach((x) => parts.push(`<div class="fb-line">${x}</div>`));
        if (it.note) parts.push(`<div class="fb-line">💡 ${esc(it.note)}</div>`);
        parts.push('<button class="link ask-ai">🤖 Por que errei?</button><div class="ai-out"></div>');
      }
      fb.innerHTML = parts.join('');
      foot.className = 'foot ' + (r.ok ? 'good' : 'bad');
      btn.style.visibility = 'visible';
      btn.disabled = false;
      btn.textContent = 'Continuar';
      const ask = fb.querySelector('.ask-ai');
      if (ask) {
        ask.onclick = async () => {
          ask.disabled = true;
          const out = fb.querySelector('.ai-out');
          out.textContent = 'Pensando...';
          try {
            await FL.ai.explainMistake({ question: questionText(ex), given: r.given, expected: r.expected + (it.kana ? ` (${it.kana} / ${it.romaji})` : '') },
              (full) => { out.textContent = full; });
          } catch (e) { out.textContent = FL.ai.errorText(e); }
        };
      }
      btn.focus();
    }

    btn.onclick = () => {
      if (btn.disabled) return;
      if (phase === 'answer') showResult(FL.ex.check(current));
      else next();
    };

    function onKey(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        if (document.activeElement && document.activeElement.classList.contains('ask-ai')) return;
        e.preventDefault(); btn.click(); return;
      }
      if (phase === 'answer' && /^[1-9]$/.test(e.key) && document.activeElement?.tagName !== 'INPUT') {
        const o = area.querySelectorAll('.options .opt')[Number(e.key) - 1];
        if (o) o.click();
      }
    }
    document.addEventListener('keydown', onKey);

    function cleanup(exited) {
      document.removeEventListener('keydown', onKey);
      FL.speech.stop();
      if (exited && opts.onExit) opts.onExit();
    }

    function finish() {
      document.removeEventListener('keydown', onKey);
      Object.entries(firstResult).forEach(([id, ok]) => FL.store.srsGrade(id, ok));
      const acc = attempts ? Math.round((firstOk / attempts) * 100) : 100;
      let xp = opts.xp != null ? opts.xp : 10;
      if (acc === 100 && attempts > 0) xp += 5;
      if (opts.lessonId) FL.store.completeLesson(opts.lessonId);
      FL.store.addXp(xp);
      FL.store.save();
      const secs = Math.round((Date.now() - t0) / 1000);
      const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
      root.innerHTML = `
        <div class="done-screen">
          <div class="done-emoji">${acc === 100 ? '🏆' : acc >= 80 ? '🎉' : '💪'}</div>
          <h1>${acc === 100 ? 'Lição perfeita!' : 'Lição concluída!'}</h1>
          <div class="stats">
            <div class="stat xp"><span>XP</span><b>+${xp}</b></div>
            <div class="stat acc"><span>Precisão</span><b>${acc}%</b></div>
            <div class="stat time"><span>Tempo</span><b>${mm}:${ss}</b></div>
          </div>
          <p class="muted">🔥 Ofensiva: ${FL.store.state.streak.count} dia(s) · Melhor sequência: ${bestCombo}</p>
          <button class="btn primary big done-btn">Continuar</button>
        </div>`;
      const b = root.querySelector('.done-btn');
      b.focus();
      b.onclick = () => opts.onExit && opts.onExit();
    }

    FL.lesson.current = () => current; // usado nos testes
    next();
  }

  FL.lesson = { start };
})();
