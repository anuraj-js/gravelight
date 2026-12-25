// Shows one menu screen at a time. All buttons report to onAction().
export function createScreens(onAction) {
  const overlay = document.getElementById('overlay');
  const sections = overlay.querySelectorAll('section');
  const pauseButton = document.getElementById('pauseButton');
  const muteButton = document.getElementById('mute');
  const scoreText = document.getElementById('score');
  let shownAt = 0;

  document.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-action]');
    if (!button) return;
    button.blur();
    onAction(button.dataset.action);
  });

  function show(name) {
    overlay.hidden = false;
    pauseButton.hidden = true;
    sections.forEach((s) => { s.hidden = s.dataset.screen !== name; });
    shownAt = performance.now();
  }

  return {
    show,
    hide() {
      overlay.hidden = true;
      pauseButton.hidden = false;
    },
    isOpen: () => !overlay.hidden,

    // Enter or Space presses the focused button, or else the main one
    pressPrimary() {
      if (performance.now() - shownAt < 600) return;   // avoid accidental restarts
      const focused = overlay.querySelector('section:not([hidden]) button:focus');
      (focused || overlay.querySelector('section:not([hidden]) .primary')).click();
    },

    setScore(text) { scoreText.textContent = text; },
    setMuted(muted) { muteButton.textContent = muted ? 'Sound off' : 'Sound on'; },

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
