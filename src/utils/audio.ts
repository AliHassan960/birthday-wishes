// Web Audio API helper for synthesizer sounds and melodies

class AudioSynth {
  private ctx: AudioContext | null = null;
  private currentOscillators: { osc: OscillatorNode; gain: GainNode }[] = [];
  private melodyTimeout: any[] = [];
  private isMelodyPlaying: boolean = false;
  private onMelodyNoteCallback: ((noteIndex: number) => void) | null = null;
  private onMelodyEndCallback: (() => void) | null = null;
  
  // High fidelity HTML5 Audio singleton for continuous stream presets
  public htmlAudio: HTMLAudioElement | null = null;

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  initHtmlAudio() {
    if (typeof window !== "undefined" && !this.htmlAudio) {
      this.htmlAudio = new Audio();
      this.htmlAudio.loop = true;
      this.htmlAudio.volume = 0.8; // Set default volume to 80% directly on initialize
    }
  }

  playPresetTrack(musicType: string, customAudioUrl?: string) {
    try {
      this.initHtmlAudio();
      if (!this.htmlAudio) return;

      this.stopMelody();

      let src = "";
      if (musicType === "preset_lofi") {
        src = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3";
      } else if (musicType === "preset_orchestra") {
        src = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3";
      } else if (musicType === "custom_upload" && customAudioUrl) {
        src = customAudioUrl;
      } else if (musicType === "custom_url" && customAudioUrl) {
        src = customAudioUrl;
      }

      if (src) {
        // ALWAYS reload and load if it's a custom uploaded or custom URL track to bypass any browser relative URL resolved mismatches
        const isCustom = musicType === "custom_upload" || musicType === "custom_url";
        if (this.htmlAudio.src !== src || isCustom) {
          this.htmlAudio.src = src;
          this.htmlAudio.load();
        }
        
        // High compatibility promise chain with fallback
        const playPromise = this.htmlAudio.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn("Autoplay was prevented by browser policy. Interaction is required.", err);
          });
        }
      } else {
        this.htmlAudio.pause();
      }
    } catch (e) {
      console.error("Failed to start HTML Preset Track:", e);
    }
  }

  stopPresetTrack() {
    if (this.htmlAudio) {
      this.htmlAudio.pause();
    }
  }

  setPresetVolume(volumePercent: number) {
    this.initHtmlAudio();
    if (this.htmlAudio) {
      this.htmlAudio.volume = Math.max(0, Math.min(1, volumePercent / 100));
    }
  }


  playCandleBlow() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      
      const now = this.ctx.currentTime;
      // Synthesize noise/whoosh sound for candle blowout
      const bufferSize = this.ctx.sampleRate * 0.3; // 300ms
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noiseNode = this.ctx.createBufferSource();
      noiseNode.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1000, now);
      filter.frequency.exponentialRampToValueAtTime(100, now + 0.3);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

      noiseNode.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noiseNode.start(now);
    } catch (e) {
      console.warn("Audio Context blocked or failed:", e);
    }
  }

  playSparkle() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      
      const playTone = (freq: number, delay: number, dur: number) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + delay);
        
        gain.gain.setValueAtTime(0, now + delay);
        gain.gain.linearRampToValueAtTime(0.12, now + delay + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur);
      };

      playTone(987.77, 0, 0.15); // B5
      playTone(1174.66, 0.05, 0.15); // D6
      playTone(1318.51, 0.1, 0.2); // E6
      playTone(1567.98, 0.15, 0.25); // G6
    } catch (e) {
      console.warn(e);
    }
  }

  playPop() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
      
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {
      console.warn(e);
    }
  }

  playTriumph() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // Rich arpeggio chord (C Major / F Major vibes)
      const tones = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // Beautiful C Major arpeggio
      tones.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        
        gain.gain.setValueAtTime(0, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.15, now + idx * 0.08 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 1.2);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 1.3);
      });
    } catch (e) {
      console.warn(e);
    }
  }

  // Happy Birthday Melody Note Sequencer
  // Frequencies corresponding to notes:
  // C4=261.63, D4=293.66, E4=329.63, F4=349.23, G4=392.00, A4=440.00, B4=493.88
  // C5=523.25, Bb4=466.16
  private melodyNotes = [
    { freq: 261.63, dur: 0.3, delay: 0 },     // Happy
    { freq: 261.63, dur: 0.15, delay: 0.35 },  // birth-
    { freq: 293.66, dur: 0.45, delay: 0.5 },   // day
    { freq: 261.63, dur: 0.45, delay: 1.0 },   // to
    { freq: 349.23, dur: 0.45, delay: 1.5 },   // you
    { freq: 329.63, dur: 0.9, delay: 2.0 },    // ,

    { freq: 261.63, dur: 0.3, delay: 3.0 },    // Happy
    { freq: 261.63, dur: 0.15, delay: 3.35 },  // birth-
    { freq: 293.66, dur: 0.45, delay: 3.5 },   // day
    { freq: 261.63, dur: 0.45, delay: 4.0 },   // to
    { freq: 392.00, dur: 0.45, delay: 4.5 },   // you
    { freq: 349.23, dur: 0.9, delay: 5.0 },    // ,

    { freq: 261.63, dur: 0.3, delay: 6.0 },    // Happy
    { freq: 261.63, dur: 0.15, delay: 6.35 },  // birth-
    { freq: 523.25, dur: 0.45, delay: 6.5 },   // day
    { freq: 440.00, dur: 0.45, delay: 7.0 },   // dear
    { freq: 349.23, dur: 0.45, delay: 7.5 },   // [Name]
    { freq: 329.63, dur: 0.45, delay: 8.0 },   // (E)
    { freq: 293.66, dur: 0.9, delay: 8.5 },    // (D)

    { freq: 466.16, dur: 0.3, delay: 9.5 },    // Hap-
    { freq: 466.16, dur: 0.15, delay: 9.85 },  // py
    { freq: 440.00, dur: 0.45, delay: 10.0 },  // birth-
    { freq: 349.23, dur: 0.45, delay: 10.5 },  // day
    { freq: 392.00, dur: 0.45, delay: 11.0 },  // to
    { freq: 349.23, dur: 0.9, delay: 11.5 }    // you
  ];

  startMelody(
    onNote: (index: number) => void,
    onEnd: () => void
  ) {
    try {
      this.stopMelody();
      this.initCtx();
      if (!this.ctx) return;

      this.isMelodyPlaying = true;
      this.onMelodyNoteCallback = onNote;
      this.onMelodyEndCallback = onEnd;

      const tempoFactor = 0.95; // slightly faster/slower
      
      this.melodyNotes.forEach((note, index) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        // Warm electric piano sound (blend of sine + triangle waves or double harmonic)
        osc.type = "triangle";
        osc.frequency.setValueAtTime(note.freq, this.ctx!.currentTime + note.delay * tempoFactor);
        
        // Soft volume envelope
        const noteStart = this.ctx!.currentTime + note.delay * tempoFactor;
        const noteEnd = noteStart + note.dur * tempoFactor;

        gain.gain.setValueAtTime(0, noteStart);
        gain.gain.linearRampToValueAtTime(0.14, noteStart + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, noteEnd);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(noteStart);
        osc.stop(noteEnd);

        // Track oscillator for dynamic stop
        this.currentOscillators.push({ osc, gain });

        // Setup visual callbacks synchronised
        const tmOutNote = setTimeout(() => {
          if (this.isMelodyPlaying && this.onMelodyNoteCallback) {
            this.onMelodyNoteCallback(index);
          }
        }, note.delay * tempoFactor * 1000);

        this.melodyTimeout.push(tmOutNote);
      });

      // Total melody length is around 12.5 seconds * tempoFactor
      const totalDur = 12.6 * tempoFactor * 1000;
      const tmOutEnd = setTimeout(() => {
        this.stopMelody();
      }, totalDur);
      
      this.melodyTimeout.push(tmOutEnd);

    } catch (e) {
      console.error(e);
    }
  }

  stopMelody() {
    this.isMelodyPlaying = false;
    this.currentOscillators.forEach(({ osc, gain }) => {
      try {
        osc.stop();
        osc.disconnect();
        gain.disconnect();
      } catch (err) {}
    });
    this.currentOscillators = [];
    this.melodyTimeout.forEach(clearTimeout);
    this.melodyTimeout = [];
    if (this.onMelodyEndCallback) {
      this.onMelodyEndCallback();
      this.onMelodyEndCallback = null;
    }
    this.onMelodyNoteCallback = null;
  }

  isPlaying() {
    return this.isMelodyPlaying;
  }
}

export const audioSynth = new AudioSynth();
