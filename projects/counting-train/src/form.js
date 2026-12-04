import { renderScenicBackdrop } from "./drawWorld.js";

const canvas = document.getElementById("bg-canvas");
const ctx = canvas.getContext("2d");

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);

const start = performance.now();
function loop(now) {
  const t = (now - start) / 1000;
  renderScenicBackdrop(ctx, t);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const form = document.getElementById("range-form");
const fromInput = document.getElementById("from-input");
const toInput = document.getElementById("to-input");

form.addEventListener("submit", (e) => {
  const a = parseInt(fromInput.value, 10);
  const b = parseInt(toInput.value, 10);
  if (Number.isNaN(a) || Number.isNaN(b) || Math.abs(b - a) > 200) {
    e.preventDefault();
    alert("Iltimos, oraliq 200 tadan oshmaydigan to‘g‘ri sonlarni kiriting.");
  }
});

