let isAuthBusy = false;

async function hashPassword(pw) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("bazaar_salt_" + pw));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

window.addEventListener("load", () => {
  const isLoggedIn = localStorage.getItem("card_game_logged_in") === "1";
  const coins = document.querySelector(".coins-box");
  if (coins && !document.getElementById("profile-box")) {
    const p = document.createElement("div");
    p.id = "profile-box";
    p.style.cssText = "border:3px solid #111;border-radius:12px;padding:12px 14px;background:#e0fbfc;box-shadow:4px 4px 0 #111;margin-bottom:12px;cursor:pointer";
    p.onclick = () => openAuthModal(localStorage.getItem("card_game_logged_in") === "1" ? "account" : "login");
    p.innerHTML = `<div id="profile-label" class="coins-label">${isLoggedIn ? "account (logged in)" : "guest (click to login)"}</div><div id="username-display" style="font-size:20px;font-weight:700;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${playerUsername || "guest"}</div>`;
    coins.parentNode.insertBefore(p, coins);
  }

  if (typeof window.saveGame === "function") {
    const origSave = window.saveGame;
    window.saveGame = function () { origSave.apply(this, arguments); queueCloudSave(); };
  }
  if (typeof window.saveVariants === "function") {
    const origVar = window.saveVariants;
    window.saveVariants = function () { origVar.apply(this, arguments); queueCloudSave(); };
  }
  if (isLoggedIn) pullCloudSave();
});

function openAuthModal(mode = "login") {
  if (typeof SFX !== "undefined") SFX.click();
  let m = document.getElementById("auth-modal");
  if (!m) {
    m = document.createElement("div");
    m.id = "auth-modal";
    m.className = "modal-overlay";
    m.innerHTML = `<div class="sell-box" style="max-width:380px;gap:10px">
      <div id="auth-tabs" style="display:flex;gap:8px;width:100%"><button id="tab-btn-login" class="modal-btn" style="flex:1;padding:7px;font-size:15px" onclick="switchAuthMode('login')">log in</button><button id="tab-btn-signup" class="modal-btn" style="flex:1;padding:7px;font-size:15px" onclick="switchAuthMode('signup')">sign up</button></div>
      <div id="auth-title" style="font-size:24px;font-weight:700">log in</div>
      <div id="auth-form-fields" style="display:flex;flex-direction:column;gap:10px;width:100%">
        <input id="auth-user" type="text" maxlength="16" placeholder="username (3-16 chars)..." style="width:100%;padding:10px;font-size:18px;font-weight:700;text-align:center;border:3px solid #111;border-radius:10px;background:#fffdf7;text-transform:lowercase">
        <input id="auth-pass" type="password" maxlength="32" placeholder="password (min 4 chars)..." style="width:100%;padding:10px;font-size:18px;font-weight:700;text-align:center;border:3px solid #111;border-radius:10px;background:#fffdf7;text-transform:none">
      </div>
      <div id="auth-account-info" style="display:none;flex-direction:column;gap:6px;width:100%;background:#e0fbfc;border:3px solid #111;border-radius:10px;padding:12px">
        <div style="font-size:13px">logged in as</div><div id="auth-logged-name" style="font-size:22px;font-weight:700"></div>
      </div>
      <div class="sell-actions" style="width:100%;justify-content:center;flex-wrap:wrap">
        <button id="auth-submit-btn" class="modal-btn" style="background:#b8f2e6">log in</button>
        <button id="auth-logout-btn" class="modal-btn" style="background:#ffd166;display:none" onclick="logoutPlayer()">log out</button>
        <button id="auth-delete-btn" class="modal-btn" style="background:#ffadad;display:none" onclick="deleteMyAccount()">delete</button>
        <button class="modal-btn cancel-btn" onclick="document.getElementById('auth-modal').classList.remove('open')">close</button>
      </div></div>`;
    document.body.appendChild(m);
  }
  switchAuthMode(mode);
  m.classList.add("open");
}

function switchAuthMode(mode) {
  const isAcc = mode === "account", isSign = mode === "signup";
  document.getElementById("auth-tabs").style.display = isAcc ? "none" : "flex";
  document.getElementById("auth-form-fields").style.display = isAcc ? "none" : "flex";
  document.getElementById("auth-account-info").style.display = isAcc ? "flex" : "none";
  document.getElementById("auth-submit-btn").style.display = isAcc ? "none" : "inline-block";
  document.getElementById("auth-logout-btn").style.display = isAcc ? "inline-block" : "none";
  document.getElementById("auth-delete-btn").style.display = isAcc ? "inline-block" : "none";

  if (isAcc) {
    document.getElementById("auth-title").textContent = "your account";
    document.getElementById("auth-logged-name").textContent = "@" + (localStorage.getItem("card_game_username") || "player");
  } else {
    document.getElementById("tab-btn-login").style.background = !isSign ? "#b8f2e6" : "#eee";
    document.getElementById("tab-btn-signup").style.background = isSign ? "#ffc6ff" : "#eee";
    document.getElementById("auth-title").textContent = isSign ? "create account" : "welcome back!";
    const btn = document.getElementById("auth-submit-btn");
    btn.textContent = isSign ? "sign up" : "log in";
    btn.style.background = isSign ? "#ffc6ff" : "#b8f2e6";
    btn.onclick = () => (isSign ? handleSignUp() : handleLogin());
  }
}

