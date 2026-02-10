import React from 'react';

interface LogoProps {
  className?: string;
  size?: number;
}

const ChatIntLogo: React.FC<LogoProps> = ({ className = "", size = 100 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 400 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="cyberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#06b6d4" /> {/* Cyan */}
          <stop offset="50%" stopColor="#3b82f6" /> {/* Blue */}
          <stop offset="100%" stopColor="#d946ef" /> {/* Fuchsia */}
        </linearGradient>
      </defs>

      {/* Group centered in 400x400 box */}
      <g>
        {/* --- BRAIN STRUCTURE --- */}
        {/* Center X=200, Y=135 */}
        <g transform="translate(200, 135)">
          {/* Left Hemisphere */}
          <path 
            d="M -5 -75 C -55 -70, -85 -45, -85 0 C -85 40, -55 70, -15 80" 
            stroke="url(#cyberGradient)" 
            strokeWidth="16" 
            strokeLinecap="round" 
            fill="none"
          />
          {/* Right Hemisphere */}
          <path 
            d="M 5 -75 C 55 -70, 85 -45, 85 0 C 85 40, 55 70, 15 80" 
            stroke="url(#cyberGradient)" 
            strokeWidth="16" 
            strokeLinecap="round" 
            fill="none"
          />
          
          {/* Center Line */}
          <path d="M 0 -55 L 0 55" stroke="url(#cyberGradient)" strokeWidth="10" strokeLinecap="round" opacity="0.5" />
          
          {/* Neurons */}
          <circle cx="-45" cy="-20" r="9" fill="white" stroke="#3b82f6" strokeWidth="5" />
          <path d="M -45 -20 L -25 0" stroke="url(#cyberGradient)" strokeWidth="7" strokeLinecap="round" />
          
          <circle cx="45" cy="-20" r="9" fill="white" stroke="#d946ef" strokeWidth="5" />
          <path d="M 45 -20 L 25 0" stroke="url(#cyberGradient)" strokeWidth="7" strokeLinecap="round" />
        </g>

        {/* --- INT TEXT --- */}
        {/* 
           Fixed Alignment: 
           Previous X translation was 85, pushing text to the right. 
           New X translation is 60 to center the text group (Total width ~280, Center ~140 relative).
           200 - 140 = 60.
        */}
        <g transform="translate(60, 235)">
          {/* I */}
          <path 
            d="M 25 0 L 25 90" 
            stroke="url(#cyberGradient)" 
            strokeWidth="26" 
            strokeLinecap="round"
          />
          
          {/* N */}
          <path 
            d="M 75 90 L 75 0 L 135 90 L 135 0" 
            stroke="url(#cyberGradient)" 
            strokeWidth="22" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            fill="none"
          />
          
          {/* T */}
          <path 
            d="M 185 0 L 255 0" 
            stroke="url(#cyberGradient)" 
            strokeWidth="26" 
            strokeLinecap="round"
          />
          <path 
            d="M 220 0 L 220 90" 
            stroke="url(#cyberGradient)" 
            strokeWidth="26" 
            strokeLinecap="round"
          />
        </g>

        {/* --- CONNECTIONS --- */}
        <g stroke="url(#cyberGradient)" strokeWidth="5" fill="none">
           {/* Left Connect: Brain (-15, 80) -> I (25 + 60 = 85) */}
           {/* Adjusted start points to align with brain bottom (200-15 = 185) and (200+15=215) */}
           
           <path d="M 185 215 L 110 235" />
           <circle cx="110" cy="235" r="5" fill="#06b6d4" />
           
           {/* Right Connect */}
           <path d="M 215 215 L 280 235" /> {/* Connects to top of T */}
           <circle cx="280" cy="235" r="5" fill="#d946ef" />
        </g>
      </g>
    </svg>
  );
};

export default ChatIntLogo;
