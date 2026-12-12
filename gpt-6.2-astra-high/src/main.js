import "./style.css";
import { makeFilm } from "./film.js";
import { Soundtrack } from "./sound.js";
const $ = (s) => document.querySelector(s),
  icons = {
    play: '<path d="m7 4 11 8-11 8Z"/>',
    pause: '<path d="M8 5v14m8-14v14" stroke-width="3"/>',
    restart: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
    camera:
      '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>',
    orbit:
      '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(-36 12 12)"/><path d="m15 3 2 2 2-1"/>',
    soundOff: '<path d="M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5"/>',
    soundOn:
      '<path d="M3 9h4l5-4v14l-5-4H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    film: '<rect x="2" y="5" width="20" height="14" rx="1"/><path d="M6 5v14M18 5v14M2 10h4m-4 4h4m12-4h4m-4 4h4"/>',
  };
const svg = (k) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[k]}</svg>`;
document
  .querySelectorAll("[data-icon]")
  .forEach((n) => (n.innerHTML = svg(n.dataset.icon)));
const chapters = [
    ["Приближение", 0, "I"],
    ["Погоня", 12, "II"],
    ["Перестрелка", 26, "III"],
    ["Каньон", 40, "IV"],
  ],
  fmt = (t) => `00:${String(Math.floor(t)).padStart(2, "0")}`;
$("#chapters").innerHTML = chapters
  .map(
    ([name, t], i) =>
      `<button class="chapter" data-chapter="${i}"><span class="number">0${i + 1}</span><span class="ctitle">${name}</span><span class="stamp">${fmt(t)}</span></button>`,
  )
  .join("");
let film,
  t = 0,
  playing = false,
  free = false,
  audio = false,
  poster = true,
  previous = performance.now(),
  dragging = false,
  dirty = true,
  lastChapter = -1;
const snd = new Soundtrack();
function noWebGL() {
  playing = false;
  snd.mute();
  $("#fallback").hidden = false;
  $("#status").textContent = "WebGL недоступен";
  document.querySelectorAll("button,input").forEach((n) => (n.disabled = true));
}
try {
  film = makeFilm($("#scene"));
} catch (err) {
  console.error(err);
  noWebGL();
}
$("#scene").addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  noWebGL();
});
$("#scene").addEventListener("webglcontextrestored", () => location.reload());
function view() {
  const chapter = chapters.findLastIndex((c) => t >= c[1]);
  if (chapter !== lastChapter) {
    lastChapter = chapter;
    document.querySelectorAll(".chapter").forEach((el, i) => {
      el.classList.toggle("active", i === chapter);
      el.setAttribute("aria-current", i === chapter ? "step" : "false");
    });
    $("#act-tag").textContent =
      `${chapters[chapter][2]}  /  ${chapters[chapter][0].toUpperCase()}`;
  }
  $("#time").textContent = fmt(t);
  $("#seek").value = t;
  $("#seek").style.setProperty("--progress", `${(t / 52) * 100}%`);
  $("#seek").setAttribute("aria-valuetext", `${fmt(t)} из 00:52`);
  $("#screen").classList.toggle("immersive", !poster || free);
  $("#screen").classList.toggle("free-view", free);
  $("#screen").style.setProperty(
    "--fade",
    !poster && !free
      ? t > 51
        ? (t - 51) * 0.88
        : t < 1
          ? (1 - t) * 0.88
          : 0
      : 0,
  );
}
function ui() {
  view();
  if (!film) return;
  $("#status").textContent = free
    ? "Свободная камера · перетащите для обзора"
    : playing
      ? "Идёт показ"
      : poster
        ? "Готов к показу"
        : "Показ приостановлен";
  $("#start").setAttribute("aria-pressed", String(playing));
  $("#pause").setAttribute("aria-pressed", String(!playing && !poster));
  $("#cinema").setAttribute("aria-pressed", String(!free));
  $("#free").setAttribute("aria-pressed", String(free));
  $("#sound").setAttribute("aria-pressed", String(audio));
  $("#sound span").textContent = audio ? "Звук вкл." : "Звук выкл.";
  $("#sound i").innerHTML = svg(audio ? "soundOn" : "soundOff");
  dirty = true;
}
async function syncSound() {
  if (!audio || !playing) {
    snd.mute();
    return;
  }
  try {
    await snd.unlock();
    if (!audio || !playing) snd.mute();
  } catch {
    audio = false;
    ui();
    $("#status").textContent = "Звук недоступен в этом браузере";
  }
}
function start() {
  if (!film) return;
  poster = false;
  playing = true;
  previous = performance.now();
  syncSound();
  ui();
}
function pause() {
  if (!playing) return;
  playing = false;
  snd.mute();
  ui();
}
function restart() {
  if (!film) return;
  t = 0;
  poster = !playing;
  snd.reset();
  previous = performance.now();
  ui();
}
function seek(v) {
  t = Math.min(51.99, Math.max(0, +v));
  poster = false;
  previous = performance.now();
  snd.reset();
  ui();
}
function camera(v) {
  free = v;
  film.setFree(v);
  ui();
}
$("#start").onclick = start;
$("#pause").onclick = pause;
$("#restart").onclick = restart;
$("#cinema").onclick = () => camera(false);
$("#free").onclick = () => camera(true);
$("#sound").onclick = async () => {
  audio = !audio;
  ui();
  if (audio) {
    try {
      await snd.unlock();
      if (!playing || !audio) snd.mute();
    } catch {
      audio = false;
      ui();
      $("#status").textContent = "Звук недоступен в этом браузере";
    }
  } else snd.mute();
};
$("#chapters").onclick = (e) => {
  const el = e.target.closest("button");
  if (el) seek(chapters[+el.dataset.chapter][1]);
};
$("#seek").oninput = (e) => seek(e.target.value);
$("#seek").onpointerdown = () => {
  dragging = true;
  snd.mute();
};
window.addEventListener("pointerup", () => {
  if (dragging) {
    dragging = false;
    previous = performance.now();
    syncSound();
  }
});
window.addEventListener("keydown", (e) => {
  if (
    !film ||
    e.repeat ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.target.matches("input,textarea")
  )
    return;
  if (e.code === "Space" && !e.target.closest("button,a")) {
    e.preventDefault();
    playing ? pause() : start();
  } else if (e.code === "KeyR") {
    e.preventDefault();
    restart();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && playing) pause();
});
window.addEventListener("resize", () => (dirty = true));
new ResizeObserver(() => (dirty = true)).observe($("#screen"));
ui();
function frame(now) {
  const dt = Math.max(0, (now - previous) / 1000);
  previous = now;
  if (playing && !dragging) {
    t = (t + dt) % 52;
    if (audio) snd.tick(t);
    view();
  }
  if (film && !document.hidden && (dirty || playing || free)) {
    film.render(t, poster);
    dirty = false;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
