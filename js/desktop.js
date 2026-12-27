// The desktop that runs on the monitor: icons, windows, terminal, projects, song.
const $ = id => document.getElementById(id);
const OS = $('os');
const GITHUB = 'https://github.com/sudrashtijain2008-bit';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Pixel icons. b = blue, p = pink, l = pale, w = white
const INK = {b: '#1a18a8', p: '#ff8fbc', l: '#ffe3ee', w: '#fff'};
const pixels = rows => `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${
  rows.flatMap((r, y) => [...r].map((c, x) => INK[c] ? `<path fill="${INK[c]}" d="M${x} ${y}h1v1h-1z"/>` : '')).join('')}</svg>`;
const ART = {
  portfolio: ['bbbbbbbbbbbb','bppppppppppb','bpllllllllpb','bplblllblllb','bpllllllllpb','bplbllllblpb','bpllbbbbllpb','bpllllllllpb','bppppppppppb','bbbbbbbbbbbb','...bppppb...','..bbbbbbbb..'],
  code:      ['bbbbbbbbbbbb','bppppppppppb','bbbbbbbbbbbb','bwwwwwwwwwwb','bwwbwwwwbwwb','bwbwwwwwwbwb','bbwwwwwwwwbb','bwbwwwwwwbwb','bwwbwwwwbwwb','bwwwwwwwwwwb','bbbbbbbbbbbb','............'],
  github:    ['..bbb.......','..bpb..bbb..','..bbb..bpb..','...b...bbb..','...b....b...','...b....b...','...bbbbbb...','...b........','...b........','..bbb.......','..bpb.......','..bbb.......'],
  terminal:  ['bbbbbbbbbbbb','bppppppppppb','bbbbbbbbbbbb','bbbbbbbbbbbb','bbwbbbbbbbbb','bbbwbbbbbbbb','bbbbwbbbbbbb','bbbwbbbbbbbb','bbwbbwwwwbbb','bbbbbbbbbbbb','bbbbbbbbbbbb','............'],
  song:      ['...bbbbbb...','..bpppwwwb..','.bppppwwwwb.','bpppppwwwwwb','bppppbbwwwwb','bpppbllbwwwb','bpppbllbwwwb','bppppbbwwwwb','bpppppwwwwwb','.bppppwwwwb.','..bpppwwwb..','...bbbbbb...'],
  credits:   ['............','..bbb..bbb..','.bpppbbpppb.','bppwpppppppb','bpwppppppppb','bppppppppppb','.bppppppppb.','..bppppppb..','...bppppb...','....bppb....','.....bb.....','............'],
};
const APPS = [['portfolio', 'My portfolio'], ['code', 'hello.js'], ['github', 'GitHub'], ['terminal', 'Terminal'], ['song', 'Pink + White'], ['credits', 'Credits']];
const appHtml = ([id, label]) => id === 'github'
  ? `<a class="app" href="${GITHUB}" target="_blank" rel="noopener">${pixels(ART.github)}<span>${label}</span></a>`
  : `<button class="app" type="button" data-app="${id}">${pixels(ART[id])}<span>${label}</span></button>`;
$('icons').innerHTML = $('dock').innerHTML = APPS.map(appHtml).join('');

