// Exercícios: gerar, desenhar na tela e corrigir
window.FL = window.FL || {};

(function () {
  const K = FL.kana;
  const C = () => FL.course;
  const S = () => FL.store.state.settings;

  // ---------- utilidades ----------
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sample = (a, n) => shuffle(a).slice(0, n);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hasKanji = (s) => /[一-龯㐀-䶿々]/.test(s);
  const isLatin = (s) => /[a-z]/i.test(s);

  // Furigana só em cima do kanji: 食べます + たべます -> <ruby>食<rt>た</rt></ruby>べます
  function ruby(jp, reading) {
    if (!reading || !hasKanji(jp) || !S().furigana) return esc(jp);
    const a = jp, b = reading;
    let p = 0;
    while (p < a.length && p < b.length && K.toHiragana(a[p]) === K.toHiragana(b[p]) && !hasKanji(a[p])) p++;
    let s = 0;
    while (s < a.length - p && s < b.length - p && K.toHiragana(a[a.length - 1 - s]) === K.toHiragana(b[b.length - 1 - s]) && !hasKanji(a[a.length - 1 - s])) s++;
    const midA = a.slice(p, a.length - s), midB = b.slice(p, b.length - s);
    return esc(a.slice(0, p)) + `<ruby>${esc(midA)}<rt>${esc(midB)}</rt></ruby>` + esc(a.slice(a.length - s));
  }

  function jpHtml(it) {
    if (it.type === 'sentence') {
      return it.tokens.map((t) => (t.r ? ruby(t.t, t.r) : esc(t.t))).join('');
    }
    return ruby(it.jp, it.kana);
  }
  function romajiHtml(it, force) {
    if (!S().romaji && !force) return '';
    return `<div class="romaji">${esc(it.romaji || '')}</div>`;
  }
  function audioText(it) { return it.type === 'sentence' ? it.jp : it.kana; }

  // ---------- normalização ----------
  function normJp(s) {
    return K.toHiragana(String(s).normalize('NFKC'))
      .replace(/[\s。、！？!?.,・「」『』〜~]/g, '')
      .replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0));
  }
  function normPt(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[.,!?¿¡;:"'()]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function normRomaji(s) {
    return String(s).toLowerCase().replace(/[āâ]/g, 'aa').replace(/[īî]/g, 'ii').replace(/[ūû]/g, 'uu').replace(/[ēê]/g, 'ee').replace(/[ōô]/g, 'ou')
      .replace(/[\s'\-.,!?]/g, '');
  }
  // versão "relaxada": ignora vogal longa e consoante dobrada (vira aviso, não erro)
  function loose(r) { return normRomaji(r).replace(/ou/g, 'o').replace(/(.)\1+/g, '$1').replace(/m(?=[bpm])/g, 'n'); }

  // ---------- diferença entre resposta dada e certa (LCS) ----------
  function diff(given, expected) {
    const n = given.length, m = expected.length;
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = given[i] === expected[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
    const g = [], e = [];
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (given[i] === expected[j]) { g.push([given[i], 'ok']); e.push([expected[j], 'ok']); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { g.push([given[i], 'bad']); i++; }
      else { e.push([expected[j], 'miss']); j++; }
    }
    while (i < n) g.push([given[i++], 'bad']);
    while (j < m) e.push([expected[j++], 'miss']);
    return { g, e };
  }
  function diffHtml(given, expected, sep) {
    const d = diff(given, expected);
    const paint = (arr) => arr.map(([t, k]) => `<span class="d-${k}">${esc(t)}</span>`).join(sep);
    return { given: paint(d.g), expected: paint(d.e) };
  }

  // ---------- distratores (opções erradas) ----------
  function pool(it) {
    const all = Object.values(C().items);
    if (it.type === 'kana') return all.filter((x) => x.type === 'kana' && x.script === it.script);
    return all.filter((x) => x.type === it.type);
  }
  function distractors(it, field, n, prefer = []) {
    const val = (x) => (field === 'pt' ? normPt(x.pt) : String(x[field]));
    const mine = val(it);
    const used = new Set([mine]);
    if (field === 'pt') (it.ptAlt || []).forEach((p) => used.add(normPt(p)));
    const out = [];
    const meanings = (x) => [x.pt, ...(x.ptAlt || [])].map(normPt);
    const clash = (x) => it.type === 'vocab' && (meanings(x).includes(normPt(it.pt)) || meanings(it).includes(normPt(x.pt)));
    const tryAdd = (x) => {
      if (out.length >= n || x.id === it.id || clash(x)) return;
      const v = val(x);
      if (used.has(v)) return;
      used.add(v); out.push(x);
    };
    shuffle(prefer.map((id) => C().items[id]).filter(Boolean)).forEach(tryAdd);
    shuffle(pool(it)).forEach(tryAdd);
    return out;
  }

  // ---------- geradores ----------
  let uid = 0;
  const mk = (type, it, extra) => ({ key: 'ex' + (++uid), type, itemId: it.id, ...extra });

  function intro(it) { return mk('intro', it, {}); }

  // Escolha múltipla. dir: 'k2r' kana->romaji, 'r2k' romaji->kana, 'j2p' japonês->português,
  // 'p2j' português->japonês, 'listen' ouvir->japonês, 'emoji' figura->japonês
  function choice(it, dir, prefer) {
    const n = 3;
    let field = 'jp';
    if (dir === 'k2r' || it.type === 'kana') field = 'romaji';
    if (dir === 'j2p') field = 'pt';
    const wrong = distractors(it, field, n, prefer);
    const opts = shuffle([it, ...wrong]).map((x) => ({ id: x.id }));
    return mk('choice', it, { dir, options: opts });
  }

  function typeAnswer(it) { return mk('type', it, {}); }

  function match(its) {
    const list = its.slice(0, 5);
    return mk('match', list[0], { itemIds: list.map((x) => x.id) });
  }

  function speakCard(it) { return mk('speak', it, {}); }

  // Montar frase com blocos. lang: 'pt' (traduzir pro português) ou 'jp' (montar em japonês)
  function build(it, lang, listen) {
    const sentences = Object.values(C().items).filter((x) => x.type === 'sentence' && x.id !== it.id);
    let answer, extras;
    if (lang === 'pt') {
      answer = it.pt.replace(/[.,!?]/g, '').split(' ');
      const words = new Set(answer.map(normPt));
      extras = [];
      shuffle(sentences).forEach((s) => s.pt.replace(/[.,!?]/g, '').split(' ').forEach((w) => {
        if (!words.has(normPt(w)) && extras.length < 4) { words.add(normPt(w)); extras.push(w); }
      }));
    } else {
      answer = it.tokens.map((t) => t.t);
      const have = new Set(answer);
      extras = [];
      shuffle(sentences).forEach((s) => s.tokens.forEach((t) => {
        if (!have.has(t.t) && extras.length < 3) { have.add(t.t); extras.push(t.t); }
      }));
    }
    // leitura (furigana) de cada bloco em japonês
    const readings = {};
    if (lang === 'jp') Object.values(C().items).forEach((x) => x.type === 'sentence' && x.tokens.forEach((t) => { if (t.r) readings[t.t] = t.r; }));
    const tiles = shuffle(answer.concat(extras)).map((w, i) => ({ i, w, r: readings[w] || '' }));
    return mk('build', it, { lang, listen: !!listen, tiles, answer });
  }

  const canTalk = () => S().mic && FL.speech.canListen() && !(FL.micPausedUntil > Date.now());

  // Exercícios de "revisão" para um item já conhecido (escolhe um tipo aleatório)
  function reviewExercise(it, prefer) {
    if (it.type === 'kana') {
      return sample([
        () => choice(it, 'k2r', prefer), () => choice(it, 'r2k', prefer),
        () => choice(it, 'listen', prefer), () => typeAnswer(it),
      ], 1)[0]();
    }
    if (it.type === 'vocab') {
      const opts = [
        () => choice(it, 'j2p', prefer), () => choice(it, 'p2j', prefer),
        () => choice(it, 'listen', prefer), () => typeAnswer(it),
      ];
      if (it.speak && canTalk()) opts.push(() => speakCard(it), () => speakCard(it));
      return sample(opts, 1)[0]();
    }
    return sample([() => build(it, 'pt'), () => build(it, 'jp'), () => build(it, 'jp', true)], 1)[0]();
  }

  // Monta a lista de exercícios de uma lição
  function forLesson(lesson) {
    const items = lesson.items.map((id) => C().items[id]).filter(Boolean);
    const isNew = (it) => !lesson.review && !FL.store.srsGet(it.id);
    const prefer = lesson.items;
    const exs = [];

    if (lesson.kind === 'kana') {
      if (lesson.review) {
        sample(items, 10).forEach((it) => exs.push(reviewExercise(it, prefer)));
        exs.push(match(sample(items, 5)));
        exs.push(match(sample(items, 5)));
        return shuffle(exs);
      }
      const head = [];
      items.forEach((it) => {
        if (isNew(it)) head.push(intro(it));
        head.push(choice(it, 'k2r', prefer));
      });
      const rest = [];
      items.forEach((it) => rest.push(choice(it, 'r2k', prefer)));
      sample(items, Math.ceil(items.length / 2)).forEach((it) => rest.push(choice(it, 'listen', prefer)));
      sample(items, 3).forEach((it) => rest.push(typeAnswer(it)));
      rest.push(match(sample(items, 5)));
      return head.concat(shuffle(rest)).slice(0, 22);
    }

    if (lesson.kind === 'vocab') {
      const head = [];
      items.forEach((it) => {
        if (isNew(it)) head.push(intro(it));
        head.push(choice(it, 'j2p', prefer));
      });
      const rest = [];
      items.forEach((it) => {
        rest.push(choice(it, 'p2j', prefer));
        rest.push(choice(it, 'listen', prefer));
        if (it.speak && canTalk()) rest.push(speakCard(it));
      });
      sample(items, 2).forEach((it) => rest.push(typeAnswer(it)));
      rest.push(match(items));
      return head.concat(shuffle(rest));
    }

    if (lesson.kind === 'sentence') {
      const rest = [];
      items.forEach((it) => {
        rest.push(build(it, 'pt'));
        rest.push(build(it, 'jp'));
      });
      sample(items, 2).forEach((it) => rest.push(build(it, 'jp', true)));
      // aquecimento com palavras da unidade
      const words = (lesson.words || []).map((id) => C().items[id]).filter(Boolean);
      const warm = sample(words, 3).map((w) => choice(w, 'j2p', lesson.words));
      return warm.concat(shuffle(rest));
    }

    // mista (revisão da unidade)
    const vocab = items.filter((x) => x.type !== 'sentence');
    const sents = items.filter((x) => x.type === 'sentence');
    sample(vocab, 8).forEach((it) => exs.push(reviewExercise(it, prefer)));
    sample(sents, 4).forEach((it) => exs.push(reviewExercise(it, prefer)));
    if (vocab.length >= 3) exs.push(match(sample(vocab, 5)));
    return shuffle(exs);
  }

  // Sessão de revisão (SRS) com itens já vistos
  function forReview(itemIds, max = 15) {
    const its = itemIds.map((id) => C().items[id]).filter(Boolean).slice(0, max);
    const exs = its.map((it) => reviewExercise(it, itemIds));
    const forMatch = its.filter((x) => x.type !== 'sentence');
    if (forMatch.length >= 4) exs.push(match(sample(forMatch, 5)));
    return shuffle(exs);
  }

  function forSpeaking(itemIds, max = 10) {
    return sample(itemIds, max).map((id) => speakCard(C().items[id]));
  }

  // ---------- desenhar ----------
  function playBtn(text, slow) {
    return `<button class="play${slow ? ' slow' : ''}" data-say="${esc(text)}" ${slow ? 'data-slow="1"' : ''} title="${slow ? 'Devagar' : 'Ouvir'}">${slow ? '🐢' : '🔊'}</button>`;
  }
  function wirePlay(root) {
    root.querySelectorAll('[data-say]').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); FL.speech.speak(b.dataset.say, { slow: !!b.dataset.slow }); };
    });
  }

  const TITLES = {
    intro: 'Nova palavra',
    k2r: 'Qual é o som?', r2k: 'Escolha a letra certa', j2p: 'O que significa?', p2j: 'Como se diz em japonês?',
    listen: 'O que você ouviu?', emoji: 'O que é isso?',
    type: 'Escreva a leitura', match: 'Junte os pares', speak: 'Fale em japonês',
    buildpt: 'Traduza esta frase', buildjp: 'Monte a frase em japonês', buildlisten: 'Monte o que você ouviu',
  };

  function optionLabel(ex, x) {
    if (ex.dir === 'k2r') return `<span class="opt-lat">${esc(x.romaji)}</span>`;
    if (ex.dir === 'j2p') return `<span class="opt-lat">${esc(x.pt)}</span>`;
    // japonês
    return `<span class="opt-jp">${jpHtml(x)}</span>`;
  }

  function render(ex, root, ctx) {
    const it = C().items[ex.itemId];
    ex.value = null;
    const titleKey = ex.type === 'choice' ? ex.dir : ex.type === 'build' ? (ex.listen ? 'buildlisten' : 'build' + ex.lang) : ex.type;
    let title = TITLES[titleKey] || '';
    if (ex.type === 'intro' && it.type === 'kana') title = 'Nova letra';
    if (ex.type === 'type' && it.type === 'kana') title = 'Escreva o som em romaji';
    const html = [`<h2 class="ex-title">${title}</h2>`];

    if (ex.type === 'intro') {
      if (it.type === 'kana') {
        html.push(`<div class="intro-card">
          <div class="big-kana">${esc(it.jp)}</div>
          <div class="romaji big">${esc(it.romaji)}</div>
          ${playBtn(it.kana)}
          ${it.note ? `<p class="note">💡 ${esc(it.note)}</p>` : ''}
        </div>`);
      } else {
        html.push(`<div class="intro-card">
          <div class="emoji">${it.emoji || ''}</div>
          <div class="jp big">${jpHtml(it)}</div>
          ${romajiHtml(it, true)}
          <div class="pt">${esc(it.pt)}</div>
          ${playBtn(audioText(it))} ${playBtn(audioText(it), true)}
          ${it.note ? `<p class="note">💡 ${esc(it.note)}</p>` : ''}
        </div>`);
      }
      root.innerHTML = html.join('');
      wirePlay(root);
      ctx.ready(true, 'Continuar');
      if (S().autoplay) FL.speech.speak(audioText(it));
      return;
    }

    if (ex.type === 'choice') {
      let q = '';
      if (ex.dir === 'k2r') q = `<div class="q-kana">${esc(it.jp)}</div>`;
      if (ex.dir === 'r2k') q = `<div class="q-lat">${esc(it.romaji)}</div>`;
      if (ex.dir === 'j2p') q = `<div class="q-jp">${jpHtml(it)} ${playBtn(audioText(it))}</div>${romajiHtml(it)}`;
      if (ex.dir === 'p2j') q = `<div class="q-lat">${it.emoji ? `<span class="q-emoji">${it.emoji}</span>` : ''}${esc(it.pt)}</div>`;
      if (ex.dir === 'listen') q = `<div class="q-listen">${playBtn(audioText(it))} ${playBtn(audioText(it), true)}</div>`;
      html.push(`<div class="question">${q}</div><div class="options ${ex.dir === 'k2r' || ex.dir === 'r2k' || ex.dir === 'listen' ? 'grid2' : ''}">`);
      ex.options.forEach((o, i) => {
        const x = C().items[o.id];
        html.push(`<button class="opt" data-id="${o.id}"><span class="num">${i + 1}</span>${optionLabel(ex, x)}</button>`);
      });
      html.push('</div>');
      root.innerHTML = html.join('');
      wirePlay(root);
      root.querySelectorAll('.opt').forEach((b) => {
        b.onclick = () => {
          root.querySelectorAll('.opt').forEach((x) => x.classList.remove('sel'));
          b.classList.add('sel');
          ex.value = b.dataset.id;
          ctx.ready(true);
          if (ex.dir !== 'k2r' && ex.dir !== 'j2p') {
            const x = C().items[b.dataset.id];
            if (S().autoplay) FL.speech.speak(audioText(x));
          }
        };
      });
      if ((ex.dir === 'listen' || ex.dir === 'j2p' || ex.dir === 'k2r') && S().autoplay) FL.speech.speak(audioText(it));
      return;
    }

    if (ex.type === 'type') {
      const isKana = it.type === 'kana';
      html.push(`<div class="question"><div class="${isKana ? 'q-kana' : 'q-jp'}">${isKana ? esc(it.jp) : jpHtml(it)} ${playBtn(audioText(it))}</div>
        ${isKana ? '' : `<div class="pt muted">${esc(it.pt)}</div>`}</div>
        <input class="type-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${isKana ? 'ex: ka' : 'em romaji ou kana (ex: neko)'}">
        <div class="type-preview muted"></div>`);
      root.innerHTML = html.join('');
      wirePlay(root);
      const inp = root.querySelector('.type-in');
      const prev = root.querySelector('.type-preview');
      inp.oninput = () => {
        ex.value = inp.value;
        ctx.ready(inp.value.trim().length > 0);
        prev.textContent = !isKana && isLatin(inp.value) ? '→ ' + K.romajiToHiragana(inp.value) : '';
      };
      setTimeout(() => inp.focus(), 50);
      return;
    }

    if (ex.type === 'match') {
      const its = ex.itemIds.map((id) => C().items[id]);
      const leftLabel = (x) => `<span class="opt-jp">${x.type === 'kana' ? esc(x.jp) : jpHtml(x)}</span>`;
      const rightLabel = (x) => `<span class="opt-lat">${esc(x.type === 'kana' ? x.romaji : x.pt)}</span>`;
      const L = shuffle(its), R = shuffle(its);
      html.push('<div class="match"><div class="col">');
      L.forEach((x) => html.push(`<button class="opt m" data-side="L" data-id="${x.id}">${leftLabel(x)}</button>`));
      html.push('</div><div class="col">');
      R.forEach((x) => html.push(`<button class="opt m" data-side="R" data-id="${x.id}">${rightLabel(x)}</button>`));
      html.push('</div></div>');
      root.innerHTML = html.join('');
      let sel = { L: null, R: null };
      let left = its.length;
      ex.wrongIds = new Set();
      root.querySelectorAll('.m').forEach((b) => {
        b.onclick = () => {
          if (b.classList.contains('done')) return;
          const side = b.dataset.side;
          if (sel[side]) sel[side].classList.remove('sel');
          sel[side] = b; b.classList.add('sel');
          if (side === 'L' && S().autoplay) FL.speech.speak(audioText(C().items[b.dataset.id]));
          if (sel.L && sel.R) {
            const a = sel.L, z = sel.R;
            if (a.dataset.id === z.dataset.id) {
              a.classList.add('done'); z.classList.add('done');
              a.classList.remove('sel'); z.classList.remove('sel');
              left -= 1;
              if (left === 0) ctx.done({ ok: true, match: true, wrongIds: [...ex.wrongIds] });
            } else {
              ex.wrongIds.add(a.dataset.id); ex.wrongIds.add(z.dataset.id);
              a.classList.add('shake'); z.classList.add('shake');
              setTimeout(() => { a.classList.remove('shake', 'sel'); z.classList.remove('shake', 'sel'); }, 450);
            }
            sel = { L: null, R: null };
          }
        };
      });
      ctx.ready(false, null);
      return;
    }

    if (ex.type === 'build') {
      let q;
      if (ex.lang === 'pt') q = `<div class="q-jp">${jpHtml(it)} ${playBtn(audioText(it))} ${playBtn(audioText(it), true)}</div>${romajiHtml(it)}`;
      else if (ex.listen) q = `<div class="q-listen">${playBtn(audioText(it))} ${playBtn(audioText(it), true)}</div>`;
      else q = `<div class="q-lat">${esc(it.pt)}</div>`;
      html.push(`<div class="question">${q}</div>
        <div class="answer-line"></div>
        <div class="bank"></div>`);
      root.innerHTML = html.join('');
      wirePlay(root);
      const line = root.querySelector('.answer-line');
      const bank = root.querySelector('.bank');
      const chosen = [];
      const tileHtml = (t) => (ex.lang === 'jp' ? ruby(t.w, t.r) : esc(t.w));
      const redraw = () => {
        line.innerHTML = '';
        bank.innerHTML = '';
        chosen.forEach((t, idx) => {
          const b = document.createElement('button');
          b.className = 'tile' + (ex.lang === 'jp' ? ' jp' : '');
          b.innerHTML = tileHtml(t);
          b.onclick = () => { chosen.splice(idx, 1); redraw(); };
          line.appendChild(b);
        });
        ex.tiles.forEach((t) => {
          const b = document.createElement('button');
          const used = chosen.includes(t);
          b.className = 'tile' + (ex.lang === 'jp' ? ' jp' : '') + (used ? ' used' : '');
          b.innerHTML = tileHtml(t);
          b.dataset.w = t.w;
          b.disabled = used;
          b.onclick = () => {
            chosen.push(t); redraw();
            if (ex.lang === 'jp' && S().autoplay) FL.speech.speak(t.w);
          };
          bank.appendChild(b);
        });
        ex.value = chosen.map((t) => t.w);
        ctx.ready(chosen.length > 0);
      };
      redraw();
      if (S().autoplay && ex.lang === 'pt' || ex.listen) FL.speech.speak(audioText(it));
      return;
    }

    if (ex.type === 'speak') {
      html.push(`<div class="flip" tabindex="0">
          <div class="flip-inner">
            <div class="face front"><div class="emoji huge">${it.emoji || '❔'}</div><div class="muted">${esc(it.pt)}</div></div>
            <div class="face back">
              <div class="jp big">${jpHtml(it)}</div>
              <div class="kana-read">${esc(it.kana)}</div>
              ${romajiHtml(it, true)}
              <div class="pt">${esc(it.pt)}</div>
              ${playBtn(audioText(it))}
            </div>
          </div>
        </div>
        <div class="heard muted"></div>
        <div class="speak-actions">
          <button class="mic" title="Falar">🎤</button>
          <button class="link reveal">Não sei, mostrar</button>
          <button class="link nomic">Não posso falar agora</button>
        </div>`);
      root.innerHTML = html.join('');
      wirePlay(root);
      const flip = root.querySelector('.flip');
      const heard = root.querySelector('.heard');
      const mic = root.querySelector('.mic');
      let finished = false;
      const finish = (ok, given, extra = {}) => {
        if (finished) return;
        finished = true;
        flip.classList.add('flipped');
        if (S().autoplay) FL.speech.speak(audioText(it));
        ctx.done({ ok, given: given || '', expected: it.jp, ...extra });
      };
      mic.onclick = async () => {
        if (finished) return;
        if (!FL.speech.canListen()) { heard.textContent = 'Este navegador não tem reconhecimento de voz. Use o Chrome ou Edge.'; return; }
        mic.classList.add('on'); heard.textContent = 'Ouvindo... fale agora';
        try {
          const alts = await FL.speech.listen();
          mic.classList.remove('on');
          if (!alts.length) { heard.textContent = 'Não ouvi nada. Toque no 🎤 e tente de novo.'; return; }
          heard.textContent = 'Você disse: ' + alts[0];
          finish(speechMatches(it, alts), alts[0]);
        } catch (e) {
          mic.classList.remove('on');
          heard.textContent = e.message === 'not-allowed'
            ? 'O microfone foi bloqueado. Libere o microfone no cadeado da barra de endereço.'
            : 'Erro no microfone (' + e.message + '). Tente de novo.';
        }
      };
      root.querySelector('.reveal').onclick = () => finish(false, '(não sabia)');
      root.querySelector('.nomic').onclick = () => {
        FL.micPausedUntil = Date.now() + 15 * 60 * 1000; // sem microfone por 15 min
        finish(true, '', { skipped: true });
      };
      ctx.ready(false, null);
      return;
    }
  }

  function speechMatches(it, alts) {
    const targets = [it.jp, it.kana, ...(it.alt || [])].map(normJp).filter(Boolean);
    return alts.some((a) => {
      const h = normJp(a);
      return targets.some((t) => h === t || h.includes(t));
    });
  }

  // ---------- corrigir ----------
  function check(ex) {
    const it = C().items[ex.itemId];
    if (ex.type === 'intro') return { ok: true, intro: true };

    if (ex.type === 'choice') {
      const picked = C().items[ex.value];
      const ok = ex.value === it.id;
      const show = (x) => (ex.dir === 'k2r' ? x.romaji : ex.dir === 'j2p' ? x.pt : x.jp);
      return { ok, given: picked ? show(picked) : '', expected: show(it), pickedId: ex.value };
    }

    if (ex.type === 'type') {
      const raw = String(ex.value || '').trim();
      if (it.type === 'kana') {
        const g = isLatin(raw) ? normRomaji(raw) : K.kanaToRomaji(raw);
        const okList = [it.romaji, ...(it.alt || [])].map(normRomaji);
        // aceita "si" pra し, "tu" pra つ etc. comparando em kana
        const asKana = isLatin(raw) ? K.romajiToHiragana(normRomaji(raw)) : K.toHiragana(raw);
        const ok = okList.includes(g) || asKana === K.toHiragana(it.kana);
        const d = diffHtml([...g], [...it.romaji], '');
        return { ok, given: raw, expected: it.romaji, diff: ok ? null : d };
      }
      const asKana = isLatin(raw) ? K.romajiToHiragana(normRomaji(raw)) : normJp(raw);
      const targets = [it.kana, it.jp, ...(it.alt || [])].map(normJp);
      if (targets.includes(normJp(asKana)) || normRomaji(raw) === normRomaji(it.romaji)) {
        return { ok: true, given: raw, expected: it.kana };
      }
      if (isLatin(raw) && loose(raw) === loose(it.romaji)) {
        return { ok: true, typo: true, given: raw, expected: it.kana, warn: `Quase! O certo é <b>${esc(it.romaji)}</b> (${esc(it.kana)}). Cuidado com vogal longa e letra dobrada.` };
      }
      const d = diffHtml([...normJp(asKana)], [...normJp(it.kana)], '');
      return { ok: false, given: raw, expected: it.kana, diff: d };
    }

    if (ex.type === 'build') {
      const given = ex.value || [];
      if (ex.lang === 'jp') {
        const ok = normJp(given.join('')) === normJp(it.jp);
        return { ok, given: given.join(''), expected: it.jp, diff: ok ? null : diffHtml(given, ex.answer, ' ') };
      }
      const g = normPt(given.join(' '));
      const accepted = [it.pt, ...(it.ptAlt || [])].map(normPt);
      const ok = accepted.includes(g);
      return { ok, given: given.join(' '), expected: it.pt, diff: ok ? null : diffHtml(given, ex.answer, ' ') };
    }
    return { ok: false };
  }

  FL.ex = {
    forLesson, forReview, forSpeaking, render, check,
    jpHtml, ruby, esc, shuffle, sample, audioText, normPt, normJp,
  };
})();
