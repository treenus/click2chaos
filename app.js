/* ============================================================
   click → chaos
   Every click spawns 5 random things, pulled from a pool of
   random public APIs.
   ============================================================ */

const stage      = document.getElementById("stage");
const hint       = document.getElementById("hint");
const clickCount = document.getElementById("clickCount");
const spawnCount = document.getElementById("spawnCount");
const failCount  = document.getElementById("failCount");
const clearBtn   = document.getElementById("clearBtn");
const autoBtn    = document.getElementById("autoBtn");

const SPAWNS_PER_CLICK = 5;
const MAX_ON_SCREEN    = 30;   // keeps the DOM from melting
const AUTO_INTERVAL_MS = 1400;
const SPAWN_BUFFER_MS  = 700;  // grace period for images to load before painting
const NO_API_URL       = "https://naas.isalman.dev/no"; // powers the fail cards
let clicks = 0;
let spawns = 0;
let fails  = 0;
let autoTimer = null;

/* ------------------------------------------------------------
   tiny helpers
   ------------------------------------------------------------ */

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick    = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

/* ------------------------------------------------------------
   API adapters
   Each adapter returns a "payload" describing what to draw:
     { kind: "image", url, label }
     { kind: "text",  text, author }
   ------------------------------------------------------------ */

/* --- nekos.life : anime images & GIFs ----------------------- */
const NEKOS_LIFE_CATEGORIES = [
  "neko", "waifu", "hug", "pat", "kiss", "cuddle", "smug", "tickle",
  "feed", "slap", "lizard", "fox_girl", "goose", "woof", "meow",
  "gecg", "avatar", "wallpaper", "8ball",
];

async function fromNekosLife() {
  const category = pick(NEKOS_LIFE_CATEGORIES);
  const data = await getJSON(`https://nekos.life/api/v2/img/${category}`);
  if (!data.url) throw new Error("nekos.life: no url");
  return { kind: "image", url: data.url, label: `nekos.life · ${category}` };
}

/* --- TheCatAPI : cats --------------------------------------- */
async function fromTheCatApi() {
  const data = await getJSON("https://api.thecatapi.com/v1/images/search");
  const url = data?.[0]?.url;
  if (!url) throw new Error("thecatapi: no url");
  return { kind: "image", url, label: "thecatapi · cat" };
}

/* --- dog.ceo : dogs ----------------------------------------- */
async function fromDogCeo() {
  const data = await getJSON("https://dog.ceo/api/breeds/image/random");
  if (!data.message) throw new Error("dog.ceo: no url");
  return { kind: "image", url: data.message, label: "dog.ceo · dog" };
}

/* --- random.dog : more dogs (sometimes video, so filter) ---- */
async function fromRandomDog() {
  const data = await getJSON("https://random.dog/woof.json");
  const url = data.url || "";
  if (!/\.(jpe?g|png|gif|webp)$/i.test(url)) throw new Error("random.dog: not an image");
  return { kind: "image", url, label: "random.dog · dog" };
}

/* --- animechan : anime quotes ------------------------------- */
async function fromAnimechan() {
  const json = await getJSON("https://api.animechan.io/v1/quotes/random");
  const q = json.data;
  if (!q?.content) throw new Error("animechan: no quote");
  return {
    kind: "text",
    text: q.content,
    author: `${q.character?.name ?? "???"} — ${q.anime?.name ?? "???"}`,
  };
}

/* --- uselessfacts : facts ----------------------------------- */
async function fromUselessFacts() {
  const data = await getJSON("https://uselessfacts.jsph.pl/api/v2/facts/random");
  if (!data.text) throw new Error("uselessfacts: no fact");
  return { kind: "text", text: data.text, author: "uselessfacts · fact" };
}

/* --- catfact.ninja : cat facts ------------------------------ */
async function fromCatFact() {
  const data = await getJSON("https://catfact.ninja/fact");
  if (!data.fact) throw new Error("catfact: no fact");
  return { kind: "text", text: data.fact, author: "catfact.ninja · cat fact" };
}

const APIS = [
  { name: "nekos.life",    run: fromNekosLife },
  { name: "thecatapi",     run: fromTheCatApi },
  { name: "dog.ceo",       run: fromDogCeo },
  { name: "random.dog",    run: fromRandomDog },
  { name: "animechan",     run: fromAnimechan },
  { name: "uselessfacts",  run: fromUselessFacts },
  { name: "catfact.ninja", run: fromCatFact },
];

/* ------------------------------------------------------------
   layout: 5 random spots based on viewport size
   ------------------------------------------------------------ */

function randomSpots(count) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // jittered grid so things don't all pile up in one corner
  const cols = 3;
  const rows = 3;
  const cells = shuffle(
    Array.from({ length: cols * rows }, (_, i) => i)
  ).slice(0, count);

  const cellW = vw / cols;
  const cellH = vh / rows;
  const padX  = Math.min(cellW * 0.22, 90);
  const padY  = Math.min(cellH * 0.22, 90);

  return cells.map((cell) => {
    const cx = cell % cols;
    const cy = Math.floor(cell / cols);
    return {
      x: cx * cellW + padX + Math.random() * Math.max(1, cellW - padX * 2),
      y: cy * cellH + padY + Math.random() * Math.max(1, cellH - padY * 2),
    };
  });
}

