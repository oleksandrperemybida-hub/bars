const CONFIG = {
  // Тексты страницы и открытки. Пустая строка добавляет паузу и перенос.
  hintText: "нажми на лапу",
  noteTitle: "откриточка",
  noteText: [
    "з новим роком",
    "щастя",
    "здоров`я",
    "деняг",
    "ну і спробуй пісню на фоні до тексту вгадати",
    "там справа вгорі фотки, вдруг не помітила"
  ],
  petPhrases: ["🙄", "😵‍💫", "😛", "😊"],
  leebitPhrases: ["угадай", "шо будет", "на подарок"],
  catOwlPhrases: ["бебебе", "мандарины мои где", "йоу"],
  brand: "katialox",
  soundLabel: "Звук",
  replayLabel: "повторить сборку",
  closeLabel: "закрыть открытку",
  errorText: "не удалось прочитать картинку. Открой страницу через Live Server.",
  image: "bars.png",
  music: "music.mp3",
  maxVolume: 0.1, // от 0 до 1
  fadeInMs: 1600,
  fadeOutMs: 900,
  backText: "барсик",
  transitionMs: 1050,
  rotationSpeed: 0.17, // радианы в секунду
  maxTilt: 0.46,
  friction: 3.6,

  // Доли от полной ширины и высоты PNG, включая прозрачные поля.
  cropTop: 0.42,
  paw: { x: 0.487, y: 0.75, size: 0.27 }, // размер относительно ширины
  head: { x: 0.49, y: 0.535, rx: 0.20, ry: 0.12 },

  // Плотность рисунка и эффекты. Время в миллисекундах, расстояния в CSS-пикселях.
  glyphs: "@%#W*+=-:. ",
  columns: 126,
  maxWidth: 850,
  assemblyMs: 1800,
  hoverRadius: 62,
  push: 11,
  petDelay: 540,
  snow: ["*", "·", "❄"],
  snowArea: 5600, // площадь на одну снежинку
  snowSpeed: 24,
  petals: ["✦", "♥", "*", "+", "·", "❀"],
  colors: ["#ff88b8", "#fff", "#ffc9df"],
  burstCount: 110,
  openDelay: 630,
  typeDelay: 48,
  lineDelay: 300,

  // eсли src пустой - отображается белая заглушка-полароид.
  photos: [
    { src: "photos/1.jpg", caption: "Фотка 1" },
    { src: "photos/2.jpg", caption: "Фотка #2" },
    { src: "photos/3.jpg", caption: "Фотка #3" },
    { src: "photos/4.jpg", caption: "Фотка #4" },
    { src: "photos/5.jpg", caption: "Фотка #5" },
    { src: "photos/6.jpg", caption: "Фотка #6" },
    { src: "photos/7.jpg", caption: "Фотка #7" },
    { src: "photos/8.jpg", caption: "Фотка #8" },
    { src: "photos/9.jpg", caption: "Фотка #9" },
    { src: "photos/10.jpg", caption: "Фотка #10" },
    { src: "photos/11.jpg", caption: "Фотка #11" },
    { src: "photos/12.jpg", caption: "Фотка #12" },
    { src: "photos/13.jpg", caption: "Фотка #13" },
    { src: "photos/14.jpg", caption: "Фотка #14" },
    { src: "photos/15.jpg", caption: "Фотка #15" }
  ],
  autoScrollSpeed: 200, // скорость движения ленты влево (px/сек)
  marqueeText: "MEMORIES · 2026 · MOMENTS · ",
  galleryTitle: "moments",
  galleryLabel: "Открыть фотогалерею",
  galleryCloseLabel: "Закрыть галерею",
  gallerySubhint: "drag · scroll · click"
};

const $ = id => document.getElementById(id);
const canvas = $("scene");
const ctx = canvas.getContext("2d", { alpha: false });
const paw = $("paw");
const dialog = document.querySelector("dialog");
const source = new Image();
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const random = Math.random;
const pick = list => list[Math.floor(random() * list.length)];
const clamp = x => Math.max(0, Math.min(1, x));
const pointer = { x: -1000, y: -1000 };
let w, h, dpr, art, cells, atlas, still, silhouette, tileW, tileH, snow;
let started, last, lastPet = -Infinity, typing, busy = false, galleryOpen = false;
let effects = [];

document.title = $("brand").textContent = CONFIG.brand;
$("hint").textContent = CONFIG.hintText;
$("title").textContent = CONFIG.noteTitle;
$("backText").textContent = CONFIG.backText;
for (const [id, label] of Object.entries({
  paw: CONFIG.hintText, sound: CONFIG.soundLabel, replay: CONFIG.replayLabel, close: CONFIG.closeLabel
})) {
  $(id).setAttribute("aria-label", label);
  if (id !== "paw") $(id).title = label;
}

function layer(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}

// Каждая ячейка получает цвет из уменьшенной копии PNG.
// Ярким участкам на чёрном фоне нужны самые плотные символы.
function buildArt() {
  const top = source.height * CONFIG.cropTop;
  const ratio = (source.height - top) / source.width;
  const footerTop = document.querySelector("footer").getBoundingClientRect().top;
  // В портретной ориентации оставляем место для двух строк над ушками.
  const bottom = w < h && w < 760
    ? Math.min(footerTop, h - $("leebit").offsetWidth * 1.28 - 56)
    : footerTop;
  const margin = w < 640 && h > 540 ? 90 : h * .085;
  const width = Math.min(w * .97, (bottom - margin) / ratio, CONFIG.maxWidth);
  const height = width * ratio;
  const left = (w - width) / 2;
  const y0 = margin + (bottom - margin - height) * .55;
  art = { left, y0, width, height, full: width * source.height / source.width };
  const size = Math.max(48, width * CONFIG.paw.size);
  Object.assign(paw.style, {
    left: left + width * CONFIG.paw.x + "px",
    top: y0 + art.full * (CONFIG.paw.y - CONFIG.cropTop) + "px",
    width: size + "px", height: size + "px"
  });

  const cols = Math.min(CONFIG.columns, Math.max(60, Math.round(width / 3.5)));
  const rows = Math.round(cols * ratio / 1.49);
  const sample = layer(cols, rows).getContext("2d");
  sample.imageSmoothingQuality = "high";
  sample.drawImage(source, 0, top, source.width, source.height - top, 0, 0, cols, rows);
  const pixels = sample.getImageData(0, 0, cols, rows).data;
  // Закрываем снег только внутри силуэта, сохраняя просветы вокруг букета.
  silhouette = layer(cols, rows);
  const mask = silhouette.getContext("2d");
  mask.drawImage(sample.canvas, 0, 0);
  mask.globalCompositeOperation = "source-in";
  mask.fillRect(0, 0, cols, rows);
  tileW = Math.ceil(width / cols * dpr);
  tileH = Math.ceil(height / rows * dpr);
  atlas = layer(cols * tileW, rows * tileH);
  const ink = atlas.getContext("2d");
  ink.font = "bold " + tileW * 1.68 + "px 'Courier New',monospace";
  ink.textAlign = "center";
  ink.textBaseline = "middle";
  cells = [];
  for (let i = 0; i < cols * rows; i++) {
    const j = i * 4;
    const r = pixels[j], g = pixels[j + 1], b = pixels[j + 2], a = pixels[j + 3];
    if (a < 35) continue;
    const col = i % cols, row = Math.floor(i / cols);
    const sx = col * tileW, sy = row * tileH;
    const brightness = (.3 * r + .55 * g + .15 * b) / 255;
    const index = Math.floor((1 - brightness ** .36) * (CONFIG.glyphs.length - 1));
    ink.fillStyle = "rgb(" + [r,g,b].join(",") + ")";
    ink.globalAlpha = a / 255 * clamp((rows - row - .5) / (rows * .115));
    ink.fillText(CONFIG.glyphs[index], sx + tileW / 2, sy + tileH / 2);
    cells.push({
      sx, sy, x: left + col * width / cols, y: y0 + row * height / rows,
      dx: 0, dy: 0, vx: 0, vy: 0
    });
  }
  still = layer(canvas.width, canvas.height);
  const base = still.getContext("2d");
  for (const cell of cells) stamp(base, cell, cell.x, cell.y);
}

function stamp(target, cell, x, y) {
  target.drawImage(atlas, cell.sx, cell.sy, tileW, tileH,
    Math.round(x * dpr), Math.round(y * dpr), tileW, tileH);
}

function resize() {
  w = innerWidth;
  h = innerHeight;
  dpr = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  buildArt();
  resizeBouquet();
  scatter();
  snow = Array.from({ length: Math.max(70, w * h / CONFIG.snowArea) }, () => ({
    x: random() * w, y: random() * h, vx: 0, vy: 0, phase: random() * 6.28,
    speed: CONFIG.snowSpeed * (.35 + random()), size: Math.round(7 + random() * 12),
    char: pick(CONFIG.snow), color: random() < .24 ? "#ff9cc5" : "#eef5ff"
  }));
  for (const s of [...snow, ...sparks]) {
    s.sprite = layer(40 * dpr, 40 * dpr);
    const ink = s.sprite.getContext("2d");
    ink.scale(dpr, dpr);
    ink.font = s.size + "px monospace";
    ink.fillStyle = s.color || "#ff91c1";
    if (!s.char) {
      ink.textAlign = "center";
      ink.textBaseline = "middle";
      ink.shadowColor = ink.fillStyle;
      ink.shadowBlur = 8 * dpr;
      ink.fillText(s.glyph || "✦", 20, 20);
    } else {
      ink.fillText(s.char, 10, 26);
    }
  }
}

function scatter() {
  for (const c of cells) {
    c.fromX = random() * w;
    c.fromY = random() * h;
    c.delay = random() * .32;
  }
}

function restart() {
  if (busy) return;
  scatter();
  effects = [];
  started = performance.now();
  paw.style.visibility = reduced ? "visible" : "hidden";
}

function repel(x, y, radius) {
  const dx = x - pointer.x, dy = y - pointer.y;
  const dist = Math.hypot(dx, dy);
  return Math.max(0, 1 - dist / radius) / Math.max(1, dist);
}

let gustStart = -Infinity;
function drawSnow(t, dt) {
  const gust = Math.sin(Math.PI * clamp((t - gustStart / 1000) / 1.1));
  for (const s of snow) {
    const k = repel(s.x, s.y, 100) * dt * 600;
    s.vx = (s.vx + (s.x - pointer.x) * k) * Math.exp(-4 * dt);
    s.vy = (s.vy + (s.y - pointer.y) * k) * Math.exp(-4 * dt);
    s.x += (Math.sin(t + s.phase) * 9 + s.vx + gust * (95 + s.speed * 5)) * dt;
    s.y += (s.speed + s.vy + gust * 75 * Math.cos(s.phase + t * 5)) * dt;
    if (s.y < -12) s.y = h + 11;
    if (s.y > h + 12) { s.y = -10; s.x = random() * w; }
    if (s.x < -12) s.x = w + 11;
    if (s.x > w + 12) s.x = -11;
    ctx.globalAlpha = .52 + .26 * Math.sin(s.phase + t * 1.3);
    ctx.drawImage(s.sprite, s.x - 10, s.y - 26, 40, 40);
  }
  ctx.globalAlpha = 1;
}

function onHead() {
  const head = CONFIG.head;
  const x = (pointer.x - art.left) / art.width;
  const y = (pointer.y - art.y0) / art.full + CONFIG.cropTop;
  return ((x - head.x) / head.rx) ** 2 + ((y - head.y) / head.ry) ** 2 < 1;
}

