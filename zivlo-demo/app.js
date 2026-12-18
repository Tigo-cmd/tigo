{
/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
const num = n => Math.round(n).toLocaleString('en-US');
const fmtT = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
let toastT;
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); };

/* ---------- sample content (fictional) ---------- */
const M = (id, t, r, c, g, y, d, h, a, desc) => ({ id, t, r, c, g, y, d, h, a, desc });
const MOVIES = [
  M('eko-nights', 'Eko Nights', 'ng', 'Nigeria', 'Crime drama', 2026, 112, 18, 1, 'A ride-hailing driver in Lagos takes one fare too many and is pulled into a night that could make or end her.'),
  M('harmattan', 'Harmattan', 'ng', 'Nigeria', 'Romance', 2026, 98, 32, 0, 'Two strangers stranded in Kano by a dust storm find out their families have history.'),
  M('owambe-season', 'Owambe Season', 'ng', 'Nigeria', 'Comedy', 2025, 104, 330, 2, 'A wedding planner juggles four parties in one weekend and one ex who keeps showing up.'),
  M('ferryman', 'The Ferryman of Badagry', 'ng', 'Nigeria', 'Historical', 2025, 126, 200, 4, 'An old boatman carries one last secret across the lagoon.'),
  M('onitsha-gold', 'Onitsha Gold', 'ng', 'Nigeria', 'Thriller', 2026, 109, 45, 3, 'A market trader stumbles on a ledger that half the city wants buried.'),
  M('last-bus-enugu', 'Last Bus to Enugu', 'ng', 'Nigeria', 'Drama', 2024, 95, 12, 1, 'Strangers on an overnight bus each carry a reason to get home before morning.'),
  M('kings-of-awka', 'Kings of Awka', 'ng', 'Nigeria', 'Family', 2026, 118, 280, 0, 'Three brothers fight over a family business their late father never trusted them with.'),
  M('glass-highway', 'Glass Highway', 'us', 'USA', 'Action', 2026, 121, 210, 2, 'A courier crosses three states with a package she must not open.'),
  M('northbound', 'Northbound', 'us', 'USA', 'Adventure', 2025, 107, 190, 0, 'A father and daughter drive to Alaska to scatter a promise.'),
  M('copper-sky', 'Copper Sky', 'us', 'USA', 'Sci-fi', 2026, 132, 25, 3, 'Miners on a desert colony stop receiving orders from Earth.'),
  M('midnight-index', 'Midnight Index', 'us', 'USA', 'Mystery', 2024, 101, 240, 1, 'A librarian finds coded notes in books returned after closing.'),
  M('monsoon-letters', 'Monsoon Letters', 'in', 'India', 'Romance', 2025, 140, 300, 0, 'Letters lost for thirty years arrive at a Kerala post office in one week.'),
  M('mumbai-ledger', 'The Mumbai Ledger', 'in', 'India', 'Thriller', 2026, 128, 350, 1, 'An accountant becomes the only witness to a fraud worth a fortune.'),
  M('saffron-road', 'Saffron Road', 'in', 'India', 'Drama', 2024, 135, 28, 2, 'A cook walks across Rajasthan to win back her family restaurant.'),
  M('seoul-afterglow', 'Seoul Afterglow', 'as', 'South Korea', 'Drama', 2026, 116, 260, 1, 'A retired idol coaches a band of night-shift workers.'),
  M('tokyo-lanterns', 'Tokyo Lanterns', 'as', 'Japan', 'Fantasy', 2025, 99, 10, 3, 'Every lantern a girl lights shows her a day she has not lived yet.'),
  M('red-junk', 'Red Junk', 'as', 'Hong Kong', 'Action', 2024, 103, 0, 2, 'A smuggler’s boat becomes the last ferry out of a typhoon.'),
];
const ROWS = [['ng', 'Nollywood', 'Made in Nigeria'], ['us', 'Hollywood', 'USA'], ['in', 'India', 'Bollywood and beyond'], ['as', 'Asia', 'Korea, Japan, Hong Kong']];
const liveCreator = () => S.films.concat(S.others).filter(f => f.status === 'live').map(f => ({ c: 'Nigeria', y: 2026, d: 100, desc: 'New film on Zivlo.', ...f }));
const byId = id => MOVIES.find(m => m.id === id) || liveCreator().find(f => f.id === id);

const PLANS = {
  starter: { name: 'Starter', ngn: 800, usd: 1.99, who: 'New users, first month only', ads: 'Intro ad plus a mid-roll ad', feats: ['Unlimited films and series', 'Intro ad before each film', 'One mid-roll ad halfway through', 'HD 720p'], no: [] },
  basic: { name: 'Basic', ngn: 1500, usd: 3.99, who: 'Everyone', ads: 'One 15-second ad before the film', feats: ['Unlimited films and series', 'One 15-second ad before the film', 'No ads once the film starts', 'Full HD 1080p'], no: [] },
  premium: { name: 'Premium', ngn: 8000, usd: 7.99, who: 'Everyone', ads: 'No ads', feats: ['Unlimited films and series', 'No ads on any video, ever', 'Full HD 1080p', 'Watch on 2 screens at once'], no: [] },
};
const price = (p, cur) => cur === 'USD' ? '$' + PLANS[p].usd.toFixed(2) : naira(PLANS[p].ngn);

