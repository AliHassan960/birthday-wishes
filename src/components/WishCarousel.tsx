import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Heart, Sparkles, MessageSquare, Quote, RefreshCw, Wand } from "lucide-react";
import GlassCard from "./GlassCard";
import { GreetingConfig, WishVibe } from "../types";

interface WishCarouselProps {
  wishes: string[];
  onWishesChange: (newWishes: string[]) => void;
  isAmbientMode?: boolean; // Creator vs Recipient screen
  birthdayPersonName?: string;
  config?: GreetingConfig;
  setConfig?: React.Dispatch<React.SetStateAction<GreetingConfig>>;
}

export default function WishCarousel({
  wishes,
  onWishesChange,
  isAmbientMode = false,
  birthdayPersonName = "Eleanor",
  config,
  setConfig,
}: WishCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genSuccess, setGenSuccess] = useState<string | null>(null);

  // Initialize with some wholesome starter wishes if empty
  const defaultTemplates = [
    `Wishing you multiple slices of cake, huge hugs, and an unforgettable journey ahead! You are a brilliant soul who is destined for wonderful feats. Happy Birthday, ${birthdayPersonName}! ✨`,
    `On your special day, I wanted to remind you of how incredibly grateful I am to have you as my friend. Thank you for all the infinite late-night talks, the constant support, and the ridiculous inside jokes we share! 🍿💖`,
    `Happy Birthday to the most resilient, funny, and beautiful human being! May this upcoming year bring you absolute peace of mind, physical wealth, and adventures that keep you laughing daily! 🌟🧁`,
  ];

  const currentWishes = wishes.length >= 3 ? wishes : defaultTemplates;

  const updateIndividualWish = (index: number, val: string) => {
    const updated = [...currentWishes];
    updated[index] = val;
    onWishesChange(updated);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % currentWishes.length);
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + currentWishes.length) % currentWishes.length);
  };

  // AI Personalized wish generator trigger
  const handleAIGenerateWishes = async () => {
    if (!birthdayPersonName || !birthdayPersonName.trim()) {
      setGenError("Please provide the Birthday Guest's Name above before generating!");
      setTimeout(() => setGenError(null), 4000);
      return;
    }

    setIsGenerating(true);
    setGenError(null);
    setGenSuccess(null);

    try {
      const response = await fetch("/api/generate-wish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: birthdayPersonName,
          gender: config?.gender || "female",
          vibe: config?.vibe || "wholesome",
          relationship: config?.relationship || "Best Friend",
          customDetails: config?.customDetails || "",
        }),
      });

      if (!response.ok) {
        throw new Error("Could not connect to Gemini AI services. Check server environment setup.");
      }

      const data = await response.json();
      if (data && data.paragraph && data.poem) {
        const generatedWishes = [
          `${data.title || "Happy Birthday!"}\n\n${data.paragraph}`,
          `✨ Special Custom Poem ✨\n\n${data.poem}`,
          `🎈 Fun Birthday P.S. Note 🎈\n\n${data.ps || "Have an extraordinary day ahead!"}`
        ];
        onWishesChange(generatedWishes);
        setGenSuccess("Success! Beautiful custom wishes generated and saved!");
        setTimeout(() => setGenSuccess(null), 3500);
      } else {
        throw new Error("Received malformed layout response from Gemini writer.");
      }
    } catch (err: any) {
      console.error(err);
      setGenError(err?.message || "Failed to generate wishes. Check your connection or API configuration.");
      setTimeout(() => setGenError(null), 5000);
    } finally {
      setIsGenerating(false);
    }
  };

  // Set up autoplay interval if enabled and in ambient mode
  React.useEffect(() => {
    if (!isAmbientMode || !config?.autoPlayCarousel) return;

    const interval = setInterval(() => {
      handleNext();
    }, 5000);

    return () => clearInterval(interval);
  }, [isAmbientMode, config?.autoPlayCarousel, activeIndex, currentWishes.length]);

  return (
    <div className="space-y-6">
      
      {/* CREATOR SECTION: EDIT MULTIPLE WISHES */}
      {!isAmbientMode && (
        <GlassCard className="p-6 text-white space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-400">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs uppercase tracking-widest text-[#aaa] font-mono leading-none">
                Greeting Scribes
              </h4>
              <p className="text-sm font-bold text-white mt-1 leading-none">
                Write 3 Celebratory Birthday Wishes
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Write 2 to 3 personal heartfelt paragraphs, or use the AI magic builder below to design fully custom cards instantly.
          </p>

          {/* AI ASSISTANCE FIELDS & BUTTON */}
          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs text-indigo-300 font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>AI Scribe Assistant (Gemini)</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Relationship Input */}
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 uppercase font-bold">Your Relationship</label>
                <select
                  value={config?.relationship || "Best Friend"}
                  onChange={(e) => setConfig && setConfig((prev) => ({ ...prev, relationship: e.target.value }))}
                  className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Best Friend">Best Friend 🍿</option>
                  <option value="Sibling">Sibling 🏠</option>
                  <option value="Classmate">Classmate 🎒</option>
                  <option value="Colleague">Colleague 💼</option>
                  <option value="Partner">Partner ❤️</option>
                  <option value="Mentor">Mentor 🎓</option>
                  <option value="Childhood Friend">Childhood Bud 🚲</option>
                </select>
              </div>

              {/* Vibe Selection */}
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 uppercase font-bold">Wish Vibe/Tone</label>
                <select
                  value={config?.vibe || "wholesome"}
                  onChange={(e) => setConfig && setConfig((prev) => ({ ...prev, vibe: e.target.value as WishVibe }))}
                  className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 capitalize"
                >
                  <option value="wholesome">Wholesome 🌸</option>
                  <option value="funny">Funny 🍿</option>
                  <option value="poetic">Poetic ✍️</option>
                  <option value="classic">Classic ✨</option>
                  <option value="savage">Savage / Roast 🔥</option>
                </select>
              </div>
            </div>

            {/* Custom details / jokes */}
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-400 uppercase font-bold">Custom Details or Inside Jokes (Optional)</label>
              <input
                type="text"
                value={config?.customDetails || ""}
                onChange={(e) => setConfig && setConfig((prev) => ({ ...prev, customDetails: e.target.value }))}
                placeholder="e.g. Loves mangoes, Met in Tokyo, Inside joke about pineapple pizza..."
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Generate Trigger Button */}
            <button
              type="button"
              onClick={handleAIGenerateWishes}
              disabled={isGenerating}
              className="w-full py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider text-white transition-all transform hover:scale-[1.01] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 shadow-md border border-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Drafting custom card...</span>
                </>
              ) : (
                <>
                  <Wand className="w-4 h-4 text-amber-300 animate-pulse" />
                  <span>Generate AI Wishes with Gemini</span>
                </>
              )}
            </button>

            {genError && (
              <p className="text-[10px] font-semibold text-rose-400 mt-1.5 leading-relaxed text-left">
                ⚠️ {genError}
              </p>
            )}

            {genSuccess && (
              <p className="text-[10px] font-semibold text-emerald-400 mt-1.5 leading-relaxed text-left flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{genSuccess}</span>
              </p>
            )}
          </div>

          <div className="space-y-4 pt-1">
            {currentWishes.map((wsh, index) => (
              <div key={index} className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-indigo-300 font-mono">
                    Celebration Letter {index === 0 ? "Option #1: Wholesome" : index === 1 ? "Option #2: Sweet Memory" : "Option #3: Blessing & Future"}
                  </span>
                  <span className="text-[10px] text-zinc-500">Character count: {wsh.length}</span>
                </div>
                <textarea
                  rows={4}
                  value={wsh}
                  onChange={(e) => updateIndividualWish(index, e.target.value)}
                  placeholder={`Write your celebration paragraphs here for ${birthdayPersonName}...`}
                  className="w-full bg-slate-950 border border-white/10 rounded-2xl p-3.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-sans leading-relaxed"
                />
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* AMBIENT COMPONENT: RESPONSIVE CAROUSEL FOR RECIPIENT */}
      {isAmbientMode && (
        <div className="space-y-6 w-full">
          {/* DESKTOP VIEW: GORGEOUS GRID OF ALL CARDS */}
          <div className="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full pt-2">
            {currentWishes.map((wish, idx) => {
              const isFocused = idx === activeIndex;
              return (
                <GlassCard
                  key={idx}
                  onClick={() => setActiveIndex(idx)}
                  className={`p-6 min-h-[220px] flex flex-col justify-between relative overflow-hidden transition-all duration-500 border cursor-pointer group ${
                    isFocused
                      ? "border-pink-500 bg-pink-500/5 shadow-[0_0_25px_rgba(236,72,153,0.25)] scale-[1.03]"
                      : "border-white/10 hover:border-pink-500/40 bg-black/40 hover:scale-[1.01]"
                  }`}
                >
                  {/* Corner big quote design */}
                  <div className={`absolute top-4 right-4 pointer-events-none transition-colors duration-500 ${
                    isFocused ? "text-pink-500/10" : "text-white/5"
                  }`}>
                    <Quote className="w-12 h-12 transform scale-x-[-1]" />
                  </div>

                  <div className="space-y-4">
                    {/* Header info */}
                    <div className="flex items-center justify-between text-mono text-[10px] uppercase tracking-wider">
                      <span className={`font-semibold ${isFocused ? "text-pink-400" : "text-indigo-300"}`}>
                        💌 Letter {idx + 1} of {currentWishes.length}
                      </span>
                      {isFocused && config?.autoPlayCarousel && (
                        <span className="text-[8px] bg-pink-500/20 text-pink-300 px-1.5 py-0.5 rounded-full border border-pink-500/30 flex items-center gap-1 animate-pulse">
                          ⏱️ Auto-Playing
                        </span>
                      )}
                    </div>

                    {/* Text content */}
                    <p className={`text-sm leading-relaxed font-sans transition-colors duration-500 ${
                      isFocused ? "text-white font-medium" : "text-zinc-300 font-normal"
                    }`}>
                      "{wish}"
                    </p>
                  </div>

                  {/* Autoplay bottom line indicator for focused card */}
                  {isFocused && config?.autoPlayCarousel && (
                    <>
                      <style>{`
                        @keyframes autoplayProgressGrid {
                          0% { width: 0%; }
                          100% { width: 100%; }
                        }
                        .autoplay-bar-grid {
                          animation: autoplayProgressGrid 5000ms linear forwards;
                        }
                      `}</style>
                      <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/5 overflow-hidden">
                        <div
                          key={activeIndex} // forcing animation reset
                          className="h-full bg-gradient-to-r from-pink-500 to-indigo-500 autoplay-bar-grid"
                        />
                      </div>
                    </>
                  )}
                </GlassCard>
              );
            })}
          </div>

          {/* MOBILE VIEW: STAGGERED STACK OF DECK CARDS */}
          <div className="block md:hidden w-full relative">
            <div className="relative h-[250px] w-full mt-4 flex items-center justify-center">
              {currentWishes.map((wish, idx) => {
                // Calculate position relative to activeIndex
                const relativeIndex = (idx - activeIndex + currentWishes.length) % currentWishes.length;
                
                // Render up to 3 cards in the visible deck to look like a clean Stack
                if (relativeIndex > 2) return null;

                const isTop = relativeIndex === 0;

                return (
                  <div
                    key={idx}
                    style={{
                      transform: `translateY(${relativeIndex * 14}px) scale(${1 - relativeIndex * 0.05})`,
                      zIndex: 30 - relativeIndex,
                    }}
                    className={`absolute inset-x-0 top-0 transition-all duration-500 ease-out origin-bottom ${
                      isTop ? "opacity-100 pointer-events-auto" : "opacity-50 pointer-events-none"
                    }`}
                  >
                    <GlassCard className="p-6 h-[220px] flex flex-col justify-between relative overflow-hidden border border-white/25 shadow-2xl">
                      {/* Quote watermark */}
                      <div className="absolute top-4 right-4 text-white/5 pointer-events-none">
                        <Quote className="w-10 h-10 transform scale-x-[-1]" />
                      </div>

                      {/* Header */}
                      <div className="flex items-center justify-between mb-2 text-pink-400 font-medium font-mono text-[10px] uppercase tracking-wider">
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Letter {idx + 1} of {currentWishes.length}</span>
                        </div>
                        {isTop && config?.autoPlayCarousel && (
                          <span className="text-[8px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded-full border border-indigo-500/30 flex items-center gap-1 animate-pulse">
                            ⏱️ Auto
                          </span>
                        )}
                      </div>

                      {/* Wish slide inner content */}
                      <div className="flex-1 flex flex-col justify-center py-1 overflow-y-auto">
                        <p className="text-xs sm:text-sm font-medium text-slate-100 leading-relaxed font-sans whitespace-pre-line select-text text-center sm:text-left">
                          "{wish}"
                        </p>
                      </div>

                      {/* Progress bar inside the active card */}
                      {isTop && config?.autoPlayCarousel && (
                        <>
                          <style>{`
                            @keyframes autoplayProgressStack {
                              100% { width: 100%; }
                            }
                            .autoplay-bar-stack {
                              animation: autoplayProgressStack 5000ms linear forwards;
                            }
                          `}</style>
                          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/5 overflow-hidden">
                            <div
                              key={activeIndex}
                              className="h-full bg-gradient-to-r from-pink-500 to-indigo-500 autoplay-bar-stack"
                            />
                          </div>
                        </>
                      )}
                    </GlassCard>
                  </div>
                );
              })}
            </div>

            {/* Pagination dots & Controls underneath card stack */}
            <div className="flex items-center justify-between p-2 mt-4 bg-black/40 border border-white/10 rounded-2xl">
              <button
                type="button"
                onClick={handlePrev}
                className="w-8 h-8 rounded-full bg-slate-900 border border-white/10 hover:border-white/25 text-white flex items-center justify-center transition-transform active:scale-90"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-1.5">
                {currentWishes.map((_, dotIdx) => (
                  <button
                    key={dotIdx}
                    type="button"
                    onClick={() => setActiveIndex(dotIdx)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      activeIndex === dotIdx 
                        ? "w-5 bg-pink-400 shadow-[0_0_6px_#f472b6]" 
                        : "w-1.5 bg-slate-700"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="w-8 h-8 rounded-full bg-slate-900 border border-white/10 hover:border-white/25 text-white flex items-center justify-center transition-transform active:scale-90"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
