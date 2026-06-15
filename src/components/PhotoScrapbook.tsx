import React, { useState } from "react";
import { Image as ImageIcon, Trash2, Maximize2, Plus, X, Heart, Eye, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import GlassCard from "./GlassCard";

interface PhotoScrapbookProps {
  images: string[];
  onImagesChange: (newImages: string[]) => void;
  isAmbientMode?: boolean; // True when viewing card, false in creator screen
  birthdayPersonName?: string;
  onFinishViewingFinalPhoto?: () => void;
}

export default function PhotoScrapbook({
  images,
  onImagesChange,
  isAmbientMode = false,
  birthdayPersonName = "Friend",
  onFinishViewingFinalPhoto,
}: PhotoScrapbookProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Convert uploaded files into base64 URLs
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const loaders = Array.from(files).map((file: File) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(reader.result as string);
        };
        reader.readAsDataURL(file);
      });
    });

    Promise.all(loaders).then((base64Strings) => {
      onImagesChange([...images, ...base64Strings]);
    });
  };

  const deleteImage = (indexToDelete: number) => {
    onImagesChange(images.filter((_, idx) => idx !== indexToDelete));
  };

  // Demo pictures for initial page view so that it isn't blank
  const defaultPics = [
    "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=600&auto=format&fit=crop&q=60",
    "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=600&auto=format&fit=crop&q=60",
    "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=600&auto=format&fit=crop&q=60",
  ];

  const displayedImages = images.length > 0 ? images : defaultPics;

  return (
    <div className="space-y-6">
      
      {/* CREATOR SIDE SCREEN: DISPLAY UPLOADER INSIDE SAMSUNG PANEL */}
      {!isAmbientMode && (
        <GlassCard className="p-6 text-white space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-pink-500/15 flex items-center justify-center border border-pink-500/20 text-pink-400">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs uppercase tracking-widest text-slate-400 font-mono leading-none">
                  Photobook Collage
                </h4>
                <p className="text-sm font-bold text-white mt-1 leading-none">
                  Memories &amp; Snapshots
                </p>
              </div>
            </div>

            <span className="text-xs bg-pink-500/10 px-2 py-1 rounded-lg text-pink-300 font-semibold border border-pink-500/20">
              {images.length} Photos Uploaded
            </span>
          </div>

          <p className="text-xs text-slate-400">
            Upload pictures of {birthdayPersonName || "your friend"}. We will transform them into Polaroid polar cards displaying elegant handwritten notes to scroll through!
          </p>

          {/* Photo uploads horizontal strip */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 pt-2">
            
            {/* Direct selector action squircle */}
            <label className="aspect-square bg-slate-950/70 hover:bg-slate-950 border-2 border-dashed border-white/10 hover:border-pink-500/40 rounded-2xl cursor-pointer flex flex-col items-center justify-center gap-1.5 transition-all">
              <Plus className="w-5 h-5 text-slate-400" />
              <span className="text-[10px] text-zinc-400 font-bold">Add Pics</span>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
              />
            </label>

            {/* List uploaded items with delete overlay */}
            {images.map((img, idx) => (
              <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden border border-white/5 bg-slate-900 group">
                <img src={img} alt="Celebration" className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                <button
                  type="button"
                  onClick={() => deleteImage(idx)}
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-red-400 transition-opacity"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}

          </div>
        </GlassCard>
      )}

      {/* AMBIENT SCREEN TRIBUTE: PHOTO Collage LAYOUT GREETING */}
      {isAmbientMode && (
        <div className="space-y-6">
          <div className="text-center">
            <h4 className="text-lg font-black tracking-wide text-white drop-shadow-sm flex items-center justify-center gap-1.5">
              <Heart className="w-5 h-5 fill-rose-500 text-rose-500 animate-pulse" />
              <span>Memories Scrapbook with {birthdayPersonName}</span>
            </h4>
            <p className="text-xs text-slate-400">
              {images.length > 0 
                ? "Tap on any polaroid photo memory card to focus in fullscreen details!"
                : "Swipe through custom-curated gallery highlights!"
              }
            </p>
          </div>

          {/* POLAROID INTERACTIVE COLLAGE */}
          <div className="flex flex-wrap items-center justify-center gap-6 py-4">
            {displayedImages.map((img, idx) => {
              // Create dynamic rotation angles for authentic physical layout scatter
              const rotations = ["-rotate-3", "rotate-3", "-rotate-2", "rotate-2", "-rotate-6", "rotate-6"];
              const selectedRot = rotations[idx % rotations.length];

              return (
                <div
                  key={idx}
                  onClick={() => setLightboxIndex(idx)}
                  style={{ transitionDelay: `${idx * 100}ms` }}
                  className={`
                    bg-white/10 backdrop-blur-xl border border-white/20 
                    p-3.5 pb-8 rounded-2xl shadow-xl hover:shadow-2xl hover:scale-105 hover:-translate-y-2
                    w-[160px] sm:w-[190px] cursor-pointer transition-all duration-300 transform
                    ${selectedRot}
                  `}
                >
                  <div className="relative aspect-square overflow-hidden rounded-lg bg-black/40">
                    <img
                      src={img}
                      alt={`Memory caption #${idx + 1}`}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent opacity-0 hover:opacity-100 flex items-center justify-center text-white text-xs transition-opacity font-semibold gap-1">
                      <Eye className="w-4 h-4" />
                      <span>View</span>
                    </div>
                  </div>

                  {/* Cute hand-written style footer captions */}
                  <div className="mt-3 text-center">
                    <p className="text-[12px] font-medium text-pink-200/90 font-serif italic truncate">
                      {idx === 0 && "Special Bond 💖"}
                      {idx === 1 && "Pure Sunshine 🚀"}
                      {idx === 2 && "Beautiful Inside & Out 🧸"}
                      {idx >= 3 && `Joyous Memory #${idx + 1}`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FULLSCREEN LIGHTBOX PREVIEW */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 bg-black/95 backdrop-blur-2xl z-50 flex flex-col items-center justify-center p-4 transition-all duration-300 animate-fade-in"
          onClick={() => {
            // If they close on the final image, trigger fireworks!
            if (lightboxIndex === displayedImages.length - 1 && onFinishViewingFinalPhoto) {
              onFinishViewingFinalPhoto();
            }
            setLightboxIndex(null);
          }}
        >
          {/* Header indicator */}
          <div className="absolute top-6 left-6 text-zinc-400 font-mono text-xs select-none flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-400 animate-pulse" />
            <span>Memory {lightboxIndex + 1} of {displayedImages.length}</span>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              if (lightboxIndex === displayedImages.length - 1 && onFinishViewingFinalPhoto) {
                onFinishViewingFinalPhoto();
              }
              setLightboxIndex(null);
            }}
            className="absolute top-6 right-6 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all hover:rotate-90 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Interactive slide region with side navigation arrows */}
          <div className="relative flex items-center justify-center w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            
            {/* Left Prev Arrow Button */}
            {lightboxIndex > 0 && (
              <button
                type="button"
                onClick={() => setLightboxIndex(lightboxIndex - 1)}
                className="absolute left-2 sm:-left-16 z-10 p-3 rounded-full bg-black/50 hover:bg-black/80 border border-white/10 text-white transition-all cursor-pointer hover:scale-110 active:scale-95"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            {/* Polaroid frame styled active slide */}
            <div className="bg-zinc-900 border border-white/10 p-4 sm:p-5 pb-10 sm:pb-12 rounded-[24px] shadow-2xl max-w-lg w-full transform transition-all duration-300 scale-95 animate-scale-up">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-black/40">
                <img
                  src={displayedImages[lightboxIndex]}
                  alt="Magnified Memory"
                  className="w-full h-full object-cover rounded-md"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="mt-4 sm:mt-5 text-center px-2">
                <p className="text-sm font-semibold text-pink-200 font-serif italic">
                  {lightboxIndex === 0 && "Special Bond 💖"}
                  {lightboxIndex === 1 && "Pure Sunshine 🚀"}
                  {lightboxIndex === 2 && "Beautiful Inside & Out 🧸"}
                  {lightboxIndex >= 3 && `Joyous Memory #${lightboxIndex + 1}`}
                </p>
              </div>
            </div>

            {/* Right Next Arrow / Finish Button */}
            <button
              type="button"
              onClick={() => {
                if (lightboxIndex < displayedImages.length - 1) {
                  setLightboxIndex(lightboxIndex + 1);
                } else {
                  // Final photo finished! Close lightbox and trigger beautiful fireworks.
                  if (onFinishViewingFinalPhoto) {
                    onFinishViewingFinalPhoto();
                  }
                  setLightboxIndex(null);
                }
              }}
              className={`absolute right-2 sm:-right-16 z-10 p-3 rounded-full border text-white transition-all cursor-pointer hover:scale-110 active:scale-95 flex items-center gap-1.5 ${
                lightboxIndex === displayedImages.length - 1
                  ? "bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 border-none shadow-lg px-4.5 py-3"
                  : "bg-black/50 hover:bg-black/80 border-white/10"
              }`}
            >
              {lightboxIndex === displayedImages.length - 1 ? (
                <>
                  <span className="text-xs font-black tracking-wider uppercase">Finish 🎉</span>
                </>
              ) : (
                <ChevronRight className="w-6 h-6" />
              )}
            </button>
          </div>

          <p className="text-xs text-slate-500 mt-6 text-center select-none">
            {lightboxIndex === displayedImages.length - 1
              ? "🎂 Click Finish to trigger the grand finale celebration!"
              : "Use side arrows or click outside to close"}
          </p>
        </div>
      )}

    </div>
  );
}
