export type Gender = "male" | "female";

export type BannerSkin = "foil" | "starry" | "hearts" | "pastel" | "gold";

export type WishVibe = "wholesome" | "funny" | "poetic" | "classic" | "savage";

export interface WishData {
  title: string;
  paragraph: string;
  poem: string;
  ps: string;
}

export interface GreetingConfig {
  name: string;
  gender: Gender;
  vibe: WishVibe;
  relationship: string;
  age?: number;
  customDetails?: string;
  skin?: BannerSkin;
  
  // Custom Music State
  musicType: "synth" | "preset_lofi" | "preset_orchestra" | "custom_upload" | "custom_url";
  customAudioUrl?: string;
  customAudioName?: string;

  // Custom Wishes
  wishes: string[]; // Supports 2-3 different wishes custom editable 

  // Pictures Scrapbook
  pictures: string[]; // base64 or picture keys

  // Autoplay wishes option
  autoPlayCarousel?: boolean;

  // Optional birth date for countdown (formatted as YYYY-MM-DD)
  birthDate?: string;
}
