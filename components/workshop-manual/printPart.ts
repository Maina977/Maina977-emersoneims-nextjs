/**
 * Print one part of the page (a procedure or the rebuild sheets) rather than the whole page.
 * The print styles are in WorkshopManual.tsx (.wm-printing / .wm-print-target).
 */
export function printPart(el: HTMLElement | null) {
  if (!el) return;
  const wasOpen = el instanceof HTMLDetailsElement ? el.open : null;
  if (el instanceof HTMLDetailsElement) el.open = true;
  el.classList.add('wm-print-target');
  document.body.classList.add('wm-printing');
  const done = () => {
    el.classList.remove('wm-print-target');
    document.body.classList.remove('wm-printing');
    if (el instanceof HTMLDetailsElement && wasOpen === false) el.open = false;
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  window.print();
}
