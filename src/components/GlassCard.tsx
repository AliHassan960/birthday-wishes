import React from "react";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  id?: string;
  key?: React.Key;
}

export default function GlassCard({ children, className = "", onClick, id }: GlassCardProps) {
  return (
    <div
      id={id}
      onClick={onClick}
      className={`
        relative overflow-hidden
        bg-white/8 backdrop-blur-3xl
        border border-white/15
        shadow-[0_24px_50px_rgba(0,0,0,0.4)]
        rounded-[28px]
        transition-all duration-300
        ${onClick ? "hover:bg-white/12 active:scale-[0.99] cursor-pointer" : ""}
        ${className}
      `}
    >
      {/* Premium subtle inner frost reflection */}
      <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/10 pointer-events-none" />
      
      {/* Light glow highlights */}
      <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.06),transparent) pointer-events-none" />

      {/* Content wrapper */}
      <div className="relative z-10 w-full h-full">
        {children}
      </div>
    </div>
  );
}
