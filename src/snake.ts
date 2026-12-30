// Минималистичная змейка в карточке Development
const canvas = document.querySelector<HTMLCanvasElement>(".snake");
const ctx = canvas?.getContext("2d");

if (canvas && ctx) {
  const CELLS = 17;
  const SIZE = 510;
  const STEP = SIZE / CELLS;
  canvas.width = canvas.height = SIZE;

  type Point = { x: number; y: number };
  type State = "ready" | "play" | "pause" | "over";

  let snake: Point[] = [];
  let apple: Point = { x: 0, y: 0 };
  let dir: Point = { x: 1, y: 0 };
  let turns: Point[] = [];
  let state: State = "ready";
  let timer = 0;
  let best = 0;
  try {
    best = Number(localStorage.getItem("snake-best")) || 0;
  } catch {
    // хранилище может быть закрыто
  }

  const score = () => snake.length - 3;

  const placeApple = () => {
    const free: Point[] = [];
    for (let x = 0; x < CELLS; x++)
      for (let y = 0; y < CELLS; y++)
        if (!snake.some((p) => p.x === x && p.y === y)) free.push({ x, y });
    apple = free[Math.floor(Math.random() * free.length)];
  };

  const reset = () => {
    snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
    dir = { x: 1, y: 0 };
    turns = [];
    placeApple();
  };

  const text = (value: string, y: number, size: number, color = "#f2f0eb") => {
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px Manrope, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(value, SIZE / 2, y);
  };

  const draw = () => {
    ctx.fillStyle = "#090909";
    ctx.fillRect(0, 0, SIZE, SIZE);

    ctx.fillStyle = "#333";
    for (let x = 0; x < CELLS; x++)
      for (let y = 0; y < CELLS; y++)
        ctx.fillRect(x * STEP + STEP / 2 - 1, y * STEP + STEP / 2 - 1, 2, 2);

    ctx.fillStyle = "#ff3b30";
    ctx.beginPath();
    ctx.arc((apple.x + 0.5) * STEP, (apple.y + 0.5) * STEP, STEP * 0.32, 0, Math.PI * 2);
    ctx.fill();

    snake.forEach((part, i) => {
      // хвост плавно тускнеет
      ctx.fillStyle = `rgba(242,240,235,${1 - (i / snake.length) * 0.6})`;
      ctx.beginPath();
      ctx.roundRect(part.x * STEP + 2, part.y * STEP + 2, STEP - 4, STEP - 4, i ? 6 : 11);
      ctx.fill();
    });

    // глаза смотрят по направлению движения
    const head = snake[0];
    const cx = (head.x + 0.5) * STEP + dir.x * 5;
    const cy = (head.y + 0.5) * STEP + dir.y * 5;
    ctx.fillStyle = "#090909";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + dir.y * side * 6, cy + dir.x * side * 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = "left";
    ctx.fillStyle = "#858580";
    ctx.font = "16px 'DM Mono', monospace";
    ctx.fillText(`${score()} / лучший ${best}`, 14, 26);

    if (state === "play") return;
    ctx.fillStyle = "rgba(9,9,9,.7)";
    ctx.fillRect(0, 0, SIZE, SIZE);
    const title = { ready: "ЗМЕЙКА", pause: "ПАУЗА", over: "УПС :(" }[state];
    text(title, SIZE / 2 - 8, 56);
    text("нажми, чтобы играть", SIZE / 2 + 30, 20, "#ff3b30");
    text("стрелки / WASD / свайп", SIZE / 2 + 60, 16, "#858580");
  };

  const stop = (next: State) => {
    window.clearTimeout(timer);
    state = next;
    draw();
  };

  const tick = () => {
    dir = turns.shift() ?? dir;
    // стены прозрачные: вышел справа, появился слева
    const head = {
      x: (snake[0].x + dir.x + CELLS) % CELLS,
      y: (snake[0].y + dir.y + CELLS) % CELLS,
    };
    const eats = head.x === apple.x && head.y === apple.y;
    const body = eats ? snake : snake.slice(0, -1);
    if (body.some((p) => p.x === head.x && p.y === head.y)) return stop("over");

    snake = [head, ...body];
    if (eats) {
      placeApple();
      if (score() > best) {
        best = score();
        try {
          localStorage.setItem("snake-best", String(best));
        } catch {
          // не страшно
        }
      }
    }
    draw();
    timer = window.setTimeout(tick, Math.max(70, 140 - score() * 3));
  };

  const play = () => {
    if (state === "play") return;
    if (state !== "pause") reset();
    state = "play";
    tick();
  };

  const turn = (x: number, y: number) => {
    const last = turns[turns.length - 1] ?? dir;
    // нельзя развернуться назад
    if (turns.length < 2 && last.x * x + last.y * y === 0) turns.push({ x, y });
  };

  const keys: Record<string, [number, number]> = {
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0],
  };

  // клавиши слушает только сама игра, страница прокручивается как обычно
  canvas.addEventListener("keydown", (event) => {
    if (event.code === "Space" || event.code === "Enter") {
      event.preventDefault();
      play();
    } else if (keys[event.code]) {
      event.preventDefault();
      play();
      turn(...keys[event.code]);
    } else if (event.code === "Escape") {
      stop("pause");
    }
  });

  let touch: Point | null = null;
  canvas.addEventListener("pointerdown", (event) => {
    canvas.focus({ preventScroll: true });
    touch = { x: event.clientX, y: event.clientY };
    play();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!touch || event.pointerType === "mouse") return;
    const dx = event.clientX - touch.x;
    const dy = event.clientY - touch.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0);
    else turn(0, Math.sign(dy));
    touch = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("blur", () => {
    if (state === "play") stop("pause");
  });

  reset();
  draw();
  document.fonts.ready.then(draw);
}
