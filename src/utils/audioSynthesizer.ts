// Ambient harmonic tone synthesizer using Web Audio API

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscLeft: OscillatorNode | null = null;
  private oscRight: OscillatorNode | null = null;
  private isPlaying = false;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.05, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
  }

  public start(frequency = 432, binauralDiff = 6) {
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    if (this.isPlaying) return;

    // Left ear oscillator (carrier)
    this.oscLeft = this.ctx.createOscillator();
    this.oscLeft.type = "sine";
    this.oscLeft.frequency.setValueAtTime(frequency, this.ctx.currentTime);

    // Right ear oscillator (carrier + theta difference)
    this.oscRight = this.ctx.createOscillator();
    this.oscRight.type = "sine";
    this.oscRight.frequency.setValueAtTime(frequency + binauralDiff, this.ctx.currentTime);

    // Stereo panners if available, otherwise gentle gain
    try {
      const pannerL = this.ctx.createStereoPanner();
      pannerL.pan.setValueAtTime(-0.8, this.ctx.currentTime);
      this.oscLeft.connect(pannerL);
      pannerL.connect(this.masterGain);

      const pannerR = this.ctx.createStereoPanner();
      pannerR.pan.setValueAtTime(0.8, this.ctx.currentTime);
      this.oscRight.connect(pannerR);
      pannerR.connect(this.masterGain);
    } catch {
      this.oscLeft.connect(this.masterGain);
      this.oscRight.connect(this.masterGain);
    }

    this.oscLeft.start();
    this.oscRight.start();
    this.isPlaying = true;
  }

  public stop() {
    if (!this.isPlaying) return;
    try {
      this.oscLeft?.stop();
      this.oscRight?.stop();
      this.oscLeft?.disconnect();
      this.oscRight?.disconnect();
    } catch (e) {
      console.warn("Audio stop error", e);
    }
    this.oscLeft = null;
    this.oscRight = null;
    this.isPlaying = false;
  }

  public setVolume(val: number) {
    if (this.masterGain && this.ctx) {
      // smooth ramp
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(val, 0.2)), this.ctx.currentTime, 0.05);
    }
  }

  public getStatus() {
    return this.isPlaying;
  }
}

export const ambientEngine = new AmbientSoundEngine();
