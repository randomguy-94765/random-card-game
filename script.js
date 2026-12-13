/* --- BUILT-IN SOUND ENGINE --- */
let audioCtx = null;
let soundMuted = false;

function playTone(freq, type, duration, offset = 0, volume = 0.25) {
  if (soundMuted) return;
  try {
    const AudioClass = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx) {
      audioCtx = new AudioClass();
    }

    const startNote = () => {
      const startAt = audioCtx.currentTime + 0.01 + offset;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(volume, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(startAt);
      osc.stop(startAt + duration);
    };

    if (audioCtx.state === "suspended") {
      audioCtx.resume().then(startNote);
    } else {
      startNote();
    }
  } catch (err) {
    // ignore if browser blocks audio
  }
}

const SFX = {
  click() {
    playTone(540, "sine", 0.08, 0, 0.22);
  },
  shake() {
    playTone(220, "triangle", 0.06, 0, 0.16);
    playTone(260, "triangle", 0.06, 0.12, 0.18);
    playTone(300, "triangle", 0.06, 0.24, 0.2);
    playTone(350, "triangle", 0.06, 0.36, 0.22);
  },
  error() {
    playTone(180, "sawtooth", 0.14, 0, 0.22);
    playTone(140, "sawtooth", 0.18, 0.11, 0.22);
  },
  openCommon() {
    playTone(330, "triangle", 0.12, 0, 0.24);
    playTone(440, "triangle", 0.14, 0.08, 0.24);
    playTone(554.37, "triangle", 0.24, 0.16, 0.26);
  },
  openRare() {
    const notes = new Array(523.25, 659.25, 783.99, 1046.5);
    notes.forEach((freq, i) => {
      playTone(freq, "triangle", 0.25, i * 0.07, 0.25);
      playTone(freq * 1.5, "sine", 0.25, i * 0.07, 0.12);
    });
  },
  sell() {
    playTone(880, "sine", 0.09, 0, 0.22);
    playTone(1174.66, "sine", 0.2, 0.07, 0.24);
  },
  daily() {
    const notes = new Array(440, 554.37, 659.25, 880);
    notes.forEach((freq, i) => {
      playTone(freq, "triangle", 0.18, i * 0.08, 0.24);
    });
  }
};

function toggleMute() {
  soundMuted = !soundMuted;
  const btn = document.getElementById("mute-btn");
  if (btn) {
    btn.textContent = soundMuted ? "sound: off" : "sound: on";
  }
  if (!soundMuted) {
    SFX.click();
  }
  saveGame();
}

