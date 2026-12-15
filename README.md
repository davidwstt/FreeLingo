# 🏮 FreeLingo

App pessoal pra aprender japonês de graça, no estilo Duolingo, sem corações e sem anúncio.

## O que tem

- Trilha com 19 unidades: hiragana, katakana, saudações, pessoas, comida, animais, números, família, verbos, lugares, tempo e adjetivos
- Exercícios: escolha múltipla, ouvir e escolher, digitar (romaji ou kana), juntar pares e montar frase com blocos
- Cards de fala: aparece uma figura, você fala no microfone e o card vira mostrando o kanji
- Mostra onde você errou (risca o errado e destaca o certo) e tem o botão "🤖 Por que errei?"
- Revisão espaçada (SRS): revisa cada item na hora certa, antes de esquecer
- Conversa com IA local (Ollama) com cenários: restaurante, loja, hospital...
- Tabela de kana com áudio
- XP, ofensiva e meta diária
- Furigana e romaji (dá pra desligar)
- Funciona offline e dá pra instalar no celular (quando aberto por um site)

## Como usar

- **No PC:** baixe o zip da Release, extraia e abra o `index.html` no Chrome ou Edge.
- **Com link (celular também):** importe este repositório na Vercel (sem build, é só HTML). O microfone precisa de https, então pelo link funciona melhor.

## IA (opcional)

1. Instale o Ollama: ollama.com/download
2. No Prompt de Comando: `ollama pull qwen2.5:7b`
3. Libere o navegador: `setx OLLAMA_ORIGINS "*"`
4. Feche o Ollama (ícone perto do relógio → Quit) e abra de novo
5. No app: Ajustes → IA → Testar conexão

## Nova versão (release)

No GitHub: aba **Actions** → **Release** → **Run workflow** → digite a versão (ex: `v0.2.0`) → **Run workflow**.

O GitHub monta o zip e publica a Release sozinho. (Também funciona enviando uma tag `v*`.)

## Onde fica cada coisa

- `js/data/course.js` — conteúdo do curso (palavras, frases, dicas)
- `js/data/kana.js` — tabelas de kana e conversor romaji
- `js/exercises.js` — tipos de exercício e correção
- `js/lesson.js` — tela de lição
- `js/store.js` — progresso salvo no navegador + SRS
- `js/app.js` — telas (trilha, revisar, falar, conversar, kana, ajustes)