/* ---------- state ---------- */
const COMMENTS = [
  ['2 hours ago', 'That ending at Third Mainland Bridge got me. Best Nollywood thriller this year.'],
  ['5 hours ago', 'Picture quality is clean even on my data. Who did the music?'],
  ['Yesterday', 'Watched it twice. The lead actress deserves awards.'],
];
const DEF = {
  plan: 'free', cur: 'NGN',
  sponsor: 'Palmgrove Juice · Fresh from the farm, chilled for movie night',
  kyc: { id: 'verified', payout: 'none', bank: '', acct: '', tin: '' },
  legal: 'Chinedu Okeke',
  balance: 412800, paid: [['Nov 2026', 356200], ['Oct 2026', 301450], ['Sep 2026', 248900]],
  comments: {},
  films: [
    { id: 'blood-palm-wine', t: 'Blood & Palm Wine', g: 'Drama', c: 'Nigeria', y: 2026, d: 104, h: 5, a: 4, status: 'live', views: 128400, hours: 31220, earn: 642300, desc: 'A palm wine tapper refuses to sell his family land.' },
    { id: 'mama-kitchen', t: 'Mama’s Kitchen', g: 'Comedy', c: 'Nigeria', y: 2026, d: 92, h: 22, a: 0, status: 'live', views: 86110, hours: 18940, earn: 389900, desc: 'A food blogger moves back home and finds her mother has gone viral.' },
    { id: 'aba-hustle', t: 'Aba Hustle', g: 'Drama', c: 'Nigeria', y: 2026, d: 101, h: 40, a: 1, status: 'live', views: 33800, hours: 7044, earn: 152300, desc: 'Two tailors bet everything on one export order.' },
    { id: 'river-niger', t: 'Where the River Bends', g: 'Romance', c: 'Nigeria', y: 2026, d: 97, h: 190, a: 3, status: 'review', views: 0, hours: 0, earn: 0, desc: 'A boat doctor falls for the one patient who will not get on the boat.' },
  ],
  others: [
    { id: 'o1', t: 'Calabar Carnival', who: 'Efe Studios', g: 'Musical', h: 300, a: 2, status: 'review' },
    { id: 'o2', t: 'Jos Plateau Blues', who: 'Highland Films', g: 'Drama', h: 215, a: 0, status: 'review' },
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

/* ---------- routing ---------- */
let cleanup = [];
const clean = () => { cleanup.forEach(f => { try { f(); } catch (e) {} }); cleanup = []; };
const route = () => (location.hash.slice(1) || 'home');

function render() {
  clean();
  const r = route();
  const app = r.startsWith('studio') ? 'studio' : r.startsWith('admin') ? 'admin' : 'viewer';
  document.querySelectorAll('#apps a').forEach(a => a.classList.toggle('on', a.dataset.app === app));
  $('#asplan').style.display = app === 'viewer' ? '' : 'none';
  $('#plan').value = S.plan;
  const v = $('#view');
  if (app === 'viewer') {
    bar('viewer', r);
    if (r.startsWith('watch-')) watch(v, r.slice(6));
    else if (r === 'plans') plans(v);
    else home(v);
  } else if (app === 'studio') { bar('studio', r); studio(v, r); }
  else { bar('admin', r); admin(v); }
  if (!r.startsWith('watch-')) window.scrollTo(0, 0);
}

function bar(app, r) {
  const b = $('#bar');
  if (app === 'viewer') b.innerHTML = `<div class="wrap top"><a class="logo" href="#home"><span>ziv<i>lo</i></span><small>Movies &amp; TV</small></a>
    <nav><a href="#home" class="${r === 'home' ? 'on' : ''}">Home</a><a href="#plans" class="${r === 'plans' ? 'on' : ''}">Plans</a></nav>
    <span class="grow"></span><input class="search" id="q" type="search" placeholder="Search films" aria-label="Search films"></div>`;
  else if (app === 'studio') b.innerHTML = `<div class="wrap top"><a class="logo" href="#studio"><span>ziv<i>lo</i></span><small>Studios</small></a><span class="grow"></span><span class="who">Lagoon House Pictures</span></div>`;
  else b.innerHTML = `<div class="wrap top"><a class="logo" href="#admin"><span>ziv<i>lo</i></span><small>Admin</small></a><span class="grow"></span><span class="who">Signed in as CEO</span></div>`;
  const q = $('#q');
  if (q) q.addEventListener('input', () => { if (route() !== 'home') location.hash = 'home'; filterHome(q.value); });
}

/* ---------- posters ---------- */
const poster = (m, badge) => `<a class="pst a${m.a}" href="#watch-${esc(m.id)}" style="--h:${+m.h || 0}" aria-label="${esc(m.t)}">${badge ? `<span class="badge">${esc(badge)}</span>` : ''}<span class="art"></span><span class="cap"><b>${esc(m.t)}</b><small>${esc(m.c)} · ${esc(m.y)}</small></span></a>`;

/* ---------- viewer: home ---------- */
function home(v) {
  const f = MOVIES[0];
  const fresh = liveCreator();
  v.innerHTML = `
  <section class="hero"><div class="pst a1 bgart" style="--h:${f.h}"><span class="art"></span></div>
    <div class="wrap"><div class="kicker">Featured from Nigeria</div><h1>${esc(f.t)}</h1>
      <div class="meta"><span>${f.y}</span><span>${f.g}</span><span>${fmtT(f.d * 60)}</span><span>Lagos, Nigeria</span></div>
      <p>${esc(f.desc)}</p>
      <div class="row-actions"><a class="btn p" href="#watch-${f.id}">▶ Watch now</a><button class="btn" id="mylist">+ My list</button></div></div></section>
  <div class="wrap">
    <a class="sponsor" href="#home" id="spon"><span class="s-lab">Sponsored</span><b>${esc(S.sponsor.split('·')[0])}</b><span class="grow">${esc(S.sponsor.split('·').slice(1).join('·'))}</span><span class="btn s">Learn more</span></a>
    ${shelf('trend', 'Trending in Nigeria', 'Top picks this week', MOVIES.filter(m => m.r === 'ng'), (m, i) => '#' + (i + 1))}
    ${shelf('new', 'New on Zivlo', 'Fresh from creators, approved by Zivlo', fresh, () => 'New')}
    ${ROWS.map(([r, t, n]) => shelf(r, t, n, MOVIES.filter(m => m.r === r))).join('')}
  </div>`;
  $('#mylist').onclick = () => toast('Added to My list');
  $('#spon').onclick = e => { e.preventDefault(); toast('Sponsor link opens the advertiser’s page'); };
  v.querySelectorAll('.arrows button').forEach(b => b.onclick = () => { const r = b.closest('.shelf').querySelector('.rail'); r.scrollBy({ left: (b.dataset.d === 'r' ? 1 : -1) * r.clientWidth * 0.8, behavior: 'smooth' }); });
  v.querySelectorAll('.rail').forEach(r => r.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { r.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * r.clientWidth * 0.8, behavior: 'smooth' }); e.preventDefault(); } }));
  const q = $('#q'); if (q && q.value) filterHome(q.value);
}
const shelf = (id, t, note, list, badge) => `<section class="shelf" data-id="${id}"><div class="shelf-h"><h2>${esc(t)}</h2><span class="note">${esc(note)}</span><span class="arrows"><button data-d="l" aria-label="Previous">‹</button> <button data-d="r" aria-label="Next">›</button></span></div>
  <div class="rail" tabindex="0">${list.length ? list.map((m, i) => poster(m, badge && badge(m, i))).join('') : '<div class="empty">Nothing here yet. Films appear once the Zivlo team approves them.</div>'}</div></section>`;
function filterHome(q) {
  q = q.trim().toLowerCase();
  document.querySelectorAll('.rail .pst').forEach(p => p.style.display = !q || p.getAttribute('aria-label').toLowerCase().includes(q) ? '' : 'none');
}