/* --- HAND-DRAWN SVG CARD ICONS --- */
const CARD_ICONS = {
  /* elemental pack */
  fire: `<svg viewBox="0 0 64 64"><path d="M32 6 C32 6 48 22 48 38 C48 49 41 58 32 58 C23 58 16 49 16 38 C16 30 21 23 21 23 C21 23 22 30 26 30 C24 20 32 6 32 6 Z" fill="#ffbe0b" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><path d="M32 30 C32 30 39 38 39 45 C39 50 36 54 32 54 C28 54 25 50 25 45 C25 38 32 30 32 30 Z" fill="#ffffff"/></svg>`,
  ice: `<svg viewBox="0 0 64 64" stroke="#111111" stroke-width="4" stroke-linecap="round"><line x1="32" y1="8" x2="32" y2="56"/><line x1="8" y1="32" x2="56" y2="32"/><line x1="15" y1="15" x2="49" y2="49"/><line x1="49" y1="15" x2="15" y2="49"/><polygon points="32,20 44,32 32,44 20,32" fill="#e0fbfc" stroke="#111111" stroke-width="4"/></svg>`,
  poison: `<svg viewBox="0 0 64 64"><path d="M32 8 C32 8 50 28 50 42 C50 52 42 58 32 58 C22 58 14 52 14 42 C14 28 32 8 32 8 Z" fill="#b5179e" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><circle cx="27" cy="43" r="4" fill="#ffffff" stroke="#111111" stroke-width="2.5"/><circle cx="38" cy="37" r="3" fill="#ffffff" stroke="#111111" stroke-width="2.5"/><circle cx="35" cy="48" r="2.5" fill="#ffffff" stroke="#111111" stroke-width="2"/></svg>`,
  lightning: `<svg viewBox="0 0 64 64"><polygon points="36,6 14,36 30,36 24,58 50,28 34,28" fill="#ffee32" stroke="#111111" stroke-width="4" stroke-linejoin="round"/></svg>`,
  shadow: `<svg viewBox="0 0 64 64"><path d="M40 10 C25 12 16 24 18 39 C20 51 31 58 44 56 C33 52 27 42 29 30 C30 21 35 14 40 10 Z" fill="#c77dff" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><circle cx="46" cy="22" r="3" fill="#ffffff" stroke="#111111" stroke-width="2"/><circle cx="50" cy="35" r="2.5" fill="#ffffff" stroke="#111111" stroke-width="2"/></svg>`,

  /* garden pack */
  moss: `<svg viewBox="0 0 64 64"><circle cx="24" cy="26" r="10" fill="#80ed99" stroke="#111111" stroke-width="4"/><circle cx="40" cy="26" r="10" fill="#80ed99" stroke="#111111" stroke-width="4"/><circle cx="24" cy="40" r="10" fill="#57cc99" stroke="#111111" stroke-width="4"/><circle cx="40" cy="40" r="10" fill="#57cc99" stroke="#111111" stroke-width="4"/><circle cx="32" cy="33" r="5" fill="#ffffff" stroke="#111111" stroke-width="3"/></svg>`,
  bark: `<svg viewBox="0 0 64 64"><rect x="12" y="22" width="40" height="22" rx="8" fill="#bc6c25" stroke="#111111" stroke-width="4"/><ellipse cx="46" cy="33" rx="6" ry="11" fill="#dda15e" stroke="#111111" stroke-width="4"/><line x1="18" y1="29" x2="34" y2="29" stroke="#111111" stroke-width="3" stroke-linecap="round"/><line x1="22" y1="37" x2="36" y2="37" stroke="#111111" stroke-width="3" stroke-linecap="round"/></svg>`,
  leaf: `<svg viewBox="0 0 64 64"><path d="M14 48 C14 24 34 12 52 12 C52 30 40 50 16 50 Z" fill="#d8f3dc" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><path d="M12 52 L42 22" stroke="#111111" stroke-width="4" stroke-linecap="round"/></svg>`,
  river: `<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round"><path d="M10 24 Q21 14 32 24 T54 24" stroke="#111111" stroke-width="7"/><path d="M10 24 Q21 14 32 24 T54 24" stroke="#90e0ef" stroke-width="3"/><path d="M10 40 Q21 30 32 40 T54 40" stroke="#111111" stroke-width="7"/><path d="M10 40 Q21 30 32 40 T54 40" stroke="#ffffff" stroke-width="3"/></svg>`,
  honey: `<svg viewBox="0 0 64 64"><path d="M22 18 H42 L48 28 V46 C48 51 44 54 38 54 H26 C20 54 16 51 16 46 V28 Z" fill="#ffb703" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><rect x="20" y="12" width="24" height="7" rx="3" fill="#fb8500" stroke="#111111" stroke-width="3.5"/><path d="M24 26 Q32 34 40 26" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/></svg>`,
  /* candy pack */
  peach: `<svg viewBox="0 0 64 64"><path d="M32 20 C22 16 12 24 14 38 C16 49 26 55 32 56 C38 55 48 49 50 38 C52 24 42 16 32 20 Z" fill="#ff758f" stroke="#111111" stroke-width="4"/><path d="M32 20 C34 12 42 10 46 14 C40 18 36 18 32 20 Z" fill="#8ac926" stroke="#111111" stroke-width="3.5" stroke-linejoin="round"/></svg>`,
  mint: `<svg viewBox="0 0 64 64"><rect x="16" y="16" width="32" height="32" rx="7" fill="#ffffff" stroke="#111111" stroke-width="4"/><line x1="22" y1="24" x2="32" y2="24" stroke="#48cae4" stroke-width="4" stroke-linecap="round"/><line x1="22" y1="31" x2="26" y2="31" stroke="#48cae4" stroke-width="4" stroke-linecap="round"/></svg>`,
  cloud: `<svg viewBox="0 0 64 64"><path d="M18 46 H46 C52 46 56 41 56 36 C56 31 52 27 47 26 C45 18 38 14 30 15 C23 16 18 22 18 29 C12 30 8 34 8 39 C8 43 12 46 18 46 Z" fill="#ffffff" stroke="#111111" stroke-width="4" stroke-linejoin="round"/></svg>`,
  soda: `<svg viewBox="0 0 64 64"><rect x="20" y="16" width="24" height="38" rx="5" fill="#9b5de5" stroke="#111111" stroke-width="4"/><line x1="20" y1="24" x2="44" y2="24" stroke="#111111" stroke-width="3.5"/><line x1="20" y1="46" x2="44" y2="46" stroke="#111111" stroke-width="3.5"/><circle cx="32" cy="35" r="5" fill="#ffffff" stroke="#111111" stroke-width="2.5"/></svg>`,
  cotton: `<svg viewBox="0 0 64 64"><path d="M18 42 H46 C51 42 55 38 55 33 C55 28 51 24 46 24 C44 17 37 13 30 14 C23 15 18 20 18 27 C13 28 9 32 9 36 C9 40 13 42 18 42 Z" fill="#ff8fab" stroke="#111111" stroke-width="4"/><path d="M26 42 L32 56 L38 42 Z" fill="#ffffff" stroke="#111111" stroke-width="3.5" stroke-linejoin="round"/></svg>`,

  /* spooky pack */
  smoke: `<svg viewBox="0 0 64 64"><circle cx="24" cy="36" r="10" fill="#adb5bd" stroke="#111111" stroke-width="4"/><circle cx="38" cy="34" r="12" fill="#dee2e6" stroke="#111111" stroke-width="4"/><circle cx="31" cy="24" r="9" fill="#f8f9fa" stroke="#111111" stroke-width="4"/></svg>`,
  ghost: `<svg viewBox="0 0 64 64"><path d="M18 52 V28 C18 18 24 12 32 12 C40 12 46 18 46 28 V52 L39 46 L32 52 L25 46 Z" fill="#ffffff" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><circle cx="27" cy="28" r="3" fill="#111111"/><circle cx="37" cy="28" r="3" fill="#111111"/></svg>`,
  bloodmoon: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="20" fill="#e63946" stroke="#111111" stroke-width="4"/><circle cx="25" cy="25" r="4" fill="#b5171e"/><circle cx="38" cy="36" r="5" fill="#b5171e"/><circle cx="26" cy="39" r="2.5" fill="#b5171e"/></svg>`,
  midnight: `<svg viewBox="0 0 64 64"><polygon points="32,8 38,24 55,24 41,34 46,51 32,41 18,51 23,34 9,24 26,24" fill="#ffd166" stroke="#111111" stroke-width="4" stroke-linejoin="round"/></svg>`,
  void: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="21" fill="#3c096c" stroke="#111111" stroke-width="4"/><path d="M32 16 C42 16 48 24 46 34 C44 43 34 47 25 44 C18 41 16 32 21 25 C25 20 33 20 37 25 C40 29 38 35 33 36 C29 37 26 33 28 30" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/></svg>`
};

