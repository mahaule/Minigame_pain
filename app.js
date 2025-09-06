const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const tomatesEl = document.getElementById('tomates');
const targetsEl = document.getElementById('targets');
const resetBtn = document.getElementById('resetBtn');
const spawnBtn = document.getElementById('spawnBtn');

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);

let score = 0;
let tomates = 5;
const tomatoRadius = 18;
let dragging = false;
let dragPoint = null;
let tomato = { x: 140, y: 420, vx: 0, vy: 0, radius: tomatoRadius, active: false };
let gravity = 0.45;
let friction = 0.99;
let targets = [];

// Load images
const images = {
  xero: new Image(),
  roamer: new Image(),
  wizer: new Image(),
  titan: new Image(),
  kuri: new Image(),
  cariok: new Image()
};
images.xero.src = 'images/xero.webp';
images.roamer.src = 'images/roamer.webp';
images.wizer.src = 'images/wizer.webp';
images.titan.src = 'images/titan.jpg';
images.kuri.src = 'images/PNG_Kuri_2024_Split_2.webp';
images.cariok.src = 'images/PAIN_CarioK_LTA_2025_Split_1.webp';

function spawnTarget(x, y, img, name) {
  targets.push({
    x: x, y: y, w: 110, h: 130, img: img, hit: false,
    name: name, vx: (Math.random() - 0.5) * 0.6
  });
  updateHUD();
}

function initTargets() {
  targets = [];
  const baseY = 80;
  const spacing = 140;
  const startX = 260;
  spawnTarget(startX, baseY + 10, images.xero, 'Xero');
  spawnTarget(startX + spacing, baseY + 20, images.roamer, 'Roamer');
  spawnTarget(startX + spacing*2, baseY + 0, images.wizer, 'Wizer');
  spawnTarget(startX + spacing*3, baseY + 30, images.titan, 'Titan');
  spawnTarget(startX + spacing*4, baseY + 10, images.kuri, 'Kuri');
  spawnTarget(startX + spacing*5, baseY + 20, images.cariok, 'CarioK');
  updateHUD();
}

function updateHUD() {
  scoreEl.textContent = score;
  tomatesEl.textContent = tomates;
  targetsEl.textContent = targets.length;
}

function getPointer(e) {
  const rect = canvas.getBoundingClientRect();
  const touch = e.touches ? e.touches[0] : null;
  const clientX = touch ? touch.clientX : e.clientX;
  const clientY = touch ? touch.clientY : e.clientY;
  return { x: clientX - rect.left, y: clientY - rect.top };
}

function startDrag(e) {
  const p = getPointer(e);
  const dx = p.x - tomato.x;
  const dy = p.y - tomato.y;
  if (Math.hypot(dx, dy) <= tomato.radius + 8 && tomates > 0) {
    dragging = true;
    dragPoint = { x: p.x, y: p.y };
  }
}
function moveDrag(e) {
  if (!dragging) return;
  const p = getPointer(e);
  dragPoint = { x: p.x, y: p.y };
}
function endDrag(e) {
  if (!dragging) return;
  dragging = false;
  const p = getPointer(e);
  const dx = tomato.x - p.x;
  const dy = tomato.y - p.y;
  tomato.vx = dx * 0.28;
  tomato.vy = dy * 0.28;
  tomato.active = true;
  tomates = Math.max(0, tomates - 1);
  updateHUD();
}

function rectCircleCollide(circle, rect) {
  const nearestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
  const dx = circle.x - nearestX;
  const dy = circle.y - nearestY;
  return (dx*dx + dy*dy) < (circle.radius * circle.radius);
}