let moving = false;
function drawArt(now, dt) {
  const progress = reduced ? 1 : clamp((now - started) / CONFIG.assemblyMs);
  ctx.save();
  ctx.globalAlpha = clamp((progress - .78) / .22);
  ctx.drawImage(silhouette, art.left, art.y0, art.width, art.height);
  ctx.globalAlpha = 1;
  ctx.resetTransform();
  if (progress < 1) {
    for (const c of cells) {
      const t = clamp((progress - c.delay) / .68);
      if (!t) continue;
      const k = (1 - t) ** 3;
      ctx.globalAlpha = Math.min(1, t * 3);
      stamp(ctx, c, c.x + (c.fromX - c.x) * k, c.y + (c.fromY - c.y) * k);
    }
    ctx.restore();
    return;
  }
  paw.style.visibility = "visible";
  ctx.translate(0, reduced ? 0 : Math.sin(now / 800) * dpr * 1.6);
  const radius = Math.min(CONFIG.hoverRadius, art.width * .15);
  const near = pointer.x > art.left - radius && pointer.x < art.left + art.width + radius &&
    pointer.y > art.y0 - radius && pointer.y < art.y0 + art.height + radius;
  if (!moving && !near) {
    ctx.drawImage(still, 0, 0);
  } else {
    moving = false;
    const glow = onHead();
    for (const c of cells) {
      const x = c.x - pointer.x, y = c.y - pointer.y;
      const k = Math.abs(x) < radius && Math.abs(y) < radius ? repel(c.x, c.y, radius) : 0;
      if (k || c.dx || c.dy) {
        const force = reduced ? 0 : k * CONFIG.push;
        c.vx += ((x * force - c.dx) * 260 - c.vx * 21) * dt;
        c.vy += ((y * force - c.dy) * 260 - c.vy * 21) * dt;
        c.dx += c.vx * dt;
        c.dy += c.vy * dt;
        if (!k && Math.abs(c.dx) + Math.abs(c.dy) + Math.abs(c.vx) + Math.abs(c.vy) < .1) {
          c.dx = c.dy = c.vx = c.vy = 0;
        } else moving = true;
      }
      stamp(ctx, c, c.x + c.dx, c.y + c.dy);
      if (glow && k) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = .85 * (1 - Math.hypot(x, y) / radius);
        stamp(ctx, c, c.x + c.dx, c.y + c.dy);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
      }
    }
  }
  ctx.restore();
}

function drawEffects(now) {
  ctx.save();
  ctx.textAlign = "center";
  effects = effects.filter(e => now - e.start < e.life);
  for (const e of effects) {
    const t = clamp((now - e.start) / e.life);
    const travel = reduced ? .15 : 1 - (1 - t) ** 3;
    ctx.globalAlpha = Math.min(1, (1 - t) * 2);
    ctx.shadowColor = ctx.fillStyle = e.color;
    ctx.shadowBlur = 10;
    ctx.font = "bold " + e.size + "px monospace";
    ctx.fillText(e.char, e.x + e.dx * travel, e.y + e.dy * travel + e.gravity * t * t);
  }
  ctx.restore();
}

function frame(now) {
  const elapsed = Math.max(0, (now - last) / 1000);
  const dt = Math.min(.033, elapsed);
  last = now;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, w + 1, h + 1);
  drawSnow(now / 1000, reduced ? 0 : dt);
  drawScene(now, dt, elapsed);
  drawEffects(now);
  requestAnimationFrame(frame);
}

// При смене направления продолжаем с текущей громкости.
const music = new Audio(CONFIG.music);
music.loop = true;
music.volume = 0;
let mutedByUser = false, fadeFrame, musicRequest = 0;
async function setMusic(enabled) {
  const request = ++musicRequest;
  cancelAnimationFrame(fadeFrame);
  $("sound").ariaPressed = String(enabled);
  if (enabled) {
    try { await music.play(); }
    catch {
      if (request === musicRequest) $("sound").ariaPressed = "false";
      return;
    }
    if (request !== musicRequest) return;
  }
  const start = performance.now(), from = music.volume;
  const target = enabled ? clamp(CONFIG.maxVolume) : 0;
  const duration = enabled ? CONFIG.fadeInMs : CONFIG.fadeOutMs;
  function fade(now) {
    const t = duration > 0 ? clamp((now - start) / duration) : 1;
    music.volume = clamp(from + (target - from) * smooth(t));
    if (t < 1) fadeFrame = requestAnimationFrame(fade);
    else if (!enabled) music.pause();
  }
  fadeFrame = requestAnimationFrame(fade);
}
$("sound").onclick = () => {
  mutedByUser = $("sound").ariaPressed === "true";
  setMusic(!mutedByUser);
};

function move(event) {
  if (!art || galleryOpen || (busy && !showFlowers)) return;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  if (showFlowers) return;
  const now = performance.now();
  if (!onHead() || now - lastPet < CONFIG.petDelay || !CONFIG.petPhrases.length ||
      (!reduced && now - started < CONFIG.assemblyMs)) return;
  lastPet = now;
  effects.push({
    x: pointer.x, y: pointer.y - 12, dx: random() * 50 - 25,
    dy: -Math.min(100, pointer.y - 36), gravity: 0, size: 21,
    start: now, life: 1450, char: pick(CONFIG.petPhrases), color: "#ffafd0"
  });
}
function leave() { pointer.x = pointer.y = -1000; }
const main = document.querySelector("main");
main.onpointermove = main.onpointerdown = move;
main.onpointerleave = main.onpointercancel = leave;
main.onpointerup = e => { if (e.pointerType !== "mouse") leave(); };
$("replay").onclick = restart;

function openNote() {
  const note = $("note");
  const content = CONFIG.noteText.join("\n");
  const letters = Array.from(content);
  note.textContent = reduced ? content : "";
  note.setAttribute("aria-label", content);
  dialog.showModal();
  let i = 0;
  function type() {
    if (i >= letters.length) return;
    const letter = letters[i++];
    note.textContent += letter;
    typing = setTimeout(type, letter === "\n" ? CONFIG.lineDelay : CONFIG.typeDelay);
  }
  if (!reduced) typing = setTimeout(type, 260);
}

paw.onclick = () => {
  if (busy || galleryOpen) return;
  busy = true;
  leave();
  const rect = paw.getBoundingClientRect();
  const start = performance.now();
  if (!mutedByUser && music.paused) setMusic(true);
  for (let i = 0; i < CONFIG.burstCount; i++) {
    const angle = random() * 2 * Math.PI;
    const distance = art.width * (.14 + random() * .49);
    effects.push({
      x: rect.left + rect.width / 2, y: rect.top + rect.height / 2,
      dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance - 45,
      gravity: reduced ? 0 : 110, start, life: 850 + random() * 700,
      char: pick(CONFIG.petals), size: 10 + random() * 17, color: pick(CONFIG.colors)
    });
  }
  setTimeout(openNote, reduced ? 0 : CONFIG.openDelay);
};
$("close").onclick = () => dialog.close();
dialog.onclose = () => {
  clearTimeout(typing);
  switchScene(true);
};

function failed() {
  $("hint").textContent = CONFIG.errorText;
  paw.hidden = true;
  $("replay").disabled = true;
}
paw.style.visibility = "hidden";
source.onerror = failed;
source.onload = () => {
  try { resize(); }
  catch (error) { console.error(error); failed(); return; }
  window.addEventListener("resize", resize);
  restart();
  last = started;
  requestAnimationFrame(frame);
};

// Модель в координатах букета. Y направлена вверх, Z — к зрителю.
const TAU = Math.PI * 2;
const SHADES = 10;
const BOUQUET_INTRO_END = 3.2;
const smooth = t => t * t * (3 - 2 * t);
const power3Out = t => 1 - (1 - t) ** 3;
const stepProgress = (time, start, duration) => clamp((time - start) / duration);

const palette = [
  // 0..4: нежно-розовые лилии (бело-розовая кайма -> нежно-розовое тело -> жилка -> тёмно-розовые крапинки)
  ["@", "#fff4f9"], ["%", "#ffc2dc"], ["#", "#f788b7"], ["*", "#df4d8b"], ["+", "#8f194b"],
  // 5..7: белые лилии (чистый белый -> слоновая кость -> мягкая жемчужная тень в чаше)
  ["@", "#ffffff"], ["%", "#f6f3ea"], ["#", "#d8dcd3"],
  // 8..11: салатово-кремовое основание чаши, светлые тычинки и коричнево-оранжевые пыльники
  ["%", "#d9f0a3"], ["/", "#e6f2c2"], ["@", "#c95b1e"], ["#", "#8c3712"],
  // 12..14: зелёные стебли и длинные узкие листья лилии
  ["+", "#346e4e"], ["#", "#63ad6e"], ["/", "#a8db7d"],
  // 15..17: аккуратный тёплый золотисто-бежевый ASCII-бантик
  ["@", "#fff1cf"], ["%", "#e4be82"], ["#", "#a47a43"]
];

// Параметры 9 пышных цветущих лилий (1 верхняя + 4 верхнее кольцо + 4 нижнее кольцо в шахматном порядке)
// и 3 вытянутых нераскрывшихся верхних бутонов — плотный купол без прорастаний сквозь лепестки.
const BOUQUET_FLOWERS = [
  // 0: Центральная верхняя нежно-розовая лилия (начинает волну распускания)
  {
    angle: -0.14, radius: 0.03, height: 0.62, elevation: 1.05, size: 0.40,
    white: false, isBud: false, twist: 0.24, swayPhase: 0.2,
    stemStart: 0.00, stemDur: 0.54,
    budStart: 0.48, budDur: 0.34,
    bloomStart: 0.96, bloomDur: 0.94
  },
  // 1..4: Верхнее кольцо (45°, 135°, 225°, 315°) — 4 белые лилии
  {
    angle: 1 * TAU / 8, radius: 0.43, height: 0.39, elevation: 0.56, size: 0.395,
    white: true, isBud: false, twist: 0.18, swayPhase: 1.1,
    stemStart: 0.03, stemDur: 0.57,
    budStart: 0.54, budDur: 0.35,
    bloomStart: 1.06, bloomDur: 0.96
  },
  {
    angle: 7 * TAU / 8, radius: 0.43, height: 0.39, elevation: 0.56, size: 0.395,
    white: true, isBud: false, twist: 0.52, swayPhase: 2.2,
    stemStart: 0.05, stemDur: 0.58,
    budStart: 0.59, budDur: 0.35,
    bloomStart: 1.14, bloomDur: 0.96
  },
  {
    angle: 3 * TAU / 8, radius: 0.43, height: 0.39, elevation: 0.56, size: 0.395,
    white: true, isBud: false, twist: 0.86, swayPhase: 3.3,
    stemStart: 0.08, stemDur: 0.59,
    budStart: 0.64, budDur: 0.35,
    bloomStart: 1.22, bloomDur: 0.96
  },
  {
    angle: 5 * TAU / 8, radius: 0.43, height: 0.39, elevation: 0.56, size: 0.395,
    white: true, isBud: false, twist: 1.20, swayPhase: 4.4,
    stemStart: 0.10, stemDur: 0.60,
    budStart: 0.69, budDur: 0.35,
    bloomStart: 1.30, bloomDur: 0.96
  },
  // 5..8: Нижнее кольцо (0°, 90°, 180°, 270°) — 4 нежно-розовые лилии
  {
    angle: 0 * TAU / 4, radius: 0.47, height: 0.08, elevation: 0.18, size: 0.41,
    white: false, isBud: false, twist: 0.35, swayPhase: 5.1,
    stemStart: 0.11, stemDur: 0.61,
    budStart: 0.72, budDur: 0.36,
    bloomStart: 1.36, bloomDur: 0.98
  },
  {
    angle: 1 * TAU / 4, radius: 0.47, height: 0.08, elevation: 0.18, size: 0.41,
    white: false, isBud: false, twist: 0.78, swayPhase: 0.7,
    stemStart: 0.13, stemDur: 0.62,
    budStart: 0.76, budDur: 0.36,
    bloomStart: 1.43, bloomDur: 0.98
  },
  {
    angle: 3 * TAU / 4, radius: 0.47, height: 0.08, elevation: 0.18, size: 0.41,
    white: false, isBud: false, twist: 1.22, swayPhase: 1.8,
    stemStart: 0.15, stemDur: 0.62,
    budStart: 0.80, budDur: 0.36,
    bloomStart: 1.49, bloomDur: 0.98
  },
  {
    angle: 2 * TAU / 4, radius: 0.47, height: 0.08, elevation: 0.18, size: 0.41,
    white: false, isBud: false, twist: 1.66, swayPhase: 2.9,
    stemStart: 0.17, stemDur: 0.62,
    budStart: 0.84, budDur: 0.36,
    bloomStart: 1.54, bloomDur: 0.96
  },
  // 9..11: 3 нераскрывшихся вытянутых бутона лилии в верхних просветах между белыми лилиями
  {
    angle: 1 * TAU / 4, radius: 0.46, height: 0.69, elevation: 0.86, size: 0.34,
    white: true, isBud: true, twist: 0.40, swayPhase: 3.8,
    stemStart: 0.09, stemDur: 0.65,
    budStart: 0.68, budDur: 0.42,
    bloomStart: 99, bloomDur: 1
  },
  {
    angle: 3 * TAU / 4, radius: 0.46, height: 0.68, elevation: 0.86, size: 0.34,
    white: false, isBud: true, twist: 1.05, swayPhase: 4.9,
    stemStart: 0.11, stemDur: 0.65,
    budStart: 0.73, budDur: 0.42,
    bloomStart: 99, bloomDur: 1
  },
  {
    angle: 2 * TAU / 4, radius: 0.46, height: 0.70, elevation: 0.86, size: 0.34,
    white: false, isBud: true, twist: 1.70, swayPhase: 5.7,
    stemStart: 0.13, stemDur: 0.65,
    budStart: 0.78, budDur: 0.42,
    bloomStart: 99, bloomDur: 1
  }
].map(f => {
  const s = Math.sin(f.angle), c = Math.cos(f.angle);
  const up = Math.sin(f.elevation), out = Math.cos(f.elevation);
  const x = f.radius * s, z = f.radius * c;
  // Ровно 6 крупных лепестков: 2 яруса по 3 лепестка со сдвигом на 60° (PI / 3)
  const ringCount = 3;
  const outerAngles = [], innerAngles = [], stamenAngles = [];
  for (let k = 0; k < ringCount; k++) {
    const aOuter = f.twist + k * TAU / 3;
    const aInner = aOuter + Math.PI / 3;
    outerAngles.push(Math.cos(aOuter), Math.sin(aOuter));
    innerAngles.push(Math.cos(aInner), Math.sin(aInner));
  }
  // 6 длинных изогнутых тычинок из самого центра лилии
  for (let k = 0; k < 6; k++) {
    const aSt = f.twist + 0.16 + k * TAU / 6;
    stamenAngles.push(Math.cos(aSt), Math.sin(aSt));
  }
  return {
    ...f, s, c, up, out, x, z,
    ringCount,
    outerAngles: new Float32Array(outerAngles),
    innerAngles: new Float32Array(innerAngles),
    stamenAngles: new Float32Array(stamenAngles)
  };
});

