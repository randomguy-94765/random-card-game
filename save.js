const SAVE_KEY = "card_pack_opener_save_v1";

function saveGame() {
  try {
    const data = {
      tokens: tokens,
      ownedCounts: ownedCounts,
      dailyClaimed: dailyClaimed,
      instantOpen: instantOpen,
      soundMuted: soundMuted
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (e) {
    console.log("save error:", e);
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);

    if (typeof data.tokens === "number") {
      tokens = data.tokens;
    }
    if (data.ownedCounts && typeof data.ownedCounts === "object") {
      Object.assign(ownedCounts, data.ownedCounts);
    }
    if (data.dailyClaimed) {
      dailyClaimed = true;
      const banner = document.getElementById("daily-banner");
      if (banner) {
        banner.textContent = "daily reward claimed! (+200 tokens)";
        banner.classList.add("claimed");
      }
    }
    if (data.instantOpen) {
      instantOpen = true;
      const btn = document.getElementById("instant-btn");
      if (btn) {
        btn.textContent = "instant open: on";
        btn.style.background = "#b8f2e6";
      }
    }
    if (data.soundMuted) {
      soundMuted = true;
      const muteBtn = document.getElementById("mute-btn");
      if (muteBtn) {
        muteBtn.textContent = "sound: off";
      }
    }
  } catch (e) {
    console.log("load error:", e);
  }
}
