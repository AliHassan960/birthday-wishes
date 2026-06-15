import { useEffect, useRef } from "react";
import { Gender } from "../types";

interface ConfettiProps {
  gender: Gender;
  active: boolean;
}

interface Particle {
  x: number;
  y: number;
  vX: number;
  vY: number;
  size: number;
  color: string;
  shape: "circle" | "heart" | "star" | "petal" | "square";
  rotation: number;
  rotationSpeed: number;
  opacity: number;
}

export default function Confetti({ gender, active }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Particle[] = [];

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const girlColors = ["#ff65a3", "#ff9dbd", "#ffccd5", "#e056fd", "#f687b3", "#faf089"];
    const boyColors = ["#00d2d3", "#341f97", "#54a0ff", "#48dbfb", "#1dd1a1", "#feca57"];

    const createParticle = (isInitial = false): Particle => {
      const colors = gender === "female" ? girlColors : boyColors;
      const shapes: Particle["shape"][] =
        gender === "female"
          ? ["circle", "heart", "petal"]
          : ["circle", "star", "square"];

      return {
        x: Math.random() * canvas.width,
        y: isInitial ? Math.random() * canvas.height : -10,
        vX: Math.random() * 4 - 2,
        vY: Math.random() * 4 + 2,
        size: Math.random() * 12 + 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: Math.random() * 0.04 - 0.02,
        opacity: Math.random() * 0.4 + 0.6,
      };
    };

    // Initialize initial batch
    if (active) {
      for (let i = 0; i < 120; i++) {
        particles.push(createParticle(true));
      }
    }

    const drawHeart = (c: CanvasRenderingContext2D, x: number, y: number, size: number) => {
      c.beginPath();
      c.moveTo(x, y + size / 4);
      c.quadraticCurveTo(x, y, x + size / 2, y);
      c.quadraticCurveTo(x + size, y, x + size, y + size / 3);
      c.quadraticCurveTo(x + size, y + size * 0.7, x, y + size);
      c.quadraticCurveTo(x - size, y + size * 0.7, x - size, y + size / 3);
      c.quadraticCurveTo(x - size, y, x - size / 2, y);
      c.quadraticCurveTo(x, y, x, y + size / 4);
      c.closePath();
      c.fill();
    };

    const drawStar = (c: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number) => {
      let rot = (Math.PI / 2) * 3;
      let x = cx;
      let y = cy;
      const step = Math.PI / spikes;

      c.beginPath();
      c.moveTo(cx, cy - outerRadius);
      for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * outerRadius;
        y = cy + Math.sin(rot) * outerRadius;
        c.lineTo(x, y);
        rot += step;

        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        c.lineTo(x, y);
        rot += step;
      }
      c.lineTo(cx, cy - outerRadius);
      c.closePath();
      c.fill();
    };

    const drawPetal = (c: CanvasRenderingContext2D, x: number, y: number, size: number) => {
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + size, y - size / 2, x + size, y + size / 2);
      c.quadraticCurveTo(x, y + size, x, y);
      c.closePath();
      c.fill();
    };

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (active && particles.length < 150 && Math.random() < 0.4) {
        particles.push(createParticle());
      }

      particles.forEach((p, idx) => {
        p.x += p.vX;
        p.y += p.vY;
        p.rotation += p.rotationSpeed;

        if (p.y > canvas.height + 20) {
          if (active) {
            particles[idx] = createParticle();
          } else {
            particles.splice(idx, 1);
            return;
          }
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;

        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "heart") {
          drawHeart(ctx, 0, -p.size / 2, p.size);
        } else if (p.shape === "star") {
          drawStar(ctx, 0, 0, 5, p.size, p.size / 2);
        } else if (p.shape === "petal") {
          drawPetal(ctx, 0, 0, p.size);
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        }

        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [gender, active]);

  return (
    <canvas
      className="pointer-events-none fixed top-0 left-0 z-40 h-full w-full"
      ref={canvasRef}
    />
  );
}
