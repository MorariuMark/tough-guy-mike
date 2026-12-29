// =========================================================================
// Retro Arcade Story Briefing / Outro Dialog Modal
// =========================================================================

export function createStoryModal() {
  const modal = document.getElementById('story-modal');
  const kickerEl = document.getElementById('story-kicker');
  const titleEl = document.getElementById('story-title');
  const subtitleEl = document.getElementById('story-subtitle');
  const speakerEl = document.getElementById('story-speaker');
  const textEl = document.getElementById('story-text');
  const continueBtn = document.getElementById('btn-story-continue');

  let onContinueCb = null;

  continueBtn.addEventListener('click', () => {
    const cb = onContinueCb;
    onContinueCb = null;
    modal.classList.add('hidden');
    if (cb) cb();
  });

  function show({ kicker, title, subtitle, speaker, lines, buttonLabel = 'CONTINUE', onContinue }) {
    kickerEl.textContent = kicker;
    titleEl.textContent = title;
    subtitleEl.textContent = subtitle;
    speakerEl.textContent = speaker;
    textEl.innerHTML = lines.map((line) => `<p>${line}</p>`).join('');
    continueBtn.textContent = buttonLabel;
    onContinueCb = onContinue;
    modal.classList.remove('hidden');
  }

  function triggerContinue() {
    if (modal.classList.contains('hidden')) return;
    continueBtn.click();
  }

  function hide() {
    onContinueCb = null;
    modal.classList.add('hidden');
  }

  return { show, hide, triggerContinue };
}
