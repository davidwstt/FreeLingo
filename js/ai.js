// IA local via Ollama (roda no seu PC, sem pagar API)
window.FL = window.FL || {};

(function () {
  const S = () => FL.store.state.settings;

  // Envia mensagens pro Ollama e vai devolvendo o texto aos poucos (onToken)
  async function chat(messages, onToken, signal) {
    const url = S().ollamaUrl.replace(/\/+$/, '') + '/api/chat';
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: S().model, messages, stream: true, options: { temperature: 0.6 } }),
        signal,
      });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new Error('sem-conexao');
    }
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      if (res.status === 404 && /model/i.test(t)) throw new Error('sem-modelo');
      throw new Error('HTTP ' + res.status + ' ' + t.slice(0, 200));
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '', full = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        try {
          const j = JSON.parse(line);
          const piece = j.message && j.message.content ? j.message.content : '';
          if (piece) { full += piece; if (onToken) onToken(full, piece); }
        } catch (e) { /* linha incompleta */ }
      }
    }
    return full;
  }

  async function ping() {
    try {
      const r = await fetch(S().ollamaUrl.replace(/\/+$/, '') + '/api/tags');
      if (!r.ok) return { ok: false };
      const j = await r.json();
      return { ok: true, models: (j.models || []).map((m) => m.name) };
    } catch (e) {
      return { ok: false };
    }
  }

  function errorText(e) {
    if (e.message === 'sem-conexao') {
      return 'Não consegui falar com o Ollama. Veja se ele está aberto e se a variável OLLAMA_ORIGINS está configurada (passo a passo em Ajustes → IA).';
    }
    if (e.message === 'sem-modelo') {
      return `O modelo "${S().model}" não está baixado. Abra o terminal e rode: ollama pull ${S().model}`;
    }
    return 'Erro na IA: ' + e.message;
  }

  // Explica um erro de exercício em português
  function explainMistake(info, onToken) {
    const sys = 'Você é um professor de japonês para brasileiros iniciantes (nível N5). Responda SEMPRE em português do Brasil, em no máximo 4 frases curtas, de forma simples. Use hiragana/kanji com a leitura entre parênteses.';
    const user = `Estou aprendendo japonês e errei um exercício.
Exercício: ${info.question}
Minha resposta: ${info.given || '(vazia)'}
Resposta certa: ${info.expected}
Explique por que a minha resposta está errada e dê uma dica pra eu lembrar.`;
    return chat([{ role: 'system', content: sys }, { role: 'user', content: user }], onToken);
  }

  FL.ai = { chat, ping, errorText, explainMistake };
})();
