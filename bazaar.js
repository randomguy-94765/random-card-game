const BAZAAR_PLAYER_ID = localStorage.getItem("bazaar_player_id") || (() => {
  const id = "p_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  localStorage.setItem("bazaar_player_id", id);
  return id;
})();

let bazaarListings = new Array();
let isBazaarBusy = false;

window.addEventListener("load", () => {
  const nav = document.querySelector(".nav-tabs");
  if (nav && !document.getElementById("tab-bazaar")) {
    const t = document.createElement("div");
    t.className = "nav-tab"; t.id = "tab-bazaar"; t.textContent = "bazaar";
    t.onclick = switchToBazaar;
    nav.appendChild(t);
  }
  const main = document.querySelector(".main-area");
  if (main && !document.getElementById("view-bazaar")) {
    const v = document.createElement("div");
    v.className = "view-section"; v.id = "view-bazaar";
    v.innerHTML = `<div class="cards-header"><div><h2>player bazaar</h2><div class="sub-hint">buy cards or list yours from the cards tab!</div></div><button class="modal-btn" style="padding:8px 16px;font-size:15px" onclick="syncBazaarData(true)">refresh</button></div><div id="bazaar-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:18px"></div>`;
    main.appendChild(v);
  }
  if (typeof window.switchTab === "function") {
    const orig = window.switchTab;
    window.switchTab = (tab) => {
      if (typeof isOpeningPack !== "undefined" && isOpeningPack) return;
      document.getElementById("tab-bazaar")?.classList.remove("active");
      document.getElementById("view-bazaar")?.classList.remove("active");
      orig(tab);
    };
  }
  const actions = document.querySelector("#sell-modal .sell-actions");
  if (actions && !document.getElementById("bazaar-list-btn")) {
    const b = document.createElement("button");
    b.id = "bazaar-list-btn"; b.className = "modal-btn"; b.style.background = "#ffc6ff"; b.textContent = "list in bazaar";
    b.onclick = promptListInBazaar;
    actions.insertBefore(b, actions.lastElementChild);
  }
  syncBazaarData();
  setInterval(syncBazaarData, 30000);
});

function switchToBazaar() {
  if (typeof isOpeningPack !== "undefined" && isOpeningPack) return;
  if (typeof SFX !== "undefined") SFX.click();
  new Array("market", "cards", "play", "bazaar", "trades").forEach(t => {
    document.getElementById("tab-" + t)?.classList.toggle("active", t === "bazaar");
    document.getElementById("view-" + t)?.classList.toggle("active", t === "bazaar");
  });
  renderBazaar();
  syncBazaarData();
}
function promptListInBazaar() {
  if (!selectedSellCardId || isBazaarBusy) return;
  const card = ALL_CARDS.find(c => c.id === selectedSellCardId);
  if (!card || ((variantInventory[selectedSellCardId] || {})[selectedSellVariantId] || 0) <= 0) return;
  if (typeof SFX !== "undefined") SFX.click();
  const varObj = getVariantObj(selectedSellVariantId);
  const defPrice = (SELL_VALUES[card.rarity] || 5) * varObj.mult * 2;

  let m = document.getElementById("bazaar-price-modal");
  if (!m) {
    m = document.createElement("div");
    m.id = "bazaar-price-modal"; m.className = "modal-overlay";
    m.innerHTML = `<div class="sell-box" style="max-width:360px"><div id="bz-p" class="sell-preview" style="width:110px;height:145px"></div><div id="bz-t" style="font-size:22px;font-weight:700"></div><div style="font-size:13px;color:#555">set token price:</div><input id="bz-in" type="number" min="1" max="1000000" style="width:100%;padding:10px;font-size:20px;font-weight:700;text-align:center;border:3px solid #111;border-radius:10px;background:#fffdf7;box-shadow:3px 3px 0 #111"><div class="sell-actions" style="width:100%;justify-content:center"><button id="bz-ok" class="modal-btn" style="background:#ffc6ff">list card</button><button class="modal-btn cancel-btn" onclick="document.getElementById('bazaar-price-modal').classList.remove('open')">cancel</button></div></div>`;
    document.body.appendChild(m);
  }
  const p = document.getElementById("bz-p");
  p.style.backgroundColor = card.color;
  p.className = "sell-preview " + (card.rare ? "rare-shine " : "") + getVariantClass(selectedSellVariantId);
  p.innerHTML = getCardIconHtml(card);
  document.getElementById("bz-t").innerHTML = getVariantBadge(selectedSellVariantId) + " " + formatCardTitle(card);
  const inp = document.getElementById("bz-in");
  inp.value = String(defPrice);
  const ok = document.getElementById("bz-ok");
  ok.onclick = () => submitBazaarListing(selectedSellCardId, selectedSellVariantId, Number(inp.value));
  inp.onkeydown = (e) => { if (e.key === "Enter") ok.click(); };
  m.classList.add("open");
  setTimeout(() => { inp.focus(); inp.select(); }, 50);
}

