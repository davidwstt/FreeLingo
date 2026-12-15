// Telas do app: trilha, revisão, fala, IA, tabela de kana e ajustes
window.FL = window.FL || {};

(function () {
  const C = () => FL.course;
  const st = () => FL.store.state;
  const esc = (s) => FL.ex.esc(s);
  let tab = 'learn';

  const TABS = [
    ['learn', '🗺️', 'Aprender'],
    ['review', '🔁', 'Revisar'],
    ['speak', '🎤', 'Falar'],
    ['chat', '🤖', 'Conversar'],
    ['kana', 'あ', 'Kana'],
    ['settings', '⚙️', 'Ajustes'],
  ];

  function shell(inner) {
    const goal = st().goal, d = FL.store.dailyXp();
    const pct = Math.min(100, Math.round((d / goal) * 100));
    const due = FL.store.dueItems().length;
    return `
      <div class="shell">
        <nav class="nav">
          <div class="brand">🏮 <span>FreeLingo</span></div>
          ${TABS.map(([id, ic, label]) => `<button class="nav-btn ${tab === id ? 'active' : ''}" data-tab="${id}"><span class="ic">${ic}</span><span class="lb">${label}</span>${id === 'review' && due ? `<span class="badge">${due}</span>` : ''}</button>`).join('')}
        </nav>
        <div class="main">
          <div class="topbar">
            <span class="pill streak" title="Ofensiva">🔥 ${st().streak.count}</span>
            <span class="pill xp" title="XP total">⚡ ${st().xp}</span>
            <span class="pill goal" title="Meta do dia">🎯 <span class="goal-bar"><span style="width:${pct}%"></span></span> ${d}/${goal}</span>
          </div>
          <div class="view">${inner}</div>
        </div>
      </div>`;
  }

  function render() {
    FL.store.checkStreak();
    const app = document.getElementById('app');
    const views = { learn: viewLearn, review: viewReview, speak: viewSpeak, chat: viewChat, kana: viewKana, settings: viewSettings };
    const v = views[tab]();
    app.innerHTML = shell(v.html);
    app.querySelectorAll('.nav-btn').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; render(); window.scrollTo(0, 0); }; });
    v.wire && v.wire(app);
  }

  function runSession(opts) {
    FL.lesson.start({ ...opts, onExit: () => render() });
  }

  // ---------- modal simples ----------
  function modal(html, wire) {
    const m = document.createElement('div');
    m.className = 'modal-bg';
    m.innerHTML = `<div class="modal">${html}</div>`;
    document.body.appendChild(m);
    const close = () => m.remove();
    m.onclick = (e) => { if (e.target === m) close(); };
    m.querySelectorAll('[data-close]').forEach((b) => { b.onclick = close; });
    if (wire) wire(m, close);
    return close;
  }

  // ================= TRILHA =================
  function viewLearn() {
    const order = C().order;
    const currentId = order.find((id) => !FL.store.lessonDone(id)) || order[order.length - 1];
    const out = [];
    C().units.forEach((u, ui) => {
      const done = u.lessons.filter((l) => FL.store.lessonDone(l.id)).length;
      out.push(`<section class="unit u${ui % 6}">
        <div class="unit-head">
          <div><div class="unit-num">Unidade ${ui + 1}</div><h2>${esc(u.title)}</h2><div class="unit-prog">${done}/${u.lessons.length} lições</div></div>
          ${u.tip ? `<button class="btn ghost tip-btn" data-unit="${ui}">📖 Dica</button>` : ''}
        </div>
        <div class="path">`);
      u.lessons.forEach((l, li) => {
        const isDone = FL.store.lessonDone(l.id);
        const open = FL.store.isUnlocked(l.id);
        const cur = l.id === currentId;
        const offset = [0, 1, 2, 1, 0, -1, -2, -1][li % 8];
        const icon = isDone ? '★' : !open ? '🔒' : l.review ? '🏁' : l.kind === 'sentence' ? '💬' : '▶';
        out.push(`<div class="node-wrap" style="--off:${offset}">
          <button class="node ${isDone ? 'done' : ''} ${open ? '' : 'locked'} ${cur ? 'current' : ''}" data-lesson="${l.id}" ${open ? '' : 'disabled'}>${icon}</button>
          <div class="node-label">${esc(l.title)}</div>
          ${cur ? '<div class="start-bubble">COMEÇAR</div>' : ''}
        </div>`);
      });
      out.push('</div></section>');
    });
    return {
      html: `<div class="learn">${out.join('')}</div>`,
      wire(app) {
        app.querySelectorAll('.tip-btn').forEach((b) => {
          b.onclick = () => {
            const u = C().units[+b.dataset.unit];
            modal(`<h2>📖 ${esc(u.title)}</h2><div class="tip">${u.tip}</div><button class="btn primary" data-close>Entendi</button>`);
          };
        });
        app.querySelectorAll('.node:not(.locked)').forEach((b) => { b.onclick = () => openLesson(b.dataset.lesson); });
        const cur = app.querySelector('.node.current');
        if (cur) setTimeout(() => cur.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
      },
    };
  }

  function openLesson(id) {
    const l = C().lessonIndex[id];
    const u = C().units[l.unitIndex];
    const its = l.items.map((x) => C().items[x]).filter((x) => x && x.type !== 'sentence');
    const preview = its.slice(0, 12).map((x) => `<span class="chip">${x.type === 'kana' ? esc(x.jp) : FL.ex.jpHtml(x)}</span>`).join('');
    const firstTime = !FL.store.lessonDone(id) && l.index === 0 && u.tip;
    modal(`
      <div class="unit-num">${esc(u.title)}</div>
      <h2>${esc(l.title)}</h2>
      ${preview ? `<div class="chips">${preview}</div>` : ''}
      ${firstTime ? `<div class="tip">${u.tip}</div>` : ''}
      <div class="modal-actions">
        ${u.tip && !firstTime ? '<button class="btn ghost show-tip">📖 Dica</button>' : ''}
        <button class="btn primary go">${FL.store.lessonDone(id) ? 'Praticar de novo (+XP)' : 'Começar'}</button>
      </div>`, (m, close) => {
      const t = m.querySelector('.show-tip');
      if (t) t.onclick = () => { t.insertAdjacentHTML('afterend', ''); m.querySelector('.modal').insertAdjacentHTML('beforeend', `<div class="tip">${u.tip}</div>`); t.remove(); };
      m.querySelector('.go').onclick = () => { close(); runSession({ exercises: FL.ex.forLesson(l), lessonId: l.id }); };
      setTimeout(() => m.querySelector('.go').focus(), 30);
    });
  }

  // ================= REVISÃO =================
  function viewReview() {
    const due = FL.store.dueItems();
    const seen = FL.store.seenItems();
    const weak = seen.slice().sort((a, b) => (FL.store.srsGet(a).due - FL.store.srsGet(b).due)).slice(0, 15);
    const mist = [...new Set(st().mistakes.map((m) => m.itemId))].filter((id) => C().items[id]).slice(0, 15);
    const bars = (n) => `<span class="str">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
    const list = seen.map((id) => C().items[id]).filter((x) => x.type !== 'sentence')
      .sort((a, b) => FL.store.strength(a.id) - FL.store.strength(b.id));
    const recent = st().mistakes.slice(0, 15).filter((m) => C().items[m.itemId]);
    return {
      html: `
        <h1>Revisar</h1>
        <p class="muted">A revisão espaçada traz de volta o que você está quase esquecendo. Faça um pouco todo dia.</p>
        <div class="cards">
          <div class="card">
            <h3>🔁 Revisão do dia</h3>
            <p>${due.length ? `<b>${due.length}</b> item(ns) pra revisar agora.` : 'Nada vencido agora. 🎉'}</p>
            <button class="btn primary r-due" ${due.length ? '' : 'disabled'}>Revisar</button>
            ${!due.length && seen.length ? '<button class="btn ghost r-weak">Treinar mesmo assim</button>' : ''}
          </div>
          <div class="card">
            <h3>❌ Treinar meus erros</h3>
            <p>${mist.length ? `${mist.length} item(ns) que você errou recentemente.` : 'Você ainda não errou nada.'}</p>
            <button class="btn primary r-mist" ${mist.length ? '' : 'disabled'}>Treinar erros</button>
          </div>
        </div>
        ${recent.length ? `<h2>Últimos erros</h2><div class="mist-list">${recent.map((m) => {
          const it = C().items[m.itemId];
          return `<div class="mist"><span class="jp">${it.type === 'kana' ? esc(it.jp) : FL.ex.jpHtml(it)}</span>
            <span class="muted">você: ${esc(m.given || '—')}</span><span>certo: <b>${esc(m.expected || '')}</b></span></div>`;
        }).join('')}</div>` : ''}
        <h2>O que você já aprendeu (${list.length})</h2>
        <div class="learned">${list.map((it) => `<div class="li"><span class="jp">${it.type === 'kana' ? esc(it.jp) : FL.ex.jpHtml(it)}</span><span class="muted">${esc(it.type === 'kana' ? it.romaji : it.pt)}</span>${bars(FL.store.strength(it.id))}</div>`).join('') || '<p class="muted">Faça a primeira lição na aba Aprender.</p>'}</div>`,
      wire(app) {
        const b1 = app.querySelector('.r-due');
        if (b1) b1.onclick = () => runSession({ exercises: FL.ex.forReview(FL.ex.shuffle(due)), xp: 10 });
        const b2 = app.querySelector('.r-weak');
        if (b2) b2.onclick = () => runSession({ exercises: FL.ex.forReview(FL.ex.shuffle(weak)), xp: 10 });
        const b3 = app.querySelector('.r-mist');
        if (b3) b3.onclick = () => runSession({ exercises: FL.ex.forReview(mist), xp: 10 });
      },
    };
  }

  // ================= FALAR =================
  function viewSpeak() {
    const canMic = FL.speech.canListen();
    const seen = FL.store.seenItems().map((id) => C().items[id]).filter((x) => x.type === 'vocab' && x.speak);
    return {
      html: `
        <h1>Cards de fala</h1>
        <p>Aparece uma figura. Toque no 🎤 e fale em japonês o que você vê. O card vira e mostra a escrita certa.</p>
        ${canMic ? '' : '<div class="warn">⚠️ Este navegador não tem reconhecimento de voz. Use o <b>Chrome</b> ou o <b>Edge</b>.</div>'}
        <div class="card">
          <h3>🎤 ${seen.length} palavra(s) disponíveis</h3>
          <p class="muted">As palavras aparecem aqui depois que você aprende nas lições.</p>
          <button class="btn primary s-go" ${seen.length ? '' : 'disabled'}>Começar (10 cards)</button>
        </div>`,
      wire(app) {
        const b = app.querySelector('.s-go');
        if (b) b.onclick = () => {
          FL.micPausedUntil = 0;
          runSession({ exercises: FL.ex.forSpeaking(seen.map((x) => x.id), 10), xp: 10 });
        };
      },
    };
  }

  // ================= CONVERSAR COM IA =================
  const SCENARIOS = [
    ['livre', '💬 Conversa livre', 'Converse comigo sobre o dia a dia.'],
    ['apresentar', '🙋 Se apresentar', 'Você é um japonês que acabou de me conhecer. Pergunte meu nome, de onde sou e o que eu faço.'],
    ['restaurante', '🍣 No restaurante', 'Você é um garçom num restaurante no Japão. Eu sou o cliente e vou pedir comida.'],
    ['loja', '🏪 Na loja', 'Você é um vendedor de uma loja de conveniência no Japão. Eu vou comprar coisas.'],
    ['caminho', '🗺️ Pedir informação', 'Você é uma pessoa na rua em Tóquio. Eu vou perguntar onde ficam lugares (estação, banheiro, hospital).'],
    ['hospital', '🏥 No hospital', 'Você é um paciente num hospital no Japão e eu sou o enfermeiro. Responda de forma simples.'],
  ];
  const chatState = { scenario: 'livre', msgs: [], busy: false, ctrl: null };

  function systemPrompt() {
    const sc = SCENARIOS.find((s) => s[0] === chatState.scenario);
    const known = FL.store.seenItems().map((id) => C().items[id]).filter((x) => x.type === 'vocab').map((x) => x.jp).slice(0, 80);
    return `Você é um parceiro de conversa em japonês para um brasileiro iniciante (nível JLPT N5).
Cenário: ${sc[2]}
Regras:
- Fale em japonês MUITO simples, frases curtas, forma educada (です/ます).
- Uma ou duas frases por vez e termine com uma pergunta pro aluno continuar.
- Se o aluno escrever em português ou romaji, entenda e responda normalmente.
- Se o aluno errar o japonês, corrija com gentileza, explicando em português.
${known.length ? '- Palavras que o aluno já conhece (prefira usar estas): ' + known.join('、') : ''}
Responda SEMPRE exatamente neste formato, com estas 5 linhas:
JP: (sua resposta em japonês)
LEITURA: (a mesma resposta toda em hiragana)
ROMAJI: (a mesma resposta em romaji)
PT: (tradução para o português)
CORREÇÃO: (correção da última frase do aluno, em português; se estiver certa escreva "Tudo certo!")`;
  }

  function parseReply(t) {
    const get = (k) => {
      const m = t.match(new RegExp('^\\s*\\**' + k + '\\**\\s*[:：]\\s*(.*)$', 'im'));
      return m ? m[1].trim() : '';
    };
    const r = { jp: get('JP'), kana: get('LEITURA'), romaji: get('ROMAJI'), pt: get('PT'), fix: get('CORRE[ÇC][ÃA]O') };
    r.ok = !!r.jp;
    return r;
  }

  function bubble(m) {
    if (m.role === 'user') return `<div class="msg me">${esc(m.content)}</div>`;
    if (m.error) return `<div class="msg ai err">${esc(m.content)}</div>`;
    const r = parseReply(m.content);
    if (!r.ok) return `<div class="msg ai">${esc(m.content)}</div>`;
    const fixOk = /tudo certo/i.test(r.fix) || !r.fix;
    return `<div class="msg ai">
      <div class="m-jp">${esc(r.jp)} <button class="play" data-say="${esc(r.jp)}">🔊</button></div>
      ${r.kana ? `<div class="m-kana">${esc(r.kana)}</div>` : ''}
      ${r.romaji && st().settings.romaji ? `<div class="romaji">${esc(r.romaji)}</div>` : ''}
      ${r.pt ? `<details class="m-pt"><summary>Tradução</summary>${esc(r.pt)}</details>` : ''}
      ${r.fix ? `<div class="m-fix ${fixOk ? 'ok' : ''}">${fixOk ? '✅ ' : '✏️ '}${esc(r.fix)}</div>` : ''}
    </div>`;
  }

  function viewChat() {
    return {
      html: `
        <h1>Conversar com IA</h1>
        <div class="ai-status muted">Verificando o Ollama...</div>
        <div class="scen">${SCENARIOS.map((s) => `<button class="chip-btn ${chatState.scenario === s[0] ? 'on' : ''}" data-sc="${s[0]}">${s[1]}</button>`).join('')}</div>
        <div class="chat">${chatState.msgs.map(bubble).join('') || '<div class="muted chat-empty">Escreva ou fale algo em japonês pra começar. Ex: こんにちは</div>'}</div>
        <div class="chat-in">
          <button class="mic small" title="Falar">🎤</button>
          <input class="c-text" placeholder="Escreva em japonês (ou romaji/português)" autocomplete="off">
          <button class="btn primary c-send">Enviar</button>
        </div>
        <button class="link c-clear">Limpar conversa</button>`,
      wire(app) {
        const box = app.querySelector('.chat');
        const inp = app.querySelector('.c-text');
        const status = app.querySelector('.ai-status');
        const wirePlay = () => box.querySelectorAll('[data-say]').forEach((b) => { b.onclick = () => FL.speech.speak(b.dataset.say); });
        wirePlay();
        box.scrollTop = box.scrollHeight;
        FL.ai.ping().then((p) => {
          if (!p.ok) { status.innerHTML = '⚠️ Ollama não encontrado. Veja o passo a passo em <b>Ajustes → IA</b>.'; return; }
          const has = p.models.some((m) => m === st().settings.model || m.startsWith(st().settings.model + ':'));
          status.innerHTML = has ? `✅ Ollama conectado · modelo <b>${esc(st().settings.model)}</b>`
            : `⚠️ O modelo <b>${esc(st().settings.model)}</b> não está baixado. No terminal: <code>ollama pull ${esc(st().settings.model)}</code>`;
        });
        app.querySelectorAll('[data-sc]').forEach((b) => {
          b.onclick = () => { chatState.scenario = b.dataset.sc; chatState.msgs = []; render(); };
        });
        app.querySelector('.c-clear').onclick = () => { chatState.msgs = []; render(); };
        const send = async () => {
          const text = inp.value.trim();
          if (!text || chatState.busy) return;
          inp.value = '';
          chatState.msgs.push({ role: 'user', content: text });
          const ai = { role: 'assistant', content: '' };
          chatState.msgs.push(ai);
          chatState.busy = true;
          box.innerHTML = chatState.msgs.map(bubble).join('');
          const last = () => box.lastElementChild;
          last().innerHTML = '<span class="typing">digitando…</span>';
          box.scrollTop = box.scrollHeight;
          try {
            const history = chatState.msgs.filter((m) => m !== ai && !m.error).slice(-12).map((m) => ({ role: m.role, content: m.content }));
            await FL.ai.chat([{ role: 'system', content: systemPrompt() }, ...history], (full) => {
              ai.content = full;
              last().outerHTML = `<div class="msg ai streaming">${esc(full)}</div>`;
              box.scrollTop = box.scrollHeight;
            });
            last().outerHTML = bubble(ai);
            wirePlay();
            const r = parseReply(ai.content);
            if (r.ok && st().settings.autoplay) FL.speech.speak(r.jp);
          } catch (e) {
            ai.error = true; ai.content = FL.ai.errorText(e);
            last().outerHTML = bubble(ai);
          }
          chatState.busy = false;
          box.scrollTop = box.scrollHeight;
        };
        app.querySelector('.c-send').onclick = send;
        inp.onkeydown = (e) => { if (e.key === 'Enter') send(); };
        const mic = app.querySelector('.mic');
        mic.onclick = async () => {
          if (!FL.speech.canListen()) { status.textContent = 'Reconhecimento de voz não disponível neste navegador (use Chrome ou Edge).'; return; }
          mic.classList.add('on');
          try {
            const alts = await FL.speech.listen();
            if (alts[0]) { inp.value = alts[0]; send(); }
          } catch (e) { status.textContent = 'Erro no microfone: ' + e.message; }
          mic.classList.remove('on');
        };
      },
    };
  }

  // ================= TABELA DE KANA =================
  let kanaScript = 'hiragana';
  function viewKana() {
    const K = FL.kana;
    const kata = kanaScript === 'katakana';
    const rows = ['vogais', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w', 'g', 'z', 'd', 'b', 'p'];
    const cell = ([h, r]) => {
      const ch = kata ? K.toKatakana(h) : h;
      const id = (kata ? 'k:' : 'h:') + ch;
      const s = FL.store.strength(id);
      return `<button class="kcell s${s}" data-say="${ch}"><b>${ch}</b><span>${r}</span></button>`;
    };
    const grid = rows.map((rn) => {
      const row = K.ROWS[rn];
      let cells = row.map(cell);
      if (rn === 'y') cells = [cell(row[0]), '<i></i>', cell(row[1]), '<i></i>', cell(row[2])];
      if (rn === 'w') cells = [cell(row[0]), '<i></i>', '<i></i>', cell(row[1]), cell(row[2])];
      return `<div class="krow">${cells.join('')}</div>`;
    }).join('');
    const youon = `<div class="kyou">${K.ROWS.youon.map(cell).join('')}</div>`;
    return {
      html: `
        <h1>Tabela de kana</h1>
        <div class="seg"><button class="${!kata ? 'on' : ''}" data-s="hiragana">Hiragana</button><button class="${kata ? 'on' : ''}" data-s="katakana">Katakana</button></div>
        <p class="muted">Toque numa letra pra ouvir. As mais fortes (verdes) são as que você já domina.</p>
        <div class="kgrid">${grid}</div>
        <h2>Combinações</h2>${youon}`,
      wire(app) {
        app.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { kanaScript = b.dataset.s; render(); }; });
        app.querySelectorAll('.kcell').forEach((b) => { b.onclick = () => FL.speech.speak(b.dataset.say); });
      },
    };
  }

  // ================= AJUSTES =================
  function viewSettings() {
    const s = st().settings;
    const voices = FL.speech.listVoices();
    const tog = (k, label, help) => `<label class="tog"><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}><span>${label}${help ? `<small>${help}</small>` : ''}</span></label>`;
    return {
      html: `
        <h1>Ajustes</h1>
        <div class="card">
          <h3>Estudo</h3>
          ${tog('furigana', 'Mostrar furigana', 'A leitura em hiragana em cima do kanji')}
          ${tog('romaji', 'Mostrar romaji', 'A leitura em letras do nosso alfabeto')}
          ${tog('autoplay', 'Tocar áudio automaticamente')}
          ${tog('mic', 'Exercícios de fala (microfone)')}
          <label class="row">Meta diária
            <select data-goal>${[10, 20, 30, 50, 80].map((g) => `<option value="${g}" ${st().goal === g ? 'selected' : ''}>${g} XP</option>`).join('')}</select>
          </label>
        </div>
        <div class="card">
          <h3>Voz</h3>
          <label class="row">Voz japonesa
            <select data-voice><option value="">Automática</option>${voices.map((v) => `<option ${s.voice === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
          </label>
          ${voices.length ? '' : '<p class="warn">Nenhuma voz japonesa encontrada. No Windows: Configurações → Hora e idioma → Fala → Adicionar vozes → Japonês. O Edge já vem com vozes japonesas boas.</p>'}
          <label class="row">Velocidade <input type="range" min="0.5" max="1.2" step="0.05" value="${s.rate}" data-rate> <span class="rate-v">${s.rate}</span></label>
          <button class="btn ghost test-voice">🔊 Testar voz</button>
        </div>
        <div class="card">
          <h3>IA (Ollama no seu PC)</h3>
          <label class="row">Endereço <input data-text="ollamaUrl" value="${esc(s.ollamaUrl)}"></label>
          <label class="row">Modelo <input data-text="model" value="${esc(s.model)}"></label>
          <button class="btn ghost test-ai">Testar conexão</button> <span class="ai-test muted"></span>
          <details class="howto"><summary>Passo a passo pra ligar a IA</summary>
            <ol>
              <li>Instale o Ollama: <code>ollama.com/download</code></li>
              <li>Abra o <b>Prompt de Comando</b> e baixe o modelo:<br><code>ollama pull qwen2.5:7b</code><br>
                <small>Se ficar lento, use um menor: <code>ollama pull qwen2.5:3b</code> e troque o campo Modelo acima para <code>qwen2.5:3b</code>.</small></li>
              <li>Libere o navegador pra falar com o Ollama (só uma vez):<br><code>setx OLLAMA_ORIGINS "*"</code></li>
              <li>Feche o Ollama (ícone perto do relógio → Quit) e abra de novo.</li>
              <li>Clique em <b>Testar conexão</b>.</li>
            </ol>
          </details>
        </div>
        <div class="card">
          <h3>Progresso</h3>
          <p class="muted">Fica salvo neste navegador. Exporte pra levar pra outro PC ou celular.</p>
          <button class="btn ghost exp">⬇️ Exportar</button>
          <label class="btn ghost">⬆️ Importar<input type="file" accept=".json" class="imp" hidden></label>
          <button class="btn danger rst">Apagar tudo</button>
        </div>
        <p class="muted small">FreeLingo · feito pra estudar japonês de graça.</p>`,
      wire(app) {
        app.querySelectorAll('[data-set]').forEach((c) => { c.onchange = () => { s[c.dataset.set] = c.checked; FL.store.save(); }; });
        app.querySelectorAll('[data-text]').forEach((c) => { c.onchange = () => { s[c.dataset.text] = c.value.trim(); FL.store.save(); }; });
        app.querySelector('[data-goal]').onchange = (e) => { st().goal = +e.target.value; FL.store.save(); render(); };
        app.querySelector('[data-voice]').onchange = (e) => { s.voice = e.target.value; FL.store.save(); };
        const rate = app.querySelector('[data-rate]');
        rate.oninput = () => { s.rate = +rate.value; app.querySelector('.rate-v').textContent = rate.value; FL.store.save(); };
        app.querySelector('.test-voice').onclick = () => FL.speech.speak('こんにちは。日本語を勉強しましょう。');
        app.querySelector('.test-ai').onclick = async () => {
          const out = app.querySelector('.ai-test');
          out.textContent = 'Testando...';
          const p = await FL.ai.ping();
          if (!p.ok) { out.textContent = '❌ Não conectou. Siga o passo a passo abaixo.'; return; }
          const has = p.models.some((m) => m === s.model || m.startsWith(s.model + ':'));
          out.textContent = has ? '✅ Conectado e modelo encontrado!' : `⚠️ Conectado, mas falta baixar o modelo: ollama pull ${s.model} (baixados: ${p.models.join(', ') || 'nenhum'})`;
        };
        app.querySelector('.exp').onclick = () => {
          const blob = new Blob([FL.store.exportData()], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'freelingo-progresso-' + FL.store.today() + '.json';
          a.click();
        };
        app.querySelector('.imp').onchange = async (e) => {
          const f = e.target.files[0];
          if (!f) return;
          try { FL.store.importData(await f.text()); alert('Progresso importado!'); render(); } catch (err) { alert('Arquivo inválido.'); }
        };
        app.querySelector('.rst').onclick = () => {
          if (confirm('Apagar TODO o progresso? Isso não tem volta.')) { FL.store.reset(); render(); }
        };
      },
    };
  }

  FL.app = { render };
  document.addEventListener('DOMContentLoaded', render);
})();
