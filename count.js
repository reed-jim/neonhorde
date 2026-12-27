// Counting visits with Google Analytics, on all pages of the site: on from the start, off for good after "No".
// Google's own tag, not Firebase's: that one keeps an id in the browser whatever the visitor answers. The number is public, not a password.
(() => {
const ID = 'G-Y91K6WHYHW', box = document.querySelector('.consent'), page = document.body.dataset.page || 'main';
// (only on the real address: a copy on a disk or a test server counts nothing. #count-test: sent, but marked as a test, seen in DebugView)
const test = location.hash === '#count-test'; if (location.hostname !== 'reed-jim.github.io' && !test) { window.counted = []; window.dataLayer = window.counted; }
const live = !window.counted, before = () => { try { return localStorage.getItem('count') } catch { return null } }, remember = v => { try { localStorage.setItem('count', v) } catch {} };
let off = before() === 'no' || navigator.globalPrivacyControl === true && before() !== 'yes';
window.dataLayer ||= []; function gtag() { dataLayer.push(arguments) }
const count = (name, data) => { if (!off) gtag('event', name, { page, ...data }) };

// ---- on, or off
// Where the law wants a yes before any cookie (EU, Iceland, Liechtenstein, Norway, UK, Switzerland), Google counts without cookies until "Yes". ASK_FIRST = [] would treat all alike.
const ASK_FIRST = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH'.split(' '), ADS = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
function start() {
  if (ASK_FIRST.length && before() !== 'yes') gtag('consent', 'default', { ...ADS, analytics_storage: 'denied', region: ASK_FIRST });
  gtag('consent', 'default', { ...ADS, analytics_storage: 'granted' });
  gtag('js', new Date()); gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false, ...(test && { debug_mode: true }) });
  if (live) { const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.append(s) }
}
function stop() {
  off = window['ga-disable-' + ID] = true;
  for (const c of document.cookie.split('; ')) { const n = c.split('=')[0]; if (n.startsWith('_ga')) for (const d of ['', ';domain=' + location.hostname, ';domain=.' + location.hostname]) document.cookie = n + '=;max-age=0;path=/' + d }
}
if (off) stop(); else { start(); if (box && before() !== 'yes') box.hidden = false }
if (box) box.onclick = e => { const v = e.target.dataset.v; if (!v) return; remember(v); box.hidden = true; if (v === 'no') stop(); else if (!off) gtag('consent', 'update', { analytics_storage: 'granted' }) };
if (off) return;

// ---- what people look at. Five words carry it all: page, section, item, percent, seconds
const name = s => (s.querySelector('h1,h2')?.textContent ?? s.id).replace(/\s+/g, ' ').trim().slice(0, 90), once = new Set(), first = (key, fn) => { if (!once.has(key)) { once.add(key); fn() } };
const parts = [...document.querySelectorAll('main section, main .end')]; let section = 'top', far = 0, seconds = 0;
const inView = (list, wait, share, fn) => { const due = new Map(), eye = new IntersectionObserver(l => l.forEach(({ target: t, isIntersecting: on }) => { clearTimeout(due.get(t)); if (on) due.set(t, setTimeout(() => { eye.unobserve(t); fn(t) }, wait)) }), { rootMargin: share }); list.forEach(t => eye.observe(t)) };
inView(parts, 500, '-45% 0px -45% 0px', s => { section = name(s); count('web_section', { section }) });
inView([...document.querySelectorAll('.clips video')], 2000, '-20% 0px -20% 0px', v => count('web_clip', { item: v.closest('figure')?.querySelector('figcaption')?.textContent.trim() ?? v.getAttribute('aria-label') }));
addEventListener('scroll', () => { const h = document.documentElement, p = Math.min(100, Math.round(100 * (scrollY + innerHeight) / h.scrollHeight)); if (p <= far) return; far = p; for (const q of [25, 50, 75, 100]) if (p >= q) first('p' + q, () => count('web_scroll', { percent: q })) }, { passive: true });
// (only the seconds the page is in front)
setInterval(() => { if (document.hidden) return; seconds++; if ([10, 30, 60, 120, 300].includes(seconds)) count('web_time', { seconds, section }) }, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden && seconds > 1) first('left', () => count('web_leave', { seconds, percent: far, section })) });

// ---- what they press
for (const type of ['click', 'auxclick']) document.addEventListener(type, e => {
  if (type === 'auxclick' && e.button !== 1) return; const t = e.target, a = t.closest('a'), b = t.closest('button'), part = t.closest('section'), where = part ? name(part) : t.closest('header') ? 'top bar' : 'top';
  if (a) { const to = a.getAttribute('href') ?? '';
    if (a.dataset.place) count('play_store_click', { place: a.dataset.place, section, seconds, percent: far });
    else if (to.includes('youtu')) count('web_trailer', { item: 'open on YouTube', seconds });
    else if (to === '#trailer') count('web_trailer', { item: 'jump to trailer', seconds });
    else { const g = to.match(/(cards|guns|horde)\/$/); if (g) count('web_gallery', { item: g[1], section: where }) }
    return }
  if (b && !b.closest('.consent')) { if (b.closest('.chips')) count('web_filter', { item: b.textContent.trim() }); else if (b.closest('#world')) count('web_world', { item: b.title }); else if (b.closest('#gun')) count('web_gun', { item: b.textContent.trim() }); return }
  const c = t.closest('.frame, .tile, .land, .row.pics figure'); if (c) { const secret = c.classList.contains('secret') || t.classList.contains('dark'); count('web_item', { item: secret ? 'secret' : (c.querySelector('h2,h3,figcaption')?.textContent.trim() ?? '?') }) }
});
document.querySelector('main select')?.addEventListener('change', e => count('web_filter', { item: 'cards for ' + e.target.selectedOptions[0].textContent.trim() }));
})();
