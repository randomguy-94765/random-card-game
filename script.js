/* --- BUILT-IN SOUND ENGINE --- */
let audioCtx = null;
let soundMuted = false;

function playTone(freq, type, duration, offset = 0, volume = 0.25) {
  if (soundMuted) return;
  try {
    const AudioClass = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx) audioCtx = new AudioClass();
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
    if (audioCtx.state === "suspended") audioCtx.resume().then(startNote);
    else startNote();
  } catch (e) {}
}

const SFX = {
  click() { playTone(540, "sine", 0.08, 0, 0.22); },
  shake() { [220, 260, 300, 350].forEach((f, i) => playTone(f, "triangle", 0.06, i * 0.12, 0.18)); },
  error() { playTone(180, "sawtooth", 0.14, 0, 0.22); playTone(140, "sawtooth", 0.18, 0.11, 0.22); },
  openCommon() { [330, 440, 554.37].forEach((f, i) => playTone(f, "triangle", 0.16, i * 0.08, 0.24)); },
  openRare() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, "triangle", 0.25, i * 0.07, 0.25)); },
  sell() { playTone(880, "sine", 0.09, 0, 0.22); playTone(1174.66, "sine", 0.2, 0.07, 0.24); },
  daily() { [440, 554.37, 659.25, 880].forEach((f, i) => playTone(f, "triangle", 0.18, i * 0.08, 0.24)); }
};

function toggleMute() {
  soundMuted = !soundMuted;
  const btn = document.getElementById("mute-btn");
  if (btn) btn.textContent = soundMuted ? "sound: off" : "sound: on";
  if (!soundMuted) SFX.click();
  saveGame();
}