/* ------------------------------------------------------------
   drawing
   ------------------------------------------------------------ */

function trimStage() {
  while (stage.children.length > MAX_ON_SCREEN) {
    stage.firstElementChild.remove();
  }
}

function makeCard(payload, spot) {
  const el = document.createElement("div");
  el.className = "spawn";
  el.style.left = `${spot.x}px`;
  el.style.top  = `${spot.y}px`;
  el.style.setProperty("--rot", `${randInt(-14, 14)}deg`);

  if (payload.kind === "image") {
    const size = randInt(110, 210);
    el.classList.add("card");
    el.style.width  = `${size}px`;
    el.style.height = `${Math.round(size * (0.8 + Math.random() * 0.7))}px`;

    const img = document.createElement("img");
    img.src = payload.url;
    img.alt = payload.label;
    img.loading = "eager";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => el.remove());

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = payload.label;

    el.append(img, tag);
  } else {
    el.classList.add("quote");
    el.style.width = `${randInt(220, 300)}px`;

    const p = document.createElement("p");
    p.textContent = payload.text;

    const cite = document.createElement("cite");
    cite.textContent = payload.author;

    el.append(p, cite);
  }

  return el;
}

function makeOops(apiName, spot, reason) {
  const el = document.createElement("div");
  el.className = "spawn oops";
  el.style.left = `${spot.x}px`;
  el.style.top  = `${spot.y}px`;
  el.style.setProperty("--rot", `${randInt(-10, 10)}deg`);

  if (reason) {
    el.style.width = `${randInt(220, 300)}px`;

    const p = document.createElement("p");
    p.textContent = reason;

    const small = document.createElement("small");
    small.textContent = `no-as-a-service · ${apiName} failed`;

    el.append(p, small);
  } else {
    // fallback: no-as-a-service was too slow or rate-limited
    el.textContent = `${apiName} let us down 💔`;
  }

  return el;
}

/* ------------------------------------------------------------
   the main event
   ------------------------------------------------------------ */

// resolve once the image has loaded/decoded, errored, or the deadline passes
function preloadImage(url, deadline) {
  return new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, Math.max(0, deadline - performance.now()));
    img.onload = finish;
    img.onerror = finish;
    img.src = url;
  });
}

// fetch a rejection reason, but never wait past the batch deadline
async function fetchNoReason(deadline) {
  const remaining = deadline - performance.now();
  if (remaining <= 0) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), remaining);
  try {
    const res = await fetch(NO_API_URL, { signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    return data.reason || null;
  } catch {
    return null; // timed out, rate-limited, or offline → use the fallback
  } finally {
    clearTimeout(timer);
  }
}

// fetch one payload and build its element (not attached yet)
async function buildOne(spot) {
  const api = pick(APIS);
  try {
    const payload = await api.run();
    return { el: makeCard(payload, spot), payload, ok: true };
  } catch (err) {
    console.warn(`[${api.name}]`, err);
    return { spot, apiName: api.name, payload: null, ok: false };
  }
}

async function chaos() {
  clicks++;
  clickCount.textContent = clicks;
  hint.classList.add("hide");

  const spots = randomSpots(SPAWNS_PER_CLICK);

  // 1. fire every request at once
  const built = await Promise.all(spots.map((spot) => buildOne(spot)));

  // 2. give images a moment to load, and let failed calls fetch a
  //    rejection reason — both capped by the same deadline
  const deadline = performance.now() + SPAWN_BUFFER_MS;
  await Promise.all(
    built.map((b) => {
      if (b.ok) {
        return b.payload.kind === "image"
          ? preloadImage(b.payload.url, deadline)
          : null;
      }
      return fetchNoReason(deadline).then((reason) => {
        b.el = makeOops(b.apiName, b.spot, reason);
      });
    })
  );

  // 3. paint the entire batch in a single frame
  const frag = document.createDocumentFragment();
  built.forEach((b) => frag.appendChild(b.el));
  stage.appendChild(frag);

  built.forEach((b) => (b.ok ? spawns++ : fails++));
  spawnCount.textContent = spawns;
  failCount.textContent = fails;
  trimStage();
}

/* ------------------------------------------------------------
   wiring
   ------------------------------------------------------------ */

document.addEventListener("click", (e) => {
  // let the buttons do their own thing
  if (e.target.closest("button")) return;
  chaos();
});

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "Enter") {
    e.preventDefault();
    chaos();
  }
});

clearBtn.addEventListener("click", () => {
  stage.replaceChildren();
  clicks = spawns = fails = 0;
  clickCount.textContent = spawnCount.textContent = failCount.textContent = "0";
  hint.classList.remove("hide");
});

autoBtn.addEventListener("click", () => {
  if (autoTimer) {
    clearInterval(autoTimer);
    autoTimer = null;
    autoBtn.classList.remove("on");
    autoBtn.textContent = "auto: off";
  } else {
    autoTimer = setInterval(chaos, AUTO_INTERVAL_MS);
    autoBtn.classList.add("on");
    autoBtn.textContent = "auto: on";
  }
});
