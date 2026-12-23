import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({ children, className = '', padding = 'md' }) => {
  const paddings = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      className={`rounded-2xl bg-white/95 border border-[#F8BBD0]/45 shadow-card backdrop-blur-xs ${paddings[padding]} ${className}`}
    >
      {children}
    </div>
  );
};