/* ---------- viewer: plans ---------- */
function planCards(cur) {
  return ['starter', 'basic', 'premium'].map(p => { const P = PLANS[p]; return `<div class="card ${p === 'basic' ? 'hot' : ''}">${p === 'basic' ? '<span class="flag">Most popular</span>' : ''}
    <h3>${P.name}</h3><div class="price">${price(p, cur)}<small> / month</small></div><div class="who">${P.who}</div>
    <ul>${P.feats.map(f => `<li>${f}</li>`).join('')}</ul>
    <button class="btn ${p === 'basic' ? 'p' : ''}" data-buy="${p}">${S.plan === p ? 'Your plan' : 'Choose ' + P.name}</button></div>`; }).join('');
}
function plans(v) {
  const draw = () => {
    v.innerHTML = `<div class="wrap">
    <div class="plans-h"><h1>Cinema for less than a meal out</h1><p>Every plan unlocks the full library: Nollywood first, plus Hollywood, India and Asia. The only difference is how many ads you see.</p>
      <div class="seg" role="group" aria-label="Currency"><button data-c="NGN" class="${S.cur === 'NGN' ? 'on' : ''}">Naira ₦</button><button data-c="USD" class="${S.cur === 'USD' ? 'on' : ''}">US Dollar $</button></div></div>
    <div class="cards">${planCards(S.cur)}</div>
    <section class="timeline"><h2>What you see when you press play</h2>
      ${[['New user', [['Ad 15s', 8], ['Free preview to 20:00', 30], ['Choose a plan', 62, 1]]], ['Starter', [['Intro ad', 8], ['Film', 42], ['Mid-roll', 8], ['Film', 42]]], ['Basic', [['Ad 15s', 8], ['Film, no interruptions', 92]]], ['Premium', [['Film, no ads at all', 100]]]].map(([n, parts]) => `<div class="tl"><b>${n}</b><div class="track">${parts.map(([l, w, lock]) => `<div class="${/ad|roll|Ad/.test(l) ? 'ad' : 'film'}" style="flex:${w};${lock ? 'background:#3a3d48;color:#ddd' : ''}">${l}</div>`).join('')}</div></div>`).join('')}
      <p class="legend-note">The homepage shows one sponsored banner on every plan. Videos on Premium never show ads.</p></section>
    <div class="billing">
      <div><b>Pay with Google Play or the App Store</b><p>Subscriptions are billed through your phone’s store. Cancel anytime in your store settings.</p></div>
      <div><b>Prices in your currency</b><p>Nigeria pays in Naira. Viewers abroad pay in US Dollars, with Basic at $3.99 a month.</p></div>
      <div><b>Starter is a welcome offer</b><p>New users get Starter for their first month, then choose Basic or Premium.</p></div>
    </div></div>`;
    v.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.cur = b.dataset.c; draw(); });
    v.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => checkout(b.dataset.buy, () => { draw(); }));
  };
  draw();
}