/* --- HAND-DRAWN SVG ICONS (PART 1) --- */
const CARD_ICONS = {
  fire: `<svg viewBox="0 0 64 64"><path d="M32 6 C32 6 48 22 48 38 C48 49 41 58 32 58 C23 58 16 49 16 38 C16 30 21 23 21 23 C21 23 22 30 26 30 C24 20 32 6 32 6 Z" fill="#ffbe0b" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><path d="M32 30 C32 30 39 38 39 45 C39 50 36 54 32 54 C28 54 25 50 25 45 C25 38 32 30 32 30 Z" fill="#ffffff"/></svg>`,
  ice: `<svg viewBox="0 0 64 64" stroke="#111111" stroke-width="4" stroke-linecap="round"><line x1="32" y1="8" x2="32" y2="56"/><line x1="8" y1="32" x2="56" y2="32"/><line x1="15" y1="15" x2="49" y2="49"/><line x1="49" y1="15" x2="15" y2="49"/><polygon points="32,20 44,32 32,44 20,32" fill="#e0fbfc" stroke="#111111" stroke-width="4"/></svg>`,
  poison: `<svg viewBox="0 0 64 64"><path d="M32 8 C32 8 50 28 50 42 C50 52 42 58 32 58 C22 58 14 52 14 42 C14 28 32 8 32 8 Z" fill="#b5179e" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><circle cx="27" cy="43" r="4" fill="#ffffff" stroke="#111111" stroke-width="2.5"/><circle cx="38" cy="37" r="3" fill="#ffffff" stroke="#111111" stroke-width="2.5"/><circle cx="35" cy="48" r="2.5" fill="#ffffff" stroke="#111111" stroke-width="2"/></svg>`,
  lightning: `<svg viewBox="0 0 64 64"><polygon points="36,6 14,36 30,36 24,58 50,28 34,28" fill="#ffee32" stroke="#111111" stroke-width="4" stroke-linejoin="round"/></svg>`,
  shadow: `<svg viewBox="0 0 64 64"><path d="M40 10 C25 12 16 24 18 39 C20 51 31 58 44 56 C33 52 27 42 29 30 C30 21 35 14 40 10 Z" fill="#c77dff" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><circle cx="46" cy="22" r="3" fill="#ffffff" stroke="#111111" stroke-width="2"/><circle cx="50" cy="35" r="2.5" fill="#ffffff" stroke="#111111" stroke-width="2"/></svg>`,
  moss: `<svg viewBox="0 0 64 64"><circle cx="24" cy="26" r="10" fill="#80ed99" stroke="#111111" stroke-width="4"/><circle cx="40" cy="26" r="10" fill="#80ed99" stroke="#111111" stroke-width="4"/><circle cx="24" cy="40" r="10" fill="#57cc99" stroke="#111111" stroke-width="4"/><circle cx="40" cy="40" r="10" fill="#57cc99" stroke="#111111" stroke-width="4"/><circle cx="32" cy="33" r="5" fill="#ffffff" stroke="#111111" stroke-width="3"/></svg>`,
  bark: `<svg viewBox="0 0 64 64"><rect x="12" y="22" width="40" height="22" rx="8" fill="#bc6c25" stroke="#111111" stroke-width="4"/><ellipse cx="46" cy="33" rx="6" ry="11" fill="#dda15e" stroke="#111111" stroke-width="4"/><line x1="18" y1="29" x2="34" y2="29" stroke="#111111" stroke-width="3" stroke-linecap="round"/><line x1="22" y1="37" x2="36" y2="37" stroke="#111111" stroke-width="3" stroke-linecap="round"/></svg>`,
  leaf: `<svg viewBox="0 0 64 64"><path d="M14 48 C14 24 34 12 52 12 C52 30 40 50 16 50 Z" fill="#d8f3dc" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><path d="M12 52 L42 22" stroke="#111111" stroke-width="4" stroke-linecap="round"/></svg>`,
  river: `<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round"><path d="M10 24 Q21 14 32 24 T54 24" stroke="#111111" stroke-width="7"/><path d="M10 24 Q21 14 32 24 T54 24" stroke="#90e0ef" stroke-width="3"/><path d="M10 40 Q21 30 32 40 T54 40" stroke="#111111" stroke-width="7"/><path d="M10 40 Q21 30 32 40 T54 40" stroke="#ffffff" stroke-width="3"/></svg>`,
  honey: `<svg viewBox="0 0 64 64"><path d="M22 18 H42 L48 28 V46 C48 51 44 54 38 54 H26 C20 54 16 51 16 46 V28 Z" fill="#ffb703" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><rect x="20" y="12" width="24" height="7" rx="3" fill="#fb8500" stroke="#111111" stroke-width="3.5"/><path d="M24 26 Q32 34 40 26" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/></svg>`,
  peach: `<svg viewBox="0 0 64 64"><path d="M32 20 C22 16 12 24 14 38 C16 49 26 55 32 56 C38 55 48 49 50 38 C52 24 42 16 32 20 Z" fill="#ff758f" stroke="#111111" stroke-width="4"/><path d="M32 20 C34 12 42 10 46 14 C40 18 36 18 32 20 Z" fill="#8ac926" stroke="#111111" stroke-width="3.5" stroke-linejoin="round"/></svg>`,
  mint: `<svg viewBox="0 0 64 64"><rect x="16" y="16" width="32" height="32" rx="7" fill="#ffffff" stroke="#111111" stroke-width="4"/><line x1="22" y1="24" x2="32" y2="24" stroke="#48cae4" stroke-width="4" stroke-linecap="round"/><line x1="22" y1="31" x2="26" y2="31" stroke="#48cae4" stroke-width="4" stroke-linecap="round"/></svg>`,
  cloud: `<svg viewBox="0 0 64 64"><path d="M18 46 H46 C52 46 56 41 56 36 C56 31 52 27 47 26 C45 18 38 14 30 15 C23 16 18 22 18 29 C12 30 8 34 8 39 C8 43 12 46 18 46 Z" fill="#ffffff" stroke="#111111" stroke-width="4" stroke-linejoin="round"/></svg>`,
  soda: `<svg viewBox="0 0 64 64"><rect x="20" y="16" width="24" height="38" rx="5" fill="#9b5de5" stroke="#111111" stroke-width="4"/><line x1="20" y1="24" x2="44" y2="24" stroke="#111111" stroke-width="3.5"/><line x1="20" y1="46" x2="44" y2="46" stroke="#111111" stroke-width="3.5"/><circle cx="32" cy="35" r="5" fill="#ffffff" stroke="#111111" stroke-width="2.5"/></svg>`,
  cotton: `<svg viewBox="0 0 64 64"><path d="M18 42 H46 C51 42 55 38 55 33 C55 28 51 24 46 24 C44 17 37 13 30 14 C23 15 18 20 18 27 C13 28 9 32 9 36 C9 40 13 42 18 42 Z" fill="#ff8fab" stroke="#111111" stroke-width="4"/><path d="M26 42 L32 56 L38 42 Z" fill="#ffffff" stroke="#111111" stroke-width="3.5" stroke-linejoin="round"/></svg>`,
  smoke: `<svg viewBox="0 0 64 64"><circle cx="24" cy="36" r="10" fill="#adb5bd" stroke="#111111" stroke-width="4"/><circle cx="38" cy="34" r="12" fill="#dee2e6" stroke="#111111" stroke-width="4"/><circle cx="31" cy="24" r="9" fill="#f8f9fa" stroke="#111111" stroke-width="4"/></svg>`,
  ghost: `<svg viewBox="0 0 64 64"><path d="M18 52 V28 C18 18 24 12 32 12 C40 12 46 18 46 28 V52 L39 46 L32 52 L25 46 Z" fill="#ffffff" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><circle cx="27" cy="28" r="3" fill="#111111"/><circle cx="37" cy="28" r="3" fill="#111111"/></svg>`,
  bloodmoon: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="20" fill="#e63946" stroke="#111111" stroke-width="4"/><circle cx="25" cy="25" r="4" fill="#b5171e"/><circle cx="38" cy="36" r="5" fill="#b5171e"/><circle cx="26" cy="39" r="2.5" fill="#b5171e"/></svg>`,
  midnight: `<svg viewBox="0 0 64 64"><polygon points="32,8 38,24 55,24 41,34 46,51 32,41 18,51 23,34 9,24 26,24" fill="#ffd166" stroke="#111111" stroke-width="4" stroke-linejoin="round"/></svg>`,
  void: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="21" fill="#3c096c" stroke="#111111" stroke-width="4"/><path d="M32 16 C42 16 48 24 46 34 C44 43 34 47 25 44 C18 41 16 32 21 25 C25 20 33 20 37 25 C40 29 38 35 33 36 C29 37 26 33 28 30" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  asteroid: `<svg viewBox="0 0 64 64"><polygon points="22,12 44,14 54,28 48,48 26,52 12,38 14,22" fill="#8d99ae" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><circle cx="28" cy="28" r="4" fill="#5c677d" stroke="#111111" stroke-width="2.5"/><circle cx="40" cy="38" r="3" fill="#5c677d" stroke="#111111" stroke-width="2.5"/></svg>`,
  star: `<svg viewBox="0 0 64 64"><polygon points="32,8 39,24 56,25 43,36 47,53 32,44 17,53 21,36 8,25 25,24" fill="#ffe66d" stroke="#111111" stroke-width="4" stroke-linejoin="round"/></svg>`,
  rocket: `<svg viewBox="0 0 64 64"><path d="M32 8 C42 18 44 34 42 44 H22 C20 34 22 18 32 8 Z" fill="#ffffff" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><polygon points="22,36 12,46 22,44" fill="#ff595e" stroke="#111111" stroke-width="3.5" stroke-linejoin="round"/><polygon points="42,36 52,46 42,44" fill="#ff595e" stroke="#111111" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="26" r="5" fill="#4cc9f0" stroke="#111111" stroke-width="3"/><polygon points="26,44 32,56 38,44" fill="#ffbe0b" stroke="#111111" stroke-width="3"/></svg>`,
  saturn: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="14" fill="#f4a261" stroke="#111111" stroke-width="4"/><ellipse cx="32" cy="32" rx="26" ry="8" transform="rotate(-22 32 32)" fill="none" stroke="#111111" stroke-width="6"/><ellipse cx="32" cy="32" rx="26" ry="8" transform="rotate(-22 32 32)" fill="none" stroke="#ffe66d" stroke-width="2.5"/></svg>`,
  supernova: `<svg viewBox="0 0 64 64"><polygon points="32,4 38,22 56,16 44,32 58,44 40,42 36,60 28,42 10,48 22,32 8,20 26,22" fill="#ff70a6" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><circle cx="32" cy="32" r="8" fill="#ffffff" stroke="#111111" stroke-width="3"/></svg>`,
  cookie: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="20" fill="#dda15e" stroke="#111111" stroke-width="4"/><circle cx="25" cy="25" r="3" fill="#432818"/><circle cx="39" cy="27" r="3" fill="#432818"/><circle cx="28" cy="39" r="3.5" fill="#432818"/><circle cx="40" cy="38" r="2.5" fill="#432818"/></svg>`,
  donut: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="20" fill="#ff8fab" stroke="#111111" stroke-width="4"/><circle cx="32" cy="32" r="7" fill="#fffdf7" stroke="#111111" stroke-width="4"/><line x1="22" y1="20" x2="26" y2="22" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><line x1="40" y1="21" x2="43" y2="25" stroke="#ffee32" stroke-width="3" stroke-linecap="round"/></svg>`,
  pizza: `<svg viewBox="0 0 64 64"><polygon points="32,10 12,50 52,50" fill="#ffca3a" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><path d="M12 50 Q32 56 52 50" fill="none" stroke="#e07a5f" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="30" r="3.5" fill="#e63946" stroke="#111111" stroke-width="2"/><circle cx="26" cy="42" r="3.5" fill="#e63946" stroke="#111111" stroke-width="2"/><circle cx="38" cy="42" r="3.5" fill="#e63946" stroke="#111111" stroke-width="2"/></svg>`,
  burger: `<svg viewBox="0 0 64 64"><path d="M14 28 C14 16 50 16 50 28 Z" fill="#f4a261" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><rect x="12" y="32" width="40" height="7" rx="3.5" fill="#6f4e37" stroke="#111111" stroke-width="3.5"/><path d="M14 42 H50 C50 48 44 50 32 50 C20 50 14 48 14 42 Z" fill="#f4a261" stroke="#111111" stroke-width="4" stroke-linejoin="round"/></svg>`,
  taco: `<svg viewBox="0 0 64 64"><path d="M10 42 C10 22 54 22 54 42 Z" fill="#ffd166" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><path d="M14 34 Q22 26 32 34 T50 34" fill="none" stroke="#8ac926" stroke-width="5" stroke-linecap="round"/><circle cx="26" cy="32" r="3" fill="#e63946"/><circle cx="38" cy="32" r="3" fill="#e63946"/></svg>`,
  bubble: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="19" fill="#caf0f8" stroke="#111111" stroke-width="4"/><path d="M23 23 A10 10 0 0 1 32 19" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="18" r="5" fill="#caf0f8" stroke="#111111" stroke-width="3"/></svg>`,
  shell: `<svg viewBox="0 0 64 64"><path d="M14 40 C12 24 22 14 32 14 C42 14 52 24 50 40 L38 50 H26 Z" fill="#ffccd5" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><line x1="32" y1="16" x2="32" y2="48" stroke="#111111" stroke-width="3"/><line x1="23" y1="20" x2="28" y2="48" stroke="#111111" stroke-width="3"/><line x1="41" y1="20" x2="36" y2="48" stroke="#111111" stroke-width="3"/></svg>`,
  jellyfish: `<svg viewBox="0 0 64 64"><path d="M16 30 C16 16 48 16 48 30 Z" fill="#ff70a6" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><path d="M22 30 Q20 42 23 52" fill="none" stroke="#111111" stroke-width="3.5" stroke-linecap="round"/><path d="M32 30 Q34 42 31 54" fill="none" stroke="#111111" stroke-width="3.5" stroke-linecap="round"/><path d="M42 30 Q40 42 43 52" fill="none" stroke="#111111" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  shark: `<svg viewBox="0 0 64 64"><path d="M14 46 C22 36 26 22 30 12 C38 22 42 36 50 46 Z" fill="#4cc9f0" stroke="#111111" stroke-width="4" stroke-linejoin="round"/><path d="M10 46 Q21 40 32 46 T54 46" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/></svg>`,
  kraken: `<svg viewBox="0 0 64 64"><path d="M20 34 C18 18 24 10 32 10 C40 10 46 18 44 34 Z" fill="#7209b7" stroke="#111111" stroke-width="4"/><circle cx="27" cy="25" r="3" fill="#ffee32"/><circle cx="37" cy="25" r="3" fill="#ffee32"/><path d="M20 34 Q12 44 16 52" fill="none" stroke="#111111" stroke-width="4" stroke-linecap="round"/><path d="M28 34 Q26 46 28 54" fill="none" stroke="#111111" stroke-width="4" stroke-linecap="round"/><path d="M36 34 Q38 46 36 54" fill="none" stroke="#111111" stroke-width="4" stroke-linecap="round"/><path d="M44 34 Q52 44 48 52" fill="none" stroke="#111111" stroke-width="4" stroke-linecap="round"/></svg>`
};

