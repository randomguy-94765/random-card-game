const SOCIAL_PLAYER_ID = localStorage.getItem("bazaar_player_id") || (() => {
  const id = "p_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  localStorage.setItem("bazaar_player_id", id);
  return id;
})();

let playerUsername = localStorage.getItem("card_game_username") || "";

window.addEventListener("load", () => {
  const actions = document.querySelector("#sell-modal .sell-actions");
  if (actions && !document.getElementById("send-player-btn")) {
    const b = document.createElement("button");
    b.id = "send-player-btn";
    b.className = "modal-btn";
    b.style.background = "#a0c4ff";
    b.textContent = "send to player";
    b.onclick = openSendCardModal;
    actions.insertBefore(b, actions.lastElementChild);
  }
  syncSocialData();
  setInterval(syncSocialData, 30000);
});

async function openSendCardModal() {
  if (!selectedSellCardId) return;
  const cardId = selectedSellCardId, variantId = selectedSellVariantId;
  const card = ALL_CARDS.find(c => c.id === cardId);
  if (!card || ((variantInventory[cardId] || {})[variantId] || 0) <= 0) return;
  if (typeof SFX !== "undefined") SFX.click();

  let m = document.getElementById("send-card-modal");
  if (!m) {
    m = document.createElement("div");
    m.id = "send-card-modal";
    m.className = "modal-overlay";
    m.innerHTML = `<div class="sell-box" style="max-width:390px"><div id="sc-p" class="sell-preview" style="width:110px;height:145px"></div><div id="sc-t" style="font-size:22px;font-weight:700"></div><div style="font-size:13px;color:#555">recipient username:</div><input id="sc-in" type="text" maxlength="16" placeholder="username..." style="width:100%;padding:10px;font-size:19px;font-weight:700;text-align:center;border:3px solid #111;border-radius:10px;background:#fffdf7;box-shadow:3px 3px 0 #111;text-transform:lowercase"><div id="sc-list" style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-height:80px;overflow-y:auto"></div><div class="sell-actions" style="width:100%;justify-content:center"><button id="sc-ok" class="modal-btn" style="background:#a0c4ff">send gift</button><button class="modal-btn cancel-btn" onclick="document.getElementById('send-card-modal').classList.remove('open')">cancel</button></div></div>`;
    document.body.appendChild(m);
  }
  const p = document.getElementById("sc-p");
  p.style.backgroundColor = card.color;
  p.className = "sell-preview " + (card.rare ? "rare-shine " : "") + getVariantClass(variantId);
  p.innerHTML = getCardIconHtml(card);
  document.getElementById("sc-t").innerHTML = getVariantBadge(variantId) + " " + formatCardTitle(card);
  const inp = document.getElementById("sc-in");
  inp.value = "";
  const list = document.getElementById("sc-list");
  list.textContent = "loading players...";
  document.getElementById("sc-ok").onclick = () => sendCardGift(cardId, variantId, inp.value);
  inp.onkeydown = (e) => { if (e.key === "Enter") document.getElementById("sc-ok").click(); };
  m.classList.add("open");
  setTimeout(() => inp.focus(), 50);

  const data = await getSocialRecord();
  const users = data.playerAccounts || {};
  const names = Object.keys(users).filter(id => id !== SOCIAL_PLAYER_ID && users[id].username).map(id => users[id].username);
  list.innerHTML = names.length ? names.slice(0, 12).map(n => `<button type="button" style="padding:4px 10px;font-size:12px;font-weight:700;background:#e0fbfc;border:2px solid #111;border-radius:8px;cursor:pointer" onclick="document.getElementById('sc-in').value='${n}'">@${n}</button>`).join("") : "no other players yet";
}

async function sendCardGift(cardId, variantId, rawTarget) {
  const card = ALL_CARDS.find(c => c.id === cardId);
  const inv = variantInventory[cardId] || {};
  const target = String(rawTarget || "").trim().toLowerCase().replace(/^@/, "");
  if (!card || (inv[variantId] || 0) <= 0 || !target || target === playerUsername) {
    if (typeof SFX !== "undefined") SFX.error();
    showToast("enter another player's username!");
    return;
  }
  const data = await getSocialRecord();
  const users = data.playerAccounts || {};
  const match = Object.entries(users).find(e => e[1]?.username === target && e[0] !== SOCIAL_PLAYER_ID);
  if (!match) {
    if (typeof SFX !== "undefined") SFX.error();
    showToast("player @" + target + " not found!");
    return;
  }
  inv[variantId] -= 1;
  ownedCounts[cardId] = Math.max(0, (ownedCounts[cardId] || 0) - 1);
  saveGame(); saveVariants(); renderCards();
  document.getElementById("send-card-modal")?.classList.remove("open");
  closeSellModal();
  if (typeof SFX !== "undefined") SFX.sell();
  showToast("sent " + card.name + " to @" + target + "!");

  const latest = await getSocialRecord();
  const trades = Array.isArray(latest.playerTrades) ? latest.playerTrades : [];
  trades.push({ tradeId: "tr_" + Date.now(), from: playerUsername || "player", toId: match[0], cardId, variantId });
  await saveSocialRecord(Object.assign({}, latest, { playerTrades: trades.slice(-60) }));
}

async function syncSocialData() {
  if (typeof JSONBIN_BIN_ID === "undefined" || !JSONBIN_BIN_ID) return;
  try {
    const data = await getSocialRecord();
    const trades = Array.isArray(data.playerTrades) ? data.playerTrades : [];
    const incoming = trades.filter(t => t.toId === SOCIAL_PLAYER_ID && !localStorage.getItem("tr_c_" + t.tradeId));
    if (incoming.length > 0) {
      const pulls = [];
      incoming.forEach(tr => {
        localStorage.setItem("tr_c_" + tr.tradeId, "1");
        const c = ALL_CARDS.find(x => x.id === tr.cardId);
        if (!c) return;
        const vId = tr.variantId || "normal";
        ownedCounts[c.id] = (ownedCounts[c.id] || 0) + 1;
        if (!variantInventory[c.id]) variantInventory[c.id] = {};
        variantInventory[c.id][vId] = (variantInventory[c.id][vId] || 0) + 1;
        pulls.push({ card: c, variant: getVariantObj(vId) });
        showToast("@" + tr.from + " sent you " + c.name + "!");
      });
      if (pulls.length > 0) {
        saveGame(); saveVariants(); renderCards();
        if (typeof SFX !== "undefined") SFX.openRare();
        if (typeof spawnConfetti === "function") spawnConfetti();
        if (typeof openRevealModal === "function") openRevealModal(pulls);
      }
    }
  } catch (e) {}
}

async function getSocialRecord() {
  if (typeof readJsonBin === "function") {
    const r = await readJsonBin();
    if (r.ok) { const j = await r.json(); if (j?.record) { cachedBinData = j.record; return j.record; } }
  }
  return typeof cachedBinData !== "undefined" ? cachedBinData : {};
}

async function saveSocialRecord(rec) {
  return typeof updateJsonBin === "function" ? await updateJsonBin(rec) : { ok: false };
}
