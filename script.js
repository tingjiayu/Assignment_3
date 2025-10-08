const scenes = [
  {
    year: 2017,
    gif: "m1.GIF",
    audio: "childmemory.wav",
    text: "A slow carousel turns in pastel light laughter spins and fades into summer air.",
  },
  {
    year: 2019,
    gif: "m2.GIF",
    audio: "m2.wav",
    text: "Morning footsteps on the narrow road to school; the air smells of dew and chalk dust.",
  },
  {
    year: 2021,
    gif: "m3.GIF",
    audio: "m3.mp3",
    text: "Clouds drift beneath the wings a faraway place ahead.",
  },
  {
    year: 2023,
    gif: "m4.GIF",
    audio: "m4.wav",
    text: "Warm grass, open books, and laughter shared with friends who make the world softer.",
  },
  {
    year: 2024,
    gif: "m5.GIF",
    audio: "m5.wav",
    text: "The road hums quietly as the sun slips away, a sunset caught through a moving window.",
  },
];

const intro = document.getElementById("intro");
const startBtn = document.getElementById("startBtn");
const rail = document.getElementById("rail");
const topbar = document.getElementById("topbar");
const listenBtn = document.getElementById("listenBtn");
const timeDistance = document.getElementById("timeDistance");
const yearOverlay = document.getElementById("yearOverlay");
const hProgress = document.getElementById("hProgress");
const hProgressFill = document.getElementById("hProgressFill");

const player = new Tone.Player({ loop: true, autostart: false });
const filter = new Tone.Filter({ type: "lowpass", frequency: 10000 });
const reverb = new Tone.Reverb({ decay: 3, wet: 0.2 });
player.chain(filter, reverb, Tone.Destination);

let listening = false;
let currentIndex = 0;
let currentAudioIndex = -1;
let audioSwitchTimer = null;

function switchAudioTo(index) {
  const scene = scenes[index];
  if (!scene) return;

  if (audioSwitchTimer) clearTimeout(audioSwitchTimer);
  audioSwitchTimer = setTimeout(async () => {
    try {
      await Tone.start();
      player.stop();
      await player.load(scene.audio);
      player.start();
      currentAudioIndex = index;
    } catch (e) {
      currentAudioIndex = -1;
    }
  }, 120);
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const map = (x, a, b, c, d) => c + clamp((x - a) / (b - a), 0, 1) * (d - c);
const yearsAgo = (y) => new Date().getFullYear() - y;

const AGO = scenes.map((s) => yearsAgo(s.year));
const AGO_MIN = Math.min(...AGO);
const AGO_MAX = Math.max(...AGO);

function buildPanels() {
  rail.innerHTML = "";
  scenes.forEach((s, i) => {
    const panel = document.createElement("section");
    panel.className = "panel";
    panel.dataset.index = i;
    panel.dataset.year = s.year;

    panel.innerHTML = `
        <img class="bg" src="${s.gif}" alt="memory ${i + 1}" />
        <div class="overlay"></div>
        <div class="caption">${s.text}</div>
        <div class="scroll-hint" aria-hidden="true">scroll</div>

      `;
    rail.appendChild(panel);
  });
}

function applyTimeMapping(index) {
  const s = scenes[index];
  const yrs = yearsAgo(s.year);

  timeDistance.textContent = `Time distance: ${yrs} year${
    yrs === 1 ? "" : "s"
  } ago`;

  const blurPx = Math.round(map(yrs, AGO_MIN, AGO_MAX, 8, 24));
  const panel = rail.children[index];

  const ov = panel.querySelector(".overlay");
  if (ov) ov.style.setProperty("--blur", `${blurPx}px`);

  filter.frequency.value = Math.round(map(yrs, AGO_MIN, AGO_MAX, 12000, 1800));
  reverb.wet.value = map(yrs, AGO_MIN, AGO_MAX, 0.12, 0.45);

  const r = Math.round(map(yrs, AGO_MIN, AGO_MAX, 220, 160));
  panel.style.setProperty("--r1", `${r}px`);
}

async function enterListen() {
  await Tone.start();

  listening = true;
  rail.children[currentIndex].classList.add("listen");

  switchAudioTo(currentIndex);
}
function exitListen() {
  try {
    player.stop();
  } catch (e) {}
  listening = false;
  rail.children[currentIndex].classList.remove("listen");
  applyTimeMapping(currentIndex);
}

function currentPanel() {
  return rail.children[currentIndex];
}
function currentOverlay() {
  const p = currentPanel();
  return p ? p.querySelector(".overlay") : null;
}

function wireMouseSpotlight() {
  const spot = { x: innerWidth / 2, y: innerHeight / 2 };
  const target = { x: spot.x, y: spot.y };
  const ease = 0.15;

  function updateTarget(clientX, clientY) {
    const p = currentPanel();
    if (!p) return;
    const rect = p.getBoundingClientRect();
    target.x = clientX - rect.left;
    target.y = clientY - rect.top;
  }

  document.addEventListener(
    "pointermove",
    (e) => updateTarget(e.clientX, e.clientY),
    { passive: true }
  );
  document.addEventListener(
    "mousemove",
    (e) => updateTarget(e.clientX, e.clientY),
    { passive: true }
  );
  document.addEventListener(
    "touchmove",
    (e) => {
      if (!e.touches?.length) return;
      const t = e.touches[0];
      updateTarget(t.clientX, t.clientY);
    },
    { passive: true }
  );

  function loop() {
    const ov = currentOverlay();
    if (ov) {
      spot.x += (target.x - spot.x) * ease;
      spot.y += (target.y - spot.y) * ease;
      ov.style.setProperty("--mx", `${spot.x}px`);
      ov.style.setProperty("--my", `${spot.y}px`);
    }
    requestAnimationFrame(loop);
  }
  loop();
}

function onScroll() {
  const vw = innerWidth;
  const x = rail.scrollLeft;

  const idx = clamp(Math.round(x / vw), 0, scenes.length - 1);
  if (idx !== currentIndex) {
    currentIndex = idx;

    yearOverlay.classList.add("active");
    setTimeout(() => yearOverlay.classList.remove("active"), 200);
    applyTimeMapping(currentIndex);

    if (listening) {
      [...rail.children].forEach((p) => p.classList.remove("listen"));
      rail.children[currentIndex].classList.add("listen");
      switchAudioTo(currentIndex);
    }
  }
  function startClock() {
    const clockEl = document.getElementById("currentTime");

    function updateClock() {
      const now = new Date(Date.now());
      const h = String(now.getHours()).padStart(2, "0");
      const m = String(now.getMinutes()).padStart(2, "0");
      const s = String(now.getSeconds()).padStart(2, "0");
      clockEl.textContent = `${h}:${m}:${s}`;
    }

    updateClock();
    setInterval(updateClock, 1000);
  }

  [...rail.children].forEach((p, i) => {
    const left = Math.abs(rail.scrollLeft - i * vw);
    if (left < vw * 0.5) p.classList.add("is-visible");
    else p.classList.remove("is-visible");
  });

  const prog = clamp(x / (vw * (scenes.length - 1)), 0, 1);
  hProgressFill.style.width = `${prog * 100}%`;
}

startBtn.addEventListener("click", () => {
  intro.classList.add("hidden");
  topbar.classList.remove("hidden");
  rail.classList.remove("hidden");
  hProgress.classList.remove("hidden");

  buildPanels();
  wireMouseSpotlight();
  applyTimeMapping(0);
  onScroll();
});

listenBtn.addEventListener("click", () =>
  listening ? exitListen() : enterListen()
);
rail.addEventListener("scroll", onScroll, { passive: true });

window.addEventListener(
  "wheel",
  (e) => {
    if (e.deltaY && !e.ctrlKey) {
      rail.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  },
  { passive: false }
);

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") rail.scrollLeft += innerWidth;
  if (e.key === "ArrowLeft") rail.scrollLeft -= innerWidth;
});