// Предрасчёт геометрии стеблей, узких листьев лилии, таблиц лепестков и бантика.
function buildBouquetAssets() {
  const TIE_Y = -0.44;

  // 1. Стебли (цилиндрическое сечение из 5 точек, плавный изгиб от основания через узел к цветам и бутонам)
  const ringOffsets = [
    [0, 0, 13], [0.011, 0, 14], [-0.011, 0, 12], [0, 0.011, 13], [0, -0.011, 12]
  ];
  const stems = BOUQUET_FLOWERS.map(f => {
    const steps = 116;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const y = -0.96 + (f.height + 0.96) * u;
      let r, swayW;
      if (y < TIE_Y) {
        const below = (TIE_Y - y) / (-TIE_Y + 0.96);
        r = 0.044 + (TIE_Y - y) * 0.175;
        swayW = -0.10 * below * below;
      } else {
        const above = (y - TIE_Y) / (f.height - TIE_Y);
        // Стебли верхних бутонов мягко огибают центральную лилию снаружи, не проходя сквозь лепестки
        const bowPow = f.isBud ? 1.05 : 1.45;
        r = 0.044 + (f.radius - 0.044) * (above ** bowPow);
        swayW = above * above;
      }
      const cx = f.s * r, cz = f.c * r;
      for (let j = 0; j < ringOffsets.length; j++) {
        const [ox, oz, col] = ringOffsets[j];
        pts.push(cx + ox, y, cz + oz, u, swayW, col);
      }
    }
    return new Float32Array(pts);
  });

  // 2. Длинные узкие заострённые зелёные листья лилии в просветах между цветами и по нижнему воротнику
  const leaves = [];
  const leafSpecs = [];
  // 8 длинных узких листьев в 8 угловых просветах между нижним и верхним ярусами лилий
  for (let k = 0; k < 8; k++) {
    leafSpecs.push({
      a: k * TAU / 8 + TAU / 16,
      maxR: 0.78, maxY: 0.34, archH: 0.09, yStart: -0.41,
      start: 0.38 + (k % 4) * 0.038
    });
  }
  // 8 листьев нижнего воротника, плотно обрамляющих букет над бантиком
  for (let k = 0; k < 8; k++) {
    leafSpecs.push({
      a: k * TAU / 8,
      maxR: 0.56, maxY: 0.15, archH: 0.06, yStart: -0.44,
      start: 0.33 + (k % 4) * 0.034
    });
  }
  leafSpecs.forEach((lf, k) => {
    const s = Math.sin(lf.a), c = Math.cos(lf.a);
    const steps = 52;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const r = 0.046 + u * lf.maxR;
      const y = lf.yStart + lf.maxY * u + lf.archH * Math.sin(u * Math.PI);
      // Ланцетный лист лилии: длинный, узкий и остро сужающийся к кончику
      const halfSpan = Math.sin(Math.PI * (u ** 0.78)) * (1 - 0.18 * u);
      for (let j = -4; j <= 4; j++) {
        const side = j * 0.0115 * halfSpan;
        const col = j === 0 ? 14 : Math.abs(j) <= 2 ? 13 : 12;
        pts.push(r * s + c * side, y + Math.abs(side) * 0.45, r * c - s * side, u, col);
      }
    }
    leaves.push({
      start: lf.start,
      dur: 0.54,
      phase: k * 0.85,
      data: new Float32Array(pts)
    });
  });

  // 3. Таблицы формы и окраски крупных заострённых лепестков лилии (цветки + закрытые бутоны)
  function makeLilyPetalSpec(white, inner, forBud) {
    const steps = forBud ? 24 : 36;
    const halfJ = forBud ? 5 : 9;
    const widthCount = halfJ * 2 + 1;
    const halfW = new Float32Array(steps + 1);
    const cupFactor = new Float32Array(steps + 1);
    const waveFactor = new Float32Array(steps + 1);
    const qVals = new Float32Array(widthCount);
    const qSqVals = new Float32Array(widthCount);
    const colorMap = new Uint8Array((steps + 1) * widthCount);
    // Внутренний ярус из 3 лепестков чуть шире внешнего — классическая анатомия лилии
    const maxW = forBud ? (inner ? 0.16 : 0.18) : (inner ? 0.325 : 0.285);
    const cupMax = forBud ? 0.055 : (inner ? 0.072 : 0.062);

    for (let j = -halfJ; j <= halfJ; j++) {
      const idx = j + halfJ;
      const q = j / halfJ;
      qVals[idx] = q;
      qSqVals[idx] = q * q;
    }

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Широкий в середине, плавно и остро сужающийся к заострённому кончику лепесток лилии
      const profile = (Math.sin(Math.PI * (t ** 0.82)) ** 1.05) * (1 - 0.14 * t);
      halfW[i] = maxW * profile;
      cupFactor[i] = cupMax * Math.sin(Math.PI * t);
      waveFactor[i] = forBud ? 0 : 0.016 * Math.sin(t * 11.5) * Math.sin(Math.PI * t);

      for (let j = 0; j < widthCount; j++) {
        const edge = Math.abs(qVals[j]);
        let col;
        if (forBud) {
          // У нераскрывшегося бутона мягкое салатово-зелёное основание переходит в белый или нежно-розовый кончик
          if (t < 0.24) col = 14;
          else if (t < 0.42) col = 8;
          else if (white) col = edge > 0.55 || t > 0.72 ? 5 : 6;
          else col = edge > 0.65 || t > 0.80 ? 0 : edge > 0.28 ? 1 : 2;
        } else if (white) {
          // Белая лилия: мягкий салатово-кремовый градиент у основания -> белоснежный лепесток
          if (t < 0.17 || (t < 0.28 && edge < 0.22)) col = 8;
          else if (t > 0.18 && t < 0.34 && edge < 0.34 && ((i * 11 + j * 17) % 37 === 0)) col = 4;
          else col = edge > 0.64 || t > 0.78 ? 5 : edge > 0.24 ? 6 : 7;
        } else {
          // Нежно-розовая лилия: салатово-кремовое основание -> нежно-розовое тело с редкими тёмно-розовыми крапинками
          if (t < 0.15 || (t < 0.25 && edge < 0.20)) col = 8;
          else if (t > 0.17 && t < 0.55 && edge < 0.56 && ((i * 7 + j * 13) % 19 === 0)) col = 4;
          else col = edge > 0.78 || t > 0.90 ? 0 : edge > 0.42 ? 1 : edge > 0.16 ? 2 : 3;
        }
        colorMap[i * widthCount + j] = col;
      }
    }
    return { steps, halfJ, widthCount, halfW, cupFactor, waveFactor, qVals, qSqVals, colorMap };
  }

  const petalSpecs = {
    pinkOuter: makeLilyPetalSpec(false, false, false),
    pinkInner: makeLilyPetalSpec(false, true, false),
    whiteOuter: makeLilyPetalSpec(true, false, false),
    whiteInner: makeLilyPetalSpec(true, true, false),
    pinkBudOuter: makeLilyPetalSpec(false, false, true),
    pinkBudInner: makeLilyPetalSpec(false, true, true),
    whiteBudOuter: makeLilyPetalSpec(true, false, true),
    whiteBudInner: makeLilyPetalSpec(true, true, true)
  };

  // 4. Аккуратный тёплый золотисто-бежевый бантик в центре пучка стеблей (x, y, z, revealU, color)
  const bowPts = [];
  // 4a. Пояс вокруг стеблей (начинается спереди от узла и оборачивается вокруг пучка)
  for (let i = 0; i < 64; i++) {
    const a = i * TAU / 64;
    const distFromFront = Math.min(a, TAU - a) / Math.PI;
    const revealU = distFromFront * 0.24;
    const sinA = Math.sin(a), cosA = Math.cos(a);
    for (let j = -4; j <= 4; j++) {
      const col = Math.abs(j) === 4 ? 15 : cosA > 0.25 ? 16 : 17;
      bowPts.push(0.084 * sinA, TIE_Y + j * 0.0085, 0.105 * cosA, revealU, col);
    }
  }
  // 4b. Центральный аккуратный узелок спереди
  for (let i = -6; i <= 6; i++) {
    const u = i / 6;
    for (let j = -5; j <= 5; j++) {
      const v = j / 5;
      const r2 = u * u + v * v;
      if (r2 > 1.05) continue;
      const bulge = Math.sqrt(Math.max(0, 1.05 - r2));
      const revealU = Math.sqrt(r2) * 0.15;
      const col = bulge > 0.72 ? 15 : Math.abs(v) > 0.68 ? 17 : 16;
      bowPts.push(u * 0.048, TIE_Y + v * 0.040, 0.105 + bulge * 0.036, revealU, col);
    }
  }
  // 4c. Две симметричные петли бантика (раскрываются от узла к краям)
  for (const sign of [-1, 1]) {
    const loopSteps = 96;
    for (let i = 0; i <= loopSteps; i++) {
      const t = i / loopSteps;
      const a = t * TAU;
      const sinHalf = Math.sin(t * Math.PI);
      const revealU = 0.14 + 0.54 * sinHalf;
      const lx = sign * (0.034 + 0.245 * (sinHalf ** 1.22));
      const ly = TIE_Y + 0.092 * Math.sin(a) + 0.044 * (sinHalf ** 1.35);
      const lz = 0.112 + 0.062 * sinHalf + 0.028 * Math.sin(a);
      const ribW = 0.018 + 0.024 * sinHalf;
      for (let j = -5; j <= 5; j++) {
        const q = j / 5;
        const col = Math.abs(q) > 0.74 ? 15 : (sinHalf < 0.28 || Math.sin(a) < -0.35 ? 17 : 16);
        bowPts.push(lx, ly + q * ribW * 0.85, lz + q * ribW * 0.48, revealU, col);
      }
    }
    // 4d. Две плавно свисающие ленты с вырезом на кончиках
    const tailSteps = 64;
    for (let i = 0; i <= tailSteps; i++) {
      const t = i / tailSteps;
      const revealU = 0.46 + 0.54 * t;
      const tx = sign * (0.024 + 0.195 * (t ** 1.08) + 0.020 * Math.sin(t * 5.2));
      const ty = TIE_Y - 0.015 - 0.355 * t;
      const tz = 0.115 + 0.036 * Math.sin(t * 4.6) - 0.022 * t;
      const ribW = 0.024 + 0.012 * t;
      for (let j = -4; j <= 4; j++) {
        const q = j / 4;
        if (t > 0.90 && Math.abs(q) < (t - 0.90) * 8) continue;
        const col = Math.abs(q) > 0.72 ? 15 : (t < 0.22 ? 17 : 16);
        bowPts.push(tx + sign * q * ribW * 0.88, ty + q * 0.004, tz + q * ribW * 0.36, revealU, col);
      }
    }
  }

  return { stems, leaves, petalSpecs, bow: new Float32Array(bowPts) };
}

