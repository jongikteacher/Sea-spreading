import React, { useEffect, useRef, useState } from 'react';
import './App.css';

function App() {
  const canvasRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isNormalPolarity, setIsNormalPolarity] = useState(true);
  const [speed, setSpeed] = useState(1);
  
  // 지각 생성 기록: { polarity: boolean, width: number }
  const [crusts, setCrusts] = useState([{ isNormal: true, width: 0 }]);

  // 애니메이션 루프
  useEffect(() => {
    let animationFrameId;
    let lastTime = performance.now();

    const render = (time) => {
      const deltaTime = time - lastTime;
      lastTime = time;

      if (isPlaying) {
        setCrusts(prevCrusts => {
          const newCrusts = [...prevCrusts];
          const lastCrust = newCrusts[newCrusts.length - 1];
          
          // 극성이 바뀌었으면 새로운 블록 추가
          if (lastCrust.isNormal !== isNormalPolarity) {
            newCrusts.push({ isNormal: isNormalPolarity, width: 0 });
          } else {
            // 아니면 현재 블록 너비 증가 (해저 확장)
            lastCrust.width += (deltaTime * 0.05 * speed);
          }
          
          return newCrusts;
        });
      }

      drawCanvas();
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, isNormalPolarity, speed]);

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;

    ctx.clearRect(0, 0, width, height);

    // 저장된 지각 블록들을 역순으로 그려서 중앙에서 바깥으로 밀려나는 것처럼 표현
    let currentOffset = 0;
    
    // 가장 최근 블록이 중앙에 위치하도록 함
    for (let i = crusts.length - 1; i >= 0; i--) {
      const crust = crusts[i];
      const crustWidth = crust.width;
      
      // 색상 설정 (CSS 변수와 동일하게 맞춤)
      ctx.fillStyle = crust.isNormal ? '#ea580c' : '#0284c7';
      
      // 오른쪽으로 이동하는 지각
      ctx.fillRect(centerX + currentOffset, 0, crustWidth, height);
      // 왼쪽으로 이동하는 지각
      ctx.fillRect(centerX - currentOffset - crustWidth, 0, crustWidth, height);
      
      // 경계선 그리기 (선택사항)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(centerX + currentOffset, 0);
      ctx.lineTo(centerX + currentOffset, height);
      ctx.moveTo(centerX - currentOffset, 0);
      ctx.lineTo(centerX - currentOffset, height);
      ctx.stroke();

      currentOffset += crustWidth;
    }
  };

  // 캔버스 리사이즈 처리
  useEffect(() => {
    const canvas = canvasRef.current;
    const handleResize = () => {
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;
      drawCanvas();
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [crusts]);

  const togglePolarity = () => {
    setIsNormalPolarity(!isNormalPolarity);
  };

  const handleReset = () => {
    setCrusts([{ isNormal: true, width: 0 }]);
    setIsNormalPolarity(true);
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>고지자기 줄무늬 시각화</h1>
        <p>해령에서 생성되는 마그마와 지구 자기장 역전에 의한 대칭적 줄무늬 형성</p>
      </header>

      <main className="main-content">
        <div className="canvas-container">
          <canvas ref={canvasRef}></canvas>
          <div className="ridge-line"></div>
        </div>

        <div className="legend">
          <div className="legend-item">
            <div className="color-box color-normal"></div>
            <span>정자극기 (Normal)</span>
          </div>
          <div className="legend-item">
            <div className="color-box color-reversed"></div>
            <span>역자극기 (Reversed)</span>
          </div>
        </div>

        <div className="controls">
          <div className="control-group">
            <label>현재 자기장 상태</label>
            <button 
              className={`btn-toggle ${isNormalPolarity ? 'normal' : 'reversed'}`}
              onClick={togglePolarity}
            >
              {isNormalPolarity ? '정자극기 (N극이 북쪽)' : '역자극기 (S극이 북쪽)'}
            </button>
          </div>

          <div className="control-group">
            <label>확장 속도 (Speed: {speed}x)</label>
            <input 
              type="range" 
              className="slider"
              min="0.1" 
              max="3" 
              step="0.1" 
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
            />
          </div>

          <div className="control-group">
            <label>시뮬레이션 제어</label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                className="btn-toggle" 
                style={{ backgroundColor: '#475569', flex: 1 }}
                onClick={() => setIsPlaying(!isPlaying)}
              >
                {isPlaying ? '일시정지' : '재생'}
              </button>
              <button 
                className="btn-toggle" 
                style={{ backgroundColor: '#ef4444', flex: 1 }}
                onClick={handleReset}
              >
                초기화
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