const STORE_G = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path fill="#34a853" d="M3 2l11 10L3 22z"/><path fill="#fbbc04" d="M14 12l3-3 4 2.3c1 .6 1 1.8 0 2.4L17 16z"/><path fill="#ea4335" d="M3 22l11-10 3 4z"/><path fill="#4285f4" d="M3 2l14 7-3 3z"/></svg>';
const STORE_A = '<svg width="24" height="26" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M16.5 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.9-3-.8C7 7.3 5.6 8.2 4.8 9.6c-1.7 2.9-.4 7.2 1.2 9.5.8 1.1 1.7 2.4 2.9 2.4 1.2-.1 1.6-.8 3-.8s1.8.8 3 .8 2-1.2 2.8-2.3c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-.9-2.5-4zM14.3 5.6c.6-.8 1.1-1.8 1-2.9-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.7-1.3z"/></svg>';
function checkout(p, done) {
  const m = $('#modal'), P = PLANS[p];
  m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mt"><h3 id="mt">Subscribe to ${P.name}</h3>
    <p>${price(p, S.cur)} a month · ${P.ads}. Billed by your app store, cancel anytime.</p>
    <button class="store" data-s="Google Play">${STORE_G}<span><small>Subscribe with</small><b>Google Play</b></span></button>
    <button class="store" data-s="App Store">${STORE_A}<span><small>Subscribe with</small><b>App Store</b></span></button>
    <p>Demo only: no money is charged.</p><button class="btn" id="mx">Cancel</button></div>`;
  m.hidden = false;
  const close = () => { m.hidden = true; m.innerHTML = ''; };
  $('#mx').onclick = close;
  m.onclick = e => { if (e.target === m) close(); };
  m.querySelectorAll('.store').forEach(b => b.onclick = () => {
    b.innerHTML = '<span><b>Confirming with ' + b.dataset.s + '…</b></span>';
    setTimeout(() => { close(); S.plan = p; $('#plan').value = p; toast('You’re on ' + P.name + '. Enjoy the films.'); done && done(); }, 900);
  });
  m.querySelector('.store').focus();
}

/* ---------- viewer: watch ---------- */
function watch(v, id) {
  const m = byId(id) || MOVIES[0];
  const dur = (m.d || 100) * 60, plan = S.plan;
  const rule = { free: 'New user: one 15-second ad, then 20 free minutes before choosing a plan', starter: 'Starter: intro ad, plus one mid-roll ad at 45:00', basic: 'Basic: one 15-second ad, then no interruptions', premium: 'Premium: no ads' }[plan];
  const cm = (S.comments[m.id] || []).concat(COMMENTS.map(([w, t]) => ({ w, t })));
  const more = MOVIES.filter(x => x.id !== m.id && x.r === (m.r || 'ng')).slice(0, 5);
  v.innerHTML = `<div class="wrap watch"><div>
    <div class="player" id="pl"><canvas id="cv"></canvas>
      <div class="ov show" id="start"><button class="bigplay" id="bp" aria-label="Play">▶</button></div>
      <div class="ov" id="adov"><span class="adtag">Ad</span><span class="adcount" id="adc"></span></div>
      <div class="ov" id="pw"></div>
      <div class="ctl" id="ctl"><button id="pp" aria-label="Play or pause">▶</button><span class="tm" id="tm">0:00 / ${fmtT(dur)}</span>
        <input type="range" id="sk" min="0" max="${dur}" value="0" step="1" aria-label="Seek">
        <select id="ql" aria-label="Quality"><option>Auto</option><option>1080p</option><option>720p</option><option>480p data saver</option></select>
        <button id="fs" aria-label="Full screen">⛶</button></div></div>
    <div class="adrule"><span class="pill">${rule}</span><span class="grow"></span>
      ${plan === 'free' ? '<button class="btn s" id="j1">Demo: jump to 19:50</button>' : ''}${plan === 'starter' ? '<button class="btn s" id="j2">Demo: jump to 44:50</button>' : ''}</div>
    <div class="info"><div class="kicker">${esc(m.c || 'Nigeria')} · ${esc(m.g)}</div><h1>${esc(m.t)}</h1>
      <div class="meta"><span>${esc(m.y)}</span><span>${fmtT(dur)}</span><span>HD</span></div><p>${esc(m.desc)}</p></div>
    <section class="comments"><h2>Comments</h2><p class="legend-note">Names and profiles are never shown. Everyone comments as an anonymous viewer.</p>
      <form class="cform" id="cf"><textarea id="ct" placeholder="Share what you thought, no spoilers" aria-label="Your comment"></textarea><button class="btn p">Post</button></form>
      <div id="cl">${cm.map(c => `<div class="cmt"><span class="av">◐</span><div><b>Anonymous viewer</b><small>${esc(c.w)}</small><p>${esc(c.t)}</p></div></div>`).join('')}</div></section>
  </div>
  <aside class="side"><h2>More like this</h2><div class="sidelist">${more.map(x => `<a href="#watch-${x.id}">${poster(x).replace('<a ', '<span ').replace(/<\/a>$/, '</span>')}<span><b>${esc(x.t)}</b><small>${x.c} · ${x.g}</small></span></a>`).join('')}</div></aside></div>`;

  $('#cf').onsubmit = e => {
    e.preventDefault(); const t = $('#ct').value.trim(); if (!t) return;
    (S.comments[m.id] ||= []).unshift({ w: 'Just now', t });
    $('#cl').insertAdjacentHTML('afterbegin', `<div class="cmt"><span class="av">◐</span><div><b>Anonymous viewer</b><small>Just now</small><p>${esc(t)}</p></div></div>`);
    $('#ct').value = ''; toast('Comment posted anonymously');
  };

  /* player state */
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const P = { t: 0, playing: false, phase: 'idle', adLeft: 0, midDone: false, introDone: false, wall: false, last: 0 };
  const hasPre = plan !== 'premium', LIMIT = 1200, MID = 2700;
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; frame(); };
  const ro = new ResizeObserver(size); ro.observe(cv); cleanup.push(() => ro.disconnect());

  const startAd = kind => { P.phase = 'ad'; P.adKind = kind; P.adLeft = 15; $('#adov').classList.add('show'); $('#ctl').classList.add('lock'); };
  const endAd = () => { P.phase = 'film'; $('#adov').classList.remove('show'); $('#ctl').classList.remove('lock'); };
  const play = () => {
    if (P.wall) return;
    $('#start').classList.remove('show');
    if (P.phase === 'idle') { if (hasPre) startAd('pre'); else P.phase = 'film'; }
    P.playing = true; $('#pp').textContent = '❚❚';
  };
  const pause = () => { P.playing = false; $('#pp').textContent = '▶'; };
  const wall = () => {
    P.wall = true; pause(); P.t = LIMIT;
    const pw = $('#pw');
    pw.innerHTML = `<div class="pw"><h3>Your free 20 minutes are up</h3><p>Pick a plan to keep watching ${esc(m.t)} from where you stopped. Every plan unlocks the whole library.</p>
      <div class="mini">${['starter', 'basic', 'premium'].map(p => `<button data-buy="${p}"><small>${PLANS[p].name}</small><b>${price(p, S.cur)}</b><small>${PLANS[p].ads}</small></button>`).join('')}</div></div>`;
    pw.classList.add('show');
    pw.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => checkout(b.dataset.buy, () => {
      P.wall = false; pw.classList.remove('show'); pw.innerHTML = '';
      resumeId = m.id; render(); // re-render with the new plan and resume after the preview
    }));
  };
  const seek = t => { if (P.phase === 'ad') return; if (plan === 'free' && t >= LIMIT) { wall(); return; } P.t = t; if (plan === 'starter' && t < MID) P.midDone = false; frame(); };

  $('#bp').onclick = play;
  $('#pp').onclick = () => P.playing ? pause() : play();
  $('#sk').oninput = e => seek(+e.target.value);
  $('#ql').onchange = e => toast('Quality set to ' + e.target.value);
  $('#fs').onclick = () => { const el = $('#pl'); (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.())?.catch?.(() => toast('Full screen is blocked here')); };
  const j1 = $('#j1'); if (j1) j1.onclick = () => { if (P.phase === 'idle') { P.phase = 'film'; $('#start').classList.remove('show'); } else if (P.phase === 'ad') endAd(); P.t = LIMIT - 10; play(); };
  const j2 = $('#j2'); if (j2) j2.onclick = () => { if (P.phase === 'idle') { P.phase = 'film'; $('#start').classList.remove('show'); } else if (P.phase === 'ad') endAd(); P.t = MID - 10; P.midDone = false; play(); };

  let raf;
  const loop = now => {
    const dt = P.last ? Math.min(0.1, (now - P.last) / 1000) : 0; P.last = now;
    if (P.playing) {
      if (P.phase === 'ad') { P.adLeft -= dt; P.adT = (P.adT || 0) + dt; if (P.adLeft <= 0) endAd(); }
      else if (P.phase === 'film') {
        P.t += dt;
        if (plan === 'free' && P.t >= LIMIT) wall();
        if (plan === 'starter' && !P.midDone && P.t >= MID) { P.midDone = true; startAd('mid'); }
        if (P.t >= dur) { P.t = dur; pause(); }
      }
    }
    frame(); raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  cleanup.push(() => cancelAnimationFrame(raf));

  function frame() {
    const w = cv.width, h = cv.height; if (!w) return;
    if (P.phase === 'ad') {
      drawAd(ctx, w, h, P.adT || 0);
      const left = Math.ceil(P.adLeft);
      $('#adc').textContent = P.adKind === 'mid' ? `Mid-roll ad · film resumes in ${left}s` : plan === 'basic' ? `Film starts in ${left}s · this is your only ad` : `Film starts in ${left}s`;
    } else drawFilm(ctx, w, h, P.t, m.h || 20, m.t, P.phase === 'idle');
    $('#tm').textContent = fmtT(P.t) + ' / ' + fmtT(dur);
    if (document.activeElement !== $('#sk')) $('#sk').value = P.t;
  }
  // a subscribed user coming back from the paywall resumes after the preview
  if (plan !== 'free' && resumeId === m.id) { resumeId = ''; P.t = LIMIT; P.phase = 'film'; $('#start').classList.remove('show'); play(); }
}
let resumeId = '';

/* animated stand-in "film": sunset over a lagoon city */
function drawFilm(c, w, h, t, hue, title, idle) {
  const sun = 0.5 + 0.5 * Math.sin(t / 90);
  const sky = c.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, `hsl(${hue + 220},50%,${8 + sun * 10}%)`);
  sky.addColorStop(0.6, `hsl(${hue + 10},75%,${30 + sun * 20}%)`);
  sky.addColorStop(1, `hsl(${hue + 30},95%,${55 + sun * 10}%)`);
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  const sx = w * 0.62, sy = h * (0.52 - sun * 0.14), sr = h * 0.11;
  const g = c.createRadialGradient(sx, sy, 0, sx, sy, sr * 3);
  g.addColorStop(0, `hsla(${hue + 40},100%,85%,1)`); g.addColorStop(0.3, `hsla(${hue + 30},100%,65%,.6)`); g.addColorStop(1, 'transparent');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = `hsl(${hue + 40},100%,88%)`; c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill();
  // skyline
  const base = h * 0.62; let x = 0, i = 0;
  c.fillStyle = `hsl(${hue + 230},40%,7%)`;
  while (x < w) { const bw = w * (0.03 + ((i * 37) % 7) / 140), bh = h * (0.08 + ((i * 53) % 11) / 45); c.fillRect(x, base - bh, bw + 1, bh); x += bw; i++; }
  // windows
  x = 0; i = 0;
  while (x < w) { const bw = w * (0.03 + ((i * 37) % 7) / 140), bh = h * (0.08 + ((i * 53) % 11) / 45);
    for (let yy = base - bh + h * 0.02; yy < base - h * 0.015; yy += h * 0.025) for (let xx = x + bw * 0.2; xx < x + bw * 0.8; xx += bw * 0.3) {
      if (Math.sin(i * 12.9 + xx * 0.13 + yy * 0.7 + Math.floor(t / 4)) > 0.55) { c.fillStyle = `hsla(${hue + 40},100%,75%,${0.5 + 0.4 * (1 - sun)})`; c.fillRect(xx, yy, Math.max(1, bw * 0.1), h * 0.008); } }
    x += bw; i++; }
  // water
  const wg = c.createLinearGradient(0, base, 0, h);
  wg.addColorStop(0, `hsl(${hue + 20},60%,${22 + sun * 12}%)`); wg.addColorStop(1, `hsl(${hue + 220},50%,5%)`);
  c.fillStyle = wg; c.fillRect(0, base, w, h - base);
  for (let k = 0; k < 40; k++) { const yy = base + (k / 40) ** 1.6 * (h - base), len = w * (0.02 + 0.1 * (1 - k / 40)), off = Math.sin(t * 1.3 + k * 1.7) * w * 0.02;
    c.fillStyle = `hsla(${hue + 40},100%,80%,${0.35 * (1 - k / 40)})`; c.fillRect(sx - len / 2 + off, yy, len, Math.max(1, h * 0.004)); }
  // canoe
  const cx = ((t * w * 0.012) % (w * 1.3)) - w * 0.15, cy = base + (h - base) * 0.45 + Math.sin(t * 2) * h * 0.004;
  c.fillStyle = '#050608'; c.beginPath(); c.moveTo(cx - w * 0.06, cy); c.quadraticCurveTo(cx, cy + h * 0.03, cx + w * 0.06, cy); c.closePath(); c.fill();
  c.fillRect(cx - w * 0.004, cy - h * 0.06, w * 0.008, h * 0.06);
  c.beginPath(); c.arc(cx, cy - h * 0.07, h * 0.012, 0, 7); c.fill();
  c.strokeStyle = '#050608'; c.lineWidth = Math.max(1, h * 0.004); c.beginPath(); c.moveTo(cx + w * 0.004, cy - h * 0.045); c.lineTo(cx + w * 0.04, cy + h * 0.03); c.stroke();
  // letterbox
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h * 0.06); c.fillRect(0, h * 0.94, w, h * 0.06);
  // opening titles
  const a = idle ? 1 : t < 10 ? Math.min(1, t / 1.5, (10 - t) / 1.5) : 0;
  if (a > 0) {
    c.fillStyle = `rgba(0,0,0,${0.45 * a})`; c.fillRect(0, 0, w, h);
    c.textAlign = 'center'; c.fillStyle = `rgba(255,255,255,${a * 0.8})`;
    c.font = `600 ${h * 0.035}px Inter, sans-serif`; c.fillText('ZIVLO PRESENTS', w / 2, h * 0.38);
    c.fillStyle = `rgba(255,255,255,${a})`; c.font = `900 ${h * 0.11}px Archivo, sans-serif`; c.fillText(title, w / 2, h * 0.52);
  }
}
function drawAd(c, w, h, t) {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#ff9a1f'); g.addColorStop(1, '#e8430e');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const r = h * (0.1 + (i % 3) * 0.06), x = (w * (i / 8) + t * w * 0.03 * (i % 2 ? 1 : -1) + w) % w, y = h * (0.2 + 0.6 * ((i * 37) % 10) / 10) + Math.sin(t + i) * h * 0.03;
    c.fillStyle = `rgba(255,255,255,${0.08 + (i % 3) * 0.04})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.textAlign = 'center'; c.fillStyle = '#fff';
  c.font = `900 ${h * 0.12}px Archivo, sans-serif`; c.fillText('Palmgrove Juice', w / 2, h * 0.47);
  c.font = `500 ${h * 0.045}px Inter, sans-serif`; c.fillText('Fresh from the farm, chilled for movie night', w / 2, h * 0.58);
  c.font = `600 ${h * 0.03}px Inter, sans-serif`; c.fillStyle = 'rgba(255,255,255,.8)'; c.fillText('Sample sponsor ad', w / 2, h * 0.68);
}