const bouquetAssets = buildBouquetAssets();

// Предвыделенные буферы профиля лепестка (0 аллокаций в кадре)
const MAX_SPINE = 48;
const spineR = new Float32Array(MAX_SPINE);
const spineZ = new Float32Array(MAX_SPINE);
const spineNr = new Float32Array(MAX_SPINE);
const spineNz = new Float32Array(MAX_SPINE);

// Мелкие парящие лепестки и искорки, мягко появляющиеся вокруг распустившегося букета.
const SPARK_GLYPHS = ["✦", "❀", "*", "·", "✦", "❀"];
const SPARK_COLORS = ["#ffc2dc", "#fff4d9", "#ffe0b2", "#ffd6ea", "#d9f0a3"];
const sparks = Array.from({ length: 20 }, (_, i) => ({
  angle: (i / 20) * TAU + random() * 0.35,
  rx: 0.54 + random() * 0.52,
  yBase: random(),
  riseSpeed: 0.013 + random() * 0.014,
  orbitSpeed: (i % 2 ? 1 : -1) * (0.04 + random() * 0.045),
  depth: 0.25 + random() * 0.35,
  phase: random() * TAU,
  size: Math.round(9 + random() * 6),
  glyph: SPARK_GLYPHS[i % SPARK_GLYPHS.length],
  color: SPARK_COLORS[i % SPARK_COLORS.length]
}));

let grid, showFlowers = false, blend = 0, drag = null;
let yaw = -0.32, pitch = 0.14, spin = 0, tiltSpeed = 0;
let hoverYaw = 0, hoverPitch = 0;
let bouquetTime = 0;

function resizeBouquet() {
  const top = h > 540 ? 76 : 8;
  const bottom = $("back").getBoundingClientRect().top - 8;
  const scale = Math.min(w * .52, (bottom - top) * .44, 490);
  const step = Math.max(3, scale / 83);
  const cols = Math.ceil(2 * scale / step), rows = Math.ceil(2.4 * scale / (step * 1.4));
  const size = Math.max(5, Math.round(step * dpr));
  const sheet = layer(size * palette.length, size * 2 * SHADES);
  const ink = sheet.getContext("2d");
  ink.font = "bold " + size * 1.68 + "px 'Courier New',monospace";
  ink.textAlign = "center";
  ink.textBaseline = "middle";
  for (let shade = 0; shade < SHADES; shade++) {
    const shadeAlpha = 0.09 + (shade / (SHADES - 1)) * 0.91;
    palette.forEach(([char, color], i) => {
      ink.fillStyle = color;
      ink.globalAlpha = shadeAlpha;
      ink.fillText(char, (i + .5) * size, (2 * shade + 1) * size);
    });
  }
  // Копируем готовые пиксели символов в общий кадр одним блоком.
  const line = Math.round(size * 1.4);
  const surface = layer(cols * size, rows * line);
  const paint = surface.getContext("2d");
  const bitmap = paint.createImageData(surface.width, surface.height);
  const atlasPixels = new Uint32Array(ink.getImageData(0, 0, sheet.width, sheet.height).data.buffer);
  grid = {
    scale, step, cols, rows, size, cy: (top + bottom) / 2,
    line, surface, paint, bitmap, pixels: new Uint32Array(bitmap.data.buffer), atlasPixels,
    depth: new Float32Array(cols * rows),
    colors: new Uint8Array(cols * rows),
    shades: new Uint8Array(cols * rows)
  };
}

