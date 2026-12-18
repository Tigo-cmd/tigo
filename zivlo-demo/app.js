{
/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
const num = n => Math.round(n).toLocaleString('en-US');
const fmtT = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const IMG = n => (window.ZIMG && window.ZIMG[n]) || 'img/' + n;
let toastT;
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); };

/* icons */
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4M3 12h18"/>',
  crown: '<path d="m3 7 4.5 4L12 4l4.5 7L21 7l-2 12H5z"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.7l-12-7.6A1 1 0 0 0 7 4.5z"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  star: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  vol: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  back: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><text x="12" y="15.5" font-size="7" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">10</text>',
  fwd: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/><text x="12" y="15.5" font-size="7" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">10</text>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 9"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
};
const FILLED = ['play', 'pause', 'star'];
const I = (n, cls = '') => `<svg class="i ${FILLED.includes(n) ? 'f' : ''} ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

/* ---------- sample content (fictional) ---------- */
const M = (id, t, rg, c, g, y, d, sc, desc) => ({ id, t, rg, c, g, y, d, sc, desc });
const MOVIES = [
  M('eko-nights', 'Eko Nights', 'ng', 'Nigeria', 'Crime drama', 2026, 112, 8.4, 'A ride-hailing driver in Lagos takes one fare too many and is pulled into a night that could make her, or end her.'),
  M('kings-of-awka', 'Kings of Awka', 'ng', 'Nigeria', 'Family drama', 2026, 118, 8.1, 'Three brothers fight over the family business their late father never trusted them with, and the secret he took to his grave.'),
  M('harmattan', 'Harmattan', 'ng', 'Nigeria', 'Romance', 2026, 98, 7.9, 'Two strangers stranded in Kano by a week-long dust storm discover that their families share a history neither was told about.'),
  M('owambe-season', 'Owambe Season', 'ng', 'Nigeria', 'Comedy', 2025, 104, 7.6, 'A wedding planner juggles four parties in one weekend, and one ex who keeps turning up on the guest list.'),
  M('onitsha-gold', 'Onitsha Gold', 'ng', 'Nigeria', 'Thriller', 2026, 109, 7.8, 'A market trader stumbles on a ledger that half the city wants buried.'),
  M('ferryman', 'The Ferryman of Badagry', 'ng', 'Nigeria', 'Historical', 2025, 126, 8.2, 'An old boatman carries one last secret across the lagoon.'),
  M('last-bus-enugu', 'Last Bus to Enugu', 'ng', 'Nigeria', 'Drama', 2024, 95, 7.3, 'Strangers on an overnight bus each carry a reason to get home before morning.'),
  M('glass-highway', 'Glass Highway', 'us', 'USA', 'Action', 2026, 121, 7.4, 'A courier crosses three states with a package she must not open.'),
  M('northbound', 'Northbound', 'us', 'USA', 'Adventure', 2025, 107, 7.7, 'A father and daughter drive to Alaska to keep a promise.'),
  M('copper-sky', 'Copper Sky', 'us', 'USA', 'Sci-fi', 2026, 132, 7.5, 'Miners on a desert colony stop receiving orders from Earth.'),
  M('midnight-index', 'Midnight Index', 'us', 'USA', 'Mystery', 2024, 101, 7.2, 'A librarian finds coded notes in books returned after closing.'),
  M('monsoon-letters', 'Monsoon Letters', 'in', 'India', 'Romance', 2025, 140, 8.3, 'Letters lost for thirty years all arrive at a Kerala post office in the same rainy week.'),
  M('mumbai-ledger', 'The Mumbai Ledger', 'in', 'India', 'Thriller', 2026, 128, 7.9, 'An accountant becomes the only witness to a fraud worth a fortune.'),
  M('saffron-road', 'Saffron Road', 'in', 'India', 'Drama', 2024, 135, 7.6, 'A cook walks across Rajasthan to win back her family restaurant.'),
  M('seoul-afterglow', 'Seoul Afterglow', 'as', 'South Korea', 'Drama', 2026, 116, 8.0, 'A retired idol coaches a band of night-shift workers.'),
  M('tokyo-lanterns', 'Tokyo Lanterns', 'as', 'Japan', 'Fantasy', 2025, 99, 7.8, 'Every lantern a girl lights shows her a day she has not lived yet.'),
  M('red-junk', 'Red Junk', 'as', 'Hong Kong', 'Action', 2024, 103, 7.1, 'A smuggler’s boat becomes the last ferry out before a typhoon.'),
];
const HERO = ['eko-nights', 'kings-of-awka', 'harmattan', 'monsoon-letters'];
const TILES = [['ng', 'NG', 'Nollywood', '#0f8a4b,#064d2a'], ['us', 'US', 'Hollywood', '#2e5bff,#14267a'], ['in', 'IN', 'Bollywood', '#ff8a1f,#b3410b'], ['as', 'KR', 'Korean', '#e0245e,#7a0f35'], ['as', 'JP', 'Japanese', '#f2f2f2,#a8a8a8'], ['as', 'HK', 'Hong Kong', '#c81d25,#6b0b10'], ['new', 'Z+', 'New on Zivlo', '#ff3b3b,#7a1010'], ['top', '10', 'Top 10', '#2a2a2a,#050505']];

const PLANS = {
  starter: { name: 'Starter', ngn: 800, usd: 1.99, who: 'New users, first month only', ads: 'Intro + one mid-roll ad', feats: ['Every film and series', 'Intro ad before each film', 'One mid-roll ad halfway through', 'HD 720p'] },
  basic: { name: 'Basic', ngn: 1500, usd: 3.99, who: 'For everyone', ads: 'One 15-second ad', feats: ['Every film and series', 'One 15-second ad before the film', 'No ads once the film starts', 'Full HD 1080p'] },
  premium: { name: 'Premium', ngn: 8000, usd: 7.99, who: 'For everyone', ads: 'No ads', feats: ['Every film and series', 'No ads on any video, ever', 'Full HD 1080p', 'Watch on 2 screens at once'] },
};
const price = (p, cur) => cur === 'USD' ? '$' + PLANS[p].usd.toFixed(2) : naira(PLANS[p].ngn);

/* ---------- state ---------- */
const COMMENTS = [
  ['2 hours ago', 'That ending on Third Mainland Bridge got me. Best Nollywood thriller this year.'],
  ['5 hours ago', 'Picture quality is clean even on my data. Who did the music?'],
  ['Yesterday', 'Watched it twice already. The lead actress deserves awards.'],
];
const DEF = {
  plan: 'free', cur: 'NGN', list: ['harmattan', 'monsoon-letters'],
  sponsor: 'Palmgrove Juice · Fresh from the farm, chilled for movie night',
  kyc: { id: 'verified', payout: 'none', bank: '', acct: '', tin: '' },
  legal: 'Chinedu Okeke',
  balance: 412800, paid: [['Nov 2026', 356200], ['Oct 2026', 301450], ['Sep 2026', 248900]],
  comments: {},
  films: [
    { id: 'blood-palm-wine', img: 'blood-palm-wine', t: 'Blood & Palm Wine', g: 'Drama', y: 2026, d: 104, sc: 7.7, status: 'live', views: 128400, hours: 31220, earn: 642300, desc: 'A palm wine tapper refuses to sell his family land.' },
    { id: 'mama-kitchen', img: 'mama-kitchen', t: 'Mama’s Kitchen', g: 'Comedy', y: 2026, d: 92, sc: 7.4, status: 'live', views: 86110, hours: 18940, earn: 389900, desc: 'A food blogger moves back home and finds her mother has gone viral.' },
    { id: 'aba-hustle', img: 'aba-hustle', t: 'Aba Hustle', g: 'Drama', y: 2026, d: 101, sc: 7.2, status: 'live', views: 33800, hours: 7044, earn: 152300, desc: 'Two tailors bet everything on one export order.' },
    { id: 'river-niger', img: 'river-niger', t: 'Where the River Bends', g: 'Romance', y: 2026, d: 97, sc: 0, status: 'review', views: 0, hours: 0, earn: 0, desc: 'A boat doctor falls for the one patient who will not get on the boat.' },
  ],
  others: [
    { id: 'o1', img: 'o1', t: 'Calabar Carnival', who: 'Efe Studios', g: 'Musical', y: 2026, d: 96, sc: 7.5, status: 'review', desc: 'A dance crew has one night to win back their street.' },
    { id: 'o2', img: 'o2', t: 'Jos Plateau Blues', who: 'Highland Films', g: 'Drama', y: 2026, d: 110, sc: 7.3, status: 'review', desc: 'A blues singer returns to the hills that made her.' },
  ],
  idq: [
    { id: 'k1', name: 'Amaka Nwosu', doc: 'International passport', country: 'Nigeria', status: 'review' },
    { id: 'k2', name: 'Rahul Mehta', doc: 'Driver’s license', country: 'India', status: 'review' },
    { id: 'k3', name: 'Dana Brooks', doc: 'Passport', country: 'USA', status: 'review' },
  ],
};
let S = structuredClone(DEF);
const hot = window.claude?.hot;
hot?.snapshot(() => S);

const liveCreator = () => S.films.map(f => ({ ...f, who: 'Lagoon House Pictures' })).concat(S.others).filter(f => f.status === 'live').map(f => ({ rg: 'ng', c: 'Nigeria', ...f }));
const all = () => MOVIES.concat(liveCreator());
const byId = id => all().find(f => f.id === id);
const poster = m => IMG((m.img || m.id) + '.jpg');
const backdrop = m => IMG('bd-' + (m.img || m.id) + '.jpg');

/* ---------- routing ---------- */
let cleanup = [], keepScroll = false;
const clean = () => { cleanup.forEach(f => { try { f(); } catch (e) {} }); cleanup = []; };
const route = () => (location.hash.slice(1) || 'home');

function render() {
  clean();
  const r = route();
  const app = r.startsWith('studio') ? 'studio' : r.startsWith('admin') ? 'admin' : 'viewer';
  document.body.className = app;
  $$('#apps a').forEach(a => a.classList.toggle('on', a.dataset.app === app));
  $('#asplan').style.display = app === 'viewer' ? '' : 'none';
  $('#plan').value = S.plan;
  const v = $('#view');
  if (app === 'viewer') {
    viewerBar(r);
    if (r.startsWith('watch-')) watch(v, r.slice(6));
    else if (r === 'plans') plans(v);
    else if (r === 'movies') browse(v);
    else if (r === 'mylist') mylist(v);
    else home(v);
  } else { appBar(app); app === 'studio' ? studio(v, r) : admin(v); }
  if (!keepScroll) window.scrollTo(0, 0);
}

function viewerBar(r) {
  const on = k => r === k ? 'on' : '';
  $('#bar').innerHTML = `<div class="hdr"><a class="logo" href="#home" aria-label="Zivlo home">zivlo<b></b></a>
    <nav class="pill glass" id="pill" aria-label="Main">
      <a href="#home" class="${on('home')}">${I('home')}Home</a><a href="#movies" class="${on('movies')}">Movies</a><a href="#plans" class="${on('plans')}">Plans</a><a href="#mylist" class="${on('mylist')}">My List</a>
      <span class="sep"></span><input id="q" type="search" placeholder="Search films" aria-label="Search films"><button class="ico" id="qs" aria-label="Search">${I('search')}</button><button class="ico" id="acct" aria-label="Account">${I('user')}</button></nav>
    <a class="round glass m" href="#plans" aria-label="Plans">${I('crown')}</a></div>
    <nav class="tabbar glass" aria-label="Main"><a href="#home" class="${on('home')}" aria-label="Home">${I('home')}</a><a href="#movies" class="${on('movies')}" aria-label="Movies">${I('film')}</a><a href="#mylist" class="${on('mylist')}" aria-label="My List">${I('bookmark')}</a><a href="#plans" class="${on('plans')}" aria-label="Plans">${I('crown')}</a><a href="#movies" aria-label="Search">${I('search')}</a></nav>`;
  const q = $('#q');
  $('#qs').onclick = () => { $('#pill').classList.add('searching'); q.focus(); };
  q.addEventListener('input', () => { const val = q.value; if (route() !== 'movies') location.hash = 'movies'; setTimeout(() => { const b = $('#bq'); if (b) { b.value = val; b.dispatchEvent(new Event('input')); } }, 30); });
  q.addEventListener('blur', () => { if (!q.value) $('#pill').classList.remove('searching'); });
  $('#acct').onclick = () => toast(`Signed in · ${S.plan === 'free' ? 'free preview' : PLANS[S.plan].name + ' plan'}`);
}
function appBar(app) {
  $('#bar').innerHTML = `<div class="shdr"><div class="wrap"><a class="logo" href="#${app}">zivlo<b></b><small>${app === 'studio' ? 'Studios' : 'Admin'}</small></a><span class="grow"></span>
    <span class="who">${app === 'studio' ? 'Lagoon House Pictures<i>LH</i>' : 'CEO<i>Z</i>'}</span></div></div>`;
}

/* ---------- cards ---------- */
const card = (m, o = {}) => `<a class="pc" href="#watch-${esc(m.id)}" aria-label="${esc(m.t)}">${o.badge ? `<span class="badge">${esc(o.badge)}</span>` : ''}<img src="${poster(m)}" alt="" loading="lazy"></a>${o.meta ? `<span class="pc-t">${esc(m.t)}</span><span class="pc-m">${I('star')}${m.sc || '–'} · ${esc(m.y)}</span>` : ''}`;
const cardWrap = (m, o) => o && o.meta ? `<div>${card(m, o)}</div>` : card(m, o);
const rail = (list, o = {}) => list.length ? `<div class="rail" tabindex="0">${list.map(m => cardWrap(m, o)).join('')}</div>` : `<div class="empty">Nothing here yet. Films show up once the Zivlo team approves them.</div>`;
const arrows = `<span class="arrows"><button data-d="-1" aria-label="Previous">${I('left')}</button><button data-d="1" aria-label="Next">${I('chev')}</button></span>`;
const secH = (title, more) => `<div class="sec-h"><h2>${more ? `<a href="#movies">${title}${I('chev')}</a>` : title}</h2><span class="grow"></span>${arrows}</div>`;
function wireRails(v) {
  $$('.arrows button', v).forEach(b => b.onclick = () => { const r = b.closest('.sec').querySelector('.rail,.tiles'); if (r) r.scrollBy({ left: +b.dataset.d * r.clientWidth * .8, behavior: 'smooth' }); });
  $$('.rail', v).forEach(r => r.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { r.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * r.clientWidth * .8, behavior: 'smooth' }); e.preventDefault(); } }));
}
const meta = m => `<span>${I('star')}${m.sc}</span><span class="dot"></span><span>${I('cal')}${m.y}</span><span class="dot"></span><span>${I('spark')}${esc(m.g)}</span><span class="dot"></span><span>${I('clock')}${Math.floor(m.d / 60)}h ${m.d % 60}m</span>`;
const inList = id => S.list.includes(id);
const toggleList = id => { if (inList(id)) { S.list = S.list.filter(x => x !== id); toast('Removed from My List'); } else { S.list.push(id); toast('Added to My List'); } };

/* ---------- viewer: home ---------- */
function home(v) {
  const heroes = HERO.map(byId);
  const fresh = liveCreator();
  const ng = MOVIES.filter(m => m.rg === 'ng');
  const top = [...MOVIES].sort((a, b) => b.sc - a.sc).slice(0, 10);
  const [sb, ...st] = S.sponsor.split('·');
  v.innerHTML = `
  <section class="hero" id="hero">${heroes.map((m, i) => `<div class="slide ${i ? '' : 'on'}"><img src="${backdrop(m)}" alt="">
    <div class="hcopy"><img class="hlogo" src="${IMG('logo-' + m.id + '.png')}" alt="${esc(m.t)}">
      <div class="hmeta">${meta(m)}</div>
      <div class="rank"><i>Z</i>#${i + 1} on Zivlo in Nigeria today</div>
      <p class="hdesc">${esc(m.desc)}</p>
      <div class="acts"><a class="play" href="#watch-${m.id}">${I('play')}Play</a><div class="duo glass"><button data-list="${m.id}" aria-label="My List">${I(inList(m.id) ? 'check' : 'plus')}</button><span class="sep"></span><a href="#watch-${m.id}" aria-label="Details">${I('info')}</a></div></div></div></div>`).join('')}
    <div class="dots">${heroes.map((m, i) => `<button class="${i ? '' : 'on'}" data-go="${i}" aria-label="Show ${esc(m.t)}"></button>`).join('')}</div></section>
  ${fresh[0] ? `<div class="note glass" id="note"><img src="${poster(fresh[0])}" alt=""><div><b>New on Zivlo</b><small>${esc(fresh[0].t)} is now streaming.</small></div><a class="w" href="#watch-${fresh[0].id}">${I('play')}<span>Watch</span></a><button class="x" id="nx" aria-label="Dismiss">${I('x')}</button></div>` : ''}
  <div class="wrap">
    <section class="sec">${secH('Browse by industry')}<div class="tiles">${TILES.map(([k, ab, l, g]) => `<button class="tile" data-jump="${k}"><i style="background:linear-gradient(145deg,${g});${ab === 'JP' ? 'color:#c81d25' : ''}">${ab}</i>${l}</button>`).join('')}</div></section>
    <section class="sec" id="s-top">${secH('Top 10 in Nigeria today')}<div class="rail top10">${top.map((m, i) => `<div class="t10"><span class="num">${i + 1}</span>${card(m)}</div>`).join('')}</div></section>
    <section class="sec" id="s-ng">${secH('Trending Nollywood', 1)}${rail(ng)}</section>
    <section class="sec" id="s-new">${secH('New on Zivlo', 1)}${rail(fresh, { badge: 'New' })}</section>
    <a class="spon" href="#home" id="spon"><img src="${IMG('sponsor.jpg')}" alt=""><div class="grow"><small>Sponsored</small><b>${esc(sb.trim())}</b><p>${esc(st.join('·').trim())}</p></div><span class="w">Learn more</span></a>
    <section class="sec" id="s-pick"><div class="sec-h"><h2 class="picker">Movies from&nbsp;<select id="pick" aria-label="Choose industry"><option value="us">Hollywood</option><option value="in">India</option><option value="as">Asia</option><option value="ng">Nigeria</option></select>${I('down')}</h2><span class="grow"></span>${arrows}</div><div id="pickrail">${rail(MOVIES.filter(m => m.rg === 'us'))}</div></section>
    <section class="sec" id="s-in">${secH('Bollywood & India', 1)}${rail(MOVIES.filter(m => m.rg === 'in'))}</section>
    <section class="sec" id="s-as">${secH('Asian cinema', 1)}${rail(MOVIES.filter(m => m.rg === 'as'))}</section>
    <section class="sec">${secH('Award contenders')}${rail(MOVIES.filter(m => m.sc >= 7.9), { meta: 1 })}</section>
  </div>`;
  wireRails(v);
  let cur = 0; const slides = $$('.slide', v), dots = $$('.dots button', v);
  const go = i => { cur = (i + slides.length) % slides.length; slides.forEach((s, k) => s.classList.toggle('on', k === cur)); dots.forEach((d, k) => d.classList.toggle('on', k === cur)); };
  let iv; const restart = () => { clearInterval(iv); iv = setInterval(() => go(cur + 1), 8000); }; restart();
  dots.forEach(d => d.onclick = () => { go(+d.dataset.go); restart(); });
  cleanup.push(() => clearInterval(iv));
  $$('[data-list]', v).forEach(b => b.onclick = () => { toggleList(b.dataset.list); b.innerHTML = I(inList(b.dataset.list) ? 'check' : 'plus'); });
  const note = $('#note'); if (note) { const t = setTimeout(() => note.classList.add('show'), 1400); cleanup.push(() => clearTimeout(t)); $('#nx').onclick = () => note.classList.remove('show'); }
  $('#spon').onclick = e => { e.preventDefault(); toast('Opens the sponsor’s page'); };
  $('#pick').onchange = () => { $('#pickrail').innerHTML = rail(MOVIES.filter(m => m.rg === $('#pick').value)); };
  $$('[data-jump]', v).forEach(b => b.onclick = () => { const k = b.dataset.jump; if (k === 'us') { $('#pick').value = 'us'; $('#pick').onchange(); } $('#' + { ng: 's-ng', new: 's-new', top: 's-top', in: 's-in', as: 's-as', us: 's-pick' }[k]).scrollIntoView({ behavior: 'smooth' }); });
}

/* ---------- viewer: movies + my list ---------- */
function browse(v) {
  let f = 'all';
  v.innerHTML = `<div class="wrap page"><h1>Movies</h1><p class="lede">Nollywood first, then the best of Hollywood, India and Asia, plus new films from Zivlo creators.</p>
    <input id="bq" type="search" placeholder="Search by title or genre" aria-label="Search films" style="width:100%;max-width:420px;background:rgba(255,255,255,.05);border:1px solid var(--ln);border-radius:999px;padding:12px 18px;font-size:16px;color:var(--ink);margin-bottom:16px">
    <div class="chips" id="chips">${[['all', 'All'], ['ng', 'Nollywood'], ['us', 'Hollywood'], ['in', 'India'], ['as', 'Asia'], ['new', 'New on Zivlo']].map(([k, l]) => `<button data-f="${k}" class="${k === 'all' ? 'on' : ''}">${l}</button>`).join('')}</div><div class="grid" id="g"></div></div>`;
  const draw = () => { const q = $('#bq').value.trim().toLowerCase(), fresh = liveCreator().map(m => m.id);
    const list = all().filter(m => (f === 'all' || (f === 'new' ? fresh.includes(m.id) : m.rg === f)) && (!q || (m.t + ' ' + m.g).toLowerCase().includes(q)));
    $('#g').innerHTML = list.length ? list.map(m => `<div>${card(m, { meta: 1 })}</div>`).join('') : '<p class="empty" style="grid-column:1/-1">No films match that search.</p>'; };
  $$('#chips button').forEach(b => b.onclick = () => { f = b.dataset.f; $$('#chips button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  $('#bq').oninput = draw; draw();
}
function mylist(v) {
  const list = S.list.map(byId).filter(Boolean);
  v.innerHTML = `<div class="wrap page"><h1>My List</h1><p class="lede">Films you saved to watch later.</p><div class="grid">${list.length ? list.map(m => `<div>${card(m, { meta: 1 })}</div>`).join('') : '<p class="empty" style="grid-column:1/-1">Nothing saved yet. Tap + on any film.</p>'}</div></div>`;
}

/* ---------- viewer: plans ---------- */
function plans(v) {
  const draw = () => {
    v.innerHTML = `<div class="wrap">
    <div class="plans-h"><h1>Cinema for less than a meal out</h1><p>Every plan unlocks the whole library. The only difference is how many ads you see.</p>
      <div class="seg" role="group" aria-label="Currency"><button data-c="NGN" class="${S.cur === 'NGN' ? 'on' : ''}">Naira ₦</button><button data-c="USD" class="${S.cur === 'USD' ? 'on' : ''}">US Dollar $</button></div></div>
    <div class="cards">${['starter', 'basic', 'premium'].map(p => { const Pp = PLANS[p]; return `<div class="card ${p === 'basic' ? 'hot' : ''}">${p === 'basic' ? '<span class="flag">Most popular</span>' : ''}
      <h3>${Pp.name}</h3><div class="price">${price(p, S.cur)}<small> / month</small></div><div class="who">${Pp.who}</div>
      <ul>${Pp.feats.map(f => `<li>${I('check')}${f}</li>`).join('')}</ul>
      <button class="btn ${p === 'basic' ? 'p' : ''}" data-buy="${p}">${S.plan === p ? 'Your current plan' : 'Choose ' + Pp.name}</button></div>`; }).join('')}</div>
    <div class="panel" style="max-width:1100px;margin:0 auto 16px"><h2>What you see when you press play</h2><p class="sub">Yellow is an ad. Premium never shows ads on videos.</p>
      ${[['New user', [['15s ad', 8, 'ad'], ['Free preview to 20:00', 30, 'film'], ['Choose a plan to continue', 62, 'lock']]], ['Starter', [['Intro ad', 8, 'ad'], ['Film', 42, 'film'], ['Mid-roll', 8, 'ad'], ['Film', 42, 'film']]], ['Basic', [['15s ad', 8, 'ad'], ['Film, no interruptions', 92, 'film']]], ['Premium', [['Film, no ads at all', 100, 'film']]]].map(([n, parts]) => `<div class="tl"><b>${n}</b><div class="track">${parts.map(([l, w, k]) => `<div class="${k}" style="flex:${w}">${l}</div>`).join('')}</div></div>`).join('')}</div>
    <div class="feats" style="max-width:1100px;margin:0 auto 60px">
      <div>${I('shield')}<b>Billed by your app store</b><p>Subscribe with Google Play or the App Store. Cancel anytime in your store settings.</p></div>
      <div>${I('wallet')}<b>Prices in your currency</b><p>Nigeria pays in Naira. Viewers abroad pay in US Dollars, with Basic at $3.99 a month.</p></div>
      <div>${I('spark')}<b>Starter is a welcome offer</b><p>New users get Starter for their first month, then move to Basic or Premium.</p></div></div></div>`;
    $$('[data-c]', v).forEach(b => b.onclick = () => { S.cur = b.dataset.c; draw(); });
    $$('[data-buy]', v).forEach(b => b.onclick = () => checkout(b.dataset.buy, draw));
  };
  draw();
}
const G_ICON = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path fill="#34a853" d="M3 2l11 10L3 22z"/><path fill="#fbbc04" d="M14 12l3-3 4 2.3c1 .6 1 1.8 0 2.4L17 16z"/><path fill="#ea4335" d="M3 22l11-10 3 4z"/><path fill="#4285f4" d="M3 2l14 7-3 3z"/></svg>';
const A_ICON = '<svg width="24" height="26" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M16.5 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.9-3-.8C7 7.3 5.6 8.2 4.8 9.6c-1.7 2.9-.4 7.2 1.2 9.5.8 1.1 1.7 2.4 2.9 2.4 1.2-.1 1.6-.8 3-.8s1.8.8 3 .8 2-1.2 2.8-2.3c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-.9-2.5-4zM14.3 5.6c.6-.8 1.1-1.8 1-2.9-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.7-1.3z"/></svg>';
function checkout(p, done) {
  const m = $('#modal'), Pp = PLANS[p];
  m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mt"><h3 id="mt">Subscribe to ${Pp.name}</h3>
    <p>${price(p, S.cur)} a month · ${Pp.ads}. Billed by your app store. Cancel anytime.</p>
    <button class="store" data-s="Google Play">${G_ICON}<span><small>Subscribe with</small><b>Google Play</b></span></button>
    <button class="store" data-s="App Store">${A_ICON}<span><small>Subscribe with</small><b>App Store</b></span></button>
    <p style="font-size:12px">Demo only. No money is charged.</p><button class="btn" id="mx">Cancel</button></div>`;
  m.hidden = false;
  const close = () => { m.hidden = true; m.innerHTML = ''; };
  $('#mx').onclick = close; m.onclick = e => { if (e.target === m) close(); };
  $$('.store', m).forEach(b => b.onclick = () => { b.innerHTML = `<span><b>Confirming with ${b.dataset.s}…</b></span>`;
    setTimeout(() => { close(); S.plan = p; $('#plan').value = p; toast(`You’re on ${Pp.name}. Enjoy the films.`); done && done(); }, 900); });
  $('.store', m).focus();
}

