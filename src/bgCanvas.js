/**
 * GuessIt - Creative Dynamic Animated Background
 * Renders floating ethereal glowing orbs, drifting number particles, and subtle cursor glow.
 */
class CreativeBackground {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.orbs = [];
        this.mouse = { x: -1000, y: -1000, active: false };
        this.symbols = ['?', '42', '7', '100', '1', '∞', '✦', '99', '50', '★'];
        this.theme = 'galaxy';

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());

        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
            this.mouse.active = true;
        });

        window.addEventListener('mouseleave', () => {
            this.mouse.active = false;
        });

        // Create 3 large floating nebula orbs
        this.orbs = [
            { x: this.width * 0.2, y: this.height * 0.25, r: 240, vx: 0.35, vy: 0.25, color: '#4f46e5' },
            { x: this.width * 0.8, y: this.height * 0.35, r: 280, vx: -0.3, vy: 0.3, color: '#9333ea' },
            { x: this.width * 0.5, y: this.height * 0.8, r: 260, vx: 0.25, vy: -0.35, color: '#0ea5e9' }
        ];

        // Create 24 drifting symbols
        const count = 26;
        for (let i = 0; i < count; i++) {
            this.particles.push(this.createParticle(true));
        }

        this.animate();
    }

    setTheme(theme) {
        this.theme = theme;
        if (theme === 'cyberpunk') {
            this.orbs[0].color = '#ec4899';
            this.orbs[1].color = '#8b5cf6';
            this.orbs[2].color = '#06b6d4';
        } else if (theme === 'arcade') {
            this.orbs[0].color = '#10b981';
            this.orbs[1].color = '#059669';
            this.orbs[2].color = '#f59e0b';
        } else {
            this.orbs[0].color = '#4f46e5';
            this.orbs[1].color = '#9333ea';
            this.orbs[2].color = '#0ea5e9';
        }
    }

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
    }

    createParticle(randomY = false) {
        return {
            x: Math.random() * this.width,
            y: randomY ? Math.random() * this.height : this.height + 20,
            text: this.symbols[Math.floor(Math.random() * this.symbols.length)],
            size: Math.random() * 12 + 10,
            vy: -(Math.random() * 0.45 + 0.25),
            vx: (Math.random() - 0.5) * 0.3,
            opacity: Math.random() * 0.35 + 0.1,
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.015
        };
    }

    animate() {
        this.ctx.clearRect(0, 0, this.width, this.height);

        // 1. Draw smooth floating glowing nebula orbs
        this.ctx.globalCompositeOperation = 'screen';
        this.orbs.forEach(orb => {
            orb.x += orb.vx;
            orb.y += orb.vy;

            if (orb.x < -orb.r * 0.5 || orb.x > this.width + orb.r * 0.5) orb.vx *= -1;
            if (orb.y < -orb.r * 0.5 || orb.y > this.height + orb.r * 0.5) orb.vy *= -1;

            const grad = this.ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
            grad.addColorStop(0, orb.color + '44');
            grad.addColorStop(0.5, orb.color + '18');
            grad.addColorStop(1, 'rgba(0,0,0,0)');

            this.ctx.fillStyle = grad;
            this.ctx.beginPath();
            this.ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
            this.ctx.fill();
        });

        // 2. Cursor glow spotlight
        if (this.mouse.active) {
            const mouseGrad = this.ctx.createRadialGradient(
                this.mouse.x, this.mouse.y, 0,
                this.mouse.x, this.mouse.y, 220
            );
            mouseGrad.addColorStop(0, 'rgba(99, 102, 241, 0.22)');
            mouseGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
            this.ctx.fillStyle = mouseGrad;
            this.ctx.beginPath();
            this.ctx.arc(this.mouse.x, this.mouse.y, 220, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // 3. Draw rising mystery floating numbers & symbols
        this.ctx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.rotation += p.rotSpeed;

            if (p.y < -30) {
                this.particles[i] = this.createParticle(false);
                continue;
            }

            this.ctx.save();
            this.ctx.translate(p.x, p.y);
            this.ctx.rotate(p.rotation);
            this.ctx.fillStyle = `rgba(226, 232, 240, ${p.opacity})`;
            this.ctx.font = `600 ${p.size}px monospace`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(p.text, 0, 0);
            this.ctx.restore();
        }

        requestAnimationFrame(() => this.animate());
    }
}

if (typeof window !== 'undefined') {
    window.CreativeBackground = CreativeBackground;
}
