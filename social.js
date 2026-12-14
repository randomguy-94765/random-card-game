const SOCIAL_PLAYER_ID = localStorage.getItem("bazaar_player_id") || (() => {
  const id = "p_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  localStorage.setItem("bazaar_player_id", id);
  return id;
})();

let playerUsername = localStorage.getItem("card_game_username") || "";

window.addEventListener("load", () => {
  const coins = document.querySelector(".coins-box");
  if (coins && !document.getElementById("profile-box")) {
    const p = document.createElement("div");
    p.id = "profile-box";
    p.style.cssText = "border:3px solid #111;border-radius:12px;padding:12px 14px;background:#e0fbfc;box-shadow:4px 4px 0 #111;margin-bottom:12px;cursor:pointer";
    p.onclick = () => openUsernameModal(false);
    p.innerHTML = `<div class="coins-label">player (click to edit)</div><div id="username-display" style="font-size:20px;font-weight:700;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${playerUsername || "guest"}</div>`;
    coins.parentNode.insertBefore(p, coins);
  }
  const actions = document.querySelector("#sell-modal .sell-actions");
  if (actions && !document.getElementById("send-player-btn")) {
    const b = document.createElement("button");
    b.id = "send-player-btn"; b.className = "modal-btn"; b.style.background = "#a0c4ff"; b.textContent = "send to player";
    b.onclick = openSendCardModal;
    actions.insertBefore(b, actions.lastElementChild);
  }
  if (!playerUsername) openUsernameModal(true);
  else registerUsername(playerUsername);
  syncSocialData();
  setInterval(syncSocialData, 5000);
});

function openUsernameModal(first = false) {
  if (!first && typeof SFX !== "undefined") SFX.click();
  let m = document.getElementById("username-modal");
  if (!m) {
    m = document.createElement("div");
    m.id = "username-modal"; m.className = "modal-overlay";
    m.innerHTML = `<div class="sell-box" style="max-width:360px"><div id="u-title" style="font-size:24px;font-weight:700"></div><div style="font-size:13px;color:#555">3-16 letters, numbers, or _</div><input id="u-in" type="text" maxlength="16" placeholder="username..." style="width:100%;padding:10px;font-size:20px;font-weight:700;text-align:center;border:3px solid #111;border-radius:10px;background:#fffdf7;box-shadow:3px 3px 0 #111;text-transform:lowercase"><div class="sell-actions" style="width:100%;justify-content:center;flex-wrap:wrap"><button id="u-save" class="modal-btn" style="background:#b8f2e6">save</button><button id="u-del" class="modal-btn" style="background:#ffadad">delete user</button><button id="u-cancel" class="modal-btn cancel-btn">cancel</button></div></div>`;
    document.body.appendChild(m);
  }
  document.getElementById("u-title").textContent = first ? "pick a username" : "change username";
  const inp = document.getElementById("u-in");
  inp.value = playerUsername;
  document.getElementById("u-save").onclick = async () => {
    const clean = inp.value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,16}$/.test(clean)) { showToast("3-16 letters/numbers only!"); return; }
    if (await saveUsername(clean)) m.classList.remove("open");
  };
  document.getElementById("u-del").onclick = () => deleteMyAccount();
  document.getElementById("u-cancel").onclick = async () => {
    m.classList.remove("open");
    if (first && !playerUsername) await saveUsername("player" + Math.floor(1000 + Math.random() * 9000));
  };
  inp.onkeydown = (e) => { if (e.key === "Enter") document.getElementById("u-save").click(); };
  m.classList.add("open");
  setTimeout(() => inp.focus(), 50);
}

async function deleteMyAccount() {
  if (!confirm("delete your user account, username, and generate a fresh player id?")) return;
  showToast("deleting account...");
  const data = await getSocialRecord();
  const users = data.playerAccounts || {};
  delete users[SOCIAL_PLAYER_ID];
  await saveSocialRecord(Object.assign({}, data, { playerAccounts: users }));
  localStorage.removeItem("card_game_username");
  localStorage.removeItem("bazaar_player_id");
  location.reload();
}
async function saveUsername(clean) {
  const data = await getSocialRecord();
  const users = data.playerAccounts || {};
  if (Object.keys(users).find(id => users[id].username === clean && id !== SOCIAL_PLAYER_ID)) {
    if (typeof SFX !== "undefined") SFX.error();
    showToast("username already taken!"); return false;
  }
  playerUsername = clean;
  localStorage.setItem("card_game_username", clean);
  const disp = document.getElementById("username-display");
  if (disp) disp.textContent = clean;
  users[SOCIAL_PLAYER_ID] = { username: clean, updatedAt: Date.now() };
  await saveSocialRecord(Object.assign({}, data, { playerAccounts: users }));
  if (typeof SFX !== "undefined") SFX.sell();
  showToast("username set to @" + clean + "!");
  return true;
}

async function registerUsername(clean) {
  const data = await getSocialRecord();
  const users = data.playerAccounts || {};
  if (!users[SOCIAL_PLAYER_ID] || users[SOCIAL_PLAYER_ID].username !== clean) {
    users[SOCIAL_PLAYER_ID] = { username: clean, updatedAt: Date.now() };
    await saveSocialRecord(Object.assign({}, data, { playerAccounts: users }));
  }
}

async function openSendCardModal() {
  if (!selectedSellCardId) return;
  const cardId = selectedSellCardId, variantId = selectedSellVariantId;
  const card = ALL_CARDS.find(c => c.id === cardId);
  if (!card || ((variantInventory[cardId] || {})[variantId] || 0) <= 0) return;
  if (typeof SFX !== "undefined") SFX.click();

  let m = document.getElementById("send-card-modal");
  if (!m) {
    m = document.createElement("div");
    m.id = "send-card-modal"; m.className = "modal-overlay";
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
    showToast("enter another player's username!"); return;
  }
  const data = await getSocialRecord();
  const users = data.playerAccounts || {};
  const match = Object.entries(users).find(e => e.at(1)?.username === target && e.at(0) !== SOCIAL_PLAYER_ID);
  if (!match) {
    if (typeof SFX !== "undefined") SFX.error();
    showToast("player @" + target + " not found!"); return;
  }
  inv[variantId] -= 1;
  ownedCounts[cardId] = Math.max(0, (ownedCounts[cardId] || 0) - 1);
  saveGame(); saveVariants(); renderCards();
  document.getElementById("send-card-modal")?.classList.remove("open");
  closeSellModal();
  if (typeof SFX !== "undefined") SFX.sell();
  showToast("sent " + card.name + " to @" + target + "!");

  const latest = await getSocialRecord();
  const trades = Array.isArray(latest.playerTrades) ? latest.playerTrades : new Array();
  trades.push({ tradeId: "tr_" + Date.now(), from: playerUsername || "player", toId: match.at(0), cardId, variantId });
  await saveSocialRecord(Object.assign({}, latest, { playerTrades: trades.slice(-60) }));
}

async function syncSocialData() {
  if (typeof JSONBIN_BIN_ID === "undefined" || !JSONBIN_BIN_ID) return;
  try {
    const data = await getSocialRecord();
    const trades = Array.isArray(data.playerTrades) ? data.playerTrades : new Array();
    const incoming = trades.filter(t => t.toId === SOCIAL_PLAYER_ID && !localStorage.getItem("tr_c_" + t.tradeId));
    if (incoming.length > 0) {
      const pulls = new Array();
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