function update() {
  if (tomato.active) {
    tomato.vy += gravity;
    tomato.x += tomato.vx;
    tomato.y += tomato.vy;
    tomato.vx *= friction;
    tomato.vy *= friction;

    if (tomato.y > canvas.height - tomato.radius - 4) {
      tomato.y = canvas.height - tomato.radius - 4;
      tomato.vy *= -0.45;
      tomato.vx *= 0.8;
      if (Math.abs(tomato.vy) < 1) tomato.vy = 0;
    }
    if (tomato.x > canvas.width + 200 || tomato.x < -200 ||
        (Math.abs(tomato.vx) < 0.01 && Math.abs(tomato.vy) < 0.01 && tomato.y >= canvas.height - tomato.radius - 4)) {
      tomato.active = false;
      setTimeout(resetTomato, 700);
    }
  }

  for (let t of targets) {
    t.x += t.vx;
    if (t.x < 200 || t.x > canvas.width - t.w - 40) t.vx *= -1;
  }

  for (let i = targets.length - 1; i >= 0; i--) {
    let t = targets[i];
    if (!t.hit && tomato.active && rectCircleCollide(tomato, t)) {
      t.hit = true;
      score += 100;
      tomato.active = false;
      setTimeout(() => resetTomato(), 600);
      setTimeout(() => { targets.splice(i, 1); updateHUD(); }, 300);
    }
  }
}

function drawFrame() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // background
  const grd = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grd.addColorStop(0, '#7ad1a3');
  grd.addColorStop(1, '#63c07f');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // ground
  ctx.fillStyle = '#5aa56a';
  ctx.fillRect(0, canvas.height - 60, canvas.width, 60);

  // targets
  for (let t of targets) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(t.x + t.w/2, t.y + t.h + 8, t.w/2, 8, 0, 0, Math.PI*2);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fill();

    if (t.img && t.img.complete) {
      ctx.drawImage(t.img, t.x, t.y, t.w, t.h);
    } else {
      ctx.fillStyle = '#333';
      ctx.fillRect(t.x, t.y, t.w, t.h);
    }
    if (t.hit) {
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fillRect(t.x, t.y, t.w, t.h);
    }

    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(t.x, t.y + t.h - 22, t.w, 22);
    ctx.fillStyle = '#fff';
    ctx.font = '14px Arial';
    ctx.fillText(t.name, t.x + 8, t.y + t.h - 7);
    ctx.restore();
  }

  // sling + tomato
  ctx.save();
  ctx.translate(tomato.x, tomato.y);
  if (dragging && dragPoint) {
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(dragPoint.x - tomato.x, dragPoint.y - tomato.y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.fillStyle = '#d12b2b';
  ctx.arc(0, 0, tomato.radius, 0, Math.PI*2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(-6, -6, 6, 4, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#fff';
  ctx.font = '18px Inter, Arial';
  ctx.fillText('Pontos: ' + score, 14, 24);
}

function gameLoop() {
  update();
  drawFrame();
  requestAnimationFrame(gameLoop);
}

function resetTomato() {
  tomato.x = 140;
  tomato.y = canvas.height - 140;
  tomato.vx = 0; tomato.vy = 0;
  tomato.active = false; // <- fica parado até puxar
  updateHUD();
}

resetBtn.addEventListener('click', () => {
  score = 0; tomates = 5;
  initTargets(); resetTomato();
});

spawnBtn.addEventListener('click', () => {
  const y = 60 + Math.random()*200;
  const x = 200 + Math.random()*600;
  spawnTarget(x, y, images.xero, 'Xero');
  updateHUD();
});

// pointer events
canvas.addEventListener('mousedown', startDrag);
canvas.addEventListener('mousemove', moveDrag);
canvas.addEventListener('mouseup', endDrag);
canvas.addEventListener('mouseleave', endDrag);
canvas.addEventListener('touchstart', (e) => { startDrag(e); e.preventDefault(); });
canvas.addEventListener('touchmove', (e) => { moveDrag(e); e.preventDefault(); });
canvas.addEventListener('touchend', (e) => { endDrag(e); e.preventDefault(); });

// start
canvas.style.height = '560px';
resize();
initTargets();
resetTomato();
updateHUD();
requestAnimationFrame(gameLoop);