let tokens = 150, dailyClaimed = false, selectedSellCardId = null, selectedSellVariantId = "normal", selectedBuyPackId = null;
let instantOpen = false, isOpeningPack = false, quizStreak = 0, currentAnswer = "";
const ownedCounts = {};
const variantInventory = {}; // { c1: { normal: 2, golden: 1 } }

const VARIANTS = [
  { id: "normal", label: "normal", mult: 1, weight: 84.0 },
  { id: "golden", label: "golden", mult: 2, weight: 10.0 },
  { id: "holo", label: "holo", mult: 3, weight: 4.5 },
  { id: "shadow", label: "shadow", mult: 5, weight: 1.5 }
];
const VARIANT_RANK = { normal: 0, golden: 1, holo: 2, shadow: 3 };
const SELL_VALUES = { common: 5, uncommon: 10, rare: 25, epic: 50, chroma: 150 };
const PACKS = [
  { id: "primary", name: "crayon pack", accent: "#ff595e", cost: 25, cards: [
    { id: "c1", name: "cherry red", color: "#e63946", rarity: "common", rare: false, weight: 30, desc: "a classic waxy red crayon." },
    { id: "c2", name: "ocean blue", color: "#1d3557", rarity: "common", rare: false, weight: 30, desc: "deep blue straight out of the box." },
    { id: "c3", name: "tangerine", color: "#f77f00", rarity: "uncommon", rare: false, weight: 20, desc: "bright citrusy orange shade." },
    { id: "c4", name: "sunshine", color: "#fcbf49", rarity: "rare", rare: true, weight: 14.5, desc: "warm golden-yellow glow." },
    { id: "c5", name: "bubblegum", color: "#ff70a6", rarity: "epic", rare: true, weight: 5.5, desc: "sweet pastel pink favorite." }
  ]},
  { id: "nature", name: "garden pack", accent: "#8ac926", cost: 35, cards: [
    { id: "c6", name: "moss green", color: "#386641", icon: "moss", rarity: "common", rare: false, weight: 29, desc: "soft forest floor moss." },
    { id: "c7", name: "muddy bark", color: "#6f4e37", icon: "bark", rarity: "common", rare: false, weight: 29, desc: "sturdy old oak tree log." },
    { id: "c8", name: "leafy lime", color: "#a7c957", icon: "leaf", rarity: "uncommon", rare: false, weight: 20.5, desc: "freshly sprouted spring leaf." },
    { id: "c9", name: "river teal", color: "#2a9d8f", icon: "river", rarity: "rare", rare: true, weight: 15, desc: "cool rushing mountain stream." },
    { id: "c10", name: "golden honey", color: "#e9c46a", icon: "honey", rarity: "epic", rare: true, weight: 6.5, desc: "sweet nectar guarded by bees." }
  ]},
  { id: "snack", name: "snack pack", accent: "#ffbe0b", cost: 40, cards: [
    { id: "f1", name: "cookie", color: "#bc6c25", icon: "cookie", rarity: "common", rare: false, weight: 30, desc: "warm chocolate chip treat." },
    { id: "f2", name: "donut", color: "#ff758f", icon: "donut", rarity: "common", rare: false, weight: 30, desc: "pink frosted with sprinkles." },
    { id: "f3", name: "pizza", color: "#e85d04", icon: "pizza", rarity: "uncommon", rare: false, weight: 20, desc: "cheesy pepperoni slice." },
    { id: "f4", name: "burger", color: "#d97706", icon: "burger", rarity: "rare", rare: true, weight: 14, desc: "double stacked deluxe burger." },
    { id: "f5", name: "golden taco", color: "#ffb703", icon: "taco", rarity: "epic", rare: true, weight: 6, desc: "it's raining tacos." }
  ]},
  { id: "elemental", name: "elemental pack", accent: "#ff9f1c", cost: 45, cards: [
    { id: "e1", name: "fire", color: "#e85d04", icon: "fire", rarity: "common", rare: false, weight: 28.5, desc: "blazing spark of pure heat." },
    { id: "e2", name: "ice", color: "#48cae4", icon: "ice", rarity: "common", rare: false, weight: 28.5, desc: "frozen crystal from the tundra." },
    { id: "e3", name: "poison", color: "#7209b7", icon: "poison", rarity: "uncommon", rare: false, weight: 20.5, desc: "careful, you might die!" },
    { id: "e4", name: "lightning", color: "#f7b801", icon: "lightning", rarity: "rare", rare: true, weight: 15.5, desc: "when theres rain, there's THUNDER." },
    { id: "e5", name: "shadow", color: "#240046", icon: "shadow", rarity: "epic", rare: true, weight: 7, desc: "mysterious eclipse energy." }
  ]},
  { id: "pastel", name: "candy pack", accent: "#ffca3a", cost: 50, cards: [
    { id: "c11", name: "peach fuzz", color: "#ffb5a7", icon: "peach", rarity: "common", rare: false, weight: 29.5, desc: "soft fuzzy summer peach." },
    { id: "c12", name: "mint ice", color: "#b8f2e6", icon: "mint", rarity: "common", rare: false, weight: 29.5, desc: "chilly peppermint cube." },
    { id: "c13", name: "baby blue", color: "#a2d2ff", icon: "cloud", rarity: "uncommon", rare: false, weight: 22, desc: "fluffy daydream sky cloud." },
    { id: "c14", name: "grape soda", color: "#bdb2ff", icon: "soda", rarity: "rare", rare: true, weight: 17.5, desc: "fizzy purple grape pop." },
    { id: "c15", name: "cotton candy", color: "#ffc6ff", icon: "cotton", rarity: "chroma", rare: true, weight: 1.5, desc: "spun sugar carnival magic!" }
  ]},
  { id: "ocean", name: "ocean pack", accent: "#00b4d8", cost: 55, cards: [
    { id: "o1", name: "bubble", color: "#90e0ef", icon: "bubble", rarity: "common", rare: false, weight: 29.5, desc: "floating iridescent sea bubble." },
    { id: "o2", name: "seashell", color: "#ffb3c6", icon: "shell", rarity: "common", rare: false, weight: 29.5, desc: "echoes the sound of waves." },
    { id: "o3", name: "jellyfish", color: "#ff70a6", icon: "jellyfish", rarity: "uncommon", rare: false, weight: 21, desc: "glowing deep-sea drifter." },
    { id: "o4", name: "shark", color: "#0077b6", icon: "shark", rarity: "rare", rare: true, weight: 18, desc: "swift apex ocean hunter." },
    { id: "o5", name: "kraken", color: "#3c096c", icon: "kraken", rarity: "chroma", rare: true, weight: 2, desc: "ancient ruler of the abyss!" }
  ]},
  { id: "space", name: "space pack", accent: "#4cc9f0", cost: 60, cards: [
    { id: "s1", name: "asteroid", color: "#4a4e69", icon: "asteroid", rarity: "common", rare: false, weight: 29, desc: "drifting cosmic space rock." },
    { id: "s2", name: "star", color: "#1d3557", icon: "star", rarity: "common", rare: false, weight: 29, desc: "shining beacon in the dark." },
    { id: "s3", name: "rocket", color: "#e63946", icon: "rocket", rarity: "uncommon", rare: false, weight: 22, desc: "blasting off past orbit." },
    { id: "s4", name: "saturn", color: "#f4a261", icon: "saturn", rarity: "rare", rare: true, weight: 18, desc: "ringed gas giant of wonder." },
    { id: "s5", name: "supernova", color: "#7209b7", icon: "supernova", rarity: "chroma", rare: true, weight: 2, desc: "exploding starlight burst!" }
  ]},
  { id: "void", name: "spooky pack", accent: "#6a4c93", cost: 75, cards: [
    { id: "c16", name: "ash gray", color: "#4a4e69", icon: "smoke", rarity: "common", rare: false, weight: 30, desc: "chilly midnight graveyard fog." },
    { id: "c17", name: "plum shadow", color: "#5e548e", icon: "ghost", rarity: "uncommon", rare: false, weight: 30, desc: "friendly floating phantom." },
    { id: "c18", name: "blood moon", color: "#9e2a2b", icon: "bloodmoon", rarity: "rare", rare: true, weight: 25, desc: "crimson full moon rising." },
    { id: "c19", name: "midnight", color: "#22223b", icon: "midnight", rarity: "epic", rare: true, weight: 12.5, desc: "witching hour starlight." },
    { id: "c20", name: "pure void", color: "#0b090a", icon: "void", rarity: "chroma", rare: true, weight: 2.5, desc: "endless nothingness itself!" }
  ]}
];

