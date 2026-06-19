import React, { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Analytics } from '@vercel/analytics/react';
import { Gender, BannerSkin, WishVibe, GreetingConfig } from "./types";
import { audioSynth } from "./utils/audio";
import Confetti from "./components/Confetti";
import GlassCard from "./components/GlassCard";
import AudioPlayer from "./components/AudioPlayer";
import PhotoScrapbook from "./components/PhotoScrapbook";
import WishCarousel from "./components/WishCarousel";
import FireworksOverlay from "./components/FireworksOverlay";
import BirthdayCountdown from "./components/BirthdayCountdown";
import FloatingBalloons from "./components/FloatingBalloons";
import {
  Sparkles,
  Heart,
  Volume2,
  VolumeX,
  Share2,
  Copy,
  ArrowRight,
  Music,
  User,
  Sparkle,
  Mic,
  RotateCcw,
  MicOff,
  Check,
  Gift,
  Flame,
  Cake,
  Palette,
  PartyPopper,
  Disc,
  Clock,
} from "lucide-react";

export default function App() {
  // Mode toggle: "creator" to configure the card, or "recipient" to interact and enjoy the surprise
  const [mode, setMode] = useState<"creator" | "recipient">("creator");

  // Primary configuration state
  const [config, setConfig] = useState<GreetingConfig>({
    name: "",
    gender: "female",
    vibe: "wholesome",
    relationship: "Best Friend",
    skin: "pastel",
    musicType: "synth",
    customAudioUrl: "",
    customAudioName: "",
    wishes: [],
    pictures: [],
  });

  const [shareLink, setShareLink] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  
  // Link generation & DB fetch states
  const [loadingConfig, setLoadingConfig] = useState<boolean>(false);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [isGeneratingLink, setIsGeneratingLink] = useState<boolean>(false);

  // Surprise sequence states
  const [candlesBlown, setCandlesBlown] = useState<boolean>(false);
  const [blowStrength, setBlowStrength] = useState<number>(0);
  const [micActive, setMicActive] = useState<boolean>(false);
  const [recipientStep, setRecipientStep] = useState<"lights" | "music" | "birthday" | "wishes" | "pictures" >("lights");
  const [lightsOn, setLightsOn] = useState<boolean>(false);
  const [musicStarted, setMusicStarted] = useState<boolean>(false);
  const [showFireworks, setShowFireworks] = useState<boolean>(false);
  const [isSharedSession, setIsSharedSession] = useState<boolean>(false);
  
  // Custom interactive cursor highlights
  const [trail, setTrail] = useState<{ id: number; x: number; y: number }[]>([]);
  const trailIdCounter = useRef(0);

  // Mic analysis streams
  const audioContextRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const rafIdRef = useRef<number | null>(null);

  // Sync with sharable short link parameters on mount (Recipient view)
  useEffect(() => {
    const loadSharedCard = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const cardId = params.get("id");
        const b64Data = params.get("card");

        if (cardId || b64Data) {
          setIsSharedSession(true);
        }

        if (cardId) {
          setLoadingConfig(true);
          setLoadingError(null);
          const res = await fetch(`/api/get-card/${cardId}`);
          if (res.ok) {
            const parsed = await res.json();
            if (parsed && parsed.name) {
              setConfig(parsed);
              setMode("recipient");
              setRecipientStep("lights");
              setLightsOn(false);
              setMusicStarted(false);
              setCandlesBlown(false);
            } else {
              setLoadingError("Surprise birthday card configuration is empty.");
            }
          } else {
            setLoadingError("Surprise birthday card not found or has expired.");
          }
        } else if (b64Data) {
          const decodedString = atob(b64Data);
          const parsed = JSON.parse(decodedString);
          if (parsed && parsed.name) {
            // Double check pictures recovery from localStorage if exists
            let recoveredPics = parsed.pictures || [];
            try {
              const localPics = localStorage.getItem(`hbd_pics_${parsed.name}`);
              if (localPics) {
                recoveredPics = JSON.parse(localPics);
              }
            } catch (err) {
              console.warn("Could not read pictures from localStorage:", err);
            }

            // Recover custom uploaded audio from localStorage if exists on same browser
            let recoveredAudioUrl = parsed.customAudioUrl || "";
            try {
              const localAudioUrl = localStorage.getItem(`hbd_audio_${parsed.name}`);
              if (parsed.musicType === "custom_upload" && localAudioUrl) {
                recoveredAudioUrl = localAudioUrl;
              }
            } catch (err) {
              console.warn("Could not read custom audio from localStorage:", err);
            }

            const fullConfig = {
              ...parsed,
              pictures: recoveredPics,
              customAudioUrl: recoveredAudioUrl,
            };
            
            setConfig(fullConfig);
            setMode("recipient");
            setRecipientStep("lights");
            setLightsOn(false);
            setMusicStarted(false);
            setCandlesBlown(false);
          }
        }
      } catch (e) {
        console.warn("Could not load shared card params, fallback to fresh configuration", e);
        setLoadingError("Could not load shared surprise metadata correctly.");
      } finally {
        setLoadingConfig(false);
      }
    };

    loadSharedCard();
  }, []);

  // Update dynamic sharing parameters URL and persist locally
  useEffect(() => {
    if (config.name) {
      // 1. Persist pictures in localStorage to prevent long Base64 URL breakdown
      if (config.pictures && config.pictures.length > 0) {
        try {
          localStorage.setItem(`hbd_pics_${config.name}`, JSON.stringify(config.pictures));
        } catch (err) {
          console.warn("Could not copy pictures to localized database:", err);
        }
      }
      
      // Persist custom uploaded audio base64 in local storage
      if (config.customAudioUrl && config.musicType === "custom_upload") {
        try {
          localStorage.setItem(`hbd_audio_${config.name}`, config.customAudioUrl);
        } catch (err) {
          console.warn("Could not copy base64 audio to localized database:", err);
        }
      }

      // 2. Build lighter config shareable via email/instant message
      const lighterConfigForUrl = {
        ...config,
        pictures: config.pictures.slice(0, 1), // Only include 1 compressed cover picture in raw url to avoid limits
        customAudioUrl: config.musicType === "custom_upload" ? "" : config.customAudioUrl, // Strip huge raw base64 audio data out of sharing url query parameter to keep URL small and avoid crashes
      };

      try {
        let originUrl = window.location.origin + window.location.pathname;
        if (originUrl.includes("ais-dev-")) {
          originUrl = originUrl.replace("ais-dev-", "ais-pre-");
        }
        const serialized = btoa(unescape(encodeURIComponent(JSON.stringify(lighterConfigForUrl))));
        setShareLink(`${originUrl}?card=${serialized}`);
      } catch (err) {
        console.warn("Base64 conversion limit reached, trimming pictures.", err);
      }
    } else {
      setShareLink("");
    }
    setCopied(false);
  }, [config]);

  // Samsung tactile drag trails for dynamic sparks
  const handlePointerDrag = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const id = trailIdCounter.current++;
    setTrail((prev) => [...prev.slice(-15), { id, x, y }]);

    setTimeout(() => {
      setTrail((prev) => prev.filter((item) => item.id !== id));
    }, 750);
  };

  // Spark tone on rapid double tap
  const handleTactilePop = () => {
    audioSynth.playSparkle();
  };

  const handleMusicChange = (
    type: "synth" | "preset_lofi" | "preset_orchestra" | "custom_upload" | "custom_url",
    url?: string,
    name?: string
  ) => {
    setConfig((prev) => ({
      ...prev,
      musicType: type,
      customAudioUrl: url || "",
      customAudioName: name || "",
    }));
  };

  const handleWishesChange = (newWishes: string[]) => {
    setConfig((prev) => ({
      ...prev,
      wishes: newWishes,
    }));
  };

  const handlePicturesChange = (newPics: string[]) => {
    setConfig((prev) => ({
      ...prev,
      pictures: newPics,
    }));
  };

  // Microphone breath blowout detection
  const toggleMicInput = async () => {
    if (micActive) {
      stopMicTracker();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      micAnalyserRef.current = analyser;

      setMicActive(true);
      analysePeak();
    } catch (err) {
      console.warn("Microphone not available.", err);
      alert("Microphone connection is locked. No worries, you can press and hold the 'Press & Blow Out!' manual trigger instead!");
    }
  };

  const stopMicTracker = () => {
    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close();
    }
    micStreamRef.current = null;
    audioContextRef.current = null;
    micAnalyserRef.current = null;
    setMicActive(false);
    setBlowStrength(0);
  };

  const analysePeak = () => {
    if (!micAnalyserRef.current) return;
    const buffer = new Uint8Array(micAnalyserRef.current.frequencyBinCount);
    micAnalyserRef.current.getByteFrequencyData(buffer);

    let total = 0;
    for (let i = 0; i < buffer.length; i++) {
      total += buffer[i];
    }
    const avg = total / buffer.length;
    const intensity = Math.min(100, Math.floor((avg / 110) * 100));
    
    const calibratedPower = intensity > 15 ? intensity : 0;
    setBlowStrength((prev) => {
      const nextPower = Math.max(prev, calibratedPower);
      if (nextPower >= 85) {
        triggerBlowout();
      }
      return nextPower;
    });

    rafIdRef.current = requestAnimationFrame(analysePeak);
  };

  const simulateTactileBlow = () => {
    const cycle = setInterval(() => {
      setBlowStrength((prev) => {
        const next = Math.min(100, prev + 18);
        if (next >= 90) {
          triggerBlowout();
          clearInterval(cycle);
        }
        return next;
      });
    }, 55);

    const stopSim = () => {
      window.removeEventListener("mouseup", stopSim);
      window.removeEventListener("touchend", stopSim);
      clearInterval(cycle);
      setBlowStrength(0);
    };

    window.addEventListener("mouseup", stopSim);
    window.addEventListener("touchend", stopSim);
  };

  const triggerBlowout = () => {
    if (candlesBlown) return;
    setCandlesBlown(true);
    stopMicTracker();
    audioSynth.playCandleBlow();
    audioSynth.playTriumph();

    // Automatically transition to wishing surprise step after 1.4s delay
    setTimeout(() => {
      setRecipientStep("wishes");
    }, 1400);
  };

  const triggerShareCopy = () => {
    if (!shareLink) return;
    try {
      navigator.clipboard.writeText(shareLink).then(() => {
        setCopied(true);
        audioSynth.playSparkle();
        setTimeout(() => setCopied(false), 2500);
      }).catch((err) => {
        // Fallback method
        const dummy = document.createElement("input");
        document.body.appendChild(dummy);
        dummy.value = shareLink;
        dummy.select();
        document.execCommand("copy");
        document.body.removeChild(dummy);
        setCopied(true);
        audioSynth.playSparkle();
        setTimeout(() => setCopied(false), 2500);
      });
    } catch (e) {
      // Direct synchronous fallback
      const dummy = document.createElement("input");
      document.body.appendChild(dummy);
      dummy.value = shareLink;
      dummy.select();
      document.execCommand("copy");
      document.body.removeChild(dummy);
      setCopied(true);
      audioSynth.playSparkle();
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // Modern back-end database generation of perfect short link surprise cards
  const generateServerShortLink = async () => {
    if (!config.name.trim()) return;
    setIsGeneratingLink(true);
    try {
      const response = await fetch("/api/save-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (response.ok) {
        const data = await response.json();
        let originUrl = window.location.origin + window.location.pathname;
        if (originUrl.includes("ais-dev-")) {
          originUrl = originUrl.replace("ais-dev-", "ais-pre-");
        }
        const generatedUrl = `${originUrl}?id=${data.id}`;
        setShareLink(generatedUrl);
        
        // Attempt immediate clipboard copy with fallback
        try {
          navigator.clipboard.writeText(generatedUrl).then(() => {
            setCopied(true);
            audioSynth.playSparkle();
            setTimeout(() => setCopied(false), 3000);
          }).catch(() => {
            const dummy = document.createElement("input");
            document.body.appendChild(dummy);
            dummy.value = generatedUrl;
            dummy.select();
            document.execCommand("copy");
            document.body.removeChild(dummy);
            setCopied(true);
            audioSynth.playSparkle();
            setTimeout(() => setCopied(false), 3000);
          });
        } catch (copyErr) {
          const dummy = document.createElement("input");
          document.body.appendChild(dummy);
          dummy.value = generatedUrl;
          dummy.select();
          document.execCommand("copy");
          document.body.removeChild(dummy);
          setCopied(true);
          audioSynth.playSparkle();
          setTimeout(() => setCopied(false), 3000);
        }
      } else {
        console.error("Failed to generate short link.");
      }
    } catch (err) {
      console.error("Failed to post config to backend API:", err);
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const handleLaunchRecipient = () => {
    if (!config.name.trim()) return;
    setMode("recipient");
    setCandlesBlown(false);
    setRecipientStep("lights");
    setLightsOn(false);
    setMusicStarted(false);
    audioSynth.stopMelody();
  };

  const handleReturnToCreator = () => {
    stopMicTracker();
    audioSynth.stopMelody();
    audioSynth.stopPresetTrack();
    setMode("creator");
    setRecipientStep("lights");
    setLightsOn(false);
    setMusicStarted(false);
  };

  // Aesthetic Themes for Card Skins
  const skins = {
    pastel: "bg-radial-[at_top_right] from-[#1a113a] via-[#100826] to-[#0b0319] text-white",
    starry: "bg-gradient-to-tr from-[#020d20] via-[#091833] to-[#040814] text-slate-100",
    hearts: "bg-gradient-to-tr from-[#2d0b1d] via-[#1a0512] to-[#120109] text-rose-50",
    foil: "bg-gradient-to-tl from-[#031d24] via-[#000a12] to-[#03121b] text-cyan-50",
    gold: "bg-gradient-to-b from-[#1c1605] via-[#0c0a02] to-[#0e0c03] text-amber-50"
  };

  const borderAccents = {
    female: "from-pink-500 via-rose-400 to-purple-500",
    male: "from-blue-500 via-cyan-400 to-indigo-500",
  };

  const currentThemeBg = skins[config.skin || "pastel"];

  if (loadingConfig) {
    return (
      <div className="min-h-screen relative flex items-center justify-center bg-[#070119] text-white p-6 overflow-hidden">
        <div className="absolute top-1/4 -left-20 w-80 h-80 rounded-full bg-pink-500/10 blur-3xl pointer-events-none animate-pulse" />
        <div className="absolute top-2/3 -right-20 w-96 h-96 rounded-full bg-violet-600/10 blur-3xl pointer-events-none" />
        <GlassCard className="p-10 max-w-sm text-center flex flex-col items-center space-y-6 relative z-10">
          <div className="w-16 h-16 rounded-[22px] bg-gradient-to-tr from-pink-500/15 via-indigo-500/15 to-violet-500/15 border border-white/15 flex items-center justify-center text-pink-400 relative">
            <Gift className="w-8 h-8 animate-bounce" />
            <Sparkles className="w-4 h-4 text-amber-300 absolute -top-1 -right-1 animate-pulse" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-white font-sans bg-gradient-to-r from-blue-300 to-pink-300 text-transparent bg-clip-text">Loading Surprise Card...</h2>
            <p className="text-xs text-zinc-400 mt-2 max-w-[280px] leading-relaxed">
              Preparing the custom candle lit stage, music beats, and polaroid scrapbook slides built just for you! 🎂
            </p>
          </div>
          <div className="w-6 h-6 border-2 border-pink-400 border-t-transparent rounded-full animate-spin" />
        </GlassCard>
      </div>
    );
  }

  if (loadingError) {
    return (
      <div className="min-h-screen relative flex items-center justify-center bg-[#09031d] text-white p-6 overflow-hidden">
        <div className="absolute top-1/4 -left-20 w-80 h-80 rounded-full bg-pink-500/10 blur-3xl pointer-events-none animate-pulse" />
        <div className="absolute top-2/3 -right-20 w-96 h-96 rounded-full bg-violet-600/10 blur-3xl pointer-events-none" />
        <GlassCard className="p-8 max-w-sm text-center flex flex-col items-center space-y-6 relative z-10 border border-red-500/15 bg-black/40">
          <div className="w-16 h-16 rounded-[22px] bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            <Gift className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-white leading-tight">Oops! Surprise Link Invalid</h2>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">{loadingError}</p>
          </div>
          <button
            onClick={() => {
              window.location.search = ""; // clear URL
            }}
            className="w-full px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-xs text-white font-black uppercase tracking-wider shadow-lg active:scale-95 transition-all cursor-pointer"
          >
            Create Your Own Surprise Card
          </button>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className={`min-h-screen relative overflow-hidden transition-all duration-700 select-none ${currentThemeBg}`}>
      
      {/* Samsung glassmorphism floating color blobs */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 rounded-full bg-pink-500/10 blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute top-2/3 -right-20 w-96 h-96 rounded-full bg-violet-600/10 blur-3xl pointer-events-none" />
      
      <Confetti gender={config.gender} active={mode === "recipient" && recipientStep === "birthday" && candlesBlown} />

      {/* FIXED SAMSUNG-STYLE GLASS HEADER */}
      <header className="sticky top-0 z-40 bg-black/10 backdrop-blur-xl border-b border-white/5 py-4 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          {/* Logo with smooth squircles */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[14px] bg-white/10 border border-white/10 flex items-center justify-center text-white shadow-sm">
              <Gift className="w-5.5 h-5.5 animate-bounce" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-white uppercase font-sans flex items-center gap-1">
                Samsung <span className="bg-gradient-to-r from-blue-400 to-pink-400 text-transparent bg-clip-text font-black">Glassmorphic</span> Card
              </h2>
              <p className="text-[10px] text-zinc-400 font-medium">Bespoke Interactive Scrapbook</p>
            </div>
          </div>

          {/* Action pills */}
          <div className="flex items-center gap-2">
            {mode === "recipient" && !isSharedSession && (
              <button
                type="button"
                onClick={handleReturnToCreator}
                className="px-4 py-2 bg-white/15 hover:bg-white/20 border border-white/10 text-white rounded-full text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 shadow-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Return To Edit</span>
              </button>
            )}
          </div>

        </div>
      </header>

      {/* MAIN CONTAINER PLATFORM */}
      <main className="relative z-15 max-w-6xl mx-auto px-4 py-8 flex flex-col items-center justify-center">

        {/* ================================================================ */}
        {/* ======================= MODE A: CREATOR VIEW =================== */}
        {/* ================================================================ */}
        {mode === "creator" && (
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT BOARD - CREATION PARAMETERS */}
            <div className="lg:col-span-7 bg-white/5 border border-white/10 rounded-[32px] p-6 sm:p-8 backdrop-blur-2xl shadow-xl flex flex-col gap-6">
              
              <div>
                <span className="text-[10px] tracking-widest uppercase font-mono px-3 py-1 rounded-full bg-white/10 text-zinc-300 font-semibold">
                  Personalization Wizard
                </span>
                <h1 className="text-3xl font-extrabold tracking-tight mt-3 text-white">
                  Craft an Immersive Galaxy Card
                </h1>
                <p className="text-sm text-zinc-400 mt-2">
                  Build a premium wishing letter, upload sweet photo memories, select an customized music soundtrack, and watch them blow real breath onto their device screen!
                </p>
              </div>

              <div className="h-px bg-white/5" />

              {/* Step Forms */}
              <div className="space-y-5">
                
                {/* 1. Name Input */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Who is the Birthday Guest? (Name)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      className="w-full bg-black/40 border border-white/10 rounded-[20px] px-4.5 py-4 text-white placeholder-zinc-500 font-semibold focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 transition-all text-sm"
                      placeholder="e.g. Alihassan, Sarah, Eleanor..."
                      value={config.name}
                      onChange={(e) => setConfig((prev) => ({ ...prev, name: e.target.value }))}
                    />
                    <User className="absolute right-4.5 top-4.5 w-4.5 h-4.5 text-zinc-500" />
                  </div>
                </div>

                {/* 1.5. Birth Date Input */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center justify-between">
                    <span>Birth Date (Optional)</span>
                    <span className="text-[10px] text-pink-400 font-mono capitalize">Enables Header Countdown</span>
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      className="w-full bg-black/40 border border-white/10 rounded-[20px] px-4.5 py-4 text-white placeholder-zinc-500 font-semibold focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 transition-all text-sm [color-scheme:dark]"
                      value={config.birthDate || ""}
                      onChange={(e) => setConfig((prev) => ({ ...prev, birthDate: e.target.value }))}
                    />
                  </div>
                </div>

                {/* 2. Gender classification toggles */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Skins Aesthetic Mode
                  </label>
                  <div className="grid grid-cols-2 gap-3.5">
                    <button
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, gender: "male" }))}
                      className={`flex items-center justify-center gap-2.5 py-4 rounded-[20px] border transition-all ${
                        config.gender === "male"
                          ? "bg-blue-600/20 border-blue-500 text-blue-300 font-extrabold shadow-lg shadow-blue-500/10"
                          : "bg-black/30 border-white/5 text-zinc-400 hover:text-white"
                      }`}
                    >
                      <span>Male Friend (♂)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, gender: "female" }))}
                      className={`flex items-center justify-center gap-2.5 py-4 rounded-[20px] border transition-all ${
                        config.gender === "female"
                          ? "bg-pink-600/20 border-pink-500 text-pink-300 font-extrabold shadow-lg shadow-pink-500/10"
                          : "bg-black/30 border-white/5 text-zinc-400 hover:text-white"
                      }`}
                    >
                      <span>Female Friend (♀)</span>
                    </button>
                  </div>
                </div>

                {/* 3. Skin choice selection */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1">
                    <Palette className="w-4 h-4 text-pink-400" />
                    <span>Select Background Canvas Skin</span>
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {(["pastel", "starry", "hearts", "foil", "gold"] as BannerSkin[]).map((skn) => (
                      <button
                        key={skn}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, skin: skn }))}
                        className={`py-3.5 rounded-xl border capitalize text-xs font-semibold tracking-wide transition-all ${
                          config.skin === skn
                            ? "bg-white/10 border-white/40 text-white font-bold"
                            : "bg-black/20 border-white/5 text-zinc-400 hover:bg-black/40"
                        }`}
                      >
                        {skn}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Photo Scrapbook Collage Uploader */}
                <PhotoScrapbook
                  images={config.pictures}
                  onImagesChange={handlePicturesChange}
                  birthdayPersonName={config.name}
                />

                {/* 5. Custom Wishes Slider edit board */}
                <WishCarousel
                  wishes={config.wishes}
                  onWishesChange={handleWishesChange}
                  birthdayPersonName={config.name}
                  config={config}
                  setConfig={setConfig}
                />

                {/* 5.5 Auto-play Carousel options toggle */}
                <div className="p-5 rounded-[22px] bg-black/40 border border-white/10 flex items-center justify-between gap-4 transition-all hover:border-pink-500/30">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wider">
                      <Clock className="w-4 h-4 text-pink-400 animate-pulse" />
                      <span>Auto-Play Wishes Carousel</span>
                    </span>
                    <span className="text-[10px] text-zinc-400 leading-relaxed">
                      If enabled, the recipient's wish cards will automatically transition to the next slide every 5 seconds.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, autoPlayCarousel: !prev.autoPlayCarousel }))}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      config.autoPlayCarousel ? "bg-pink-600" : "bg-zinc-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        config.autoPlayCarousel ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* 6. Custom audio soundtrack selection / files */}
                <AudioPlayer
                  musicType={config.musicType}
                  customAudioUrl={config.customAudioUrl}
                  customAudioName={config.customAudioName}
                  onMusicChange={handleMusicChange}
                  isAmbientMode={false}
                />

              </div>

              {/* LAUNCH SQUEEZE BAR */}
              <div className="border-t border-white/5 pt-6 flex flex-col sm:flex-row items-center gap-4">
                <button
                  type="button"
                  onClick={handleLaunchRecipient}
                  disabled={!config.name.trim()}
                  className={`w-full sm:w-auto px-8 py-4.5 rounded-[22px] font-bold text-white text-sm flex items-center justify-center gap-2 transition-all ${
                    config.name.trim()
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 scale-100 hover:scale-[1.02] active:scale-[0.98] cursor-pointer shadow-lg shadow-blue-500/10"
                      : "bg-zinc-800 border border-zinc-700 text-zinc-500 cursor-not-allowed"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Launch Interactive Live Preview</span>
                  <ArrowRight className="w-4.5 h-4.5 ml-1" />
                </button>

                {!config.name.trim() && (
                  <span className="text-xs text-rose-400 font-semibold">
                    ⚠️ Please fill out the birthday person's name to preview.
                  </span>
                )}
              </div>

            </div>

            {/* RIGHT BOARD: REALTIME SHARE CARD PILOT */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              {/* Samsung Squircle Preview Badge */}
              <GlassCard className="p-6 text-center flex flex-col items-center justify-center relative overflow-hidden">
                <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${borderAccents[config.gender]}`} />
                
                <div className="w-16 h-16 rounded-[22px] bg-black/60 border border-white/10 flex items-center justify-center mb-4 text-white">
                  {config.gender === "female" ? (
                    <Heart className="w-8 h-8 text-pink-400 animate-pulse fill-pink-500/20" />
                  ) : (
                    <Sparkle className="w-8 h-8 text-blue-400 animate-pulse" />
                  )}
                </div>

                <h3 className="text-xl font-bold text-white">
                  {config.name ? `Galaxy Card for ${config.name}` : "Pending Galaxy Card"}
                </h3>
                
                <p className="text-xs text-zinc-400 mt-2 max-w-[280px] leading-relaxed">
                  {config.name 
                    ? `A bespoke interactive tribute featuring ${config.pictures.length} custom-uploaded photo frames, 3 customized scrolling letters, and customized soundtracks in action!`
                    : "Fill out the panel parameters on the left to review your design instant preview here."
                  }
                </p>

                {config.name && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 mt-5">
                    <span className="px-2.5 py-1 rounded bg-black/50 border border-white/5 text-[10px] text-zinc-300 font-mono capitalize">
                      ✨ Skin: {config.skin}
                    </span>
                    <span className="px-2.5 py-1 rounded bg-black/50 border border-white/5 text-[10px] text-zinc-300 font-mono capitalize">
                      🤝 {config.relationship}
                    </span>
                    <span className="px-2.5 py-1 rounded bg-black/50 border border-white/5 text-[10px] text-zinc-300 font-mono capitalize">
                      📸 {config.pictures.length} Photos
                    </span>
                  </div>
                )}
              </GlassCard>

              {/* INSTANT SHARE LINK PANEL */}
              <GlassCard className="p-6 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <Share2 className="w-4.5 h-4.5 text-pink-400" />
                  <h3 className="text-sm font-bold text-white tracking-widest uppercase text-left">
                    Generate Shareable Surprise Link
                  </h3>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed text-left">
                  Create a short, lightweight URL that works perfectly on both smartphones 📱 and laptops 💻. It stores all custom photobook images and messages so your friend gets the exact experience instantly!
                </p>

                {config.name ? (
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={generateServerShortLink}
                      disabled={isGeneratingLink}
                      className={`w-full py-4 rounded-xl text-xs font-black uppercase tracking-wider text-white shadow-md active:scale-95 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r ${borderAccents[config.gender]}`}
                    >
                      {isGeneratingLink ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Generating Short Link...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                          <span>Generate &amp; Copy Short Link</span>
                        </>
                      )}
                    </button>

                    {shareLink && (
                      <div className="space-y-3 pt-1">
                        <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider text-left block">
                          Your Active Surprise Link:
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            readOnly
                            value={shareLink}
                            className="w-full bg-black/60 border border-white/10 text-xs text-zinc-200 rounded-[14px] pl-4 pr-24 py-4 select-all outline-none font-mono"
                          />
                          <button
                            onClick={triggerShareCopy}
                            className={`absolute right-1.5 top-1.5 px-3 py-2.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                              copied
                                ? "bg-green-600/30 text-green-300 border border-green-500/30"
                                : "bg-white/10 hover:bg-white/15 text-white"
                            }`}
                          >
                            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            <span>{copied ? "Copied!" : "Copy"}</span>
                          </button>
                        </div>

                        <div className="flex flex-col gap-2 bg-pink-950/10 p-4.5 rounded-xl border border-pink-500/10 text-[10px] sm:text-xs text-pink-300">
                          <div className="flex gap-2">
                            <span className="text-sm">💡</span>
                            <span className="text-left font-sans font-medium text-pink-200">
                              Surprise link is successfully active! Simply paste it on WhatsApp, Telegram, or Snapchat.
                            </span>
                          </div>
                          
                          <div className="mt-1 pl-6 text-left border-l-2 border-pink-500/30 space-y-1.5 text-zinc-400 font-sans text-[10px] leading-relaxed">
                            <p>
                              <strong>Note for AI Studio Preview:</strong> Chrome &amp; Safari block automatic clipboard copying inside nested preview frames. 
                              If the link didn't copy automatically, please click on the link box above which will highlight the text so you can copy with <kbd className="bg-white/10 px-1 rounded">Ctrl+C</kbd> / <kbd className="bg-white/10 px-1 rounded">Cmd+C</kbd>, or open the app in a <strong>New Tab</strong> using the icon at the top right of the screen!
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-5 text-center border border-dashed border-white/10 rounded-2xl text-zinc-650 text-xs font-semibold font-mono">
                    Awaiting Friend parameters setup
                  </div>
                )}
              </GlassCard>

            </div>

          </div>
        )}

        {/* ================================================================ */}
        {/* ====================== MODE B: RECIPIENT VIEW ================== */}
        {/* ================================================================ */}
        {mode === "recipient" && (
          <div className={`w-full flex flex-col items-center gap-6 mb-16 px-4 transition-all duration-500 ${
            recipientStep === "wishes" || recipientStep === "pictures"
              ? "max-w-2xl md:max-w-4xl lg:max-w-5xl"
              : "max-w-2xl"
          }`}>
            
            {/* ELEGANT BIRTHDAY COUNTDOWN HEADER */}
            {config.birthDate && (
              <BirthdayCountdown birthDate={config.birthDate} recipientName={config.name || "Friend"} />
            )}

            {/* PROGRESS STEPPER DOT BAR */}
            {!isSharedSession && (
              <div className="w-full flex items-center justify-between p-2.5 bg-black/40 border border-white/10 rounded-2xl text-[10px] sm:text-xs font-mono select-none">
                {[
                  { key: "lights", label: "Lights On", icon: "💡" },
                  { key: "birthday", label: "HBD Cake", icon: "🎂" },
                  { key: "wishes", label: "Letters", icon: "✉️" },
                  { key: "pictures", label: "Polaroids", icon: "📸" }
                ].map((step) => {
                  const keys = ["lights", "birthday", "wishes", "pictures"];
                  const currentIdx = keys.indexOf(recipientStep);
                  const stepIdx = keys.indexOf(step.key);
                  
                  const isCurrent = step.key === recipientStep;
                  const isCompleted = stepIdx < currentIdx || 
                                      (step.key === "lights" && lightsOn) || 
                                      (step.key === "birthday" && candlesBlown);
                                      
                  const isUnlocked = isCompleted || 
                                     step.key === "lights" || 
                                     (step.key === "birthday" && lightsOn) || 
                                     (step.key === "wishes" && candlesBlown) || 
                                     (step.key === "pictures" && candlesBlown);

                  return (
                    <button
                      key={step.key}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => {
                        audioSynth.playSparkle();
                        setRecipientStep(step.key as any);
                      }}
                      className={`flex items-center gap-1 sm:gap-1.5 px-2.5 py-2 rounded-xl transition-all ${
                        isCurrent
                          ? "bg-white text-slate-950 font-bold scale-105 shadow-md shadow-white/10"
                          : isCompleted
                          ? "text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 hover:text-white"
                          : isUnlocked
                          ? "text-slate-300 bg-white/5 border border-white/5 hover:bg-white/10"
                          : "text-zinc-650 bg-black/20 border border-transparent cursor-not-allowed opacity-50"
                      }`}
                    >
                      <span>{step.icon}</span>
                      <span className="hidden md:inline text-[10px] tracking-tight">{step.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* MAIN ACTIVE PLAYSTAGE WITH DRAG TRAIL */}
            <div
              onPointerMove={handlePointerDrag}
              onClick={handleTactilePop}
              className="w-full relative transition-all duration-500"
            >
              <GlassCard
                id="galaxy-recipient-panel"
                className="p-6 sm:p-8 min-h-[500px] flex flex-col items-center justify-center border border-white/20 shadow-2xl relative overflow-hidden"
              >
                
                {/* DYNAMIC HANGING GARLAND STRING LIGHTS */}
                <div className="absolute top-0 left-0 w-full z-30 pointer-events-none overflow-hidden h-14">
                  {/* Curved hanging cord line */}
                  <svg className="absolute top-0 left-0 w-full h-8 opacity-25" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 10" preserveAspectRatio="none">
                    <path d="M0,0 Q25,6 50,0 T100,0" fill="none" stroke="white" strokeWidth="0.3" />
                  </svg>
                  
                  {/* Space-balanced hanging light bulbs */}
                  <div className="flex justify-around px-4">
                    {[
                      { color: "bg-red-500", glow: "shadow-[0_0_12px_#f43f5e,0_0_20px_#f43f5e]" },
                      { color: "bg-amber-400", glow: "shadow-[0_0_12px_#fbbf24,0_0_20px_#fbbf24]" },
                      { color: "bg-emerald-500", glow: "shadow-[0_0_12px_#10b981,0_0_20px_#10b981]" },
                      { color: "bg-sky-400", glow: "shadow-[0_0_12px_#38bdf8,0_0_20px_#38bdf8]" },
                      { color: "bg-pink-500", glow: "shadow-[0_0_12px_#ec4899,0_0_20px_#ec4899]" },
                      { color: "bg-purple-500", glow: "shadow-[0_0_12px_#a855f7,0_0_20px_#a855f7]" },
                      { color: "bg-orange-500", glow: "shadow-[0_0_12px_#f97316,0_0_20px_#f97316]" },
                      { color: "bg-cyan-300", glow: "shadow-[0_0_12px_#67e8f9,0_0_20px_#67e8f9]" },
                      { color: "bg-red-400", glow: "shadow-[0_0_12px_#f87171,0_0_20px_#f87171]" },
                      { color: "bg-yellow-300", glow: "shadow-[0_0_12px_#fde047,0_0_20px_#fde047]" },
                    ].map((bulb, i) => {
                      const glowEffect = lightsOn ? bulb.glow : "shadow-none opacity-25 bg-zinc-600";
                      const animatePulse = lightsOn ? "animate-pulse" : "";
                      return (
                        <div key={i} className="flex flex-col items-center">
                          <div className="w-1 h-3 bg-zinc-800/80 rounded-b" />
                          <div
                            style={{ animationDelay: `${i * 0.12}s` }}
                            className={`w-2.5 h-3.5 rounded-full -mt-0.5 transition-all duration-[600ms] ${glowEffect} ${animatePulse} ${lightsOn ? bulb.color : ""}`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic drag particles trail */}
                {trail.map((pt, idx) => (
                  <div
                    key={pt.id}
                    style={{
                      left: pt.x,
                      top: pt.y,
                      transform: "translate(-50%, -50%) scale(" + (1 - idx / 15) + ")",
                      opacity: 1 - idx / 15,
                    }}
                    className={`absolute pointer-events-none w-3.5 h-3.5 rounded-full blur-[1px] z-50 bg-gradient-to-tr ${borderAccents[config.gender]} shadow-[0_0_8px_currentColor]`}
                  />
                ))}

                {/* Return button floating corner */}
                {!isSharedSession && (
                  <button
                    type="button"
                    onClick={handleReturnToCreator}
                    className="absolute top-4 right-4 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/50 hover:text-white text-[10px] font-semibold border border-white/5 transition-all z-40 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Back to Customizer</span>
                  </button>
                )}

                {/* STEP CONTROLLERS RENDER */}
                {recipientStep === "lights" && (
                  <div className="flex flex-col items-center text-center space-y-6 pt-6 pb-4 animate-fade-in">
                    {!lightsOn ? (
                      <>
                        <div className="relative">
                          <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-500 bg-zinc-800/20 text-zinc-400`}>
                            <Sparkles className="w-10 h-10 animate-spin [animation-duration:12s]" />
                          </div>
                          <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center text-xs shadow-md border border-[#ffffff40]">
                            🎈
                          </div>
                        </div>
                        
                        <div>
                          <h3 className="text-xl font-extrabold text-white">The Party Room is Dark... 🤫</h3>
                          <p className="text-xs text-zinc-300 mt-2.5 max-w-sm leading-relaxed">
                            A beautiful birthday surprise is waiting for <span className="text-pink-400 font-bold capitalize">{config.name}</span>! 
                            Flip the switch below to turn on the lights, start the celebratory music, and unlock your special celebration! ✨🎂
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setLightsOn(true);
                            setMusicStarted(true);
                            audioSynth.playSparkle();
                            
                            // Synchronously start music in click thread to ensure secure iframe autoplay permission
                            if (config.musicType === "synth") {
                              audioSynth.startMelody(() => {}, () => {});
                            } else {
                              audioSynth.playPresetTrack(config.musicType, config.customAudioUrl);
                            }

                            // Auto advance to birthday cake screen immediately
                            setRecipientStep("birthday");
                          }}
                          className={`relative group px-8 py-4.5 rounded-[22px] text-xs font-black tracking-widest uppercase text-white shadow-lg active:scale-95 hover:scale-[1.03] transition-all cursor-pointer overflow-hidden bg-gradient-to-r ${borderAccents[config.gender]}`}
                        >
                          <span className="relative flex items-center gap-2">
                            💡 Turn On Party Lights!
                          </span>
                        </button>
                      </>
                    ) : (
                      <div className="text-zinc-400 text-xs py-4 animate-pulse">
                        Transitioning to your birthday cake... 🎂
                      </div>
                    )}
                  </div>
                )}

                {recipientStep === "birthday" && (
                  <div className="flex flex-col items-center w-full space-y-6 pt-4 animate-fade-in">
                    
                    <div className="text-center max-w-lg mb-4">
                      <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight flex flex-wrap justify-center items-center gap-x-2 gap-y-1">
                        <span>Happy Birthday,</span>
                        <motion.span
                          initial={{ opacity: 0, scale: 0.8, y: 15 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          transition={{
                            duration: 0.9,
                            delay: 0.5,
                            ease: [0.16, 1, 0.3, 1]
                          }}
                          className="text-pink-400 capitalize inline-block relative font-black px-1.5"
                        >
                          {config.name}
                          <motion.span 
                            initial={{ width: 0 }}
                            animate={{ width: "100%" }}
                            transition={{ delay: 1.1, duration: 0.8, ease: "easeOut" }}
                            className="absolute bottom-0 left-0 h-[3px] bg-gradient-to-r from-pink-500 to-rose-400 rounded-full"
                          />
                        </motion.span>
                        <span>! 🎉</span>
                      </h1>
                      {config.wishes && config.wishes[0] && (
                        <p className="text-sm sm:text-base text-zinc-300 mt-3 font-medium italic leading-relaxed whitespace-pre-line px-4">
                          "{config.wishes[0]}"
                        </p>
                      )}
                    </div>

                    {/* THREE-TIER CAKE COMPONENT */}
                    <div className="relative select-none flex flex-col items-center my-2">
                      
                      <div className="absolute -left-12 top-6 animate-pulse text-amber-300">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <div className="absolute -right-10 top-16 animate-bounce text-rose-400">
                        <Heart className="w-6 h-6 fill-rose-500/20" />
                      </div>

                      {/* CANDLES ROW */}
                      <div className="flex gap-4 justify-center items-end -mb-1 relative z-20">
                        {[1, 2, 3, 4, 5].map((candleIndex) => (
                          <div key={candleIndex} className="flex flex-col items-center animate-bounce" style={{ animationDelay: `${candleIndex * 0.15}s`, animationDuration: "3s" }}>
                            {/* FLAME */}
                            {!candlesBlown && (
                              <div className="w-4 h-8 pb-1 relative flex justify-center items-end animate-pulse">
                                <div className="w-2.5 h-5 bg-amber-400 rounded-full blur-[0.5px] relative animate-ping opacity-60" />
                                <div className="w-2 h-4.5 bg-orange-500 rounded-full absolute bottom-1 shadow-[0_0_10px_#f97316]" />
                                <div className="w-1 h-2.5 bg-yellow-100 rounded-full absolute bottom-1.5" />
                              </div>
                            )}

                            <div className="w-0.5 h-1.5 bg-zinc-700" />

                            <div className={`w-3.5 h-14 rounded-t-sm shadow-md flex flex-col justify-between overflow-hidden ${
                              config.gender === "female"
                                ? "bg-gradient-to-b from-pink-400 via-rose-300 to-pink-500"
                                : "bg-gradient-to-b from-cyan-400 via-blue-300 to-cyan-500"
                            }`}>
                              <div className="h-2 bg-white/30 transform rotate-12 -mt-1 w-full" />
                              <div className="h-2 bg-white/20 transform rotate-12 w-full" />
                              <div className="h-2 bg-white/20 transform rotate-12 w-full" />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* CAKE BODIES */}
                      <div className="w-56 sm:w-64 flex flex-col items-center relative z-10">
                        <div className={`w-40 h-10 rounded-t-xl relative shadow-inner overflow-hidden flex items-center justify-between px-4 ${
                          config.gender === "female" ? "bg-rose-100" : "bg-sky-100"
                        }`}>
                          <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
                          <div className="w-1.5 h-1.5 rounded bg-amber-400 rotate-45" />
                          <div className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                          <div className="w-1.5 h-1.5 rounded-full bg-pink-400" />
                        </div>

                        <div className={`w-52 h-14 relative flex flex-col justify-between overflow-hidden shadow-md ${
                          config.gender === "female"
                            ? "bg-gradient-to-r from-pink-400 via-rose-300 to-pink-400"
                            : "bg-gradient-to-r from-blue-400 via-cyan-300 to-blue-400"
                        }`}>
                          <div className="flex justify-around -mt-0.5">
                            {[1, 2, 3, 4, 5, 6].map((lip) => (
                              <div key={lip} className={`w-9 h-4 rounded-b-full shadow-inner ${
                                config.gender === "female" ? "bg-rose-100" : "bg-sky-100"
                              }`} />
                            ))}
                          </div>
                          <div className="h-2 bg-white/80 w-full" />
                        </div>

                        <div className={`w-60 h-16 rounded-b-xl relative flex flex-col justify-between overflow-hidden shadow-2xl ${
                          config.gender === "female"
                            ? "bg-gradient-to-r from-pink-500 via-pink-400 to-pink-500"
                            : "bg-gradient-to-r from-blue-500 via-indigo-400 to-blue-500"
                        }`}>
                          <div className="flex justify-around -mt-0.5">
                            {[1, 2, 3, 4, 5, 6, 7].map((drip) => (
                              <div key={drip} className={`w-8 h-4 rounded-b-full shadow-inner ${
                                config.gender === "female" ? "bg-pink-300" : "bg-cyan-300"
                              }`} />
                            ))}
                          </div>
                        </div>

                        <div className="w-72 h-3.5 bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 rounded-full shadow-md" />
                      </div>
                    </div>

                    {/* PRESSURE RANGE SENSOR CONTROLS */}
                    {!candlesBlown ? (
                      <div className="w-full max-w-md bg-black/40 p-4.5 rounded-[22px] border border-white/10 space-y-3.5">
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-xs font-mono text-zinc-400">
                            <span>Blow wind strength:</span>
                            <span className="font-bold text-white">{blowStrength}%</span>
                          </div>
                          <div className="w-full h-3 bg-black/40 border border-white/5 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${blowStrength}%` }}
                              className={`h-full transition-all duration-100 bg-gradient-to-r ${borderAccents[config.gender]}`}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2.5">
                          <button
                            key="enable-mic-b"
                            type="button"
                            onClick={toggleMicInput}
                            className={`px-3.5 py-3 rounded-[16px] text-xs font-bold flex items-center gap-1.5 transition-all outline-none ${
                              micActive
                                ? "bg-green-600/30 text-green-300 border border-green-500/30"
                                : "bg-zinc-800 border border-white/5 text-zinc-300 hover:text-white"
                            }`}
                          >
                            {micActive ? <Mic className="w-4 h-4 animate-pulse" /> : <MicOff className="w-4 h-4" />}
                            <span>{micActive ? "Mic Blowing" : "Enable Mic"}</span>
                          </button>

                          <button
                            type="button"
                            onMouseDown={simulateTactileBlow}
                            onTouchStart={simulateTactileBlow}
                            className="flex-1 bg-gradient-to-r from-pink-600 to-rose-500 hover:from-pink-500 hover:to-rose-400 py-3.5 px-4 rounded-[16px] text-xs font-black text-white hover:shadow-lg transition-all flex items-center justify-center gap-1 cursor-pointer select-none"
                          >
                            <Flame className="w-4 h-4" />
                            <span>Press &amp; Blow Out Candles!</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="py-4 text-emerald-400 font-bold text-center animate-pulse flex items-center gap-2 text-sm">
                        <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
                        <span>Wish Sent! Opening wishing letters surprise... ✉️</span>
                      </div>
                    )}

                  </div>
                )}

                {recipientStep === "wishes" && (
                  <div className="w-full space-y-6 pt-4 animate-fade-in flex flex-col items-center relative">
                    <FloatingBalloons />
                    <div className="text-center relative z-20">
                      <span className="text-[10px] tracking-widest font-mono uppercase text-pink-400 bg-pink-500/10 px-3 py-1 rounded-full border border-pink-500/20 font-bold">
                        ✉️ Letter Box
                      </span>
                      <h3 className="text-xl font-black text-white mt-2 mb-1">Custom Wishing Messages</h3>
                      <p className="text-xs text-zinc-400">Swivel left/right to read through the beautiful greeting messages left for you.</p>
                    </div>

                    <div className="w-full">
                      <WishCarousel
                        wishes={config.wishes}
                        onWishesChange={() => {}}
                        isAmbientMode={true}
                        birthdayPersonName={config.name}
                        config={config}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        audioSynth.playSparkle();
                        setRecipientStep("pictures");
                      }}
                      className={`px-8 py-4 rounded-[20px] text-xs font-black tracking-widest text-white uppercase active:scale-95 hover:scale-[1.02] shadow-md transition-all flex items-center gap-1.5 bg-gradient-to-r ${borderAccents[config.gender]}`}
                    >
                      <span>📸 Show Polaroids Gallery</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {recipientStep === "pictures" && (
                  <div className="w-full space-y-6 pt-4 animate-fade-in flex flex-col items-center">
                    <div className="text-center">
                      <span className="text-[10px] tracking-widest font-mono uppercase text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20 font-bold">
                        📸 Memory Box
                      </span>
                      <h3 className="text-xl font-black text-white mt-2 mb-1">Polaroid Scrapbook Album</h3>
                      <p className="text-xs text-zinc-400">Move, scatter, or tap on the nostalgia photo polaroid cards!</p>
                    </div>

                    <div className="w-full">
                      <PhotoScrapbook
                        images={config.pictures}
                        onImagesChange={() => {}}
                        isAmbientMode={true}
                        birthdayPersonName={config.name}
                        onFinishViewingFinalPhoto={() => {
                          audioSynth.playSparkle();
                          setShowFireworks(true);
                        }}
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3 pt-6 border-t border-white/5 w-full justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          audioSynth.playSparkle();
                          audioSynth.stopMelody();
                          audioSynth.stopPresetTrack();
                          setRecipientStep("lights");
                          setLightsOn(false);
                          setMusicStarted(false);
                          setCandlesBlown(false);
                        }}
                        className="px-6 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-white text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>🔄 Replay Birthday Journey</span>
                      </button>
                    </div>
                  </div>
                )}

              </GlassCard>
            </div>

          </div>
        )}

      </main>

      <footer className="w-full relative z-30 text-center py-10 border-t border-white/5 text-[11px] text-zinc-500 bg-black/10 select-none">
        <p>© 2026 Samsung Glass UI Birthday Portal. Built following high fidelity, fully customizable parameters.</p>
      </footer>

      {showFireworks && (
        <FireworksOverlay
          durationMs={7000}
          onComplete={() => setShowFireworks(false)}
        />
      )}
      <Analytics />
    </div>
  );
}