// Windows
let front = 10;
const small = () => OS.clientWidth <= 820;
const mark = () => document.querySelectorAll('.dock [data-app]').forEach(b => {
  const w = $('w-' + b.dataset.app); if (w) b.classList.toggle('open', !w.hidden);
});
function openApp(id) {
  if (id === 'song') { openApp('portfolio'); return goTo('song'); }
  const w = $('w-' + id);
  w.hidden = false; w.style.zIndex = ++front;
  if (id === 'portfolio' && $('full').classList.contains('on')) w.classList.add('max');
  if (id === 'terminal') $('line').focus({preventScroll: true});
  mark();
}
document.querySelectorAll('.win').forEach(w => {
  const bar = document.createElement('div');
  bar.className = 'title';
  bar.innerHTML = `<b>${w.dataset.title}</b>
    <button type="button" data-w="max" aria-label="Resize window"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 2h10v10H2z"/></svg></button>
    <button type="button" data-w="close" aria-label="Close window"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 2l10 10M12 2L2 12"/></svg></button>`;
  w.prepend(bar);
  w.setAttribute('aria-label', w.dataset.title);
  w.addEventListener('pointerdown', () => { w.style.zIndex = ++front; });
  bar.addEventListener('click', e => {
    const k = e.target.closest('button')?.dataset.w;
    if (k === 'max') w.classList.toggle('max');
    if (k === 'close') { w.hidden = true; mark(); }
  });
  bar.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || w.classList.contains('max') || small()) return;
    const os = OS, k = os.offsetWidth / os.getBoundingClientRect().width;  // the monitor scales the desktop
    const x = w.offsetLeft - e.clientX * k, y = w.offsetTop - e.clientY * k;
    bar.setPointerCapture(e.pointerId);
    const move = m => {
      w.style.left = Math.min(Math.max(x + m.clientX * k, 80 - w.offsetWidth), os.offsetWidth - 80) + 'px';
      w.style.top = Math.min(Math.max(y + m.clientY * k, 44), os.offsetHeight - 120) + 'px';
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('lostpointercapture', () => bar.removeEventListener('pointermove', move), {once: true});
  });
});
OS.addEventListener('click', e => {
  const app = e.target.closest('[data-app]'), go = e.target.closest('[data-go]');
  if (app) openApp(app.dataset.app);
  if (go) goTo(go.dataset.go);
});
mark();

// Portfolio window: one scrolling page
const page = $('page');
function goTo(id) {
  page.scrollTo({top: id === 'home' ? 0 : $(id).offsetTop - page.querySelector('header').offsetHeight, behavior: still ? 'auto' : 'smooth'});
}
const spy = () => {
  const at = page.scrollTop + page.clientHeight * .45, end = page.scrollTop + page.clientHeight > page.scrollHeight - 8;
  const now = end ? 'song' : ['song', 'projects', 'home'].find(id => $(id).offsetTop <= at) || 'home';
  page.querySelectorAll('nav [data-go]').forEach(b => b.toggleAttribute('aria-current', b.dataset.go === now));
  if (document.body.dataset.stage === 'monitor' && $('song').offsetTop < page.scrollTop + page.clientHeight + 200) loadSong();
};
page.addEventListener('scroll', spy, {passive: true}); spy();

// Song: the player loads when someone gets near it
let songLoaded = false;
function loadSong() {
  if (songLoaded) return;
  songLoaded = true;
  const f = document.createElement('iframe');
  f.title = 'Pink + White by Frank Ocean on Spotify';
  f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  f.src = 'https://open.spotify.com/embed/track/3xKsf9qdS1CyvXSMEid6g8';
  $('player').prepend(f);
}
// If the host page blocks the player, the plain link stays.
document.addEventListener('securitypolicyviolation', e => {
  if (e.blockedURI.includes('spotify')) document.querySelector('#player iframe')?.remove();
});

// Projects: public repositories, listed as soon as there are any
let repos = [];
(async () => {
  try {
    const r = await fetch('https://api.github.com/users/sudrashtijain2008-bit/repos?sort=updated&per_page=30');
    if (!r.ok) return;
    repos = (await r.json()).filter(x => !x.fork).slice(0, 8);
    if (repos.length) $('note').textContent = 'Recent work, straight from my GitHub.';
    for (const x of repos) {
      const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span');
      a.href = x.html_url; a.target = '_blank'; a.rel = 'noopener';
      b.textContent = x.name; s.textContent = x.description || x.language || 'View the code';
      a.append(b, s); li.append(a); $('repos').append(li);
    }
  } catch { /* offline or blocked: the GitHub link still works */ }
})();