const ALL_CARDS = PACKS.flatMap(p => p.cards);

function getCardIconHtml(card) { return card.icon && CARD_ICONS[card.icon] ? `<div class="card-icon">${CARD_ICONS[card.icon]}</div>` : ""; }
function getVariantObj(id) { return VARIANTS.find(v => v.id === id) || VARIANTS[0]; }
function getVariantClass(id) { return id && id !== "normal" ? `variant-${id}` : ""; }
function getVariantBadge(id) { return id && id !== "normal" ? `<span class="variant-tag tag-${id}">${id}</span>` : ""; }
function makeWaveText(text, rainbow = false) {
  const cls = rainbow ? "rainbow-letter" : "wave-letter";
  return text.split("").map((ch, i) => ch === " " ? " " : `<span class="${cls}" style="--i:${i}">${ch}</span>`).join("");
}
function formatCardTitle(card) {
  if (card.rarity === "chroma") return makeWaveText(card.name, true);
  if (card.rarity === "epic" || card.rarity === "rare") return makeWaveText(card.name, false);
  return card.name;
}

function toggleInstantOpen() {
  instantOpen = !instantOpen; SFX.click();
  const btn = document.getElementById("instant-btn");
  if (btn) { btn.textContent = instantOpen ? "instant open: on" : "instant open: off"; btn.style.background = instantOpen ? "#b8f2e6" : "#ffffff"; }
  showToast(instantOpen ? "instant open on! (opens 1x)" : "instant open off! (shows menu)");
  saveGame();
}

