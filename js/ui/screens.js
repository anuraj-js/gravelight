// Shows one menu screen at a time. All buttons report to onAction().
export function createScreens(onAction) {
  const overlay = document.getElementById('overlay');
  const sections = overlay.querySelectorAll('section');
  const pauseButton = document.getElementById('pauseButton');
  const scoreText = document.getElementById('score');
  const coinsText = document.getElementById('hudCoins');
  let shownAt = 0;
  let activeScreen = 'menu';

  // Volume slider lives in Settings
  const slider = document.getElementById('volumeSlider');
  const volumeValue = document.getElementById('volumeValue');
  if (slider) {
    slider.addEventListener('input', () => {
      volumeValue.textContent = slider.value;
      onAction('volume', Number(slider.value));
    });
  }

  // Reset Progress dialog
  const dialog = document.getElementById('resetDialog');
  const cancelButton = document.getElementById('resetCancel');
  const confirmButton = document.getElementById('resetConfirm');
  let returnFocusTo = null;

  if (dialog) {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeDialog(false);
    });
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeDialog(false);
    });
    cancelButton.addEventListener('click', () => closeDialog(false));
    confirmButton.addEventListener('click', () => closeDialog(true));
  }

  function openDialog() {
    if (!dialog) return;
    returnFocusTo = document.activeElement;
    dialog.showModal();
    cancelButton.focus();
  }

  function closeDialog(confirmed) {
    if (!dialog || !dialog.open) return;
    dialog.close();
    if (confirmed) onAction('confirm-reset');
    if (returnFocusTo && typeof returnFocusTo.focus === 'function') {
      returnFocusTo.focus();
    } else {
      const resetBtn = overlay.querySelector('[data-action="reset-progress"]');
      if (resetBtn) resetBtn.focus();
    }
  }

  document.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    button.blur();
    onAction(button.dataset.action, button.dataset);
  });

  function show(name) {
    activeScreen = name;
    overlay.hidden = false;
    pauseButton.hidden = true;
    sections.forEach((s) => { s.hidden = s.dataset.screen !== name; });
    shownAt = performance.now();
    if (name === 'shop') renderShop();
    if (name === 'settings' && slider) {
      const volume = onAction('get-volume') ?? 80;
      slider.value = volume;
      volumeValue.textContent = volume;
    }
  }

  function renderShop() {
    const coinsEl = document.getElementById('shopCoins');
    const list = document.getElementById('shopList');
    if (!list) return;
    const data = onAction('get-shop-data');
    if (coinsEl) coinsEl.textContent = data.coins;
    list.replaceChildren();

    const title1 = document.createElement('div');
    title1.className = 'shop-group-title';
    title1.textContent = 'Outfits';
    list.appendChild(title1);

    for (const outfit of data.outfits) {
      const row = document.createElement('div');
      row.className = 'shop-item';

      const left = document.createElement('div');
      const swatch = document.createElement('span');
      swatch.className = 'shop-swatch';
      swatch.style.background = outfit.palette.body;
      left.appendChild(swatch);
      left.appendChild(document.createTextNode(outfit.name));
      row.appendChild(left);

      const right = document.createElement('div');
      const btn = document.createElement('button');
      if (data.equipped === outfit.id) {
        btn.textContent = 'Equipped';
        btn.disabled = true;
      } else if (data.outfitsOwned[outfit.id]) {
        btn.textContent = 'Equip';
        btn.dataset.action = 'equip-outfit';
        btn.dataset.id = outfit.id;
      } else {
        btn.textContent = `${outfit.price}`;
        btn.disabled = data.coins < outfit.price;
        btn.dataset.action = 'buy-outfit';
        btn.dataset.id = outfit.id;
      }
      right.appendChild(btn);
      row.appendChild(right);
      list.appendChild(row);
    }

    const title2 = document.createElement('div');
    title2.className = 'shop-group-title';
    title2.textContent = 'Power-up upgrades (5 runs)';
    list.appendChild(title2);

    for (const up of data.upgrades) {
      const row = document.createElement('div');
      row.className = 'shop-item';

      const left = document.createElement('div');
      const state = data.upgradesOwned[up.id];
      const level = state?.level || 0;
      const runs = state?.runs || 0;
      left.textContent = `${up.name} Lv ${level}` + (runs > 0 ? ` (${runs} runs left)` : '');
      row.appendChild(left);

      const right = document.createElement('div');
      const btn = document.createElement('button');
      if (level >= 2 && runs > 0) {
        btn.textContent = 'Max';
        btn.disabled = true;
      } else {
        const nextLevel = Math.min(2, level + 1);
        const price = up.prices[nextLevel - 1];
        btn.textContent = `${price}`;
        btn.disabled = data.coins < price;
        btn.dataset.action = 'buy-upgrade';
        btn.dataset.id = up.id;
        btn.dataset.level = String(nextLevel);
        btn.dataset.price = String(price);
      }
      right.appendChild(btn);
      row.appendChild(right);
      list.appendChild(row);
    }
  }

  return {
    show,
    hide() {
      overlay.hidden = true;
      pauseButton.hidden = false;
    },
    isOpen: () => !overlay.hidden,
    activeScreen: () => activeScreen,
    isDialogOpen: () => !!(dialog && dialog.open),
    openResetDialog: openDialog,

    pressPrimary() {
      if (performance.now() - shownAt < 350) return;
      const focused = overlay.querySelector('section:not([hidden]) button:focus');
      (focused || overlay.querySelector('section:not([hidden]) .primary')).click();
    },

    setScore(text) { scoreText.textContent = text; },
    setRunCoins(n) {
      if (coinsText) coinsText.textContent = n > 0 ? `Orbs ${n}` : '';
    },

    setPowerups(shield, magnet, immortal) {
      const set = (power, time) => {
        const el = document.querySelector(`.powerup[data-power="${power}"]`);
        if (!el) return;
        el.hidden = time <= 0;
        const span = el.querySelector('span');
        if (span) span.textContent = Math.ceil(time);
      };
      set('shield', shield);
      set('magnet', magnet);
      set('immortal', immortal);
    },

    showScores(scores) {
      const list = document.getElementById('scoreList');
      list.replaceChildren(...(scores.length ? scores : ['No runs yet']).map((s) => {
        const item = document.createElement('li');
        item.textContent = s;
        return item;
      }));
      show('scores');
    },

    showGameOver(title, score, record, runCoins) {
      document.getElementById('overTitle').textContent = title;
      const coinLine = runCoins > 0 ? ` Orbs banked: ${runCoins}.` : '';
      document.getElementById('overScore').textContent = record.isRecord
        ? `Score ${score}.${coinLine} New high score!`
        : `Score ${score}.${coinLine} Best ${record.best}.`;
      show('over');
    }
  };
}