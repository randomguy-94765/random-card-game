let tokens = 150;
let dailyClaimed = false;
let selectedSellCardId = null;
const ownedCounts = {};

const SELL_VALUES = {
  common: 5,
  uncommon: 10,
  rare: 25,
  epic: 50,
  chroma: 100
};

const PACKS = new Array(
  {
    id: "primary",
    name: "crayon pack",
    accent: "#ff595e",
    cost: 25,
    cards: new Array(
      { id: "c1", name: "cherry red", color: "#e63946", rarity: "common", rare: false, weight: 32 },
      { id: "c2", name: "ocean blue", color: "#1d3557", rarity: "common", rare: false, weight: 32 },
      { id: "c3", name: "tangerine", color: "#f77f00", rarity: "uncommon", rare: false, weight: 20 },
      { id: "c4", name: "sunshine", color: "#fcbf49", rarity: "rare", rare: true, weight: 12 },
      { id: "c5", name: "bubblegum", color: "#ff70a6", rarity: "epic", rare: true, weight: 4 }
    )
  },
  {
    id: "nature",
    name: "garden pack",
    accent: "#8ac926",
    cost: 35,
    cards: new Array(
      { id: "c6", name: "moss green", color: "#386641", rarity: "common", rare: false, weight: 32 },
      { id: "c7", name: "muddy bark", color: "#6f4e37", rarity: "common", rare: false, weight: 32 },
      { id: "c8", name: "leafy lime", color: "#a7c957", rarity: "uncommon", rare: false, weight: 20 },
      { id: "c9", name: "river teal", color: "#2a9d8f", rarity: "rare", rare: true, weight: 12 },
      { id: "c10", name: "golden honey", color: "#e9c46a", rarity: "epic", rare: true, weight: 4 }
    )
  },
  {
    id: "pastel",
    name: "candy pack",
    accent: "#ffca3a",
    cost: 50,
    cards: new Array(
      { id: "c11", name: "peach fuzz", color: "#ffb5a7", rarity: "common", rare: false, weight: 30 },
      { id: "c12", name: "mint ice", color: "#b8f2e6", rarity: "common", rare: false, weight: 30 },
      { id: "c13", name: "baby blue", color: "#a2d2ff", rarity: "uncommon", rare: false, weight: 22 },
      { id: "c14", name: "grape soda", color: "#bdb2ff", rarity: "rare", rare: true, weight: 13 },
      { id: "c15", name: "cotton candy", color: "#ffc6ff", rarity: "chroma", rare: true, weight: 5 }
    )
  },
  {
    id: "void",
    name: "spooky pack",
    accent: "#6a4c93",
    cost: 75,
    cards: new Array(
      { id: "c16", name: "ash gray", color: "#4a4e69", rarity: "common", rare: false, weight: 30 },
      { id: "c17", name: "plum shadow", color: "#5e548e", rarity: "uncommon", rare: false, weight: 28 },
      { id: "c18", name: "blood moon", color: "#9e2a2b", rarity: "rare", rare: true, weight: 22 },
      { id: "c19", name: "midnight", color: "#22223b", rarity: "epic", rare: true, weight: 14 },
      { id: "c20", name: "pure void", color: "#0b090a", rarity: "chroma", rare: true, weight: 6 }
    )
  }
);

const ALL_CARDS = PACKS.flatMap(p => p.cards);

function init() {
  renderMarket();
  renderCards();
  updateTokensUI();
}

function switchTab(tab) {
  if (typeof SFX !== "undefined") SFX.click();
  document.getElementById("tab-market").classList.toggle("active", tab === "market");
  document.getElementById("tab-cards").classList.toggle("active", tab === "cards");
  document.getElementById("view-market").classList.toggle("active", tab === "market");
  document.getElementById("view-cards").classList.toggle("active", tab === "cards");
  if (tab === "cards") renderCards();
}

