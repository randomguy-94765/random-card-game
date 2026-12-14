const ADMIN_PASS = "mysecret123";
const JSONBIN_BIN_ID = "6b1f350475de94618d5860bf";
const JSONBIN_KEY = "$2a$10$JNxhrh/H396ayuL0I.9fFOC3r8TkU8l.qWqX2YfVBa8KNzyR3/PGO";

let adminUnlocked = false;
let secretBuffer = "";
let cachedBinData = { announcement: null, gift: null };

// Record when this player first joined so old messages/gifts are ignored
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

/* --- FAST JSONBIN GLOBAL ANNOUNCEMENTS & GIFTS --- */
function getJsonBinUrl() {
  const cleanId = JSONBIN_BIN_ID.trim();
  return ["https:/", "api.jsonbin.io", "v3", "b", cleanId].join("/");
}

async function readJsonBin() {
  const cleanKey = JSONBIN_KEY.trim();
  let res = await fetch(getJsonBinUrl(), {
    headers: { "X-Access-Key": cleanKey }
  });
  if (res.status === 401) {
    res = await fetch(getJsonBinUrl(), {
      headers: { "X-Master-Key": cleanKey }
    });
  }
  return res;
}

async function updateJsonBin(newFields) {
  if (!JSONBIN_BIN_ID || JSONBIN_BIN_ID.includes("PASTE_")) {
    return { ok: false, reason: "missing bin id" };
  }
  if (!JSONBIN_KEY || JSONBIN_KEY.includes("PASTE_")) {
    return { ok: false, reason: "missing key" };
  }

  try {
    cachedBinData = Object.assign({}, cachedBinData, newFields);
    const cleanKey = JSONBIN_KEY.trim();

    let putRes = await fetch(getJsonBinUrl(), {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Access-Key": cleanKey
      },
      body: JSON.stringify(cachedBinData)
    });

    if (putRes.status === 401) {
      putRes = await fetch(getJsonBinUrl(), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Master-Key": cleanKey
        },
        body: JSON.stringify(cachedBinData)
      });
    }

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

  const announceObj = { id: Date.now(), text: text };
  displayAnnouncementBanner(announceObj, true);
  input.value = "";
  showToast("posting announcement...");

  const result = await updateJsonBin({ announcement: announceObj });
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
  closeAdminModal();
  showToast(`sending ${card.name} to everyone...`);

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

  // Ignore announcements posted before this player first joined
  if (!isAdminSelf && announcementObj.id < playerJoinedAt) return;

  // Only show and play sound once per unique announcement ID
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

  // Ignore gifts sent before this player first joined
  if (!isAdminSelf && gift.giftId < playerJoinedAt) return;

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
  } catch (e) {
    console.log("global check error:", e);
  }
}

setInterval(checkGlobalEvents, 5000);