/* --- GAME STATE & PACKS --- */
let tokens = 150;
let dailyClaimed = false;
let selectedSellCardId = null;
let selectedBuyPackId = null;
let instantOpen = false;
let isOpeningPack = false;
let quizStreak = 0;
let currentAnswer = "";
const ownedCounts = {};

function toggleInstantOpen() {
  instantOpen = !instantOpen;
  SFX.click();
  const btn = document.getElementById("instant-btn");
  if (btn) {
    btn.textContent = instantOpen ? "instant open: on" : "instant open: off";
    btn.style.background = instantOpen ? "#b8f2e6" : "#ffffff";
  }
  showToast(instantOpen ? "instant open on! (opens 1x)" : "instant open off! (shows menu)");
  saveGame();
}

const SELL_VALUES = {
  common: 5,
  uncommon: 10,
  rare: 25,
  epic: 50,
  chroma: 150
};

const PACKS = new Array(
  {
    id: "primary",
    name: "crayon pack",
    accent: "#ff595e",
    cost: 25,
    cards: new Array(
      { id: "c1", name: "cherry red", color: "#e63946", rarity: "common", rare: false, weight: 30.0 },
      { id: "c2", name: "ocean blue", color: "#1d3557", rarity: "common", rare: false, weight: 30.0 },
      { id: "c3", name: "tangerine", color: "#f77f00", rarity: "uncommon", rare: false, weight: 20.0 },
      { id: "c4", name: "sunshine", color: "#fcbf49", rarity: "rare", rare: true, weight: 14.5 },
      { id: "c5", name: "bubblegum", color: "#ff70a6", rarity: "epic", rare: true, weight: 5.5 }
    )
  },
  {
    id: "nature",
    name: "garden pack",
    accent: "#8ac926",
    cost: 35,
    cards: new Array(
      { id: "c6", name: "moss green", color: "#386641", icon: "moss", rarity: "common", rare: false, weight: 29.0 },
      { id: "c7", name: "muddy bark", color: "#6f4e37", icon: "bark", rarity: "common", rare: false, weight: 29.0 },
      { id: "c8", name: "leafy lime", color: "#a7c957", icon: "leaf", rarity: "uncommon", rare: false, weight: 20.5 },
      { id: "c9", name: "river teal", color: "#2a9d8f", icon: "river", rarity: "rare", rare: true, weight: 15.0 },
      { id: "c10", name: "golden honey", color: "#e9c46a", icon: "honey", rarity: "epic", rare: true, weight: 6.5 }
    )
  },
  {
    id: "elemental",
    name: "elemental pack",
    accent: "#ff9f1c",
    cost: 45,
    cards: new Array(
      { id: "e1", name: "fire", color: "#e85d04", icon: "fire", rarity: "common", rare: false, weight: 28.5 },
      { id: "e2", name: "ice", color: "#48cae4", icon: "ice", rarity: "common", rare: false, weight: 28.5 },
      { id: "e3", name: "poison", color: "#7209b7", icon: "poison", rarity: "uncommon", rare: false, weight: 20.5 },
      { id: "e4", name: "lightning", color: "#f7b801", icon: "lightning", rarity: "rare", rare: true, weight: 15.5 },
      { id: "e5", name: "shadow", color: "#240046", icon: "shadow", rarity: "epic", rare: true, weight: 7.0 }
    )
  },
  {
    id: "pastel",
    name: "candy pack",
    accent: "#ffca3a",
    cost: 50,
    cards: new Array(
      { id: "c11", name: "peach fuzz", color: "#ffb5a7", icon: "peach", rarity: "common", rare: false, weight: 29.5 },
      { id: "c12", name: "mint ice", color: "#b8f2e6", icon: "mint", rarity: "common", rare: false, weight: 29.5 },
      { id: "c13", name: "baby blue", color: "#a2d2ff", icon: "cloud", rarity: "uncommon", rare: false, weight: 22.0 },
      { id: "c14", name: "grape soda", color: "#bdb2ff", icon: "soda", rarity: "rare", rare: true, weight: 17.5 },
      { id: "c15", name: "cotton candy", color: "#ffc6ff", icon: "cotton", rarity: "chroma", rare: true, weight: 1.5 }
    )
  },
  {
    id: "void",
    name: "spooky pack",
    accent: "#6a4c93",
    cost: 75,
    cards: new Array(
      { id: "c16", name: "ash gray", color: "#4a4e69", icon: "smoke", rarity: "common", rare: false, weight: 30.0 },
      { id: "c17", name: "plum shadow", color: "#5e548e", icon: "ghost", rarity: "uncommon", rare: false, weight: 30.0 },
      { id: "c18", name: "blood moon", color: "#9e2a2b", icon: "bloodmoon", rarity: "rare", rare: true, weight: 25.0 },
      { id: "c19", name: "midnight", color: "#22223b", icon: "midnight", rarity: "epic", rare: true, weight: 12.5 },
      { id: "c20", name: "pure void", color: "#0b090a", icon: "void", rarity: "chroma", rare: true, weight: 2.5 }
    )
  }
);
const ALL_CARDS = PACKS.flatMap(p => p.cards);