function updateTokensUI() {
  document.getElementById("coin-display").textContent = tokens;
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function renderMarket() {
  const grid = document.getElementById("market-grid");
  grid.innerHTML = PACKS.map(pack => `
    <div class="pack-box" onclick="buyPack('${pack.id}')">
      <div class="pack-accent" style="background-color: ${pack.accent}"></div>
      <div class="pack-title">${pack.name}</div>
      <div class="pack-sub">${pack.cards.length} cards</div>
      <div class="pack-cost">${pack.cost} tokens</div>
    </div>
  `).join("");
}

function buyPack(packId) {
  const pack = PACKS.find(p => p.id === packId);
  if (!pack) return;

  if (tokens < pack.cost) {
    if (typeof SFX !== "undefined") SFX.error();
    showToast("not enough tokens! :(");
    return;
  }

  tokens -= pack.cost;
  updateTokensUI();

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

  if (typeof SFX !== "undefined") {
    if (wonCard.rare) {
      SFX.openRare();
    } else {
      SFX.openCommon();
    }
  }

  ownedCounts[wonCard.id] = (ownedCounts[wonCard.id] || 0) + 1;
  openRevealModal(wonCard);
  renderCards();
}

function openRevealModal(card) {
  const modal = document.getElementById("reveal-modal");
  const cardEl = document.getElementById("revealed-card");

  cardEl.style.backgroundColor = card.color;
  cardEl.className = "revealed-card" + (card.rare ? " rare-shine" : "");
  cardEl.innerHTML = `
    <div class="card-info">
      <div class="card-name">${card.name}</div>
      <div class="card-meta">
        <span>${card.rarity}</span>
        <span>x${ownedCounts[card.id]}</span>
      </div>
    </div>
  `;

  modal.classList.add("open");
}

function closeModal() {
  if (typeof SFX !== "undefined") SFX.click();
  document.getElementById("reveal-modal").classList.remove("open");
}

function renderCards() {
  const container = document.getElementById("cards-container");
  let unlockedTotal = 0;

  container.innerHTML = PACKS.map(pack => {
    const cardsHtml = pack.cards.map(card => {
      const count = ownedCounts[card.id] || 0;
      const isUnlocked = count > 0;
      if (isUnlocked) unlockedTotal++;

      return `
        <div class="card-slot ${isUnlocked ? "unlocked" : "locked"} ${isUnlocked && card.rare ? "rare-shine" : ""}"
             style="background-color: ${isUnlocked ? card.color : "#666666"}"
             onclick="${isUnlocked ? `openSellModal('${card.id}')` : ""}">
          <div class="card-info">
            <div class="card-name">${isUnlocked ? card.name : "???"}</div>
            <div class="card-meta">
              <span>${card.rarity}</span>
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

  if (typeof SFX !== "undefined") SFX.click();
  selectedSellCardId = cardId;
  const sellPrice = SELL_VALUES[card.rarity] || 5;

  const preview = document.getElementById("sell-preview");
  preview.style.backgroundColor = card.color;
  preview.className = "sell-preview" + (card.rare ? " rare-shine" : "");

  document.getElementById("sell-title").textContent = `${card.name} (${card.rarity})`;
  document.getElementById("sell-info").textContent = `owned: x${count} • worth ${sellPrice} tokens each`;

  const dupesBtn = document.getElementById("sell-dupes-btn");
  dupesBtn.disabled = count <= 1;
  dupesBtn.textContent = count > 1 ? `sell ${count - 1} dupes` : "no dupes";

  document.getElementById("sell-modal").classList.add("open");
}

function closeSellModal() {
  if (typeof SFX !== "undefined") SFX.click();
  document.getElementById("sell-modal").classList.remove("open");
  selectedSellCardId = null;
}

function sellCard(amount) {
  if (!selectedSellCardId) return;
  const card = ALL_CARDS.find(c => c.id === selectedSellCardId);
  const count = ownedCounts[selectedSellCardId] || 0;
  if (!card || count < amount) return;

  if (typeof SFX !== "undefined") SFX.sell();
  const earned = (SELL_VALUES[card.rarity] || 5) * amount;
  ownedCounts[selectedSellCardId] -= amount;
  tokens += earned;

  updateTokensUI();
  renderCards();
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
  if (typeof SFX !== "undefined") SFX.daily();
  dailyClaimed = true;
  tokens += 200;
  updateTokensUI();

  const banner = document.getElementById("daily-banner");
  banner.textContent = "daily reward claimed! (+200 tokens)";
  banner.classList.add("claimed");
  showToast("+200 daily tokens! :D");
}

init();
