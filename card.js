
const API_URL = "https://script.google.com/macros/s/AKfycbxCmMHZ7OmfD995Na2yZ03ud52Aja-A05n90Qq9DW-Y4OjmSkRiW3PlEtrJWQxvM956hA/exec";

const id = (new URLSearchParams(location.search).get("id") || "").toLowerCase();

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

const loading = document.getElementById("loading");
const errorBox = document.getElementById("error");

let config = null;
let flakes = [];
let lastCode = "";
let requestInProgress = false;
let callbackCounter = 0;

function safeColor(value, fallback) {
  const s = String(value || "");
  return /^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(s)
    ? s
    : fallback;
}

function fetchCard() {
  if (!/^[a-z0-9-]{2,30}$/.test(id)) {
    errorBox.textContent = "Неверная ссылка.";
    loading.hidden = true;
    return;
  }

  // Не запускаем новый запрос, пока предыдущий не завершился
  if (requestInProgress) return;

  requestInProgress = true;

  // Каждому запросу назначаем уникальное имя функции
  const callback = "cardCallback_" + (++callbackCounter);

  const script = document.createElement("script");

  window[callback] = function(data) {
    delete window[callback];
    script.remove();
    requestInProgress = false;

    if (!data || !data.success) {
      errorBox.textContent = "Открытка пока не опубликована.";
      loading.hidden = true;
      return;
    }

    if (data.code !== lastCode) {
      lastCode = data.code;

      try {
        config = JSON.parse(data.code);

        initFlakes();

        errorBox.textContent = "";
        loading.hidden = true;

      } catch (e) {
        console.error(e);
        errorBox.textContent = "Не удалось прочитать открытку.";
        loading.hidden = true;
      }
    }
  };

  script.src =
    API_URL +
    "?id=" + encodeURIComponent(id) +
    "&callback=" + callback +
    "&t=" + Date.now();

  script.onerror = function() {
    delete window[callback];
    script.remove();

    requestInProgress = false;

    errorBox.textContent =
      "Не удалось загрузить открытку. Попробуй обновить страницу.";

    loading.hidden = true;

    console.error("Ошибка загрузки открытки:", script.src);
  };

  document.body.appendChild(script);
}

function initFlakes() {
  const n = Math.max(
    0,
    Math.min(250, Number(config.snow_count) || 0)
  );

  flakes = Array.from({ length: n }, () => ({
    x: Math.random() * 900,
    y: Math.random() * 650,
    r: 1 + Math.random() * 3,
    s: 0.5 + Math.random() * 2
  }));
}

function draw() {
  requestAnimationFrame(draw);

  if (!config) return;

  const w = 900;
  const h = 650;

  // Фон
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#071b36");
  bg.addColorStop(1, "#16436b");

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Звёзды на небе
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.fillRect((i * 137) % w, (i * 71) % 390, 2, 2);
  }

  // Снег на земле
  ctx.fillStyle = "#eaf5ff";
  ctx.beginPath();
  ctx.ellipse(450, 625, 470, 90, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ёлка
  const tree = safeColor(config.tree_color, "#16834A");

  ctx.fillStyle = "#75452a";
  ctx.fillRect(418, 500, 64, 100);

  const tiers = [
    [450, 180, 120],
    [450, 285, 165],
    [450, 405, 215],
    [450, 525, 260]
  ];

  tiers.forEach(([x, y, r]) => {
    ctx.fillStyle = tree;

    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.55);
    ctx.lineTo(x - r, y + r * 0.48);
    ctx.lineTo(x + r, y + r * 0.48);
    ctx.closePath();
    ctx.fill();
  });

  // Игрушки
  const colors = (
    Array.isArray(config.ornament_colors) &&
    config.ornament_colors.length
      ? config.ornament_colors
      : ["#F44336", "#42A5F5", "#FFD54A"]
  ).map(c => safeColor(c, "#F44336"));

  const balls = [
    [450, 235],
    [410, 300],
    [495, 325],
    [370, 400],
    [455, 390],
    [535, 420],
    [330, 500],
    [410, 480],
    [490, 500],
    [570, 510]
  ];

  balls.forEach(([x, y], i) => {
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);

    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();

    ctx.strokeStyle = "#ffffff99";
    ctx.stroke();
  });

  // Верхушка
  const pulse = 0.85 + Math.sin(Date.now() / 280) * 0.15;

  drawStar(
    450,
    104,
    35 * pulse,
    safeColor(config.star_color, "#FFD54A")
  );

  // Поздравление
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 8;

  ctx.font = "bold 38px system-ui, sans-serif";

  ctx.fillText(
    String(config.message || "С Новым годом!").slice(0, 90),
    450,
    65,
    820
  );

  ctx.shadowBlur = 0;

  // Падающий снег
  ctx.fillStyle = "#fff";

  flakes.forEach(f => {
    ctx.globalAlpha = 0.55 + f.r / 7;

    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();

    f.y += f.s;
    f.x += Math.sin((f.y + f.r) * 0.02) * 0.45;

    if (f.y > 650) {
      f.y = -5;
      f.x = Math.random() * 900;
    }
  });

  ctx.globalAlpha = 1;
}

function drawStar(cx, cy, r, color) {
  ctx.save();

  ctx.translate(cx, cy);

  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 22;

  ctx.beginPath();

  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rr = i % 2 ? r * 0.43 : r;

    ctx.lineTo(
      Math.cos(a) * rr,
      Math.sin(a) * rr
    );
  }

  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// Обновление после публикации из редактора
window.addEventListener("message", e => {
  if (e.data && e.data.type === "refresh-card") {
    fetchCard();
  }
});

// Первоначальная загрузка
fetchCard();

// Проверяем обновления раз в 2,5 секунды
setInterval(fetchCard, 2500);

// Запускаем анимацию
draw();