async function submitBazaarListing(cardId, variantId, rawPrice) {
  if (isBazaarBusy) return;
  const card = ALL_CARDS.find(c => c.id === cardId);
  const inv = variantInventory[cardId] || {};
  const price = Math.floor(rawPrice);
  if (!card || (inv[variantId] || 0) <= 0 || !price || price < 1 || price > 1000000) {
    if (typeof SFX !== "undefined") SFX.error();
    showToast("enter a valid price!"); return;
  }
  isBazaarBusy = true;
  document.getElementById("bazaar-price-modal")?.classList.remove("open");
  closeSellModal();
  showToast("listing card...");

  const data = await fetchLatestBinRecord();
  const listings = Array.isArray(data.bazaarListings) ? data.bazaarListings : new Array();
  listings.unshift({ id: "bz_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6), sellerId: BAZAAR_PLAYER_ID, cardId, variantId, price });
  const res = await saveBinRecord(Object.assign({}, data, { bazaarListings: listings }));
  isBazaarBusy = false;

  if (!res.ok) { showToast("error: " + res.reason); return; }
  inv[variantId] -= 1;
  ownedCounts[cardId] = Math.max(0, (ownedCounts[cardId] || 0) - 1);
  saveGame(); saveVariants(); renderCards();
  bazaarListings = listings; renderBazaar();
  if (typeof SFX !== "undefined") SFX.sell();
  showToast("listed " + card.name + " for " + price + " tokens!");
}

async function handleBazaarAction(listingId) {
  if (isBazaarBusy) return;
  isBazaarBusy = true;
  const data = await fetchLatestBinRecord();
  const listings = Array.isArray(data.bazaarListings) ? data.bazaarListings : new Array();
  const sales = Array.isArray(data.bazaarSales) ? data.bazaarSales : new Array();
  const idx = listings.findIndex(l => l.id === listingId);
  if (idx === -1) {
    isBazaarBusy = false; bazaarListings = listings; renderBazaar();
    showToast("listing already gone!"); return;
  }
  const item = listings[idx];
  const card = ALL_CARDS.find(c => c.id === item.cardId);
  const varObj = getVariantObj(item.variantId);
  const isMine = item.sellerId === BAZAAR_PLAYER_ID;
  if (!isMine && tokens < item.price) {
    isBazaarBusy = false;
    if (typeof SFX !== "undefined") SFX.error();
    showToast("not enough tokens!"); return;
  }
  listings.splice(idx, 1);
  if (!isMine) sales.push({ saleId: "s_" + Date.now(), sellerId: item.sellerId, cardId: item.cardId, variantId: item.variantId, price: item.price });
  const res = await saveBinRecord(Object.assign({}, data, { bazaarListings: listings, bazaarSales: sales.slice(-50) }));
  isBazaarBusy = false;
  if (!res.ok) { showToast("error: " + res.reason); return; }

  if (!isMine) {
    tokens -= item.price; updateTokensUI(-item.price);
    if (typeof SFX !== "undefined") SFX.openRare();
    if (typeof spawnConfetti === "function") spawnConfetti();
    showToast("bought " + card.name + " for " + item.price + " tokens!");
    openRevealModal(new Array({ card, variant: varObj }));
  } else {
    showToast("cancelled listing!");
  }
  ownedCounts[card.id] = (ownedCounts[card.id] || 0) + 1;
  if (!variantInventory[card.id]) variantInventory[card.id] = {};
  variantInventory[card.id][item.variantId] = (variantInventory[card.id][item.variantId] || 0) + 1;
  saveGame(); saveVariants(); renderCards();
  bazaarListings = listings; renderBazaar();
}

async function syncBazaarData(manual = false) {
  if (typeof JSONBIN_BIN_ID === "undefined" || !JSONBIN_BIN_ID) return;
  try {
    const data = await fetchLatestBinRecord();
    bazaarListings = Array.isArray(data.bazaarListings) ? data.bazaarListings : new Array();
    const sales = Array.isArray(data.bazaarSales) ? data.bazaarSales : new Array();
    const mySales = sales.filter(s => s.sellerId === BAZAAR_PLAYER_ID && !localStorage.getItem("bz_c_" + s.saleId));
    if (mySales.length > 0) {
      let earned = 0;
      mySales.forEach(s => {
        localStorage.setItem("bz_c_" + s.saleId, "1");
        earned += s.price;
        const c = ALL_CARDS.find(x => x.id === s.cardId);
        showToast("sold " + (c ? c.name : "card") + " for +" + s.price + " tokens!");
      });
      tokens += earned; updateTokensUI(earned); saveGame();
      if (typeof SFX !== "undefined") SFX.daily();
      if (typeof spawnConfetti === "function") spawnConfetti();
    }
    if (document.getElementById("view-bazaar")?.classList.contains("active")) renderBazaar();
    if (manual) showToast("bazaar refreshed!");
  } catch (e) {}
}

function renderBazaar() {
  const grid = document.getElementById("bazaar-grid");
  if (!grid) return;
  if (bazaarListings.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:36px;background:#fff;border:3px solid #111;border-radius:14px;box-shadow:4px 4px 0 #111;font-weight:700">no cards listed right now!</div>`;
    return;
  }
  grid.innerHTML = bazaarListings.map(item => {
    const card = ALL_CARDS.find(c => c.id === item.cardId);
    if (!card) return "";
    const isMine = item.sellerId === BAZAAR_PLAYER_ID;
    return `<div style="display:flex;flex-direction:column;gap:10px"><div class="card-slot unlocked ${card.rare ? "rare-shine" : ""} ${getVariantClass(item.variantId)}" style="background-color:${card.color};cursor:default;height:205px">${getCardIconHtml(card)}<div class="card-info">${getVariantBadge(item.variantId)}<div class="card-name">${formatCardTitle(card)}</div><div class="card-meta"><span>${card.rarity}</span><span>${isMine ? "yours" : item.price + " tokens"}</span></div></div></div><button class="buy-qty-btn" style="background:${isMine ? "#eee" : "#fff3b0"};width:100%;padding:9px;font-size:14px" onclick="handleBazaarAction('${item.id}')">${isMine ? "cancel listing" : "buy (" + item.price + ")"}</button></div>`;
  }).join("");
}

async function fetchLatestBinRecord() {
  if (typeof readJsonBin === "function") {
    const r = await readJsonBin();
    if (r.ok) { const j = await r.json(); if (j?.record) { cachedBinData = j.record; return j.record; } }
  }
  return typeof cachedBinData !== "undefined" ? cachedBinData : {};
}

async function saveBinRecord(rec) {
  return typeof updateJsonBin === "function" ? await updateJsonBin(rec) : { ok: false, reason: "no jsonbin" };
}