/* ---------- charts ---------- */
function lineChart(svg, data, color, fmt) {
  const draw = () => {
    const w = svg.clientWidth, h = svg.clientHeight; if (!w) return;
    const pad = { l: 44, r: 10, t: 12, b: 24 }, max = Math.max(...data) * 1.1, min = 0;
    const X = i => pad.l + i * (w - pad.l - pad.r) / (data.length - 1), Y = v => pad.t + (1 - (v - min) / (max - min)) * (h - pad.t - pad.b);
    const pts = data.map((v, i) => X(i) + ',' + Y(v)).join(' ');
    let grid = '';
    for (let k = 0; k <= 3; k++) { const v = max * k / 3, y = Y(v); grid += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}" stroke="#2a2e3a"/><text x="${pad.l - 8}" y="${y + 4}" fill="#a3a8b5" font-size="12" text-anchor="end">${fmt(v)}</text>`; }
    const lx = X(data.length - 1), ly = Y(data[data.length - 1]);
    svg.innerHTML = `${grid}<polygon points="${pad.l},${Y(0)} ${pts} ${lx},${Y(0)}" fill="${color}" opacity=".14"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="${lx}" cy="${ly}" r="5" fill="${color}"/><text x="${pad.l}" y="${h - 4}" fill="#a3a8b5" font-size="12">30 days ago</text><text x="${w - pad.r}" y="${h - 4}" fill="#a3a8b5" font-size="12" text-anchor="end">Today</text>`;
  };
  const ro = new ResizeObserver(draw); ro.observe(svg); cleanup.push(() => ro.disconnect());
  return draw;
}
const series = (n, base, grow, seed) => Array.from({ length: n }, (_, i) => base * (1 + grow * i / n) * (0.85 + 0.3 * Math.abs(Math.sin(i * 1.7 + seed))) * (i % 7 > 4 ? 1.18 : 1));
const hbars = (rows, red) => { const mx = Math.max(...rows.map(r => r[1])); return `<div class="bars">${rows.map(([l, v, lab]) => `<div class="bar"><span>${esc(l)}</span><span class="t"><i class="${red ? 'r' : ''}" style="width:${(v / mx * 100).toFixed(1)}%"></i></span><span>${lab}</span></div>`).join('')}</div>`; };
const chip = s => ({ live: '<span class="chip c-live">Live</span>', review: '<span class="chip c-review">In review</span>', rejected: '<span class="chip c-rej">Changes requested</span>', verified: '<span class="chip c-live">Verified</span>', none: '<span class="chip c-draft">Not started</span>' }[s] || '');

/* ---------- creator studio ---------- */
function studio(v, r) {
  const tabs = [['studio', 'Dashboard'], ['studio-films', 'My films'], ['studio-upload', 'Upload'], ['studio-earnings', 'Earnings & payouts'], ['studio-verify', 'Verification']];
  const inRev = S.films.filter(f => f.status === 'review').length;
  v.innerHTML = `<div class="wrap dash"><nav class="side-nav">${tabs.map(([h, l]) => `<a href="#${h}" class="${r === h ? 'on' : ''}">${l}${h === 'studio-films' && inRev ? `<span class="cnt">${inRev}</span>` : ''}</a>`).join('')}</nav><div id="sv"></div></div>`;
  const sv = $('#sv');
  ({ 'studio-films': sFilms, 'studio-upload': sUpload, 'studio-earnings': sEarn, 'studio-verify': sVerify }[r] || sDash)(sv);
}

