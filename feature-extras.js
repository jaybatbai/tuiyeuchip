// =========================================================================
// HIỆU ỨNG & TIỆN ÍCH BỔ SUNG
//   - tsParticles : tim bay lung linh ở nền
//   - GSAP        : hiệu ứng mở phong bì, chuyển chương, lật thẻ kỷ niệm
//   - dayjs       : "đã bên nhau X năm Y tháng Z ngày"
//   - StPageFlip  : album kỷ niệm lật từng trang như sách thật
//   - PWA         : cài trang lên màn hình điện thoại như một app
// Thư viện nào không tải được thì phần đó tự bỏ qua, trang vẫn chạy bình thường.
// =========================================================================

const prefersReducedMotion =
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function canAnimate() {
  return typeof gsap !== "undefined" && !prefersReducedMotion;
}

// -------------------------------------------------------------------------
// 1. tsParticles: tim bay ở nền (thay cho tim CSS cũ)
// -------------------------------------------------------------------------
async function initParticlesBackground() {
  if (typeof tsParticles === "undefined" || typeof loadSlim !== "function") return;
  const container = document.getElementById("hearts-container");
  if (!container) return;

  try {
    await loadSlim(tsParticles);
    container.innerHTML = ""; // bỏ tim CSS cũ
    await tsParticles.load({
      id: "hearts-container",
      options: {
        fullScreen: { enable: false },
        background: { color: { value: "transparent" } },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: prefersReducedMotion ? 8 : 22, density: { enable: true } },
          shape: {
            type: "emoji",
            options: { emoji: { value: ["💖", "💕", "🌸", "✨", "🎀"] } }
          },
          size: { value: { min: 8, max: 16 } },
          opacity: { value: { min: 0.35, max: 0.75 } },
          rotate: {
            value: { min: -20, max: 20 },
            animation: { enable: !prefersReducedMotion, speed: 3 }
          },
          move: {
            enable: !prefersReducedMotion,
            direction: "top",
            speed: { min: 0.4, max: 1.2 },
            straight: false,
            outModes: { default: "out" }
          }
        }
      }
    });
  } catch (err) {
    console.warn("tsParticles không chạy được, dùng tim CSS:", err);
  }
}

// -------------------------------------------------------------------------
// 2. dayjs: thời gian bên nhau dạng "X năm Y tháng Z ngày"
// -------------------------------------------------------------------------
function getTogetherDurationText(startDateStr) {
  if (typeof dayjs === "undefined") return "";
  const startDate = parseDateVN(startDateStr);
  if (!startDate) return "";

  let cursor = dayjs(startDate).startOf("day");
  const today = dayjs().startOf("day");
  if (today.isBefore(cursor)) return "";

  const years = today.diff(cursor, "year");
  cursor = cursor.add(years, "year");
  const months = today.diff(cursor, "month");
  cursor = cursor.add(months, "month");
  const days = today.diff(cursor, "day");

  const parts = [];
  if (years) parts.push(`${years} năm`);
  if (months) parts.push(`${months} tháng`);
  if (days || parts.length === 0) parts.push(`${days} ngày`);
  return parts.join(" ");
}

function wrapRenderProfileWithDuration() {
  const orig = window.renderProfile;
  if (typeof orig !== "function") return;
  window.renderProfile = function (...args) {
    orig.apply(this, args);
    // Giữ emoji cuối tiêu đề dính với chữ, không rớt xuống dòng riêng
    const titleEl = document.getElementById("display-title");
    if (titleEl) titleEl.textContent = titleEl.textContent.replace(/ (\S+)$/, "\u00A0$1");
    const el = document.getElementById("start-date-display");
    const text = getTogetherDurationText(appData.profile.startDate);
    if (el && text) {
      const start = parseDateVN(appData.profile.startDate);
      el.textContent = `Từ ${formatDateVN(start)} · ${text}`;
    }
  };
}

