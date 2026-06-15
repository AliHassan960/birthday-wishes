import React, { useState, useEffect } from "react";
import { Clock, Sparkles, Gift } from "lucide-react";

interface BirthdayCountdownProps {
  birthDate: string;
  recipientName: string;
}

export default function BirthdayCountdown({ birthDate, recipientName }: BirthdayCountdownProps) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isBirthDay: boolean;
  } | null>(null);

  useEffect(() => {
    if (!birthDate) return;

    const parts = birthDate.split("-");
    if (parts.length < 3) return;

    const birthMonth = parseInt(parts[1], 10) - 1; // 0-indexed
    const birthDay = parseInt(parts[2], 10);

    if (isNaN(birthMonth) || isNaN(birthDay)) return;

    const updateCountdown = () => {
      const now = new Date();
      const currentYear = now.getFullYear();

      // Check if today is the day
      const isBirthDay = now.getMonth() === birthMonth && now.getDate() === birthDay;

      if (isBirthDay) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isBirthDay: true });
        return;
      }

      // Target occurrence of birthday
      let targetDate = new Date(currentYear, birthMonth, birthDay, 0, 0, 0);

      // If it passed this year, point to next year
      if (now.getTime() > targetDate.getTime()) {
        targetDate = new Date(currentYear + 1, birthMonth, birthDay, 0, 0, 0);
      }

      const diff = targetDate.getTime() - now.getTime();

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds, isBirthDay: false });
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [birthDate]);

  if (!timeLeft) return null;

  if (timeLeft.isBirthDay) {
    return (
      <div id="birthday-alert-banner" className="w-full bg-gradient-to-r from-pink-500/20 via-purple-600/20 to-indigo-500/20 border border-pink-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left select-none animate-bounce [animation-duration:3s]">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-pink-500/20 text-pink-400">
            <Gift className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h4 className="text-sm font-black text-white uppercase tracking-wider">It's Celebrations Day! 🎉</h4>
            <p className="text-[10px] text-pink-200 mt-0.5">Today is {recipientName}'s beautiful birthday! May all wishes come true.</p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-white/10 px-3 py-1 rounded-full text-[10px] text-pink-300 font-mono font-bold">
          <Sparkles className="w-3.5 h-3.5 text-yellow-400 animate-spin" />
          <span>Active Today</span>
        </div>
      </div>
    );
  }

  return (
    <div id="elegant-birthday-countdown" className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 select-none backdrop-blur-xl transition-all hover:border-pink-500/20">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
          <Clock className="w-5 h-5 animate-pulse" />
        </div>
        <div className="text-center sm:text-left">
          <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5 justify-center sm:justify-start">
            <span>Countdown to Celebration</span>
            <span className="text-[9px] bg-pink-500/20 text-pink-300 px-1.5 py-0.5 rounded font-mono lowercase">HBD</span>
          </h4>
          <p className="text-[10px] text-zinc-400 mt-0.5 font-medium">Tracking upcoming special birthday hours of {recipientName}.</p>
        </div>
      </div>

      <div className="flex items-center gap-2 font-mono">
        {/* Days Box */}
        <div className="flex flex-col items-center min-w-[48px] bg-white/5 border border-white/10 px-2.5 py-1.5 rounded-xl">
          <span className="text-sm font-black text-white">{timeLeft.days}</span>
          <span className="text-[8px] text-zinc-400 uppercase font-semibold">days</span>
        </div>

        <span className="text-white/40 font-black animate-pulse">:</span>

        {/* Hours Box */}
        <div className="flex flex-col items-center min-w-[48px] bg-white/5 border border-white/10 px-2.5 py-1.5 rounded-xl">
          <span className="text-sm font-black text-white">
            {String(timeLeft.hours).padStart(2, "0")}
          </span>
          <span className="text-[8px] text-zinc-400 uppercase font-semibold">hours</span>
        </div>

        <span className="text-white/40 font-black animate-pulse">:</span>

        {/* Minutes Box */}
        <div className="flex flex-col items-center min-w-[48px] bg-white/5 border border-white/10 px-2.5 py-1.5 rounded-xl">
          <span className="text-sm font-black text-white">
            {String(timeLeft.minutes).padStart(2, "0")}
          </span>
          <span className="text-[8px] text-zinc-400 uppercase font-semibold">mins</span>
        </div>

        <span className="text-white/40 font-black animate-pulse">:</span>

        {/* Seconds Box */}
        <div className="flex flex-col items-center min-w-[48px] bg-white/5 border border-white/10 px-2.5 py-1.5 rounded-xl">
          <span className="text-sm font-black text-pink-400">
            {String(timeLeft.seconds).padStart(2, "0")}
          </span>
          <span className="text-[8px] text-zinc-400 uppercase font-semibold">secs</span>
        </div>
      </div>
    </div>
  );
}