function sDash(el) {
  const live = S.films.filter(f => f.status === 'live');
  const T = { views: live.reduce((a, f) => a + f.views, 0), hours: live.reduce((a, f) => a + f.hours, 0), earn: live.reduce((a, f) => a + f.earn, 0) };
  const views = series(30, 6200, 0.6, 1);
  el.innerHTML = `<div class="ph"><h1>Good evening, Lagoon House</h1><span class="live" id="upd">Updating live</span></div>
  <div class="kpis">
    <div class="kpi"><small>Views, last 30 days</small><b id="k1">${num(T.views)}</b><span class="up">+12% vs last month</span></div>
    <div class="kpi"><small>Watch hours</small><b id="k2">${num(T.hours)}</b><span class="up">+9%</span></div>
    <div class="kpi"><small>Earnings this month</small><b id="k3">${naira(T.earn)}</b><span class="up">+15%</span></div>
    <div class="kpi hl"><small>Available to withdraw</small><b>${naira(S.balance)}</b><span class="up">Paid out monthly</span></div></div>
  <div class="grid2"><div class="panel"><h2>Daily views are up 60% this month</h2><p class="sub">All your live films, last 30 days</p><svg class="chart" id="ch"></svg></div>
    <div class="panel"><h2>Where your audience watches</h2><p class="sub">Share of watch hours</p>${hbars([['Nigeria', 62, '62%'], ['Ghana', 11, '11%'], ['UK', 9, '9%'], ['USA', 8, '8%'], ['Kenya', 5, '5%'], ['Others', 5, '5%']])}</div></div>
  <div class="panel"><h2>How your earnings are worked out</h2><p class="sub">Calculated automatically every hour. You don’t need to send anything to Zivlo.</p>
    <div class="formula"><span>Your films’ watch minutes</span><i>÷</i><span>All watch minutes on Zivlo</span><i>×</i><span>Creator pool: 50% of net subscription revenue</span><i>+</i><span>Your share of ad revenue</span></div>
    <p class="legend-note">The 50% pool is an example figure for this demo.</p></div>
  <div class="panel"><h2>Your films</h2><div class="scroll"><table><thead><tr><th>Film</th><th>Status</th><th class="n">Views</th><th class="n">Watch hours</th><th class="n">Earnings</th></tr></thead>
    <tbody id="ft">${filmRows()}</tbody></table></div></div>`;
  lineChart($('#ch'), views, '#ff4d42', v => v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v));
  // live ticking numbers, simulating automatic updates
  const iv = setInterval(() => {
    live.forEach(f => { const dv = Math.floor(Math.random() * 6); f.views += dv; f.hours += dv * 0.4; f.earn += dv * 7.5; });
    const v2 = live.reduce((a, f) => a + f.views, 0), h2 = live.reduce((a, f) => a + f.hours, 0), e2 = live.reduce((a, f) => a + f.earn, 0);
    $('#k1').textContent = num(v2); $('#k2').textContent = num(h2); $('#k3').textContent = naira(e2);
    $('#ft').innerHTML = filmRows(); $('#upd').textContent = 'Updated just now';
  }, 2000);
  cleanup.push(() => clearInterval(iv));
}
const filmRows = () => S.films.map(f => `<tr><td><b>${esc(f.t)}</b></td><td>${chip(f.status)}</td><td class="n">${f.status === 'live' ? num(f.views) : '–'}</td><td class="n">${f.status === 'live' ? num(f.hours) : '–'}</td><td class="n">${f.status === 'live' ? naira(f.earn) : '–'}</td></tr>`).join('');

function sFilms(el) {
  el.innerHTML = `<div class="ph"><h1>My films</h1><a class="btn p" href="#studio-upload">+ Upload a film</a></div>
  <div class="panel"><p class="sub">Every film is checked by the Zivlo team before it goes public. You’ll see the status change here.</p>
  <div class="scroll"><table><thead><tr><th></th><th>Film</th><th>Genre</th><th>Status</th><th class="n">Views</th><th class="n">Earnings</th></tr></thead><tbody>
  ${S.films.map(f => `<tr><td style="width:56px"><div class="pst a${f.a}" style="--h:${+f.h};width:42px;border-radius:6px"><span class="art"></span></div></td><td><b>${esc(f.t)}</b><br><small style="color:var(--mu)">${f.status === 'review' ? 'Waiting for Zivlo approval' : f.status === 'rejected' ? esc(f.note || 'See notes from the review team') : 'Public on Zivlo'}</small></td><td>${esc(f.g)}</td><td>${chip(f.status)}</td><td class="n">${f.status === 'live' ? num(f.views) : '–'}</td><td class="n">${f.status === 'live' ? naira(f.earn) : '–'}</td></tr>`).join('')}
  </tbody></table></div></div>`;
}

function sUpload(el) {
  if (S.kyc.id !== 'verified') { el.innerHTML = `<div class="ph"><h1>Upload a film</h1></div><div class="panel"><h2>Verify your identity first</h2><p class="sub">Before your first upload, send a photo of your passport or driver’s license.</p><a class="btn p" href="#studio-verify">Go to verification</a></div>`; return; }
  el.innerHTML = `<div class="ph"><h1>Upload a film</h1></div>
  <form class="f panel" id="uf">
    <div class="two"><label>Film title<input id="u_t" required placeholder="e.g. Sunday at Ariaria"></label>
      <label>Genre<select id="u_g">${['Drama', 'Comedy', 'Romance', 'Thriller', 'Action', 'Family', 'Documentary'].map(g => `<option>${g}</option>`).join('')}</select></label></div>
    <div class="two"><label>Country of production<select id="u_c">${['Nigeria', 'Ghana', 'USA', 'India', 'South Korea', 'Other'].map(g => `<option>${g}</option>`).join('')}</select></label>
      <label>Language<input id="u_l" value="English"></label></div>
    <label>Synopsis<textarea id="u_s" rows="3" placeholder="One or two sentences, no spoilers"></textarea></label>
    <div class="two"><div class="drop"><input type="file" id="u_f" accept="video/*" aria-label="Film file"><b id="u_fn">Drop your film file here</b>MP4 or MOV, up to 20 GB</div>
      <div class="drop"><input type="file" id="u_p" accept="image/*" aria-label="Poster image"><b id="u_pn">Poster image</b>JPG or PNG, 2:3</div></div>
    <label class="chk"><input type="checkbox" id="u_r"> I own this film or hold the rights to distribute it, and I can show proof if Zivlo asks.</label>
    <label class="chk"><input type="checkbox" id="u_a"> I agree to the Zivlo Creator Agreement, including the anti-piracy terms and revenue share.</label>
    <div class="prog" id="u_pg" hidden><i></i></div>
    <div class="err" id="u_e"></div>
    <div><button class="btn p" id="u_b">Submit for review</button></div>
  </form>`;
  const fn = (i, o) => $(i).onchange = e => { const f = e.target.files[0]; if (f) $(o).textContent = f.name + ' · ' + (f.size / 1e6).toFixed(1) + ' MB'; };
  fn('#u_f', '#u_fn'); fn('#u_p', '#u_pn');
  $('#uf').onsubmit = e => {
    e.preventDefault();
    const t = $('#u_t').value.trim();
    if (!t) return $('#u_e').textContent = 'Add a film title.';
    if (!$('#u_r').checked || !$('#u_a').checked) return $('#u_e').textContent = 'Confirm the rights statement and the Creator Agreement to submit.';
    $('#u_e').textContent = ''; $('#u_b').disabled = true; $('#u_pg').hidden = false;
    let p = 0; const bar = $('#u_pg i');
    const iv = setInterval(() => {
      p += 8 + Math.random() * 12; bar.style.width = Math.min(100, p) + '%';
      if (p >= 100) {
        clearInterval(iv);
        S.films.unshift({ id: 'u' + Date.now(), t, g: $('#u_g').value, c: $('#u_c').value, y: 2026, d: 100, h: Math.floor(Math.random() * 360), a: Math.floor(Math.random() * 5), status: 'review', views: 0, hours: 0, earn: 0, desc: $('#u_s').value.trim() || 'New film from Lagoon House Pictures.' });
        toast('Uploaded. The Zivlo team will review it before it goes live.');
        location.hash = 'studio-films';
      }
    }, 180);
    cleanup.push(() => clearInterval(iv));
  };
}

