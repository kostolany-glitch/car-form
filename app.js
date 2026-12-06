/**
 * 檔案名稱：app.js
 * 功能說明：每日公務車報表啟動器 V3（FormGo）核心控制邏輯，負責車種動態頁籤篩選與狀態記憶、
 *          手機端左右滑動手勢切換頁籤（含防誤觸與系統手勢避讓）、緊湊型左右並排主畫面渲染、
 *          表單解析與逐題預填設定、網址組裝啟動與系統備份管理
 */

const TAB_ALL = "__ALL__";
const TAB_UNGROUPED = "__UNGROUPED__";

// 手機左右滑動切換頁籤的手勢參數設定
const SWIPE_CONFIG = {
  minDistance: 50,      // 觸發切換的最小水平滑動距離 (px)
  edgeGuard: 25,        // 左右螢幕邊緣保留區，避免與系統返回手勢衝突 (px)
  directionRatio: 1.5,  // 水平位移需大於垂直位移的倍數，防止上下捲動誤觸
  maxDuration: 800      // 單次滑動最大時間上限 (ms)，過慢的拖曳不視為切換手勢
};

const App = {
  forms: [],
  activeTab: TAB_ALL,
  editingForm: null,
  editingIndex: -1, // -1 代表新增，>=0 代表編輯或覆蓋既有表單

  init() {
    this.loadForms();
    this.loadActiveTab();
    this.bindEvents();
    this.renderHome();
  },

  getActiveTabStorageKey() {
    return (APP_CONFIG.storageKeys && APP_CONFIG.storageKeys.activeTab) || "car_form_active_tab";
  },

  loadForms() {
    try {
      const saved = localStorage.getItem(APP_CONFIG.storageKeys.forms);
      this.forms = saved ? JSON.parse(saved) : [];
    } catch (e) {
      this.forms = [];
    }
  },

  saveForms() {
    localStorage.setItem(APP_CONFIG.storageKeys.forms, JSON.stringify(this.forms));
  },

  loadActiveTab() {
    try {
      const savedTab = localStorage.getItem(this.getActiveTabStorageKey());
      this.activeTab = savedTab || TAB_ALL;
    } catch (e) {
      this.activeTab = TAB_ALL;
    }
  },

  setActiveTab(tabKey) {
    if (this.activeTab === tabKey) return;
    this.activeTab = tabKey;
    try {
      localStorage.setItem(this.getActiveTabStorageKey(), tabKey);
    } catch (e) {}
    this.renderHome();
  },

  // 依據左右滑動方向切換至相鄰頁籤（滑到最頭或最尾時停在原地，不循環）
  stepTabBySwipe(direction) {
    const tabs = this.getAvailableTabs();
    if (tabs.length <= 1) return;

    const currentIndex = tabs.findIndex((t) => t.key === this.activeTab);
    if (currentIndex === -1) return;

    // direction === "next" 代表手指往左滑（前往右側下一個頁籤）
    // direction === "prev" 代表手指往右滑（返回左側上一個頁籤）
    const targetIndex = direction === "next" ? currentIndex + 1 : currentIndex - 1;
    if (targetIndex < 0 || targetIndex >= tabs.length) return;

    this.setActiveTab(tabs[targetIndex].key);
  },

  getFormLetter(index) {
    return String.fromCharCode(65 + index); // 0->A, 1->B, 2->C...
  },

  getTodayDateString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  },

  // --- 畫面切換 ---
  showView(viewId) {
    document.querySelectorAll(".view").forEach((el) => el.classList.add("hidden"));
    document.getElementById(viewId).classList.remove("hidden");
    window.scrollTo(0, 0);
  },

  // --- 取得動態頁籤清單與防呆校準 ---
  getAvailableTabs() {
    const groups = [];
    let hasUngrouped = false;

    this.forms.forEach((f) => {
      const g = (f.group || "").trim();
      if (g) {
        if (!groups.includes(g)) groups.push(g);
      } else {
        hasUngrouped = true;
      }
    });

    const tabs = [{ key: TAB_ALL, label: "全部" }];
    groups.forEach((g) => tabs.push({ key: g, label: g }));
    // 只有同時存在「已分組」與「未分組」表單時，才額外顯示「未分類」頁籤
    if (groups.length > 0 && hasUngrouped) {
      tabs.push({ key: TAB_UNGROUPED, label: "未分類" });
    }
    return tabs;
  },

  // --- 渲染日常啟動主畫面 ---
  renderHome() {
    const container = document.getElementById("home-forms-list");
    const emptyState = document.getElementById("home-empty-state");
    const tabsBar = document.getElementById("home-tabs-bar");

    if (this.forms.length === 0) {
      container.innerHTML = "";
      tabsBar.classList.add("hidden");
      emptyState.classList.remove("hidden");
      return;
    }

    emptyState.classList.add("hidden");

    // 1. 渲染動態頁籤列並檢查記憶頁籤是否仍有效
    const tabs = this.getAvailableTabs();
    const validKeys = new Set(tabs.map((t) => t.key));
    if (!validKeys.has(this.activeTab)) {
      this.activeTab = TAB_ALL;
      try {
        localStorage.setItem(this.getActiveTabStorageKey(), TAB_ALL);
      } catch (e) {}
    }

    if (tabs.length > 1) {
      tabsBar.classList.remove("hidden");
      tabsBar.innerHTML = tabs.map((t) => {
        const isActive = t.key === this.activeTab;
        const safeKey = this.escapeHtml(t.key).replace(/'/g, "&#39;");
        return `<button type="button" class="tab-pill ${isActive ? "active" : ""}" onclick="App.setActiveTab('${safeKey}')">${this.escapeHtml(t.label)}</button>`;
      }).join("");

      // 若未來頁籤變多，切換時自動將作用中的頁籤捲動至可視範圍
      const activePill = tabsBar.querySelector(".tab-pill.active");
      if (activePill && typeof activePill.scrollIntoView === "function") {
        activePill.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
      }
    } else {
      tabsBar.classList.add("hidden");
    }

    // 2. 篩選目前頁籤對應的表單（保留原始索引 _origIdx 供操作使用）
    const filteredForms = this.forms
      .map((form, origIdx) => ({ form, origIdx }))
      .filter(({ form }) => {
        const g = (form.group || "").trim();
        if (this.activeTab === TAB_ALL) return true;
        if (this.activeTab === TAB_UNGROUPED) return g === "";
        return g === this.activeTab;
      });

    // 3. 渲染緊湊卡片
    container.innerHTML = filteredForms.map(({ form, origIdx }) => {
      const letter = this.getFormLetter(origIdx);
      const groupName = (form.group || "").trim();
      const showGroupBadge = this.activeTab === TAB_ALL && groupName !== "";
      const quickFields = form.fields.filter((f) => f.mode === "prefill" && f.showOnHome);

      let actionAreaHtml = "";
      if (quickFields.length === 1) {
        // 單一變動欄位（如車號）：左右並排，防誤觸且單手大拇指順手
        const controlHtml = this.renderInlineFieldControl(origIdx, quickFields[0]);
        actionAreaHtml = `
          <div class="action-row-inline">
            ${controlHtml}
            <button type="button" class="btn-launch-inline" onclick="App.launchForm(${origIdx})">
              🚀 啟動
            </button>
          </div>
        `;
      } else if (quickFields.length === 0) {
        // 無主畫面快選欄位
        actionAreaHtml = `
          <div class="action-row-single">
            <button type="button" class="btn-launch-inline" onclick="App.launchForm(${origIdx})">
              🚀 啟動 表單 ${letter}
            </button>
          </div>
        `;
      } else {
        // 2 個以上欄位：緊湊上下排列
        const stackedControls = quickFields.map((f) => this.renderStackedQuickControl(origIdx, f)).join("");
        actionAreaHtml = `
          <div class="quick-controls">${stackedControls}</div>
          <div class="action-row-single">
            <button type="button" class="btn-launch-inline" onclick="App.launchForm(${origIdx})">
              🚀 啟動 表單 ${letter}
            </button>
          </div>
        `;
      }

      return `
        <div class="card form-card">
          <div class="card-header">
            <div class="card-title-wrap">
              <span class="badge">表單 ${letter}</span>
              ${showGroupBadge ? `<span class="badge-group">${this.escapeHtml(groupName)}</span>` : ""}
              <h2 class="card-title" title="${this.escapeHtml(form.title)}">${this.escapeHtml(form.title)}</h2>
            </div>
            <button type="button" class="btn-icon" onclick="App.openConfigEditor(${origIdx})" title="設定欄位">⚙️</button>
          </div>
          ${actionAreaHtml}
        </div>
      `;
    }).join("");
  },

  renderInlineFieldControl(formIdx, field) {
    const safeFieldId = this.escapeHtml(field.id).replace(/'/g, "&#39;");
    if (field.options && field.options.length > 0) {
      const optsHtml = field.options.map((opt) =>
        `<option value="${this.escapeHtml(opt)}" ${opt === field.value ? "selected" : ""}>${this.escapeHtml(opt)}</option>`
      ).join("");
      return `
        <select aria-label="${this.escapeHtml(field.title)}" onchange="App.updateQuickValue(${formIdx}, '${safeFieldId}', this.value)">
          ${optsHtml}
        </select>
      `;
    }
    return `
      <input type="text" aria-label="${this.escapeHtml(field.title)}"
             placeholder="${this.escapeHtml(field.title)}"
             value="${this.escapeHtml(field.value || "")}"
             onchange="App.updateQuickValue(${formIdx}, '${safeFieldId}', this.value)" />
    `;
  },

  renderStackedQuickControl(formIdx, field) {
    const safeFieldId = this.escapeHtml(field.id).replace(/'/g, "&#39;");
    if (field.options && field.options.length > 0) {
      const optsHtml = field.options.map((opt) =>
        `<option value="${this.escapeHtml(opt)}" ${opt === field.value ? "selected" : ""}>${this.escapeHtml(opt)}</option>`
      ).join("");
      return `
        <div class="quick-item">
          <label>${this.escapeHtml(field.title)}</label>
          <select onchange="App.updateQuickValue(${formIdx}, '${safeFieldId}', this.value)">
            ${optsHtml}
          </select>
        </div>
      `;
    }
    return `
      <div class="quick-item">
        <label>${this.escapeHtml(field.title)}</label>
        <input type="text" value="${this.escapeHtml(field.value || "")}"
               onchange="App.updateQuickValue(${formIdx}, '${safeFieldId}', this.value)" />
      </div>
    `;
  },

  // 主畫面切換選項時即時記憶
  updateQuickValue(formIdx, fieldId, newVal) {
    const form = this.forms[formIdx];
    if (!form) return;
    const field = form.fields.find((f) => f.id === fieldId);
    if (field) {
      field.value = newVal;
      this.saveForms();
    }
  },

  // --- 組裝預填網址並啟動 Google 表單 ---
  launchForm(formIdx) {
    const form = this.forms[formIdx];
    if (!form || !form.url) {
      alert("此表單缺少有效網址，請進入設定檢查");
      return;
    }

    const params = new URLSearchParams();
    params.set("usp", "pp_url");
    const today = this.getTodayDateString();

    form.fields.forEach((f) => {
      if (f.mode === "blank") return;
      if (f.mode === "auto_date") {
        params.append(f.id, today);
      } else if (f.mode === "prefill" && f.value !== "") {
        params.append(f.id, f.value);
      }
    });

    const finalUrl = `${form.url}?${params.toString()}`;
    window.open(finalUrl, "_blank");
  },

  // --- 新增 / 解析表單流程 ---
  openAddModal(targetUpdateIndex = -1) {
    this.editingIndex = targetUpdateIndex;
    document.getElementById("modal-title").textContent =
      targetUpdateIndex >= 0
        ? `🔄 重新抓取更新（表單 ${this.getFormLetter(targetUpdateIndex)}）`
        : "＋ 新增 Google 表單";
    document.getElementById("input-form-url").value =
      targetUpdateIndex >= 0 ? this.forms[targetUpdateIndex].url : "";
    document.getElementById("input-mhtml-file").value = "";
    document.getElementById("modal-error").classList.add("hidden");
    document.getElementById("add-modal").classList.remove("hidden");
  },

  closeAddModal() {
    document.getElementById("add-modal").classList.add("hidden");
  },

  setLoading(isLoading, text = "正在透過雲端解析表單結構...") {
    const overlay = document.getElementById("loading-overlay");
    document.getElementById("loading-text").textContent = text;
    if (isLoading) overlay.classList.remove("hidden");
    else overlay.classList.add("hidden");
  },

  async handleParseUrl() {
    const url = document.getElementById("input-form-url").value;
    const errBox = document.getElementById("modal-error");
    errBox.classList.add("hidden");
    this.setLoading(true);

    try {
      const { html, sourceUrl } = await FormFetcher.fetchFromUrl(url);
      const parsed = FormParser.parseHtml(html, sourceUrl);
      this.closeAddModal();
      this.prepareConfigEditor(parsed);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove("hidden");
    } finally {
      this.setLoading(false);
    }
  },

  async handleParseMhtml(file) {
    if (!file) return;
    const errBox = document.getElementById("modal-error");
    errBox.classList.add("hidden");
    this.setLoading(true, "正在解碼離線 MHTML 檔案...");

    try {
      const { html } = await FormFetcher.readMhtmlFile(file);
      const parsed = FormParser.parseHtml(html);
      if (!parsed.url) {
        const manualUrl = prompt("此離線檔未包含表單網址，請貼上該 Google 表單的填答網址 (viewform)：");
        if (!manualUrl) throw new Error("需要表單網址才能建立啟動器");
        parsed.url = manualUrl.trim().split("?")[0];
      }
      this.closeAddModal();
      this.prepareConfig