function drawBouquet(dt, sceneAlpha) {
  if (showFlowers) {
    bouquetTime = reduced ? BOUQUET_INTRO_END : bouquetTime + dt;
  }

  // Плавный отклик на положение курсора/пальца + инерционное вращение.
  if (!drag) {
    yaw += (spin + (reduced ? 0 : CONFIG.rotationSpeed)) * dt;
    pitch = limitTilt(pitch + tiltSpeed * dt);
    spin *= Math.exp(-CONFIG.friction * dt);
    tiltSpeed *= Math.exp(-CONFIG.friction * dt);
    const activePointer = !reduced && !galleryOpen && pointer.x > -500 && w > 0 && h > 0;
    const targetHoverYaw = activePointer ? (pointer.x / w - 0.5) * 0.24 : 0;
    const targetHoverPitch = activePointer ? (pointer.y / h - 0.5) * 0.14 : 0;
    const follow = 1 - Math.exp(-4.5 * dt);
    hoverYaw += (targetHoverYaw - hoverYaw) * follow;
    hoverPitch += (targetHoverPitch - hoverPitch) * follow;
  }

  const renderYaw = yaw + hoverYaw;
  const renderPitch = limitTilt(pitch + hoverPitch);
  const {
    scale, step, cols, rows, depth, colors, shades, size, cy,
    line, surface, paint, bitmap, pixels, atlasPixels
  } = grid;
  const sy = Math.sin(renderYaw), cyaw = Math.cos(renderYaw);
  const sp = Math.sin(renderPitch), cp = Math.cos(renderPitch);
  const baseZoom = scale / step;
  const halfCols = cols * 0.5;
  const halfRows = rows * 0.5;
  const inv14 = 1 / 1.4;
  const t = bouquetTime;

  depth.fill(-Infinity);

  // Проекция точки из мировых координат в 3D ASCII Z-буфер (без аллокаций и shadowBlur).
  function plotWorld(x, y, z, color, opacity) {
    if (opacity < 0.06) return;
    const rz = z * cyaw - x * sy;
    const dist = rz * cp + y * sp;
    const zoom = baseZoom / (1 - dist * 0.16);
    const col = Math.floor(halfCols + (x * cyaw + z * sy) * zoom);
    const row = Math.floor(halfRows - (y * cp - rz * sp) * zoom * inv14);
    if (col < 0 || col >= cols || row < 0 || row >= rows) return;
    const index = row * cols + col;
    if (dist > depth[index]) {
      depth[index] = dist;
      colors[index] = color;
      const depthBright = 0.42 + 0.58 * clamp(0.48 + dist * 0.65);
      shades[index] = Math.min(SHADES - 1, Math.max(0, Math.floor(depthBright * opacity * (SHADES - 0.01))));
    }
  }

  // Проекция точки, уже переведённой в координаты камеры (для быстрого рендера бутонов и лепестков).
  function plotCam(px, py, pz, color, opacity) {
    if (opacity < 0.06) return;
    const zoom = baseZoom / (1 - pz * 0.16);
    const col = Math.floor(halfCols + px * zoom);
    const row = Math.floor(halfRows - py * zoom * inv14);
    if (col < 0 || col >= cols || row < 0 || row >= rows) return;
    const index = row * cols + col;
    if (pz > depth[index]) {
      depth[index] = pz;
      colors[index] = color;
      const depthBright = 0.42 + 0.58 * clamp(0.48 + pz * 0.65);
      shades[index] = Math.min(SHADES - 1, Math.max(0, Math.floor(depthBright * opacity * (SHADES - 0.01))));
    }
  }

  // Мягкое покачивание стеблей (чуть заметнее во время роста, затем деликатное живое дыхание).
  const swayAmp = reduced ? 0 : 0.028 * (1 - 0.68 * smooth(stepProgress(t, 0.75, 1.35)));
  const { stems, leaves, petalSpecs, bow } = bouquetAssets;

  // --- ЭТАП 1 (0.0 – 0.8 с): Рост зелёных стеблей снизу вверх и узких листьев лилии ---
  for (let fi = 0; fi < BOUQUET_FLOWERS.length; fi++) {
    const f = BOUQUET_FLOWERS[fi];
    const stemProg = reduced ? 1 : power3Out(stepProgress(t, f.stemStart, f.stemDur));
    if (stemProg <= 0.002) continue;

    const swX = Math.sin(t * 2.9 + f.swayPhase) * swayAmp;
    const swZ = Math.cos(t * 2.3 + f.swayPhase + 0.8) * swayAmp * 0.72;
    const data = stems[fi];
    const growing = stemProg < 0.995;

    for (let i = 0; i < data.length; i += 6) {
      const u = data[i + 3];
      if (u > stemProg) break;
      const swayW = data[i + 4];
      const tipProximity = stemProg - u;
      const col = (growing && tipProximity < 0.065) ? 14 : data[i + 5];
      const op = growing ? clamp(tipProximity / 0.055) : 1;
      plotWorld(data[i] + swX * swayW, data[i + 1], data[i + 2] + swZ * swayW, col, op);
    }
  }

  // Узкие заострённые листья лилии плавно вырастают из пучка стеблей.
  const leafSwayAmp = reduced ? 0 : swayAmp * 0.65;
  for (let li = 0; li < leaves.length; li++) {
    const leaf = leaves[li];
    const leafProg = reduced ? 1 : power3Out(stepProgress(t, leaf.start, leaf.dur));
    if (leafProg <= 0.005) continue;
    const lSwX = Math.sin(t * 2.4 + leaf.phase) * leafSwayAmp;
    const lSwZ = Math.cos(t * 2.0 + leaf.phase) * leafSwayAmp;
    const lift = (1 - leafProg) * 0.12;
    const data = leaf.data;
    const growing = leafProg < 0.995;

    for (let i = 0; i < data.length; i += 5) {
      const u = data[i + 3];
      if (u > leafProg) break;
      const op = growing ? clamp((leafProg - u) / 0.08) : 1;
      plotWorld(data[i] + lSwX * u, data[i + 1] + lift * u, data[i + 2] + lSwZ * u, data[i + 4], op);
    }
  }

  // --- ЭТАПЫ 2 и 3 (0.5 – 2.5 с): Вытянутые бутоны лилий -> волна распускания 6-лепестковых чаш + тычинки ---
  for (let fi = 0; fi < BOUQUET_FLOWERS.length; fi++) {
    const f = BOUQUET_FLOWERS[fi];
    const budRaw = reduced ? 1 : stepProgress(t, f.budStart, f.budDur);
    if (budRaw <= 0.002) continue;

    const budGrow = power3Out(budRaw);
    const budOpacity = smooth(clamp(budRaw * 1.45));
    const bloomRaw = f.isBud ? 0 : (reduced ? 1 : stepProgress(t, f.bloomStart, f.bloomDur));
    // Параметр bloom (0..1): при 0 — вытянутый заострённый бутон, при 1 — раскрытая чаша лилии
    const bloom = f.isBud ? 0.02 : (reduced ? 1 : (0.55 * power3Out(bloomRaw) + 0.45 * smooth(bloomRaw)));

    // Синхронизируем покачивание лилии с кончиком её стебля
    const swX = Math.sin(t * 2.9 + f.swayPhase) * swayAmp;
    const swZ = Math.cos(t * 2.3 + f.swayPhase + 0.8) * swayAmp * 0.72;
    const fx = f.x + swX, fy = f.height, fz = f.z + swZ;

    // Преобразуем локальный базис цветка (E_u, E_v, E_n) в пространство камеры 1 раз на цветок
    const rzo = fz * cyaw - fx * sy;
    const ox = fx * cyaw + fz * sy;
    const oy = fy * cp - rzo * sp;
    const oz = rzo * cp + fy * sp;

    const sz = f.size * (0.20 + 0.80 * budGrow);
    // E_u = (c * sz, 0, -s * sz)
    const euxW = f.c * sz, euzW = -f.s * sz;
    const rzu = euzW * cyaw - euxW * sy;
    const ux = euxW * cyaw + euzW * sy, uy = -rzu * sp, uz = rzu * cp;

    // E_v = (-up * s * sz, out * sz, -up * c * sz)
    const evxW = -f.up * f.s * sz, evyW = f.out * sz, evzW = -f.up * f.c * sz;
    const rzv = evzW * cyaw - evxW * sy;
    const vx = evxW * cyaw + evzW * sy, vy = evyW * cp - rzv * sp, vz = rzv * cp + evyW * sp;

    // E_n = (out * s * sz, up * sz, out * c * sz) — ось венчика/бутона
    const enxW = f.out * f.s * sz, enyW = f.up * sz, enzW = f.out * f.c * sz;
    const rzn = enzW * cyaw - enxW * sy;
    const nx = enxW * cyaw + enzW * sy, ny = enyW * cp - rzn * sp, nz = rzn * cp + enyW * sp;

    // 2 яруса по 3 крупных заострённых лепестка со сдвигом на 60° (внешние раскрываются чуть раньше)
    const bOuter = f.isBud ? 0.02 : power3Out(clamp(bloom * 1.16));
    const bInner = f.isBud ? 0.00 : smooth(clamp((bloom - 0.14) / 0.86));

    for (let layerIdx = 0; layerIdx < 2; layerIdx++) {
      const isInner = layerIdx === 1;
      const b = isInner ? bInner : bOuter;
      const spec = f.isBud
        ? (f.white ? (isInner ? petalSpecs.whiteBudInner : petalSpecs.whiteBudOuter)
                   : (isInner ? petalSpecs.pinkBudInner : petalSpecs.pinkBudOuter))
        : (f.white ? (isInner ? petalSpecs.whiteInner : petalSpecs.whiteOuter)
                   : (isInner ? petalSpecs.pinkInner : petalSpecs.pinkOuter));
      const angles = isInner ? f.innerAngles : f.outerAngles;

      // При bloom = 0: вытянутый заострённый бутон (len ~ 0.72, кончики сходятся к оси);
      // При bloom = 1: глубокая чаша/колокол лилии с плавным отгибом кончиков наружу/назад.
      const closedLen = f.isBud ? (isInner ? 0.78 : 0.82) : (isInner ? 0.70 : 0.74);
      const openLen = isInner ? 1.02 : 1.07;
      const curLen = closedLen + (openLen - closedLen) * b;
      const wScale = f.isBud ? 1.0 : (0.56 + 0.44 * smooth(b));
      const r0 = isInner ? 0.022 : 0.032;
      const z0 = isInner ? 0.022 : 0.000;

      // Угол касательной относительно оси венчика:
      // 0 = строго вдоль оси бутона, PI/2 = в стороны, >PI/2 = характерный отгиб кончика лилии назад
      const closedStart = isInner ? 0.40 : 0.50;
      const closedEnd = isInner ? -0.44 : -0.48;
      const openStart = isInner ? 0.40 : 0.52;
      const openEnd = isInner ? 2.12 : 2.34;

      const thetaStart = closedStart + (openStart - closedStart) * b;
      const thetaEnd = closedEnd + (openEnd - closedEnd) * b;
      const curvePow = 1.0 + 0.28 * b;
      const ds = curLen / spec.steps;
      // В бутоне края охватывают бутон внутрь (+), в раскрытой лилии мягко выгибаются наружу (-)
      const cupSign = 0.85 - 1.55 * b;

      let rr = r0, zz = z0;
      for (let i = 0; i <= spec.steps; i++) {
        const pt = i / spec.steps;
        const theta = thetaStart + (thetaEnd - thetaStart) * (pt ** curvePow);
        const sT = Math.sin(theta), cT = Math.cos(theta);
        spineR[i] = rr;
        spineZ[i] = zz;
        spineNr[i] = -cT;
        spineNz[i] = sT;
        rr += ds * sT;
        zz += ds * cT;
      }

      const { steps, widthCount, halfW, cupFactor, waveFactor, qVals, qSqVals, colorMap } = spec;
      for (let k = 0; k < f.ringCount; k++) {
        const ca = angles[k * 2], sa = angles[k * 2 + 1];
        // Радиальная и поперечная оси лепестка в пространстве камеры
        const rx = ca * ux + sa * vx, ry = ca * uy + sa * vy, rz = ca * uz + sa * vz;
        const wx = -sa * ux + ca * vx, wy = -sa * uy + ca * vy, wz = -sa * uz + ca * vz;

        for (let i = 0; i <= steps; i++) {
          const sr = spineR[i], szp = spineZ[i];
          const bx = ox + sr * rx + szp * nx;
          const by = oy + sr * ry + szp * ny;
          const bz = oz + sr * rz + szp * nz;

          const hw = halfW[i] * wScale;
          const cupAmt = cupFactor[i] * cupSign + waveFactor[i] * b;
          const nr = spineNr[i], nzN = spineNz[i];
          const cxn = nr * rx + nzN * nx;
          const cyn = nr * ry + nzN * ny;
          const czn = nr * rz + nzN * nz;
          const rowOffset = i * widthCount;

          for (let j = 0; j < widthCount; j++) {
            const side = qVals[j] * hw;
            const cup = qSqVals[j] * cupAmt;
            plotCam(
              bx + side * wx + cup * cxn,
              by + side * wy + cup * cyn,
              bz + side * wz + cup * czn,
              colorMap[rowOffset + j],
              budOpacity
            );
          }
        }
      }
    }

    // 6 длинных тонких изогнутых тычинок с тёплыми коричнево-оранжевыми пыльниками + пестик в центре
    if (!f.isBud && bloom > 0.16) {
      const stProg = power3Out(clamp((bloom - 0.16) / 0.84));
      const stOp = smooth(clamp((bloom - 0.16) / 0.35));
      for (let k = 0; k < 6; k++) {
        const ca = f.stamenAngles[k * 2], sa = f.stamenAngles[k * 2 + 1];
        const rx = ca * ux + sa * vx, ry = ca * uy + sa * vy, rz = ca * uz + sa * vz;
        const wx = -sa * ux + ca * vx, wy = -sa * uy + ca * vy, wz = -sa * uz + ca * vz;

        // Тонкий светло-зелёный/кремовый изогнутый стебелёк тычинки
        const stSteps = 22;
        let tipX = ox, tipY = oy, tipZ = oz;
        for (let s = 1; s <= stSteps; s++) {
          const st = s / stSteps;
          const sr = (0.018 + 0.285 * (st ** 1.55)) * stProg;
          const sd = (0.04 + 0.78 * st - 0.06 * st * st) * stProg;
          const px = ox + sr * rx + sd * nx;
          const py = oy + sr * ry + sd * ny;
          const pz = oz + sr * rz + sd * nz;
          const filCol = st < 0.35 ? 8 : 9;
          plotCam(px, py, pz, filCol, stOp);
          plotCam(px + 0.008 * wx, py + 0.008 * wy, pz + 0.008 * wz, filCol, stOp);
          if (s === stSteps) { tipX = px; tipY = py; tipZ = pz; }
        }

        // Тёплый коричнево-оранжевый продолговатый пыльник (поперечно на кончике тычинки)
        const anthScale = 0.25 + 0.75 * stProg;
        for (let a = -4; a <= 4; a++) {
          const q = a / 4;
          const along = q * 0.062 * anthScale;
          const thick = (1 - 0.38 * q * q) * 0.017 * anthScale;
          for (let m = -1; m <= 1; m++) {
            const mt = m * thick;
            const col = m === 1 || Math.abs(a) <= 1 ? 10 : 11;
            plotCam(
              tipX + along * wx + mt * rx + mt * 0.6 * nx,
              tipY + along * wy + mt * ry + mt * 0.6 * ny,
              tipZ + along * wz + mt * rz + mt * 0.6 * nz,
              col, stOp
            );
          }
        }
      }

      // Центральный светло-салатовый пестик с рыльцем
      for (let s = 1; s <= 22; s++) {
        const st = s / 22;
        const sr = 0.045 * st * st * stProg;
        const sd = (0.04 + 0.85 * st) * stProg;
        plotCam(ox + sr * ux + sd * nx, oy + sr * uy + sd * ny, oz + sr * uz + sd * nz, 8, stOp);
      }
      const pd = 0.04 + 0.86 * stProg;
      const pr = 0.045 * stProg;
      for (let a = 0; a < 6; a++) {
        const ang = a * TAU / 6;
        const du = Math.cos(ang) * 0.024 * stProg, dv = Math.sin(ang) * 0.024 * stProg;
        plotCam(
          ox + (pr + du) * ux + dv * vx + pd * nx,
          oy + (pr + du) * uy + dv * vy + pd * ny,
          oz + (pr + du) * uz + dv * vz + pd * nz,
          8, stOp
        );
      }
    }
  }

  // --- ЭТАП 4 (1.4 – 2.6 с): Завязывание тёплого золотисто-бежевого бантика из центра в стороны ---
  const bowProg = reduced ? 1 : power3Out(stepProgress(t, 1.40, 1.20));
  if (bowProg > 0.005) {
    const tieDone = bowProg >= 0.995;
    const tailFlutter = reduced ? 0 : Math.sin(t * 2.1) * 0.014;
    for (let i = 0; i < bow.length; i += 5) {
      const revealU = bow[i + 3];
      if (!tieDone && revealU > bowProg) continue;
      const localP = tieDone ? 1 : clamp((bowProg - revealU) / 0.18);
      const spread = 0.76 + 0.24 * power3Out(localP);
      const by = bow[i + 1];
      const flutter = by < -0.48 ? (-0.48 - by) * tailFlutter : 0;
      plotWorld(bow[i] * spread + flutter, by, bow[i + 2] + flutter * 0.6, bow[i + 4], smooth(localP));
    }
  }

  // Вывод собранного ASCII Z-буфера одним drawImage без теней
  ctx.save();
  ctx.translate(w / 2, cy);
  const drawAlpha = showFlowers
    ? (reduced ? 1 : smooth(clamp(t / 0.18)))
    : sceneAlpha;
  const drawScale = showFlowers ? 1 : (0.84 + 0.16 * sceneAlpha);
  ctx.scale(drawScale, drawScale);
  ctx.globalAlpha = drawAlpha;
  pixels.fill(0);
  const stride = size * palette.length;
  const offset = Math.floor((2 * size - line) / 2);
  for (let i = 0; i < depth.length; i++) {
    if (depth[i] === -Infinity) continue;
    const shade = shades[i];
    let src = colors[i] * size + (shade * size * 2 + offset) * stride;
    let dst = (i % cols) * size + Math.floor(i / cols) * line * surface.width;
    for (let y = 0; y < line; y++, src += stride, dst += surface.width) {
      for (let x = 0; x < size; x++) pixels[dst + x] = atlasPixels[src + x];
    }
  }
  paint.putImageData(bitmap, 0, 0);
  ctx.drawImage(surface, -cols * step / 2, -rows * step * .7, cols * step, rows * step * 1.4);
  ctx.restore();
}

