const card = document.querySelector("#greeting-card");
const cardBody = document.querySelector("#card-body");
const autoToggle = document.querySelector("#auto-toggle");
const autoState = document.querySelector("#auto-state");
const faceButtons = [...document.querySelectorAll("[data-face]")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let angle = 0;
let autoRotate = !reducedMotion.matches;
let animationFrame = 0;
let lastFrame = 0;
let pointerStart = null;
let wasDragged = false;

function visibleFace() {
  const normalized = ((angle % 360) + 360) % 360;
  return normalized > 90 && normalized < 270 ? "back" : "front";
}

function setAngle(nextAngle) {
  angle = nextAngle;
  cardBody.style.transform = `rotateY(${angle}deg) rotateZ(-3deg)`;
  const face = visibleFace();
  card.setAttribute("aria-label", `年賀状カード。現在は${face === "front" ? "表" : "裏"}面です。クリックすると裏返します。`);
  faceButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.face === face));
  });
}

function animate(time) {
  if (!autoRotate) return;
  if (lastFrame && time - lastFrame > 33) {
    setAngle(angle + (time - lastFrame) * 0.006);
    lastFrame = time;
  } else if (!lastFrame) {
    lastFrame = time;
  }
  animationFrame = requestAnimationFrame(animate);
}

function setAutoRotate(enabled) {
  autoRotate = enabled;
  autoToggle.classList.toggle("is-on", enabled);
  autoToggle.setAttribute("aria-pressed", String(enabled));
  autoState.textContent = enabled ? "ON" : "OFF";
  cardBody.classList.toggle("auto-rotating", enabled);
  if (enabled) {
    lastFrame = 0;
    animationFrame = requestAnimationFrame(animate);
  } else {
    cancelAnimationFrame(animationFrame);
    lastFrame = 0;
  }
}

card.addEventListener("click", () => {
  if (!wasDragged) setAngle(angle + 180);
});

card.addEventListener("pointerdown", (event) => {
  if (event.button !== undefined && event.button !== 0) return;
  pointerStart = { x: event.clientX, angle };
  wasDragged = false;
  card.setPointerCapture(event.pointerId);
});

card.addEventListener("pointermove", (event) => {
  if (!pointerStart) return;
  const delta = event.clientX - pointerStart.x;
  if (Math.abs(delta) > 5) wasDragged = true;
  if (wasDragged) setAngle(pointerStart.angle + delta * 0.55);
});

function finishPointer() {
  pointerStart = null;
  window.setTimeout(() => { wasDragged = false; }, 0);
}

card.addEventListener("pointerup", finishPointer);
card.addEventListener("pointercancel", finishPointer);

document.querySelector("#flip-button").addEventListener("click", () => setAngle(angle + 180));
autoToggle.addEventListener("click", () => setAutoRotate(!autoRotate));
faceButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const target = button.dataset.face;
    if (target !== visibleFace()) setAngle(angle + 180);
  });
});

const shareButton = document.querySelector("#share-button");
const shareLabel = document.querySelector("#share-label");
shareButton.addEventListener("click", async () => {
  const shareData = {
    title: "新春の寿ぎ｜3D年賀状",
    text: "新しい一年に、やさしい福を。新春のご挨拶をお届けします。",
    url: window.location.href,
  };
  try {
    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }
    await navigator.clipboard.writeText(window.location.href);
    shareLabel.textContent = "コピーしました";
    window.setTimeout(() => { shareLabel.textContent = "シェア"; }, 2200);
  } catch {
    // Native share sheets can be dismissed; no follow-up action is needed.
  }
});

setAutoRotate(autoRotate);
