// Shows one menu screen at a time. All buttons report to onAction().
export function createScreens(onAction) {
  const overlay = document.getElementById('overlay');
  const sections = overlay.querySelectorAll('section');
  const pauseButton = document.getElementById('pauseButton');
  const scoreText = document.getElementById('score');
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

  document.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    button.blur();
    onAction(button.dataset.action);
  });

  function show(name) {
    activeScreen = name;
    overlay.hidden = false;
    pauseButton.hidden = true;
    sections.forEach((s) => { s.hidden = s.dataset.screen !== name; });
    shownAt = performance.now();
    if (name === 'shop') {
      const coins = document.getElementById('shopCoins');
      if (coins) coins.textContent = onAction('get-coins') ?? 0;
    }
    if (name === 'settings' && slider) {
      const volume = onAction('get-volume') ?? 80;
      slider.value = volume;
      volumeValue.textContent = volume;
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

    // Enter or Space presses the focused button, or else the main one
    pressPrimary() {
      if (performance.now() - shownAt < 350) return;   // avoid accidental restarts
      const focused = overlay.querySelector('section:not([hidden]) button:focus');
      (focused || overlay.querySelector('section:not([hidden]) .primary')).click();
    },

    setScore(text) { scoreText.textContent = text; },

    showScores(scores) {
      const list = document.getElementById('scoreList');
      list.replaceChildren(...(scores.length ? scores : ['No runs yet']).map((s) => {
        const item = document.createElement('li');
        item.textContent = s;
        return item;
      }));
      show('scores');
    },

    showGameOver(title, score, record) {
      document.getElementById('overTitle').textContent = title;
      document.getElementById('overScore').textContent = record.isRecord
        ? `Score ${score}. New high score!`
        : `Score ${score}. Best ${record.best}.`;
      show('over');
    }
  };
}