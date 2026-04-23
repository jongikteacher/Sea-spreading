// 전역 에러 핸들러 (디버깅용)
window.onerror = function(msg, url, lineNo, columnNo, error) {
  const header = document.querySelector('h1');
  if (header) {
    header.textContent = "에러 발생: " + msg + " (줄: " + lineNo + ")";
    header.style.color = "red";
    header.style.fontSize = "16px";
  }
};

const canvas = document.getElementById('simulationCanvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('canvasContainer');

// UI Elements
const btnPolarity = document.getElementById('btnPolarity');
const speedSlider = document.getElementById('speedSlider');
const speedLabel = document.getElementById('speedLabel');
const btnPlayPause = document.getElementById('btnPlayPause');
const btnReset = document.getElementById('btnReset');

// State
let isPlaying = false; 
let isNormalPolarity = true;
let speed = 1;
// 시작 시 해양 지각이 전혀 없는 하나의 거대한 대륙 상태로 초기화 (열곡대 형성 전)
let crusts = [{ isNormal: true, width: 0 }];
let lastTime = performance.now();
let animationFrameId;

// Resize Canvas
function resizeCanvas() {
  canvas.width = container.clientWidth;
  canvas.height = container.clientHeight;
  drawCanvas();
}
window.addEventListener('resize', resizeCanvas);
window.addEventListener('load', resizeCanvas);
if (window.ResizeObserver) {
  const resizeObserver = new ResizeObserver(() => resizeCanvas());
  resizeObserver.observe(container);
}
resizeCanvas();

// Animation Loop
function render(time) {
  const deltaTime = time - lastTime;
  lastTime = time;

  if (isPlaying) {
    const lastCrust = crusts[crusts.length - 1];
    
    // 극성이 바뀌었으면 새로운 블록 추가
    if (lastCrust.isNormal !== isNormalPolarity) {
      crusts.push({ isNormal: isNormalPolarity, width: 0 });
    } else {
      // 해양 지각 확장
      lastCrust.width += (deltaTime * 0.05 * speed);
    }
  }

  drawCanvas();
  animationFrameId = requestAnimationFrame(render);
}
animationFrameId = requestAnimationFrame(render);

// Arrow Drawing Helper
function drawArrow(ctx, x, y, isUp, color = '#ffffff', scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (isUp) {
    ctx.moveTo(0, -10);
    ctx.lineTo(5, -2);
    ctx.lineTo(2, -2);
    ctx.lineTo(2, 10);
    ctx.lineTo(-2, 10);
    ctx.lineTo(-2, -2);
    ctx.lineTo(-5, -2);
  } else {
    ctx.moveTo(0, 10);
    ctx.lineTo(-5, 2);
    ctx.lineTo(-2, 2);
    ctx.lineTo(-2, -10);
    ctx.lineTo(2, -10);
    ctx.lineTo(2, 2);
    ctx.lineTo(5, 2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 1 / scale;
  ctx.stroke();
  ctx.restore();
}

// Render logic
function drawCanvas() {
  const width = canvas.width;
  const height = canvas.height;
  
  // 캔버스 크기가 0이면 그리지 않고 종료 (오류 방지)
  if (width === 0 || height === 0) return;

  const centerX = width / 2;
  
  // Parameters
  const slope = 0.12; // 해양 지각의 경사 (기존보다 가파르게 하여 해령이 솟아 보이게 함)
  const targetRidgeHeight = 220; // 완성된 해령의 깊이
  const initialRidgeHeight = 40; // 초기 육지에서의 열곡대 깊이
  const dropDistance = 200; // 해령이 바다 밑으로 가라앉기까지 필요한 확장 너비
  const crustThickness = 40; // 해양 지각 두께
  const seaLevel = 80; // 해수면 높이
  const slopeWidth = 90; // 대륙붕/대륙사면 너비
  const landHeight = 40; // 대륙의 평지 높이
  const contBottom = height; // 대륙 지각의 하단부가 화면 끝까지 닿도록 수정
  
  const totalCrustWidth = crusts.reduce((sum, c) => sum + c.width, 0);
  
  // 열곡대에서 해령으로의 진화: 확장이 진행될수록 골짜기가 점차 깊어지며 침강함
  let ridgeHeight = targetRidgeHeight;
  if (totalCrustWidth < dropDistance) {
    const progress = totalCrustWidth / dropDistance;
    // 부드러운 침강 애니메이션 (ease-in-out)
    const smoothProgress = progress * progress * (3 - 2 * progress);
    ridgeHeight = initialRidgeHeight + (targetRidgeHeight - initialRidgeHeight) * smoothProgress;
  }
  
  const lx = centerX - totalCrustWidth;
  const rx = centerX + totalCrustWidth;
  const lDepth = ridgeHeight + totalCrustWidth * slope;
  const rDepth = ridgeHeight + totalCrustWidth * slope;

  ctx.clearRect(0, 0, width, height);

  // 1. Sky
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(0, 0, width, seaLevel);

  // 2. Ocean Water (전체 배경으로 그리고, 육지가 없는 열곡/해령 부분만 물이 차오르게 됨)
  const oceanGrad = ctx.createLinearGradient(0, seaLevel, 0, height);
  oceanGrad.addColorStop(0, '#38bdf8');
  oceanGrad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, seaLevel, width, height - seaLevel);

  // Sea surface line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, seaLevel);
  ctx.lineTo(width, seaLevel);
  ctx.stroke();

  // 3. Mantle (지각 틈새로 바닷물이 비치는 것을 막기 위해 전체 지표면 아래를 덮음)
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.moveTo(-2000, height);
  ctx.lineTo(-2000, landHeight);
  ctx.lineTo(lx - slopeWidth, landHeight);
  ctx.lineTo(lx, lDepth);
  ctx.lineTo(centerX, ridgeHeight);
  ctx.lineTo(rx, rDepth);
  ctx.lineTo(rx + slopeWidth, landHeight);
  ctx.lineTo(width + 2000, landHeight);
  ctx.lineTo(width + 2000, height);
  ctx.closePath();
  ctx.fill();

  // 4. Continents (대륙 지각)
  // Left Continent Body
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.moveTo(-2000, contBottom);
  ctx.lineTo(-2000, landHeight);
  ctx.lineTo(lx - slopeWidth, landHeight);
  ctx.lineTo(lx, lDepth);
  ctx.lineTo(lx, contBottom);
  ctx.closePath();
  ctx.fill();

  // Right Continent Body
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.moveTo(rx, contBottom);
  ctx.lineTo(rx, rDepth);
  ctx.lineTo(rx + slopeWidth, landHeight);
  ctx.lineTo(width + 2000, landHeight);
  ctx.lineTo(width + 2000, contBottom);
  ctx.closePath();
  ctx.fill();

  // 5. Oceanic Crust Strips (생성된 고지자기 줄무늬)
  let currentOffset = 0;
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 1;
  
  for (let i = crusts.length - 1; i >= 0; i--) {
    const crust = crusts[i];
    const crustWidth = crust.width;
    if (crustWidth <= 0) continue;
    
    ctx.fillStyle = crust.isNormal ? '#ea580c' : '#0369a1';
    
    // Right Strip
    let currentRx = centerX + currentOffset;
    let ry1 = ridgeHeight + currentOffset * slope;
    let ry2 = ridgeHeight + (currentOffset + crustWidth) * slope;
    ctx.beginPath();
    ctx.moveTo(currentRx, ry1);
    ctx.lineTo(currentRx + crustWidth, ry2);
    ctx.lineTo(currentRx + crustWidth, ry2 + crustThickness);
    ctx.lineTo(currentRx, ry1 + crustThickness);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // Left Strip
    let currentLx = centerX - currentOffset - crustWidth;
    let ly1 = ridgeHeight + (currentOffset + crustWidth) * slope;
    let ly2 = ridgeHeight + currentOffset * slope;
    ctx.beginPath();
    ctx.moveTo(currentLx, ly1);
    ctx.lineTo(currentLx + crustWidth, ly2);
    ctx.lineTo(currentLx + crustWidth, ly2 + crustThickness);
    ctx.lineTo(currentLx, ly1 + crustThickness);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // === 잔류자기 화살표 표시 ===
    if (crustWidth >= 16) {
      const arrowCount = Math.floor(crustWidth / 40) + 1;
      const step = crustWidth / arrowCount;
      for (let j = 0; j < arrowCount; j++) {
        // Right side
        const offsetR = step / 2 + j * step;
        const centerXRight = currentRx + offsetR;
        const centerYRight = ridgeHeight + (centerXRight - centerX) * slope + crustThickness / 2;
        drawArrow(ctx, centerXRight, centerYRight, crust.isNormal, 'rgba(255, 255, 255, 0.85)');
        
        // Left side
        const offsetL = step / 2 + j * step;
        const centerXLeft = currentLx + crustWidth - offsetL; 
        const centerYLeft = ridgeHeight + (centerX - centerXLeft) * slope + crustThickness / 2;
        drawArrow(ctx, centerXLeft, centerYLeft, crust.isNormal, 'rgba(255, 255, 255, 0.85)');
      }
    }

    currentOffset += crustWidth;
  }

  // 6. Magma Chamber & Eruption
  ctx.fillStyle = '#fbbf24'; 
  ctx.beginPath();
  ctx.moveTo(centerX - 35, height);
  ctx.lineTo(centerX - 8, ridgeHeight + 5);
  ctx.lineTo(centerX + 8, ridgeHeight + 5);
  ctx.lineTo(centerX + 35, height);
  ctx.closePath();
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 20;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Eruption Glow
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(centerX, ridgeHeight + 5, 10, 0, Math.PI * 2);
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 15;
  ctx.fill();
  ctx.shadowBlur = 0;

  // 7. Global Magnetic Field Indicator (우측 상단 패널)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  // 호환성 처리: 구형 브라우저나 일부 모바일 웹뷰에서는 roundRect를 지원하지 않아 스크립트 전체가 멈추는 에러가 발생합니다.
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(width - 150, 10, 140, 105, 10);
  } else {
    const px = width - 150, py = 10, pw = 140, ph = 105, pr = 10;
    ctx.moveTo(px + pr, py);
    ctx.arcTo(px + pw, py, px + pw, py + ph, pr);
    ctx.arcTo(px + pw, py + ph, px, py + ph, pr);
    ctx.arcTo(px, py + ph, px, py, pr);
    ctx.arcTo(px, py, px + pw, py, pr);
  }
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.1)';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('현재 지구 자기장', width - 80, 32);
  
  const arrowColor = isNormalPolarity ? '#ea580c' : '#0284c7';
  drawArrow(ctx, width - 80, 62, isNormalPolarity, arrowColor, 1.5);
  
  ctx.fillStyle = arrowColor;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(isNormalPolarity ? 'N극 (정자극기)' : 'S극 (역자극기)', width - 80, 98);
}

// Event Listeners
btnPolarity.addEventListener('click', () => {
  isNormalPolarity = !isNormalPolarity;
  if (isNormalPolarity) {
    btnPolarity.textContent = '정자극기 (N극이 북쪽)';
    btnPolarity.className = 'btn-toggle normal';
  } else {
    btnPolarity.textContent = '역자극기 (S극이 북쪽)';
    btnPolarity.className = 'btn-toggle reversed';
  }
});

speedSlider.addEventListener('input', (e) => {
  speed = parseFloat(e.target.value);
  speedLabel.textContent = `확장 속도 (Speed: ${speed}x)`;
});

btnPlayPause.addEventListener('click', () => {
  isPlaying = !isPlaying;
  btnPlayPause.textContent = isPlaying ? '일시정지' : '재생';
  if (isPlaying) {
    lastTime = performance.now();
  }
});

btnReset.addEventListener('click', () => {
  crusts = [{ isNormal: true, width: 0 }]; // 완전히 붙어있는 육지로 초기화
  isNormalPolarity = true;
  btnPolarity.textContent = '정자극기 (N극이 북쪽)';
  btnPolarity.className = 'btn-toggle normal';
  isPlaying = false;
  btnPlayPause.textContent = '재생';
  drawCanvas();
});
