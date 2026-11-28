/**
 * GuessIt - Confetti Animation
 * Lightweight canvas particle explosion for celebrating wins.
 */
class ConfettiCannon {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
        this.particles = [];
        this.animationFrame = null;
        this.active = false;

        if (this.canvas) {
            this.resize();
            window.addEventListener('resize', () => this.resize());
        }
    }

    resize() {
        if (!this.canvas) return;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    start(durationMs = 4000) {
        if (!this.canvas || !this.ctx) return;
        this.resize();
        this.particles = [];
        this.active = true;

        const colors = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6', '#14b8a6'];
        const particleCount = 140;

        for (let i = 0; i < particleCount; i++) {
            this.particles.push({
                x: window.innerWidth * (0.3 + Math.random() * 0.4),
                y: window.innerHeight * 0.45,
                vx: (Math.random() - 0.5) * 16,
                vy: -Math.random() * 14 - 4,
                size: Math.random() * 8 + 4,
                color: colors[Math.floor(Math.random() * colors.length)],
                rotation: Math.random() * 360,
                rotSpeed: (Math.random() - 0.5) * 10,
                opacity: 1,
                gravity: 0.35 + Math.random() * 0.15
            });
        }

        const startTime = Date.now();
        const render = () => {
            if (!this.active) return;
            const elapsed = Date.now() - startTime;
            if (elapsed > durationMs && this.particles.length === 0) {
                this.stop();
                return;
            }

            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += p.gravity;
                p.vx *= 0.98;
                p.rotation += p.rotSpeed;

                if (elapsed > durationMs * 0.6) {
                    p.opacity = Math.max(0, p.opacity - 0.02);
                }

                if (p.y > this.canvas.height || p.opacity <= 0) {
                    this.particles.splice(i, 1);
                    continue;
                }

                this.ctx.save();
                this.ctx.translate(p.x, p.y);
                this.ctx.rotate((p.rotation * Math.PI) / 180);
                this.ctx.globalAlpha = p.opacity;
                this.ctx.fillStyle = p.color;
                this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
                this.ctx.restore();
            }

            if (this.particles.length > 0) {
                this.animationFrame = requestAnimationFrame(render);
            } else {
                this.stop();
            }
        };

        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }
        this.animationFrame = requestAnimationFrame(render);
    }

    stop() {
        this.active = false;
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }
        if (this.ctx && this.canvas) {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
        this.particles = [];
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ConfettiCannon;
} else if (typeof window !== 'undefined') {
    window.ConfettiCannon = ConfettiCannon;
}
