// =========================================================================
// CHƯƠNG V: TẤT TẦN TẬT VỀ ANH (EM VIẾT VỀ ANH)
//   - Em: thêm / sửa / xoá những điều em biết về anh
//   - Anh: đọc và thả tim 💙 từng dòng
// Dữ liệu lưu ở appData.aboutHim = [{ id, group, text, date, heart }]
// =========================================================================
const ABOUT_HIM_GROUPS = [
  { name: "Thói quen của anh", icon: "🧢" },
  { name: "Món anh thích", icon: "🍜" },
  { name: "Điều em thương ở anh", icon: "💙" },
  { name: "Tật xấu của anh", icon: "😤" },
  { name: "Câu anh hay nói", icon: "💬" }
];
const ABOUT_HIM_DEFAULT_ICON = "📝";

let aboutHimFilter = "ALL";

function getAboutHimEntries() {
  return Array.isArray(appData.aboutHim) ? appData.aboutHim : [];
}

function getAboutHimIcon(groupName) {
  const g = ABOUT_HIM_GROUPS.find((x) => x.name === groupName);
  return g ? g.icon : ABOUT_HIM_DEFAULT_ICON;
}

// Chỉ em (đăng nhập bằng ngày yêu nhau) mới được viết
function canGfWriteAboutHim() {
  return typeof userRole !== "undefined" && userRole === "gf";
}

function renderAboutHimSection() {
  const listEl = document.getElementById("about-him-list");
  const filterEl = document.getElementById("about-him-filters");
  const addBtn = document.getElementById("about-him-add-btn");
  const hintEl = document.getElementById("about-him-admin-hint");
  if (!listEl) return;

  const entries = getAboutHimEntries();
  const canWrite = canGfWriteAboutHim();
  const isAdmin = typeof isEditingAllowed === "function" && isEditingAllowed();

  if (addBtn) addBtn.classList.toggle("hidden", !canWrite);
  if (hintEl) hintEl.classList.toggle("hidden", canWrite);

  // Thanh lọc theo nhóm
  if (filterEl) {
    const counts = {};
    entries.forEach((e) => {
      const key = e.group || "";
      counts[key] = (counts[key] || 0) + 1;
    });
    const usedGroups = ABOUT_HIM_GROUPS.filter((g) => counts[g.name]);
    if (aboutHimFilter !== "ALL" && !counts[aboutHimFilter]) aboutHimFilter = "ALL";

    const chip = (value, label, count) => {
      const active = aboutHimFilter === value;
      return `
        <button type="button" onclick="setAboutHimFilter(decodeURIComponent('${encodeURIComponent(value)}'))"
          class="px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
            active ? "bg-sky-500 text-white shadow-sm" : "bg-sky-50 text-sky-700 hover:bg-sky-100"
          }">
          ${label}
          <span class="px-1.5 rounded-full text-[10px] ${active ? "bg-white/25" : "bg-white text-sky-600"}">${count}</span>
        </button>`;
    };

    filterEl.innerHTML =
      entries.length === 0
        ? ""
        : chip("ALL", "Tất cả", entries.length) +
          usedGroups.map((g) => chip(g.name, `${g.icon} ${escapeHtml(g.name)}`, counts[g.name])).join("");
  }

  if (entries.length === 0) {
    listEl.innerHTML = `
      <div class="py-10 px-4 text-center">
        <div class="text-4xl mb-2">💙</div>
        <div class="font-bold text-sm text-sky-700">${
          canWrite ? "Trang này đang chờ em viết những dòng đầu tiên" : "Em chưa viết gì về anh cả"
        }</div>
        <div class="text-xs text-gray-500 mt-1">${
          canWrite ? "Bấm “Viết thêm về anh” để bắt đầu nhé ✍️" : "Đợi em viết rồi quay lại xem nhé ✨"
        }</div>
      </div>`;
    lucide.createIcons();
    return;
  }

  const shown = entries
    .map((e, idx) => ({ e, idx }))
    .filter(({ e }) => aboutHimFilter === "ALL" || (e.group || "") === aboutHimFilter)
    .reverse(); // mới nhất lên đầu

  listEl.innerHTML = shown
    .map(({ e }) => {
      const icon = getAboutHimIcon(e.group);
      // Anh đã có nút "Đã thả tim" nên không cần thêm nhãn
      const heartBadge = e.heart && !isAdmin
        ? `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-[10px] font-bold">💙 Anh đã thả tim</span>`
        : "";

      let actions = "";
      if (canWrite) {
        actions = `
          <button type="button" onclick="editAboutHimEntry('${e.id}')" class="p-1.5 rounded-lg text-sky-600 hover:bg-sky-100 transition" title="Sửa">
            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" onclick="deleteAboutHimEntry('${e.id}')" class="p-1.5 rounded-lg text-rose-400 hover:bg-rose-100 transition" title="Xoá">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>`;
      } else if (isAdmin) {
        actions = `
          <button type="button" onclick="toggleAboutHimHeart('${e.id}')"
            class="px-2.5 py-1 rounded-full text-xs font-bold transition ${
              e.heart ? "bg-sky-500 text-white" : "bg-sky-50 text-sky-600 hover:bg-sky-100"
            }" title="Thả tim">
            ${e.heart ? "💙 Đã thả tim" : "🤍 Thả tim"}
          </button>`;
      }

      return `
        <div class="p-3.5 rounded-2xl bg-white border border-sky-100 shadow-xs flex items-start gap-3">
          <span class="w-9 h-9 shrink-0 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-lg">${icon}</span>
          <div class="flex-1 min-w-0">
            <div class="font-note text-lg leading-snug text-gray-800 break-words">${escapeHtml(e.text)}</div>
            <div class="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-gray-400">
              ${e.group ? `<span class="text-sky-600">${escapeHtml(e.group)}</span><span>•</span>` : ""}
              <span>${escapeHtml(e.date || "")}</span>
              ${heartBadge}
            </div>
          </div>
          <div class="flex items-center gap-0.5 shrink-0">${actions}</div>
        </div>`;
    })
    .join("");

  lucide.createIcons();
}

