import React from 'react';

interface FretCheatLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-7 w-[108px]',
  md: 'h-9 w-[138px]',
  lg: 'h-11 w-[168px]',
};

export const FretCheatLogo: React.FC<FretCheatLogoProps> = ({
  size = 'md',
  className = '',
}) => {
  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src="/assets/aistudio/Gemini_Generated_Image_wfjkqhwfjkqhwfjk_c6798080.jpeg"
        alt="FretCheat"
        draggable={false}
        className="w-[160%] max-w-none h-auto shrink-0 mix-blend-multiply brightness-[1.03] contrast-[1.06] pointer-events-none"
      />
    </span>
  );
};