// -------------------------------------------------------------------------
// 3. GSAP: các hiệu ứng chuyển cảnh
// -------------------------------------------------------------------------
function wrapWithGsapAnimations() {
  // Mở phong bì: thẻ ở cổng phóng to rồi mờ dần, trang chính trồi lên
  const origEnterApp = window.enterApp;
  if (typeof origEnterApp === "function") {
    window.enterApp = function (...args) {
      const gateCard = document.querySelector("#gate-screen > div");
      if (!canAnimate() || !gateCard) {
        origEnterApp.apply(this, args);
        return;
      }
      gsap.to(gateCard, {
        scale: 1.08,
        opacity: 0,
        duration: 0.35,
        ease: "power2.in",
        onComplete: () => {
          origEnterApp.apply(this, args);
          gsap.set(gateCard, { clearProps: "transform,opacity" });
          gsap.from("#main-app-wrapper main > *:not(.hidden)", {
            y: 28,
            opacity: 0,
            duration: 0.6,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity"
          });
        }
      });
    };
  }

  // Mở chương: nội dung trong trang hiện lần lượt
  const origOpenChapter = window.openBookChapter;
  if (typeof origOpenChapter === "function") {
    window.openBookChapter = function (chapterId, ...rest) {
      origOpenChapter.call(this, chapterId, ...rest);
      if (!canAnimate()) return;
      const ch = (typeof BOOK_CHAPTERS !== "undefined" ? BOOK_CHAPTERS : []).find((c) => c.id === chapterId);
      const el = ch && document.getElementById(ch.elementId);
      if (!el) return;
      gsap.from(el.querySelectorAll(".book-page-sheet > *"), {
        y: 18,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: "power2.out",
        clearProps: "transform,opacity"
      });
    };
  }

  // Về mục lục: các thẻ chương bay vào lần lượt
  const origBackToToc = window.backToBookToc;
  if (typeof origBackToToc === "function") {
    window.backToBookToc = function (...args) {
      origBackToToc.apply(this, args);
      if (!canAnimate()) return;
      gsap.from("#book-toc-grid > *", {
        y: 20,
        opacity: 0,
        scale: 0.97,
        duration: 0.4,
        stagger: 0.07,
        ease: "back.out(1.5)",
        clearProps: "transform,opacity"
      });
    };
  }

  // Rút thẻ kỷ niệm: thẻ lật ra như lá bài
  const origDraw = window.drawRandomMemory;
  if (typeof origDraw === "function") {
    window.drawRandomMemory = function (...args) {
      origDraw.apply(this, args);
      if (!canAnimate()) return;
      const card = document.querySelector("#revealed-card-slot > *");
      if (!card) return;
      gsap.fromTo(
        card,
        { rotateY: -90, opacity: 0, transformPerspective: 800 },
        { rotateY: 0, opacity: 1, duration: 0.65, ease: "back.out(1.6)", clearProps: "transform,opacity" }
      );
    };
  }
}

// -------------------------------------------------------------------------
// 4. StPageFlip: album kỷ niệm lật trang
// -------------------------------------------------------------------------
let memoryFlipBook = null;

function buildMemoryAlbumPages() {
  const memories = Array.isArray(appData.memories) ? appData.memories : [];
  const title = escapeHtml(appData.profile.title || "Album Của Tụi Mình");

  const pages = [];
  pages.push(`
    <div class="album-page album-cover" data-density="hard">
      <div class="album-cover-inner">
        <div class="text-5xl mb-3">💌</div>
        <div class="font-handwriting text-3xl font-bold">${title}</div>
        <div class="text-xs mt-2 opacity-90">${memories.length} mảnh kỷ niệm</div>
        <div class="text-[11px] mt-6 opacity-80">Vuốt hoặc chạm mép trang để lật →</div>
      </div>
    </div>
  `);

  memories.forEach((m, idx) => {
    const img = m.image
      ? `<img src="${escapeHtml(m.image)}" alt="" class="album-photo" loading="lazy" />`
      : `<div class="album-photo album-photo-empty">${escapeHtml(m.sticker || "💖")}</div>`;
    pages.push(`
      <div class="album-page">
        <div class="album-page-inner">
          ${img}
          <div class="album-meta">
            <span>${escapeHtml(m.sticker || "💖")} ${escapeHtml(m.tag || "")}</span>
            <span>${escapeHtml(m.date || "")}</span>
          </div>
          <div class="album-title">${escapeHtml(m.title || "")}</div>
          <div class="album-note font-note">${escapeHtml(m.note || "")}</div>
          <div class="album-page-number">${idx + 1}</div>
        </div>
      </div>
    `);
  });

  // StPageFlip cần số trang chẵn khi có bìa: thêm trang trống nếu lẻ
  if (memories.length % 2 === 1) {
    pages.push(`<div class="album-page"><div class="album-page-inner album-blank">🌸</div></div>`);
  }

  pages.push(`
    <div class="album-page album-cover" data-density="hard">
      <div class="album-cover-inner">
        <div class="text-4xl mb-2">❤️</div>
        <div class="font-handwriting text-2xl font-bold">Còn nhiều trang nữa đang chờ tụi mình viết tiếp...</div>
      </div>
    </div>
  `);
  return pages.join("");
}