/* ---------- viewer: watch ---------- */
let resumeId = '';
const imgCache = {};
const loadImg = src => imgCache[src] || (imgCache[src] = Object.assign(new Image(), { src }));
const cmtHTML = c => `<div class="cmt"><span class="av">${I('user')}</span><div><b>Anonymous viewer</b><small>${esc(c.w)}</small><p>${esc(c.t)}</p></div></div>`;
function watch(v, id) {
  const m = byId(id) || MOVIES[0];
  const dur = (m.d || 100) * 60, plan = S.plan, LIMIT = 1200, MID = 2700;
  const rule = { free: ['New user', 'one 15-second ad, then 20 free minutes'], starter: ['Starter', 'intro ad, plus one mid-roll ad at 45:00'], basic: ['Basic', 'one 15-second ad, then no interruptions'], premium: ['Premium', 'no ads'] }[plan];
  const cm = (S.comments[m.id] || []).concat(COMMENTS.map(([w, t]) => ({ w, t })));
  const more = all().filter(x => x.id !== m.id && x.rg === (m.rg || 'ng')).concat(MOVIES.filter(x => x.rg !== (m.rg || 'ng'))).slice(0, 12);
  const isHero = HERO.includes(m.id);
  v.innerHTML = `<div class="theatre"><div class="bg"><img src="${backdrop(m)}" alt=""></div><div class="wrap">
    <div class="player" id="pl"><canvas id="cv"></canvas>
      <div class="ov show" id="start"><button class="bigplay" id="bp" aria-label="Play">${I('play')}</button></div>
      <div class="ov" id="adov"><span class="adtag"><i>AD</i>Palmgrove Juice</span><span class="adcount" id="adc"></span></div>
      <div class="ov" id="pw"></div>
      <div class="ctl" id="ctl"><div class="prog"><div class="tr"><u id="buf"></u><i id="pf"></i></div>${plan === 'starter' ? `<span class="mk" style="left:${MID / dur * 100}%"></span>` : ''}${plan === 'free' ? `<span class="mk" style="left:${LIMIT / dur * 100}%;background:#fff"></span>` : ''}<input type="range" id="sk" min="0" max="${dur}" value="0" step="1" aria-label="Seek"></div>
        <div class="cb"><button id="pp" aria-label="Play or pause">${I('play')}</button><button id="rw" aria-label="Back 10 seconds">${I('back')}</button><button id="ff" aria-label="Forward 10 seconds">${I('fwd')}</button><button id="vo" class="hide-s" aria-label="Volume">${I('vol')}</button><span class="tm" id="tm">0:00 / ${fmtT(dur)}</span><span class="grow"></span>
          <select id="ql" aria-label="Quality" class="hide-s"><option>Auto</option><option>1080p</option><option>720p</option><option>480p data saver</option></select><button id="fs" aria-label="Full screen">${I('full')}</button></div></div></div>
    <div class="wbody"><div>
      ${isHero ? `<img class="wlogo" src="${IMG('logo-' + m.id + '.png')}" alt="${esc(m.t)}">` : `<h1 class="wt">${esc(m.t)}</h1>`}
      <div class="hmeta">${meta(m)}</div>
      <div class="rule"><span>Your plan: <b>${rule[0]}</b>, ${rule[1]}</span><span class="grow"></span>${plan === 'free' ? '<button class="btn s" id="j1">Demo: jump to 19:50</button>' : ''}${plan === 'starter' ? '<button class="btn s" id="j2">Demo: jump to 44:50</button>' : ''}${plan !== 'premium' ? '<a class="btn s" href="#plans">See plans</a>' : ''}</div>
      <p class="d">${esc(m.desc)}</p>
      <div class="acts" style="justify-content:flex-start;margin-top:18px"><button class="btn" id="add">${I(inList(m.id) ? 'check' : 'plus')}My List</button><button class="btn" id="share">Share</button></div>
    </div>
    <section class="cmts"><h2>Comments</h2><p class="sub">Names and profiles are never shown. Everyone comments anonymously.</p>
      <form class="cform" id="cf"><textarea id="ct" rows="1" placeholder="Share what you thought, no spoilers" aria-label="Your comment"></textarea><button class="btn p">Post</button></form>
      <div id="cl">${cm.map(cmtHTML).join('')}</div></section></div>
    <section class="sec" style="max-width:1240px;margin:44px auto 0">${secH('More like this')}${rail(more)}</section></div></div>`;
  wireRails(v);
  $('#add').onclick = e => { toggleList(m.id); e.currentTarget.innerHTML = I(inList(m.id) ? 'check' : 'plus') + 'My List'; };
  $('#share').onclick = () => { const p = navigator.clipboard?.writeText(location.href); p ? p.then(() => toast('Link copied'), () => toast('Copy the address bar to share')) : toast('Copy the address bar to share'); };
  $('#cf').onsubmit = e => { e.preventDefault(); const t = $('#ct').value.trim(); if (!t) return; (S.comments[m.id] ||= []).unshift({ w: 'Just now', t }); $('#cl').insertAdjacentHTML('afterbegin', cmtHTML({ w: 'Just now', t })); $('#ct').value = ''; toast('Posted anonymously'); };

  /* player */
  const cv = $('#cv'), ctx = cv.getContext('2d'), pl = $('#pl');
  const bd = loadImg(backdrop(m)), sp = loadImg(IMG('sponsor.jpg'));
  const st = { t: 0, playing: false, phase: 'idle', adLeft: 0, adT: 0, adKind: '', midDone: false, wall: false, last: 0 };
  const hasPre = plan !== 'premium';
  const setPP = () => { $('#pp').innerHTML = I(st.playing ? 'pause' : 'play'); };
  const startAd = k => { st.phase = 'ad'; st.adKind = k; st.adLeft = 15; st.adT = 0; $('#adov').classList.add('show'); $('#ctl').classList.add('lock'); };
  const endAd = () => { st.phase = 'film'; $('#adov').classList.remove('show'); $('#ctl').classList.remove('lock'); };
  let idleT; const poke = () => { pl.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => { if (st.playing) pl.classList.add('idle'); }, 2500); };
  const play = () => { if (st.wall) return; $('#start').classList.remove('show'); if (st.phase === 'idle') { if (hasPre) startAd(plan === 'starter' ? 'intro' : 'pre'); else st.phase = 'film'; } st.playing = true; setPP(); poke(); };
  const pause = () => { st.playing = false; setPP(); pl.classList.remove('idle'); };
  const wall = () => {
    st.wall = true; pause(); st.t = LIMIT; const pw = $('#pw');
    pw.innerHTML = `<div class="pw glass"><h3>Your free 20 minutes are up</h3><p>Pick a plan to keep watching ${esc(m.t)} from where you stopped. Every plan unlocks the whole library.</p>
      <div class="mini">${['starter', 'basic', 'premium'].map(p => `<button data-buy="${p}" class="${p === 'basic' ? 'hot' : ''}"><small>${PLANS[p].name}</small><b>${price(p, S.cur)}</b><small>${PLANS[p].ads}</small></button>`).join('')}</div></div>`;
    pw.classList.add('show');
    $$('[data-buy]', pw).forEach(b => b.onclick = () => checkout(b.dataset.buy, () => { resumeId = m.id; keepScroll = true; render(); keepScroll = false; }));
  };
  const seek = t => { if (st.phase === 'ad' || st.wall) return; if (st.phase === 'idle') { st.phase = 'film'; $('#start').classList.remove('show'); } t = Math.max(0, Math.min(dur, t)); if (plan === 'free' && t >= LIMIT) { wall(); return; } st.t = t; if (t < MID) st.midDone = false; frame(); };
  const jump = t => { pl.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (st.phase === 'ad') endAd(); if (st.phase === 'idle') { st.phase = 'film'; $('#start').classList.remove('show'); } st.t = t; st.midDone = false; play(); };
  $('#bp').onclick = play;
  $('#pp').onclick = () => st.playing ? pause() : play();
  $('#rw').onclick = () => seek(st.t - 10); $('#ff').onclick = () => seek(st.t + 10);
  $('#vo').onclick = () => toast('Sound is off in this demo');
  $('#sk').oninput = e => seek(+e.target.value);
  $('#ql').onchange = e => toast('Quality set to ' + e.target.value);
  $('#fs').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : pl.requestFullscreen?.(); p?.catch?.(() => toast('Full screen is blocked here')); };
  const j1 = $('#j1'); if (j1) j1.onclick = () => jump(LIMIT - 10);
  const j2 = $('#j2'); if (j2) j2.onclick = () => jump(MID - 10);
  pl.addEventListener('pointermove', poke); cleanup.push(() => clearTimeout(idleT));

  function kb(img, w, h, t, z) { // slow pan and zoom over the still
    if (!img.complete || !img.naturalWidth) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); return; }
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * (1.1 + z * Math.sin(t / 23));
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    ctx.drawImage(img, (w - iw) / 2 + Math.sin(t / 17) * w * .025, (h - ih) / 2 + Math.cos(t / 21) * h * .02, iw, ih);
  }
  function frame() {
    const w = cv.width, h = cv.height; if (!w) return;
    if (st.phase === 'ad') {
      kb(sp, w, h, st.adT * 3, .05); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = `800 ${h * .11}px Inter, sans-serif`; ctx.fillText('Palmgrove Juice', w / 2, h * .48);
      ctx.font = `500 ${h * .042}px Inter, sans-serif`; ctx.fillText('Fresh from the farm, chilled for movie night', w / 2, h * .58);
      ctx.font = `500 ${h * .028}px Inter, sans-serif`; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillText('Sample sponsor ad', w / 2, h * .67);
      const left = Math.max(0, Math.ceil(st.adLeft));
      $('#adc').textContent = st.adKind === 'mid' ? `Film resumes in ${left}s` : plan === 'basic' ? `Film starts in ${left}s · your only ad` : `Film starts in ${left}s`;
    } else {
      kb(bd, w, h, st.t, .06);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h * .055); ctx.fillRect(0, h * .945, w, h * .055);
      const a = st.phase === 'idle' ? 0 : st.t < 9 ? Math.min(1, st.t / 1.5, (9 - st.t) / 1.5) : 0;
      if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${.5 * a})`; ctx.fillRect(0, 0, w, h); ctx.textAlign = 'center'; ctx.fillStyle = `rgba(255,255,255,${a * .75})`; ctx.font = `600 ${h * .03}px Inter, sans-serif`; ctx.fillText('ZIVLO PRESENTS', w / 2, h * .4); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.font = `800 ${h * .1}px Inter, sans-serif`; ctx.fillText(m.t, w / 2, h * .54); }
    }
    $('#tm').textContent = fmtT(st.t) + ' / ' + fmtT(dur);
    $('#pf').style.width = (st.t / dur * 100) + '%'; $('#buf').style.width = Math.min(100, (st.t + 240) / dur * 100) + '%';
    if (document.activeElement !== $('#sk')) $('#sk').value = st.t;
  }
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; frame(); };
  const ro = new ResizeObserver(size); ro.observe(cv); cleanup.push(() => ro.disconnect());
  let raf;
  const loop = now => {
    const dt = st.last ? Math.min(.1, (now - st.last) / 1000) : 0; st.last = now;
    if (st.playing) {
      if (st.phase === 'ad') { st.adLeft -= dt; st.adT += dt; if (st.adLeft <= 0) endAd(); }
      else if (st.phase === 'film') { st.t += dt; if (plan === 'free' && st.t >= LIMIT) wall(); if (plan === 'starter' && !st.midDone && st.t >= MID) { st.midDone = true; startAd('mid'); } if (st.t >= dur) { st.t = dur; pause(); } }
    }
    frame(); raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop); cleanup.push(() => cancelAnimationFrame(raf));
  if (plan !== 'free' && resumeId === m.id) { resumeId = ''; st.t = LIMIT; st.phase = 'film'; play(); }
}

/* ---------- charts ---------- */
function lineChart(svg, data, color, fmt) {
  const draw = () => {
    const w = svg.clientWidth, h = svg.clientHeight; if (!w) return;
    const pad = { l: 40, r: 10, t: 12, b: 24 }, max = Math.max(...data) * 1.1;
    const X = i => pad.l + i * (w - pad.l - pad.r) / (data.length - 1), Y = v => pad.t + (1 - v / max) * (h - pad.t - pad.b);
    const pts = data.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ');
    let grid = '';
    for (let k = 0; k <= 3; k++) { const v = max * k / 3, y = Y(v); grid += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.07)"/><text x="${pad.l - 8}" y="${y + 4}" fill="rgba(243,244,243,.45)" font-size="11" text-anchor="end">${fmt(v)}</text>`; }
    const lx = X(data.length - 1), ly = Y(data[data.length - 1]), gid = 'g' + Math.random().toString(36).slice(2, 7);
    svg.innerHTML = `<defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>${grid}
      <polygon points="${pad.l},${Y(0)} ${pts} ${lx},${Y(0)}" fill="url(#${gid})"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="${lx}" cy="${ly}" r="5" fill="${color}" stroke="#070b0a" stroke-width="2"/><text x="${pad.l}" y="${h - 4}" fill="rgba(243,244,243,.45)" font-size="11">30 days ago</text><text x="${w - pad.r}" y="${h - 4}" fill="rgba(243,244,243,.45)" font-size="11" text-anchor="end">Today</text>`;
  };
  const ro = new ResizeObserver(draw); ro.observe(svg); cleanup.push(() => ro.disconnect());
}
const series = (n, base, grow, seed) => Array.from({ length: n }, (_, i) => base * (1 + grow * i / n) * (.85 + .3 * Math.abs(Math.sin(i * 1.7 + seed))) * (i % 7 > 4 ? 1.18 : 1));
const hbars = (rows, red) => { const mx = Math.max(...rows.map(r => r[1])); return `<div class="bars">${rows.map(([l, v, lab]) => `<div class="bar"><span>${esc(l)}</span><span class="t"><i class="${red ? 'r' : ''}" style="width:${(v / mx * 100).toFixed(1)}%"></i></span><span>${lab}</span></div>`).join('')}</div>`; };
const chip = s => ({ live: '<span class="chip c-live">Live</span>', review: '<span class="chip c-review">In review</span>', rejected: '<span class="chip c-rej">Changes requested</span>', verified: '<span class="chip c-live">Verified</span>', none: '<span class="chip c-draft">Not started</span>' }[s] || '');
const mask = a => a.replace(/.(?=.{4})/g, '•');