function sEarn(el) {
  const unlocked = S.kyc.id === 'verified' && S.kyc.payout === 'verified';
  const months = [['Jul', 182], ['Aug', 214], ['Sep', 249], ['Oct', 301], ['Nov', 356], ['Dec', 413]];
  const mx = Math.max(...months.map(m => m[1]));
  el.innerHTML = `<div class="ph"><h1>Earnings & payouts</h1><span class="live">Updated hourly</span></div>
  <div class="panel balance"><div><small style="color:var(--mu)">Available to withdraw</small><br><b>${naira(S.balance)}</b></div><span class="grow"></span>
    <div style="display:grid;gap:6px;justify-items:end"><button class="btn p" id="wd" ${unlocked && S.balance > 0 ? '' : 'disabled'}>Withdraw earnings</button>
    ${unlocked ? '<span class="legend-note">Paid to ' + esc(S.kyc.bank || 'your bank') + ' in 1–3 business days</span>' : '<span class="lockmsg">Locked until your payout details are verified</span> <a class="btn s" href="#studio-verify">Finish verification</a>'}</div></div>
  <div class="grid2"><div class="panel"><h2>Earnings have doubled since July</h2><p class="sub">Monthly earnings, thousands of Naira</p>
    <div class="vbars">${months.map(([l, v]) => `<div><span>₦${v}k</span><i style="height:${v / mx * 80}%"></i>${l}</div>`).join('')}</div></div>
    <div class="panel"><h2>This month by source</h2><p class="sub">December so far</p>${hbars([['Subscriptions', 318, '₦318k'], ['Ad revenue', 71, '₦71k'], ['Sponsored', 24, '₦24k']], true)}</div></div>
  <div class="panel"><h2>Payout history</h2><div class="scroll"><table><thead><tr><th>Month</th><th>Status</th><th class="n">Amount</th></tr></thead><tbody>
  ${S.paid.map(([m, a]) => `<tr><td>${esc(m)}</td><td><span class="chip c-live">Paid</span></td><td class="n">${naira(a)}</td></tr>`).join('')}</tbody></table></div></div>`;
  const wd = $('#wd');
  wd.onclick = () => {
    const m = $('#modal');
    m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true"><h3>Withdraw ${naira(S.balance)}?</h3><p>To ${esc(S.kyc.bank)} · ${esc(S.kyc.acct.replace(/.(?=.{4})/g, '•'))} · ${esc(S.legal)}</p><button class="btn p" id="wy">Confirm withdrawal</button><button class="btn" id="wn">Cancel</button></div>`;
    m.hidden = false;
    $('#wn').onclick = () => { m.hidden = true; };
    $('#wy').onclick = () => { S.paid.unshift(['Dec 2026', S.balance]); S.balance = 0; m.hidden = true; toast('Withdrawal requested. It arrives in 1–3 business days.'); sEarn(el); };
  };
}

