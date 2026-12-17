const ADMIN_PASS = "mysecret123";
const JSONBIN_BIN_ID = "6b1f350475de94618d5860bf";
const JSONBIN_KEY = "$2a$10$JNxhrh/H396ayuL0I.9fFOC3r8TkU8l.qWqX2YfVBa8KNzyR3/PGO";

let adminUnlocked = false;
let secretBuffer = "";
let cachedBinData = { announcement: null, gift: null };
let isFirstVisitEver = !localStorage.getItem("player_joined_at");

let playerJoinedAt = Number(localStorage.getItem("player_joined_at"));
if (!playerJoinedAt) {
  playerJoinedAt = Date.now();
  localStorage.setItem("player_joined_at", String(playerJoinedAt));
}

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "l") {
    e.preventDefault();
    promptAdminLogin();
    return;
  }

  if (e.key && e.key.length === 1 && document.activeElement.tagName !== "INPUT") {
    secretBuffer += e.key.toLowerCase();
    if (secretBuffer.length > 10) secretBuffer = secretBuffer.slice(-10);
    if (secretBuffer.endsWith("admin")) {
      secretBuffer = "";
      promptAdminLogin();
    }
  }
});

window.addEventListener("load", () => {
  populateAdminCardList();
  checkGlobalEvents();
  if (window.location.hash === "#admin") promptAdminLogin();
});

function populateAdminCardList() {
  const select = document.getElementById("admin-card-select");
  if (!select) return;
  if (typeof PACKS !== "undefined" && Array.isArray(PACKS) && PACKS.length > 0) {
    select.innerHTML = PACKS.map(pack => {
      const opts = pack.cards.map(c =>
        `<option value="${c.id}">${pack.name}: ${c.name} (${c.rarity})</option>`
      ).join("");
      return `<optgroup label="${pack.name}">${opts}</optgroup>`;
    }).join("");
  }
}

function promptAdminLogin() {
  if (adminUnlocked) { openAdminModal(); return; }
  const input = prompt("enter admin passcode:");
  if (input === ADMIN_PASS) {
    adminUnlocked = true;
    if (typeof SFX !== "undefined") SFX.openRare();
    if (typeof showToast === "function") showToast("admin panel unlocked!");
    openAdminModal();
  } else if (input !== null) {
    if (typeof SFX !== "undefined") SFX.error();
    if (typeof showToast === "function") showToast("wrong passcode!");
  }
}

function openAdminModal() {
  populateAdminCardList();
  const modal = document.getElementById("admin-modal");
  if (modal) modal.classList.add("open");
}

function closeAdminModal() {
  const modal = document.getElementById("admin-modal");
  if (modal) modal.classList.remove("open");
}

function adminAddTokens(amount) {
  tokens += amount;
  updateTokensUI(amount);
  saveGame();
  SFX.sell();
  showToast(`admin: +${amount} tokens!`);
}

function adminUnlockAllCards() {
  ALL_CARDS.forEach(card => {
    if (!variantInventory[card.id]) variantInventory[card.id] = {};
    VARIANTS.forEach(v => {
      variantInventory[card.id][v.id] = (variantInventory[card.id][v.id] || 0) + 1;
      ownedCounts[card.id] = (ownedCounts[card.id] || 0) + 1;
    });
  });
  renderCards();
  saveGame();
  saveVariants();
  SFX.openRare();
  spawnConfetti();
  showToast("admin: unlocked EVERY card & variant!");
}

function adminGiveSingleCard() {
  const select = document.getElementById("admin-card-select");
  const varSelect = document.getElementById("admin-variant-select");
  if (!select) return;
  const card = ALL_CARDS.find(c => c.id === select.value);
  if (!card) return;

  const variantId = varSelect ? varSelect.value : "normal";
  const variantObj = getVariantObj(variantId);

  ownedCounts[card.id] = (ownedCounts[card.id] || 0) + 1;
  if (!variantInventory[card.id]) variantInventory[card.id] = {};
  variantInventory[card.id][variantId] = (variantInventory[card.id][variantId] || 0) + 1;

  renderCards();
  saveGame();
  saveVariants();
  closeAdminModal();

  if (card.rare || variantId !== "normal") {
    SFX.openRare();
    spawnConfetti();
  } else {
    SFX.openCommon();
  }
  openRevealModal([{ card: card, variant: variantObj }]);
}

