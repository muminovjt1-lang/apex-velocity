import { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "motion/react";
import {
  Play,
  Warehouse,
  Trophy,
  Settings2,
  Gamepad2,
  Maximize,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ArrowLeft,
  Pause,
  Camera,
  Volume2,
  VolumeX,
  Flag,
  Zap,
  RotateCcw,
  CarFront,
  CircleHelp,
  Globe,
  Paintbrush,
  Check,
  Route,
} from "lucide-react";
import { cars, tracks, modes, defaults, type Options } from "./config";
import { useGame } from "./store";
import { keys } from "./input";
import { tone, unlock } from "./audio";
import type { Race } from "./physics";
import "@fontsource/orbitron/latin-900.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-900-italic.css";
import "./style.css";
function failure() {
  const box =
    document.getElementById("loading") ||
    document.body.appendChild(document.createElement("div"));
  box.id = "loading";
  box.innerHTML =
    '<p>Could not start. Check WebGL 2 and your connection.</p><button type="button" onclick="location.reload()">Retry</button>';
}
const Scene = lazy(() =>
  import("./Scene")
    .then((m) => {
      const bar = document.querySelector("progress");
      if (bar) bar.value = 2;
      return m;
    })
    .catch((e) => {
      failure();
      throw e;
    }),
);
const mount = document.getElementById("root")!;
if (!document.createElement("canvas").getContext("webgl2")) failure();
else createRoot(mount).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  void navigator.serviceWorker.register("/sw.js").catch(() => {});
function full() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
function cycle(r: Race) {
  r.camera = (r.camera + 1) % 4;
}
const pad = (x: number) => String(x).padStart(2, "0");
const time = (x: number) =>
  x
    ? pad(Math.floor(x / 60)) +
      ":" +
      pad(Math.floor(x % 60)) +
      "." +
      String(Math.floor(x * 100) % 100).padStart(2, "0")
    : "--:--.--";
const modeUz = [
  "Tezkor poyga",
  "Erkin haydash",
  "Vaqt sinovi",
  "Drift sinovi",
  "Cheksiz yo‘l",
];
function App() {
  const { o, set, page, go, start, pause, paused, r, finish } = useGame();
  const [, frame] = useState(0);
  const tr = (en: string, uz: string) => (o.uz ? uz : en);
  const car = cars[o.car],
    paint = o.custom[o.car];
  const home = () => go("home");
  const adjust = (a: Partial<typeof paint>) =>
    set({ custom: o.custom.map((p, i) => (i === o.car ? { ...p, ...a } : p)) });
  const garage = page === "garage";
  const names = o.uz ? modeUz : modes;
  const labels: Record<string, string> = {
    garage: tr("Garage", "Garaj"),
    records: tr("Records", "Rekordlar"),
    controls: tr("Controls", "Boshqaruv"),
    settings: tr("Settings", "Sozlamalar"),
    setup: tr("Play", "O‘ynash"),
  };
  useEffect(() => {
    document.documentElement.lang = o.uz ? "uz" : "en";
  }, [o.uz]);
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      const { r, o, page, pause, go, set } = useGame.getState();
      if (r) e.preventDefault();
      keys.add(e.code);
      if (e.repeat) return;
      unlock();
      if (e.code === "KeyF") full();
      if (e.code === "Escape") {
        if (page === "drive") pause();
        else go("home");
      }
      if (!r) return;
      if (e.code === "KeyC") cycle(r);
      if (e.code === "KeyR") r.reset();
      if (e.code === "KeyH") tone(o, 355, 0.42, false, "square");
      if (e.code === "KeyL") {
        const custom = o.custom.map((p, i) =>
          i === o.car ? { ...p, lights: !p.lights } : p,
        );
        r.o.custom = custom;
        set({ custom });
      }
    }
    function up(e: KeyboardEvent) {
      keys.delete(e.code);
    }
    function blur() {
      keys.clear();
      const g = useGame.getState();
      if (g.r && !g.paused) g.pause();
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    window.addEventListener("pointerdown", unlock);
    let last = "",
      id = 0;
    function poll() {
      const pad = navigator.getGamepads?.()[0],
        g = useGame.getState();
      const pressed = [9, 2, 3].filter((i) => pad?.buttons[i]?.pressed).join();
      if (pressed && pressed !== last && g.r) {
        if (pressed === "9") g.pause();
        if (pressed === "2") cycle(g.r);
        if (pressed === "3") g.r.reset();
      }
      last = pressed;
      id = requestAnimationFrame(poll);
    }
    poll();
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      window.removeEventListener("pointerdown", unlock);
    };
  }, []);
  function toggle(label: string, v: boolean, fn: () => void) {
    return (
      <button type="button" className="row" onClick={fn}>
        {label}
        <i className={v ? "on" : ""}>{v ? <Check size={16} /> : null}</i>
      </button>
    );
  }
  function choose(
    label: string,
    key: keyof Options,
    items: string[],
    values = items.map((_, i) => i),
  ) {
    return (
      <label className="row">
        {label}
        <select
          value={Number(o[key])}
          onChange={(e) => set({ [key]: +e.target.value })}
        >
          {items.map((v, i) => (
            <option key={v} value={values[i]}>
              {v}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function slider(label: string, key: keyof Options, min = 0, max = 100) {
    return (
      <label className="row">
        {label}
        <input
          type="range"
          min={min}
          max={max}
          value={Number(o[key])}
          onChange={(e) => set({ [key]: +e.target.value })}
        />
        {String(o[key])}%
      </label>
    );
  }
  const switchCar = (inc: number) => set({ car: (o.car + inc + 12) % 12 });
  const selector = (
    <div className="selector">
      <button
        type="button"
        aria-label="Previous car"
        onClick={() => switchCar(-1)}
      >
        <ChevronLeft />
      </button>
      <button type="button" onClick={() => go(garage ? "home" : "garage")}>
        <small>
          {tr("Selected car", "Tanlangan mashina")}　{pad(o.car + 1)} / 12
        </small>
        <strong>{car.name}</strong>
      </button>
      <button type="button" aria-label="Next car" onClick={() => switchCar(1)}>
        <ChevronRight />
      </button>
    </div>
  );
  const language = (
    <button type="button" title="Language" onClick={() => set({ uz: !o.uz })}>
      <Globe size={18} />
      {o.uz ? "UZ" : "EN"}
    </button>
  );
  const expand = (
    <button type="button" title="Fullscreen" onClick={full}>
      <Maximize />
    </button>
  );
  const difficulty = choose(
    tr("Difficulty", "Qiyinlik"),
    "difficulty",
    o.uz ? ["Oson", "O‘rta", "Qiyin"] : ["Easy", "Normal", "Hard"],
  );
  return (
    <>
      <div
        className={
          "scene " +
          (garage ? "showroom" : "") +
          (r && o.fx && r.boost ? " boost" : "")
        }
      >
        <Suspense>
          <Scene
            o={o}
            garage={garage}
            paused={paused}
            r={r}
            tick={() => {
              if (r?.done) finish();
              frame((x) => x + 1);
            }}
          />
        </Suspense>
      </div>
      {!r && (
        <motion.main
          key={page}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: o.reduced ? 0 : 0.25 }}
          className={page}
        >
          <header>
            {page === "home" ? (
              <div className="brand">
                <img src="/icon.svg" alt="AV" />
                <span>
                  APEX <em>VELOCITY</em>
                </span>
              </div>
            ) : (
              <button type="button" onClick={home}>
                <ArrowLeft />
                {tr("Back", "Orqaga")}
              </button>
            )}
            <div className="flex gap-2">
              {language}
              <button
                type="button"
                title="Sound"
                onClick={() => set({ master: o.master ? 0 : 55 })}
              >
                {o.master ? <Volume2 /> : <VolumeX />}
              </button>
              {expand}
            </div>
          </header>
          {page === "home" ? (
            <>
              <section className="hero">
                <h1>
                  APEX
                  <br />
                  <span>VELOCITY</span>
                </h1>
                <div className="tag">
                  <b /> {tr("Own the road.", "Yo‘l seniki.")}
                </div>
                <nav>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => go("setup")}
                  >
                    <Play fill="currentColor" />
                    {labels.setup}
                    <ChevronsRight className="ml-auto" />
                  </button>
                  <button type="button" onClick={() => go("garage")}>
                    <Warehouse />
                    {labels.garage}
                    <ChevronRight className="ml-auto" />
                  </button>
                  <button type="button" onClick={() => go("records")}>
                    <Trophy />
                    {labels.records}
                    <ChevronRight className="ml-auto" />
                  </button>
                  <button type="button" onClick={() => go("settings")}>
                    <Settings2 />
                    {labels.settings}
                    <ChevronRight className="ml-auto" />
                  </button>
                  <button type="button" onClick={() => go("controls")}>
                    <Gamepad2 />
                    {labels.controls}
                    <ChevronRight className="ml-auto" />
                  </button>
                </nav>
              </section>
              {selector}
              <footer>
                <button type="button" onClick={() => start(true)}>
                  <CircleHelp size={19} />
                  {tr("Driving tutorial", "Haydash darsi")}
                </button>
              </footer>
            </>
          ) : (
            <>
              <section className="panel">
                <h2>{labels[page]}</h2>
                {garage && (
                  <>
                    <h3>{car.name}</h3>
                    <div className="stats">
                      <span>{car.speed} km/h</span>
                      <span>{car.hp} HP</span>
                      <span>{car.mass} kg</span>
                      <span>{car.awd ? "AWD" : "RWD"}</span>
                    </div>
                    <label className="row">
                      <Paintbrush />
                      {tr("Paint", "Rang")}
                      <input
                        type="color"
                        value={paint.color}
                        onChange={(e) => adjust({ color: e.target.value })}
                      />
                    </label>
                    <div className="swatches">
                      {[
                        "#ff510a",
                        "#eb1331",
                        "#ffd500",
                        "#38ed79",
                        "#00dafa",
                        "#2151ff",
                        "#af37fd",
                        "#ffffff",
                        "#242632",
                      ].map((color) => (
                        <button
                          type="button"
                          key={color}
                          aria-label={color}
                          style={{ background: color }}
                          onClick={() => adjust({ color })}
                        >
                          {color === paint.color && <Check />}
                        </button>
                      ))}
                    </div>
                    {toggle(
                      tr("Matte finish", "Jilosiz rang"),
                      paint.matte,
                      () => adjust({ matte: !paint.matte }),
                    )}
                    <label className="row">
                      {tr("Wheels", "Disklar")}
                      <select
                        value={paint.rims}
                        onChange={(e) => adjust({ rims: +e.target.value })}
                      >
                        {["Carbon", "Chrome", "Gold"].map((v, i) => (
                          <option value={i} key={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="row">
                      {tr("Brake calipers", "Tormoz rangi")}
                      <input
                        type="color"
                        value={paint.caliper}
                        onChange={(e) => adjust({ caliper: e.target.value })}
                      />
                    </label>
                    {toggle(tr("Tint", "Qoraytirish"), paint.tint, () =>
                      adjust({ tint: !paint.tint }),
                    )}
                    {toggle(tr("Underglow", "Pastki chiroq"), paint.glow, () =>
                      adjust({ glow: !paint.glow }),
                    )}
                    {toggle(tr("Headlights", "Faralar"), paint.lights, () =>
                      adjust({ lights: !paint.lights }),
                    )}
                    <button
                      type="button"
                      className="row"
                      onClick={() => {
                        for (let i = 0; i < 12; i++)
                          setTimeout(
                            () =>
                              tone(
                                o,
                                car.pitch * (1 + i * 0.27),
                                0.16,
                                false,
                                "sawtooth",
                              ),
                            i * 75,
                          );
                      }}
                    >
                      <Volume2 />
                      {tr("Rev engine", "Motor ovozi")}
                    </button>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => go("setup")}
                    >
                      <Flag />
                      {labels.setup}
                    </button>
                  </>
                )}
                {page === "setup" && (
                  <>
                    <div className="modes">
                      {names.map((v, i) => (
                        <button
                          type="button"
                          className={i === o.mode ? "active" : ""}
                          key={v}
                          onClick={() => set({ mode: i })}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    <label className="row">
                      <Route />
                      {tr("Track", "Trassa")}
                      <select
                        value={o.track}
                        onChange={(e) => set({ track: +e.target.value })}
                      >
                        {tracks.map((t, i) => (
                          <option key={t} value={i}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                    {choose(
                      tr("Weather", "Ob-havo"),
                      "weather",
                      o.uz
                        ? [
                            "Avto",
                            "Quyosh botishi",
                            "Tun",
                            "Yomg‘ir",
                            "Tuman",
                            "Kunduz",
                          ]
                        : ["Auto", "Sunset", "Night", "Rain", "Fog", "Day"],
                    )}
                    {[0, 2].includes(o.mode) &&
                      choose(
                        tr("Laps", "Aylana"),
                        "laps",
                        ["1", "3", "5"],
                        [1, 3, 5],
                      )}
                    {o.mode === 0 && difficulty}
                    <button
                      type="button"
                      className="row"
                      onClick={() => go("garage")}
                    >
                      <CarFront />
                      {car.name}
                      <ChevronRight />
                    </button>
                    <p>
                      {
                        [
                          tr(
                            "Beat seven rivals to the finish.",
                            "Yetti raqibni ortda qoldiring.",
                          ),
                          tr(
                            "No timer. Explore at your own pace.",
                            "Vaqt cheksiz. Erkin haydang.",
                          ),
                          tr(
                            "Set a new best lap.",
                            "Eng yaxshi vaqtni ko‘rsating.",
                          ),
                          tr(
                            "Steer and hold the handbrake to score in 90 seconds.",
                            "90 soniyada rul va qo‘l tormozi bilan drift qiling.",
                          ),
                          tr(
                            "Pass close to traffic. A crash ends the run.",
                            "Mashinalar yonidan yaqin o‘ting. To‘qnashuv o‘yinni tugatadi.",
                          ),
                        ][o.mode]
                      }
                    </p>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => start()}
                    >
                      <Flag />
                      {tr("Start", "Boshlash")}
                      <ChevronsRight className="ml-auto" />
                    </button>
                  </>
                )}
                {page === "settings" && (
                  <>
                    <div className="row">Language / Til {language}</div>
                    {difficulty}
                    {choose(
                      tr("Graphics", "Grafika"),
                      "quality",
                      o.uz
                        ? ["Avto", "Past", "O‘rta", "Yuqori", "Ultra"]
                        : ["Auto", "Low", "Medium", "High", "Ultra"],
                    )}
                    {slider(tr("Resolution", "Aniqlik"), "scale", 50, 150)}
                    {(
                      [
                        "shadows",
                        "reflections",
                        "fx",
                        "shake",
                        "reduced",
                        "assist",
                        "traction",
                      ] as const
                    ).map((k, i) => (
                      <div key={k}>
                        {toggle(
                          (o.uz
                            ? [
                                "Soyalar",
                                "Akslar",
                                "Effektlar",
                                "Kamera tebranishi",
                                "Kam harakat",
                                "Rul yordami",
                                "Tortish nazorati",
                              ]
                            : [
                                "Shadows",
                                "Reflections",
                                "Visual effects",
                                "Camera shake",
                                "Reduced motion",
                                "Steering assist",
                                "Traction assist",
                              ])[i],
                          o[k],
                          () => set({ [k]: !o[k] }),
                        )}
                      </div>
                    ))}
                    {slider(
                      tr("Steering", "Rul sezgirligi"),
                      "sensitivity",
                      40,
                      160,
                    )}
                    {slider(tr("Dead zone", "O‘lik zona"), "dead", 0, 45)}
                    {slider(tr("Master", "Umumiy"), "master")}
                    {slider(tr("Engine", "Motor"), "engine")}
                    {slider(tr("Effects", "Effektlar"), "effects")}
                    {slider(tr("Music", "Musiqa"), "music")}
                    <button
                      type="button"
                      className="row"
                      onClick={() => {
                        if (
                          confirm(
                            tr(
                              "Reset all settings and records?",
                              "Barcha sozlamalar va rekordlar o‘chirilsinmi?",
                            ),
                          )
                        ) {
                          try {
                            tracks.forEach((_, i) => {
                              localStorage.removeItem("av-ghost-" + i);
                            });
                          } catch {}
                          set(structuredClone(defaults));
                        }
                      }}
                    >
                      <RotateCcw />
                      {tr("Reset progress", "Qayta boshlash")}
                    </button>
                  </>
                )}
                {page === "records" &&
                  (Object.keys(o.records).length ? (
                    Object.entries(o.records).map(([key, v]) => {
                      const [m, t] = key.split("-").map(Number);
                      return (
                        <div className="row" key={key}>
                          {names[m]} · {tracks[t]}
                          <em>{m >= 3 ? Math.floor(v) : time(v)}</em>
                        </div>
                      );
                    })
                  ) : (
                    <p>
                      {tr(
                        "Finish a race or challenge to save your first record.",
                        "Rekord uchun poyga yoki sinovni yakunlang.",
                      )}
                    </p>
                  ))}
                {page === "controls" && (
                  <>
                    {[
                      "W / ↑",
                      "S / ↓",
                      "A D / ← →",
                      "Space",
                      "Shift",
                      "C / B",
                      "R",
                      "H / L",
                      "F / Esc",
                    ].map((key, i) => (
                      <div key={key} className="row">
                        {
                          (o.uz
                            ? [
                                "Gaz",
                                "Tormoz / Orqaga",
                                "Rul",
                                "Qo‘l tormozi",
                                "Nitro",
                                "Kamera / Orqa ko‘rinish",
                                "Tiklash",
                                "Signal / Faralar",
                                "To‘liq ekran / Pauza",
                              ]
                            : [
                                "Accelerate",
                                "Brake / Reverse",
                                "Steer",
                                "Handbrake",
                                "Nitro",
                                "Camera / Rear view",
                                "Reset car",
                                "Horn / Lights",
                                "Fullscreen / Pause",
                              ])[i]
                        }
                        <em>{key}</em>
                      </div>
                    ))}
                    <p>
                      Gamepad · RT / LT · A Nitro · B Drift · X Camera · Y Reset
                    </p>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => start(true)}
                    >
                      {tr("Driving tutorial", "Haydash darsi")}
                    </button>
                  </>
                )}
              </section>
              {garage && selector}
            </>
          )}
        </motion.main>
      )}
      {r && <Hud r={r} />}
      {r && paused && (
        <div className="overlay">
          <section>
            <small>
              {names[r.o.mode]}　/　{tracks[o.track]}
            </small>
            <h2>
              {r.done
                ? tr("Finish", "Marraga yetdingiz")
                : tr("Paused", "Pauza")}
            </h2>
            {r.done ? (
              <>
                <h3>
                  {r.o.mode === 0 ? "P" + r.rank + " / 8　" : ""}
                  {r.o.mode >= 3 ? Math.floor(r.score) + " PTS" : time(r.time)}
                </h3>
                <p>
                  {tr("Best", "Rekord")}　
                  {r.o.mode >= 3 ? Math.floor(o.records[r.key]) : time(r.best)}
                </p>
              </>
            ) : (
              <button type="button" className="primary" onClick={pause}>
                <Play />
                {tr("Resume", "Davom etish")}
              </button>
            )}
            <button
              type="button"
              className="row"
              onClick={() => start(r.tutorial)}
            >
              <RotateCcw />
              {tr("Restart", "Qayta boshlash")}
            </button>
            <button type="button" className="row" onClick={home}>
              <ArrowLeft />
              {tr("Main menu", "Asosiy menyu")}
            </button>
          </section>
        </div>
      )}
    </>
  );
}
function Hud({ r }: { r: Race }) {
  const { pause, go } = useGame();
  const m = r.o.mode,
    uz = r.o.uz;
  const touch = (code: string, label: React.ReactNode) => (
    <button
      type="button"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        keys.add(code);
      }}
      onLostPointerCapture={() => keys.delete(code)}
      onPointerUp={() => keys.delete(code)}
    >
      {label}
    </button>
  );
  return (
    <div className="hud">
      <div className="status">
        {m === 0 && <strong>P{r.rank} / 8　</strong>}
        {m < 3 && m !== 1 ? (
          <>
            {uz ? "AYLANA" : "LAP"} {Math.min(r.lap + 1, r.o.laps)}/{r.o.laps}
            　⚑ {r.checkpoint}/8
          </>
        ) : m === 3 ? (
          "DRIFT × " + r.combo.toFixed(1)
        ) : m === 4 ? (
          "＋ " + r.miss + " × 200"
        ) : (
          tracks[r.o.track]
        )}
        <div>
          {m >= 3 ? Math.floor(r.score) + " PTS　" : ""}
          {time(m === 3 ? 90 - r.time : r.timer)}
        </div>
        {m !== 1 && (
          <small>
            {uz ? "REKORD" : "BEST"}{" "}
            {m >= 3 ? Math.floor(r.best) : time(r.best)}{" "}
            {r.delta ? " Δ " + r.delta.toFixed(2) : ""}
          </small>
        )}
      </div>
      <div className="actions flex gap-2">
        <button type="button" title="Reset" onClick={() => r.reset()}>
          <RotateCcw />
        </button>
        <button type="button" title="Camera" onClick={() => cycle(r)}>
          <Camera />
        </button>
        <button type="button" title="Pause" onClick={pause}>
          <Pause />
        </button>
      </div>
      <div className="center">
        {r.countdown > 0
          ? Math.ceil(r.countdown)
          : r.v < -1
            ? uz
              ? "TESKARI"
              : "WRONG WAY"
            : r.time < 0.8 && m !== 1
              ? "GO!"
              : ""}
      </div>
      {r.tutorial && (
        <div className="lesson">
          {
            (uz
              ? [
                  "Gazni bosing ↑",
                  "Rulni buring ← →",
                  "Nitro ishlating",
                  "Tormozni bosing ↓",
                  "Ajoyib!",
                ]
              : [
                  "Hold ↑ to accelerate",
                  "Steer with ← or →",
                  "Boost with Shift / Nitro",
                  "Brake with ↓",
                  "Well driven!",
                ])[r.lesson]
          }
          <button type="button" onClick={() => go("home")}>
            {r.lesson === 4 ? "OK" : uz ? "O‘tkazish" : "Skip"}
          </button>
        </div>
      )}
      <MapView r={r} />
      {r.camera === 3 && !r.rear && (
        <div className="dash">
          <div style={{ transform: "rotate(" + r.steer * 75 + "deg)" }}>⊖</div>
        </div>
      )}
      <div className="speed">
        <strong id="speed">{Math.round(Math.abs(r.v) * 3.6)}</strong> KM/H　
        <em>{r.gear < 0 ? "R" : r.gear}</em>
        <div className="meter">
          <i style={{ width: r.rpm / 84 + "%" }} />
        </div>
        <div className="meter blue">
          <i style={{ width: r.nitro + "%" }} />
        </div>
        <small>NITRO</small>
      </div>
      <div className="touch">
        {touch("ArrowLeft", <ChevronLeft />)}
        {touch("ArrowRight", <ChevronRight />)}
        {touch("Space", "Drift")}
        <span className="flex-1" />
        {touch("ShiftLeft", <Zap />)}
        {touch("ArrowDown", "↓")}
        {touch("ArrowUp", "↑")}
      </div>
    </div>
  );
}
function MapView({ r }: { r: Race }) {
  const xy = (d: number) => {
    const p = r.road.at(d).p;
    return r.road.highway ? [p.x * 4, r.d - d] : [p.x - 200, p.z];
  };
  return (
    <svg
      role="img"
      aria-label="Circuit"
      className="map"
      viewBox="-500 -690 1000 1250"
    >
      <polyline
        fill="none"
        stroke="#fff"
        strokeWidth="29"
        points={Array.from({ length: 101 }, (_, i) =>
          xy(
            r.road.highway ? r.d - 600 + i * 12 : (r.road.length * i) / 100,
          ).join(","),
        ).join(" ")}
      />
      {r.bots.map((b) => (
        <circle
          key={b.i}
          cx={xy(b.d)[0]}
          cy={xy(b.d)[1]}
          fill="#ff6a21"
          r="33"
        />
      ))}
      <circle
        cx={xy(r.d)[0]}
        cy={xy(r.d)[1]}
        fill="cyan"
        stroke="black"
        strokeWidth="10"
        r="55"
      />
    </svg>
  );
}
