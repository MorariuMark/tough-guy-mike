// =========================================================================
// Intro Comic Book Sequence Configuration & Pure Layout Helpers
// Organized into 3 sequential graphic-novel spreads playing 2x faster
// =========================================================================

export const INTRO_PANEL_INTERVAL_MS = 1000;
export const INTRO_START_DELAY_MS = 150;
export const INTRO_END_HOLD_MS = 1800;
export const INTRO_FADE_OUT_MS = 400;

export const INTRO_COMIC_PANELS = [
  {
    id: 1,
    page: 0,
    orderLabel: '01',
    src: '/assets/comic/01_bakery_happy.webp',
    alt: 'Mike walking happily out of the bakery with a bag of fresh donuts',
    caption: 'Fresh out of the bakery with a hot bag of glazed donuts...',
    aspect: 'square',
    xPct: 17,
    yPct: 50,
    enterFrom: 'left',
    fromX: -120,
    fromY: -10,
    baseRotation: -0.9,
    jitterDeg: 0.7,
    isFinale: false
  },
  {
    id: 2,
    page: 0,
    orderLabel: '02',
    src: '/assets/comic/02_bag_pov_donut.webp',
    alt: 'Inside the donut bag as Mike eagerly grins down at his donut',
    caption: 'One peek inside — pure donut perfection!',
    aspect: 'square',
    xPct: 50,
    yPct: 50,
    enterFrom: 'right',
    fromX: 0,
    fromY: 42,
    baseRotation: 0.6,
    jitterDeg: 0.7,
    isFinale: false
  },
  {
    id: 3,
    page: 0,
    orderLabel: '03',
    src: '/assets/comic/03_snatched_wwooh.webp',
    alt: 'WWOOH! Someone snatches Mike’s donuts straight out of his hands',
    caption: 'WWOOH!! Snatched straight out of Mike’s hands!',
    aspect: 'square',
    xPct: 83,
    yPct: 50,
    enterFrom: 'right',
    fromX: 120,
    fromY: -10,
    baseRotation: -0.7,
    jitterDeg: 0.7,
    isFinale: false
  },
  {
    id: 4,
    page: 1,
    orderLabel: '04',
    src: '/assets/comic/04_purple_thief.webp',
    alt: 'A purple-suited thief smirks with Mike’s donuts in front of a massive gang',
    caption: 'The Syndicate’s purple-suited boss smirks with the stash...',
    aspect: 'square',
    xPct: 17,
    yPct: 50,
    enterFrom: 'left',
    fromX: -120,
    fromY: 12,
    baseRotation: 0.8,
    jitterDeg: 0.7,
    isFinale: false
  },
  {
    id: 5,
    page: 1,
    orderLabel: '05',
    src: '/assets/comic/05_give_back_angry.webp',
    alt: 'Mike explodes out of the bakery yelling GIVE ME BACK MY DONUTS!!!',
    caption: '"GIVE ME BACK MY DONUTS!!!"',
    aspect: 'square',
    xPct: 50,
    yPct: 50,
    enterFrom: 'left',
    fromX: 0,
    fromY: 46,
    baseRotation: -1.0,
    jitterDeg: 0.7,
    isFinale: false
  },
  {
    id: 6,
    page: 1,
    orderLabel: '06',
    src: '/assets/comic/06_get_him.webp',
    alt: 'The purple-suited boss points and yells GET HIM! as the crew surges forward',
    caption: '"GET HIM!" The entire street gang surges forward!',
    aspect: 'square',
    xPct: 83,
    yPct: 50,
    enterFrom: 'right',
    fromX: 120,
    fromY: 10,
    baseRotation: 0.7,
    jitterDeg: 0.7,
    isFinale: false
  },
  {
    id: 7,
    page: 2,
    orderLabel: '07',
    src: '/assets/comic/07_street_charge.webp',
    alt: 'Mike charges fearlessly down the street toward the oncoming gang',
    caption: 'Mike charges fearlessly down the street — IT’S TIME TO FIGHT!',
    aspect: 'wide',
    xPct: 50,
    yPct: 50,
    enterFrom: 'left',
    fromX: -160,
    fromY: 16,
    baseRotation: -0.5,
    jitterDeg: 0.7,
    isFinale: true
  }
];

export function getIntroComicPages(panels = INTRO_COMIC_PANELS) {
  const byPage = new Map();
  for (const panel of panels) {
    const p = Number.isInteger(panel?.page) ? panel.page : 0;
    if (!byPage.has(p)) byPage.set(p, []);
    byPage.get(p).push(panel);
  }
  return [...byPage.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, list]) => [...list].sort((a, b) => (a.id ?? 0) - (b.id ?? 0)));
}

export function computePanelRotation(panel, rng = Math.random) {
  const base = Number.isFinite(panel?.baseRotation) ? panel.baseRotation : 0;
  const jitter = Number.isFinite(panel?.jitterDeg) ? panel.jitterDeg : 0;
  const raw = base + (rng() * 2 - 1) * jitter;
  const clamped = Math.max(-5.5, Math.min(5.5, raw));
  return Math.round(clamped * 100) / 100;
}
