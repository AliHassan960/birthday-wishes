import React, { useEffect, useRef, useState } from "react";
import { Music, Play, Pause, Disc, Upload, Volume2, Link2, Sparkles, AlertCircle } from "lucide-react";
import GlassCard from "./GlassCard";
import { audioSynth } from "../utils/audio";

interface AudioPlayerProps {
  musicType: "synth" | "preset_lofi" | "preset_orchestra" | "custom_upload" | "custom_url";
  customAudioUrl?: string;
  customAudioName?: string;
  onMusicChange: (
    type: "synth" | "preset_lofi" | "preset_orchestra" | "custom_upload" | "custom_url",
    url?: string,
    name?: string
  ) => void;
  isAmbientMode?: boolean; // When reading card
  candlesBlown?: boolean;  // Blow out activates track auto-play
}

export default function AudioPlayer({
  musicType,
  customAudioUrl,
  customAudioName,
  onMusicChange,
  isAmbientMode = false,
  candlesBlown = false,
}: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(80);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [inputUrl, setInputUrl] = useState("");
  const [synthNote, setSynthNote] = useState<number>(-1);

  const [soundBars, setSoundBars] = useState<number[]>(new Array(18).fill(12));
  const rAFRef = useRef<number | null>(null);

  // Sync volume with central audio singleton
  useEffect(() => {
    audioSynth.setPresetVolume(volume);
  }, [volume]);

  // Passive state watcher to sync visual play/pause indicators with real audio output state
  useEffect(() => {
    const handler = setInterval(() => {
      const active = musicType === "synth"
        ? audioSynth.isPlaying()
        : (audioSynth.htmlAudio ? !audioSynth.htmlAudio.paused : false);
      if (active !== isPlaying) {
        setIsPlaying(active);
      }
    }, 450);
    return () => clearInterval(handler);
  }, [musicType, isPlaying]);

  // Handle preset change and load track
  useEffect(() => {
    audioSynth.initHtmlAudio();
    if (isPlaying && musicType !== "synth") {
      audioSynth.playPresetTrack(musicType, customAudioUrl);
    }
  }, [musicType, customAudioUrl]);

  // React strictly to candlesBlown event to trigger celebration music
  useEffect(() => {
    if (candlesBlown && isAmbientMode && !isPlaying) {
      togglePlay();
    }
  }, [candlesBlown]);

  const togglePlay = () => {
    if (musicType === "synth") {
      if (isPlaying) {
        audioSynth.stopMelody();
        setIsPlaying(false);
        setSynthNote(-1);
      } else {
        setIsPlaying(true);
        audioSynth.startMelody(
          (noteIndex) => {
            setSynthNote(noteIndex);
            // Simulate spectrum spikes correspond to notes
            setSoundBars((prev) =>
              prev.map(() => Math.floor(Math.random() * 28) + 12)
            );
          },
          () => {
            setIsPlaying(false);
            setSynthNote(-1);
          }
        );
      }
    } else {
      audioSynth.initHtmlAudio();
      if (isPlaying) {
        audioSynth.stopPresetTrack();
        setIsPlaying(false);
      } else {
        audioSynth.playPresetTrack(musicType, customAudioUrl);
        setIsPlaying(true);
      }
    }
  };

  // Sound Wave visualization animation frame
  useEffect(() => {
    const updateWave = () => {
      if (isPlaying) {
        setSoundBars((prev) =>
          prev.map((val) => {
            const factor = Math.random() > 0.5 ? 4 : -4;
            const newVal = val + factor;
            return Math.max(4, Math.min(45, newVal));
          })
        );
      } else {
        setSoundBars((prev) => prev.map((val) => Math.max(6, val - 2)));
      }
      rAFRef.current = requestAnimationFrame(updateWave);
    };

    rAFRef.current = requestAnimationFrame(updateWave);
    return () => {
      if (rAFRef.current) cancelAnimationFrame(rAFRef.current);
    };
  }, [isPlaying]);

  // Load custom local music file upload and convert to base64 for persistent browser recovery
  const handleLocalUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64Data = event.target?.result as string;
        try {
          localStorage.setItem("hbd_latest_uploaded_audio", base64Data);
          localStorage.setItem("hbd_latest_uploaded_audio_name", file.name);
        } catch (err) {
          console.warn("Could not cache file in localStorage because of size limit. State playback will still be enabled in current session.", err);
        }
        onMusicChange("custom_upload", base64Data, file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle stream link URL paste
  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputUrl.trim()) {
      onMusicChange("custom_url", inputUrl.trim(), "Custom Streaming Track");
    }
  };

  return (
    <GlassCard className="p-5 md:p-6 text-white space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-400">
            <Music className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs uppercase tracking-widest text-[#aaa] font-mono leading-none">
              Soundtrack Controller
            </h4>
            <p className="text-sm font-bold text-white mt-1 leading-none drop-shadow-sm">
              Custom Music &amp; Melodies
            </p>
          </div>
        </div>

        {/* Music Active Orb status indicator */}
        <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-full py-1 px-2.5 text-[11px] font-mono font-medium text-slate-300">
          <span className={`w-2 h-2 rounded-full ${isPlaying ? "bg-emerald-400 animate-ping" : "bg-zinc-500"}`} />
          <span>{isPlaying ? "Playing" : "Muted"}</span>
        </div>
      </div>

      {/* RENDER MUSIC SELECT BOARD FOR DESIGNERS/CREATORS */}
      {!isAmbientMode && (
        <div className="space-y-4 pt-2">
          {/* Preset Buttons Grid */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-2 font-mono">
              Choose Soundtrack Preset
            </label>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => onMusicChange("synth")}
                className={`py-3 px-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all ${
                  musicType === "synth"
                    ? "bg-indigo-500/30 border-indigo-500/80 text-white font-bold"
                    : "bg-slate-900/50 border-white/5 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>Synthetic Melody</span>
              </button>

              <button
                type="button"
                onClick={() => onMusicChange("preset_lofi")}
                className={`py-3 px-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all ${
                  musicType === "preset_lofi"
                    ? "bg-indigo-500/30 border-indigo-500/80 text-white font-bold"
                    : "bg-slate-900/50 border-white/5 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Disc className="w-4 h-4" />
                <span>Lofi Beats 🎹</span>
              </button>

              <button
                type="button"
                onClick={() => onMusicChange("preset_orchestra")}
                className={`py-3 px-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all ${
                  musicType === "preset_orchestra"
                    ? "bg-indigo-500/30 border-indigo-500/80 text-white font-bold"
                    : "bg-slate-900/50 border-white/5 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Volume2 className="w-4 h-4" />
                <span>Upbeat Piano 🌟</span>
              </button>
            </div>
          </div>

          {/* Upload Custom Music Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            
            {/* Local file uploader */}
            <div className="space-y-1">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">Upload Your Own Song</span>
              <label className={`flex items-center justify-center gap-2 border px-3 py-3 rounded-2xl cursor-pointer text-xs font-semibold text-slate-300 transition-all ${
                musicType === "custom_upload"
                  ? "bg-pink-600/20 border-pink-500/85 text-white shadow-md shadow-pink-500/5"
                  : "bg-slate-950/70 hover:bg-slate-950 border-white/10 hover:border-white/20"
              }`}>
                <Upload className="w-4 h-4 text-pink-400" />
                <span className="truncate max-w-[130px]">{customAudioName || "Choose .mp3 file"}</span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleLocalUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Link paste */}
            <div className="space-y-1">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">Or Paste Stream Link</span>
              <form onSubmit={handleUrlSubmit} className="flex gap-1.5">
                <div className="relative flex-1">
                  <input
                    type="url"
                    placeholder="https://example.com/song.mp3"
                    value={inputUrl}
                    onChange={(e) => setInputUrl(e.target.value)}
                    className={`w-full border rounded-2xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 ${
                      musicType === "custom_url"
                        ? "bg-indigo-500/20 border-indigo-500/80"
                        : "bg-slate-950 border-white/10"
                    }`}
                  />
                  <Link2 className="w-3.5 h-3.5 text-slate-600 absolute right-3 top-2.5 pointer-events-none" />
                </div>
                <button
                  type="submit"
                  className="px-3 bg-indigo-600 hover:bg-indigo-500 rounded-2xl text-[11px] font-bold text-white transition-all whitespace-nowrap"
                >
                  Set URL
                </button>
              </form>
            </div>

          </div>

          {musicType === "custom_upload" && (
            <div className="bg-pink-950/10 border border-pink-900/20 p-2.5 rounded-xl text-[10px] text-pink-300">
              💡 Your uploaded track is stored locally for immediate playback. For seamless sharing, make sure the file duration is compact!
            </div>
          )}
        </div>
      )}

      {/* AMBIENT MUSIC HUD CONTROLLERS */}
      <div className="bg-black/40 border border-white/5 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Track Details */}
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center relative ${isPlaying ? "animate-spin [animation-duration:8s]" : ""}`}>
            <Disc className="w-6 h-6 text-pink-400" />
            <div className="w-2.5 h-2.5 rounded-full bg-black absolute" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white truncate max-w-[170px]">
              {musicType === "synth" ? "Cozy Synthesized Melody" : customAudioName || "Festive Celebration Sync"}
            </p>
            <p className="text-[10px] text-zinc-400 font-mono">
              {musicType === "synth" ? "105 BPM • Retro Synth" : "Stereo Audio Track"}
            </p>
          </div>
        </div>

        {/* Dynamic Spectrum Waveform */}
        <div className="flex gap-[2px] items-center h-10 select-none">
          {soundBars.map((val, idx) => (
            <div
              key={idx}
              style={{ height: `${val}px` }}
              className={`w-[2.5px] rounded-full transition-all duration-150 ${
                isPlaying
                  ? "bg-gradient-to-t from-pink-500 via-purple-500 to-indigo-400 shadow-[0_0_8px_#f472b6]"
                  : "bg-slate-800"
              }`}
            />
          ))}
        </div>

        {/* Samsung Squircle Floating Play controller */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="w-12 h-12 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all outline-none"
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-slate-950" /> : <Play className="w-5 h-5 fill-slate-950 ml-0.5" />}
          </button>
        </div>

      </div>

      {musicType.startsWith("preset") && (
        <div className="flex gap-1 bg-indigo-900/10 p-2.5 rounded-xl border border-indigo-800/20 text-[10px] text-indigo-300">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Notice: Preset streaming options may require steady internet access to fetch correct audio codecs.</span>
        </div>
      )}
    </GlassCard>
  );
}