/* ---------- creator studio ---------- */
function studio(v, r) {
  const tabs = [['studio', 'Dashboard', 'grid'], ['studio-films', 'My films', 'film'], ['studio-upload', 'Upload', 'upload'], ['studio-earnings', 'Earnings', 'wallet'], ['studio-verify', 'Verification', 'shield']];
  const inRev = S.films.filter(f => f.status === 'review').length;
  v.innerHTML = `<div class="wrap dash"><nav class="snav" aria-label="Studio">${tabs.map(([h, l, ic]) => `<a href="#${h}" class="${r === h ? 'on' : ''}">${I(ic)}${l}${h === 'studio-films' && inRev ? `<span class="cnt">${inRev}</span>` : ''}</a>`).join('')}</nav><div id="sv"></div></div>`;
  ({ 'studio-films': sFilms, 'studio-upload': sUpload, 'studio-earnings': sEarn, 'studio-verify': sVerify }[r] || sDash)($('#sv'));
}
const filmRows = () => S.films.map(f => `<tr><td><div class="tt"><img src="${poster(f)}" alt=""><span><b>${esc(f.t)}</b><small>${esc(f.g)} · ${f.y}</small></span></div></td><td>${chip(f.status)}</td><td class="n">${f.status === 'live' ? num(f.views) : '–'}</td><td class="n">${f.status === 'live' ? num(f.hours) : '–'}</td><td class="n">${f.status === 'live' ? naira(f.earn) : '–'}</td></tr>`).join('');
function sDash(el) {
  const live = S.films.filter(f => f.status === 'live');
  const sum = k => live.reduce((a, f) => a + f[k], 0);
  el.innerHTML = `<div class="ph"><h1>Good evening, Lagoon House</h1><span class="live" id="upd">Updating live</span></div>
  <div class="kpis">
    <div class="kpi"><small>Views, last 30 days</small><b id="k1">${num(sum('views'))}</b><span class="up">+12% vs last month</span></div>
    <div class="kpi"><small>Watch hours</small><b id="k2">${num(sum('hours'))}</b><span class="up">+9%</span></div>
    <div class="kpi"><small>Earnings this month</small><b id="k3">${naira(sum('earn'))}</b><span class="up">+15%</span></div>
    <div class="kpi hl"><small>Available to withdraw</small><b>${naira(S.balance)}</b><span class="up">Paid out monthly</span></div></div>
  <div class="g2"><div class="panel"><h2>Daily views are up 60% this month</h2><p class="sub">All your live films, last 30 days</p><svg class="chart" id="ch"></svg></div>
    <div class="panel"><h2>Where your audience watches</h2><p class="sub">Share of watch hours</p>${hbars([['Nigeria', 62, '62%'], ['Ghana', 11, '11%'], ['UK', 9, '9%'], ['USA', 8, '8%'], ['Kenya', 5, '5%'], ['Others', 5, '5%']])}</div></div>
  <div class="panel"><h2>How your earnings are worked out</h2><p class="sub">Calculated automatically every hour. You don’t need to send anything to Zivlo.</p>
    <div class="formula"><span>Your films’ watch minutes</span><i>÷</i><span>All watch minutes on Zivlo</span><i>×</i><span>Creator pool: 50% of net subscription revenue</span><i>+</i><span>Your share of ad revenue</span></div>
    <p class="legend">The 50% pool is an example figure for this demo.</p></div>
  <div class="panel"><h2>Your films</h2><div class="scroll"><table><thead><tr><th>Film</th><th>Status</th><th class="n">Views</th><th class="n">Watch hours</th><th class="n">Earnings</th></tr></thead><tbody id="ft">${filmRows()}</tbody></table></div></div>`;
  lineChart($('#ch'), series(30, 6200, .6, 1), '#ff3b3b', x => x >= 1000 ? Math.round(x / 1000) + 'k' : Math.round(x));
  const iv = setInterval(() => {
    live.forEach(f => { const d = Math.floor(Math.random() * 6); f.views += d; f.hours += d * .4; f.earn += d * 7.5; });
    $('#k1').textContent = num(sum('views')); $('#k2').textContent = num(sum('hours')); $('#k3').textContent = naira(sum('earn'));
    $('#ft').innerHTML = filmRows(); $('#upd').textContent = 'Updated just now';
  }, 2000);
  cleanup.push(() => clearInterval(iv));
}
function sFilms(el) {
  el.innerHTML = `<div class="ph"><h1>My films</h1><a class="btn p" href="#studio-upload">${I('upload')}Upload a film</a></div>
  <div class="panel"><p class="sub">Every film is checked by the Zivlo team before it goes public. The status changes here once they decide.</p>
  <div class="scroll"><table><thead><tr><th>Film</th><th>Status</th><th class="n">Views</th><th class="n">Earnings</th></tr></thead><tbody>
  ${S.films.map(f => `<tr><td><div class="tt"><img src="${poster(f)}" alt=""><span><b>${esc(f.t)}</b><small>${f.status === 'review' ? 'Waiting for Zivlo approval' : f.status === 'rejected' ? esc(f.note || 'See notes from the review team') : 'Public on Zivlo'}</small></span></div></td><td>${chip(f.status)}</td><td class="n">${f.status === 'live' ? num(f.views) : '–'}</td><td class="n">${f.status === 'live' ? naira(f.earn) : '–'}</td></tr>`).join('')}
  </tbody></table></div></div>`;
}
function sUpload(el) {
  if (S.kyc.id !== 'verified') { el.innerHTML = `<div class="ph"><h1>Upload a film</h1></div><div class="panel"><h2>Verify your identity first</h2><p class="sub">Before your first upload, send a photo of your passport or driver’s license.</p><a class="btn p" href="#studio-verify">Go to verification</a></div>`; return; }
  el.innerHTML = `<div class="ph"><h1>Upload a film</h1></div>
  <form class="f panel" id="uf">
    <div class="two"><label>Film title<input id="u_t" placeholder="e.g. Sunday at Ariaria"></label>
      <label>Genre<select id="u_g">${['Drama', 'Comedy', 'Romance', 'Thriller', 'Action', 'Family', 'Documentary'].map(g => `<option>${g}</option>`).join('')}</select></label></div>
    <div class="two"><label>Country of production<select id="u_c">${['Nigeria', 'Ghana', 'USA', 'India', 'South Korea', 'Other'].map(g => `<option>${g}</option>`).join('')}</select></label>
      <label>Language<input id="u_l" value="English"></label></div>
    <label>Synopsis<textarea id="u_s" rows="3" placeholder="One or two sentences, no spoilers"></textarea></label>
    <div class="two"><div class="drop"><input type="file" id="u_f" accept="video/*" aria-label="Film file">${I('upload')}<b id="u_fn">Drop your film file here</b>MP4 or MOV, up to 20 GB</div>
      <div class="drop"><input type="file" id="u_p" accept="image/*" aria-label="Poster image">${I('image')}<b id="u_pn">Poster image</b>JPG or PNG, 2:3</div></div>
    <label class="chk"><input type="checkbox" id="u_r"> I own this film or hold the rights to distribute it, and I can show proof if Zivlo asks.</label>
    <label class="chk"><input type="checkbox" id="u_a"> I agree to the Zivlo Creator Agreement, including the anti-piracy terms and revenue share.</label>
    <div class="upbar" id="u_pg" hidden><i></i></div><div class="err" id="u_e"></div>
    <div><button class="btn p" id="u_b">Submit for review</button></div></form>`;
  const fn = (i, o) => $(i).onchange = e => { const f = e.target.files[0]; if (f) $(o).textContent = f.name + ' · ' + (f.size / 1e6).toFixed(1) + ' MB'; };
  fn('#u_f', '#u_fn'); fn('#u_p', '#u_pn');
  $('#uf').onsubmit = e => {
    e.preventDefault(); const t = $('#u_t').value.trim();
    if (!t) return $('#u_e').textContent = 'Add a film title.';
    if (!$('#u_r').checked || !$('#u_a').checked) return $('#u_e').textContent = 'Confirm the rights statement and the Creator Agreement to submit.';
    $('#u_e').textContent = ''; $('#u_b').disabled = true; $('#u_pg').hidden = false;
    let p = 0; const bar = $('#u_pg i');
    const iv = setInterval(() => { p += 8 + Math.random() * 12; bar.style.width = Math.min(100, p) + '%';
      if (p >= 100) { clearInterval(iv); S.films.unshift({ id: 'u' + Date.now(), img: 'upload', t, g: $('#u_g').value, c: $('#u_c').value, y: 2026, d: 100, sc: 0, status: 'review', views: 0, hours: 0, earn: 0, desc: $('#u_s').value.trim() || 'A new film from Lagoon House Pictures.' }); toast('Uploaded. The Zivlo team will review it before it goes live.'); location.hash = 'studio-films'; } }, 180);
    cleanup.push(() => clearInterval(iv));
  };
}
function sEarn(el) {
  const unlocked = S.kyc.id === 'verified' && S.kyc.payout === 'verified';
  const months = [['Jul', 182], ['Aug', 214], ['Sep', 249], ['Oct', 301], ['Nov', 356], ['Dec', 413]], mx = 413;
  el.innerHTML = `<div class="ph"><h1>Earnings</h1><span class="live">Updated hourly</span></div>
  <div class="panel balance"><div><small style="color:var(--mu)">Available to withdraw</small><big>${naira(S.balance)}</big></div><span class="grow"></span>
    <div style="display:grid;gap:8px;justify-items:end"><button class="btn p" id="wd" ${unlocked && S.balance > 0 ? '' : 'disabled'}>Withdraw earnings</button>
    ${unlocked ? `<span class="legend">Paid to ${esc(S.kyc.bank || 'your bank')} in 1–3 business days</span>` : `<span class="lockmsg">${I('lock')}Locked until your payout details are verified</span><a class="btn s" href="#studio-verify">Finish verification</a>`}</div></div>
  <div class="g2"><div class="panel"><h2>Earnings have more than doubled since July</h2><p class="sub">Monthly earnings, thousands of Naira</p>
    <div class="vbars">${months.map(([l, v]) => `<div><span>₦${v}k</span><i style="height:${v / mx * 78}%"></i>${l}</div>`).join('')}</div></div>
    <div class="panel"><h2>This month by source</h2><p class="sub">December so far</p>${hbars([['Subscriptions', 318, '₦318k'], ['Ad revenue', 71, '₦71k'], ['Sponsored', 24, '₦24k']], true)}</div></div>
  <div class="panel"><h2>Payout history</h2><div class="scroll"><table><thead><tr><th>Month</th><th>Status</th><th class="n">Amount</th></tr></thead><tbody>
  ${S.paid.map(([m, a]) => `<tr><td>${esc(m)}</td><td><span class="chip c-live">Paid</span></td><td class="n">${naira(a)}</td></tr>`).join('')}</tbody></table></div></div>`;
  $('#wd').onclick = () => { const m = $('#modal');
    m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true"><h3>Withdraw ${naira(S.balance)}?</h3><p>To ${esc(S.kyc.bank)} · ${esc(mask(S.kyc.acct))} · ${esc(S.legal)}</p><button class="btn p" id="wy">Confirm withdrawal</button><button class="btn" id="wn">Cancel</button></div>`;
    m.hidden = false; $('#wn').onclick = () => { m.hidden = true; };
    $('#wy').onclick = () => { S.paid.unshift(['Dec 2026', S.balance]); S.balance = 0; m.hidden = true; toast('Withdrawal requested. It arrives in 1–3 business days.'); sEarn(el); }; };
}
function sVerify(el) {
  const k = S.kyc;
  el.innerHTML = `<div class="ph"><h1>Verification</h1></div>
  <p style="color:var(--mu);margin:-10px 0 18px">Two quick steps. The Zivlo team checks them by hand, usually within a day. No selfie or fingerprint needed.</p>
  <div class="steps">
    <div class="step ${k.id === 'verified' ? 'done' : ''}"><span class="num">${k.id === 'verified' ? I('check') : '1'}</span><div><h3>Identity, needed before uploading</h3><p>A clear photo of your passport or driver’s license.</p>
      ${k.id === 'verified' ? `<p style="color:var(--ink);margin:0">Verified legal name: <b>${esc(S.legal)}</b> · International passport</p>` : `<form class="f" id="idf"><label>Document<select id="v_d"><option>International passport</option><option>Driver’s license</option></select></label><div class="drop"><input type="file" id="v_f" accept="image/*" aria-label="ID photo">${I('image')}<b>Photo of your ID</b>JPG or PNG</div><div><button class="btn p">Send for review</button></div></form>`}</div>${chip(k.id)}</div>
    <div class="step ${k.payout === 'verified' ? 'done' : ''}"><span class="num">${k.payout === 'verified' ? I('check') : '2'}</span><div><h3>Payout account, needed before your first withdrawal</h3><p>The account name must match your verified legal name, ${esc(S.legal)}.</p>
      ${k.payout === 'none' ? `<form class="f" id="pf"><div class="two"><label>Bank<select id="p_b">${['Access Bank', 'GTBank', 'First Bank', 'UBA', 'Zenith Bank', 'Opay', 'Moniepoint'].map(b => `<option>${b}</option>`).join('')}</select></label>
        <label>Account number<input id="p_n" inputmode="numeric" maxlength="10" placeholder="10 digits"></label></div>
        <div class="two"><label>Account name<input id="p_a" placeholder="As shown by your bank"></label><label>Tax ID (TIN)<input id="p_t" placeholder="e.g. 12345678-0001"></label></div>
        <div class="err" id="p_e"></div><div><button class="btn p">Submit payout details</button></div></form>`
      : k.payout === 'review' ? `<p style="color:var(--ink);margin:0">${esc(k.bank)} · ${esc(mask(k.acct))} · waiting for the Zivlo finance team. <a href="#admin" style="text-decoration:underline">Approve it in Admin</a></p>`
      : `<p style="color:var(--ink);margin:0">${esc(k.bank)} · ${esc(mask(k.acct))} · matches ${esc(S.legal)}</p>`}</div>${chip(k.payout)}</div></div>`;
  const pf = $('#pf');
  if (pf) pf.onsubmit = e => { e.preventDefault();
    const n = $('#p_n').value.replace(/\D/g, ''), a = $('#p_a').value.trim(), tin = $('#p_t').value.trim();
    const norm = s => s.toLowerCase().replace(/[^a-z]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
    if (n.length !== 10) return $('#p_e').textContent = 'Account numbers have 10 digits.';
    if (norm(a) !== norm(S.legal)) return $('#p_e').textContent = `The account name must match your verified legal name, ${S.legal}.`;
    if (!tin) return $('#p_e').textContent = 'Add your tax ID.';
    Object.assign(k, { payout: 'review', bank: $('#p_b').value, acct: n, tin }); toast('Sent. The Zivlo team will check it shortly.'); sVerify(el); };
  const idf = $('#idf'); if (idf) idf.onsubmit = e => { e.preventDefault(); k.id = 'review'; toast('ID sent for review'); sVerify(el); };
}

/* ---------- admin ---------- */
function admin(v) {
  const draw = () => {
    const subs = { starter: 18400, basic: 52300, premium: 9100 };
    const gross = subs.starter * 800 + subs.basic * 1500 + subs.premium * 8000, store = gross * .15, pool = (gross - store) * .5, net = gross - store - pool;
    const filmsQ = S.films.filter(f => f.status === 'review').map(f => ({ ...f, who: 'Lagoon House Pictures' })).concat(S.others.filter(o => o.status === 'review'));
    const kycQ = S.idq.filter(k => k.status === 'review'), payQ = S.kyc.payout === 'review';
    v.innerHTML = `<div class="wrap" style="padding-top:32px;padding-bottom:60px">
    <div class="ph"><h1>${num(subs.starter + subs.basic + subs.premium)} paying subscribers, up 18% this month</h1><span class="live">Live</span></div>
    <div class="kpis">
      <div class="kpi"><small>Revenue this month (gross)</small><b>${naira(gross)}</b><span class="up">+21%</span></div>
      <div class="kpi"><small>New sign-ups today</small><b>1,842</b><span class="up">+7% vs yesterday</span></div>
      <div class="kpi"><small>Creator payouts due</small><b>${naira(pool)}</b><span class="up">Pays on 1 Jan</span></div>
      <div class="kpi hl"><small>Waiting for your review</small><b>${filmsQ.length + kycQ.length + (payQ ? 1 : 0)}</b><span class="up">Films and creators</span></div></div>
    <div class="panel"><h2>Films waiting for approval</h2><p class="sub">Nothing goes public until your team approves it. Approved films appear on the viewer homepage under “New on Zivlo”.</p>
      ${filmsQ.length ? filmsQ.map(f => `<div class="qrow"><img src="${poster(f)}" alt=""><div class="grow"><b>${esc(f.t)}</b><small>${esc(f.who)} · ${esc(f.g)} · rights statement signed</small></div>
        <button class="btn s" data-prev="1">Preview</button><button class="btn s" data-rej="${esc(f.id)}">Request changes</button><button class="btn s ok" data-ok="${esc(f.id)}">${I('check')}Approve</button></div>`).join('') : '<p class="empty">All caught up. New uploads land here.</p>'}</div>
    <div class="panel"><h2>Creators waiting for verification</h2><p class="sub">Identity: passport or driver’s license photo. Payout: the account name must match the verified name.</p>
      ${payQ ? `<div class="qrow"><span class="idcard"></span><div class="grow"><b>${esc(S.legal)} · payout account</b><small>${esc(S.kyc.bank)} · ${esc(mask(S.kyc.acct))} · name matches verified ID · TIN ${esc(S.kyc.tin)}</small></div><button class="btn s ok" data-pay="1">${I('check')}Approve payout account</button></div>` : ''}
      ${kycQ.map(k => `<div class="qrow"><span class="idcard"></span><div class="grow"><b>${esc(k.name)}</b><small>${esc(k.doc)} · ${esc(k.country)}</small></div><button class="btn s" data-krej="${k.id}">Reject</button><button class="btn s ok" data-kok="${k.id}">${I('check')}Approve</button></div>`).join('')}
      ${!payQ && !kycQ.length ? '<p class="empty">No creators waiting.</p>' : ''}</div>
    <div class="g2"><div class="panel"><h2>Sign-ups are climbing every week</h2><p class="sub">New accounts per day, last 30 days</p><svg class="chart" id="sg"></svg></div>
      <div class="panel"><h2>Subscribers by plan</h2><p class="sub">Paying accounts</p>${hbars([['Starter', subs.starter, num(subs.starter)], ['Basic', subs.basic, num(subs.basic)], ['Premium', subs.premium, num(subs.premium)]], true)}
        <h2 style="margin-top:22px">By region</h2><p class="sub">Share of subscribers</p>${hbars([['Nigeria', 71, '71%'], ['Ghana', 8, '8%'], ['UK', 7, '7%'], ['USA', 6, '6%'], ['India', 4, '4%'], ['Others', 4, '4%']])}</div></div>
    <div class="panel"><h2>Where each Naira of revenue goes</h2><p class="sub">This month, ${naira(gross)} gross</p>
      <div class="split"><div style="flex:15;background:rgba(255,255,255,.35)">Store 15%</div><div style="flex:42.5;background:#8ab4ff">Creators 42.5%</div><div style="flex:42.5;background:#fff">Zivlo 42.5%</div></div>
      <div class="skey"><span>Apple / Google fee <b>${naira(store)}</b></span><span>Creator pool <b>${naira(pool)}</b></span><span>Zivlo net <b>${naira(net)}</b></span></div>
      <div class="callout">${I('alert')}<span>Apple and Google pay out monthly, about 30 to 45 days after each month ends, not on the day people subscribe. Their fee is 15% for most subscriptions and up to 30% in some cases. The 50/50 creator split is an example.</span></div></div>
    <div class="g2"><div class="panel"><h2>Homepage sponsor</h2><p class="sub">Shown to every viewer, Premium included. Never shown on videos for Premium.</p>
      <form class="f" id="spf"><label>Banner text<input id="sp_t" value="${esc(S.sponsor)}"></label><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn p">Update banner</button><a class="btn" href="#home">View homepage</a></div></form></div>
      <div class="panel"><h2>Team roles</h2><p class="sub">Each person sees only what their role needs</p><div class="roles"><span>CEO: everything</span><span>Compliance: films and IDs</span><span>Finance: payouts and revenue</span><span>Support: comments and accounts</span></div></div></div></div>`;
    lineChart($('#sg'), series(30, 1300, .9, 3), '#8ab4ff', x => x >= 1000 ? (x / 1000).toFixed(1) + 'k' : Math.round(x));
    const find = id => S.films.find(f => f.id === id) || S.others.find(f => f.id === id);
    $$('[data-ok]', v).forEach(b => b.onclick = () => { const f = find(b.dataset.ok); f.status = 'live'; if (!f.sc) f.sc = 7.0; if (S.films.includes(f) && !f.views) { f.views = 12; f.hours = 3; f.earn = 90; } toast(`Approved. “${f.t}” is now live on the homepage.`); draw(); });
    $$('[data-rej]', v).forEach(b => b.onclick = () => { const f = find(b.dataset.rej); f.status = 'rejected'; f.note = 'Please upload proof of distribution rights.'; toast('Sent back to the creator with notes'); draw(); });
    $$('[data-prev]', v).forEach(b => b.onclick = () => toast('Opens the full film in a private review player'));
    $$('[data-kok]', v).forEach(b => b.onclick = () => { S.idq.find(k => k.id === b.dataset.kok).status = 'verified'; toast('Creator verified. They can upload now.'); draw(); });
    $$('[data-krej]', v).forEach(b => b.onclick = () => { S.idq.find(k => k.id === b.dataset.krej).status = 'rejected'; toast('Rejected. The creator is asked for a clearer photo.'); draw(); });
    const pb = $('[data-pay]'); if (pb) pb.onclick = () => { S.kyc.payout = 'verified'; toast('Payout account approved. Withdraw is now unlocked for the creator.'); draw(); };
    $('#spf').onsubmit = e => { e.preventDefault(); const t = $('#sp_t').value.trim(); if (t) { S.sponsor = t; toast('Homepage banner updated'); } };
  };
  draw();
}

/* ---------- boot ---------- */
$('#plan').onchange = e => { S.plan = e.target.value; toast('Now viewing as: ' + e.target.selectedOptions[0].text); render(); };
addEventListener('hashchange', render);
const start = d => { if (d && d.films && d.list) S = Object.assign(structuredClone(DEF), d); render(); };
hot?.ready ? hot.ready(start) : start(hot?.data);
}