function sVerify(el) {
  const k = S.kyc;
  el.innerHTML = `<div class="ph"><h1>Verification</h1></div>
  <p class="sub" style="color:var(--mu);margin-top:-8px">Two quick steps. The Zivlo team checks them by hand, usually within a day. No selfie or fingerprint needed.</p>
  <div class="steps">
    <div class="step ${k.id === 'verified' ? 'done' : ''}"><span class="num">${k.id === 'verified' ? '✓' : '1'}</span><div><h3>Identity: needed before uploading</h3>
      <p>A clear photo of your passport or driver’s license.</p>
      ${k.id === 'verified' ? `<p style="color:var(--ink)">Verified legal name: <b>${esc(S.legal)}</b> · International passport</p>` : `<form class="f" id="idf"><label>Document<select id="v_d"><option>International passport</option><option>Driver’s license</option></select></label><div class="drop"><input type="file" id="v_f" accept="image/*" aria-label="ID photo"><b id="v_fn">Photo of your ID</b>JPG or PNG</div><button class="btn p">Send for review</button></form>`}</div>${chip(k.id)}</div>
    <div class="step ${k.payout === 'verified' ? 'done' : ''}"><span class="num">${k.payout === 'verified' ? '✓' : '2'}</span><div><h3>Payout account: needed before your first withdrawal</h3>
      <p>The account name must match your verified legal name, ${esc(S.legal)}.</p>
      ${k.payout === 'none' ? `<form class="f" id="pf"><div class="two"><label>Bank<select id="p_b"><option>Access Bank</option><option>GTBank</option><option>First Bank</option><option>UBA</option><option>Zenith Bank</option><option>Opay</option><option>Moniepoint</option></select></label>
        <label>Account number<input id="p_n" inputmode="numeric" maxlength="10" placeholder="10 digits"></label></div>
        <div class="two"><label>Account name<input id="p_a" placeholder="As shown by your bank"></label><label>Tax ID (TIN)<input id="p_t" placeholder="e.g. 12345678-0001"></label></div>
        <div class="err" id="p_e"></div><div><button class="btn p">Submit payout details</button></div></form>`
        : k.payout === 'review' ? `<p style="color:var(--ink)">${esc(k.bank)} · ${esc(k.acct.replace(/.(?=.{4})/g, '•'))} · waiting for the Zivlo finance team. <a href="#admin" style="text-decoration:underline">Approve it in Admin</a></p>`
        : `<p style="color:var(--ink)">${esc(k.bank)} · ${esc(k.acct.replace(/.(?=.{4})/g, '•'))} · matches ${esc(S.legal)}</p>`}</div>${chip(k.payout)}</div>
  </div>`;
  const pf = $('#pf');
  if (pf) pf.onsubmit = e => {
    e.preventDefault();
    const n = $('#p_n').value.replace(/\D/g, ''), a = $('#p_a').value.trim(), tin = $('#p_t').value.trim();
    const norm = s => s.toLowerCase().replace(/[^a-z]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
    if (n.length !== 10) return $('#p_e').textContent = 'Account numbers have 10 digits.';
    if (norm(a) !== norm(S.legal)) return $('#p_e').textContent = `The account name must match your verified legal name, ${S.legal}.`;
    if (!tin) return $('#p_e').textContent = 'Add your tax ID.';
    Object.assign(k, { payout: 'review', bank: $('#p_b').value, acct: n, tin });
    toast('Sent. The Zivlo team will check it shortly.'); sVerify(el);
  };
  const idf = $('#idf');
  if (idf) idf.onsubmit = e => { e.preventDefault(); k.id = 'review'; toast('ID sent for review'); sVerify(el); };
}

/* ---------- admin ---------- */
function admin(v) {
  const draw = () => {
    const subs = { starter: 18400, basic: 52300, premium: 9100 };
    const gross = subs.starter * 800 + subs.basic * 1500 + subs.premium * 8000;
    const store = gross * 0.15, pool = (gross - store) * 0.5, net = gross - store - pool;
    const filmsQ = S.films.filter(f => f.status === 'review').map(f => ({ ...f, who: 'Lagoon House Pictures', mine: 1 })).concat(S.others.filter(o => o.status === 'review'));
    const kycQ = S.idq.filter(k => k.status === 'review');
    const payQ = S.kyc.payout === 'review';
    const signups = series(30, 1300, 0.9, 3);
    v.innerHTML = `<div class="wrap" style="padding-top:24px;padding-bottom:40px">
    <div class="ph"><h1>${num(subs.starter + subs.basic + subs.premium)} paying subscribers, up 18% this month</h1><span class="live">Live</span></div>
    <div class="kpis">
      <div class="kpi"><small>Revenue this month (gross)</small><b>${naira(gross)}</b><span class="up">+21%</span></div>
      <div class="kpi"><small>New sign-ups today</small><b>1,842</b><span class="up">+7% vs yesterday</span></div>
      <div class="kpi"><small>Creator payouts due</small><b>${naira(pool)}</b><span class="up">Pays on 1 Jan</span></div>
      <div class="kpi hl"><small>Waiting for your review</small><b>${filmsQ.length + kycQ.length + (payQ ? 1 : 0)}</b><span class="up">Films and creators</span></div></div>
    <div class="panel" id="queue"><h2>Films waiting for approval</h2><p class="sub">Nothing goes public until your team approves it. Approved films appear on the viewer homepage under “New on Zivlo”.</p>
      ${filmsQ.length ? filmsQ.map(f => `<div class="qrow"><div class="pst a${f.a}" style="--h:${+f.h}"><span class="art"></span></div><div class="grow"><b>${esc(f.t)}</b><small>${esc(f.who)} · ${esc(f.g)} · rights statement signed</small></div>
        <button class="btn s" data-prev="${esc(f.id)}">Preview</button><button class="btn s" data-rej="${esc(f.id)}">Request changes</button><button class="btn s ok" data-ok="${esc(f.id)}">Approve</button></div>`).join('') : '<p class="empty">All caught up. New uploads land here.</p>'}</div>
    <div class="panel"><h2>Creators waiting for verification</h2><p class="sub">Identity: passport or driver’s license photo. Payout: account name must match the verified name.</p>
      ${payQ ? `<div class="qrow"><span class="idcard"></span><div class="grow"><b>${esc(S.legal)} · payout account</b><small>${esc(S.kyc.bank)} · ${esc(S.kyc.acct.replace(/.(?=.{4})/g, '•'))} · account name matches verified ID · TIN ${esc(S.kyc.tin)}</small></div><button class="btn s ok" data-pay="1">Approve payout account</button></div>` : ''}
      ${kycQ.map(k => `<div class="qrow"><span class="idcard"></span><div class="grow"><b>${esc(k.name)}</b><small>${esc(k.doc)} · ${esc(k.country)}</small></div><button class="btn s" data-krej="${k.id}">Reject</button><button class="btn s ok" data-kok="${k.id}">Approve</button></div>`).join('')}
      ${!payQ && !kycQ.length ? '<p class="empty">No creators waiting.</p>' : ''}</div>
    <div class="grid2"><div class="panel"><h2>Sign-ups are climbing every week</h2><p class="sub">New accounts per day, last 30 days</p><svg class="chart" id="sg"></svg></div>
      <div class="panel"><h2>Subscribers by plan</h2><p class="sub">Paying accounts</p>${hbars([['Starter', subs.starter, num(subs.starter)], ['Basic', subs.basic, num(subs.basic)], ['Premium', subs.premium, num(subs.premium)]], true)}
        <h2 style="margin-top:18px">By region</h2><p class="sub">Share of subscribers</p>${hbars([['Nigeria', 71, '71%'], ['Ghana', 8, '8%'], ['UK', 7, '7%'], ['USA', 6, '6%'], ['India', 4, '4%'], ['Others', 4, '4%']])}</div></div>
    <div class="panel"><h2>Where each Naira of revenue goes</h2><p class="sub">This month, ${naira(gross)} gross</p>
      <div class="split"><div style="flex:15;background:#a3a8b5">Store 15%</div><div style="flex:42.5;background:var(--blue)">Creators 42.5%</div><div style="flex:42.5;background:var(--red)">Zivlo 42.5%</div></div>
      <div class="splitkey"><span>Apple / Google fee <b>${naira(store)}</b></span><span>Creator pool <b>${naira(pool)}</b></span><span>Zivlo net <b>${naira(net)}</b></span></div>
      <p class="callout" style="margin-top:14px">Apple and Google pay out monthly, about 30 to 45 days after each month ends, not on the day users subscribe. Their fee is 15% for most subscriptions and up to 30% in some cases. The 50/50 creator split is an example.</p></div>
    <div class="grid2"><div class="panel"><h2>Homepage sponsor</h2><p class="sub">Shown to every viewer, Premium included. Not shown on videos for Premium.</p>
      <form class="f" id="spf"><label>Banner text<input id="sp_t" value="${esc(S.sponsor)}"></label><div><button class="btn p">Update banner</button> <a class="btn" href="#home">View homepage</a></div></form></div>
      <div class="panel"><h2>Team roles</h2><p class="sub">Each person sees only what their role needs</p><div class="roles"><span>CEO: everything</span><span>Compliance: films and IDs</span><span>Finance: payouts and revenue</span><span>Support: comments and accounts</span></div></div></div>
    </div>`;
    lineChart($('#sg'), signups, '#5b86ff', x => x >= 1000 ? (x / 1000).toFixed(1) + 'k' : Math.round(x));
    const find = id => S.films.find(f => f.id === id) || S.others.find(f => f.id === id);
    v.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => { const f = find(b.dataset.ok); f.status = 'live'; if (!f.views && S.films.includes(f)) { f.views = 12; f.hours = 3; f.earn = 90; } toast('Approved. “' + f.t + '” is now live on the homepage.'); draw(); });
    v.querySelectorAll('[data-rej]').forEach(b => b.onclick = () => { const f = find(b.dataset.rej); f.status = 'rejected'; f.note = 'Please upload proof of distribution rights.'; toast('Sent back to the creator with notes'); draw(); });
    v.querySelectorAll('[data-prev]').forEach(b => b.onclick = () => toast('Opens the full film in a private review player'));
    v.querySelectorAll('[data-kok]').forEach(b => b.onclick = () => { S.idq.find(k => k.id === b.dataset.kok).status = 'verified'; toast('Creator verified. They can now upload.'); draw(); });
    v.querySelectorAll('[data-krej]').forEach(b => b.onclick = () => { S.idq.find(k => k.id === b.dataset.krej).status = 'rejected'; toast('Rejected. The creator is asked for a clearer photo.'); draw(); });
    const pb = v.querySelector('[data-pay]'); if (pb) pb.onclick = () => { S.kyc.payout = 'verified'; toast('Payout account approved. Withdraw is now unlocked for the creator.'); draw(); };
    $('#spf').onsubmit = e => { e.preventDefault(); const t = $('#sp_t').value.trim(); if (t) { S.sponsor = t; toast('Homepage banner updated'); } };
  };
  draw();
}

/* ---------- boot ---------- */
$('#plan').onchange = e => { S.plan = e.target.value; toast('Now viewing as: ' + e.target.selectedOptions[0].text); render(); };
addEventListener('hashchange', render);
const start = d => { if (d && d.films) S = Object.assign(structuredClone(DEF), d); render(); };
hot?.ready ? hot.ready(start) : start(hot?.data);
}
