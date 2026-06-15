import React, { useEffect, useState } from "react";

interface Balloon {
  id: number;
  left: number; // percentage from left (0 to 100)
  size: number; // width in pixels
  color: string; // Tailwind bg-color or custom gradient
  delay: number; // animation delay in seconds
  duration: number; // animation duration in seconds
  swayAmt: number; // horizontal sway amplitude in pixels
}

export default function FloatingBalloons() {
  const [balloons, setBalloons] = useState<Balloon[]>([]);

  useEffect(() => {
    // Generate a list of randomized balloons
    const colors = [
      "from-pink-500/30 to-pink-600/40 border-pink-400/30 text-pink-400",
      "from-purple-500/30 to-purple-600/40 border-purple-400/30 text-purple-400",
      "from-indigo-500/30 to-indigo-600/40 border-indigo-400/30 text-indigo-400",
      "from-rose-500/30 to-rose-600/40 border-rose-400/30 text-rose-400",
      "from-amber-400/30 to-amber-500/40 border-amber-300/30 text-amber-300",
      "from-violet-500/30 to-violet-600/40 border-violet-400/30 text-violet-400",
    ];

    const initialBalloons = Array.from({ length: 15 }, (_, i) => {
      const size = Math.floor(Math.random() * 20) + 30; // 30px to 50px
      const left = Math.random() * 90 + 5; // 5% to 95%
      const delay = Math.random() * 8; // staggered launch delay up to 8s
      const duration = Math.random() * 10 + 12; // slow slow drift: 12s to 22s
      const swayAmt = Math.floor(Math.random() * 30) + 15; // 15px to 45px sway
      const color = colors[Math.floor(Math.random() * colors.length)];

      return {
        id: i,
        left,
        size,
        color,
        delay,
        duration,
        swayAmt,
      };
    });

    setBalloons(initialBalloons);
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-10 select-none">
      {/* Inject custom dynamic keyframe style blocks */}
      <style>{`
        @keyframes floatUp {
          0% {
            transform: translateY(110vh);
            opacity: 0;
          }
          10% {
            opacity: 0.8;
          }
          90% {
            opacity: 0.8;
          }
          100% {
            transform: translateY(-20vh);
            opacity: 0;
          }
        }

        @keyframes sway {
          0%, 100% {
            transform: translateX(0px);
          }
          50% {
            transform: translateX(var(--sway-distance));
          }
        }
      `}</style>

      {balloons.map((balloon) => {
        return (
          <div
            key={balloon.id}
            className="absolute bottom-0"
            style={{
              left: `${balloon.left}%`,
              animation: `floatUp ${balloon.duration}s linear infinite`,
              animationDelay: `${balloon.delay}s`,
              // Custom sway distance passed as custom variable to CSS
              ["--sway-distance" as any]: `${balloon.swayAmt}px`,
            }}
          >
            {/* The swaying balloon container */}
            <div
              style={{
                animation: `sway ${balloon.duration / 3.5}s ease-in-out infinite`,
              }}
              className="flex flex-col items-center"
            >
              {/* Balloon Bubble Body with custom gradient */}
              <div
                style={{
                  width: `${balloon.size}px`,
                  height: `${balloon.size * 1.25}px`,
                }}
                className={`rounded-t-full rounded-b-[40%] bg-gradient-to-b border backdrop-blur-[1px] relative shadow-[inset_0_4px_8px_rgba(255,255,255,0.2),0_10px_20px_rgba(0,0,0,0.15)] ${
                  balloon.color.split(" ")[0]
                } ${balloon.color.split(" ")[1]} ${balloon.color.split(" ")[2]}`}
              >
                {/* Visual Accent glare on the balloon bubble */}
                <div className="absolute top-[10%] left-[15%] w-[25%] h-[25%] bg-white/40 rounded-full blur-[1px]" />
              </div>

              {/* Knot Triangle */}
              <div
                className={`w-0 h-0 border-l-[4px] border-r-[4px] border-b-[6px] border-l-transparent border-r-transparent border-b-current -mt-[1px] ${
                  balloon.color.split(" ")[3]
                }`}
              />

              {/* Elegant hanging string */}
              <div
                style={{
                  height: `${balloon.size * 1.5}px`,
                }}
                className="w-[1px] bg-white/20 border-dashed border-l border-white/5"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
