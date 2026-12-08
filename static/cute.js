// Cute romantic ambient & interactive effects for Love Diary
(() => {
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STORAGE_KEY = "love_diary_cute_fx";

  const SWEET_QUOTES = [
    "Mỗi ngày bên nhau là một kỷ niệm thật đẹp 🌸",
    "Cảm ơn vì đã luôn nắm tay nhau thật chặt ♥",
    "Gửi thêm một chút ngọt ngào vào cuốn nhật ký ✨",
    "Chúc hai bạn mãi bình yên và hạnh phúc nhé 💕",
    "Những điều nhỏ bé bên nhau luôn đáng nhớ nhất 🌷",
  ];

  let fxEnabled = localStorage.getItem(STORAGE_KEY) !== "off" && !prefersReduced;
  let canvas = null;
  let ctx = null;
  let particles = [];
  let rafId = null;
  let width = 0;
  let height = 0;

  const PETAL_COLORS = [
    "rgba(217, 119, 127, 0.42)",
    "rgba(242, 179, 185, 0.55)",
    "rgba(247, 206, 209, 0.65)",
    "rgba(235, 198, 176, 0.48)",
  ];

  function createParticle(randomY = false) {
    const isHeart = Math.random() < 0.32;
    return {
      x: Math.random() * (width || window.innerWidth),
      y: randomY ? Math.random() * (height || window.innerHeight) : -20 - Math.random() * 60,
      size: isHeart ? 6 + Math.random() * 5 : 7 + Math.random() * 6,
      speedY: 0.45 + Math.random() * 0.65,
      speedX: (Math.random() - 0.5) * 0.4,
      swayAmp: 0.4 + Math.random() * 0.9,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.012 + Math.random() * 0.015,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.02,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      isHeart,
    };
  }

  function drawHeart(c, size) {
    const s = size * 0.55;
    c.beginPath();
    c.moveTo(0, s * 0.35);
    c.bezierCurveTo(-s, -s * 0.5, -s * 1.4, s * 0.6, 0, s * 1.5);
    c.bezierCurveTo(s * 1.4, s * 0.6, s, -s * 0.5, 0, s * 0.35);
    c.closePath();
    c.fill();
  }

  function drawPetal(c, size) {
    c.beginPath();
    c.ellipse(0, 0, size * 0.65, size * 0.36, 0, 0, Math.PI * 2);
    c.fill();
  }

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initCanvas() {
    if (canvas) return;
    canvas = document.createElement("canvas");
    canvas.id = "cute-ambient-canvas";
    canvas.style.cssText =
      "position:fixed;inset:0;pointer-events:none;z-index:20;transition:opacity 0.4s ease;";
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    resizeCanvas();

    const count = window.innerWidth < 640 ? 14 : 24;
    particles = Array.from({ length: count }, () => createParticle(true));
    window.addEventListener("resize", resizeCanvas);
  }

  function loop() {
    if (!fxEnabled || !ctx) {
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.swayPhase += p.swaySpeed;
      p.y += p.speedY;
      p.x += p.speedX + Math.sin(p.swayPhase) * p.swayAmp * 0.45;
      p.rotation += p.rotSpeed;

      if (p.y > height + 30) {
        particles[i] = createParticle(false);
        continue;
      }
      if (p.x < -30) p.x = width + 20;
      if (p.x > width + 30) p.x = -20;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.isHeart) {
        drawHeart(ctx, p.size);
      } else {
        drawPetal(ctx, p.size);
      }
      ctx.restore();
    }

    rafId = requestAnimationFrame(loop);
  }

  function startAmbient() {
    initCanvas();
    canvas.style.opacity = "1";
    if (!rafId) loop();
  }

  function stopAmbient() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (canvas && ctx) {
      canvas.style.opacity = "0";
      setTimeout(() => {
        if (!fxEnabled && ctx) ctx.clearRect(0, 0, width, height);
      }, 350);
    }
  }

  // Click/Tap Cute Heart Burst
  function spawnHeartBurst(x, y, count = 4) {
    if (!fxEnabled) return;
    const symbols = ["♥", "♡", "✿", "✦", "🌸"];
    const colors = ["#D9777F", "#E9969D", "#F2A6B3", "#E6A87C", "#C86B74"];

    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      const sym = symbols[Math.floor(Math.random() * symbols.length)];
      const col = colors[Math.floor(Math.random() * colors.length)];
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      const dist = 34 + Math.random() * 44;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 14;
      const size = 12 + Math.random() * 8;
      const rot = (Math.random() - 0.5) * 40;

      el.textContent = sym;
      el.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        font-size: ${size}px;
        color: ${col};
        pointer-events: none;
        z-index: 95;
        user-select: none;
        transform: translate(-50%, -50%) scale(0.4);
        opacity: 1;
        transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.85s ease-out;
      `;
      document.body.appendChild(el);

      requestAnimationFrame(() => {
        el.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${rot}deg) scale(1.15)`;
        el.style.opacity = "0";
      });

      setTimeout(() => el.remove(), 900);
    }
  }

  // Click anywhere for subtle 2-3 tiny hearts (skip form inputs/selects)
  document.addEventListener("click", (e) => {
    if (!fxEnabled) return;
    const tag = (e.target?.tagName || "").toLowerCase();
    if (["input", "textarea", "select", "option"].includes(tag)) return;
    spawnHeartBurst(e.clientX, e.clientY, 3);
  });

  // Public API for pages
  window.CuteFX = {
    isEnabled() {
      return fxEnabled;
    },
    toggle() {
      fxEnabled = !fxEnabled;
      localStorage.setItem(STORAGE_KEY, fxEnabled ? "on" : "off");
      if (fxEnabled) {
        startAmbient();
      } else {
        stopAmbient();
      }
      return fxEnabled;
    },
    burst(x, y, count = 8) {
      const prev = fxEnabled;
      fxEnabled = true;
      spawnHeartBurst(x, y, count);
      fxEnabled = prev;
    },
    randomQuote() {
      return SWEET_QUOTES[Math.floor(Math.random() * SWEET_QUOTES.length)];
    },
    animateNumber(el, target, duration = 900) {
      if (!el) return;
      if (prefersReduced || target <= 0) {
        el.textContent = Number(target || 0).toLocaleString("vi-VN");
        return;
      }
      const startTime = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const val = Math.round(target * eased);
        el.textContent = val.toLocaleString("vi-VN");
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
  };

  if (fxEnabled) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", startAmbient);
    } else {
      startAmbient();
    }
  }
})();
