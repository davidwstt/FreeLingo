// Tabelas de kana (hiragana e katakana) + conversor romaji <-> kana
window.FL = window.FL || {};

(function () {
  // Linhas da tabela de hiragana: [kana, romaji]
  const ROWS = {
    vogais: [['あ', 'a'], ['い', 'i'], ['う', 'u'], ['え', 'e'], ['お', 'o']],
    k: [['か', 'ka'], ['き', 'ki'], ['く', 'ku'], ['け', 'ke'], ['こ', 'ko']],
    s: [['さ', 'sa'], ['し', 'shi'], ['す', 'su'], ['せ', 'se'], ['そ', 'so']],
    t: [['た', 'ta'], ['ち', 'chi'], ['つ', 'tsu'], ['て', 'te'], ['と', 'to']],
    n: [['な', 'na'], ['に', 'ni'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no']],
    h: [['は', 'ha'], ['ひ', 'hi'], ['ふ', 'fu'], ['へ', 'he'], ['ほ', 'ho']],
    m: [['ま', 'ma'], ['み', 'mi'], ['む', 'mu'], ['め', 'me'], ['も', 'mo']],
    y: [['や', 'ya'], ['ゆ', 'yu'], ['よ', 'yo']],
    r: [['ら', 'ra'], ['り', 'ri'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro']],
    w: [['わ', 'wa'], ['を', 'wo'], ['ん', 'n']],
    g: [['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go']],
    z: [['ざ', 'za'], ['じ', 'ji'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo']],
    d: [['だ', 'da'], ['ぢ', 'ji'], ['づ', 'zu'], ['で', 'de'], ['ど', 'do']],
    b: [['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo']],
    p: [['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']],
    youon: [
      ['きゃ', 'kya'], ['きゅ', 'kyu'], ['きょ', 'kyo'],
      ['しゃ', 'sha'], ['しゅ', 'shu'], ['しょ', 'sho'],
      ['ちゃ', 'cha'], ['ちゅ', 'chu'], ['ちょ', 'cho'],
      ['にゃ', 'nya'], ['にゅ', 'nyu'], ['にょ', 'nyo'],
      ['ひゃ', 'hya'], ['ひゅ', 'hyu'], ['ひょ', 'hyo'],
      ['みゃ', 'mya'], ['みゅ', 'myu'], ['みょ', 'myo'],
      ['りゃ', 'rya'], ['りゅ', 'ryu'], ['りょ', 'ryo'],
      ['ぎゃ', 'gya'], ['ぎゅ', 'gyu'], ['ぎょ', 'gyo'],
      ['じゃ', 'ja'], ['じゅ', 'ju'], ['じょ', 'jo'],
      ['びゃ', 'bya'], ['びゅ', 'byu'], ['びょ', 'byo'],
      ['ぴゃ', 'pya'], ['ぴゅ', 'pyu'], ['ぴょ', 'pyo'],
    ],
  };

  // Dicas curtas para kana que costumam confundir
  const NOTES = {
    'を': 'を (wo) quase sempre se fala "o". Só aparece como partícula (marca o objeto).',
    'ん': 'ん é o único kana que é só consoante: um "n" sozinho.',
    'は': 'Como partícula (tema da frase), は se fala "wa".',
    'へ': 'Como partícula (direção), へ se fala "e".',
    'ぢ': 'ぢ soa igual a じ (ji). É raro; use じ quase sempre.',
    'づ': 'づ soa igual a ず (zu). É raro; use ず quase sempre.',
    'し': 'し é "shi", não "si".',
    'ち': 'ち é "chi" (tchi), não "ti".',
    'つ': 'つ é "tsu", um "ts" rápido.',
    'ふ': 'ふ fica entre "fu" e "hu", com os lábios quase fechados.',
    'さ': 'Cuidado: さ (sa) e ち (chi) são espelhados.',
    'め': 'め (me) tem a pontinha fechada; ぬ (nu) tem um laço no final.',
    'ぬ': 'ぬ (nu) termina com um laço; め (me) não.',
    'ね': 'ね (ne) termina com um laço; れ (re) termina com uma perninha; わ (wa) com uma curva.',
    'れ': 'れ (re) termina com uma perninha pra fora.',
    'わ': 'わ (wa) termina com uma curva fechada.',
    'る': 'る (ru) tem um laço no final; ろ (ro) não.',
    'ろ': 'ろ (ro) não tem laço; る (ru) tem.',
    'き': 'き (ki) tem dois traços cruzando; さ (sa) só um.',
    'シ': 'シ (shi): os tracinhos ficam na esquerda e o traço sobe de baixo pra cima.',
    'ツ': 'ツ (tsu): os tracinhos ficam em cima e o traço desce de cima pra baixo.',
    'ソ': 'ソ (so): parecido com ン, mas o traço longo desce de cima.',
    'ン': 'ン (n): parecido com ソ, mas o traço longo sobe de baixo.',
    'ー': 'ー estica a vogal anterior. Ex: コーヒー = kōhī.',
  };

  function toKatakana(s) {
    return s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  }
  function toHiragana(s) {
    return s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  }

  // ---------- Conversor romaji -> hiragana (para digitar sem teclado japonês) ----------
  const R2K = {};
  Object.values(ROWS).forEach((row) => row.forEach(([k, r]) => { if (!R2K[r]) R2K[r] = k; }));
  Object.assign(R2K, {
    si: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ', di: 'ぢ', du: 'づ', o: 'お', wo: 'を',
    sya: 'しゃ', syu: 'しゅ', syo: 'しょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
    zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
    ja: 'じゃ', ju: 'じゅ', jo: 'じょ', je: 'じぇ', she: 'しぇ', che: 'ちぇ',
    fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', ti_: 'てぃ', di_: 'でぃ',
    va: 'ゔぁ', vi: 'ゔぃ', vu: 'ゔ', ve: 'ゔぇ', vo: 'ゔぉ',
    xa: 'ぁ', xi: 'ぃ', xu: 'ぅ', xe: 'ぇ', xo: 'ぉ', xtu: 'っ', xtsu: 'っ', xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ',
    la: 'ぁ', li: 'ぃ', lu: 'ぅ', le: 'ぇ', lo: 'ぉ', ltu: 'っ', ltsu: 'っ',
    '-': 'ー',
  });
  const VOWELS = 'aeiou';

  function romajiToHiragana(input) {
    let s = input.toLowerCase();
    // vogais longas com acento: ā -> aa etc.
    s = s.replace(/ā/g, 'aa').replace(/ī/g, 'ii').replace(/ū/g, 'uu').replace(/ē/g, 'ee').replace(/ō/g, 'ou');
    let out = '';
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      // consoante dobrada -> っ
      if (i + 1 < s.length && c === s[i + 1] && /[bcdfghjkmprstvwxyz]/.test(c)) {
        out += 'っ'; i += 1; continue;
      }
      if (c === 't' && s[i + 1] === 'c' && s[i + 2] === 'h') { out += 'っ'; i += 1; continue; }
      // n
      if (c === 'n') {
        const nx = s[i + 1];
        if (nx === "'") { out += 'ん'; i += 2; continue; }
        if (nx === 'n') {
          const n2 = s[i + 2];
          // "konnichiwa": o primeiro n vira ん e o segundo forma に
          if (n2 && (VOWELS.includes(n2) || n2 === 'y')) { out += 'ん'; i += 1; continue; }
          out += 'ん'; i += 2; continue;
        }
        if (nx === undefined || (!VOWELS.includes(nx) && nx !== 'y')) { out += 'ん'; i += 1; continue; }
      }
      let matched = false;
      for (let len = 4; len >= 1; len--) {
        const chunk = s.substr(i, len);
        if (R2K[chunk]) { out += R2K[chunk]; i += len; matched = true; break; }
      }
      if (!matched) { out += c; i += 1; }
    }
    return out;
  }

  // ---------- kana -> romaji (para mostrar a leitura) ----------
  const K2R = {};
  Object.values(ROWS).forEach((row) => row.forEach(([k, r]) => { K2R[k] = r; }));
  K2R['を'] = 'o'; K2R['ぢ'] = 'ji'; K2R['づ'] = 'zu';
  K2R['ふぁ'] = 'fa'; K2R['ふぃ'] = 'fi'; K2R['ふぇ'] = 'fe'; K2R['ふぉ'] = 'fo';
  K2R['てぃ'] = 'ti'; K2R['でぃ'] = 'di'; K2R['じぇ'] = 'je'; K2R['しぇ'] = 'she'; K2R['ちぇ'] = 'che';
  K2R['ゔ'] = 'vu';

  function kanaToRomaji(input) {
    const s = toHiragana(input);
    let out = '';
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === 'っ') {
        const next = K2R[s.substr(i + 1, 2)] || K2R[s[i + 1]] || '';
        out += next.startsWith('ch') ? 't' : (next[0] || '');
        i += 1; continue;
      }
      if (c === 'ー') { out += out.slice(-1); i += 1; continue; }
      if (K2R[s.substr(i, 2)]) { out += K2R[s.substr(i, 2)]; i += 2; continue; }
      if (c === 'ん') {
        out += 'n';
        if (/[あいうえおやゆよ]/.test(s[i + 1] || '')) out += "'";
        i += 1; continue;
      }
      out += K2R[c] !== undefined ? K2R[c] : c;
      i += 1;
    }
    return out;
  }

  FL.kana = { ROWS, NOTES, toKatakana, toHiragana, romajiToHiragana, kanaToRomaji };
})();