function setAboutHimFilter(value) {
  aboutHimFilter = value || "ALL";
  renderAboutHimSection();
}

async function addAboutHimEntry() {
  if (!canGfWriteAboutHim()) return;
  const result = await openCustomDialog({
    title: "Viết thêm về anh ✍️",
    desc: "Một thói quen, món anh thích, tật xấu hay điều em thương ở anh...",
    placeholder: "VD: Ngủ dậy là cầm điện thoại liền",
    groups: ABOUT_HIM_GROUPS.map((g) => g.name),
    selectedGroup: aboutHimFilter !== "ALL" ? aboutHimFilter : ABOUT_HIM_GROUPS[0].name
  });
  if (!result) return;
  const text = String(result.text || "").trim();
  if (!text) return;

  appData.aboutHim = getAboutHimEntries();
  appData.aboutHim.push({
    id: "ah_" + Date.now(),
    group: result.group || "",
    text: text.slice(0, 300),
    date: getTodayVN(),
    heart: false
  });
  pushGfActivity("about-him", `Em vừa viết thêm về anh: "${text.slice(0, 80)}"`);
  await saveAppData();
}

async function editAboutHimEntry(id) {
  if (!canGfWriteAboutHim()) return;
  const entry = getAboutHimEntries().find((e) => e.id === id);
  if (!entry) return;
  const result = await openCustomDialog({
    title: "Sửa dòng này",
    defaultValue: entry.text,
    groups: ABOUT_HIM_GROUPS.map((g) => g.name),
    selectedGroup: entry.group || ""
  });
  if (!result) return;
  const text = String(result.text || "").trim();
  if (!text) return;
  entry.text = text.slice(0, 300);
  entry.group = result.group || "";
  await saveAppData();
}

async function deleteAboutHimEntry(id) {
  if (!canGfWriteAboutHim()) return;
  if (!confirm("Xoá dòng này nhé?")) return;
  appData.aboutHim = getAboutHimEntries().filter((e) => e.id !== id);
  await saveAppData();
}

async function toggleAboutHimHeart(id) {
  if (!(typeof isEditingAllowed === "function" && isEditingAllowed())) return;
  const entry = getAboutHimEntries().find((e) => e.id === id);
  if (!entry) return;
  entry.heart = !entry.heart;
  await saveAppData();
}
