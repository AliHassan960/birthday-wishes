import React, { useEffect, useRef } from "react";

interface FireworksOverlayProps {
  durationMs?: number; // How long the fireworks run
  onComplete?: () => void; // Optional callback when duration expires
}

export default function FireworksOverlay({
  durationMs = 6000,
  onComplete,
}: FireworksOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let isActive = true;

    // Set canvas dimensions
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Particle classes
    class Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      color: string;
      alpha: number;
      decay: number;
      gravity: number;
      friction: number;
      size: number;

      constructor(x: number, y: number, color: string) {
        this.x = x;
        this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 5 + 2;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.color = color;
        this.alpha = 1;
        this.decay = Math.random() * 0.015 + 0.008;
        this.gravity = 0.06;
        this.friction = 0.98;
        this.size = Math.random() * 2.5 + 1.5;
      }

      update() {
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
      }

      draw(c: CanvasRenderingContext2D) {
        c.save();
        c.globalAlpha = Math.max(0, this.alpha);
        c.beginPath();
        c.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        c.fillStyle = this.color;
        c.shadowBlur = 10;
        c.shadowColor = this.color;
        c.fill();
        c.restore();
      }
    }

    class Rocket {
      x: number;
      y: number;
      tx: number; // Target X
      ty: number; // Target Y
      vx: number;
      vy: number;
      color: string;
      trail: { x: number; y: number }[];
      trailLength: number;
      exploded: boolean;

      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height;
        this.tx = Math.random() * canvas.width * 0.8 + canvas.width * 0.1;
        this.ty = Math.random() * canvas.height * 0.5 + canvas.height * 0.1;
        
        const angle = Math.atan2(this.ty - this.y, this.tx - this.x);
        const speed = Math.random() * 6 + 10;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        
        const hue = Math.floor(Math.random() * 360);
        this.color = `hsl(${hue}, 100%, 65%)`;
        this.trail = [];
        this.trailLength = 8;
        this.exploded = false;
      }

      update() {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > this.trailLength) {
          this.trail.shift();
        }

        this.x += this.vx;
        this.y += this.vy;

        // Check if rocket reached high point or peak altitude
        if (this.vy >= 0 || this.y <= this.ty) {
          this.exploded = true;
        }
      }

      draw(c: CanvasRenderingContext2D) {
        c.save();
        c.beginPath();
        for (let i = 0; i < this.trail.length; i++) {
          const pt = this.trail[i];
          const opacity = (i + 1) / this.trail.length;
          c.fillStyle = this.color;
          c.globalAlpha = opacity * 0.6;
          c.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
    }

    let rockets: Rocket[] = [];
    let particles: Particle[] = [];

    // Launch initial batch
    for (let i = 0; i < 4; i++) {
      rockets.push(new Rocket());
    }

    // Animation Loop
    const loop = () => {
      if (!isActive) return;

      // Transparent trailing eraser to create long spark paths
      ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Periodically spawn new rockets
      if (Math.random() < 0.05 && rockets.length < 5) {
        rockets.push(new Rocket());
      }

      // Update and draw rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.update();
        r.draw(ctx);

        if (r.exploded) {
          // Burst spectacular colorful ring particles
          const burstSize = Math.floor(Math.random() * 40) + 30;
          for (let p = 0; p < burstSize; p++) {
            particles.push(new Particle(r.x, r.y, r.color));
          }
          rockets.splice(i, 1);
        }
      }

      // Update and draw sparkles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.update();
        p.draw(ctx);

        if (p.alpha <= 0) {
          particles.splice(i, 1);
        }
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    loop();

    // End after duration expiration
    const timer = setTimeout(() => {
      isActive = false;
      cancelAnimationFrame(animationFrameId);
      if (onComplete) {
        onComplete();
      }
    }, durationMs);

    return () => {
      isActive = false;
      cancelAnimationFrame(animationFrameId);
      clearTimeout(timer);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [durationMs, onComplete]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-50 pointer-events-none w-screen h-screen mix-blend-screen"
      style={{ background: "transparent" }}
      id="fireworks-canvas"
    />
  );
}