function drawScene(now, dt, elapsed) {
  const change = reduced || CONFIG.transitionMs <= 0 ? 1 : elapsed * 1000 / CONFIG.transitionMs;
  blend = clamp(blend + (showFlowers ? change : -change));
  if (!blend) {
    drawArt(now, dt);
    return;
  }
  const alpha = smooth(blend);
  if (alpha < 1) {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(1 - alpha * .34, 1 - alpha * .34);
    ctx.globalAlpha = (1 - alpha) ** 2;
    ctx.drawImage(still, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  drawBouquet(dt, alpha);

  // Финальный акцент: после полного распускания вокруг букета медленно парят лепестки и искорки.
  const ambientAlpha = (reduced ? 1 : smooth(stepProgress(bouquetTime, 2.25, 0.95))) * (showFlowers ? 1 : alpha);
  if (ambientAlpha > 0.01 && grid) {
    const t = reduced ? 0 : now * 0.001;
    const renderYaw = yaw + hoverYaw;
    const cx = w * 0.5, cy = grid.cy, sc = grid.scale;
    ctx.save();
    for (const spark of sparks) {
      const yNorm = ((spark.yBase - t * spark.riseSpeed) % 1 + 1) % 1;
      const edgeFade = Math.sin(Math.PI * yNorm);
      const sx = cx + Math.cos(spark.angle + t * spark.orbitSpeed + renderYaw * spark.depth) * spark.rx * sc
        + Math.sin(t * 0.55 + spark.phase) * 14;
      const sy = cy + (yNorm - 0.5) * sc * 1.95;
      ctx.globalAlpha = ambientAlpha * edgeFade * (0.50 + 0.44 * Math.sin(spark.phase + t * 1.45));
      ctx.drawImage(spark.sprite, sx - 20, sy - 20, 40, 40);
    }
    ctx.restore();
  }
}

function switchScene(flowers) {
  showFlowers = busy = flowers;
  leave();
  drag = null;
  spin = tiltSpeed = 0;
  hoverYaw = hoverPitch = 0;
  if (flowers) {
    bouquetTime = reduced ? BOUQUET_INTRO_END : 0;
    yaw = reduced ? -0.14 : -0.32;
    pitch = 0.14;
  }
  main.classList.toggle("bouquet", flowers);
  paw.disabled = $("replay").disabled = flowers;
  $("back").disabled = !flowers;
  (flowers ? $("back") : paw).focus({ preventScroll: true });
}
$("back").onclick = () => switchScene(false);

function limitTilt(value) {
  return Math.max(-CONFIG.maxTilt, Math.min(CONFIG.maxTilt, value));
}
canvas.onpointerdown = e => {
  if (!showFlowers || galleryOpen || drag || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  yaw += hoverYaw;
  pitch = limitTilt(pitch + hoverPitch);
  hoverYaw = hoverPitch = 0;
  spin = tiltSpeed = 0;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp };
};
canvas.onpointermove = e => {
  if (drag?.id !== e.pointerId) return;
  const dx = (e.clientX - drag.x) * 2 / grid.scale;
  const dy = (e.clientY - drag.y) / grid.scale;
  const seconds = Math.max(.008, (e.timeStamp - drag.time) / 1000);
  yaw += dx;
  pitch = limitTilt(pitch + dy);
  spin = Math.max(-6, Math.min(6, .48 * spin + .52 * dx / seconds));
  tiltSpeed = Math.max(-2, Math.min(2, .48 * tiltSpeed + .52 * dy / seconds));
  Object.assign(drag, { x: e.clientX, y: e.clientY, time: e.timeStamp });
};
canvas.onlostpointercapture = e => {
  if (drag?.id !== e.pointerId) return;
  if (reduced || e.timeStamp - drag.time > 100) spin = tiltSpeed = 0;
  drag = null;
};

// У Либита прозрачны и фон, и шерсть. Отделяем фон заливкой от края.
function fillFur(image) {
  const { width, height } = image;
  const ink = layer(width, height).getContext("2d");
  ink.drawImage(image, 0, 0);
  const pixels = ink.getImageData(0, 0, width, height);
  const outside = new Uint8Array(width * height);
  const stack = [];
  function visit(i) {
    if (!outside[i] && pixels.data[i * 4 + 3] < 128) {
      outside[i] = 1;
      stack.push(i);
    }
  }
  for (let x = 0; x < width; x++) {
    visit(x);
    visit(width * (height - 1) + x);
  }
  for (let y = 0; y < height; y++) {
    visit(y * width);
    visit((y + 1) * width - 1);
  }
  while (stack.length) {
    const i = stack.pop();
    if (i % width) visit(i - 1);
    if (i % width < width - 1) visit(i + 1);
    if (i >= width) visit(i - width);
    if (i < outside.length - width) visit(i + width);
  }
  for (let i = 0; i < outside.length; i++) {
    if (!outside[i] && pixels.data[i * 4 + 3] < 128)
      pixels.data.set([255, 246, 254, 255], i * 4);
  }
  ink.putImageData(pixels, 0, 0);
  return ink.canvas;
}

// Рисуем портреты один раз с запасом разрешения для экранов телефона.
function drawGuest(portrait, image, rabbit) {
  const cols = 48, rows = rabbit ? 41 : 36;
  const sample = layer(cols, rows).getContext("2d");
  sample.imageSmoothingQuality = "high";
  if (rabbit) sample.drawImage(fillFur(image), 0, 0, cols, rows);
  else sample.drawImage(image, 185, 218, 900, 1010, 0, 0, cols, rows);
  const pixels = sample.getImageData(0, 0, cols, rows).data;
  portrait.width = cols * 8;
  portrait.height = rows * 12;
  const ink = portrait.getContext("2d");
  ink.font = "bold 14px 'Courier New',monospace";
  ink.textAlign = "center";
  ink.textBaseline = "middle";
  ink.lineWidth = .55;
  const shades = " .:+*#%@@";
  for (let i = 0; i < cols * rows; i++) {
    const j = i * 4;
    const r = pixels[j], g = pixels[j+1], b = pixels[j+2];
    const light = (.3 * r + .55 * g + .15 * b) / 255;
    ink.globalAlpha = pixels[j+3] / 255;
    ink.fillStyle = ink.strokeStyle = `rgb(${r*1.15},${g*1.03},${b*1.08})`;
    const glyph = shades[Math.round(Math.max(light, r / 340) ** .65 * 8)];
    const x = (i % cols + .5) * 8, y = Math.floor(i / cols) * 12 + 6;
    ink.strokeText(glyph, x, y);
    ink.fillText(glyph, x, y);
  }
}

function giftSparks(rect, start) {
  for (let i = 0; i < 13; i++) {
    const angle = (i + random()) / 13 * Math.PI * 1.15;
    const radius = rect.width * (.62 + random() * .52);
    effects.push({
      start, x: rect.left + rect.width * .42, y: rect.top + rect.height * .57,
      dx: Math.cos(angle) * radius, dy: -Math.sin(angle) * radius,
      gravity: reduced ? 0 : 28, life: 620 + random() * 350, size: 10 + random() * 8,
      char: pick(["*", "+", "."]), color: pick(["#ff88bd", "#ffe473"])
    });
  }
}

function setupGuest(id, file, phrases) {
  const button = $(id), rabbit = id === "leebit";
  const portrait = button.querySelector("canvas");
  const image = new Image();
  let hideTimer, reaction;
  image.onload = () => {
    drawGuest(portrait, image, rabbit);
    if (rabbit) button.disabled = false;
    else setTimeout(() => button.disabled = false, 3400);
  };
  image.src = file;
  button.onclick = () => {
    const start = performance.now();
    if (!reduced) {
      reaction?.cancel();
      const frames = rabbit
        ? ["translateY(0)", "translateY(-21%)", "translateY(0)", "translateY(-5%)", "translateY(0)"]
        : ["rotate(0)", "rotate(12deg)", "rotate(-7deg)", "rotate(3deg)", "rotate(0)"];
      reaction = portrait.animate(
        frames.map(transform => ({ transform, easing: "ease-in-out" })),
        { duration: rabbit ? 580 : 800, composite: "add" });
    }
    if (rabbit) giftSparks(button.getBoundingClientRect(), start);
    else gustStart = start;
    if (!phrases.length) return;
    button.querySelector("span").textContent = pick(phrases);
    button.classList.add("talking");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => button.classList.remove("talking"), 2200);
  };
}

source.src = CONFIG.image;
setupGuest("leebit", "leebit.png", CONFIG.leebitPhrases);
setupGuest("catOwl", "cat.png", CONFIG.catOwlPhrases);

// ===== Интерактивная фотогалерея 3:4 на GSAP (в стиле ohako.stream) =====
(function initGallery() {
  const gs = window.gsap;
  const trigger = $("galleryTrigger");
  const peekStack = $("peekStack");
  const overlay = $("galleryOverlay");
  const backdrop = $("galleryBackdrop");
  const marquee = $("galleryMarquee");
  const stage = $("galleryStage");
  const ribbon = $("galleryRibbon");
  const focusLayer = $("galleryFocus");
  const focusCardHost = $("galleryFocusCard");
  const closeBtn = $("galleryClose");
  const prevBtn = $("galleryPrev");
  const nextBtn = $("galleryNext");
  const currentEl = $("galleryCurrent");
  const totalEl = $("galleryTotal");
  const titleEl = $("galleryTitle");
  const subhintEl = $("gallerySubhint");
  if (!gs || !trigger || !overlay) return;

  const photos = Array.isArray(CONFIG.photos) && CONFIG.photos.length
    ? CONFIG.photos
    : [{ src: "", caption: "Момент #1" }];
  const total = photos.length;
  const clampRange = (v, min, max) => Math.max(min, Math.min(max, v));
  const pad2 = n => String(n).padStart(2, "0");

  titleEl.textContent = CONFIG.galleryTitle || "moments";
  subhintEl.textContent = CONFIG.gallerySubhint || "";
  totalEl.textContent = String(total);
  trigger.setAttribute("aria-label", CONFIG.galleryLabel || "Открыть фотогалерею");
  closeBtn.setAttribute("aria-label", CONFIG.galleryCloseLabel || "Закрыть галерею");
  closeBtn.title = CONFIG.galleryCloseLabel || "Закрыть галерею";

  // ----- 1. Выглядывающая стопка из 3 фото сверху справа (-12deg, -2deg, 9deg) -----
  const peekBase = [
    { x: -24, y: -32, rotation: -12, scale: 0.96, zIndex: 1 },
    { x: 0,   y: -26, rotation: -2,  scale: 1.00, zIndex: 2 },
    { x: 24,  y: -30, rotation: 9,   scale: 0.98, zIndex: 3 }
  ];
  const peekHover = [
    { x: -35, y: -5,  rotation: -19, scale: 1.05 },
    { x: 0,   y: 3,   rotation: -2,  scale: 1.09 },
    { x: 35,  y: -3,  rotation: 16,  scale: 1.06 }
  ];
  const peekScaleFactor = () => (innerWidth <= 640 || innerHeight <= 540) ? 0.78 : 1;

  const peekCards = photos.slice(0, 3).map((item, i) => {
    const el = document.createElement("div");
    el.className = "peek-card";
    el.style.zIndex = String(peekBase[i].zIndex);
    const frame = document.createElement("div");
    frame.className = "peek-frame is-empty";
    if (item.src) {
      const img = document.createElement("img");
      img.src = item.src;
      img.alt = "";
      img.draggable = false;
      img.onload = () => frame.classList.remove("is-empty");
      img.onerror = () => img.remove();
      frame.appendChild(img);
    }
    el.appendChild(frame);
    peekStack.appendChild(el);
    return el;
  });

  function applyPeekState(hovered, immediate) {
    const k = peekScaleFactor();
    peekCards.forEach((el, i) => {
      const pose = hovered ? peekHover[i] : peekBase[i];
      const props = {
        x: pose.x * k,
        y: pose.y * k,
        rotation: pose.rotation,
        scale: pose.scale,
        boxShadow: hovered
          ? "0 14px 30px rgba(0, 0, 0, 0.74), 0 0 0 1.5px rgba(255, 164, 201, 0.85), 0 0 22px rgba(255, 130, 184, 0.38)"
          : "0 8px 22px rgba(0, 0, 0, 0.62), 0 0 0 1px rgba(255, 164, 201, 0.35)"
      };
      if (immediate || reduced) {
        gs.set(el, props);
      } else {
        gs.to(el, { ...props, duration: hovered ? 0.52 : 0.58, ease: "power3.out", overwrite: "auto" });
      }
    });
  }

  // Плавное появление выглядывающих фото сверху при загрузке
  if (reduced) {
    applyPeekState(false, true);
  } else {
    const k = peekScaleFactor();
    peekCards.forEach((el, i) => {
      gs.set(el, { x: peekBase[i].x * k, y: -88, rotation: peekBase[i].rotation, scale: 0.9, opacity: 0 });
      gs.to(el, {
        y: peekBase[i].y * k,
        scale: peekBase[i].scale,
        opacity: 1,
        duration: 0.78,
        delay: 0.42 + i * 0.08,
        ease: "power3.out"
      });
    });
  }

  let peekHovered = false;
  trigger.addEventListener("pointerenter", e => {
    if (e.pointerType === "touch") return;
    peekHovered = true;
    applyPeekState(true, false);
  });
  trigger.addEventListener("pointerleave", () => {
    peekHovered = false;
    applyPeekState(false, false);
  });
  trigger.addEventListener("focus", () => {
    peekHovered = true;
    applyPeekState(true, false);
  });
  trigger.addEventListener("blur", () => {
    peekHovered = false;
    applyPeekState(false, false);
  });
  trigger.addEventListener("pointerdown", e => {
    if (e.pointerType === "touch") applyPeekState(true, false);
  });
  trigger.addEventListener("click", () => {
    peekHovered = false;
    applyPeekState(false, false);
    openGallery();
  });

  // ----- 2. Фоновая бегущая строка (2 ряда, плавно плывут вправо) -----
  const marqueeText = (CONFIG.marqueeText || "MEMORIES · WINTER 2026 · MOMENTS · ").trim() + " ";
  const marqueeTweens = [];
  marquee.querySelectorAll(".marquee-track").forEach((track, idx) => {
    const repeated = marqueeText.repeat(6);
    for (let c = 0; c < 2; c++) {
      const span = document.createElement("span");
      span.className = "marquee-chunk";
      span.textContent = repeated;
      track.appendChild(span);
    }
    const tween = gs.fromTo(
      track,
      { xPercent: -50 },
      { xPercent: 0, duration: idx === 0 ? 52 : 68, ease: "none", repeat: -1, paused: true }
    );
    marqueeTweens.push(tween);
  });

  // ----- 3. Генерация 15 карточек-полароидов формата 3:4 -----
  function buildPolaroidInner(item, index) {
    const inner = document.createElement("div");
    inner.className = "photo-card-inner";

    const frame = document.createElement("div");
    frame.className = "photo-frame";

    const placeholder = document.createElement("div");
    placeholder.className = "photo-placeholder";
    const num = document.createElement("span");
    num.className = "photo-placeholder-num";
    num.textContent = pad2(index + 1);
    const tag = document.createElement("span");
    tag.className = "photo-placeholder-tag";
    tag.textContent = "3 : 4";
    placeholder.append(num, tag);
    frame.appendChild(placeholder);

    if (item.src) {
      const img = document.createElement("img");
      img.className = "photo-img";
      img.src = item.src;
      img.alt = item.caption || `Фото ${index + 1}`;
      img.draggable = false;
      img.decoding = "async";
      img.onload = () => { placeholder.style.display = "none"; };
      img.onerror = () => { img.remove(); };
      frame.appendChild(img);
    }

    const glare = document.createElement("div");
    glare.className = "photo-glare";
    frame.appendChild(glare);

    const meta = document.createElement("div");
    meta.className = "photo-meta";
    const caption = document.createElement("p");
    caption.className = "photo-caption";
    caption.textContent = item.caption || `Момент #${index + 1}`;
    const idxEl = document.createElement("span");
    idxEl.className = "photo-index";
    idxEl.textContent = pad2(index + 1);
    meta.append(caption, idxEl);

    inner.append(frame, meta);
    return inner;
  }

  let hoveredCard = null;
  let focusedIndex = -1;
  let isDragging = false;
  let isAnimatingOverlay = false;
  let isAnimatingFocus = false;

  const cards = photos.map((item, i) => {
    const card = document.createElement("article");
    card.className = "photo-card";
    card.dataset.index = String(i);
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `${item.caption || `Момент #${i + 1}`} (${i + 1} из ${total})`);

    const inner = buildPolaroidInner(item, i);
    card.appendChild(inner);
    ribbon.appendChild(card);

    gs.set(card, { xPercent: -50, yPercent: -50 });
    card._inner = inner;
    card._introY = 0;
    card._introScale = 1;
    card._setX = gs.quickSetter(card, "x", "px");
    card._setY = gs.quickSetter(card, "y", "px");
    card._setScale = gs.quickSetter(card, "scale");
    card._setSkewX = gs.quickSetter(card, "skewX", "deg");

    // 3D-наклон при наведении и мягкая пауза ленты
    card.addEventListener("pointerenter", e => {
      if (e.pointerType === "touch" || focusedIndex !== -1 || isAnimatingOverlay) return;
      hoveredCard = card;
      pauseAutoScroll();
    });
    card.addEventListener("pointermove", e => {
      if (e.pointerType === "touch" || isDragging || focusedIndex !== -1 || reduced) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = clampRange(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      const ny = clampRange(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      inner.style.setProperty("--glare-x", `${((nx + 1) * 50).toFixed(1)}%`);
      inner.style.setProperty("--glare-y", `${((ny + 1) * 50).toFixed(1)}%`);
      gs.to(inner, {
        rotateY: nx * 9.5,
        rotateX: -ny * 9.5,
        duration: 0.36,
        ease: "power2.out",
        overwrite: "auto"
      });
    });
    card.addEventListener("pointerleave", () => {
      if (hoveredCard === card) hoveredCard = null;
      if (!reduced) {
        gs.to(inner, {
          rotateX: 0,
          rotateY: 0,
          duration: 0.65,
          ease: "elastic.out(1, 0.58)",
          overwrite: "auto"
        });
      }
      if (galleryOpen && !isDragging && focusedIndex === -1) scheduleResume(1400);
    });
    card.addEventListener("keydown", e => {
      if ((e.key === "Enter" || e.key === " ") && focusedIndex === -1) {
        e.preventDefault();
        openFocus(i);
      }
    });

    return card;
  });

  // ----- 4. Геометрия бесконечной ленты, инерция, skewX и timeScale -----
  let cardW = 240;
  let cardGap = 30;
  let stride = 270;
  let loopWidth = stride * total;
  let scrollPos = 0;
  let inertiaVel = 0;
  let currentSkew = 0;
  let skewVel = 0;
  let currentCenterIndex = 0;
  let resumeTimer = null;
  let navTween = null;
  const navState = { pos: 0 };

  // Бесконечный GSAP-твин для автопрокрутки с плавным управлением timeScale
  const autoTween = gs.to({}, { duration: 1000, repeat: -1, ease: "none", paused: true });
  let lastAutoTime = 0;

  function measureRibbon() {
    const prevStride = stride || 270;
    const rect = cards[0].getBoundingClientRect();
    const measuredW = rect.width || clampRange(innerWidth * 0.22, 168, 272);
    cardW = measuredW;
    cardGap = clampRange(innerWidth * 0.028, 18, 40);
    stride = cardW + cardGap;
    loopWidth = stride * total;
    if (prevStride > 0 && prevStride !== stride) {
      scrollPos = (scrollPos / prevStride) * stride;
    }
  }

  function updateCounter(index) {
    currentEl.textContent = String(index + 1);
  }

  function setCenterCard(index) {
    if (cards[currentCenterIndex]) cards[currentCenterIndex].classList.remove("is-center");
    currentCenterIndex = ((index % total) + total) % total;
    if (cards[currentCenterIndex]) cards[currentCenterIndex].classList.add("is-center");
    updateCounter(currentCenterIndex);
  }

  function pauseAutoScroll() {
    clearTimeout(resumeTimer);
    gs.to(autoTween, { timeScale: 0, duration: reduced ? 0.01 : 0.52, ease: "power2.out", overwrite: "auto" });
  }

  function scheduleResume(delayMs = 1450) {
    clearTimeout(resumeTimer);
    if (reduced || !galleryOpen || focusedIndex !== -1) return;
    resumeTimer = setTimeout(() => {
      if (!galleryOpen || isDragging || hoveredCard || focusedIndex !== -1 || reduced) return;
      gs.to(autoTween, { timeScale: 1, duration: 1.05, ease: "power2.inOut", overwrite: "auto" });
    }, delayMs);
  }

  function snapRibbonToIndex(index) {
    // Находим ближайшую к текущему scrollPos позицию карточки index по модулю loopWidth
    const halfLoop = loopWidth / 2;
    let delta = ((index * stride - scrollPos) % loopWidth + loopWidth) % loopWidth;
    if (delta > halfLoop) delta -= loopWidth;
    scrollPos += delta;
    currentSkew = 0;
    skewVel = 0;
    inertiaVel = 0;
    setCenterCard(index);
    renderRibbonCards();
  }

  function renderRibbonCards() {
    const halfLoop = loopWidth / 2;
    const viewLimit = innerWidth / 2 + cardW * 1.45;
    let closestIdx = 0;
    let closestAbs = Infinity;

    for (let i = 0; i < total; i++) {
      let rel = ((i * stride - scrollPos) % loopWidth + loopWidth) % loopWidth;
      if (rel > halfLoop) rel -= loopWidth;
      const absRel = Math.abs(rel);
      if (absRel < closestAbs) {
        closestAbs = absRel;
        closestIdx = i;
      }

      const card = cards[i];
      const centerFactor = Math.max(0, 1 - absRel / (stride * 1.08));
      const easedCenter = centerFactor * centerFactor * (3 - 2 * centerFactor);
      const scale = 0.93 + easedCenter * 0.16;
      const yOffset = (1 - easedCenter) * 10;
      const visible = absRel <= viewLimit;

      card.style.zIndex = String(Math.round(10 + easedCenter * 20));
      card.style.visibility = visible ? "visible" : "hidden";
      if (visible) {
        card._setX(rel);
        card._setY(yOffset + card._introY);
        card._setScale(scale * card._introScale);
        card._setSkewX(currentSkew);
      }
    }

    if (focusedIndex === -1 && closestIdx !== currentCenterIndex) {
      setCenterCard(closestIdx);
    }
  }

  function tickRibbon(_time, deltaMs) {
    if (!galleryOpen) return;
    const dt = Math.min(Math.max(deltaMs, 1) / 1000, 0.05);
    const prevScroll = scrollPos;

    // Автодвижение ленты влево через timeScale твина GSAP
    const nowAutoTime = autoTween.totalTime();
    const autoDt = Math.max(0, nowAutoTime - lastAutoTime);
    lastAutoTime = nowAutoTime;
    const autoSpeed = Number(CONFIG.autoScrollSpeed) || 42;
    const autoDelta = (isDragging || focusedIndex !== -1 || reduced) ? 0 : autoDt * autoSpeed;
    scrollPos += autoDelta;

    // Инерция после свайпа или колёсика
    if (!isDragging && focusedIndex === -1 && Math.abs(inertiaVel) > 0.4) {
      scrollPos += inertiaVel * dt;
      inertiaVel *= Math.exp(-3.8 * dt);
    } else if (!isDragging) {
      inertiaVel = 0;
    }

    // Расчёт пружинистого skewX от интерактивной скорости (наклон в сторону движения)
    const interactiveDelta = (scrollPos - prevScroll) - autoDelta;
    const interactiveVel = interactiveDelta / dt;
    const targetSkew = (reduced || focusedIndex !== -1) ? 0 : clampRange(interactiveVel * 0.0085, -13, 13);
    const stiffness = 150;
    const damping = 11.5;
    skewVel += (targetSkew - currentSkew) * stiffness * dt;
    skewVel *= Math.exp(-damping * dt);
    currentSkew += skewVel * dt;
    if (Math.abs(currentSkew) < 0.01 && Math.abs(skewVel) < 0.01 && targetSkew === 0) {
      currentSkew = 0;
      skewVel = 0;
    }

    renderRibbonCards();
  }
  gs.ticker.add(tickRibbon);

  // ----- 5. Перетаскивание мышкой/пальцем и скролл колёсиком -----
  let activePointerId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragLastX = 0;
  let dragLastTime = 0;
  let dragVel = 0;
  let dragMoved = false;
  let downCard = null;

  stage.addEventListener("pointerdown", e => {
    if (!galleryOpen || isAnimatingOverlay || focusedIndex !== -1 || e.button !== 0) return;
    activePointerId = e.pointerId;
    isDragging = true;
    dragMoved = false;
    dragStartX = dragLastX = e.clientX;
    dragStartY = e.clientY;
    dragLastTime = e.timeStamp;
    dragVel = 0;
    downCard = e.target.closest(".photo-card");
    inertiaVel = 0;
    if (navTween) { navTween.kill(); navTween = null; }
    pauseAutoScroll();
    stage.classList.add("is-dragging");
  });

  window.addEventListener("pointermove", e => {
    if (!isDragging || e.pointerId !== activePointerId) return;
    const dx = e.clientX - dragLastX;
    const totalMove = Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY);
    if (totalMove > 7) dragMoved = true;

    const dt = Math.max(0.008, (e.timeStamp - dragLastTime) / 1000);
    scrollPos -= dx;
    const instantVel = -dx / dt;
    dragVel = dragVel * 0.45 + instantVel * 0.55;
    dragLastX = e.clientX;
    dragLastTime = e.timeStamp;
  });

  function finishDrag(e) {
    if (!isDragging || (e && e.pointerId !== activePointerId)) return;
    isDragging = false;
    activePointerId = null;
    stage.classList.remove("is-dragging");

    const moved = dragMoved;
    const clickedCard = downCard;
    downCard = null;

    if (!moved) {
      if (clickedCard) {
        openFocus(Number(clickedCard.dataset.index));
      } else if (e && e.target && (e.target === stage || e.target === ribbon)) {
        closeGallery();
      } else {
        scheduleResume(1400);
      }
      return;
    }

    const recent = e ? (e.timeStamp - dragLastTime < 110) : false;
    inertiaVel = recent && !reduced ? clampRange(dragVel, -2400, 2400) : 0;
    scheduleResume(1500);
  }
  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);

  let wheelFocusCooldown = 0;
  overlay.addEventListener("wheel", e => {
    if (!galleryOpen || isAnimatingOverlay) return;
    e.preventDefault();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 1) return;

    if (focusedIndex !== -1) {
      const now = performance.now();
      if (now - wheelFocusCooldown < 340) return;
      wheelFocusCooldown = now;
      stepGallery(delta > 0 ? 1 : -1);
      return;
    }

    if (navTween) { navTween.kill(); navTween = null; }
    pauseAutoScroll();
    inertiaVel = clampRange(inertiaVel + delta * 9.5, -2400, 2400);
    scheduleResume(1450);
  }, { passive: false });

  // ----- 6. Крупный просмотр выбранной карточки (остальные уходят в блюр) -----
  function openFocus(index) {
    if (isAnimatingFocus || isAnimatingOverlay || focusedIndex !== -1) return;
    isAnimatingFocus = true;
    focusedIndex = index;
    hoveredCard = null;
    inertiaVel = 0;
    if (navTween) { navTween.kill(); navTween = null; }
    pauseAutoScroll();
    setCenterCard(index);

    const sourceCard = cards[index];
    const fromRect = sourceCard.getBoundingClientRect();

    // Сбрасываем 3D-наклон исходной карточки
    gs.set(sourceCard._inner, { rotateX: 0, rotateY: 0 });

    focusCardHost.innerHTML = "";
    focusCardHost.appendChild(buildPolaroidInner(photos[index], index));
    focusLayer.hidden = false;
    focusLayer.setAttribute("aria-hidden", "false");
    gs.set(focusCardHost, { x: 0, y: 0, scale: 1, opacity: 1 });

    const toRect = focusCardHost.getBoundingClientRect();
    const dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
    const dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
    const startScale = toRect.width > 0 ? fromRect.width / toRect.width : 0.7;

    sourceCard.style.opacity = "0";
    stage.style.pointerEvents = "none";

    const dur = reduced ? 0.01 : 0.56;
    gs.to(stage, { filter: "blur(12px)", opacity: 0.24, duration: dur * 0.85, ease: "power2.out", overwrite: "auto" });
    gs.to(marquee, { opacity: 0.45, duration: dur * 0.85, ease: "power2.out", overwrite: "auto" });
    gs.fromTo(
      focusCardHost,
      { x: dx, y: dy, scale: startScale },
      {
        x: 0,
        y: 0,
        scale: 1,
        duration: dur,
        ease: "power3.out",
        overwrite: "auto",
        onComplete: () => { isAnimatingFocus = false; }
      }
    );
  }

  function closeFocus() {
    if (isAnimatingFocus || focusedIndex === -1) return;
    isAnimatingFocus = true;
    const idx = focusedIndex;

    // Синхронизируем ленту позади блюра с текущей карточкой, чтобы она плавно вернулась на место
    snapRibbonToIndex(idx);
    cards.forEach((c, i) => { c.style.opacity = i === idx ? "0" : "1"; });

    const toRect = cards[idx].getBoundingClientRect();
    const fromRect = focusCardHost.getBoundingClientRect();
    const dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
    const dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
    const endScale = fromRect.width > 0 ? toRect.width / fromRect.width : 0.7;

    const dur = reduced ? 0.01 : 0.44;
    gs.to(stage, { filter: "blur(0px)", opacity: 1, duration: dur, ease: "power2.out", overwrite: "auto" });
    gs.to(marquee, { opacity: 1, duration: dur, ease: "power2.out", overwrite: "auto" });
    gs.to(focusCardHost, {
      x: dx,
      y: dy,
      scale: endScale,
      duration: dur,
      ease: "power3.inOut",
      overwrite: "auto",
      onComplete: () => {
        focusLayer.hidden = true;
        focusLayer.setAttribute("aria-hidden", "true");
        focusCardHost.innerHTML = "";
        cards[idx].style.opacity = "1";
        stage.style.pointerEvents = "";
        gs.set(stage, { clearProps: "filter" });
        focusedIndex = -1;
        isAnimatingFocus = false;
        scheduleResume(1300);
      }
    });
  }

  function switchFocusedPhoto(dir) {
    if (isAnimatingFocus || focusedIndex === -1) return;
    isAnimatingFocus = true;
    const prevIdx = focusedIndex;
    const nextIdx = (focusedIndex + dir + total) % total;
    focusedIndex = nextIdx;
    cards[prevIdx].style.opacity = "1";
    snapRibbonToIndex(nextIdx);
    cards[nextIdx].style.opacity = "0";

    const dur = reduced ? 0.01 : 0.24;
    gs.to(focusCardHost, {
      x: -dir * 46,
      opacity: 0,
      scale: 0.96,
      duration: dur,
      ease: "power2.in",
      onComplete: () => {
        focusCardHost.innerHTML = "";
        focusCardHost.appendChild(buildPolaroidInner(photos[nextIdx], nextIdx));
        gs.fromTo(
          focusCardHost,
          { x: dir * 46, opacity: 0, scale: 0.96 },
          {
            x: 0,
            opacity: 1,
            scale: 1,
            duration: reduced ? 0.01 : 0.34,
            ease: "power3.out",
            onComplete: () => { isAnimatingFocus = false; }
          }
        );
      }
    });
  }

  // Свайп влево/вправо или клик в режиме крупного просмотра
  let focusPointerId = null;
  let focusStartX = 0;
  let focusStartY = 0;
  focusCardHost.addEventListener("pointerdown", e => {
    if (focusedIndex === -1 || isAnimatingFocus || e.button !== 0) return;
    focusPointerId = e.pointerId;
    focusStartX = e.clientX;
    focusStartY = e.clientY;
  });
  focusCardHost.addEventListener("pointerup", e => {
    if (e.pointerId !== focusPointerId) return;
    focusPointerId = null;
    const dx = e.clientX - focusStartX;
    const dy = e.clientY - focusStartY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      switchFocusedPhoto(dx < 0 ? 1 : -1);
    } else if (Math.hypot(dx, dy) < 10) {
      closeFocus();
    }
  });
  focusCardHost.addEventListener("pointercancel", () => { focusPointerId = null; });

  // ----- 7. Навигация стрелками, клавиатурой, кликом по фону -----
  function stepGallery(dir) {
    if (!galleryOpen || isAnimatingOverlay) return;
    if (focusedIndex !== -1) {
      switchFocusedPhoto(dir);
      return;
    }
    inertiaVel = 0;
    if (navTween) { navTween.kill(); navTween = null; }
    pauseAutoScroll();
    const targetSlot = Math.round(scrollPos / stride) + dir;
    const targetPos = targetSlot * stride;
    navState.pos = scrollPos;
    navTween = gs.to(navState, {
      pos: targetPos,
      duration: reduced ? 0.01 : 0.72,
      ease: "power3.out",
      onUpdate: () => { scrollPos = navState.pos; },
      onComplete: () => { navTween = null; }
    });
    scheduleResume(1700);
  }

  prevBtn.addEventListener("click", () => stepGallery(-1));
  nextBtn.addEventListener("click", () => stepGallery(1));
  closeBtn.addEventListener("click", () => closeGallery());
  backdrop.addEventListener("click", () => {
    if (focusedIndex !== -1) closeFocus();
    else closeGallery();
  });

  window.addEventListener("keydown", e => {
    if (!galleryOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (focusedIndex !== -1) closeFocus();
      else closeGallery();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepGallery(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepGallery(-1);
    }
  });

  // ----- 8. Открытие и закрытие полноэкранной галереи (GSAP stagger) -----
  const chromeItems = [
    overlay.querySelector(".gallery-top"),
    overlay.querySelector(".gallery-controls"),
    subhintEl
  ];

  function openGallery() {
    if (galleryOpen || isAnimatingOverlay) return;
    galleryOpen = true;
    isAnimatingOverlay = true;
    hoveredCard = null;
    isDragging = false;
    inertiaVel = 0;
    currentSkew = 0;
    skewVel = 0;
    leave();

    overlay.hidden = false;
    stage.style.pointerEvents = "";
    gs.set(stage, { clearProps: "filter", opacity: 1 });
    focusLayer.hidden = true;
    focusLayer.setAttribute("aria-hidden", "true");
    focusedIndex = -1;

    measureRibbon();
    setCenterCard(currentCenterIndex);
    scrollPos = currentCenterIndex * stride;

    marqueeTweens.forEach(t => {
      if (reduced) t.pause(0);
      else t.play();
    });

    autoTween.timeScale(0);
    autoTween.play();
    lastAutoTime = autoTween.totalTime();

    // Порядок карточек для плавного stagger (от центральной наружу)
    const halfLoop = loopWidth / 2;
    const orderedCards = [...cards].sort((a, b) => {
      const ia = Number(a.dataset.index);
      const ib = Number(b.dataset.index);
      let ra = ((ia * stride - scrollPos) % loopWidth + loopWidth) % loopWidth;
      if (ra > halfLoop) ra -= loopWidth;
      let rb = ((ib * stride - scrollPos) % loopWidth + loopWidth) % loopWidth;
      if (rb > halfLoop) rb -= loopWidth;
      return Math.abs(ra) - Math.abs(rb);
    });

    cards.forEach(c => {
      c._introY = reduced ? 0 : 62;
      c._introScale = reduced ? 1 : 0.88;
      gs.set(c, { opacity: reduced ? 1 : 0 });
    });
    renderRibbonCards();

    if (reduced) {
      gs.set([backdrop, marquee, ...chromeItems], { opacity: 1, y: 0 });
      isAnimatingOverlay = false;
      closeBtn.focus({ preventScroll: true });
      return;
    }

    const tl = gs.timeline({
      onComplete: () => {
        isAnimatingOverlay = false;
        closeBtn.focus({ preventScroll: true });
        if (!hoveredCard && !isDragging && focusedIndex === -1) {
          gs.to(autoTween, { timeScale: 1, duration: 1.15, ease: "power2.inOut", overwrite: "auto" });
        }
      }
    });

    tl.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.42, ease: "power2.out" }, 0)
      .fromTo(marquee, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.65, ease: "power3.out" }, 0.06)
      .fromTo(
        chromeItems,
        { opacity: 0, y: 28 },
        { opacity: 1, y: 0, duration: 0.52, stagger: 0.08, ease: "power3.out" },
        0.10
      )
      .to(
        orderedCards,
        {
          _introY: 0,
          _introScale: 1,
          opacity: 1,
          duration: 0.68,
          stagger: 0.045,
          ease: "power3.out"
        },
        0.12
      );
  }

  function closeGallery() {
    if (!galleryOpen || isAnimatingOverlay) return;
    isAnimatingOverlay = true;
    clearTimeout(resumeTimer);
    if (navTween) { navTween.kill(); navTween = null; }
    inertiaVel = 0;
    hoveredCard = null;
    isDragging = false;
    gs.killTweensOf(autoTween);
    autoTween.timeScale(0);

    const finalize = () => {
      overlay.hidden = true;
      focusLayer.hidden = true;
      focusLayer.setAttribute("aria-hidden", "true");
      focusCardHost.innerHTML = "";
      cards.forEach(c => {
        c.style.opacity = "1";
        c._introY = 0;
        c._introScale = 1;
        gs.set(c._inner, { rotateX: 0, rotateY: 0 });
      });
      stage.style.pointerEvents = "";
      gs.set(stage, { clearProps: "filter", opacity: 1 });
      marqueeTweens.forEach(t => t.pause());
      autoTween.pause();
      focusedIndex = -1;
      isAnimatingFocus = false;
      galleryOpen = false;
      isAnimatingOverlay = false;
      trigger.focus({ preventScroll: true });
    };

    if (reduced) {
      finalize();
      return;
    }

    const tl = gs.timeline({ onComplete: finalize });
    if (focusedIndex !== -1) {
      tl.to(focusCardHost, { opacity: 0, scale: 0.9, y: 24, duration: 0.28, ease: "power2.in" }, 0);
    }
    tl.to(chromeItems, { opacity: 0, y: 20, duration: 0.28, stagger: 0.04, ease: "power2.in" }, 0)
      .to(cards, { _introY: 36, opacity: 0, duration: 0.30, ease: "power2.in" }, 0.02)
      .to(marquee, { opacity: 0, duration: 0.28, ease: "power2.in" }, 0.04)
      .to(backdrop, { opacity: 0, duration: 0.34, ease: "power2.in" }, 0.08);
  }

  window.addEventListener("resize", () => {
    applyPeekState(peekHovered, true);
    if (galleryOpen) {
      measureRibbon();
      renderRibbonCards();
    }
  });
})();
