const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}

const themeToggle = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');

function setTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";

  if (themeToggle) {
    const nextTheme = isDark ? "light" : "dark";
    const label = `Switch to ${nextTheme} theme`;
    themeToggle.setAttribute("aria-label", label);
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.title = label;
  }

  if (themeColor) {
    themeColor.content = isDark ? "#111315" : "#f5f1e8";
  }
}

setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function storedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch (error) {
    return null;
  }
}

// Follow system appearance changes until the visitor picks a theme with the toggle.
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
  if (!storedTheme()) {
    setTheme(event.matches ? "dark" : "light");
  }
});

themeToggle?.addEventListener("click", (event) => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  if (event.detail && !reduceMotion.matches && document.startViewTransition && !document.documentElement.classList.contains("rippling")) {
    const root = document.documentElement;
    root.style.setProperty("--origin", `${event.clientX}px ${event.clientY}px`);
    root.classList.add("rippling");
    document.startViewTransition(() => setTheme(nextTheme)).finished.finally(() => root.classList.remove("rippling"));
  } else {
    setTheme(nextTheme);
  }

  try {
    localStorage.setItem("theme", nextTheme);
  } catch (error) {
    // The selected theme still applies when storage is unavailable.
  }
});

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const marble = document.querySelector(".marble");
const pointer = matchMedia("(hover: hover) and (pointer: fine)");

try {
  if (!sessionStorage.getItem("sealed")) {
    document.querySelector(".brand-monogram")?.classList.add("stamp");
    sessionStorage.setItem("sealed", "1");
  }
} catch {
  // A static seal also works in storage-restricted browsers.
}

function followPointer(event) {
  const x = event.clientX / innerWidth - 0.5;
  const y = Math.min(1, event.pageY / marble.offsetHeight) - 0.5;
  marble.style.setProperty("--drift", `${-12 * x}px ${-10 * y}px`);
}

function syncMotion() {
  document.removeEventListener("pointermove", followPointer);
  if (marble && pointer.matches && !reduceMotion.matches) {
    document.addEventListener("pointermove", followPointer, { passive: true });
  } else if (marble) {
    marble.style.removeProperty("--drift");
  }
  document.querySelectorAll("video[autoplay]").forEach((video) => {
    if (reduceMotion.matches) video.pause();
    else video.play().catch(() => {}); // The poster remains visible if playback is blocked.
  });
}
reduceMotion.addEventListener("change", syncMotion);
pointer.addEventListener("change", syncMotion);
syncMotion();

const clock = document.querySelector(".clock time");
if (clock) {
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit"
  });
  function tick() {
    const now = new Date();
    const time = format.format(now);
    clock.textContent = time;
    clock.dateTime = now.toISOString();
    const hour = Number(time.slice(0, 2));
    clock.parentElement.classList.toggle("night", hour < 6 || hour >= 18);
  }
  tick();
  setInterval(tick, 10000);
}

// Frets run from the lowest string to the highest. -1 means muted.
function setupDiagram(demo) {
  const shapes = {
    Guitar: { Cmaj7: [-1,3,2,0,0,0], Am: [-1,0,2,2,1,0], Dm: [-1,-1,0,2,3,1], G: [3,2,0,0,0,3] },
    Bass: { Cmaj7: [-1,3,2,4], Am: [5,3,2,5], Dm: [-1,5,3,2], G: [3,2,0,0] }
  };
  const svg = demo.querySelector("svg");
  function draw(tag, attrs) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    svg.append(node);
    return node;
  }
  const lines = Array.from({length: 6}, (_, i) =>
    draw("line", {y1: 30 + 36*i, y2: 30 + 36*i, "stroke-width": i ? 1 : 4}));
  const strings = Array.from({length: 6}, () => ({
    wire: draw("line", {y1: 30, y2: 210}),
    note: draw("text", {y: 231}),
    mark: draw("text", {y: 19}),
    dot: draw("circle", {r: 10})
  }));

  function render() {
    const instrument = demo.querySelector('[name="instrument"]:checked').value;
    const chord = demo.querySelector('[name="chord"]:checked').value;
    const frets = shapes[instrument][chord];
    const left = 120 - (frets.length - 1) * 18;
    const description = frets.map(f => f < 0 ? "muted" : f || "open").join(", ");
    demo.querySelector("strong").textContent = chord;
    demo.querySelector("small").textContent = instrument;
    svg.setAttribute("aria-label", `${chord} on ${instrument}, low to high: ${description}`);
    for (const line of lines) {
      line.setAttribute("x1", left);
      line.setAttribute("x2", 240 - left);
    }
    strings.forEach(({wire, note, mark, dot}, i) => {
      const x = left + i*36;
      const fret = frets[i];
      wire.style.opacity = fret === undefined ? 0 : 1;
      wire.setAttribute("x1", x);
      wire.setAttribute("x2", x);
      note.setAttribute("x", x);
      note.textContent = fret === undefined ? "" : "EADGBE"[i];
      mark.setAttribute("x", x);
      mark.textContent = fret === -1 ? "×" : fret === 0 ? "○" : "";
      dot.style.opacity = fret > 0 ? 1 : 0;
      dot.style.transform = `translate(${x}px, ${fret > 0 ? 12 + fret*36 : 14}px)`;
    });
  }
  demo.addEventListener("change", render);
  render();
  demo.hidden = false;
  if (location.hash === "#demo") demo.scrollIntoView({behavior: "instant"});
}

const demo = document.querySelector("#demo");
if (demo) setupDiagram(demo);
