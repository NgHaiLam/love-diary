// Shared constants, formatting, and safe rich-text helpers for Love Diary
window.DIARY_MOODS = {
  happy: {
    key: "happy",
    label: "Hạnh phúc",
    emoji: "☀️",
    bg: "#FEF6E4",
    text: "#9A6700",
    border: "#F7E2B8",
  },
  romantic: {
    key: "romantic",
    label: "Lãng mạn",
    emoji: "🌸",
    bg: "#FBF0F1",
    text: "#B84C57",
    border: "#F2D5D8",
  },
  travel: {
    key: "travel",
    label: "Đi chơi xa",
    emoji: "✈️",
    bg: "#EDF6F4",
    text: "#2A7268",
    border: "#CDE6E1",
  },
  nostalgic: {
    key: "nostalgic",
    label: "Hoài niệm",
    emoji: "🌧️",
    bg: "#F2F1F8",
    text: "#5A5282",
    border: "#DDD9EE",
  },
  funny: {
    key: "funny",
    label: "Vui nhộn",
    emoji: "✨",
    bg: "#FFF3EB",
    text: "#B55427",
    border: "#FADBC7",
  },
  cozy: {
    key: "cozy",
    label: "Ấm áp",
    emoji: "☕",
    bg: "#F6F0EA",
    text: "#7A5238",
    border: "#E5D5C5",
  },
};

window.DiaryUtils = {
  escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  getMood(key) {
    return window.DIARY_MOODS[key] || window.DIARY_MOODS.happy;
  },

  moodBadgeHtml(key, compact = false) {
    const m = this.getMood(key);
    const pad = compact ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-xs";
    return `<span class="inline-flex items-center gap-1.5 rounded-full font-medium border ${pad}" style="background:${m.bg};color:${m.text};border-color:${m.border};">
      <span>${m.emoji}</span>
      <span>${this.escapeHtml(m.label)}</span>
    </span>`;
  },

  formatViDate(isoDate) {
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    const [y, m, d] = parts;
    return `${parseInt(d, 10)} Tháng ${parseInt(m, 10)}, ${y}`;
  },

  formatShortDate(isoDate) {
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  },

  calcDaysTogether(startDateStr) {
    if (!startDateStr) return { totalDays: 0, years: 0, months: 0, days: 0 };
    const [y, m, d] = startDateStr.split("-").map(Number);
    const start = new Date(y, (m || 1) - 1, d || 1);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffMs = today.getTime() - start.getTime();
    const totalDays = Math.max(0, Math.floor(diffMs / 86400000));

    let years = today.getFullYear() - start.getFullYear();
    let months = today.getMonth() - start.getMonth();
    let days = today.getDate() - start.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonthDays = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    if (years < 0) {
      years = 0;
      months = 0;
      days = 0;
    }
    return { totalDays, years, months, days };
  },

  stripMarkdown(text) {
    return String(text ?? "")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/^-\s+/gm, "• ")
      .replace(/\n+/g, " ")
      .trim();
  },

  renderStoryHtml(text) {
    const escaped = this.escapeHtml(text || "");
    const blocks = escaped.split(/\n{2,}/);
    return blocks
      .map((block) => {
        const lines = block.split("\n");
        const isList = lines.every((l) => l.trim().startsWith("- "));
        const formatInline = (s) =>
          s
            .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold" style="color:var(--text-main)">$1</strong>')
            .replace(/\*(.+?)\*/g, '<em class="italic opacity-90">$1</em>');

        if (isList) {
          const items = lines
            .map((l) => `<li class="ml-5 list-disc">${formatInline(l.trim().slice(2))}</li>`)
            .join("");
          return `<ul class="space-y-1.5 my-4">${items}</ul>`;
        }
        return `<p class="mb-4 leading-relaxed">${lines.map(formatInline).join("<br>")}</p>`;
      })
      .join("");
  },

  showToast(message, type = "success") {
    let container = document.getElementById("diary-toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "diary-toast-container";
      container.className = "fixed top-20 right-5 z-[100] flex flex-col gap-2 max-w-sm";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    const isErr = type === "error";
    toast.className = `px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2.5 transition-all duration-300 translate-y-2 opacity-0 backdrop-blur-md`;
    toast.style.background = isErr ? "#FFF5F5" : "var(--bg-surface-solid, #FFFFFF)";
    toast.style.borderColor = isErr ? "#F2C6C9" : "var(--border-soft, #F0EAE1)";
    toast.style.color = isErr ? "#A83843" : "var(--text-main, #2D2424)";
    toast.innerHTML = `<span class="w-2 h-2 rounded-full shrink-0" style="background:${
      isErr ? "#D9535F" : "var(--accent, #D9777F)"
    }"></span><span>${this.escapeHtml(message)}</span>`;
    container.appendChild(toast);
    requestAnimationFrame(() => {
      toast.classList.remove("translate-y-2", "opacity-0");
    });
    setTimeout(() => {
      toast.classList.add("translate-y-2", "opacity-0");
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  },
};
