const ADMIN_PASS = "mysecret123";
const JSONBIN_BIN_ID = "6b1f2eb275de94618d5858bd";
const JSONBIN_KEY = "$2a$10$vA/lT0dzIrCJpD.soDTf0O4It4cHWvNU6YYnRepW6SQzJPFE2gYVW";
// Set this to "access" if you copied an X-Access-Key, or "master" if you copied X-Master-Key
const JSONBIN_KEY_TYPE = "access";

let adminUnlocked = false;
let secretBuffer = "";

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "l") {
    e.preventDefault();
    promptAdminLogin();
    return;
  }

  if (e.key && e.key.length === 1 && document.activeElement.tagName !== "INPUT") {
    secretBuffer += e.key.toLowerCase();
    if (secretBuffer.length > 10) {
      secretBuffer = secretBuffer.slice(-10);
    }
    if (secretBuffer.endsWith("admin")) {
      secretBuffer = "";
      promptAdminLogin();
    }
  }
});

window.addEventListener("load", () => {
  populateAdminCardList();
  checkGlobalEvents();
  if (window.location.hash === "#admin") {
    promptAdminLogin();
  }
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
  } else {
    // Fallback list in case script.js took longer to load
    select.innerHTML = `
      <option value="c1">cherry red (common)</option>
      <option value="c2">ocean blue (common)</option>
      <option value="c3">tangerine (uncommon)</option>
      <option value="c4">sunshine (rare)</option>
      <option value="c5">bubblegum (epic)</option>
      <option value="e1">fire (common)</option>
      <option value="e2">ice (common)</option>
      <option value="e3">poison (uncommon)</option>
      <option value="e4">lightning (rare)</option>
      <option value="e5">shadow (epic)</option>
      <option value="c15">cotton candy (chroma)</option>
      <option value="c20">pure void (chroma)</option>
    `;
  }
}

function promptAdminLogin() {
  if (adminUnlocked) {
    openAdminModal();
    return;
  }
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
    ownedCounts[card.id] = (ownedCounts[card.id] || 0) + 1;
  });
  renderCards();
  saveGame();
  SFX.openRare();
  spawnConfetti();
  showToast("admin: unlocked every card!");
}

function adminGiveSingleCard() {
  const select = document.getElementById("admin-card-select");
  if (!select) return;
  const card = ALL_CARDS.find(c => c.id === select.value);
  if (!card) return;

  ownedCounts[card.id] = (ownedCounts[card.id] || 0) + 1;
  renderCards();
  saveGame();
  closeAdminModal();

  if (card.rare) {
    SFX.openRare();
    spawnConfetti();
  } else {
    SFX.openCommon();
  }
  openRevealModal(new Array(card));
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
  if (!confirm("wipe all your saved tokens and cards?")) return;
  localStorage.removeItem(SAVE_KEY);
  location.reload();
}

/* --- JSONBIN GLOBAL ANNOUNCEMENTS & GIFTS --- */
function getJsonBinUrl(latest = false) {
  const cleanId = JSONBIN_BIN_ID.trim();
  const base = ["https:/", "api.jsonbin.io", "v3", "b", cleanId].join("/");
  return latest ? `${base}/latest` : base;
}

function getJsonBinHeaders(includeJsonType = false) {
  const headers = {};
  if (includeJsonType) {
    headers["Content-Type"] = "application/json";
  }
  const cleanKey = JSONBIN_KEY.trim();
  if (JSONBIN_KEY_TYPE === "master") {
    headers["X-Master-Key"] = cleanKey;
  } else {
    headers["X-Access-Key"] = cleanKey;
  }
  return headers;
}

async function updateJsonBin(newFields) {
  if (!JSONBIN_BIN_ID || JSONBIN_BIN_ID.includes("PASTE_")) {
    return { ok: false, reason: "missing bin id" };
  }
  if (!JSONBIN_KEY || JSONBIN_KEY.includes("PASTE_")) {
    return { ok: false, reason: "missing key" };
  }

  try {
    const getRes = await fetch(getJsonBinUrl(true), {
      headers: getJsonBinHeaders(false)
    });
    if (!getRes.ok) {
      return { ok: false, reason: `read error ${getRes.status}` };
    }

    const current = (await getRes.json()).record || {};
    const merged = Object.assign({}, current, newFields);

    const putRes = await fetch(getJsonBinUrl(false), {
      method: "PUT",
      headers: getJsonBinHeaders(true),
      body: JSON.stringify(merged)
    });
    if (!putRes.ok) {
      return { ok: false, reason: `write error ${putRes.status}` };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: "network error" };
  }
}

async function adminSendAnnouncement() {
  const input = document.getElementById("admin-announce-input");
  const text = input ? input.value.trim() : "";
  if (!text) return;

  displayAnnouncementBanner(text);
  input.value = "";

  const result = await updateJsonBin({ announcement: { id: Date.now(), text: text } });
  if (result.ok) {
    showToast("sent live announcement to everyone!");
  } else {
    showToast(`jsonbin: ${result.reason}`);
  }
}

async function adminGiftCardToEveryone() {
  const select = document.getElementById("admin-card-select");
  if (!select) return;
  const card = ALL_CARDS.find(c => c.id === select.value);
  if (!card) return;

  const giftPayload = { giftId: Date.now(), cardId: card.id };
  const result = await updateJsonBin({ gift: giftPayload });
  if (result.ok) {
    showToast(`gifted ${card.name} to everyone!`);
  } else {
    showToast(`jsonbin (${result.reason}) - spawned locally`);
    claimGlobalGift(giftPayload);
  }
  closeAdminModal();
}

function displayAnnouncementBanner(text) {
  const banner = document.getElementById("global-announcement");
  if (!banner || !text) return;
  banner.innerHTML = `${makeWaveText(text, true)} <span onclick="this.parentElement.style.display='none'" style="margin-left:12px; cursor:pointer; text-decoration:underline;">[x]</span>`;
  banner.style.display = "block";
  if (typeof SFX !== "undefined") SFX.daily();
}

function claimGlobalGift(gift) {
  if (!gift || !gift.giftId || !gift.cardId) return;
  const claimedKey = "claimed_gift_" + gift.giftId;
  if (localStorage.getItem(claimedKey)) return;

  const card = ALL_CARDS.find(c => c.id === gift.cardId);
  if (!card) return;

  localStorage.setItem(claimedKey, "true");
  ownedCounts[card.id] = (ownedCounts[card.id] || 0) + 1;
  renderCards();
  saveGame();

  if (typeof SFX !== "undefined") SFX.openRare();
  if (typeof spawnConfetti === "function") spawnConfetti();
  showToast(`admin gifted everyone: ${card.name}!`);
  openRevealModal(new Array(card));
}

async function checkGlobalEvents() {
  if (!JSONBIN_BIN_ID || JSONBIN_BIN_ID.includes("PASTE_")) return;
  if (!JSONBIN_KEY || JSONBIN_KEY.includes("PASTE_")) return;

  try {
    const res = await fetch(getJsonBinUrl(true), {
      headers: getJsonBinHeaders(false)
    });
    if (!res.ok) return;
    const data = (await res.json()).record;
    if (!data) return;

    if (data.announcement && data.announcement.text) {
      displayAnnouncementBanner(data.announcement.text);
    }
    if (data.gift) {
      claimGlobalGift(data.gift);
    }
  } catch (e) {
    console.log("global check error:", e);
  }
}

setInterval(checkGlobalEvents, 30000);
