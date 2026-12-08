'use strict';
// Own hand-drawn SVG icons (stroke style, rounded). No game assets.
const ICON = (() => {
  const wrap = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return {
    today: wrap('<circle cx="12" cy="13" r="6"/><path d="M3 15c2.500 2 15.500-2 18-6"/><path d="M12 7V4M10.500 5.500 12 4l1.500 1.500"/>'),
    fish: wrap('<path d="M3 12c3-5 10-6 14 0-4 6-11 5-14 0z"/><path d="M17 12l4-3v6z"/><circle cx="8" cy="11" r=".8" fill="currentColor"/>'),
    pot: wrap('<path d="M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M2 10h20M9 7c0-1.500 1-1.500 1-3M14 7c0-1.500 1-1.500 1-3"/>'),
    people: wrap('<circle cx="9" cy="9" r="3.200"/><path d="M3.500 19c.8-3 3-4.500 5.500-4.500s4.700 1.500 5.500 4.500"/><circle cx="17" cy="8" r="2.400"/><path d="M16 13.200c2.300-.2 4 1 4.700 3.800"/>'),
    gear: wrap('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>'),
    min: wrap('<path d="M6 12h12"/>'),
    close: wrap('<path d="M7 7l10 10M17 7L7 17"/>'),
  };
})();
window.ICON = ICON;
