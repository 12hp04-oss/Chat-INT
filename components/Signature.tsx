import React from 'react';

interface SignatureProps {
  className?: string;
}

const Signature: React.FC<SignatureProps> = ({ className = "" }) => {
  return (
    <div className={`select-none ${className}`}>
        <svg 
            width="200" 
            height="60" 
            viewBox="0 0 240 70" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                <linearGradient id="sigGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#3b82f6" /> {/* Blue */}
                    <stop offset="50%" stopColor="#22d3ee" /> {/* Cyan */}
                    <stop offset="100%" stopColor="#10b981" /> {/* Emerald */}
                </linearGradient>
            </defs>
            
            {/* Text: MR.anhtuanC# */}
            <text 
                x="10" 
                y="45" 
                fontFamily="'Segoe Script', 'Brush Script MT', cursive" 
                fontSize="38" 
                fontWeight="bold" 
                fill="url(#sigGradient)"
                style={{ fontStyle: 'italic' }}
            >
                MR.anhtuanC<tspan fill="#10b981">#</tspan>
            </text>

            {/* Decorative Swoosh Line */}
            <path 
                d="M 20 55 Q 120 65 220 45" 
                stroke="url(#sigGradient)" 
                strokeWidth="3" 
                strokeLinecap="round"
                fill="none"
                opacity="0.8"
            />
            
            {/* Tech Nodes on the swoosh */}
            <circle cx="220" cy="45" r="4" fill="white" stroke="#10b981" strokeWidth="2" />
            <circle cx="205" cy="49" r="2.5" fill="white" stroke="#22d3ee" strokeWidth="2" />
        </svg>
    </div>
  );
};

export default Signature;