function syncVariantInventory() {
  ALL_CARDS.forEach(c => {
    const total = ownedCounts[c.id] || 0;
    if (!variantInventory[c.id]) variantInventory[c.id] = {};
    const tracked = Object.values(variantInventory[c.id]).reduce((s, n) => s + n, 0);
    if (total > tracked) variantInventory[c.id].normal = (variantInventory[c.id].normal || 0) + (total - tracked);
  });
}

function saveVariants() { localStorage.setItem("card_variant_inv_v1", JSON.stringify(variantInventory)); }

function init() {
  loadGame();
  try { Object.assign(variantInventory, JSON.parse(localStorage.getItem("card_variant_inv_v1") || "{}")); } catch (e) {}
  syncVariantInventory();
  renderMarket(); renderCards(); updateTokensUI(); nextQuestion(); setupSellCardTilt();
  const banner = document.getElementById("daily-banner");
  if (banner && !dailyClaimed) banner.innerHTML = makeWaveText("you have daily rewards! :D", false);
}
function setupSellCardTilt() {
  const modal = document.getElementById("sell-modal"), preview = document.getElementById("sell-preview");
  modal.addEventListener("mousemove", (e) => {
    if (!modal.classList.contains("open")) return;
    const rect = preview.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2, y = e.clientY - rect.top - rect.height / 2;
    preview.style.transform = `rotateX(${Math.max(-18, Math.min(18, -(y / (rect.height / 2)) * 14))}deg) rotateY(${Math.max(-18, Math.min(18, (x / (rect.width / 2)) * 14))}deg) scale(1.04)`;
  });
  modal.addEventListener("mouseleave", () => { preview.style.transform = ""; });
}