// Terminal
const COMMANDS = {
  help: () => 'about     who this is\nprojects  list public projects\ngithub    show my GitHub address\nsong      play the song\nclear     clear the screen\nexit      step back from the desk',
  about: () => "Sudrashti Jain. You're at my desk.",
  projects: () => repos.length ? repos.map(r => r.name).join('\n') : 'Nothing listed yet. Check ' + GITHUB,
  github: () => GITHUB,
  song: () => { setTimeout(() => openApp('song'), 300); return 'Pink + White, Frank Ocean'; },
  exit: () => { setTimeout(() => $('exit').click(), 200); return 'See you.'; },
};
$('cmd').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('line').value.trim(), log = $('log'); $('line').value = '';
  if (!text) return;
  if (text.toLowerCase() === 'clear') { log.textContent = ''; return; }
  const run = Object.hasOwn(COMMANDS, text.toLowerCase()) && COMMANDS[text.toLowerCase()];
  log.textContent += `${log.textContent ? '\n' : ''}$ ${text}\n${run ? run() : `${text}: not a command. Type help for the list.`}`;
  const box = log.parentElement; box.scrollTop = box.scrollHeight;
});

// Clock
const tick = () => { $('clock').textContent = new Date().toLocaleString([], {weekday: 'short', hour: 'numeric', minute: '2-digit'}); };
tick(); setInterval(tick, 10000);

// Dithered pictures, drawn in the four sky colours
{
  const COL = [[255, 112, 173], [255, 158, 201], [255, 212, 232], [255, 255, 255]], BLUE = [26, 24, 168];
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
  };
  const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2, y * 2) * .28 + noise(x * 4, y * 4) * .15 + noise(x * 8, y * 8) * .07;
  const clouds = (x, y) => { const d = fbm(x * 3 + 4, y * 4 + 2); return d > .5 ? Math.min(1, .55 + (d - .5) * 4) : y * .5; };
  // each returns brightness 0..1, or -1 for blue; x and y are in units of the picture's height
  const PICS = {
    wall: (x, y) => clouds(x * .9 + 1.3, y),
    sky: (x, y) => Math.hypot(x - .5, y - .27) < .13 ? 1 : clouds(x + 2, y),
    flower: (x, y, w) => {
      const dx = x - w / 2, dy = y - .5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (r < .1) return .1; const edge = .27 + .15 * Math.cos(a * 5 + 1.57);
      return r < edge ? .55 + r : -1;
    },
    record: (x, y, w) => {
      const dx = x - w / 2, dy = y - .5, r = Math.hypot(dx, dy);
      if (r > .43) return .62; if (r < .03) return -1;
      if (r < .15) return dx < 0 ? .1 : 1;
      return Math.abs(Math.sin(Math.atan2(dy, dx) - .7)) < .16 ? .4 : -1;
    },
    sunset: (x, y, w) => {
      const sea = .62;
      if (y > sea) return Math.sin(y * 95) > .1 && Math.abs(x - w / 2) < .18 + (y - sea) * 1.2 ? 1 : .12 + (y - sea) * .5;
      return Math.hypot(x - w / 2, y - sea) < .38 ? 1 : .25 + y * .55;
    },
  };
  const paint = (c, f) => {
    const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), w = c.width / c.height;
    for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) {
      const v = f(x / c.height, y / c.height, w);
      const k = v < 0 ? BLUE : COL[Math.max(0, Math.min(3, Math.floor(v * 3 + (B[(y & 3) * 4 + (x & 3)] + .5) / 16)))];
      im.data.set([...k, 255], i);
    }
    g.putImageData(im, 0, 0);
  };
  document.querySelectorAll('[data-art]').forEach(c => paint(c, PICS[c.dataset.art]));
  const small = document.createElement('canvas'); small.width = 300; small.height = 225; paint(small, PICS.wall);
  const wall = document.createElement('canvas'); wall.width = 1200; wall.height = 900;
  const g = wall.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, 1200, 900);
  OS.style.backgroundImage = `url(${wall.toDataURL()})`;
}
