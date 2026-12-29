// =========================================================================
// Cinematic Auto-Playing Intro Comic Book Sequence Controller
// Renders 3 large, ordered graphic-novel spreads advancing every 1 second
// with crisp page turns, numbered panel order badges, and narration bar.
// =========================================================================
import {
  INTRO_COMIC_PANELS,
  INTRO_END_HOLD_MS,
  INTRO_FADE_OUT_MS,
  INTRO_PANEL_INTERVAL_MS,
  INTRO_START_DELAY_MS,
  computePanelRotation,
  getIntroComicPages
} from '../config/introComic.js';

export function createIntroComic({ sfx } = {}) {
  const overlayEl = document.getElementById('intro-comic-overlay');
  const stageEl = document.getElementById('intro-comic-stage');
  const pageLabelEl = document.getElementById('intro-comic-page-label');
  const captionEl = document.getElementById('intro-comic-caption');
  const captionTextEl = document.getElementById('intro-comic-caption-text');
  const progressEl = document.getElementById('intro-comic-progress');
  const skipBtn = document.getElementById('btn-skip-intro');

  let timers = [];
  let rafIds = [];
  let onCompleteCb = null;
  let preloaded = false;

  function preloadImages() {
    if (preloaded) return;
    preloaded = true;
    INTRO_COMIC_PANELS.forEach((panel) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = panel.src;
    });
  }

  function clearTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
    rafIds.forEach((id) => cancelAnimationFrame(id));
    rafIds = [];
  }

  function resetDom() {
    if (stageEl) {
      stageEl.classList.remove('finale-active');
      stageEl.innerHTML = '';
    }
    if (progressEl) {
      progressEl.innerHTML = '';
    }
    if (pageLabelEl) {
      pageLabelEl.textContent = 'PAGE 1 / 3';
    }
    if (captionTextEl) {
      captionTextEl.textContent = '';
    }
    if (captionEl) {
      captionEl.classList.remove('visible', 'pop', 'is-finale');
    }
  }

  function finish() {
    clearTimers();
    const cb = onCompleteCb;
    onCompleteCb = null;
    if (overlayEl) {
      overlayEl.classList.remove('fading-out');
      overlayEl.classList.add('hidden');
    }
    resetDom();
    if (cb) cb();
  }

  function hide() {
    clearTimers();
    onCompleteCb = null;
    if (overlayEl) {
      overlayEl.classList.remove('fading-out');
      overlayEl.classList.add('hidden');
    }
    resetDom();
  }

  function skip() {
    if (!overlayEl || overlayEl.classList.contains('hidden')) return;
    sfx?.uiClick?.();
    finish();
  }

  function buildProgress(total) {
    progressEl.innerHTML = '';
    const pips = [];
    for (let i = 0; i < total; i++) {
      const pip = document.createElement('span');
      pip.className = 'comic-pip';
      pip.textContent = String(i + 1);
      progressEl.appendChild(pip);
      pips.push(pip);
    }
    const label = document.createElement('span');
    label.className = 'comic-progress-text';
    label.textContent = `PANEL 0 / ${total}`;
    progressEl.appendChild(label);
    return { pips, label };
  }

  function play({ onComplete } = {}) {
    if (!overlayEl || !stageEl || !progressEl) {
      onComplete?.();
      return;
    }

    clearTimers();
    preloadImages();
    onCompleteCb = typeof onComplete === 'function' ? onComplete : null;

    resetDom();
    const pages = getIntroComicPages(INTRO_COMIC_PANELS);
    const total = INTRO_COMIC_PANELS.length;
    const { pips, label } = buildProgress(total);

    if (pageLabelEl) {
      pageLabelEl.textContent = `PAGE 1 / ${pages.length}`;
    }

    const spreadNodes = [];
    const panelNodeById = new Map();

    pages.forEach((pagePanels, pageIdx) => {
      const isFinaleSpread = pagePanels.some((p) => p.isFinale);
      const spread = document.createElement('div');
      spread.className = `comic-page-spread ${isFinaleSpread ? 'finale-spread' : 'strip-spread'} ${pageIdx === 0 ? 'page-active' : 'page-upcoming'}`;
      spread.dataset.pageIndex = String(pageIdx);

      pagePanels.forEach((panel) => {
        const slot = document.createElement('figure');
        slot.className = panel.isFinale ? 'comic-panel-slot is-finale' : 'comic-panel-slot';

        const finalRot = computePanelRotation(panel);
        const fromRot = Math.round((finalRot + (panel.enterFrom === 'left' ? -3.2 : 3.2)) * 100) / 100;

        slot.style.setProperty('--from-x', `${panel.fromX}px`);
        slot.style.setProperty('--from-y', `${panel.fromY}px`);
        slot.style.setProperty('--rot', `${finalRot}deg`);
        slot.style.setProperty('--from-rot', `${fromRot}deg`);
        slot.dataset.panelId = String(panel.id);

        const badge = document.createElement('span');
        badge.className = 'comic-panel-badge';
        badge.textContent = panel.orderLabel || String(panel.id).padStart(2, '0');
        slot.appendChild(badge);

        const img = document.createElement('img');
        img.src = panel.src;
        img.alt = panel.alt;
        img.draggable = false;
        slot.appendChild(img);

        spread.appendChild(slot);
        panelNodeById.set(panel.id, slot);
      });

      stageEl.appendChild(spread);
      spreadNodes.push(spread);
    });

    const orderedPanels = [...INTRO_COMIC_PANELS].sort((a, b) => a.id - b.id);

    overlayEl.classList.remove('fading-out');
    overlayEl.classList.remove('hidden');

    // Force initial layout so CSS transitions fire smoothly on panel 1
    void stageEl.offsetWidth;

    orderedPanels.forEach((panel, index) => {
      const delayMs = INTRO_START_DELAY_MS + index * INTRO_PANEL_INTERVAL_MS;
      const tid = setTimeout(() => {
        const rid = requestAnimationFrame(() => {
          const activePageIdx = panel.page ?? 0;
          spreadNodes.forEach((spread, sIdx) => {
            spread.classList.toggle('page-exit', sIdx < activePageIdx);
            spread.classList.toggle('page-active', sIdx === activePageIdx);
            spread.classList.toggle('page-upcoming', sIdx > activePageIdx);
          });

          stageEl.classList.toggle('finale-active', !!panel.isFinale);

          orderedPanels.forEach((p, idx) => {
            const node = panelNodeById.get(p.id);
            if (!node) return;
            node.classList.toggle('is-latest', idx === index);
            if (idx === index) {
              node.classList.add('visible');
            }
          });

          if (pageLabelEl) {
            pageLabelEl.textContent = panel.isFinale
              ? 'FINALE SPLASH'
              : `PAGE ${activePageIdx + 1} / ${pages.length}`;
          }

          if (captionEl && captionTextEl) {
            captionTextEl.textContent = panel.caption || '';
            captionEl.classList.toggle('is-finale', !!panel.isFinale);
            captionEl.classList.add('visible');
            captionEl.classList.remove('pop');
            void captionEl.offsetWidth;
            captionEl.classList.add('pop');
          }

          pips.forEach((pip, idx) => {
            pip.classList.toggle('done', idx < index);
            pip.classList.toggle('active', idx === index);
          });
          label.textContent = `PANEL ${index + 1} / ${total}`;
          sfx?.comicPanel?.(index, !!panel.isFinale);
        });
        rafIds.push(rid);
      }, delayMs);
      timers.push(tid);
    });

    const fadeStartMs = INTRO_START_DELAY_MS + (total - 1) * INTRO_PANEL_INTERVAL_MS + INTRO_END_HOLD_MS;
    timers.push(
      setTimeout(() => {
        if (!overlayEl.classList.contains('hidden')) {
          overlayEl.classList.add('fading-out');
        }
        timers.push(setTimeout(finish, INTRO_FADE_OUT_MS));
      }, fadeStartMs)
    );
  }

  skipBtn?.addEventListener('click', skip);

  return { play, skip, hide };
}