function switchTab(tab) {
  if (isOpeningPack) return;
  SFX.click();
  ["market", "cards", "play"].forEach(t => {
    document.getElementById(`tab-${t}`).classList.toggle("active", tab === t);
    document.getElementById(`view-${t}`).classList.toggle("active", tab === t);
  });
  if (tab === "cards") renderCards();
  if (tab === "play") nextQuestion();
}

function updateTokensUI(delta = 0) {
  const display = document.getElementById("coin-display"), box = display.parentElement;
  display.textContent = tokens;
  if (delta !== 0) {
    box.classList.remove("bump"); void box.offsetWidth; box.classList.add("bump");
    if (delta > 0) {
      const rect = document.querySelector(".coins-box").getBoundingClientRect();
      const el = document.createElement("div");
      el.className = "floating-token"; el.textContent = `+${delta}`;
      el.style.left = `${rect.left + rect.width / 2 - 20}px`; el.style.top = `${rect.top - 10}px`;
      document.body.appendChild(el); setTimeout(() => el.remove(), 1000);
    }
  }
}

function spawnConfetti() {
  const colors = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93", "#ff70a6"];
  for (let i = 0; i < 36; i++) {
    const p = document.createElement("div");
    p.className = "confetti-piece"; p.style.backgroundColor = colors[i % colors.length];
    p.style.left = `${window.innerWidth / 2}px`; p.style.top = `${window.innerHeight / 2}px`;
    const ang = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.4, dist = 120 + Math.random() * 220;
    p.style.setProperty("--dx", `${Math.cos(ang) * dist}px`); p.style.setProperty("--dy", `${Math.sin(ang) * dist + 60}px`);
    p.style.setProperty("--rot", `${(Math.random() - 0.5) * 720}deg`);
    document.body.appendChild(p); setTimeout(() => p.remove(), 1200);
  }
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
}

function nextQuestion() {
  const promptEl = document.getElementById("question-prompt"), swatchEl = document.getElementById("question-swatch");
  const textEl = document.getElementById("question-text"), answersGrid = document.getElementById("answers-grid");
  let options = [];
  if (Math.random() < 0.45) {
    const shuffled = ALL_CARDS.slice().sort(() => Math.random() - 0.5);
    currentAnswer = shuffled[0].name;
    promptEl.textContent = "which color is this card?"; swatchEl.style.display = "block";
    swatchEl.style.backgroundColor = shuffled[0].color; textEl.textContent = "???";
    options = shuffled.slice(0, 4).map(c => c.name);
  } else {
    swatchEl.style.display = "none";
    const a = Math.floor(Math.random() * 15) + 3, b = Math.floor(Math.random() * 15) + 2, isMult = Math.random() < 0.35;
    const ans = isMult ? a * b : a + b;
    currentAnswer = String(ans); promptEl.textContent = "solve for tokens!";
    textEl.textContent = isMult ? `${a} x ${b} = ?` : `${a} + ${b} = ?`;
    const wrong = new Set();
    while (wrong.size < 3) { const c = ans + Math.floor(Math.random() * 9) - 4; if (c > 0 && c !== ans) wrong.add(String(c)); }
    options = [currentAnswer, ...Array.from(wrong)];
  }
  options.sort(() => Math.random() - 0.5);
  answersGrid.innerHTML = options.map(o => `<button class="answer-btn" onclick="submitAnswer('${o}')">${o}</button>`).join("");
}

function submitAnswer(choice) {
  const qBox = document.getElementById("question-box");
  if (choice === currentAnswer) {
    quizStreak++;
    const earned = quizStreak % 5 === 0 ? 40 : 15;
    if (quizStreak % 5 === 0) { SFX.openRare(); showToast(`5x streak bonus! +${earned} tokens!`); } else SFX.sell();
    tokens += earned; updateTokensUI(earned); saveGame();
    document.getElementById("streak-display").textContent = `streak: ${quizStreak}`;
  } else {
    quizStreak = 0; SFX.error(); document.getElementById("streak-display").textContent = "streak: 0";
    qBox.classList.remove("wrong-shake"); void qBox.offsetWidth; qBox.classList.add("wrong-shake");
    showToast(`oops! answer was ${currentAnswer}`);
  }
  nextQuestion();
}

function renderMarket() {
  document.getElementById("market-grid").innerHTML = PACKS.map(p => `
    <div class="pack-box" id="pack-${p.id}" onclick="handlePackClick('${p.id}')">
      <div class="pack-accent" style="background-color: ${p.accent}"></div>
      <div class="pack-title">${p.name}</div><div class="pack-sub">${p.cards.length} cards</div><div class="pack-cost">${p.cost} tokens</div>
    </div>`).join("");
}

