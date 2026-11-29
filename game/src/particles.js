// Particles for DUEL SENJA — hit sparks, guard flashes, dust, drifting
// leaves, confetti and floating damage numbers. One fixed pool, no object
// allocation in the render loop's hot path beyond the pool itself.

export function makeParticleSystem() {
  const particles = [];

  function spawn(particle) {
    if (particles.length > 400) particles.shift();
    particles.push(particle);
  }

  return {
    /** A 3-layer impact spark: white core, yellow ring, orange shards. */
    spawnHitSpark(x, y, big) {
      const count = big ? 16 : 10;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const speed = (big ? 7 : 5) * (0.5 + Math.random() * 0.8);
        spawn({
          kind: 'spark', x, y,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1,
          life: big ? 22 : 15, maxLife: big ? 22 : 15,
          size: big ? 5 : 3.5,
          color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffd54f' : '#ff8c42',
          gravity: 0.25,
        });
      }
      // White core flash that fades in a few frames.
      spawn({ kind: 'flash', x, y, vx: 0, vy: 0, life: 6, maxLife: 6, size: big ? 46 : 30, color: '#ffffff', gravity: 0 });
    },

    /** A blue guard spark when a hit is blocked. */
    spawnGuardSpark(x, y) {
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        spawn({
          kind: 'spark', x, y,
          vx: Math.cos(angle) * 4, vy: Math.sin(angle) * 4 - 1,
          life: 12, maxLife: 12, size: 3,
          color: i % 2 === 0 ? '#6fd3ff' : '#cfeeff',
          gravity: 0.15,
        });
      }
    },

    /** A white parry flash: big, brief, unmistakable. */
    spawnParryFlash(x, y) {
      spawn({ kind: 'flash', x, y, vx: 0, vy: 0, life: 10, maxLife: 10, size: 70, color: '#ffffff', gravity: 0 });
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        spawn({
          kind: 'spark', x, y,
          vx: Math.cos(angle) * 8, vy: Math.sin(angle) * 8,
          life: 14, maxLife: 14, size: 3.5,
          color: '#ffffff', gravity: 0,
        });
      }
    },

    /** Dust kicked up by a landing or a dash. */
    spawnDust(x, y, count = 6) {
      for (let i = 0; i < count; i++) {
        spawn({
          kind: 'dust', x: x + (Math.random() - 0.5) * 24, y: y - Math.random() * 4,
          vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.5,
          life: 26, maxLife: 26, size: 4 + Math.random() * 4,
          color: '#c9a98a', gravity: -0.02,
        });
      }
    },

    /** A KO burst: sparks + dust in one celebration. No confetti: the
     *  knockout reads through the spark burst and the K.O. ribbon. */
    spawnKnockoutBurst(x, y) {
      for (let i = 0; i < 26; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 8;
        spawn({
          kind: 'spark', x, y,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 2,
          life: 30, maxLife: 30, size: 3 + Math.random() * 3,
          color: ['#ffd54f', '#ff8c42', '#ffffff', '#e53935'][i % 4],
          gravity: 0.3,
        });
      }
      this.spawnDust(x, y + 60, 10);
    },

    /** A floating damage number (or event word) that rises and fades. */
    spawnDamageNumber(x, y, text, color) {
      spawn({
        kind: 'text', x, y, vx: 0, vy: -1.6,
        life: 34, maxLife: 34, size: 26,
        color: color || '#ffd54f', text, gravity: 0,
      });
    },

    /** A floating event word (PARRY, COUNTER, BLOCK) that rises and fades. */
    spawnEventText(x, y, text, color, size) {
      spawn({
        kind: 'text', x, y, vx: 0, vy: -1.1,
        life: 44, maxLife: 44, size: size || 30,
        color: color || '#ffffff', text, gravity: 0,
      });
    },

    update() {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= 1;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
      }
    },

    draw(ctx) {
      for (const p of particles) {
        const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
        if (p.kind === 'spark') {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'flash') {
          ctx.globalAlpha = alpha * 0.85;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - alpha * 0.5), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'dust') {
          ctx.globalAlpha = alpha * 0.5;
          ctx.fillStyle = '#d8c49a';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.6 - alpha * 0.6), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'text') {
          ctx.globalAlpha = alpha;
          ctx.font = `900 ${p.size}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 5;
          ctx.strokeStyle = 'rgba(26,18,16,0.85)';
          ctx.strokeText(p.text, p.x, p.y);
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, p.x, p.y);
        }
      }
      ctx.globalAlpha = 1;
    },

    clear() {
      particles.length = 0;
    },

    count() {
      return particles.length;
    },
  };
}
