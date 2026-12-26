
const API_URL = "https://script.google.com/macros/s/AKfycbxCmMHZ7OmfD995Na2yZ03ud52Aja-A05n90Qq9DW-Y4OjmSkRiW3PlEtrJWQxvM956hA/exec";

const TOKENS = {
  child1: "a81f93c2e74b610d5a28f9c31b6e04d7",
  child2: "b72e04d9f16a835c2d90e7b41a63f508",
  child3: "c63d15e8a27b904f3e61d8c52a74f109",
  child4: "d54c26f9b38a105e4f72c9d63b85a210",
  child5: "e45b37a0c49d216f5a83d0e74c96b321",
  child6: "f36a48b1d50e327a6b94e1f85d07c432"
};

const params = new URLSearchParams(location.search);
const id = (params.get("id") || "demo").toLowerCase();
const paramsKey = params.get("key");
const key = paramsKey || TOKENS[id];
const idOk = /^[a-z0-9-]{2,30}$/.test(id) && Boolean(key);

const codeBox = document.getElementById("code");
const statusBox = document.getElementById("status");
const runButton = document.getElementById("run");
const drawingCanvas = document.getElementById("drawingCanvas");

const cardUrl = new URL("card.html", location.href);
cardUrl.searchParams.set("id", id);

document.getElementById("studentId").textContent = id;
document.getElementById("cardLink").href = cardUrl.href;
document.getElementById("preview").src = cardUrl.href;

let pyodide = null;
let timer = null;
let running = false;

function status(message, isError = false) {
  statusBox.textContent = message;
  statusBox.style.color = isError ? "#b42318" : "#1769aa";
}

async function loadPython() {
  if (!idOk) {
    throw new Error("Неизвестный участник.");
  }

  if (!pyodide) {
    status("Загружаем Python в браузере…");
    pyodide = await loadPyodide();
  }

  return pyodide;
}

async function runAndPublish() {
  if (running) return;

  running = true;
  runButton.disabled = true;

  try {
    status("Выполняем Python…");

    const py = await loadPython();

    const setup = `
import json
import math

commands = []

def background(color):
    commands.append({"type": "background", "args": [color]})

def circle(x, y, radius, color):
    commands.append({"type": "circle", "args": [x, y, radius, color]})

def rectangle(x, y, width, height, color):
    commands.append({"type": "rectangle", "args": [x, y, width, height, color]})

def triangle(x, y, width, height, color):
    commands.append({"type": "triangle", "args": [x, y, width, height, color]})

def line(x1, y1, x2, y2, color, width=1):
    commands.append({"type": "line", "args": [x1, y1, x2, y2, color, width]})

def ellipse(x, y, width, height, color):
    commands.append({"type": "ellipse", "args": [x, y, width, height, color]})

def polygon(points, color):
    commands.append({"type": "polygon", "args": [points, color]})

def text(x, y, message, size, color):
    commands.append({"type": "text", "args": [x, y, str(message), size, color]})

def clear():
    commands.clear()

def star(x, y, radius, color):
    points = []

    for i in range(10):
        angle = -math.pi / 2 + i * math.pi / 5
        r = radius if i % 2 == 0 else radius * 0.4

        px = x + r * math.cos(angle)
        py = y + r * math.sin(angle)

        points.append([px, py])

    polygon(points, color)
`;

    const resultCode = setup + "\n" + codeBox.value + `

json.dumps({
    "commands": commands,
    "message": str(globals().get("message", "С Новым годом!"))[:90],
    "tree_color": str(globals().get("tree_color", "#16834A"))[:30],
    "star_color": str(globals().get("star_color", "#FFD54A"))[:30],
    "snow_count": int(globals().get("snow_count", 90)),
    "ornament_colors": [
        str(x)[:30] for x in globals().get(
            "ornament_colors",
            ["#F44336", "#42A5F5", "#FFD54A"]
        )
    ]
})
`;

    // Проверка наличия функций в собираемом Python-коде
    console.log(
      "Проверка star в setup:",
      setup.includes("def star(")
    );

    console.log(
      "Проверка star в итоговом коде:",
      resultCode.includes("def star(")
    );

    const raw = await py.runPythonAsync(resultCode);
    const result = JSON.parse(raw);

    if (result.commands.length > 3000) {
      throw new Error("Слишком много объектов. Максимум 3000.");
    }

    // Рисуем результат на графическом холсте
    CardGraphics.render(drawingCanvas, result.commands);

    // Пока сохраняем старый формат настроек открытки
    const config = {
      message: result.message,
      tree_color: result.tree_color,
      star_color: result.star_color,
      snow_count: Math.max(0, Math.min(250, result.snow_count)),
      ornament_colors: result.ornament_colors.slice(0, 12)
    };

    const payload = JSON.stringify(config);

    if (payload.length > 5000) {
      throw new Error("Слишком большой результат открытки.");
    }

    publish(payload);

    document.getElementById("preview").contentWindow.postMessage(
      { type: "refresh-card" },
      "*"
    );

    status("Рисунок готов!");

  } catch (e) {
    console.error(e);
    status("Ошибка: " + e.message, true);

  } finally {
    running = false;
    runButton.disabled = false;
  }
}

function publish(configJson) {
  const form = document.createElement("form");

  form.method = "POST";
  form.action = API_URL;
  form.target = "submitFrame";
  form.acceptCharset = "UTF-8";
  form.style.display = "none";

  for (const [name, value] of Object.entries({
    id,
    key,
    code: configJson
  })) {
    const input = document.createElement("input");

    input.type = "hidden";
    input.name = name;
    input.value = value;

    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
  form.remove();
}

runButton.addEventListener("click", runAndPublish);

codeBox.addEventListener("input", () => {
  clearTimeout(timer);

  status("Изменения ожидают запуска…");

  timer = setTimeout(runAndPublish, 1400);
});

runAndPublish();
