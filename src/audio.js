/**
 * GuessIt - Audio Synthesizer
 * Generates retro arcade sounds and procedural ambient lo-fi music with Web Audio API.
 */
class SoundEffects {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.musicEnabled = false;
        this.musicInterval = null;
    }

    init() {
        if (!this.ctx && typeof window !== 'undefined') {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.ctx = new AudioContext();
            }
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        if (!this.enabled && this.musicEnabled) {
            this.stopAmbientMusic();
            this.musicEnabled = false;
        }
        return this.enabled;
    }

    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        if (this.musicEnabled) {
            this.enabled = true;
            this.startAmbientMusic();
        } else {
            this.stopAmbientMusic();
        }
        return this.musicEnabled;
    }

    playTone(frequency, type, duration, startTimeOffset = 0, gainValue = 0.08) {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;

        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        const start = this.ctx.currentTime + startTimeOffset;
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, start);

        gain.gain.setValueAtTime(gainValue, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(start);
        osc.stop(start + duration);
    }

    playClick() {
        this.playTone(600, 'sine', 0.04, 0, 0.05);
    }

    playError() {
        this.playTone(220, 'sawtooth', 0.12, 0, 0.08);
        this.playTone(180, 'sawtooth', 0.18, 0.08, 0.08);
    }

    playTooHigh() {
        this.playTone(620.00, 'triangle', 0.12, 0, 0.08);
        this.playTone(440.00, 'triangle', 0.18, 0.09, 0.08);
    }

    playTooLow() {
        this.playTone(330.00, 'triangle', 0.12, 0, 0.08);
        this.playTone(520.00, 'triangle', 0.18, 0.09, 0.08);
    }

    playProximity(level) {
        if (!this.enabled) return;
        if (level === 'burning') {
            this.playTone(880, 'sine', 0.1, 0, 0.09);
            this.playTone(1046.5, 'triangle', 0.2, 0.07, 0.09);
        } else if (level === 'hot') {
            this.playTone(659.25, 'sine', 0.12, 0, 0.08);
            this.playTone(783.99, 'sine', 0.15, 0.08, 0.08);
        } else if (level === 'warm') {
            this.playTone(523.25, 'sine', 0.15, 0, 0.07);
        } else if (level === 'cool') {
            this.playTone(392.00, 'sine', 0.16, 0, 0.07);
        } else if (level === 'freezing') {
            this.playTone(261.63, 'sine', 0.25, 0, 0.07);
        }
    }

    playClue() {
        this.playTone(523.25, 'sine', 0.08, 0, 0.07);
        this.playTone(783.99, 'sine', 0.08, 0.08, 0.07);
        this.playTone(1046.50, 'sine', 0.25, 0.16, 0.08);
    }

    playWin() {
        const notes = [
            { f: 523.25, t: 0.00, d: 0.14 },
            { f: 659.25, t: 0.11, d: 0.14 },
            { f: 783.99, t: 0.22, d: 0.14 },
            { f: 1046.50, t: 0.33, d: 0.40 },
            { f: 1318.51, t: 0.45, d: 0.50 }
        ];
        notes.forEach(n => this.playTone(n.f, 'sine', n.d, n.t, 0.12));
    }

    playLose() {
        const notes = [
            { f: 392.00, t: 0.00, d: 0.20 },
            { f: 349.23, t: 0.18, d: 0.22 },
            { f: 311.13, t: 0.36, d: 0.25 },
            { f: 261.63, t: 0.56, d: 0.50 }
        ];
        notes.forEach(n => this.playTone(n.f, 'sawtooth', n.d, n.t, 0.09));
    }

    startAmbientMusic() {
        this.stopAmbientMusic();
        this.init();
        if (!this.ctx) return;

        const chords = [
            [261.63, 329.63, 392.00, 493.88],
            [220.00, 261.63, 329.63, 392.00],
            [174.61, 261.63, 349.23, 440.00],
            [196.00, 246.94, 293.66, 392.00]
        ];

        let chordIndex = 0;
        const playNextChord = () => {
            if (!this.musicEnabled || !this.enabled || !this.ctx) return;
            const currentChord = chords[chordIndex % chords.length];
            chordIndex++;

            currentChord.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                const now = this.ctx.currentTime;
                const dur = 3.6;

                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now);

                const vol = 0.015;
                gain.gain.setValueAtTime(0.0001, now);
                gain.gain.linearRampToValueAtTime(vol, now + 0.8 + idx * 0.1);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

                osc.connect(gain);
                gain.connect(this.ctx.destination);

                osc.start(now);
                osc.stop(now + dur);
            });
        };

        playNextChord();
        this.musicInterval = setInterval(playNextChord, 3600);
    }

    stopAmbientMusic() {
        if (this.musicInterval) {
            clearInterval(this.musicInterval);
            this.musicInterval = null;
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = SoundEffects;
} else if (typeof window !== 'undefined') {
    window.SoundEffects = SoundEffects;
}