function openMemoryAlbum() {
  const modal = document.getElementById("modal-memory-album");
  const holder = document.getElementById("memory-album-holder");
  if (!modal || !holder) return;

  if (!Array.isArray(appData.memories) || appData.memories.length === 0) {
    alert("Chưa có thẻ kỷ niệm nào để làm album!");
    return;
  }

  closeMemoryAlbum(true);
  modal.classList.remove("hidden");

  // StPageFlip xoá luôn phần tử gốc khi destroy, nên mỗi lần mở tạo mới
  const bookEl = document.createElement("div");
  bookEl.id = "memory-album-book";
  bookEl.innerHTML = buildMemoryAlbumPages();
  holder.innerHTML = "";
  holder.appendChild(bookEl);

  if (typeof St === "undefined" || !St.PageFlip) {
    // Không có thư viện: hiện dạng cuộn dọc
    bookEl.classList.add("album-fallback");
    return;
  }

  memoryFlipBook = new St.PageFlip(bookEl, {
    width: 320,
    height: 440,
    size: "stretch",
    minWidth: 240,
    maxWidth: 420,
    minHeight: 330,
    maxHeight: 580,
    showCover: true,
    drawShadow: true,
    maxShadowOpacity: 0.4,
    mobileScrollSupport: false,
    usePortrait: true
  });
  memoryFlipBook.loadFromHTML(bookEl.querySelectorAll(".album-page"));

  const counter = document.getElementById("memory-album-counter");
  const updateCounter = () => {
    if (!counter || !memoryFlipBook) return;
    counter.textContent = `Trang ${memoryFlipBook.getCurrentPageIndex() + 1} / ${memoryFlipBook.getPageCount()}`;
  };
  memoryFlipBook.on("flip", updateCounter);
  updateCounter();

  if (canAnimate()) {
    gsap.from(holder, { scale: 0.9, opacity: 0, duration: 0.45, ease: "back.out(1.4)", clearProps: "transform,opacity" });
  }
}

function flipMemoryAlbum(direction) {
  if (!memoryFlipBook) return;
  if (direction < 0) memoryFlipBook.flipPrev();
  else memoryFlipBook.flipNext();
}

function closeMemoryAlbum(keepOpen) {
  if (memoryFlipBook) {
    try {
      memoryFlipBook.destroy();
    } catch (e) {}
    memoryFlipBook = null;
  }
  const holder = document.getElementById("memory-album-holder");
  if (holder) holder.innerHTML = "";
  if (keepOpen !== true) {
    const modal = document.getElementById("modal-memory-album");
    if (modal) modal.classList.add("hidden");
  }
}

document.addEventListener("keydown", (e) => {
  if (!memoryFlipBook) return;
  if (e.key === "ArrowRight") flipMemoryAlbum(1);
  else if (e.key === "ArrowLeft") flipMemoryAlbum(-1);
  else if (e.key === "Escape") closeMemoryAlbum();
});

// Khoá trang thì đóng album luôn
(function wrapLockGateForAlbum() {
  const orig = window.lockGate;
  if (typeof orig !== "function") return;
  window.lockGate = function (...args) {
    closeMemoryAlbum();
    orig.apply(this, args);
  };
})();

// -------------------------------------------------------------------------
// 5. PWA: đăng ký service worker (chỉ chạy khi trang mở qua https)
// -------------------------------------------------------------------------
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (!window.isSecureContext) return;
  navigator.serviceWorker.register("sw.js").catch((err) => {
    console.warn("Không đăng ký được service worker:", err);
  });
}

// -------------------------------------------------------------------------
// KHỞI ĐỘNG
// -------------------------------------------------------------------------
wrapRenderProfileWithDuration();
wrapWithGsapAnimations();

window.addEventListener("DOMContentLoaded", () => {
  initParticlesBackground();
});
window.addEventListener("load", registerServiceWorker);