function handlePackClick(id) { if (!isOpeningPack) instantOpen ? buyPacks(id, 1) : openBuyModal(id); }

function openBuyModal(packId) {
  const pack = PACKS.find(p => p.id === packId);
  if (!pack) return;
  SFX.click(); selectedBuyPackId = packId;
  document.getElementById("buy-pack-accent").style.backgroundColor = pack.accent;
  document.getElementById("buy-pack-cost").textContent = `${pack.cost} each`;
  document.getElementById("buy-pack-title").textContent = pack.name;
  const totalW = pack.cards.reduce((s, c) => s + c.weight, 0);
  document.getElementById("buy-pack-sub").textContent = pack.cards.map(c => `${c.name}: ${Number(((c.weight / totalW) * 100).toFixed(2))}%`).join(" • ") + " | variants: golden 10%, holo 4.5%, shadow 1.5%";
  const maxAff = Math.min(10, Math.floor(tokens / pack.cost));
  let html = [1, 3, 5].map(q => `<button class="buy-qty-btn" ${tokens >= pack.cost * q ? "" : "disabled"} onclick="confirmBuy(${q})">open ${q}x (${pack.cost * q})</button>`).join("");
  const maxQ = maxAff > 0 ? maxAff : 1;
  html += `<button class="buy-qty-btn" style="background: #b8f2e6;" ${maxAff > 0 ? "" : "disabled"} onclick="confirmBuy(${maxQ})">max ${maxQ}x (${pack.cost * maxQ})</button>`;
  document.getElementById("buy-options").innerHTML = html;
  document.getElementById("buy-modal").classList.add("open");
}

function closeBuyModal() { SFX.click(); document.getElementById("buy-modal").classList.remove("open"); selectedBuyPackId = null; }
function confirmBuy(qty) { const id = selectedBuyPackId; document.getElementById("buy-modal").classList.remove("open"); selectedBuyPackId = null; if (id) buyPacks(id, qty); }
function rollWeighted(items) {
  const total = items.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * total;
  for (const item of items) { if (r < item.weight) return item; r -= item.weight; }
  return items[0];
}

function buyPacks(packId, qty) {
  if (isOpeningPack) return;
  const pack = PACKS.find(p => p.id === packId);
  if (!pack) return;
  const totalCost = pack.cost * qty;
  if (tokens < totalCost) { SFX.error(); showToast("not enough tokens! try the play tab :D"); return; }

  isOpeningPack = true; tokens -= totalCost; updateTokensUI(-totalCost);
  const packEl = document.getElementById(`pack-${pack.id}`);
  if (packEl) packEl.classList.add("opening");
  SFX.shake();

  const pulls = [];
  for (let i = 0; i < qty; i++) pulls.push({ card: rollWeighted(pack.cards), variant: rollWeighted(VARIANTS) });

  setTimeout(() => {
    if (packEl) packEl.classList.remove("opening");
    if (pulls.some(p => p.card.rare || p.variant.id !== "normal")) { SFX.openRare(); spawnConfetti(); } else SFX.openCommon();
    pulls.forEach(({ card, variant }) => {
      ownedCounts[card.id] = (ownedCounts[card.id] || 0) + 1;
      if (!variantInventory[card.id]) variantInventory[card.id] = {};
      variantInventory[card.id][variant.id] = (variantInventory[card.id][variant.id] || 0) + 1;
    });
    saveGame(); saveVariants(); openRevealModal(pulls); renderCards(); isOpeningPack = false;
  }, 540);
}

function openRevealModal(pullsList) {
  const modal = document.getElementById("reveal-modal"), rowEl = document.getElementById("revealed-cards-row");
  const norm = pullsList.map(p => p.card ? p : { card: p, variant: VARIANTS[0] });
  rowEl.className = "revealed-cards-row" + (norm.length > 1 ? " multi" : "");
  rowEl.innerHTML = norm.map(({ card, variant }, idx) => {
    const vCount = (variantInventory[card.id] && variantInventory[card.id][variant.id]) || ownedCounts[card.id] || 1;
    return `<div class="revealed-card ${card.rare ? "rare-shine" : ""} ${getVariantClass(variant.id)}" style="background-color: ${card.color}; animation-delay: ${idx * 0.06}s;">
      ${getCardIconHtml(card)}
      <div class="card-info">${getVariantBadge(variant.id)}<div class="card-name">${formatCardTitle(card)}</div>
      <div class="card-meta"><span>${card.rarity}</span><span>x${vCount}</span></div><div class="card-desc">${card.desc || ""}</div></div></div>`;
  }).join("");
  modal.classList.add("open");
}

function closeModal() { SFX.click(); document.getElementById("reveal-modal").classList.remove("open"); }

