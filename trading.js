const TRADE_PLAYER_ID = localStorage.getItem("bazaar_player_id") || (() => {
  const id = "p_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  localStorage.setItem("bazaar_player_id", id);
  return id;
})();

let activeTradeOffers = new Array();
let isTradeBusy = false;

window.addEventListener("load", () => {
  const nav = document.querySelector(".nav-tabs");
  if (nav && !document.getElementById("tab-trades")) {
    const t = document.createElement("div");
    t.className = "nav-tab"; t.id = "tab-trades"; t.textContent = "trades";
    t.onclick = switchToTrades;
    nav.appendChild(t);
  }
  const main = document.querySelector(".main-area");
  if (main && !document.getElementById("view-trades")) {
    const v = document.createElement("div");
    v.className = "view-section"; v.id = "view-trades";
    v.innerHTML = `<div class="cards-header"><div><h2>trade offers</h2><div class="sub-hint">accept or decline card swap offers from other players!</div></div><button class="modal-btn" style="padding:8px 16px;font-size:15px" onclick="syncTradeOffers(true)">refresh</button></div><div id="trades-list" style="display:flex;flex-direction:column;gap:14px"></div>`;
    main.appendChild(v);
  }
  if (typeof window.switchTab === "function") {
    const orig = window.switchTab;
    window.switchTab = (tab) => {
      if (typeof isOpeningPack !== "undefined" && isOpeningPack) return;
      document.getElementById("tab-trades")?.classList.remove("active");
      document.getElementById("view-trades")?.classList.remove("active");
      orig(tab);
    };
  }
  const actions = document.querySelector("#sell-modal .sell-actions");
  if (actions && !document.getElementById("propose-trade-btn")) {
    const b = document.createElement("button");
    b.id = "propose-trade-btn"; b.className = "modal-btn"; b.style.background = "#caffbf"; b.textContent = "trade";
    b.onclick = openProposeTradeModal;
    actions.insertBefore(b, actions.lastElementChild);
  }
  syncTradeOffers();
  setInterval(syncTradeOffers, 30000);
});

function switchToTrades() {
  if (typeof isOpeningPack !== "undefined" && isOpeningPack) return;
  if (typeof SFX !== "undefined") SFX.click();
  new Array("market", "cards", "play", "bazaar", "trades").forEach(t => {
    document.getElementById("tab-" + t)?.classList.toggle("active", t === "trades");
    document.getElementById("view-" + t)?.classList.toggle("active", t === "trades");
  });
  renderTradesList();
  syncTradeOffers();
}
async function openProposeTradeModal() {
  if (!selectedSellCardId || isTradeBusy) return;
  const offerCardId = selectedSellCardId, offerVarId = selectedSellVariantId;
  const offerCard = ALL_CARDS.find(c => c.id === offerCardId);
  if (!offerCard || ((variantInventory[offerCardId] || {})[offerVarId] || 0) <= 0) return;
  if (typeof SFX !== "undefined") SFX.click();

  let m = document.getElementById("propose-trade-modal");
  if (!m) {
    m = document.createElement("div");
    m.id = "propose-trade-modal"; m.className = "modal-overlay";
    m.innerHTML = `<div class="sell-box" style="max-width:410px"><div style="font-size:22px;font-weight:700">propose card trade</div><div id="tr-offer-lbl" style="font-size:13px;color:#555"></div><input id="tr-user-in" type="text" maxlength="16" placeholder="recipient username..." style="width:100%;padding:9px;font-size:17px;font-weight:700;text-align:center;border:3px solid #111;border-radius:10px;background:#fffdf7;text-transform:lowercase"><div id="tr-user-pills" style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-height:65px;overflow-y:auto"></div><div style="font-size:13px;color:#555;margin-top:4px">card you want in return:</div><div style="display:flex;gap:8px;width:100%"><select id="tr-want-card" style="flex:2;padding:8px;border:3px solid #111;border-radius:10px;font-weight:700;background:#fff"></select><select id="tr-want-var" style="flex:1;padding:8px;border:3px solid #111;border-radius:10px;font-weight:700;background:#fff"><option value="normal">normal</option><option value="golden">golden</option><option value="holo">holo</option><option value="shadow">shadow</option></select></div><div class="sell-actions" style="width:100%;justify-content:center"><button id="tr-send-btn" class="modal-btn" style="background:#caffbf">send offer</button><button class="modal-btn cancel-btn" onclick="document.getElementById('propose-trade-modal').classList.remove('open')">cancel</button></div></div>`;
    document.body.appendChild(m);
  }
  document.getElementById("tr-offer-lbl").textContent = "offering: " + getVariantObj(offerVarId).label + " " + offerCard.name;
  document.getElementById("tr-want-card").innerHTML = ALL_CARDS.map(c => `<option value="${c.id}">${c.name} (${c.rarity})</option>`).join("");
  const inp = document.getElementById("tr-user-in");
  inp.value = "";
  const pills = document.getElementById("tr-user-pills");
  pills.textContent = "loading players...";
  document.getElementById("tr-send-btn").onclick = () => submitTradeOffer(offerCardId, offerVarId, inp.value, document.getElementById("tr-want-card").value, document.getElementById("tr-want-var").value);
  m.classList.add("open");

  const data = await getTradeBinRecord();
  const users = data.playerAccounts || {};
  const names = Object.keys(users).filter(id => id !== TRADE_PLAYER_ID && users[id].username).map(id => users[id].username);
  pills.innerHTML = names.length ? names.slice(0, 10).map(n => `<button type="button" style="padding:3px 9px;font-size:12px;font-weight:700;background:#e0fbfc;border:2px solid #111;border-radius:8px;cursor:pointer" onclick="document.getElementById('tr-user-in').value='${n}'">@${n}</button>`).join("") : "no other players yet";
}

