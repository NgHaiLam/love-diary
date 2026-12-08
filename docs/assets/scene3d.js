// ============================================================================
// LOVE DIARY 3D ENGINE — Living Multi-Depth Scenes, 3D Parallax, Tilt,
// Kinetic Typography, Magnetic Cursor & Synthesized Music Box
// ============================================================================
(() => {
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SCENE_KEY = "love_diary_3d_scene";
  const FX_KEY = "love_diary_3d_fx";

  const SCENES = [
    { id: "sakura", label: "Hoàng hôn mơ", icon: "🌸", desc: "Cánh hoa rơi 3D & nắng chiều" },
    { id: "starry", label: "Đêm sao", icon: "✨", desc: "Bầu trời sao băng & đèn lồng bay" },
    { id: "rain", label: "Mưa phố cổ", icon: "🌧️", desc: "Mưa rơi chiều sâu & ánh đèn ấm" },
    { id: "mist", label: "Nắng Đà Lạt", icon: "☀️", desc: "Sương sớm & hạt bồ công anh" },
  ];

  const SWEET_QUOTES = [
    "Mỗi giây bên nhau đều là một khung hình đáng nhớ 🌸",
    "Dù trời mưa hay đêm sao, có nhau vẫn là bình yên nhất ✨",
    "Cảm ơn vì đã biến những ngày bình thường thành kỷ niệm đẹp ♥",
    "Chúc hai bạn luôn nắm tay nhau đi qua thật nhiều mùa nữa 💕",
    "Một chút gió, một chút hoa, và thật nhiều yêu thương 🌷",
    "Cuốn nhật ký này sẽ còn dày thêm biết bao trang hạnh phúc 📖",
  ];

  let currentScene = localStorage.getItem(SCENE_KEY) || "sakura";
  if (!SCENES.some((s) => s.id === currentScene)) currentScene = "sakura";
  let fxEnabled = localStorage.getItem(FX_KEY) !== "off" && !prefersReduced;

  // Apply initial scene immediately
  document.documentElement.setAttribute("data-scene", currentScene);

  // ---------------- 3D MULTI-DEPTH PARTICLE CANVAS ----------------
  let canvas = null;
  let ctx = null;
  let w = 0;
  let h = 0;
  let rafId = null;
  let particles = [];
  let shootingStars = [];
  let bokehOrbs = [];

  // Smooth mouse camera parallax
  let mouseNormX = 0;
  let mouseNormY = 0;
  let camX = 0;
  let camY = 0;

  window.addEventListener("pointermove", (e) => {
    mouseNormX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    mouseNormY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  });

  function initCanvas() {
    if (canvas) return;
    canvas = document.createElement("canvas");
    canvas.id = "scene-3d-canvas";
    canvas.style.cssText =
      "position:fixed;inset:0;pointer-events:none;z-index:15;transition:opacity 0.5s ease;";
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createSceneParticles(sceneId) {
    const mobile = window.innerWidth < 640;
    particles = [];
    shootingStars = [];
    bokehOrbs = [];

    if (sceneId === "sakura") {
      const count = mobile ? 20 : 38;
      for (let i = 0; i < count; i++) {
        const z = 0.35 + Math.random() * 1.45; // depth plane: 0.35 (far) -> 1.8 (near)
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          size: (5.5 + Math.random() * 6) * z,
          vy: (0.42 + Math.random() * 0.58) * z,
          vx: (0.2 + Math.random() * 0.35) * z,
          swayPhase: Math.random() * Math.PI * 2,
          swaySpeed: 0.015 + Math.random() * 0.02,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.03,
          tumble: Math.random() * Math.PI * 2,
          tumbleSpeed: 0.025 + Math.random() * 0.03,
          isHeart: Math.random() < 0.25,
          color: ["#F2B3BA", "#E48D96", "#FAD9DC", "#F4CCB8"][Math.floor(Math.random() * 4)],
          alpha: Math.min(0.85, 0.28 + z * 0.3),
        });
      }
      for (let i = 0; i < (mobile ? 6 : 12); i++) {
        bokehOrbs.push({
          x: Math.random() * w,
          y: Math.random() * h,
          z: 0.3 + Math.random() * 0.8,
          r: 18 + Math.random() * 42,
          phase: Math.random() * Math.PI * 2,
          color: i % 2 === 0 ? "255, 214, 194" : "242, 182, 190",
        });
      }
    } else if (sceneId === "starry") {
      const count = mobile ? 55 : 105;
      for (let i = 0; i < count; i++) {
        const z = 0.25 + Math.random() * 1.4;
        const isFirefly = Math.random() < 0.16;
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          size: isFirefly ? (2.6 + Math.random() * 2.5) * z : (0.9 + Math.random() * 1.6) * z,
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.02 + Math.random() * 0.04,
          vy: isFirefly ? -(0.18 + Math.random() * 0.32) * z : 0,
          vx: isFirefly ? (Math.random() - 0.5) * 0.25 : 0,
          isFirefly,
          color: isFirefly ? "#F7C89E" : Math.random() < 0.3 ? "#F7BAC2" : "#FFF8F0",
        });
      }
    } else if (sceneId === "rain") {
      const count = mobile ? 45 : 85;
      for (let i = 0; i < count; i++) {
        const z = 0.4 + Math.random() * 1.3;
        particles.push({
          x: Math.random() * (w + 200),
          y: Math.random() * h,
          z,
          len: (12 + Math.random() * 18) * z,
          vy: (6.5 + Math.random() * 5) * z,
          vx: -1.8 * z,
          alpha: 0.12 + z * 0.22,
        });
      }
      for (let i = 0; i < (mobile ? 8 : 16); i++) {
        bokehOrbs.push({
          x: Math.random() * w,
          y: Math.random() * h,
          z: 0.25 + Math.random() * 0.75,
          r: 20 + Math.random() * 52,
          phase: Math.random() * Math.PI * 2,
          color: i % 3 === 0 ? "240, 186, 134" : i % 3 === 1 ? "234, 146, 154" : "178, 198, 224",
        });
      }
    } else if (sceneId === "mist") {
      const count = mobile ? 18 : 34;
      for (let i = 0; i < count; i++) {
        const z = 0.4 + Math.random() * 1.3;
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          size: (2.2 + Math.random() * 3.2) * z,
          vx: (0.25 + Math.random() * 0.45) * z,
          vy: -(0.12 + Math.random() * 0.26) * z,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.28 + z * 0.28,
        });
      }
      for (let i = 0; i < 7; i++) {
        bokehOrbs.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.75,
          z: 0.3 + Math.random() * 0.6,
          r: 90 + Math.random() * 120,
          phase: Math.random() * Math.PI * 2,
          color: i % 2 === 0 ? "255, 244, 214" : "212, 234, 218",
        });
      }
    }
  }

  function spawnShootingStar() {
    shootingStars.push({
      x: Math.random() * w * 0.8 + w * 0.15,
      y: Math.random() * h * 0.32,
      vx: -(10 + Math.random() * 6),
      vy: 4.5 + Math.random() * 3.5,
      len: 75 + Math.random() * 65,
      life: 1,
    });
  }

  function drawHeartPath(c, size) {
    const s = size * 0.5;
    c.beginPath();
    c.moveTo(0, s * 0.35);
    c.bezierCurveTo(-s, -s * 0.5, -s * 1.35, s * 0.6, 0, s * 1.45);
    c.bezierCurveTo(s * 1.35, s * 0.6, s, -s * 0.5, 0, s * 0.35);
    c.closePath();
    c.fill();
  }

  function drawSakuraPetal(c, size, tumble) {
    const sy = Math.max(0.28, Math.abs(Math.cos(tumble)));
    c.scale(1, sy);
    c.beginPath();
    c.moveTo(0, -size * 0.5);
    c.bezierCurveTo(size * 0.65, -size * 0.45, size * 0.72, size * 0.35, 0, size * 0.6);
    c.bezierCurveTo(-size * 0.72, size * 0.35, -size * 0.65, -size * 0.45, 0, -size * 0.5);
    c.closePath();
    c.fill();
  }

  function renderFrame() {
    if (!fxEnabled || !ctx) {
      rafId = null;
      return;
    }

    // Smooth camera parallax lerp
    camX += (mouseNormX * 26 - camX) * 0.045;
    camY += (mouseNormY * 18 - camY) * 0.045;

    ctx.clearRect(0, 0, w, h);

    // Draw background bokeh / mist orbs first
    for (const b of bokehOrbs) {
      b.phase += 0.008;
      const px = b.x - camX * b.z * 0.9 + Math.sin(b.phase) * 14;
      const py = b.y - camY * b.z * 0.9 + Math.cos(b.phase * 0.8) * 10;
      const a = currentScene === "mist" ? 0.16 : 0.11 + Math.sin(b.phase) * 0.04;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, b.r);
      grad.addColorStop(0, `rgba(${b.color}, ${a})`);
      grad.addColorStop(1, `rgba(${b.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (currentScene === "sakura") {
      for (const p of particles) {
        p.swayPhase += p.swaySpeed;
        p.tumble += p.tumbleSpeed;
        p.rot += p.rotSpeed;
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.swayPhase) * 0.7 * p.z;

        if (p.y > h + 30) {
          p.y = -25;
          p.x = Math.random() * w;
        }
        if (p.x > w + 30) p.x = -25;
        if (p.x < -30) p.x = w + 25;

        const drawX = p.x - camX * p.z;
        const drawY = p.y - camY * p.z;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(drawX, drawY);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.isHeart) {
          drawHeartPath(ctx, p.size);
        } else {
          drawSakuraPetal(ctx, p.size, p.tumble);
        }
        ctx.restore();
      }
    } else if (currentScene === "starry") {
      if (Math.random() < 0.011 && shootingStars.length < 2) {
        spawnShootingStar();
      }
      for (const p of particles) {
        p.phase += p.twinkleSpeed;
        if (p.isFirefly) {
          p.y += p.vy;
          p.x += p.vx + Math.sin(p.phase) * 0.35;
          if (p.y < -20) {
            p.y = h + 20;
            p.x = Math.random() * w;
          }
        }
        const drawX = p.x - camX * p.z;
        const drawY = p.y - camY * p.z;
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase));

        ctx.save();
        ctx.globalAlpha = twinkle;
        if (p.isFirefly) {
          const glow = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, p.size * 4.2);
          glow.addColorStop(0, "rgba(255, 214, 165, 0.95)");
          glow.addColorStop(0.4, "rgba(247, 178, 183, 0.35)");
          glow.addColorStop(1, "rgba(247, 178, 183, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(drawX, drawY, p.size * 4.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(drawX, drawY, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Shooting stars
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const s = shootingStars[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.024;
        if (s.life <= 0) {
          shootingStars.splice(i, 1);
          continue;
        }
        const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 6, s.y - s.vy * 6);
        grad.addColorStop(0, `rgba(255, 245, 240, ${s.life})`);
        grad.addColorStop(0.4, `rgba(245, 178, 188, ${s.life * 0.5})`);
        grad.addColorStop(1, "rgba(245, 178, 188, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 6, s.y - s.vy * 6);
        ctx.stroke();
      }
    } else if (currentScene === "rain") {
      ctx.lineCap = "round";
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > h + 30) {
          p.y = -30;
          p.x = Math.random() * (w + 220);
        }
        const drawX = p.x - camX * p.z * 0.6;
        const drawY = p.y - camY * p.z * 0.6;
        ctx.strokeStyle = `rgba(244, 224, 206, ${p.alpha})`;
        ctx.lineWidth = Math.max(0.8, p.z * 0.9);
        ctx.beginPath();
        ctx.moveTo(drawX, drawY);
        ctx.lineTo(drawX + p.vx * 1.4, drawY + p.len);
        ctx.stroke();
      }
    } else if (currentScene === "mist") {
      // Soft sunlit dandelion seeds
      for (const p of particles) {
        p.phase += 0.018;
        p.x += p.vx + Math.sin(p.phase) * 0.35;
        p.y += p.vy + Math.cos(p.phase * 0.7) * 0.25;
        if (p.x > w + 25) p.x = -20;
        if (p.y < -25) {
          p.y = h + 20;
          p.x = Math.random() * w;
        }
        const drawX = p.x - camX * p.z;
        const drawY = p.y - camY * p.z;
        const grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, p.size * 2.4);
        grad.addColorStop(0, `rgba(255, 248, 228, ${p.alpha})`);
        grad.addColorStop(0.5, `rgba(216, 122, 114, ${p.alpha * 0.35})`);
        grad.addColorStop(1, "rgba(255, 248, 228, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(drawX, drawY, p.size * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function startCanvas() {
    initCanvas();
    createSceneParticles(currentScene);
    canvas.style.opacity = "1";
    if (!rafId) renderFrame();
  }

  function stopCanvas() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (canvas && ctx) {
      canvas.style.opacity = "0";
      setTimeout(() => {
        if (!fxEnabled && ctx) ctx.clearRect(0, 0, w, h);
      }, 400);
    }
  }

  // ---------------- 3D PHYSICS HEART / SPARKLE BURST ----------------
  function burst(x, y, count = 8) {
    const symbols =
      currentScene === "starry"
        ? ["♥", "✦", "★", "✨", "♡"]
        : currentScene === "rain"
        ? ["♥", "☕", "✦", "💧", "♡"]
        : ["♥", "🌸", "✿", "✦", "♡"];
    const colors = ["#D9777F", "#F2A0A8", "#F7C59F", "#FAD4DB", "#E88B94"];

    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      const sym = symbols[Math.floor(Math.random() * symbols.length)];
      const col = colors[Math.floor(Math.random() * colors.length)];
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 42 + Math.random() * 78;
      const dx = Math.cos(angle) * speed;
      const dy = Math.sin(angle) * speed - 18;
      const size = 12 + Math.random() * 11;
      const rot = (Math.random() - 0.5) * 70;
      const zScale = 0.8 + Math.random() * 0.7;

      el.textContent = sym;
      el.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        font-size: ${size}px;
        color: ${col};
        text-shadow: 0 4px 14px rgba(217,119,127,0.45);
        pointer-events: none;
        z-index: 95;
        user-select: none;
        transform: translate(-50%, -50%) scale(0.35);
        opacity: 1;
        transition: transform 0.95s cubic-bezier(0.18, 0.92, 0.32, 1), opacity 0.95s ease-out;
      `;
      document.body.appendChild(el);

      requestAnimationFrame(() => {
        el.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${rot}deg) scale(${zScale})`;
        el.style.opacity = "0";
      });
      setTimeout(() => el.remove(), 1000);
    }
  }

  document.addEventListener("click", (e) => {
    if (!fxEnabled) return;
    const tag = (e.target?.tagName || "").toLowerCase();
    if (["input", "textarea", "select", "option"].includes(tag)) return;
    burst(e.clientX, e.clientY, 4);
  });

  // ---------------- 3D HERO STAGE PARALLAX ----------------
  function bindHero3D(cardEl) {
    if (!cardEl || prefersReduced) return;
    const bgImg = cardEl.querySelector(".hero-bg-img");
    let targetRx = 0;
    let targetRy = 0;
    let curRx = 0;
    let curRy = 0;
    let hovering = false;

    function tick() {
      curRx += (targetRx - curRx) * 0.1;
      curRy += (targetRy - curRy) * 0.1;
      cardEl.style.transform = `rotateX(${curRx.toFixed(3)}deg) rotateY(${curRy.toFixed(3)}deg)`;
      if (bgImg) {
        bgImg.style.setProperty("--bg-px", `${(-curRy * 2.2).toFixed(1)}px`);
        bgImg.style.setProperty("--bg-py", `${(curRx * 2.2).toFixed(1)}px`);
      }
      if (hovering || Math.abs(targetRx - curRx) > 0.02 || Math.abs(targetRy - curRy) > 0.02) {
        requestAnimationFrame(tick);
      } else {
        cardEl.style.transform = "";
      }
    }

    cardEl.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = cardEl.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      targetRy = (px - 0.5) * 9;
      targetRx = -(py - 0.5) * 7;
      cardEl.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      cardEl.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      if (!hovering) {
        hovering = true;
        cardEl.classList.add("is-tilting");
        requestAnimationFrame(tick);
      }
    });

    cardEl.addEventListener("pointerleave", () => {
      hovering = false;
      targetRx = 0;
      targetRy = 0;
      cardEl.classList.remove("is-tilting");
    });
  }

  // ---------------- 3D TILT MEMORY CARDS ----------------
  function bindTiltCards(root = document) {
    if (prefersReduced) return;
    root.querySelectorAll(".tilt-card").forEach((card) => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = "1";

      card.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const ry = (px - 0.5) * 7.5;
        const rx = -(py - 0.5) * 6;
        card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-5px)`;
        card.style.setProperty("--cx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--cy", `${(py * 100).toFixed(1)}%`);
      });

      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });
  }

  // ---------------- SCROLL REVEAL & TIMELINE SPINE ----------------
  let revealObserver = null;
  function observeReveals(root = document) {
    if (prefersReduced) {
      root.querySelectorAll(".reveal-3d").forEach((el) => el.classList.add("is-visible"));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
      );
    }
    root.querySelectorAll(".reveal-3d:not(.is-visible)").forEach((el) => {
      revealObserver.observe(el);
    });
  }

  function updateScrollEffects() {
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / docH) * 100));
    const bar = document.getElementById("scroll-progress-bar");
    if (bar) bar.style.width = `${pct.toFixed(1)}%`;

    const list = document.getElementById("timeline-list");
    const fill = document.getElementById("timeline-spine-fill");
    if (list && fill && !list.classList.contains("hidden")) {
      const rect = list.getBoundingClientRect();
      const viewMid = window.innerHeight * 0.65;
      const progress = Math.min(1, Math.max(0, (viewMid - rect.top) / Math.max(1, rect.height)));
      fill.style.height = `${(progress * 100).toFixed(1)}%`;
    }
  }
  window.addEventListener("scroll", updateScrollEffects, { passive: true });

  // ---------------- MAGNETIC BUTTONS & TRAILING CURSOR HALO ----------------
  function bindMagnetic(root = document) {
    if (prefersReduced) return;
    root.querySelectorAll(".magnetic-btn").forEach((btn) => {
      if (btn.dataset.magBound) return;
      btn.dataset.magBound = "1";
      btn.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    });
  }

  function initCursorHalo() {
    if (prefersReduced || window.matchMedia("(pointer: coarse)").matches) return;
    const halo = document.createElement("div");
    halo.id = "cursor-halo";
    document.body.appendChild(halo);

    let tx = -100;
    let ty = -100;
    let cx = -100;
    let cy = -100;
    let active = false;

    function animHalo() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      halo.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(animHalo);
    }
    requestAnimationFrame(animHalo);

    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!active) {
        active = true;
        halo.classList.add("is-active");
      }
      const interactive = e.target.closest("a, button, article.memory-card, .gallery-thumb, select");
      halo.classList.toggle("is-hovering", Boolean(interactive));
    });
    document.addEventListener("pointerleave", () => {
      active = false;
      halo.classList.remove("is-active");
    });
  }

  // ---------------- KINETIC TYPOGRAPHY HELPERS ----------------
  function splitTitleReveal(el, text) {
    if (!el) return;
    const safe = String(text || "");
    if (prefersReduced) {
      el.textContent = safe;
      return;
    }
    const chars = Array.from(safe);
    el.innerHTML = chars
      .map((ch, i) => {
        const isSpace = ch === " ";
        const escaped = ch
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        return `<span class="kinetic-char ${isSpace ? "is-space" : ""}" style="animation-delay:${i * 38}ms">${
          isSpace ? "&nbsp;" : escaped
        }</span>`;
      })
      .join("");
  }

  function animateNumber(el, target, duration = 1050) {
    if (!el) return;
    if (prefersReduced || target <= 0) {
      el.textContent = Number(target || 0).toLocaleString("vi-VN");
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * eased).toLocaleString("vi-VN");
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------------- BACKGROUND LOVE SONG PLAYER (MP3 with Smooth Fade) ----------------
  let bgmAudio = null;
  let musicPlaying = false;
  let fadeTimer = null;

  function getBgmAudio() {
    if (!bgmAudio) {
      const src = window.LOVE_DIARY_BGM_URL || "/static/audio/bgm.mp3";
      bgmAudio = new Audio(src);
      bgmAudio.loop = true;
      bgmAudio.preload = "auto";
      bgmAudio.volume = 0;
    }
    return bgmAudio;
  }

  function fadeVolume(audio, targetVol, stepMs = 40, onDone = null) {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    const startVol = audio.volume;
    const diff = targetVol - startVol;
    const steps = 12;
    let i = 0;
    fadeTimer = setInterval(() => {
      i++;
      const next = Math.min(1, Math.max(0, startVol + (diff * i) / steps));
      audio.volume = next;
      if (i >= steps) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        audio.volume = targetVol;
        if (onDone) onDone();
      }
    }, stepMs);
  }

  function playChime() {
    // Kept as no-op when ballad MP3 is used so chimes never clash with vocals
  }

  function toggleMusic() {
    const audio = getBgmAudio();
    if (!musicPlaying) {
      musicPlaying = true;
      audio.volume = 0.05;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            fadeVolume(audio, 0.72, 45);
          })
          .catch(() => {
            musicPlaying = false;
          });
      } else {
        fadeVolume(audio, 0.72, 45);
      }
    } else {
      musicPlaying = false;
      fadeVolume(audio, 0, 30, () => {
        if (!musicPlaying) audio.pause();
      });
    }
    return musicPlaying;
  }

  // ---------------- PUBLIC API ----------------
  window.Love3D = {
    SCENES,
    getScene: () => currentScene,
    setScene(id) {
      if (!SCENES.some((s) => s.id === id)) return;
      currentScene = id;
      localStorage.setItem(SCENE_KEY, id);
      document.documentElement.setAttribute("data-scene", id);
      if (fxEnabled) {
        initCanvas();
        createSceneParticles(id);
      }
    },
    isFxEnabled: () => fxEnabled,
    toggleFx() {
      fxEnabled = !fxEnabled;
      localStorage.setItem(FX_KEY, fxEnabled ? "on" : "off");
      if (fxEnabled) startCanvas();
      else stopCanvas();
      return fxEnabled;
    },
    isMusicPlaying: () => musicPlaying,
    toggleMusic,
    playChime,
    burst,
    bindHero3D,
    bindTiltCards,
    observeReveals,
    bindMagnetic,
    splitTitleReveal,
    animateNumber,
    updateScrollEffects,
    randomQuote: () => SWEET_QUOTES[Math.floor(Math.random() * SWEET_QUOTES.length)],
  };

  function boot() {
    initCursorHalo();
    bindMagnetic(document);
    updateScrollEffects();
    if (fxEnabled) startCanvas();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
