import React, { useEffect, useState } from 'react';
import './ListeningDots.css';

const ListeningDots = ({ isActive, mode = 'idle', backgroundColor = '#000000' }) => {
  const [activeDot, setActiveDot] = useState(0);
  const [pulse, setPulse] = useState(0);
  const totalDots = 50;
  const radius = 60;

  // Get visible color based on background
  const getVisibleColor = (bgColor) => {
    const hex = bgColor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 128 ? '#000000' : '#ffffff';
  };

  // Different animations for different modes
  useEffect(() => {
    if (!isActive || mode === 'idle') {
      setActiveDot(-1);
      return;
    }

    let interval;

    if (mode === 'listening') {
      // Fast, responsive rotation for listening
      interval = setInterval(() => {
        setActiveDot(prev => (prev + 2) % totalDots);
      }, 40);
    } else if (mode === 'thinking') {
      // Steady rotation for thinking
      interval = setInterval(() => {
        setActiveDot(prev => (prev + 1) % totalDots);
      }, 80);
    } else if (mode === 'speaking') {
      // Pulsing effect for speaking
      interval = setInterval(() => {
        setPulse(prev => (prev + 1) % 10);
      }, 150);
    }

    return () => clearInterval(interval);
  }, [isActive, mode, totalDots]);

  const calculateDotPosition = (index) => {
    const angle = (index / totalDots) * 2 * Math.PI;
    const x = radius * Math.cos(angle);
    const y = radius * Math.sin(angle);
    return { x, y };
  };

  const visibleColor = getVisibleColor(backgroundColor);

  return (
    <div className="listening-dots-plain">
      <div className="dots-circle">
        {Array.from({ length: totalDots }).map((_, index) => {
          const position = calculateDotPosition(index);
          const isActiveDot = index === activeDot;
          const distanceFromActive = Math.min(
            Math.abs(index - activeDot),
            totalDots - Math.abs(index - activeDot)
          );
          
          let glowIntensity, scale;

          if (mode === 'listening') {
            // Bright, fast chase for listening
            glowIntensity = Math.max(0, 1 - (distanceFromActive * 0.15));
            scale = isActiveDot ? 2.0 : 0.6 + (glowIntensity * 0.6);
          } else if (mode === 'thinking') {
            // Gentle rotation for thinking
            glowIntensity = Math.max(0, 1 - (distanceFromActive * 0.2));
            scale = isActiveDot ? 1.8 : 0.8 + (glowIntensity * 0.4);
          } else if (mode === 'speaking') {
            // All dots pulse together when speaking
            const pulseEffect = Math.sin((pulse / 10) * Math.PI);
            glowIntensity = 0.5 + (pulseEffect * 0.5);
            scale = 1 + (pulseEffect * 0.5);
          } else {
            // Idle state
            glowIntensity = 0.3;
            scale = 1;
          }
          
          return (
            <div
              key={index}
              className="dot"
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                backgroundColor: visibleColor,
                opacity: isActive ? glowIntensity : 0.2,
                boxShadow: isActive && mode !== 'idle' 
                  ? `0 0 ${10 * glowIntensity}px ${visibleColor}`
                  : 'none',
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

export default ListeningDots;