async function submitTradeOffer(offerCardId, offerVarId, rawTarget, wantCardId, wantVarId) {
  if (isTradeBusy) return;
  const inv = variantInventory[offerCardId] || {};
  const target = String(rawTarget || "").trim().toLowerCase().replace(/^@/, "");
  const myName = localStorage.getItem("card_game_username") || "player";
  if ((inv[offerVarId] || 0) <= 0 || !target || target === myName) {
    if (typeof SFX !== "undefined") SFX.error();
    showToast("enter another player's username!"); return;
  }
  isTradeBusy = true;
  const data = await getTradeBinRecord();
  const users = data.playerAccounts || {};
  const match = Object.entries(users).find(e => e.at(1)?.username === target && e.at(0) !== TRADE_PLAYER_ID);
  if (!match) {
    isTradeBusy = false;
    if (typeof SFX !== "undefined") SFX.error();
    showToast("player @" + target + " not found!"); return;
  }
  const offers = Array.isArray(data.tradeOffers) ? data.tradeOffers : new Array();
  offers.unshift({ offerId: "to_" + Date.now(), fromId: TRADE_PLAYER_ID, fromName: myName, toId: match.at(0), toName: target, offerCardId, offerVarId, wantCardId, wantVarId, status: "pending" });
  const res = await saveTradeBinRecord(Object.assign({}, data, { tradeOffers: offers.slice(0, 50) }));
  isTradeBusy = false;
  if (!res.ok) { showToast("trade error!"); return; }

  inv[offerVarId] -= 1;
  ownedCounts[offerCardId] = Math.max(0, (ownedCounts[offerCardId] || 0) - 1);
  saveGame(); saveVariants(); renderCards();
  document.getElementById("propose-trade-modal")?.classList.remove("open");
  closeSellModal();
  if (typeof SFX !== "undefined") SFX.sell();
  showToast("sent trade offer to @" + target + "!");
}
async function respondToTradeOffer(offerId, accept) {
  if (isTradeBusy) return;
  isTradeBusy = true;
  const data = await getTradeBinRecord();
  const offers = Array.isArray(data.tradeOffers) ? data.tradeOffers : new Array();
  const idx = offers.findIndex(o => o.offerId === offerId);
  if (idx === -1 || offers[idx].status !== "pending") {
    isTradeBusy = false; activeTradeOffers = offers; renderTradesList();
    showToast("offer no longer available!"); return;
  }
  const o = offers[idx];
  if (accept) {
    const myInv = variantInventory[o.wantCardId] || {};
    if ((myInv[o.wantVarId] || 0) <= 0) {
      isTradeBusy = false;
      if (typeof SFX !== "undefined") SFX.error();
      showToast("you don't have the requested card!"); return;
    }
    myInv[o.wantVarId] -= 1;
    ownedCounts[o.wantCardId] = Math.max(0, (ownedCounts[o.wantCardId] || 0) - 1);
    ownedCounts[o.offerCardId] = (ownedCounts[o.offerCardId] || 0) + 1;
    if (!variantInventory[o.offerCardId]) variantInventory[o.offerCardId] = {};
    variantInventory[o.offerCardId][o.offerVarId] = (variantInventory[o.offerCardId][o.offerVarId] || 0) + 1;
    o.status = "accepted";
  } else {
    o.status = "declined";
  }
  const res = await saveTradeBinRecord(Object.assign({}, data, { tradeOffers: offers }));
  isTradeBusy = false;
  if (!res.ok) { showToast("error updating trade!"); return; }

  saveGame(); saveVariants(); renderCards();
  activeTradeOffers = offers; renderTradesList();
  if (accept) {
    if (typeof SFX !== "undefined") SFX.openRare();
    if (typeof spawnConfetti === "function") spawnConfetti();
    const gotCard = ALL_CARDS.find(c => c.id === o.offerCardId);
    if (gotCard) openRevealModal(new Array({ card: gotCard, variant: getVariantObj(o.offerVarId) }));
    showToast("trade completed!");
  } else {
    showToast("declined trade offer.");
  }
}

