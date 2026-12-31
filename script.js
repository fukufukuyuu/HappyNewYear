const card = document.querySelector("#greeting-card");
const cardBody = document.querySelector("#card-body");
const autoToggle = document.querySelector("#auto-toggle");
const autoState = document.querySelector("#auto-state");
const faceButtons = [...document.querySelectorAll("[data-face]")];
const frontFace = document.querySelector(".card-front-face");
const backFace = document.querySelector(".card-back-face");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let angle = 0;
let autoRotate = !reducedMotion.matches;
let autoSuspended = false;
let animationFrame = 0;
let autoResumeTimer = 0;
let lastFrame = 0;
let pointerStart = null;
let wasDragged = false;
let renderedFace = "front";

function visibleFace() {
  const normalized = ((angle % 360) + 360) % 360;
  return normalized > 90 && normalized < 270 ? "back" : "front";
}

function setAngle(nextAngle) {
  angle = nextAngle;
  cardBody.style.transform = `rotateY(${angle}deg) rotateZ(-3deg)`;
  const face = visibleFace();
  frontFace.classList.toggle("is-inactive-face", face !== "front");
  backFace.classList.toggle("is-inactive-face", face !== "back");
  if (face === renderedFace) return;
  renderedFace = face;
  card.setAttribute("aria-label", `年賀状カード。現在は${face === "front" ? "表" : "裏"}面です。クリックすると裏返します。`);
  faceButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.face === face));
  });
}

function animate(time) {
  if (!autoRotate || autoSuspended) return;
  if (lastFrame) {
    const elapsed = Math.min(time - lastFrame, 50);
    if (elapsed > 0) setAngle(angle + elapsed * 0.006);
  }
  lastFrame = time;
  animationFrame = requestAnimationFrame(animate);
}

function startAutoRotation() {
  if (!autoRotate || autoSuspended) return;
  cancelAnimationFrame(animationFrame);
  lastFrame = 0;
  cardBody.classList.add("auto-rotating");
  animationFrame = requestAnimationFrame(animate);
}

function pauseAutoRotationForUserAction() {
  if (!autoRotate) return false;
  autoSuspended = true;
  window.clearTimeout(autoResumeTimer);
  cancelAnimationFrame(animationFrame);
  lastFrame = 0;
  cardBody.classList.remove("auto-rotating");
  return true;
}

function setAngleByUser(nextAngle) {
  const resumeAuto = pauseAutoRotationForUserAction();
  setAngle(nextAngle);
  if (resumeAuto) {
    autoResumeTimer = window.setTimeout(() => {
      autoSuspended = false;
      startAutoRotation();
    }, 900);
  }
}

function setAutoRotate(enabled) {
  autoRotate = enabled;
  autoToggle.classList.toggle("is-on", enabled);
  autoToggle.setAttribute("aria-pressed", String(enabled));
  autoState.textContent = enabled ? "ON" : "OFF";
  window.clearTimeout(autoResumeTimer);
  autoSuspended = false;
  if (enabled) {
    startAutoRotation();
  } else {
    cancelAnimationFrame(animationFrame);
    lastFrame = 0;
    cardBody.classList.remove("auto-rotating");
  }
}

card.addEventListener("click", () => {
  if (!wasDragged) setAngleByUser(angle + 180);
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
  if (Math.abs(delta) > 5 && !wasDragged) {
    wasDragged = true;
    window.clearTimeout(autoResumeTimer);
    if (autoRotate) {
      autoSuspended = true;
      cancelAnimationFrame(animationFrame);
      lastFrame = 0;
      cardBody.classList.remove("auto-rotating");
    }
    cardBody.classList.add("is-dragging");
  }
  if (wasDragged) setAngle(pointerStart.angle + delta * 0.55);
});

function finishPointer() {
  const dragged = wasDragged;
  pointerStart = null;
  cardBody.classList.remove("is-dragging");
  if (dragged && autoRotate) {
    autoSuspended = false;
    startAutoRotation();
  }
  window.setTimeout(() => { wasDragged = false; }, 0);
}

card.addEventListener("pointerup", finishPointer);
card.addEventListener("pointercancel", finishPointer);

document.querySelector("#flip-button").addEventListener("click", () => setAngleByUser(angle + 180));
autoToggle.addEventListener("click", () => setAutoRotate(!autoRotate));
faceButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const target = button.dataset.face;
    if (target !== visibleFace()) setAngleByUser(angle + 180);
  });
});

const pdfFaces = [...document.querySelectorAll(".card-face[data-pdf-src]")];
const pdfjsBaseUrl = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build";

async function pdfExists(url) {
  try {
    const response = await fetch(url, { headers: { Range: "bytes=0-4" }, cache: "no-store" });
    if (!response.ok || !response.body) return false;
    const reader = response.body.getReader();
    const { value } = await reader.read();
    await reader.cancel();
    const signature = new TextDecoder().decode((value ?? new Uint8Array()).subarray(0, 5));
    return signature === "%PDF-";
  } catch {
    return false;
  }
}

async function renderPdfFace(face, pdfjs) {
  const url = new URL(face.dataset.pdfSrc, document.baseURI);
  const pdf = await pdfjs.getDocument({ url: url.href }).promise;
  const page = await pdf.getPage(1);
  const canvas = face.querySelector(".card-pdf-canvas");
  const bounds = face.getBoundingClientRect();
  const baseViewport = page.getViewport({ scale: 1 });
  const fitScale = Math.min(bounds.width / baseViewport.width, bounds.height / baseViewport.height);
  const outputScale = Math.min(window.devicePixelRatio || 1, 2);
  const viewport = page.getViewport({ scale: fitScale * outputScale });

  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const context = canvas.getContext("2d", { alpha: false });
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: context, viewport }).promise;
  face.classList.add("is-pdf-loaded");
  face.dataset.pdfStatus = "loaded";
}

async function loadCardPdfs() {
  const availableFaces = (await Promise.all(pdfFaces.map(async (face) => {
    const url = new URL(face.dataset.pdfSrc, document.baseURI);
    const exists = await pdfExists(url);
    face.dataset.pdfStatus = exists ? "loading" : "missing";
    return exists ? face : null;
  }))).filter(Boolean);
  if (!availableFaces.length) return;

  try {
    const pdfjs = await import(`${pdfjsBaseUrl}/pdf.mjs`);
    pdfjs.GlobalWorkerOptions.workerSrc = `${pdfjsBaseUrl}/pdf.worker.mjs`;
    await Promise.all(availableFaces.map(async (face) => {
      try {
        await renderPdfFace(face, pdfjs);
      } catch (error) {
        face.dataset.pdfStatus = "error";
        console.warn(`カードPDFを表示できませんでした: ${face.dataset.pdfSrc}`, error);
      }
    }));
  } catch (error) {
    availableFaces.forEach((face) => { face.dataset.pdfStatus = "error"; });
    console.warn("PDF表示ライブラリを読み込めませんでした。内蔵図案を表示します。", error);
  }
}

void loadCardPdfs();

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