function adminResetDaily() {
  dailyClaimed = false;
  const banner = document.getElementById("daily-banner");
  if (banner) {
    banner.classList.remove("claimed");
    banner.innerHTML = makeWaveText("you have daily rewards! :D", false);
  }
  saveGame();
  SFX.click();
  showToast("admin: daily reward reset!");
}

function adminWipeSave() {
  if (!confirm("wipe all your saved tokens, cards, and variants?")) return;
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem("card_variant_inv_v1");
  location.reload();
}

/* --- JSONBIN GLOBAL ANNOUNCEMENTS & GIFTS --- */
function getJsonBinUrl() {
  const cleanId = JSONBIN_BIN_ID.trim();
  return ["https:/", "api.jsonbin.io", "v3", "b", cleanId].join("/");
}

async function readJsonBin() {
  const cleanKey = JSONBIN_KEY.trim();
  let res = await fetch(getJsonBinUrl(), { headers: { "X-Access-Key": cleanKey } });
  if (res.status === 401) {
    res = await fetch(getJsonBinUrl(), { headers: { "X-Master-Key": cleanKey } });
  }
  return res;
}

async function updateJsonBin(newFields) {
  if (!JSONBIN_BIN_ID || JSONBIN_BIN_ID.includes("PASTE_")) return { ok: false, reason: "missing bin id" };
  if (!JSONBIN_KEY || JSONBIN_KEY.includes("PASTE_")) return { ok: false, reason: "missing key" };

  try {
    cachedBinData = Object.assign({}, cachedBinData, newFields);
    const cleanKey = JSONBIN_KEY.trim();
    let putRes = await fetch(getJsonBinUrl(), {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Access-Key": cleanKey },
      body: JSON.stringify(cachedBinData)
    });
    if (putRes.status === 401) {
      putRes = await fetch(getJsonBinUrl(), {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-Master-Key": cleanKey },
        body: JSON.stringify(cachedBinData)
      });
    }
    if (!putRes.ok) return { ok: false, reason: `write error ${putRes.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: "network error" };
  }
}

async function adminSendAnnouncement() {
  const input = document.getElementById("admin-announce-input");
  const text = input ? input.value.trim() : "";
  if (!text) return;

  const announceObj = { id: Date.now(), text: text };
  displayAnnouncementBanner(announceObj, true);
  input.value = "";
  showToast("posting announcement...");

  const result = await updateJsonBin({ announcement: announceObj });
  showToast(result.ok ? "sent live announcement to everyone!" : `jsonbin: ${result.reason}`);
}

async function adminGiftCardToEveryone() {
  const select = document.getElementById("admin-card-select");
  const varSelect = document.getElementById("admin-variant-select");
  if (!select) return;
  const card = ALL_CARDS.find(c => c.id === select.value);
  if (!card) return;

  const variantId = varSelect ? varSelect.value : "normal";
  const giftPayload = { giftId: Date.now(), cardId: card.id, variantId: variantId };
  closeAdminModal();
  showToast(`sending ${variantId} ${card.name} to everyone...`);

  const result = await updateJsonBin({ gift: giftPayload });
  if (result.ok) {
    claimGlobalGift(giftPayload, true);
  } else {
    showToast(`jsonbin (${result.reason}) - spawned locally`);
    claimGlobalGift(giftPayload, true);
  }
}

function displayAnnouncementBanner(announcementObj, isAdminSelf = false) {
  if (!announcementObj || !announcementObj.text) return;
  if (!isAdminSelf && (isFirstVisitEver || announcementObj.id < playerJoinedAt)) return;

  const seenKey = "seen_announce_" + announcementObj.id;
  if (localStorage.getItem(seenKey)) return;
  localStorage.setItem(seenKey, "true");

  const banner = document.getElementById("global-announcement");
  if (!banner) return;
  banner.innerHTML = `${makeWaveText(announcementObj.text, true)} <span onclick="this.parentElement.style.display='none'" style="margin-left:12px; cursor:pointer; text-decoration:underline;">[x]</span>`;
  banner.style.display = "block";
  if (typeof SFX !== "undefined") SFX.daily();
}

function claimGlobalGift(gift, isAdminSelf = false) {
  if (!gift || !gift.giftId || !gift.cardId) return;
  const claimedKey = "claimed_gift_" + gift.giftId;

  // On a brand-new player's first load, mark any existing server gift as already skipped so they don't get old gifts
  if (!isAdminSelf && (isFirstVisitEver || gift.giftId < playerJoinedAt)) {
    localStorage.setItem(claimedKey, "skipped");
    return;
  }

  if (localStorage.getItem(claimedKey)) return;

  const card = ALL_CARDS.find(c => c.id === gift.cardId);
  if (!card) return;

  const variantId = gift.variantId || "normal";
  const variantObj = getVariantObj(variantId);

  localStorage.setItem(claimedKey, "true");
  ownedCounts[card.id] = (ownedCounts[card.id] || 0) + 1;
  if (!variantInventory[card.id]) variantInventory[card.id] = {};
  variantInventory[card.id][variantId] = (variantInventory[card.id][variantId] || 0) + 1;

  renderCards();
  saveGame();
  saveVariants();

  if (typeof SFX !== "undefined") SFX.openRare();
  if (typeof spawnConfetti === "function") spawnConfetti();
  showToast(`admin gifted everyone: ${variantId} ${card.name}!`);
  openRevealModal([{ card: card, variant: variantObj }]);
}

async function checkGlobalEvents() {
  if (!JSONBIN_BIN_ID || JSONBIN_BIN_ID.includes("PASTE_")) return;
  try {
    const res = await readJsonBin();
    if (!res.ok) return;
    const data = (await res.json()).record;
    if (!data) return;

    cachedBinData = data;

    if (data.announcement && data.announcement.text) {
      displayAnnouncementBanner(data.announcement, false);
    }
    if (data.gift) {
      claimGlobalGift(data.gift, false);
    }
    // After the initial page load finishes, allow any new incoming gifts/announcements
    isFirstVisitEver = false;
  } catch (e) {
    console.log("global check error:", e);
  }
}

setInterval(checkGlobalEvents, 30000);
window.addEventListener("load", () => {
  const adminBox = document.querySelector("#admin-modal .sell-box");
  if (adminBox && !document.getElementById("admin-users-btn")) {
    const btn = document.createElement("button");
    btn.id = "admin-users-btn";
    btn.className = "modal-btn";
    btn.style.cssText = "background:#ffadad; font-size:14px; padding:8px 14px;";
    btn.textContent = "manage / delete accounts";
    btn.onclick = openAdminAccountsModal;
    adminBox.appendChild(btn);
  }
});

async function openAdminAccountsModal() {
  showToast("loading accounts...");
  const res = await readJsonBin();
  if (!res.ok) return showToast("failed to load accounts!");
  const data = (await res.json()).record || {};
  cachedBinData = data;
  const users = data.playerAccounts || {};

  let m = document.getElementById("admin-users-modal");
  if (!m) {
    m = document.createElement("div");
    m.id = "admin-users-modal";
    m.className = "modal-overlay";
    m.style.zIndex = "70";
    m.innerHTML = `<div class="sell-box" style="max-width:400px">
      <div style="font-size:22px;font-weight:700">registered accounts</div>
      <div id="admin-users-list" style="width:100%;max-height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:8px"></div>
      <button class="modal-btn cancel-btn" onclick="document.getElementById('admin-users-modal').classList.remove('open')">close</button>
    </div>`;
    document.body.appendChild(m);
  }

  const entries = Object.entries(users);
  const list = document.getElementById("admin-users-list");
  list.innerHTML = entries.length ? entries.map(([id, u]) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border:2px solid #111;border-radius:8px;background:#fff">
      <span style="font-weight:700">@${u.username || id}</span>
      <button class="modal-btn" style="background:#ffadad;padding:4px 10px;font-size:13px" onclick="adminDeleteUser('${id}', '${u.username || id}')">delete</button>
    </div>`).join("") : "<div>no accounts found</div>";

  m.classList.add("open");
}

async function adminDeleteUser(playerId, name) {
  if (!confirm("delete @" + name + "?")) return;
  const users = Object.assign({}, cachedBinData.playerAccounts || {});
  delete users[playerId];
  const res = await updateJsonBin({ playerAccounts: users });
  if (res.ok) {
    showToast("deleted @" + name + "!");
    openAdminAccountsModal();
  } else {
    showToast("error deleting account!");
  }
}