function getCardIconHtml(card) {
  if (!card.icon || !CARD_ICONS[card.icon]) return "";
  return `<div class="card-icon">${CARD_ICONS[card.icon]}</div>`;
}

function makeWaveText(text, isRainbow = false) {
  const cls = isRainbow ? "rainbow-letter" : "wave-letter";
  return text.split("").map((ch, i) => {
    if (ch === " ") return " ";
    return `<span class="${cls}" style="--i:${i}">${ch}</span>`;
  }).join("");
}

function formatCardTitle(card) {
  if (card.rarity === "chroma") {
    return makeWaveText(card.name, true);
  }
  if (card.rarity === "epic" || card.rarity === "rare") {
    return makeWaveText(card.name, false);
  }
  return card.name;
}

function init() {
  loadGame();
  renderMarket();
  renderCards();
  updateTokensUI();
  nextQuestion();
  setupSellCardTilt();

  const banner = document.getElementById("daily-banner");
  if (banner && !dailyClaimed) {
    banner.innerHTML = makeWaveText("you have daily rewards! :D", false);
  }
}

function setupSellCardTilt() {
  const modal = document.getElementById("sell-modal");
  const preview = document.getElementById("sell-preview");

  modal.addEventListener("mousemove", (e) => {
    if (!modal.classList.contains("open")) return;
    const rect = preview.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const rotateY = Math.max(-18, Math.min(18, (x / (rect.width / 2)) * 14));
    const rotateX = Math.max(-18, Math.min(18, -(y / (rect.height / 2)) * 14));
    preview.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.04)`;
  });

  modal.addEventListener("mouseleave", () => {
    preview.style.transform = "";
  });
}

function switchTab(tab) {
  if (isOpeningPack) return;
  SFX.click();
  document.getElementById("tab-market").classList.toggle("active", tab === "market");
  document.getElementById("tab-cards").classList.toggle("active", tab === "cards");
  document.getElementById("tab-play").classList.toggle("active", tab === "play");

  document.getElementById("view-market").classList.toggle("active", tab === "market");
  document.getElementById("view-cards").classList.toggle("active", tab === "cards");
  document.getElementById("view-play").classList.toggle("active", tab === "play");

  if (tab === "cards") renderCards();
  if (tab === "play") nextQuestion();
}

function updateTokensUI(delta = 0) {
  const display = document.getElementById("coin-display");
  const box = display.parentElement;
  display.textContent = tokens;

  if (delta !== 0) {
    box.classList.remove("bump");
    void box.offsetWidth;
    box.classList.add("bump");

    if (delta > 0) {
      spawnFloatingToken(`+${delta}`);
    }
  }
}

function spawnFloatingToken(text) {
  const box = document.querySelector(".coins-box");
  const rect = box.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "floating-token";
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 - 20}px`;
  el.style.top = `${rect.top - 10}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

function spawnConfetti() {
  const colors = new Array("#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93", "#ff70a6");
  const centerX = window.innerWidth / 2;
  const centerY = window.innerHeight / 2;

  for (let i = 0; i < 36; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.backgroundColor = colors.at(i % colors.length);
    piece.style.left = `${centerX}px`;
    piece.style.top = `${centerY}px`;

    const angle = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.4;
    const distance = 120 + Math.random() * 220;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance + 60;
    const rot = (Math.random() - 0.5) * 720;

    piece.style.setProperty("--dx", `${dx}px`);
    piece.style.setProperty("--dy", `${dy}px`);
    piece.style.setProperty("--rot", `${rot}deg`);

    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 1200);
  }
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

/* --- PLAY MINI-GAME LOGIC --- */
function nextQuestion() {
  const promptEl = document.getElementById("question-prompt");
  const swatchEl = document.getElementById("question-swatch");
  const textEl = document.getElementById("question-text");
  const answersGrid = document.getElementById("answers-grid");

  const isColorQuestion = Math.random() < 0.45;
  let options = new Array();

  if (isColorQuestion) {
    const shuffledCards = ALL_CARDS.slice().sort(() => Math.random() - 0.5);
    const targetCard = shuffledCards.at(0);
    currentAnswer = targetCard.name;

    promptEl.textContent = "which color is this card?";
    swatchEl.style.display = "block";
    swatchEl.style.backgroundColor = targetCard.color;
    textEl.textContent = "???";

    options = shuffledCards.slice(0, 4).map(c => c.name);
  } else {
    swatchEl.style.display = "none";
    const a = Math.floor(Math.random() * 15) + 3;
    const b = Math.floor(Math.random() * 15) + 2;
    const isMultiply = Math.random() < 0.35;

    let correctNum = isMultiply ? a * b : a + b;
    currentAnswer = String(correctNum);

    promptEl.textContent = "solve for tokens!";
    textEl.textContent = isMultiply ? `${a} x ${b} = ?` : `${a} + ${b} = ?`;

    const wrongSet = new Set();
    while (wrongSet.size < 3) {
      const offset = Math.floor(Math.random() * 9) - 4;
      const candidate = correctNum + offset;
      if (candidate > 0 && candidate !== correctNum) {
        wrongSet.add(String(candidate));
      }
    }
    options = new Array(currentAnswer, ...Array.from(wrongSet));
  }

  options.sort(() => Math.random() - 0.5);

  answersGrid.innerHTML = options.map(opt => `
    <button class="answer-btn" onclick="submitAnswer('${opt}')">${opt}</button>
  `).join("");
}

function submitAnswer(choice) {
  const qBox = document.getElementById("question-box");

  if (choice === currentAnswer) {
    quizStreak++;
    let earned = 15;
    if (quizStreak % 5 === 0) {
      earned += 25;
      SFX.openRare();
      showToast(`5x streak bonus! +${earned} tokens!`);
    } else {
      SFX.sell();
    }
    tokens += earned;
    updateTokensUI(earned);
    saveGame();
    document.getElementById("streak-display").textContent = `streak: ${quizStreak}`;
    nextQuestion();
  } else {
    quizStreak = 0;
    SFX.error();
    document.getElementById("streak-display").textContent = "streak: 0";
    qBox.classList.remove("wrong-shake");
    void qBox.offsetWidth;
    qBox.classList.add("wrong-shake");
    showToast(`oops! answer was ${currentAnswer}`);
    nextQuestion();
  }
}

/* --- MARKET & QUANTITY MENU --- */
function renderMarket() {
  const grid = document.getElementById("market-grid");
  grid.innerHTML = PACKS.map(pack => `
    <div class="pack-box" id="pack-${pack.id}" onclick="handlePackClick('${pack.id}')">
      <div class="pack-accent" style="background-color: ${pack.accent}"></div>
      <div class="pack-title">${pack.name}</div>
      <div class="pack-sub">${pack.cards.length} cards</div>
      <div class="pack-cost">${pack.cost} tokens</div>
    </div>
  `).join("");
}

function handlePackClick(packId) {
  if (isOpeningPack) return;
  if (instantOpen) {
    buyPacks(packId, 1);
  } else {
    openBuyModal(packId);
  }
}

function openBuyModal(packId) {
  const pack = PACKS.find(p => p.id === packId);
  if (!pack) return;

  SFX.click();
  selectedBuyPackId = packId;

  document.getElementById("buy-pack-accent").style.backgroundColor = pack.accent;
  document.getElementById("buy-pack-cost").textContent = `${pack.cost} each`;
  document.getElementById("buy-pack-title").textContent = pack.name;

  const totalWeight = pack.cards.reduce((sum, c) => sum + c.weight, 0);
  const oddsText = pack.cards.map(c => {
    const pct = Number(((c.weight / totalWeight) * 100).toFixed(2));
    return `${c.name}: ${pct}%`;
  }).join(" • ");
  document.getElementById("buy-pack-sub").textContent = oddsText;

  const maxAffordable = Math.min(10, Math.floor(tokens / pack.cost));
  const quantities = new Array(1, 3, 5);
  const optionsEl = document.getElementById("buy-options");

  let buttonsHtml = quantities.map(qty => {
    const totalCost = pack.cost * qty;
    const canAfford = tokens >= totalCost;
    return `
      <button class="buy-qty-btn" ${canAfford ? "" : "disabled"} onclick="confirmBuy(${qty})">
        open ${qty}x (${totalCost})
      </button>
    `;
  }).join("");

  const maxQty = maxAffordable > 0 ? maxAffordable : 1;
  const maxCost = pack.cost * maxQty;
  buttonsHtml += `
    <button class="buy-qty-btn" style="background: #b8f2e6;" ${maxAffordable > 0 ? "" : "disabled"} onclick="confirmBuy(${maxQty})">
      max ${maxQty}x (${maxCost})
    </button>
  `;

  optionsEl.innerHTML = buttonsHtml;
  document.getElementById("buy-modal").classList.add("open");
}

function closeBuyModal() {
  SFX.click();
  document.getElementById("buy-modal").classList.remove("open");
  selectedBuyPackId = null;
}

function confirmBuy(qty) {
  const packId = selectedBuyPackId;
  document.getElementById("buy-modal").classList.remove("open");
  selectedBuyPackId = null;
  if (packId) {
    buyPacks(packId, qty);
  }
}
function rollSingleCard(pack) {
  const totalWeight = pack.cards.reduce((sum, c) => sum + c.weight, 0);
  let roll = Math.random() * totalWeight;
  let wonCard = pack.cards.at(0);

  for (const card of pack.cards) {
    if (roll < card.weight) {
      wonCard = card;
      break;
    }
    roll -= card.weight;
  }
  return wonCard;
}

function buyPacks(packId, qty) {
  if (isOpeningPack) return;
  const pack = PACKS.find(p => p.id === packId);
  if (!pack) return;

  const totalCost = pack.cost * qty;
  if (tokens < totalCost) {
    SFX.error();
    showToast("not enough tokens! try the play tab :D");
    return;
  }

  isOpeningPack = true;
  tokens -= totalCost;
  updateTokensUI(-totalCost);

  const packEl = document.getElementById(`pack-${pack.id}`);
  if (packEl) {
    packEl.classList.add("opening");
  }
  SFX.shake();

  const wonCards = new Array();
  for (let i = 0; i < qty; i++) {
    wonCards.push(rollSingleCard(pack));
  }

  setTimeout(() => {
    if (packEl) {
      packEl.classList.remove("opening");
    }

    const gotRare = wonCards.some(c => c.rare);
    if (gotRare) {
      SFX.openRare();
      spawnConfetti();
    } else {
      SFX.openCommon();
    }

    wonCards.forEach(card => {
      ownedCounts[card.id] = (ownedCounts[card.id] || 0) + 1;
    });

    saveGame();
    openRevealModal(wonCards);
    renderCards();
    isOpeningPack = false;
  }, 540);
}

function openRevealModal(cardsList) {
  const modal = document.getElementById("reveal-modal");
  const rowEl = document.getElementById("revealed-cards-row");

  rowEl.className = "revealed-cards-row" + (cardsList.length > 1 ? " multi" : "");
  rowEl.innerHTML = cardsList.map((card, idx) => `
    <div class="revealed-card ${card.rare ? "rare-shine" : ""}"
         style="background-color: ${card.color}; animation-delay: ${idx * 0.06}s;">
      ${getCardIconHtml(card)}
      <div class="card-info">
        <div class="card-name">${formatCardTitle(card)}</div>
        <div class="card-meta">
          <span>${card.rarity}</span>
          <span>x${ownedCounts[card.id]}</span>
        </div>
      </div>
    </div>
  `).join("");

  modal.classList.add("open");
}

function closeModal() {
  SFX.click();
  document.getElementById("reveal-modal").classList.remove("open");
}

function renderCards() {
  const container = document.getElementById("cards-container");
  let unlockedTotal = 0;

  container.innerHTML = PACKS.map(pack => {
    const totalWeight = pack.cards.reduce((sum, c) => sum + c.weight, 0);

    const cardsHtml = pack.cards.map(card => {
      const count = ownedCounts[card.id] || 0;
      const isUnlocked = count > 0;
      if (isUnlocked) unlockedTotal++;
      const pct = Number(((card.weight / totalWeight) * 100).toFixed(2));

      return `
        <div class="card-slot ${isUnlocked ? "unlocked" : "locked"} ${isUnlocked && card.rare ? "rare-shine" : ""}"
             style="background-color: ${isUnlocked ? card.color : "#666666"}"
             onclick="${isUnlocked ? `openSellModal('${card.id}')` : ""}">
          ${isUnlocked ? getCardIconHtml(card) : ""}
          <div class="card-info">
            <div class="card-name">${isUnlocked ? formatCardTitle(card) : "???"}</div>
            <div class="card-meta">
              <span>${card.rarity} (${pct}%)</span>
              <span>${isUnlocked ? "x" + count : "locked"}</span>
            </div>
          </div>
        </div>
      `;
    }).join("");

    return `
      <div class="pack-group">
        <div class="pack-group-title">${pack.name}</div>
        <div class="cards-grid">${cardsHtml}</div>
      </div>
    `;
  }).join("");

  document.getElementById("collection-count").textContent = `${unlockedTotal} / ${ALL_CARDS.length} unlocked`;
}

function openSellModal(cardId) {
  const card = ALL_CARDS.find(c => c.id === cardId);
  const count = ownedCounts[cardId] || 0;
  if (!card || count <= 0) return;

  SFX.click();
  selectedSellCardId = cardId;
  const sellPrice = SELL_VALUES[card.rarity] || 5;

  const preview = document.getElementById("sell-preview");
  preview.style.transform = "";
  preview.style.backgroundColor = card.color;
  preview.className = "sell-preview" + (card.rare ? " rare-shine" : "");
  preview.innerHTML = getCardIconHtml(card);

  const titleEl = document.getElementById("sell-title");
  titleEl.innerHTML = `${formatCardTitle(card)} <span style="font-size: 18px; color: #555555;">(${card.rarity})</span>`;

  document.getElementById("sell-info").textContent = `owned: x${count} • worth ${sellPrice} tokens each`;

  const dupesBtn = document.getElementById("sell-dupes-btn");
  dupesBtn.disabled = count <= 1;
  dupesBtn.textContent = count > 1 ? `sell ${count - 1} dupes` : "no dupes";

  document.getElementById("sell-modal").classList.add("open");
}

function closeSellModal() {
  SFX.click();
  document.getElementById("sell-modal").classList.remove("open");
  selectedSellCardId = null;
}

function sellCard(amount) {
  if (!selectedSellCardId) return;
  const card = ALL_CARDS.find(c => c.id === selectedSellCardId);
  const count = ownedCounts[selectedSellCardId] || 0;
  if (!card || count < amount) return;

  SFX.sell();
  const earned = (SELL_VALUES[card.rarity] || 5) * amount;
  ownedCounts[selectedSellCardId] -= amount;
  tokens += earned;

  updateTokensUI(earned);
  renderCards();
  saveGame();
  showToast(`sold ${amount}x ${card.name} for +${earned} tokens!`);

  if (ownedCounts[selectedSellCardId] <= 0) {
    document.getElementById("sell-modal").classList.remove("open");
    selectedSellCardId = null;
  } else {
    openSellModal(selectedSellCardId);
  }
}

function sellDupes() {
  if (!selectedSellCardId) return;
  const count = ownedCounts[selectedSellCardId] || 0;
  if (count > 1) {
    sellCard(count - 1);
  }
}

function claimDaily() {
  if (dailyClaimed) return;
  SFX.daily();
  dailyClaimed = true;
  tokens += 200;
  updateTokensUI(200);
  saveGame();

  const banner = document.getElementById("daily-banner");
  banner.textContent = "daily reward claimed! (+200 tokens)";
  banner.classList.add("claimed");
  showToast("+200 daily tokens! :D");
}

init();