function renderCards() {
  syncVariantInventory();
  const container = document.getElementById("cards-container");
  let unlockedTotal = 0;

  container.innerHTML = PACKS.map(pack => {
    const totalW = pack.cards.reduce((s, c) => s + c.weight, 0);
    const cardsHtml = pack.cards.map(card => {
      const count = ownedCounts[card.id] || 0, isUnlocked = count > 0;
      if (isUnlocked) unlockedTotal++;
      const pct = Number(((card.weight / totalW) * 100).toFixed(2));
      const inv = variantInventory[card.id] || {};
      const ownedVars = VARIANTS.filter(v => (inv[v.id] || 0) > 0);
      const bestVar = ownedVars.length > 0 ? ownedVars[ownedVars.length - 1].id : "normal";
      const badge = ownedVars.length > 1 ? `<span class="variant-tag tag-${bestVar}">${ownedVars.length} variants</span>` : getVariantBadge(bestVar);

      return `<div class="card-slot ${isUnlocked ? "unlocked" : "locked"} ${isUnlocked && card.rare ? "rare-shine" : ""} ${isUnlocked ? getVariantClass(bestVar) : ""}" style="background-color: ${isUnlocked ? card.color : "#666666"}" onclick="${isUnlocked ? `handleCardSlotClick('${card.id}')` : ""}">
        ${isUnlocked ? getCardIconHtml(card) : ""}
        <div class="card-info">${isUnlocked ? badge : ""}<div class="card-name">${isUnlocked ? formatCardTitle(card) : "???"}</div>
        <div class="card-meta"><span>${card.rarity} (${pct}%)</span><span>${isUnlocked ? "x" + count : "locked"}</span></div></div></div>`;
    }).join("");
    return `<div class="pack-group"><div class="pack-group-title">${pack.name}</div><div class="cards-grid">${cardsHtml}</div></div>`;
  }).join("");
  document.getElementById("collection-count").textContent = `${unlockedTotal} / ${ALL_CARDS.length} unlocked`;
}

function handleCardSlotClick(cardId) {
  syncVariantInventory();
  const inv = variantInventory[cardId] || {};
  const ownedVars = VARIANTS.filter(v => (inv[v.id] || 0) > 0);
  if (ownedVars.length > 1) openVariantSelector(cardId);
  else openSellModal(cardId, ownedVars[0] ? ownedVars[0].id : "normal");
}

function openVariantSelector(cardId) {
  const card = ALL_CARDS.find(c => c.id === cardId);
  if (!card) return;
  SFX.click();
  const inv = variantInventory[cardId] || {};
  const ownedVars = VARIANTS.filter(v => (inv[v.id] || 0) > 0);
  document.getElementById("variant-modal-title").innerHTML = `${formatCardTitle(card)} — all variants`;
  document.getElementById("variant-grid").innerHTML = ownedVars.map(v => `
    <div class="variant-choice-card ${card.rare ? "rare-shine" : ""} ${getVariantClass(v.id)}" style="background-color: ${card.color};" onclick="closeVariantModal(); openSellModal('${card.id}', '${v.id}');">
      ${getCardIconHtml(card)}
      <div class="card-info">${getVariantBadge(v.id)}<div class="card-name">${formatCardTitle(card)}</div>
      <div class="card-meta"><span>${v.label}</span><span>x${inv[v.id]}</span></div></div></div>`).join("");
  document.getElementById("variant-modal").classList.add("open");
}

function closeVariantModal() { document.getElementById("variant-modal").classList.remove("open"); }

function openSellModal(cardId, variantId = "normal") {
  const card = ALL_CARDS.find(c => c.id === cardId);
  const inv = variantInventory[cardId] || {};
  const count = inv[variantId] || 0;
  if (!card || count <= 0) return;

  SFX.click(); selectedSellCardId = cardId; selectedSellVariantId = variantId;
  const varObj = getVariantObj(variantId);
  const sellPrice = (SELL_VALUES[card.rarity] || 5) * varObj.mult;

  const preview = document.getElementById("sell-preview");
  preview.style.transform = ""; preview.style.backgroundColor = card.color;
  preview.className = `sell-preview ${card.rare ? "rare-shine" : ""} ${getVariantClass(variantId)}`;
  preview.innerHTML = getCardIconHtml(card);

  document.getElementById("sell-title").innerHTML = `${getVariantBadge(variantId)} ${formatCardTitle(card)} <span style="font-size: 16px; color: #555555;">(${card.rarity})</span>`;
  document.getElementById("sell-info").innerHTML = `<em>"${card.desc || ""}"</em><br>owned: x${count} • worth ${sellPrice} tokens each`;

  const dupesBtn = document.getElementById("sell-dupes-btn");
  dupesBtn.disabled = count <= 1;
  dupesBtn.textContent = count > 1 ? `sell ${count - 1} dupes` : "no dupes";
  document.getElementById("sell-modal").classList.add("open");
}

function closeSellModal() { SFX.click(); document.getElementById("sell-modal").classList.remove("open"); selectedSellCardId = null; }

function sellCard(amount) {
  if (!selectedSellCardId) return;
  const card = ALL_CARDS.find(c => c.id === selectedSellCardId);
  const inv = variantInventory[selectedSellCardId] || {};
  const count = inv[selectedSellVariantId] || 0;
  if (!card || count < amount) return;

  SFX.sell();
  const varObj = getVariantObj(selectedSellVariantId);
  const earned = (SELL_VALUES[card.rarity] || 5) * varObj.mult * amount;
  inv[selectedSellVariantId] -= amount;
  ownedCounts[selectedSellCardId] = Math.max(0, (ownedCounts[selectedSellCardId] || 0) - amount);
  tokens += earned;

  updateTokensUI(earned); renderCards(); saveGame(); saveVariants();
  showToast(`sold ${amount}x ${varObj.label} ${card.name} for +${earned} tokens!`);

  if (inv[selectedSellVariantId] <= 0) closeSellModal();
  else openSellModal(selectedSellCardId, selectedSellVariantId);
}

function sellDupes() {
  if (!selectedSellCardId) return;
  const inv = variantInventory[selectedSellCardId] || {};
  const count = inv[selectedSellVariantId] || 0;
  if (count > 1) sellCard(count - 1);
}

function claimDaily() {
  if (dailyClaimed) return;
  SFX.daily(); dailyClaimed = true; tokens += 200; updateTokensUI(200); saveGame();
  const banner = document.getElementById("daily-banner");
  banner.textContent = "daily reward claimed! (+200 tokens)"; banner.classList.add("claimed");
  showToast("+200 daily tokens! :D");
}

init();
