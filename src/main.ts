import "./style.css";
import "./snake.ts";

const menuButton = document.querySelector<HTMLButtonElement>(".menu-toggle");
const nav = document.querySelector<HTMLElement>(".topbar nav");

menuButton?.addEventListener("click", () => {
  const isOpen = nav?.classList.toggle("is-open") ?? false;
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.textContent = isOpen ? "✕" : "☰";
});

nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    menuButton?.setAttribute("aria-expanded", "false");
    if (menuButton) menuButton.textContent = "☰";
  });
});

const revealTargets = document.querySelectorAll<HTMLElement>(
  ".section-head, .work-heading, .project, .about-layout, .contact h2"
);

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

revealTargets.forEach((element) => {
  element.classList.add("reveal");
  observer.observe(element);
});

// Копирование ника Discord и телефона
document.querySelectorAll<HTMLButtonElement>("[data-copy]").forEach((button) => {
  const label = button.querySelector("small");
  const value = button.dataset.copy ?? "";
  const text = label?.textContent ?? value;

  button.addEventListener("click", async () => {
    if (!label) return;
    try {
      await navigator.clipboard.writeText(value);
      label.textContent = "скопировано!";
    } catch {
      // по http с телефона буфер обмена недоступен
      label.textContent = `${value} (выдели и скопируй)`;
      return;
    }
    window.setTimeout(() => (label.textContent = text), 1500);
  });
});

// Пластинка: тихий инструментал через официальный виджет SoundCloud
interface Widget {
  bind(event: string, callback: () => void): void;
  play(): void;
  pause(): void;
  setVolume(volume: number): void;
  load(url: string, options: { auto_play: boolean; callback: () => void }): void;
}

declare const SC:
  | {
      Widget: {
        (iframe: HTMLIFrameElement): Widget;
        Events: Record<"READY" | "PLAY" | "PAUSE" | "FINISH", string>;
      };
    }
  | undefined;

const VOLUME = 10; // громкость от 0 до 100
// All Caps, One Beer, Rapp Snitch Knishes, Rhymes Like Dimes
const TRACKS = [
  "https://soundcloud.com/mac_instrumental/all-caps-instrumental",
  "https://soundcloud.com/josh-calhoun-353989394/mf-doom-one-beer-instrumental",
  "https://soundcloud.com/tuck-norris/mf-doom-rapp-snitch-knishes-instrumental-hd",
  "https://soundcloud.com/mf-doom-official/rhymes-like-dimes-instrumental",
];
const vinyl = document.querySelector<HTMLButtonElement>(".vinyl");
const frame = document.querySelector<HTMLIFrameElement>(".sc-player");

if (vinyl && frame && typeof SC !== "undefined") {
  const widget = SC.Widget(frame);
  let ready = false;
  let playing = false;
  let wanted = true; // хочет ли посетитель музыку
  let current = 0;

  const start = () => {
    if (!ready || !wanted) return;
    widget.setVolume(VOLUME);
    widget.play();
  };

  const setPlaying = (value: boolean) => {
    playing = value;
    vinyl.classList.toggle("is-playing", value);
    vinyl.setAttribute("aria-pressed", String(value));
    const hint = document.querySelector<HTMLElement>(".vinyl-hint");
    if (hint) hint.textContent = value ? "нажми, чтобы выключить →" : "нажми, чтобы включить →";
  };

  widget.bind(SC.Widget.Events.READY, () => {
    ready = true;
    widget.setVolume(VOLUME);
  });
  widget.bind(SC.Widget.Events.PLAY, () => {
    widget.setVolume(VOLUME);
    setPlaying(true);
  });
  widget.bind(SC.Widget.Events.PAUSE, () => setPlaying(false));
  widget.bind(SC.Widget.Events.FINISH, () => {
    // включаем следующий трек, после последнего снова первый
    current = (current + 1) % TRACKS.length;
    widget.load(TRACKS[current], {
      auto_play: wanted,
      callback: () => widget.setVolume(VOLUME),
    });
    const caption = document.querySelector<HTMLAnchorElement>(".vinyl-caption");
    if (caption) caption.href = TRACKS[current];
  });

  vinyl.addEventListener("click", () => {
    wanted = !playing;
    if (wanted) start();
    else widget.pause();
  });

  // Браузеры не дают включать звук без действия посетителя,
  // поэтому стартуем после первого клика или нажатия клавиши
  const firstGesture = (event: Event) => {
    if (!ready || vinyl.contains(event.target as Node)) return;
    start();
    document.removeEventListener("click", firstGesture);
    document.removeEventListener("keydown", firstGesture);
  };
  document.addEventListener("click", firstGesture);
  document.addEventListener("keydown", firstGesture);

  // клик по видео YouTube выключает музыку: фокус уходит внутрь его плеера
  window.addEventListener("blur", () => {
    if (!document.activeElement?.closest(".project-video")) return;
    wanted = false;
    widget.pause();
  });
}
