import React, { useEffect, useState } from 'react';
import './EcgWaveform.css';

const AudioVisualizer = ({ isActive, mode = 'idle', backgroundColor = '#000000' }) => {
  const [wavePoints, setWavePoints] = useState([]);
  const [animationFrame, setAnimationFrame] = useState(0);

  // Get visible color based on background
  const getVisibleColor = (bgColor) => {
    const hex = bgColor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 128 ? '#000000' : '#ffffff';
  };

  // Generate smooth water wave points
  useEffect(() => {
    if (!isActive || mode === 'idle') {
      // Flat line when idle
      const flatPoints = Array(50).fill(60);
      setWavePoints(flatPoints);
      return;
    }

    const generateWave = () => {
      const points = [];
      const segments = 49;
      const width = 300;
      const height = 120;
      const time = animationFrame * 0.05;
      
      for (let i = 0; i <= segments; i++) {
        const x = (i / segments) * width;
        let y = height / 2;
        const position = i / segments;

        if (mode === 'listening') {
          // Gentle water waves for listening
          y = height / 2 + 
              Math.sin(time * 1.2 + position * Math.PI * 4) * 15 +
              Math.sin(time * 0.8 + position * Math.PI * 3) * 10 +
              Math.sin(time * 0.4 + position * Math.PI * 2) * 5;
        } else if (mode === 'thinking') {
          // Calm, rhythmic waves for thinking
          y = height / 2 + 
              Math.sin(time * 0.8 + position * Math.PI * 3) * 12 +
              Math.sin(time * 0.5 + position * Math.PI * 2) * 8 +
              Math.sin(time * 0.3 + position * Math.PI) * 4;
        } else if (mode === 'speaking') {
          // Energetic waves for speaking
          y = height / 2 + 
              Math.sin(time * 2 + position * Math.PI * 6) * 25 +
              Math.sin(time * 1.3 + position * Math.PI * 4) * 15 +
              Math.sin(time * 0.7 + position * Math.PI * 2) * 8 +
              Math.random() * 3; // Little randomness for natural feel
        }
        
        points.push(y);
      }
      
      setWavePoints(points);
      setAnimationFrame(prev => prev + 1);
    };

    const interval = setInterval(generateWave, 40);
    return () => clearInterval(interval);
  }, [isActive, mode, animationFrame]);

  const visibleColor = getVisibleColor(backgroundColor);

  // Convert points to SVG polyline format
  const generatePolylinePoints = () => {
    return wavePoints.map((y, index) => {
      const x = (index / (wavePoints.length - 1)) * 300;
      return `${x},${y}`;
    }).join(' ');
  };

  return (
    <div className="audio-visualizer-plain">
      <div className="visualizer-container">
        <svg 
          width="300" 
          height="140" 
          viewBox="0 0 300 140"
          className="wave-svg"
        >
          {/* Smooth Water Wave Line */}
          <polyline
            fill="none"
            stroke={visibleColor}
            strokeWidth="3"
            strokeLinecap="round"
            points={generatePolylinePoints()}
            className={`wave-line ${mode}`}
          />
          
          {/* Moving dot */}
          {isActive && mode !== 'idle' && (
            <circle
              cx={animationFrame % 300}
              cy={wavePoints[Math.floor((animationFrame % 300) / 6)] || 60}
              r="4"
              fill={visibleColor}
              className="wave-dot"
            />
          )}
        </svg>
      </div>
    </div>
  );
};

export default AudioVisualizer;