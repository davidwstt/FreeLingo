// Conteúdo do curso: unidades, lições, vocabulário e frases
// Formato:
//   vocab:  V(id, escrita, leitura, significado, emoji, extras)
//   frase:  S(id, [[pedaço, leitura?], ...], tradução, [traduções aceitas], dica)
window.FL = window.FL || {};

(function () {
  const K = FL.kana;
  const items = {};

  function V(id, jp, kana, pt, emoji, extra = {}) {
    const it = {
      id: 'v:' + id, type: 'vocab', jp, kana, pt, emoji,
      speak: extra.speak !== false,
      alt: extra.alt || [],          // respostas faladas/digitadas aceitas a mais (ex: "1")
      ptAlt: extra.ptAlt || [],      // significados aceitos a mais
      note: extra.note || '',
      romaji: extra.romaji || K.kanaToRomaji(kana),
    };
    items[it.id] = it;
    return it.id;
  }

  function S(id, tokens, pt, ptAlt = [], note = '') {
    const it = {
      id: 's:' + id, type: 'sentence',
      tokens: tokens.map((t) => ({ t: t[0], r: t[1] || '' })),
      pt, ptAlt, note,
    };
    it.jp = it.tokens.map((x) => x.t).join('');
    it.kana = it.tokens.map((x) => x.r || x.t).join('');
    const PART = { 'は': 'wa', 'へ': 'e', 'を': 'o' };
    it.romaji = it.tokens.map((x) => (!x.r && PART[x.t]) || K.kanaToRomaji(x.r || x.t)).join(' ');
    items[it.id] = it;
    return it.id;
  }

  function kanaItems(rowNames, kata) {
    const ids = [];
    rowNames.forEach((rn) => {
      K.ROWS[rn].forEach(([h, r]) => {
        const ch = kata ? K.toKatakana(h) : h;
        const id = (kata ? 'k:' : 'h:') + ch;
        if (!items[id]) {
          items[id] = {
            id, type: 'kana', jp: ch, kana: ch, romaji: r, script: kata ? 'katakana' : 'hiragana',
            note: K.NOTES[ch] || K.NOTES[h] || '',
            alt: h === 'を' ? ['o'] : [],
          };
        }
        ids.push(id);
      });
    });
    return ids;
  }

  // Monta uma unidade de kana: uma lição por grupo + revisão
  function kanaUnit(id, title, groups, kata, tip) {
    const lessons = groups.map((g, i) => ({
      id: id + '-' + (i + 1), title: g.title, kind: 'kana', items: kanaItems(g.rows, kata),
    }));
    if (groups.length > 1) {
      lessons.push({ id: id + '-rev', title: 'Revisão', kind: 'kana', review: true, items: kanaItems(g2all(groups), kata) });
    }
    return { id, title, tip, lessons };
  }
  function g2all(groups) { return groups.flatMap((g) => g.rows); }

  // Monta uma unidade de vocabulário: lições de 4-5 palavras, lição de frases e revisão
  function vocabUnit(id, title, words, sentences, tip) {
    const lessons = [];
    for (let i = 0; i < words.length; i += 4) {
      const chunk = words.slice(i, i + 4);
      // evita lição com 1 palavra só: junta com a anterior
      if (chunk.length === 1 && lessons.length) { lessons[lessons.length - 1].items.push(chunk[0]); continue; }
      lessons.push({ id: id + '-' + (lessons.length + 1), title: 'Palavras ' + (lessons.length + 1), kind: 'vocab', items: chunk });
    }
    if (sentences && sentences.length) {
      lessons.push({ id: id + '-frases', title: 'Frases', kind: 'sentence', items: sentences, words });
    }
    lessons.push({ id: id + '-rev', title: 'Revisão', kind: 'mixed', review: true, items: words.concat(sentences || []) });
    return { id, title, tip, lessons };
  }

  const units = [];

  // ================= HIRAGANA =================
  units.push(kanaUnit('h1', 'Hiragana 1', [
    { title: 'あ い う え お', rows: ['vogais'] },
    { title: 'か き く け こ', rows: ['k'] },
  ], false, `
    <p><b>Hiragana</b> é o alfabeto básico do japonês. Cada letra é uma <b>sílaba</b>.</p>
    <p>As 5 vogais: <b>あ</b> a, <b>い</b> i, <b>う</b> u, <b>え</b> e, <b>お</b> o.</p>
    <p>Depois é só juntar consoante + vogal: <b>か</b> ka, <b>き</b> ki, <b>く</b> ku...</p>`));

  units.push(kanaUnit('h2', 'Hiragana 2', [
    { title: 'さ し す せ そ', rows: ['s'] },
    { title: 'た ち つ て と', rows: ['t'] },
  ], false, `
    <p>Atenção a 3 exceções:</p>
    <ul><li><b>し</b> = shi (não "si")</li><li><b>ち</b> = chi (tchi)</li><li><b>つ</b> = tsu</li></ul>`));

  units.push(kanaUnit('h3', 'Hiragana 3', [
    { title: 'な に ぬ ね の', rows: ['n'] },
    { title: 'は ひ ふ へ ほ', rows: ['h'] },
  ], false, `
    <p><b>ふ</b> fica entre "fu" e "hu".</p>
    <p><b>は</b> e <b>へ</b> mudam de som quando são partículas: は vira "wa" e へ vira "e".</p>`));

  units.push(kanaUnit('h4', 'Hiragana 4', [
    { title: 'ま み む め も', rows: ['m'] },
    { title: 'や ゆ よ', rows: ['y'] },
    { title: 'ら り る れ ろ', rows: ['r'] },
    { title: 'わ を ん', rows: ['w'] },
  ], false, `
    <p>O "r" japonês é leve, como em "ca<b>r</b>o".</p>
    <p><b>を</b> se fala "o" e só aparece como partícula.</p>
    <p><b>ん</b> é um "n" sozinho, sem vogal.</p>`));

  // ================= SAUDAÇÕES =================
  units.push(vocabUnit('saud', 'Saudações', [
    V('ohayou', 'おはよう', 'おはよう', 'bom dia', '🌅', { ptAlt: ['bom-dia'] }),
    V('konnichiwa', 'こんにちは', 'こんにちは', 'olá', '😊', { romaji: 'konnichiwa', ptAlt: ['oi', 'boa tarde'], note: 'O は no final se lê "wa": konnichiwa.', speak: false }),
    V('konbanwa', 'こんばんは', 'こんばんは', 'boa noite', '🌙', { romaji: 'konbanwa', note: 'Usado ao encontrar alguém à noite. O は se lê "wa".' }),
    V('oyasumi', 'おやすみ', 'おやすみ', 'boa noite (ao dormir)', '😴', { ptAlt: ['boa noite'], note: 'Usado na hora de dormir.' }),
    V('arigatou', 'ありがとう', 'ありがとう', 'obrigado', '🙏', { ptAlt: ['obrigada', 'valeu'] }),
    V('sumimasen', 'すみません', 'すみません', 'com licença', '🙇', { ptAlt: ['desculpe', 'com licenca'], note: 'Serve pra "com licença" e "desculpe".' }),
    V('sayounara', 'さようなら', 'さようなら', 'adeus', '🚶', { ptAlt: ['tchau'], speak: false }),
    V('hai', 'はい', 'はい', 'sim', '✅'),
    V('iie', 'いいえ', 'いいえ', 'não', '❌', { ptAlt: ['nao'] }),
  ], [], `
    <ul>
      <li><b>おはよう</b> = bom dia</li>
      <li><b>こんにちは</b> = olá (de dia). O は final se lê "wa".</li>
      <li><b>こんばんは</b> = boa noite (ao chegar)</li>
      <li><b>おやすみ</b> = boa noite (ao dormir)</li>
    </ul>`));

  units.push(kanaUnit('h5', 'Hiragana 5: ゛ e ゜', [
    { title: 'が ざ', rows: ['g', 'z'] },
    { title: 'だ ば ぱ', rows: ['d', 'b', 'p'] },
  ], false, `
    <p>Dois risquinhos <b>゛</b> deixam o som "mais forte": か ka → <b>が</b> ga, さ sa → <b>ざ</b> za.</p>
    <p>A bolinha <b>゜</b> só aparece na linha は: は ha → <b>ぱ</b> pa.</p>`));

  units.push(kanaUnit('h6', 'Hiragana 6: combinações', [
    { title: 'Combinações', rows: ['youon'] },
  ], false, `
    <p>Um <b>ゃ ゅ ょ pequeno</b> junta com a letra antes: き + ゃ = <b>きゃ</b> kya.</p>
    <p>Um <b>っ pequeno</b> faz uma pausa e dobra a consoante: がっこう = ga<b>kk</b>ou (escola).</p>
    <p>Vogal repetida = som longo: おかあさん = ok<b>aa</b>san (mãe).</p>`));
  // a unidade de combinações tem muitas letras: divide em 3 lições
  (function splitYouon() {
    const u = units[units.length - 1];
    const all = u.lessons[0].items;
    u.lessons = [
      { id: 'h6-1', title: 'きゃ しゃ ちゃ', kind: 'kana', items: all.slice(0, 9) },
      { id: 'h6-2', title: 'にゃ ひゃ みゃ りゃ', kind: 'kana', items: all.slice(9, 21) },
      { id: 'h6-3', title: 'ぎゃ じゃ びゃ ぴゃ', kind: 'kana', items: all.slice(21) },
      { id: 'h6-rev', title: 'Revisão', kind: 'kana', review: true, items: all },
    ];
  })();

  // ================= KATAKANA =================
  units.push(kanaUnit('k1', 'Katakana 1', [
    { title: 'ア イ ウ エ オ', rows: ['vogais'] },
    { title: 'カ キ ク ケ コ', rows: ['k'] },
    { title: 'サ シ ス セ ソ', rows: ['s'] },
    { title: 'タ チ ツ テ ト', rows: ['t'] },
  ], true, `
    <p><b>Katakana</b> tem os mesmos sons do hiragana, mas é usado para <b>palavras estrangeiras</b>: コーヒー (café), パン (pão), ブラジル (Brasil).</p>
    <p>O traço <b>ー</b> deixa a vogal longa: コーヒー = kōhī.</p>
    <p>Cuidado: <b>シ</b> shi × <b>ツ</b> tsu, e <b>ソ</b> so × <b>ン</b> n.</p>`));

  units.push(kanaUnit('k2', 'Katakana 2', [
    { title: 'ナ ニ ヌ ネ ノ', rows: ['n'] },
    { title: 'ハ ヒ フ ヘ ホ', rows: ['h'] },
    { title: 'マ ミ ム メ モ', rows: ['m'] },
    { title: 'ヤ ユ ヨ ラ リ ル レ ロ', rows: ['y', 'r'] },
    { title: 'ワ ヲ ン', rows: ['w'] },
  ], true, `<p>Continue igual ao hiragana. As letras de katakana são mais "retas".</p>`));

  units.push(kanaUnit('k3', 'Katakana 3: ゛ e ゜', [
    { title: 'ガ ザ', rows: ['g', 'z'] },
    { title: 'ダ バ パ', rows: ['d', 'b', 'p'] },
  ], true, `<p>Os risquinhos <b>゛</b> e a bolinha <b>゜</b> funcionam igual ao hiragana: カ ka → ガ ga, ハ ha → パ pa.</p>`));

  // ================= PESSOAS =================
  units.push(vocabUnit('pess', 'Pessoas e です', [
    V('watashi', '私', 'わたし', 'eu', '🙋'),
    V('gakusei', '学生', 'がくせい', 'estudante', '🧑‍🎓', { ptAlt: ['aluno', 'aluna'] }),
    V('sensei', '先生', 'せんせい', 'professor', '👩‍🏫', { ptAlt: ['professora'] }),
    V('tomodachi', '友達', 'ともだち', 'amigo', '🤝', { ptAlt: ['amiga'] }),
    V('nihonjin', '日本人', 'にほんじん', 'japonês (pessoa)', '🇯🇵', { ptAlt: ['japonês', 'japonesa', 'japones'], speak: false }),
    V('burajirujin', 'ブラジル人', 'ブラジルじん', 'brasileiro (pessoa)', '🇧🇷', { ptAlt: ['brasileiro', 'brasileira'], speak: false }),
    V('kangoshi', '看護師', 'かんごし', 'enfermeiro', '🧑‍⚕️', { ptAlt: ['enfermeira'] }),
    V('namae', '名前', 'なまえ', 'nome', '🏷️'),
  ], [
    S('watashi-gakusei', [['私', 'わたし'], ['は'], ['学生', 'がくせい'], ['です']], 'Eu sou estudante', ['Sou estudante', 'Eu sou aluno', 'Eu sou aluna']),
    S('sensei-nihonjin', [['先生', 'せんせい'], ['は'], ['日本人', 'にほんじん'], ['です']], 'O professor é japonês', ['A professora é japonesa', 'Professor é japonês']),
    S('watashi-burajirujin', [['私', 'わたし'], ['は'], ['ブラジル人', 'ブラジルじん'], ['です']], 'Eu sou brasileiro', ['Eu sou brasileira', 'Sou brasileiro', 'Sou brasileira']),
    S('tomodachi-kangoshi', [['友達', 'ともだち'], ['は'], ['看護師', 'かんごし'], ['です']], 'O amigo é enfermeiro', ['Meu amigo é enfermeiro', 'A amiga é enfermeira', 'Minha amiga é enfermeira', 'O meu amigo é enfermeiro'], 'Em japonês quase não se diz "meu": o contexto já mostra.'),
    S('gakusei-desuka', [['学生', 'がくせい'], ['です'], ['か']], 'Você é estudante?', ['É estudante?', 'Voce é estudante?'], 'か no final transforma a frase em pergunta.'),
  ], `
    <p><b>X は Y です</b> = X é Y.</p>
    <ul>
      <li><b>は</b> (lido "wa") marca de quem estamos falando.</li>
      <li><b>です</b> no final deixa a frase educada.</li>
      <li><b>か</b> no final vira pergunta: 学生ですか = É estudante?</li>
    </ul>
    <p>Kanji vêm com a leitura em cima (furigana). Dá pra desligar nos Ajustes.</p>`));

  // ================= COMIDA =================
  units.push(vocabUnit('comida', 'Comida e bebida', [
    V('mizu', '水', 'みず', 'água', '💧', { ptAlt: ['agua'] }),
    V('ocha', 'お茶', 'おちゃ', 'chá', '🍵', { ptAlt: ['chá verde', 'cha'] }),
    V('koohii', 'コーヒー', 'コーヒー', 'café', '☕', { ptAlt: ['cafe'] }),
    V('gohan', 'ご飯', 'ごはん', 'arroz', '🍚', { ptAlt: ['refeição', 'comida'], note: 'ご飯 é arroz cozido e também "refeição".' }),
    V('pan', 'パン', 'パン', 'pão', '🍞', { ptAlt: ['pao'] }),
    V('sushi', '寿司', 'すし', 'sushi', '🍣'),
    V('ringo', 'りんご', 'りんご', 'maçã', '🍎', { ptAlt: ['maca'] }),
    V('niku', '肉', 'にく', 'carne', '🥩'),
    V('sakana', '魚', 'さかな', 'peixe', '🐟'),
  ], [
    S('mizu-kudasai', [['水', 'みず'], ['を'], ['ください']], 'Água, por favor', ['Me dá água, por favor', 'Água por favor', 'Me dê água, por favor']),
    S('koohii-kudasai', [['コーヒー'], ['を'], ['ください']], 'Café, por favor', ['Me dá café, por favor', 'Café por favor', 'Me dê café, por favor', 'Um café, por favor']),
    S('ocha-kudasai', [['お茶', 'おちゃ'], ['を'], ['ください']], 'Chá, por favor', ['Me dá chá, por favor', 'Chá por favor', 'Me dê chá, por favor']),
    S('pan-kudasai', [['パン'], ['を'], ['ください']], 'Pão, por favor', ['Me dá pão, por favor', 'Pão por favor', 'Me dê pão, por favor']),
  ], `
    <p><b>~をください</b> = me dá ~, por favor.</p>
    <p><b>を</b> (lido "o") marca a coisa que você quer.</p>
    <p>水をください = Água, por favor.</p>`));

  // ================= ANIMAIS =================
  units.push(vocabUnit('anim', 'Animais e これ', [
    V('neko', '猫', 'ねこ', 'gato', '🐱'),
    V('inu', '犬', 'いぬ', 'cachorro', '🐶', { ptAlt: ['cão', 'cao'] }),
    V('tori', '鳥', 'とり', 'pássaro', '🐦', { ptAlt: ['passaro', 'ave'] }),
    V('uma', '馬', 'うま', 'cavalo', '🐴'),
    V('ushi', '牛', 'うし', 'vaca', '🐮', { ptAlt: ['boi'] }),
    V('usagi', 'うさぎ', 'うさぎ', 'coelho', '🐰'),
    V('kore', 'これ', 'これ', 'isto', '👇', { ptAlt: ['este', 'esta'], speak: false, note: 'これ = coisa perto de quem fala.' }),
    V('sore', 'それ', 'それ', 'isso', '👉', { ptAlt: ['esse', 'essa'], speak: false, note: 'それ = coisa perto de quem escuta.' }),
    V('are', 'あれ', 'あれ', 'aquilo', '🔭', { ptAlt: ['aquele', 'aquela'], speak: false, note: 'あれ = coisa longe dos dois.' }),
  ], [
    S('kore-neko', [['これ'], ['は'], ['猫', 'ねこ'], ['です']], 'Isto é um gato', ['Este é um gato', 'Isto é gato', 'Isso é um gato']),
    S('sore-inu', [['それ'], ['は'], ['犬', 'いぬ'], ['です'], ['か']], 'Isso é um cachorro?', ['Esse é um cachorro?', 'Isso é cachorro?']),
    S('are-tori', [['あれ'], ['は'], ['鳥', 'とり'], ['です']], 'Aquilo é um pássaro', ['Aquele é um pássaro', 'Aquilo é pássaro', 'Aquilo é uma ave']),
    S('kore-usagi', [['これ'], ['は'], ['うさぎ'], ['です']], 'Isto é um coelho', ['Este é um coelho', 'Isto é coelho']),
  ], `
    <ul>
      <li><b>これ</b> = isto (perto de mim)</li>
      <li><b>それ</b> = isso (perto de você)</li>
      <li><b>あれ</b> = aquilo (longe dos dois)</li>
    </ul>
    <p>Japonês não tem "um/uma": 猫 serve pra "gato" e "um gato".</p>`));

  // ================= NÚMEROS =================
  units.push(vocabUnit('num', 'Números', [
    V('ichi', '一', 'いち', 'um (1)', '1️⃣', { alt: ['1'], ptAlt: ['um', '1', 'uma'] }),
    V('ni', '二', 'に', 'dois (2)', '2️⃣', { alt: ['2'], ptAlt: ['dois', '2', 'duas'] }),
    V('san', '三', 'さん', 'três (3)', '3️⃣', { alt: ['3'], ptAlt: ['três', 'tres', '3'] }),
    V('yon', '四', 'よん', 'quatro (4)', '4️⃣', { alt: ['4', 'し'], ptAlt: ['quatro', '4'], note: '四 também pode ser lido し (shi).' }),
    V('go', '五', 'ご', 'cinco (5)', '5️⃣', { alt: ['5'], ptAlt: ['cinco', '5'] }),
    V('roku', '六', 'ろく', 'seis (6)', '6️⃣', { alt: ['6'], ptAlt: ['seis', '6'] }),
    V('nana', '七', 'なな', 'sete (7)', '7️⃣', { alt: ['7', 'しち'], ptAlt: ['sete', '7'], note: '七 também pode ser lido しち (shichi).' }),
    V('hachi', '八', 'はち', 'oito (8)', '8️⃣', { alt: ['8'], ptAlt: ['oito', '8'] }),
    V('kyuu', '九', 'きゅう', 'nove (9)', '9️⃣', { alt: ['9', 'く'], ptAlt: ['nove', '9'], note: '九 também pode ser lido く (ku).' }),
    V('juu', '十', 'じゅう', 'dez (10)', '🔟', { alt: ['10'], ptAlt: ['dez', '10'] }),
    V('hyaku', '百', 'ひゃく', 'cem (100)', '💯', { alt: ['100'], ptAlt: ['cem', '100'] }),
    V('en', '円', 'えん', 'iene', '💴', { ptAlt: ['ienes', 'yen'], note: 'Moeda do Japão.' }),
  ], [
    S('hyaku-en', [['百', 'ひゃく'], ['円', 'えん'], ['です']], 'São cem ienes', ['É cem ienes', 'Cem ienes', 'Custa cem ienes', 'São 100 ienes']),
    S('juu-en', [['十', 'じゅう'], ['円', 'えん'], ['です']], 'São dez ienes', ['É dez ienes', 'Dez ienes', 'Custa dez ienes', 'São 10 ienes']),
  ], `
    <p>Os números 1 a 10: 一 二 三 四 五 六 七 八 九 十.</p>
    <p>Pra 11 em diante é só juntar: 十一 = 10 + 1 = 11, 二十 = 2 × 10 = 20.</p>
    <p>4, 7 e 9 têm duas leituras. As mais usadas são よん, なな e きゅう.</p>`));

  // ================= FAMÍLIA =================
  units.push(vocabUnit('fam', 'Família e の', [
    V('haha', '母', 'はは', 'minha mãe', '👩', { ptAlt: ['mãe', 'mae'] }),
    V('chichi', '父', 'ちち', 'meu pai', '👨', { ptAlt: ['pai'] }),
    V('ani', '兄', 'あに', 'meu irmão mais velho', '👦', { ptAlt: ['irmão mais velho', 'irmao mais velho'] }),
    V('ane', '姉', 'あね', 'minha irmã mais velha', '👧', { ptAlt: ['irmã mais velha', 'irma mais velha'] }),
    V('otouto', '弟', 'おとうと', 'meu irmão mais novo', '🧒', { ptAlt: ['irmão mais novo', 'irmao mais novo'] }),
    V('imouto', '妹', 'いもうと', 'minha irmã mais nova', '👶', { ptAlt: ['irmã mais nova', 'irma mais nova'] }),
    V('kazoku', '家族', 'かぞく', 'família', '👨‍👩‍👧', { ptAlt: ['familia'] }),
  ], [
    S('watashi-no-haha', [['私', 'わたし'], ['の'], ['母', 'はは'], ['です']], 'É minha mãe', ['Esta é minha mãe', 'É a minha mãe', 'Essa é minha mãe']),
    S('haha-sensei', [['母', 'はは'], ['は'], ['先生', 'せんせい'], ['です']], 'Minha mãe é professora', ['A minha mãe é professora']),
    S('kazoku-burajirujin', [['私', 'わたし'], ['の'], ['家族', 'かぞく'], ['は'], ['ブラジル人', 'ブラジルじん'], ['です']], 'Minha família é brasileira', ['A minha família é brasileira']),
    S('chichi-kangoshi', [['父', 'ちち'], ['は'], ['看護師', 'かんごし'], ['です']], 'Meu pai é enfermeiro', ['O meu pai é enfermeiro']),
  ], `
    <p><b>の</b> = "de" (posse): 私の母 = a mãe de mim = minha mãe.</p>
    <p>母, 父, 兄... são usados pra falar da <b>sua</b> família.</p>
    <p>Pra família dos outros se usa outras palavras: お母さん (mãe), お父さん (pai).</p>`));

  // ================= VERBOS =================
  units.push(vocabUnit('verb', 'Verbos', [
    V('taberu', '食べます', 'たべます', 'comer', '🍽️', { ptAlt: ['como', 'come'] }),
    V('nomu', '飲みます', 'のみます', 'beber', '🥤', { ptAlt: ['bebo', 'bebe', 'tomar'] }),
    V('miru', '見ます', 'みます', 'ver', '👀', { ptAlt: ['assistir', 'olhar', 'vejo'] }),
    V('iku', '行きます', 'いきます', 'ir', '🚶', { ptAlt: ['vou', 'vai'] }),
    V('neru', '寝ます', 'ねます', 'dormir', '🛌', { ptAlt: ['durmo'] }),
    V('benkyou', '勉強します', 'べんきょうします', 'estudar', '📚', { ptAlt: ['estudo'] }),
    V('nihongo', '日本語', 'にほんご', 'japonês (língua)', '🗾', { ptAlt: ['japonês', 'japones', 'língua japonesa'], speak: false }),
  ], [
    S('sushi-taberu', [['寿司', 'すし'], ['を'], ['食べます', 'たべます']], 'Eu como sushi', ['Como sushi', 'Vou comer sushi', 'Eu vou comer sushi']),
    S('mizu-nomu', [['水', 'みず'], ['を'], ['飲みます', 'のみます']], 'Eu bebo água', ['Bebo água', 'Vou beber água', 'Eu vou beber água', 'Eu tomo água', 'Tomo água']),
    S('nihongo-benkyou', [['日本語', 'にほんご'], ['を'], ['勉強します', 'べんきょうします']], 'Eu estudo japonês', ['Estudo japonês', 'Vou estudar japonês', 'Eu vou estudar japonês']),
    S('neko-miru', [['猫', 'ねこ'], ['を'], ['見ます', 'みます']], 'Eu vejo o gato', ['Vejo o gato', 'Eu vejo um gato', 'Vejo um gato', 'Eu olho o gato']),
  ], `
    <p>Verbos terminados em <b>~ます</b> são a forma educada.</p>
    <p>Servem pro presente <b>e</b> pro futuro: 食べます = como / vou comer.</p>
    <p>O verbo vai sempre no <b>final</b> da frase: 寿司を食べます = sushi (objeto) comer.</p>`));

  // ================= LUGARES =================
  units.push(vocabUnit('lug', 'Lugares', [
    V('gakkou', '学校', 'がっこう', 'escola', '🏫'),
    V('ie', '家', 'いえ', 'casa', '🏠'),
    V('eki', '駅', 'えき', 'estação', '🚉', { ptAlt: ['estacao', 'estação de trem'] }),
    V('mise', '店', 'みせ', 'loja', '🏪'),
    V('byouin', '病院', 'びょういん', 'hospital', '🏥'),
    V('toire', 'トイレ', 'トイレ', 'banheiro', '🚻'),
    V('doko', 'どこ', 'どこ', 'onde', '❓', { speak: false }),
  ], [
    S('gakkou-iku', [['学校', 'がっこう'], ['に'], ['行きます', 'いきます']], 'Eu vou para a escola', ['Vou para a escola', 'Vou à escola', 'Eu vou à escola', 'Vou pra escola', 'Eu vou pra escola']),
    S('toire-doko', [['トイレ'], ['は'], ['どこ'], ['です'], ['か']], 'Onde é o banheiro?', ['Onde fica o banheiro?', 'Cadê o banheiro?']),
    S('byouin-doko', [['病院', 'びょういん'], ['は'], ['どこ'], ['です'], ['か']], 'Onde é o hospital?', ['Onde fica o hospital?']),
    S('byouin-iku', [['病院', 'びょういん'], ['に'], ['行きます', 'いきます']], 'Eu vou para o hospital', ['Vou para o hospital', 'Vou ao hospital', 'Eu vou ao hospital', 'Vou pro hospital']),
  ], `
    <p><b>に</b> marca o destino: 学校に行きます = vou para a escola.</p>
    <p><b>Xはどこですか</b> = Onde é X?</p>`));

  // ================= TEMPO =================
  units.push(vocabUnit('tempo', 'Tempo', [
    V('kyou', '今日', 'きょう', 'hoje', '📅'),
    V('ashita', '明日', 'あした', 'amanhã', '⏭️', { ptAlt: ['amanha'] }),
    V('kinou', '昨日', 'きのう', 'ontem', '⏮️'),
    V('mainichi', '毎日', 'まいにち', 'todo dia', '🔁', { ptAlt: ['todos os dias', 'diariamente'] }),
    V('asa', '朝', 'あさ', 'manhã', '🌄', { ptAlt: ['manha'] }),
    V('yoru', '夜', 'よる', 'noite', '🌃'),
  ], [
    S('ashita-gakkou', [['明日', 'あした'], ['学校', 'がっこう'], ['に'], ['行きます', 'いきます']], 'Amanhã vou para a escola', ['Amanhã eu vou para a escola', 'Amanhã vou à escola', 'Eu vou para a escola amanhã', 'Vou para a escola amanhã']),
    S('mainichi-benkyou', [['毎日', 'まいにち'], ['日本語', 'にほんご'], ['を'], ['勉強します', 'べんきょうします']], 'Estudo japonês todo dia', ['Eu estudo japonês todo dia', 'Todo dia estudo japonês', 'Todo dia eu estudo japonês', 'Eu estudo japonês todos os dias']),
    S('kinou-sushi', [['昨日', 'きのう'], ['寿司', 'すし'], ['を'], ['食べました', 'たべました']], 'Ontem comi sushi', ['Ontem eu comi sushi', 'Eu comi sushi ontem', 'Comi sushi ontem'], '~ました é o passado de ~ます: 食べます (como) → 食べました (comi).'),
    S('yoru-neru', [['夜', 'よる'], ['寝ます', 'ねます']], 'Durmo à noite', ['Eu durmo à noite', 'À noite eu durmo', 'À noite durmo']),
  ], `
    <p>Palavras de tempo costumam vir no <b>começo</b> da frase.</p>
    <p>Passado: troque <b>~ます</b> por <b>~ました</b>. 食べます (como) → 食べました (comi).</p>`));

  // ================= ADJETIVOS =================
  units.push(vocabUnit('adj', 'Adjetivos', [
    V('ookii', '大きい', 'おおきい', 'grande', '🐘'),
    V('chiisai', '小さい', 'ちいさい', 'pequeno', '🐭', { ptAlt: ['pequena'] }),
    V('takai', '高い', 'たかい', 'caro', '💎', { ptAlt: ['alto', 'cara', 'alta'], note: '高い = caro e também alto.' }),
    V('yasui', '安い', 'やすい', 'barato', '🏷️', { ptAlt: ['barata'] }),
    V('oishii', 'おいしい', 'おいしい', 'gostoso', '😋', { ptAlt: ['delicioso', 'gostosa', 'deliciosa'] }),
    V('atsui', '暑い', 'あつい', 'quente (clima)', '🥵', { ptAlt: ['quente', 'calor'] }),
    V('samui', '寒い', 'さむい', 'frio (clima)', '🥶', { ptAlt: ['frio'] }),
  ], [
    S('sushi-oishii', [['寿司', 'すし'], ['は'], ['おいしい'], ['です']], 'O sushi é gostoso', ['Sushi é gostoso', 'O sushi é delicioso', 'Sushi é delicioso', 'O sushi está gostoso']),
    S('kyou-atsui', [['今日', 'きょう'], ['は'], ['暑い', 'あつい'], ['です']], 'Hoje está quente', ['Hoje faz calor', 'Hoje está calor', 'Está quente hoje']),
    S('koohii-takai', [['コーヒー'], ['は'], ['高い', 'たかい'], ['です']], 'O café é caro', ['Café é caro', 'O café está caro']),
    S('neko-chiisai', [['猫', 'ねこ'], ['は'], ['小さい', 'ちいさい'], ['です']], 'O gato é pequeno', ['Gato é pequeno', 'O gato está pequeno']),
  ], `
    <p>Adjetivos que terminam em <b>い</b> funcionam assim: <b>X は [adjetivo] です</b>.</p>
    <p>寿司はおいしいです = O sushi é gostoso.</p>`));

  // Índices úteis
  const lessonIndex = {};
  const order = [];
  units.forEach((u, ui) => u.lessons.forEach((l, li) => {
    l.unitId = u.id; l.unitIndex = ui; l.index = li;
    lessonIndex[l.id] = l; order.push(l.id);
  }));

  FL.course = { units, items, lessonIndex, order };
})();
