/**
 * 檔案名稱：app.js
 * 功能說明：每日公務車報表啟動器 V3（FormGo）核心控制邏輯，負責中英雙語切換與記憶、
 *          深淺主題切換與記憶、車種動態頁籤篩選（純點擊切換，無滑動誤觸）、
 *          表單解析與逐題預填設定、網址白名單驗證、一鍵 LINE 分享 .txt 備份檔與教學文字、
 *          .txt 通用備份匯出與還原，以及非阻塞式狀態指示提示。
 */

const TAB_ALL = "__ALL__";
const TAB_UNGROUPED = "__UNGROUPED__";

const App = {
  forms: [],
  activeTab: TAB_ALL,
  editingForm: null,
  editingIndex: -1, // -1 代表新增，>=0 代表編輯或覆蓋既有表單
  toastTimer: null,

  init() {
    this.loadLang();
    this.loadTheme();
    this.loadForms();
    this.loadActiveTab();
    this.bindEvents();
    this.applyI18n();
    this.renderHome();
  },

  // --- 語系切換與記憶 ---
  getLangStorageKey() {
    return (APP_CONFIG.storageKeys && APP_CONFIG.storageKeys.lang) || "formgo_lang_v1";
  },

  loadLang() {
    try {
      const saved = localStorage.getItem(this.getLangStorageKey());
      I18N.setLang(saved === "en" ? "en" : "zh");
    } catch (e) {
      I18N.setLang("zh");
    }
  },

  toggleLang() {
    const next = I18N.currentLang === "zh" ? "en" : "zh";
    I18N.setLang(next);
    try {
      localStorage.setItem(this.getLangStorageKey(), next);
    } catch (e) {}
    this.applyI18n();
    this.renderHome();
    if (!document.getElementById("view-config").classList.contains("hidden") && this.editingForm) {
      this.renderConfigEditor();
    }
    if (!document.getElementById("view-manage").classList.contains("hidden")) {
      this.renderManageList();
    }
  },

  applyI18n() {
    document.documentElement.lang = I18N.currentLang === "en" ? "en" : "zh-Hant";
    document.title = I18N.t("page_title");

    const setText = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.textContent = I18N.t(key);
    };
    const setAttr = (id, attr, key) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute(attr, I18N.t(key));
    };

    // 主畫面頂部與空狀態
    setText("home-header-title", "app_title");
    setText("btn-lang-toggle", "btn_lang_toggle");
    setAttr("btn-lang-toggle", "title", "lang_toggle_title");
    setAttr("btn-theme-toggle", "title", "theme_toggle_title");
    setText("btn-header-add", "btn_add");
    setText("btn-header-manage", "btn_manage");
    setText("home-empty-desc", "empty_desc");
    setText("btn-add-first", "btn_add_first");

    // 編輯後台
    setText("btn-config-cancel-top", "btn_cancel");
    setText("label-config-title", "label_form_title");
    setText("label-config-group", "label_form_group");
    setAttr("config-form-group", "placeholder", "placeholder_form_group");
    setText("label-config-url", "label_form_url");
    setText("btn-config-discard", "btn_discard");
    setText("btn-config-save", "btn_save_config");

    // 管理頁
    setText("manage-header-title", "manage_header");
    setText("btn-manage-back", "btn_back_home");
    setText("manage-list-heading", "manage_list_title");
    setText("manage-backup-heading", "backup_title");
    setText("manage-backup-desc", "backup_desc");
    setText("btn-export-txt", "btn_export_txt");
    setText("span-import-txt", "btn_import_txt");
    setText("manage-share-heading", "share_section_title");
    setText("manage-share-desc", "share_section_desc");
    setText("btn-manage-share-app", "btn_share_app");
    setText("btn-manage-share-config", "btn_share_config_file");
    setText("gas-advanced-summary", "gas_advanced_summary");
    setAttr("setting-gas-url", "placeholder", "gas_placeholder");
    setText("btn-save-gas", "btn_save_gas");

    // 新增彈窗
    setText("modal-url-label", "modal_url_label");
    setText("btn-parse-url", "btn_parse_url");
    setText("modal-divider-or", "modal_or_mhtml");
    setText("modal-pick-mhtml-text", "modal_pick_mhtml");
    setText("btn-add-close", "btn_close");
  },

  // --- 深淺主題切換與記憶 ---
  getThemeStorageKey() {
    return (APP_CONFIG.storageKeys && APP_CONFIG.storageKeys.theme) || "formgo_theme_v1";
  },

  loadTheme() {
    try {
      const saved = localStorage.getItem(this.getThemeStorageKey());
      if (saved === "dark" || saved === "light") {
        this.applyTheme(saved);
      } else {
        document.documentElement.removeAttribute("data-theme");
        this.updateThemeMeta();
      }
    } catch (e) {}
  },

  isEffectiveDark() {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark") return true;
    if (attr === "light") return false;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  },

  applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    this.updateThemeMeta();
  },

  updateThemeMeta() {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", this.isEffectiveDark() ? "#0f172a" : "#1e293b");
    }
  },

  toggleTheme() {
    const next = this.isEffectiveDark() ? "light" : "dark";
    this.applyTheme(next);
    try {
      localStorage.setItem(this.getThemeStorageKey(), next);
    } catch (e) {}
    this.showToast(I18N.t(next === "dark" ? "toast_theme_dark" : "toast_theme_light"), "info", 1800);
  },

  // --- 狀態指示 Toast ---
  showToast(message, type = "info", duration = 2800) {
    const toast = document.getElementById("status-toast");
    if (!toast) return;
    if (this.toastTimer) clearTimeout(this.toastTimer);

    toast.textContent = message;
    toast.className = `status-toast ${type}`;

    this.toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
    }, duration);
  },

  // --- 資料存取 ---
  getActiveTabStorageKey() {
    return (APP_CONFIG.storageKeys && APP_CONFIG.storageKeys.activeTab) || "car_form_active_tab";
  },

  loadForms() {
    try {
      const saved = localStorage.getItem(APP_CONFIG.storageKeys.forms);
      const parsed = saved ? JSON.parse(saved) : [];
      this.forms = Array.isArray(parsed) ? parsed : [];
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

    const tabs = [{ key: TAB_ALL, label: I18N.t("tab_all") }];
    groups.forEach((g) => tabs.push({ key: g, label: g }));
    if (groups.length > 0 && hasUngrouped) {
      tabs.push({ key: TAB_UNGROUPED, label: I18N.t("tab_ungrouped") });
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

      const activePill = tabsBar.querySelector(".tab-pill.active");
      if (activePill && typeof activePill.scrollIntoView === "function") {
        activePill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    } else {
      tabsBar.classList.add("hidden");
    }

    // 2. 篩選目前頁籤對應的表單
    const filteredForms = this.forms
      .map((form, origIdx) => ({ form, origIdx }))
      .filter(({ form }) => {
        const g = (form.group || "").trim();
        if (this.activeTab === TAB_ALL) return true;
        if (this.activeTab === TAB_UNGROUPED) return g === "";
        return g === this.activeTab;
      });

    // 3. 渲染極簡大按鈕卡片
    container.innerHTML = filteredForms.map(({ form, origIdx }) => {
      const letter = this.getFormLetter(origIdx);
      const groupName = (form.group || "").trim();
      const showGroupBadge = this.activeTab === TAB_ALL && groupName !== "";
      const fields = Array.isArray(form.fields) ? form.fields : [];
      const quickFields = fields.filter((f) => f.mode === "prefill" && f.showOnHome);

      let actionAreaHtml = "";
      if (quickFields.length === 1) {
        const controlHtml = this.renderInlineFieldControl(origIdx, quickFields[0]);
        actionAreaHtml = `
          <div class="action-row-inline">
            ${controlHtml}
            <button type="button" class="btn-launch-inline" onclick="App.launchForm(${origIdx})">
              ${this.escapeHtml(I18N.t("btn_launch"))}
            </button>
          </div>
        `;
      } else if (quickFields.length === 0) {
        actionAreaHtml = `
          <div class="action-row-single">
            <button type="button" class="btn-launch-inline" onclick="App.launchForm(${origIdx})">
              ${this.escapeHtml(I18N.t("btn_launch_form", { letter }))}
            </button>
          </div>
        `;
      } else {
        const stackedControls = quickFields.map((f) => this.renderStackedQuickControl(origIdx, f)).join("");
        actionAreaHtml = `
          <div class="quick-controls">${stackedControls}</div>
          <div class="action-row-single">
            <button type="button" class="btn-launch-inline" onclick="App.launchForm(${origIdx})">
              ${this.escapeHtml(I18N.t("btn_launch_form", { letter }))}
            </button>
          </div>
        `;
      }

      return `
        <div class="card form-card">
          <div class="card-header">
            <div class="card-title-wrap">
              <span class="badge">${this.escapeHtml(I18N.t("form_badge", { letter }))}</span>
              ${showGroupBadge ? `<span class="badge-group">${this.escapeHtml(groupName)}</span>` : ""}
              <h2 class="card-title" title="${this.escapeHtml(form.title)}">${this.escapeHtml(form.title)}</h2>
            </div>
            <button type="button" class="btn-icon" onclick="App.openConfigEditor(${origIdx})" title="${this.escapeHtml(I18N.t("btn_config_fields"))}">⚙️</button>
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

  updateQuickValue(formIdx, fieldId, newVal) {
    const form = this.forms[formIdx];
    if (!form || !Array.isArray(form.fields)) return;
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
      this.showToast(I18N.t("err_missing_launch_url"), "error");
      return;
    }

    const params = new URLSearchParams();
    params.set("usp", "pp_url");
    const today = this.getTodayDateString();

    (form.fields || []).forEach((f) => {
      if (f.mode === "blank") return;
      if (f.mode === "auto_date") {
        params.append(f.id, today);
      } else if (f.mode === "prefill" && f.value !== "") {
        params.append(f.id, f.value);
      }
    });

    const finalUrl = `${form.url}?${params.toString()}`;
    this.showToast(I18N.t("toast_launching"), "success", 2000);
    window.open(finalUrl, "_blank");
  },

  // --- 新增 / 解析表單流程 ---
  openAddModal(targetUpdateIndex = -1) {
    this.editingIndex = targetUpdateIndex;
    document.getElementById("modal-title").textContent =
      targetUpdateIndex >= 0
        ? I18N.t("modal_update_title", { letter: this.getFormLetter(targetUpdateIndex) })
        : I18N.t("modal_add_title");
    document.getElementById("input-form-url").value =
      targetUpdateIndex >= 0 ? this.forms[targetUpdateIndex].url : "";
    document.getElementById("input-mhtml-file").value = "";
    document.getElementById("modal-error").classList.add("hidden");
    document.getElementById("add-modal").classList.remove("hidden");
  },

  closeAddModal() {
    document.getElementById("add-modal").classList.add("hidden");
  },

  setLoading(isLoading, text) {
    const overlay = document.getElementById("loading-overlay");
    document.getElementById("loading-text").textContent = text || I18N.t("loading_cloud");
    if (isLoading) overlay.classList.remove("hidden");
    else overlay.classList.add("hidden");
  },

  resolveErrorMessage(err) {
    if (err && err.i18nKey) return I18N.t(err.i18nKey);
    return (err && err.message) ? err.message : String(err);
  },

  async handleParseUrl() {
    const url = document.getElementById("input-form-url").value;
    const errBox = document.getElementById("modal-error");
    errBox.classList.add("hidden");
    this.setLoading(true, I18N.t("loading_cloud"));

    try {
      const { html, sourceUrl } = await FormFetcher.fetchFromUrl(url);
      const parsed = FormParser.parseHtml(html, sourceUrl);
      this.closeAddModal();
      this.prepareConfigEditor(parsed);
    } catch (err) {
      errBox.textContent = this.resolveErrorMessage(err);
      errBox.classList.remove("hidden");
    } finally {
      this.setLoading(false);
    }
  },

  async handleParseMhtml(file) {
    if (!file) return;
    const errBox = document.getElementById("modal-error");
    errBox.classList.add("hidden");
    this.setLoading(true, I18N.t("loading_mhtml"));

    try {
      const { html } = await FormFetcher.readMhtmlFile(file);
      const parsed = FormParser.parseHtml(html);
      if (!parsed.url) {
        const manualUrl = prompt(I18N.t("prompt_mhtml_url"));
        if (!manualUrl) throw new Error(I18N.t("err_mhtml_need_url"));
        parsed.url = manualUrl.trim().split("?")[0];
      }
      // 離線 .mhtml 取得的網址也一併執行格式與白名單驗證
      const check = FormFetcher.validateFormUrl(parsed.url);
      if (!check.ok) {
        const err = new Error(check.errorKey);
        err.i18nKey = check.errorKey;
        throw err;
      }
      parsed.url = check.url;

      this.closeAddModal();
      this.prepareConfigEditor(parsed);
    } catch (err) {
      errBox.textContent = this.resolveErrorMessage(err);
      errBox.classList.remove("hidden");
    } finally {
      this.setLoading(false);
    }
  },

  prepareConfigEditor(parsedData) {
    const existingForm = this.editingIndex >= 0 ? this.forms[this.editingIndex] : null;

    if (existingForm) {
      const oldMap = new Map((existingForm.fields || []).map((f) => [f.id, f]));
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

    document.getElementById("config-header-title").textContent = I18N.t("config_title_prefix", { letter: labelLetter });
    document.getElementById("config-form-title").value = f.title;
    document.getElementById("config-form-group").value = f.group || "";
    document.getElementById("config-form-url").value = f.url;
    document.getElementById("config-error").classList.add("hidden");

    const existingGroups = [...new Set(this.forms.map((item) => (item.group || "").trim()).filter(Boolean))];
    document.getElementById("group-suggestions").innerHTML = existingGroups
      .map((g) => `<option value="${this.escapeHtml(g)}"></option>`)
      .join("");

    const listEl = document.getElementById("config-fields-list");
    listEl.innerHTML = (f.fields || []).map((field, idx) => {
      const hasOptions = field.options && field.options.length > 0;
      let prefillControl = "";

      if (field.mode === "prefill") {
        const inputHtml = hasOptions
          ? `<select onchange="App.onFieldValChange(${idx}, this.value)">
              ${field.options.map((o) => `<option value="${this.escapeHtml(o)}" ${o === field.value ? "selected" : ""}>${this.escapeHtml(o)}</option>`).join("")}
             </select>`
          : `<input type="text" placeholder="${this.escapeHtml(I18N.t("placeholder_prefill_text"))}" value="${this.escapeHtml(field.value || "")}"
                    oninput="App.onFieldValChange(${idx}, this.value)" />`;

        prefillControl = `
          <div class="prefill-box">
            ${inputHtml}
            <label class="checkbox-row">
              <input type="checkbox" ${field.showOnHome ? "checked" : ""}
                     onchange="App.onFieldHomeToggle(${idx}, this.checked)" />
              <span>${this.escapeHtml(I18N.t("label_show_on_home"))}</span>
            </label>
          </div>
        `;
      }

      return `
        <div class="field-config-card mode-${field.mode}">
          <div class="field-q-title">${idx + 1}. ${this.escapeHtml(field.title)}</div>
          <div class="mode-selector">
            <button type="button" class="${field.mode === "blank" ? "active" : ""}"
                    onclick="App.onFieldModeChange(${idx}, 'blank')">${this.escapeHtml(I18N.t("mode_blank"))}</button>
            <button type="button" class="${field.mode === "prefill" ? "active" : ""}"
                    onclick="App.onFieldModeChange(${idx}, 'prefill')">${this.escapeHtml(I18N.t("mode_prefill"))}</button>
            <button type="button" class="${field.mode === "auto_date" ? "active" : ""}"
                    onclick="App.onFieldModeChange(${idx}, 'auto_date')">${this.escapeHtml(I18N.t("mode_auto_date"))}</button>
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
    const rawUrl = document.getElementById("config-form-url").value.trim();
    const errBox = document.getElementById("config-error");
    errBox.classList.add("hidden");

    // 編輯儲存時檢查格式與白名單
    const check = FormFetcher.validateFormUrl(rawUrl);
    if (!check.ok) {
      const msg = I18N.t(check.errorKey);
      errBox.textContent = msg;
      errBox.classList.remove("hidden");
      this.showToast(msg, "error");
      return;
    }

    this.editingForm.title = document.getElementById("config-form-title").value.trim() || I18N.t("untitled_form");
    this.editingForm.group = document.getElementById("config-form-group").value.trim();
    this.editingForm.url = check.url;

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
    this.showToast(I18N.t("toast_saved"), "success");
  },

  // --- 系統管理頁 ---
  openManageView() {
    this.renderManageList();
    document.getElementById("setting-gas-url").value =
      localStorage.getItem(APP_CONFIG.storageKeys.customGasUrl) || "";
    this.showView("view-manage");
  },

  renderManageList() {
    const el = document.getElementById("manage-forms-list");
    if (this.forms.length === 0) {
      el.innerHTML = `<p style="color:var(--muted);">${this.escapeHtml(I18N.t("manage_empty"))}</p>`;
      return;
    }

    el.innerHTML = this.forms.map((f, idx) => {
      const letter = this.getFormLetter(idx);
      const groupTag = (f.group || "").trim() ? ` [${this.escapeHtml(f.group.trim())}]` : "";
      const count = Array.isArray(f.fields) ? f.fields.length : 0;
      return `
        <div class="manage-row">
          <div class="manage-info">
            <strong>${this.escapeHtml(I18N.t("form_badge", { letter }))}${groupTag}：${this.escapeHtml(f.title)}</strong>
            <small>${this.escapeHtml(I18N.t("manage_field_count", { n: count }))}</small>
          </div>
          <div class="manage-actions">
            <button type="button" class="btn-small" onclick="App.moveForm(${idx}, -1)" ${idx === 0 ? "disabled" : ""}>⬆️</button>
            <button type="button" class="btn-small" onclick="App.moveForm(${idx}, 1)" ${idx === this.forms.length - 1 ? "disabled" : ""}>⬇️</button>
            <button type="button" class="btn-small" onclick="App.openAddModal(${idx})" title="${this.escapeHtml(I18N.t("btn_refetch"))}">🔄</button>
            <button type="button" class="btn-small" onclick="App.openConfigEditor(${idx})" title="${this.escapeHtml(I18N.t("btn_edit_fields"))}">✏️</button>
            <button type="button" class="btn-small btn-danger" onclick="App.deleteForm(${idx})" title="${this.escapeHtml(I18N.t("btn_delete"))}">🗑️</button>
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
    if (!confirm(I18N.t("confirm_delete", { letter, title: this.forms[idx].title }))) return;
    this.forms.splice(idx, 1);
    this.saveForms();
    this.renderManageList();
    this.showToast(I18N.t("toast_deleted", { letter }), "info");
  },

  saveCustomGasUrl() {
    const val = document.getElementById("setting-gas-url").value.trim();
    if (val) localStorage.setItem(APP_CONFIG.storageKeys.customGasUrl, val);
    else localStorage.removeItem(APP_CONFIG.storageKeys.customGasUrl);
    this.showToast(I18N.t("toast_gas_saved"), "success");
  },

  // --- 白名單集體檢查（用於匯入備份檔與分享連結） ---
  validateFormsList(forms) {
    if (!Array.isArray(forms)) {
      return { ok: false, message: I18N.t("err_backup_format") };
    }
    for (const item of forms) {
      if (!item || typeof item !== "object" || typeof item.url !== "string") {
        return { ok: false, message: I18N.t("err_backup_format") };
      }
      const check = FormFetcher.validateFormUrl(item.url);
      if (!check.ok) {
        if (check.errorKey === "err_not_whitelisted") {
          return {
            ok: false,
            message: I18N.t("err_import_whitelist_blocked", { title: item.title || item.url })
          };
        }
        return { ok: false, message: I18N.t(check.errorKey) };
      }
    }
    return { ok: true };
  },

  // --- .txt 通用備份匯出與匯入（相容舊版 .json） ---
  downloadBackupFile() {
    const jsonText = ShareUtils.buildBackupJson(this.forms);
    const blob = new Blob([jsonText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "FormGo_backup.txt";
    a.click();
    URL.revokeObjectURL(url);
  },

  exportBackupJson() {
    this.downloadBackupFile();
    this.showToast(I18N.t("toast_exported"), "success");
  },

  importBackupJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        const validation = this.validateFormsList(data && data.forms);
        if (!validation.ok) {
          throw new Error(validation.message);
        }
        if (!confirm(I18N.t("confirm_import_file", { n: this.forms.length }))) return;
        this.forms = data.forms;
        this.saveForms();
        this.renderManageList();
        this.renderHome();
        this.showToast(I18N.t("toast_imported", { n: this.forms.length }), "success");
      } catch (err) {
        this.showToast(I18N.t("err_import_failed", { msg: err.message }), "error", 4000);
      } finally {
        const input = document.getElementById("input-import-json");
        if (input) input.value = "";
      }
    };
    reader.readAsText(file, "UTF-8");
  },

  // --- 一鍵分享 .txt 備份檔 + 自動複製匯入教學訊息 ---
  async copyTextToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {}

    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(ta);
      return copied;
    } catch (e) {
      return false;
    }
  },

  // --- 純分享 FormGo 工具網址（不打包任何檔案） ---
  async shareAppUrl() {
    const url = ShareUtils.APP_URL;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: I18N.t("share_app_title"),
          text: I18N.t("share_app_text"),
          url
        });
        this.showToast(I18N.t("toast_share_app_opened"), "success");
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }

    await this.copyTextToClipboard(url);
    this.showToast(I18N.t("toast_copied_app_url"), "success");
  },

  // --- 一鍵傳送 .txt 設定檔 + 自動複製匯入教學訊息 ---
  async shareBackupToColleagues() {
    if (this.forms.length === 0) {
      this.showToast(I18N.t("toast_no_forms_to_share"), "warning");
      return;
    }

    const file = ShareUtils.createBackupFile(this.forms);
    const guideText = I18N.t("share_guide_text");
    const shareTitle = I18N.t("share_file_title");

    // 先嘗試複製教學文字至剪貼簿（防止部分手機 LINE 接收檔案時忽略附帶文字）
    await this.copyTextToClipboard(guideText);

    const canShareFiles =
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      file instanceof File &&
      navigator.canShare({ files: [file] });

    if (canShareFiles) {
      try {
        await navigator.share({
          files: [file],
          title: shareTitle,
          text: guideText
        });
        this.showToast(I18N.t("toast_share_file_opened"), "success", 3200);
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }

    // 電腦版或不支援檔案分享的瀏覽器：改為自動下載備份檔 + 複製教學文字
    this.downloadBackupFile();
    await this.copyTextToClipboard(guideText);
    this.showToast(I18N.t("toast_share_fallback_downloaded"), "success", 4000);
  },

  bindEvents() {
    document.getElementById("btn-parse-url").addEventListener("click", () => this.handleParseUrl());
    document.getElementById("input-mhtml-file").addEventListener("change", (e) => {
      this.handleParseMhtml(e.target.files[0]);
    });
    document.getElementById("input-import-json").addEventListener("change", (e) => {
      this.importBackupJson(e.target.files[0]);
    });

    // 若使用者未手動覆寫主題，當系統深淺模式切換時即時更新 theme-color
    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      if (typeof mq.addEventListener === "function") {
        mq.addEventListener("change", () => this.updateThemeMeta());
      }
    }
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
