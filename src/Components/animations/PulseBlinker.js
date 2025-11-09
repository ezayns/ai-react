import React from 'react';
import './PulseBlinker.css';

const PulseBlinker = ({ isActive, mode = 'thinking', color = '#ffffff', backgroundColor = '#000000' }) => {
  
  // Function to ensure visibility against background
  const getVisibleColor = (dotColor, bgColor) => {
    const isDarkBackground = bgColor === '#000000' || 
                            bgColor.startsWith('#1a') || 
                            bgColor.startsWith('#0f') ||
                            bgColor.startsWith('#16');
    
    if (isDarkBackground) {
      return dotColor === '#000000' ? '#ffffff' : dotColor;
    } else {
      return '#000000'; // Use black for light backgrounds
    }
  };

  const visibleColor = getVisibleColor(color, backgroundColor);

  return (
    <div className="pulse-blinker-container">
      <div 
        className={`pulse-blinker ${isActive ? 'active' : ''} ${mode}`}
        style={{
          '--pulse-color': visibleColor,
          '--glow-intensity': mode === 'speaking' ? '1' : '0.7'
        }}
      >
        <div className="blinker-core"></div>
        <div className="blinker-glow"></div>
        <div className="blinker-ripple"></div>
      </div>
      <div className="mode-indicator">
        {isActive ? `AI is ${mode}...` : 'Ready'}
      </div>
    </div>
  );
};

export default PulseBlinker;