async function handleSignUp() {
  if (isAuthBusy) return;
  const cleanUser = document.getElementById("auth-user").value.trim().toLowerCase();
  const rawPass = document.getElementById("auth-pass").value;
  if (!/^[a-z0-9_]{3,16}$/.test(cleanUser)) return showToast("username: 3-16 letters/numbers/_");
  if (!rawPass || rawPass.length < 4) return showToast("password: at least 4 characters!");

  isAuthBusy = true; showToast("creating account...");
  const data = await getSocialRecord();
  const users = data.playerAccounts || {};
  if (Object.entries(users).find(([id, u]) => u.username === cleanUser && id !== SOCIAL_PLAYER_ID)) {
    isAuthBusy = false; return showToast("username @" + cleanUser + " taken!");
  }
  users[SOCIAL_PLAYER_ID] = { username: cleanUser, passwordHash: await hashPassword(rawPass), updatedAt: Date.now(), saveData: { tokens, dailyClaimed, ownedCounts, variantInventory } };
  const res = await saveSocialRecord(Object.assign({}, data, { playerAccounts: users }));
  isAuthBusy = false;
  if (!res.ok) return showToast("error: " + (res.reason || "failed"));

  playerUsername = cleanUser;
  localStorage.setItem("card_game_username", cleanUser);
  localStorage.setItem("card_game_logged_in", "1");
  document.getElementById("username-display").textContent = cleanUser;
  document.getElementById("profile-label").textContent = "account (logged in)";
  document.getElementById("auth-modal")?.classList.remove("open");
  showToast("welcome @" + cleanUser + "!");
}

async function handleLogin() {
  if (isAuthBusy) return;
  const cleanUser = document.getElementById("auth-user").value.trim().toLowerCase();
  const rawPass = document.getElementById("auth-pass").value;
  if (!cleanUser || !rawPass) return showToast("enter username & password!");

  isAuthBusy = true; showToast("logging in...");
  const data = await getSocialRecord();
  const match = Object.entries(data.playerAccounts || {}).find(([, u]) => u.username === cleanUser);
  if (!match) { isAuthBusy = false; return showToast("account @" + cleanUser + " not found!"); }

  const [accId, acc] = match;
  if (acc.passwordHash && acc.passwordHash !== await hashPassword(rawPass)) { isAuthBusy = false; return showToast("wrong password!"); }

  localStorage.setItem("bazaar_player_id", accId);
  localStorage.setItem("card_game_username", cleanUser);
  localStorage.setItem("card_game_logged_in", "1");
  if (acc.saveData) applyCloudSave(acc.saveData);
  isAuthBusy = false;
  showToast("logged in! reloading...");
  setTimeout(() => location.reload(), 600);
}

function logoutPlayer() {
  localStorage.removeItem("card_game_logged_in");
  localStorage.removeItem("card_game_username");
  localStorage.removeItem("bazaar_player_id");
  if (typeof SAVE_KEY !== "undefined") localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem("card_variant_inv_v1");
  location.reload();
}

async function deleteMyAccount() {
  if (!confirm("delete your account permanently?")) return;
  const data = await getSocialRecord();
  const users = data.playerAccounts || {};
  delete users[SOCIAL_PLAYER_ID];
  await saveSocialRecord(Object.assign({}, data, { playerAccounts: users }));
  logoutPlayer();
}

function applyCloudSave(s) {
  if (typeof s.tokens === "number") tokens = s.tokens;
  if (typeof s.dailyClaimed === "boolean") dailyClaimed = s.dailyClaimed;
  if (s.ownedCounts) { Object.keys(ownedCounts).forEach(k => delete ownedCounts[k]); Object.assign(ownedCounts, s.ownedCounts); }
  if (s.variantInventory) { Object.keys(variantInventory).forEach(k => delete variantInventory[k]); Object.assign(variantInventory, s.variantInventory); localStorage.setItem("card_variant_inv_v1", JSON.stringify(variantInventory)); }
  localStorage.setItem(typeof SAVE_KEY !== "undefined" ? SAVE_KEY : "card_pack_opener_save_v1", JSON.stringify({ tokens, dailyClaimed, ownedCounts, soundMuted, instantOpen }));
}

let cloudTimer = null;
function queueCloudSave() {
  if (localStorage.getItem("card_game_logged_in") !== "1") return;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(async () => {
    const data = await getSocialRecord();
    const users = data.playerAccounts || {};
    if (!users[SOCIAL_PLAYER_ID]) return;
    users[SOCIAL_PLAYER_ID].saveData = { tokens, dailyClaimed, ownedCounts, variantInventory };
    await saveSocialRecord(Object.assign({}, data, { playerAccounts: users }));
  }, 1500);
}

async function pullCloudSave() {
  const data = await getSocialRecord();
const me = (data.playerAccounts || {})[SOCIAL_PLAYER_ID];
if (me?.saveData) { applyCloudSave(me.saveData); updateTokensUI(); renderCards(); }
}