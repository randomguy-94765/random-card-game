/* --- EXPANDED PLAY MINI-GAME QUESTIONS --- */
window.nextQuestion = function () {
  const promptEl = document.getElementById("question-prompt");
  const swatchEl = document.getElementById("question-swatch");
  const textEl = document.getElementById("question-text");
  const answersGrid = document.getElementById("answers-grid");
  if (!promptEl || !answersGrid || typeof ALL_CARDS === "undefined") return;

  // Reset swatch styling
  swatchEl.style.display = "none";
  swatchEl.innerHTML = "";
  swatchEl.style.backgroundColor = "transparent";

  const mode = Math.floor(Math.random() * 6);
  let options = [];

  if (mode === 0) {
    // 1. Icon / Emoji Guess
    const iconCards = ALL_CARDS.filter(c => c.icon && typeof CARD_ICONS !== "undefined" && CARD_ICONS[c.icon]);
    const shuffled = iconCards.slice().sort(() => Math.random() - 0.5);
    const target = shuffled[0];
    currentAnswer = target.name;

    promptEl.textContent = "which card has this icon?";
    swatchEl.style.display = "flex";
    swatchEl.style.alignItems = "center";
    swatchEl.style.justifyContent = "center";
    swatchEl.style.backgroundColor = target.color;
    swatchEl.innerHTML = `<div style="width:64px;height:64px;">${CARD_ICONS[target.icon]}</div>`;
    textEl.textContent = "???";
    options = shuffled.slice(0, 4).map(c => c.name);

  } else if (mode === 1) {
    // 2. Pack Guesser ("Which pack has [card]?")
    const shuffledPacks = PACKS.slice().sort(() => Math.random() - 0.5);
    const targetPack = shuffledPacks[0];
    const targetCard = targetPack.cards[Math.floor(Math.random() * targetPack.cards.length)];
    currentAnswer = targetPack.name;

    promptEl.textContent = "which pack has this card?";
    textEl.textContent = `"${targetCard.name}"`;
    options = shuffledPacks.slice(0, 4).map(p => p.name);

  } else if (mode === 2) {
    // 3. Rarity Challenge ("What rarity is [card]?")
    const target = ALL_CARDS[Math.floor(Math.random() * ALL_CARDS.length)];
    currentAnswer = target.rarity;

    promptEl.textContent = "what rarity is this card?";
    textEl.textContent = `"${target.name}"`;
    const allRarities = ["common", "uncommon", "rare", "epic", "chroma"];
    const others = allRarities.filter(r => r !== target.rarity).sort(() => Math.random() - 0.5).slice(0, 3);
    options = [currentAnswer, ...others];

  } else if (mode === 3) {
    // 4. Description Riddle ("Which card matches this description?")
    const descCards = ALL_CARDS.filter(c => c.desc);
    const shuffled = descCards.slice().sort(() => Math.random() - 0.5);
    const target = shuffled[0];
    currentAnswer = target.name;

    promptEl.textContent = "guess the card from its clue!";
    textEl.textContent = `"${target.desc}"`;
    textEl.style.fontSize = "22px";
    options = shuffled.slice(0, 4).map(c => c.name);

  } else if (mode === 4) {
    // 5. Color Swatch Match
    const shuffled = ALL_CARDS.slice().sort(() => Math.random() - 0.5);
    const target = shuffled[0];
    currentAnswer = target.name;

    promptEl.textContent = "which card is this color?";
    swatchEl.style.display = "block";
    swatchEl.style.backgroundColor = target.color;
    textEl.textContent = "???";
    options = shuffled.slice(0, 4).map(c => c.name);

  } else {
    // 6. Math Challenge (+, -, or x)
    const ops = ["+", "-", "x"];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a = Math.floor(Math.random() * 18) + 5;
    let b = Math.floor(Math.random() * 14) + 2;
    let ans = 0;

    if (op === "+") ans = a + b;
    else if (op === "-") {
      if (b > a) [a, b] = [b, a];
      ans = a - b;
    } else {
      a = Math.floor(Math.random() * 11) + 2;
      b = Math.floor(Math.random() * 11) + 2;
      ans = a * b;
    }

    currentAnswer = String(ans);
    promptEl.textContent = "solve for tokens!";
    textEl.textContent = `${a} ${op} ${b} = ?`;

    const wrong = new Set();
    while (wrong.size < 3) {
      const cand = ans + Math.floor(Math.random() * 11) - 5;
      if (cand >= 0 && cand !== ans) wrong.add(String(cand));
    }
    options = [currentAnswer, ...Array.from(wrong)];
  }

  if (mode !== 3) {
    textEl.style.fontSize = "";
  }

  options.sort(() => Math.random() - 0.5);
  answersGrid.innerHTML = options.map(opt => {
    const safeOpt = String(opt).replace(/'/g, "\\'");
    return `<button class="answer-btn" onclick="submitAnswer('${safeOpt}')">${opt}</button>`;
  }).join("");
};

// Immediately load one of the new question types on startup
window.addEventListener("load", () => {
  if (typeof nextQuestion === "function") nextQuestion();
});