async function syncTradeOffers(manual = false) {
  if (typeof JSONBIN_BIN_ID === "undefined" || !JSONBIN_BIN_ID) return;
  try {
    const data = await getTradeBinRecord();
    const offers = Array.isArray(data.tradeOffers) ? data.tradeOffers : new Array();
    activeTradeOffers = offers;
    let changed = false;
    offers.forEach(o => {
      if (o.fromId === TRADE_PLAYER_ID && !localStorage.getItem("tr_done_" + o.offerId)) {
        if (o.status === "accepted") {
          localStorage.setItem("tr_done_" + o.offerId, "1");
          ownedCounts[o.wantCardId] = (ownedCounts[o.wantCardId] || 0) + 1;
          if (!variantInventory[o.wantCardId]) variantInventory[o.wantCardId] = {};
          variantInventory[o.wantCardId][o.wantVarId] = (variantInventory[o.wantCardId][o.wantVarId] || 0) + 1;
          changed = true;
          showToast("@" + o.toName + " accepted your trade!");
        } else if (o.status === "declined") {
          localStorage.setItem("tr_done_" + o.offerId, "1");
          ownedCounts[o.offerCardId] = (ownedCounts[o.offerCardId] || 0) + 1;
          if (!variantInventory[o.offerCardId]) variantInventory[o.offerCardId] = {};
          variantInventory[o.offerCardId][o.offerVarId] = (variantInventory[o.offerCardId][o.offerVarId] || 0) + 1;
          changed = true;
          showToast("@" + o.toName + " declined your trade (card returned).");
        }
      }
    });
    if (changed) {
      saveGame(); saveVariants(); renderCards();
      if (typeof SFX !== "undefined") SFX.daily();
    }
    const pendingIn = offers.filter(o => o.toId === TRADE_PLAYER_ID && o.status === "pending").length;
    const tab = document.getElementById("tab-trades");
    if (tab) tab.textContent = pendingIn > 0 ? "trades (" + pendingIn + ")" : "trades";
    if (document.getElementById("view-trades")?.classList.contains("active")) renderTradesList();
    if (manual) showToast("trades refreshed!");
  } catch (e) {}
}

function renderTradesList() {
  const list = document.getElementById("trades-list");
  if (!list) return;
  const mine = activeTradeOffers.filter(o => o.status === "pending" && (o.toId === TRADE_PLAYER_ID || o.fromId === TRADE_PLAYER_ID));
  if (mine.length === 0) {
    list.innerHTML = `<div style="text-align:center;padding:32px;background:#fff;border:3px solid #111;border-radius:14px;box-shadow:4px 4px 0 #111;font-weight:700">no active trade offers! click any card in your collection to start a trade.</div>`;
    return;
  }
  list.innerHTML = mine.map(o => {
    const incoming = o.toId === TRADE_PLAYER_ID;
    const cGive = ALL_CARDS.find(c => c.id === o.offerCardId);
    const cWant = ALL_CARDS.find(c => c.id === o.wantCardId);
    const title = incoming ? `@${o.fromName} offers ${o.offerVarId} ${cGive?.name} for your ${o.wantVarId} ${cWant?.name}` : `waiting on @${o.toName}: your ${o.offerVarId} ${cGive?.name} for ${o.wantVarId} ${cWant?.name}`;
    const btns = incoming ? `<button class="modal-btn" style="background:#caffbf;padding:7px 14px;font-size:14px" onclick="respondToTradeOffer('${o.offerId}',true)">accept</button><button class="modal-btn cancel-btn" style="padding:7px 14px;font-size:14px" onclick="respondToTradeOffer('${o.offerId}',false)">decline</button>` : `<button class="modal-btn cancel-btn" style="padding:7px 14px;font-size:14px" onclick="respondToTradeOffer('${o.offerId}',false)">cancel</button>`;
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;background:#fff;border:3px solid #111;border-radius:12px;padding:14px 18px;box-shadow:4px 4px 0 #111;font-weight:700"><span>${title}</span><div style="display:flex;gap:8px">${btns}</div></div>`;
  }).join("");
}

async function getTradeBinRecord() {
  if (typeof readJsonBin === "function") {
    const r = await readJsonBin();
    if (r.ok) { const j = await r.json(); if (j?.record) { cachedBinData = j.record; return j.record; } }
  }
  return typeof cachedBinData !== "undefined" ? cachedBinData : {};
}

async function saveTradeBinRecord(rec) {
  return typeof updateJsonBin === "function" ? await updateJsonBin(rec) : { ok: false };
}
