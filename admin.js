const ADMIN_PASS = "mysecret123";
let adminUnlocked = false;
let secretBuffer = "";

// Secret trigger 1: Press Ctrl + Shift + L (or Cmd + Shift + L on Mac)
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "l") {
    e.preventDefault();
    promptAdminLogin();
    return;
  }

  // Secret trigger 2: Just type the word "admin" anywhere on your keyboard!
  if (e.key && e.key.length === 1) {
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

// Secret trigger 3: Add #admin to the end of your website URL
window.addEventListener("load", () => {
  if (window.location.hash === "#admin") {
    promptAdminLogin();
  }
});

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
  const modal = document.getElementById("admin-modal");
  if (modal) modal.classList.add("open");
}

function closeAdminModal() {
  const modal = document.getElementById("admin-modal");
  if (modal) modal.classList.remove("open");
}

/* --- ADMIN POWERS --- */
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
