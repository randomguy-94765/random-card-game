/* --- STANDALONE VARIANT GIFTING & NEW-PLAYER FILTER PATCH --- */
window.addEventListener("load", () => {
  const adminModal = document.querySelector("#admin-modal .sell-box");
  const cardSelect = document.getElementById("admin-card-select");

  // 1. Automatically inject the variant dropdown if missing from index.html
  if (cardSelect && !document.getElementById("admin-variant-select")) {
    const varSelect = document.createElement("select");
    varSelect.id = "admin-variant-select";
    varSelect.style.cssText = "flex: 1; padding: 8px; border: 3px solid #111111; border-radius: 10px; font-weight: 700;";
    varSelect.innerHTML = `
      <option value="normal">normal</option>
      <option value="golden">golden</option>
      <option value="holo">holo</option>
      <option value="emerald">emerald</option>
      <option value="shadow">shadow</option>
    `;
    cardSelect.parentNode.insertBefore(varSelect, cardSelect.nextSibling);
  }

  // 2. Replace the gift button handler with our clean variant-aware sender
  const buttons = adminModal ? Array.from(adminModal.querySelectorAll("button")) : [];
  const giftBtn = buttons.find(b => b.textContent.includes("everyone"));
  if (giftBtn) {
    giftBtn.textContent = "gift card + variant to everyone!";
    giftBtn.onclick = sendVariantGiftToEveryone;
  }
});

async function sendVariantGiftToEveryone() {
  const cardSelect = document.getElementById("admin-card-select");
  const varSelect = document.getElementById("admin-variant-select");
  if (!cardSelect) return;

  const card = ALL_CARDS.find(c => c.id === cardSelect.value);
  if (!card) return;

  const variantId = varSelect ? varSelect.value : "normal";
  const giftPayload = {
    giftId: Date.now(),
    cardId: card.id,
    variantId: variantId
  };

  if (typeof closeAdminModal === "function") closeAdminModal();
  if (typeof showToast === "function") showToast(`sending ${variantId} ${card.name} to everyone...`);

  // Push to JSONBin if configured in admin.js
  if (typeof updateJsonBin === "function") {
    const res = await updateJsonBin({ gift: giftPayload });
    if (res && res.ok) {
      applyVariantGift(giftPayload, true);
      return;
    }
  }
  applyVariantGift(giftPayload, true);
}

// Override claimGlobalGift so incoming gifts always respect variantId & ignore pre-join gifts
window.claimGlobalGift = function(gift, isAdminSelf = false) {
  if (!gift || !gift.giftId || !gift.cardId) return;
  const claimedKey = "claimed_gift_" + gift.giftId;

  // Snapshot the first server gift so brand-new players never receive old gifts
  const joinedAt = Number(localStorage.getItem("player_joined_at") || Date.now());
  if (!isAdminSelf && gift.giftId < joinedAt - 2000) {
    localStorage.setItem(claimedKey, "skipped");
    return;
  }

  if (localStorage.getItem(claimedKey)) return;
  applyVariantGift(gift, isAdminSelf);
};

function applyVariantGift(gift, isAdminSelf) {
  const card = ALL_CARDS.find(c => c.id === gift.cardId);
  if (!card) return;

  const variantId = gift.variantId || "normal";
  const variantObj = typeof getVariantObj === "function" ? getVariantObj(variantId) : { id: variantId, label: variantId };

  localStorage.setItem("claimed_gift_" + gift.giftId, "true");
  ownedCounts[card.id] = (ownedCounts[card.id] || 0) + 1;

  if (typeof variantInventory !== "undefined") {
    if (!variantInventory[card.id]) variantInventory[card.id] = {};
    variantInventory[card.id][variantId] = (variantInventory[card.id][variantId] || 0) + 1;
    if (typeof saveVariants === "function") saveVariants();
  }

  if (typeof renderCards === "function") renderCards();
  if (typeof saveGame === "function") saveGame();
  if (typeof SFX !== "undefined") SFX.openRare();
  if (typeof spawnConfetti === "function") spawnConfetti();
  if (typeof showToast === "function") {
    showToast(`admin gifted everyone: ${variantId} ${card.name}!`);
  }
  if (typeof openRevealModal === "function") {
    openRevealModal([{ card: card, variant: variantObj }]);
  }
}
