// The language of the page: ?lang= in the address, then the last choice, then the browser's own language.
const LANGS = ['en', 'ko'];
let saved; try { saved = localStorage.getItem('lang'); } catch {}
export const lang = [new URLSearchParams(location.search).get('lang'), saved, navigator.language.slice(0, 2)].find((l) => LANGS.includes(l)) ?? 'en';
document.documentElement.lang = lang;
try { localStorage.setItem('lang', lang); } catch {} // so that a shared ?lang=ko link keeps its language on the next page

/** Turns a <a> or <button> into the switch. It reloads the page and keeps the part after the #. */
export function languageSwitch(el) {
  const other = lang === 'en' ? 'ko' : 'en';
  el.textContent = other === 'ko' ? '한국어' : 'English'; el.lang = other;
  el.addEventListener('click', (e) => {
    e.preventDefault();
    const url = new URL(location.href); url.searchParams.set('lang', other);
    location.assign(url);
  });
}