setInterval(() => {
  const now = Date.now();
  const ov = document.querySelector(".panel.is-visible .overlay");
  if (ov) {
    const drift = Math.sin(now / 2000) * 1.2;
    const currentBlur =
      parseFloat(getComputedStyle(ov).getPropertyValue("--blur")) || 16;
    ov.style.setProperty("--blur", `${currentBlur + drift}px`);
  }
}, 1000);

(function injectClockPill() {
  const bar = document.getElementById("topbar");
  const ref = document.getElementById("timeDistance");
  if (!bar || !ref) return;
  if (document.getElementById("currentTime")) return;

  const pill = document.createElement("div");
  pill.className = "pill";
  pill.id = "currentTime";
  pill.textContent = "--:--:--";
  bar.insertBefore(pill, ref);
})();

function diffYM(fromYear) {
  const now = new Date(Date.now());
  const from = new Date(fromYear, 0, 1);
  let years = now.getFullYear() - from.getFullYear();
  let months = now.getMonth() - from.getMonth();
  if (months < 0) {
    years--;
    months += 12;
  }
  return { years, months };
}

function startTemporalLink() {
  const clockEl = document.getElementById("currentTime");
  if (!clockEl) return;

  function baseBlurFor(idx) {
    const yrs = new Date(Date.now()).getFullYear() - scenes[idx].year;
    return Math.round(map(yrs, AGO_MIN, AGO_MAX, 8, 24));
  }
  function baseAudioFor(idx) {
    const yrs = new Date(Date.now()).getFullYear() - scenes[idx].year;
    return {
      freq: Math.round(map(yrs, AGO_MIN, AGO_MAX, 12000, 1800)),
      wet: map(yrs, AGO_MIN, AGO_MAX, 0.12, 0.45),
    };
  }

  function tick() {
    const now = new Date(Date.now());
    const pad = (n) => String(n).padStart(2, "0");

    clockEl.textContent = `${pad(now.getHours())}:${pad(
      now.getMinutes()
    )}:${pad(now.getSeconds())}`;

    const scene = scenes[currentIndex];
    const { years, months } = diffYM(scene.year);
    timeDistance.textContent = `Time distance: ${years}y ${months}m ago`;

    const panel = rail.children[currentIndex];
    const ov = panel?.querySelector(".overlay");
    if (ov) {
      const breath = Math.sin((now.getSeconds() / 60) * 2 * Math.PI) * 2;
      const b = baseBlurFor(currentIndex) + breath;
      ov.style.setProperty("--blur", `${Math.max(0, b).toFixed(2)}px`);

      const hour = now.getHours();
      const dayFactor = (Math.cos((hour / 24) * 2 * Math.PI) + 1) / 2;
      const alpha = 0.22 + 0.14 * (1 - dayFactor);
      ov.style.background = `rgba(20,18,22,${alpha.toFixed(3)})`;
    }

    const base = baseAudioFor(currentIndex);
    const hour = now.getHours();
    const dayFactor = (Math.cos((hour / 24) * 2 * Math.PI) + 1) / 2;
    const freqAdj = Math.round((dayFactor - 0.5) * 600);
    const wetAdj = 0.06 * (1 - dayFactor);
    filter.frequency.value = clamp(base.freq + freqAdj, 500, 14000);
    reverb.wet.value = clamp(base.wet + wetAdj, 0, 0.7);
  }

  tick();
  setInterval(tick, 1000);
}

startBtn.addEventListener("click", startTemporalLink);
