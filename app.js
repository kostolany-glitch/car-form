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

  // 功能說明：依據左右滑動方向切換相鄰頁籤（手指往左滑即往左選、首尾不循環），並觸發滑動過場動畫
  stepTabBySwipe(direction) {
    const tabs = this.getAvailableTabs();
    if (tabs.length <= 1) return;

    const currentIndex = tabs.findIndex((t) => t.key === this.activeTab);
    if (currentIndex === -1) return;

    // direction === "next"（手指往左滑）-> 改為 - 1（往左選取頁籤）
    // direction === "prev"（手指往右滑）-> 改為 + 1（往右選取頁籤）
    const targetIndex = direction === "next" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= tabs.length) return;

    this.setActiveTab(tabs[targetIndex].key);

    // 觸發列表容器的滑動過場動畫
    const listContainer = document.getElementById("form-list") || document.querySelector(".form-list");
    if (listContainer) {
      const animClass = direction === "next" ? "tab-slide-left" : "tab-slide-right";
      listContainer.classList.remove("tab-slide-left", "tab-slide-right");
      void listContainer.offsetWidth;
      listContainer.classList.add(animClass);
    }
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
      this.prepareConfigEditor(parsed);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove("hidden");
    } finally {
      this.setLoading(false);
    }
  },

  // 將新解析出的欄位與既有設定合併（若是「重新更新」則保留舊設定與群組）
  prepareConfigEditor(parsedData) {
    const existingForm = this.editingIndex >= 0 ? this.forms[this.editingIndex] : null;

    if (existingForm) {
      const oldMap = new Map(existingForm.fields.map((f) => [f.id, f]));
      parsedData.fields = parsedData.fields.map((newF) => {
        const oldF = oldMap.get(newF.id);
        if (oldF) {
          return {
            ...newF,
            mode: oldF.mode,
            value: newF.options.length > 0 && !newF.options.includes(oldF.value)
              ? newF.options[0]
              : oldF.value,
            showOnHome: oldF.showOnHome
          };
        }
        return newF;
      });
    }

    this.editingForm = {
      id: existingForm ? existingForm.id : `form_${Date.now()}`,
      title: parsedData.title,
      group: existingForm ? (existingForm.group || "") : (this.activeTab !== TAB_ALL && this.activeTab !== TAB_UNGROUPED ? this.activeTab : ""),
      url: parsedData.url,
      fields: parsedData.fields
    };

    this.renderConfigEditor();
    this.showView("view-config");
  },

  openConfigEditor(formIdx) {
    this.editingIndex = formIdx;
    this.editingForm = JSON.parse(JSON.stringify(this.forms[formIdx]));
    this.renderConfigEditor();
    this.showView("view-config");
  },

  // --- 渲染逐題配置後台 ---
  renderConfigEditor() {
    const f = this.editingForm;
    const labelLetter = this.editingIndex >= 0
      ? this.getFormLetter(this.editingIndex)
      : this.getFormLetter(this.forms.length);

    document.getElementById("config-header-title").textContent = `設定 表單 ${labelLetter}`;
    document.getElementById("config-form-title").value = f.title;
    document.getElementById("config-form-group").value = f.group || "";
    document.getElementById("config-form-url").value = f.url;

    // 填充既有群組提示清單
    const existingGroups = [...new Set(this.forms.map((item) => (item.group || "").trim()).filter(Boolean))];
    document.getElementById("group-suggestions").innerHTML = existingGroups
      .map((g) => `<option value="${this.escapeHtml(g)}"></option>`)
      .join("");

    const listEl = document.getElementById("config-fields-list");
    listEl.innerHTML = f.fields.map((field, idx) => {
      const hasOptions = field.options && field.options.length > 0;
      let prefillControl = "";

      if (field.mode === "prefill") {
        const inputHtml = hasOptions
          ? `<select onchange="App.onFieldValChange(${idx}, this.value)">
              ${field.options.map((o) => `<option value="${this.escapeHtml(o)}" ${o === field.value ? "selected" : ""}>${this.escapeHtml(o)}</option>`).join("")}
             </select>`
          : `<input type="text" placeholder="輸入預設文字..." value="${this.escapeHtml(field.value || "")}"
                    oninput="App.onFieldValChange(${idx}, this.value)" />`;

        prefillControl = `
          <div class="prefill-box">
            ${inputHtml}
            <label class="checkbox-row">
              <input type="checkbox" ${field.showOnHome ? "checked" : ""}
                     onchange="App.onFieldHomeToggle(${idx}, this.checked)" />
              <span>顯示於主畫面（出車前可快速切換）</span>
            </label>
          </div>
        `;
      }

      return `
        <div class="field-config-card mode-${field.mode}">
          <div class="field-q-title">${idx + 1}. ${this.escapeHtml(field.title)}</div>
          <div class="mode-selector">
            <button type="button" class="${field.mode === "blank" ? "active" : ""}"
                    onclick="App.onFieldModeChange(${idx}, 'blank')">留白（現場填）</button>
            <button type="button" class="${field.mode === "prefill" ? "active" : ""}"
                    onclick="App.onFieldModeChange(${idx}, 'prefill')">預填內容</button>
            <button type="button" class="${field.mode === "auto_date" ? "active" : ""}"
                    onclick="App.onFieldModeChange(${idx}, 'auto_date')">自動當天日期</button>
          </div>
          ${prefillControl}
        </div>
      `;
    }).join("");
  },

  onFieldModeChange(idx, newMode) {
    this.editingForm.fields[idx].mode = newMode;
    this.renderConfigEditor();
  },

  onFieldValChange(idx, val) {
    this.editingForm.fields[idx].value = val;
  },

  onFieldHomeToggle(idx, checked) {
    this.editingForm.fields[idx].showOnHome = checked;
  },

  saveConfigEditor() {
    this.editingForm.title = document.getElementById("config-form-title").value.trim() || "未命名表單";
    this.editingForm.group = document.getElementById("config-form-group").value.trim();
    this.editingForm.url = document.getElementById("config-form-url").value.trim();

    if (this.editingIndex >= 0) {
      this.forms[this.editingIndex] = this.editingForm;
    } else {
      this.forms.push(this.editingForm);
    }

    this.saveForms();
    this.editingForm = null;
    this.editingIndex = -1;
    this.renderHome();
    this.showView("view-home");
  },

  // --- 系統管理頁（排序、刪除、重新抓取、JSON 備份） ---
  openManageView() {
    this.renderManageList();
    document.getElementById("setting-gas-url").value =
      localStorage.getItem(APP_CONFIG.storageKeys.customGasUrl) || "";
    this.showView("view-manage");
  },

  renderManageList() {
    const el = document.getElementById("manage-forms-list");
    if (this.forms.length === 0) {
      el.innerHTML = `<p style="color:var(--muted);">目前尚無任何表單。</p>`;
      return;
    }

    el.innerHTML = this.forms.map((f, idx) => {
      const letter = this.getFormLetter(idx);
      const groupTag = (f.group || "").trim() ? ` [${this.escapeHtml(f.group.trim())}]` : "";
      return `
        <div class="manage-row">
          <div class="manage-info">
            <strong>表單 ${letter}${groupTag}：${this.escapeHtml(f.title)}</strong>
            <small>共 ${f.fields.length} 個欄位</small>
          </div>
          <div class="manage-actions">
            <button class="btn-small" onclick="App.moveForm(${idx}, -1)" ${idx === 0 ? "disabled" : ""}>⬆️</button>
            <button class="btn-small" onclick="App.moveForm(${idx}, 1)" ${idx === this.forms.length - 1 ? "disabled" : ""}>⬇️</button>
            <button class="btn-small" onclick="App.openAddModal(${idx})" title="重新抓取更新">🔄</button>
            <button class="btn-small" onclick="App.openConfigEditor(${idx})" title="編輯欄位">✏️</button>
            <button class="btn-small btn-danger" onclick="App.deleteForm(${idx})" title="刪除">🗑️</button>
          </div>
        </div>
      `;
    }).join("");
  },

  moveForm(idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= this.forms.length) return;
    const temp = this.forms[idx];
    this.forms[idx] = this.forms[target];
    this.forms[target] = temp;
    this.saveForms();
    this.renderManageList();
  },

  deleteForm(idx) {
    const letter = this.getFormLetter(idx);
    if (!confirm(`確定要刪除「表單 ${letter}：${this.forms[idx].title}」嗎？`)) return;
    this.forms.splice(idx, 1);
    this.saveForms();
    this.renderManageList();
  },

  saveCustomGasUrl() {
    const val = document.getElementById("setting-gas-url").value.trim();
    if (val) localStorage.setItem(APP_CONFIG.storageKeys.customGasUrl, val);
    else localStorage.removeItem(APP_CONFIG.storageKeys.customGasUrl);
    alert("GAS 網址設定已更新");
  },

  exportBackupJson() {
    const payload = {
      version: "3.1",
      exportedAt: new Date().toISOString(),
      forms: this.forms
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `公務車報表設定備份_${this.getTodayDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  importBackupJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (!Array.isArray(data.forms)) throw new Error("備份檔格式不正確");
        if (!confirm(`確定要匯入這份備份嗎？（將覆蓋目前畫面上 ${this.forms.length} 張表單）`)) return;
        this.forms = data.forms;
        this.saveForms();
        this.renderManageList();
        alert("備份還原成功！");
      } catch (err) {
        alert("匯入失敗：" + err.message);
      }
    };
    reader.readAsText(file, "UTF-8");
  },

  bindEvents() {
    document.getElementById("btn-parse-url").addEventListener("click", () => this.handleParseUrl());
    document.getElementById("input-mhtml-file").addEventListener("change", (e) => {
      this.handleParseMhtml(e.target.files[0]);
    });
    document.getElementById("input-import-json").addEventListener("change", (e) => {
      this.importBackupJson(e.target.files[0]);
    });

    this.bindSwipeEvents();
  },

  // 綁定手機端左右滑動切換主畫面頁籤手勢
  bindSwipeEvents() {
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let isTracking = false;

    document.addEventListener("touchstart", (e) => {
      // 僅追蹤單指觸控
      if (e.touches.length !== 1) {
        isTracking = false;
        return;
      }

      // 確認目前正停留在主畫面，且沒有開啟新增視窗或載入遮罩
      const homeView = document.getElementById("view-home");
      const addModal = document.getElementById("add-modal");
      const loadingOverlay = document.getElementById("loading-overlay");
      const isHomeActive = homeView && !homeView.classList.contains("hidden");
      const isModalOpen = addModal && !addModal.classList.contains("hidden");
      const isLoading = loadingOverlay && !loadingOverlay.classList.contains("hidden");

      if (!isHomeActive || isModalOpen || isLoading) {
        isTracking = false;
        return;
      }

      const touch = e.touches[0];
      const screenWidth = window.innerWidth;

      // 1. 避開螢幕左右邊框 25px，防止與 Android / iOS 系統返回手勢衝突
      if (touch.clientX < SWIPE_CONFIG.edgeGuard || touch.clientX > screenWidth - SWIPE_CONFIG.edgeGuard) {
        isTracking = false;
        return;
      }

      // 2. 避開下拉選單、按鈕、輸入框與頁籤列本身，避免干擾原本操作
      if (e.target.closest("select, input, textarea, button, a, label, #home-tabs-bar")) {
        isTracking = false;
        return;
      }

      startX = touch.clientX;
      startY = touch.clientY;
      startTime = Date.now();
      isTracking = true;
    }, { passive: true });

    document.addEventListener("touchcancel", () => {
      isTracking = false;
    }, { passive: true });

    document.addEventListener("touchend", (e) => {
      if (!isTracking || e.changedTouches.length !== 1) return;
      isTracking = false;

      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;
      const elapsed = Date.now() - startTime;

      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      // 檢查是否符合水平滑動距離門檻、時間限制，且水平位移明顯大於垂直位移
      if (
        elapsed <= SWIPE_CONFIG.maxDuration &&
        absX >= SWIPE_CONFIG.minDistance &&
        absX > absY * SWIPE_CONFIG.directionRatio
      ) {
        if (deltaX < 0) {
          this.stepTabBySwipe("next"); // 往左滑 -> 下一個頁籤
        } else {
          this.stepTabBySwipe("prev"); // 往右滑 -> 上一個頁籤
        }
      }
    }, { passive: true });
  },

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};

document.addEventListener("DOMContentLoaded", () => App.init());
