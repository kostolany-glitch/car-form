/**
 * 檔案名稱：i18n.js
 * 功能說明：FormGo 繁體中文 / 英文雙語介面字典與文字翻譯工具模組。
 */
const I18N_DICT = {
  zh: {
    app_title: "🚐 FormGo",
    page_title: "FormGo - Google 表單快速預填啟動器",
    btn_add: "＋ 新增",
    btn_manage: "⚙️ 管理",
    btn_share_app: "🔗 分享 FormGo",
    btn_lang_toggle: "EN",
    lang_toggle_title: "切換為英文介面",
    theme_toggle_title: "切換深色／淺色主題",
    empty_desc: "目前尚未設定任何表單。\n點擊下方按鈕貼上 Google 表單網址，即可自動解析欄位。",
    btn_add_first: "＋ 新增第一張表單",
    tab_all: "全部",
    tab_ungrouped: "未分類",
    form_badge: "表單 {letter}",
    btn_launch: "🚀 啟動",
    btn_launch_form: "🚀 啟動 表單 {letter}",
    btn_config_fields: "設定欄位",
    untitled_form: "未命名表單",

    // 設定編輯後台
    config_title_prefix: "設定 表單 {letter}",
    btn_cancel: "取消",
    label_form_title: "表單顯示名稱",
    label_form_group: "車種／群組頁籤（選填）",
    placeholder_form_group: "輸入或從下方選擇既有群組...",
    label_form_url: "Google 表單填答網址",
    btn_discard: "放棄返回",
    btn_save_config: "💾 儲存設定並完成",
    mode_blank: "留白（現場填）",
    mode_prefill: "預填內容",
    mode_auto_date: "自動當天日期",
    placeholder_prefill_text: "輸入預設文字...",
    label_show_on_home: "顯示於主畫面（出車前可快速切換）",

    // 管理頁
    manage_header: "⚙️ 表單與備份管理",
    btn_back_home: "返回主畫面",
    manage_list_title: "已建立的表單清單",
    manage_empty: "目前尚無任何表單。",
    manage_field_count: "共 {n} 個欄位",
    btn_refetch: "重新抓取更新",
    btn_edit_fields: "編輯欄位",
    btn_delete: "刪除",
    backup_title: "資料備份與還原",
    backup_desc: "設定資料儲存於手機瀏覽器中，可匯出通用 .txt 備份檔（內容為標準 JSON）保存於本機，換手機或清除快取時可一鍵匯入還原。",
    btn_export_txt: "💾 匯出備份 (.txt)",
    btn_import_txt: "📥 匯入設定 (.txt/.json)",
    share_section_title: "分享與推廣",
    share_section_desc: "可單純將 FormGo 工具網址推薦給同事，或直接將您設定好的表單檔案透過 LINE 傳送移轉。",
    btn_share_config_file: "📤 分享設定給同事",
    gas_advanced_summary: "進階：GAS 中繼轉譯網址設定",
    gas_placeholder: "留空則使用系統預設 GAS 網址",
    btn_save_gas: "儲存自訂 GAS 網址",

    // 新增彈窗
    modal_add_title: "＋ 新增 Google 表單",
    modal_update_title: "🔄 重新抓取更新（表單 {letter}）",
    modal_url_label: "貼上 Google 表單填答網址",
    btn_parse_url: "雲端自動解析表單",
    modal_or_mhtml: "── 或使用離線檔案備用匯入 ──",
    modal_pick_mhtml: "📂 選擇手機下載的 .mhtml 檔案",
    btn_close: "關閉",
    loading_cloud: "正在透過雲端解析表單結構...",
    loading_mhtml: "正在解碼離線 MHTML 檔案...",
    prompt_mhtml_url: "此離線檔未包含表單網址，請貼上該 Google 表單的填答網址 (viewform)：",

    // 純分享 FormGo 工具網址
    share_app_title: "FormGo 表單快填工具",
    share_app_text: "一鍵預填 Google 表單的手機工具，點開即可加入主畫面使用：",
    toast_share_app_opened: "已開啟分享面板",
    toast_copied_app_url: "已複製 FormGo 網址",

    // 一鍵傳送 .txt 設定檔與匯入教學訊息
    share_file_title: "FormGo 表單設定檔",
    share_guide_text: "【FormGo 表單設定匯入步驟】\n1. 在 LINE 點檔案選單「儲存至裝置 / 儲存到檔案」\n2. 打開 FormGo 網址：https://kostolany-glitch.github.io/car-form/\n3. 點「⚙️ 管理」→「📥 匯入設定」選取剛存下的 FormGo_backup.txt 即可完成！",
    toast_share_file_opened: "已開啟分享面板（匯入教學文字已複製）",
    toast_share_fallback_downloaded: "已下載備份檔並複製教學文字，可直接傳送給同事",

    // 狀態與錯誤提示
    toast_launching: "正在開啟預填表單...",
    toast_saved: "表單設定已儲存",
    toast_exported: "已匯出備份檔 FormGo_backup.txt",
    toast_imported: "成功匯入 {n} 筆表單設定！",
    toast_gas_saved: "GAS 網址設定已更新",
    toast_deleted: "已刪除表單 {letter}",
    toast_no_forms_to_share: "目前沒有可分享的表單，請先新增表單",
    toast_theme_dark: "已切換為深色模式",
    toast_theme_light: "已切換為淺色模式",
    confirm_delete: "確定要刪除「表單 {letter}：{title}」嗎？",
    confirm_import_file: "確定要匯入這份備份嗎？（將覆蓋目前畫面上 {n} 張表單）",

    // 驗證與錯誤訊息
    err_empty_url: "請輸入 Google 表單網址",
    err_edit_url: "你貼成「後台編輯網址 (/edit)」了，請改貼「填答網址 (/viewform 或 forms.gle)」",
    err_invalid_domain: "網址格式不符，僅支援 docs.google.com/forms/ 或 forms.gle/ 開頭的網址",
    err_not_whitelisted: "此表單網址不在系統允許的白名單內，無法新增或匯入",
    err_no_gas_url: "尚未設定 GAS 轉譯網址",
    err_fetch_timeout: "連線逾時，請確認網路狀況後再試一次",
    err_network_fail: "網路連線失敗，請檢查手機網路狀態",
    err_gas_bad_json: "GAS 回應格式異常（請確認 GAS 部署權限是否設為「所有人」，或當日配額已滿）",
    err_gas_failed: "GAS 抓取表單失敗",
    err_mhtml_need_url: "需要表單網址才能建立啟動器",
    err_missing_launch_url: "此表單缺少有效網址，請進入設定檢查",
    err_backup_format: "備份檔格式不正確",
    err_import_failed: "匯入失敗：{msg}",
    err_import_whitelist_blocked: "匯入已攔截：設定內包含不在白名單內的表單網址（{title}）"
  },

  en: {
    app_title: "🚐 FormGo",
    page_title: "FormGo - Google Forms Quick Prefill Launcher",
    btn_add: "＋ Add",
    btn_manage: "⚙️ Manage",
    btn_share_app: "🔗 Share FormGo",
    btn_lang_toggle: "繁中",
    lang_toggle_title: "Switch to Traditional Chinese",
    theme_toggle_title: "Toggle Dark / Light Theme",
    empty_desc: "No forms configured yet.\nTap below to paste a Google Form URL and auto-parse its fields.",
    btn_add_first: "＋ Add First Form",
    tab_all: "All",
    tab_ungrouped: "Ungrouped",
    form_badge: "Form {letter}",
    btn_launch: "🚀 Launch",
    btn_launch_form: "🚀 Launch Form {letter}",
    btn_config_fields: "Configure fields",
    untitled_form: "Untitled Form",

    // Config Editor
    config_title_prefix: "Edit Form {letter}",
    btn_cancel: "Cancel",
    label_form_title: "Display Name",
    label_form_group: "Group / Vehicle Tab (Optional)",
    placeholder_form_group: "Type or pick an existing group...",
    label_form_url: "Google Form Response URL",
    btn_discard: "Discard",
    btn_save_config: "💾 Save & Done",
    mode_blank: "Leave Blank",
    mode_prefill: "Prefill Value",
    mode_auto_date: "Auto Today",
    placeholder_prefill_text: "Enter default value...",
    label_show_on_home: "Show on Home (quick switch before trip)",

    // Manage View
    manage_header: "⚙️ Forms & Backup",
    btn_back_home: "Back Home",
    manage_list_title: "Configured Forms",
    manage_empty: "No forms configured.",
    manage_field_count: "{n} fields",
    btn_refetch: "Re-fetch form",
    btn_edit_fields: "Edit fields",
    btn_delete: "Delete",
    backup_title: "Backup & Restore",
    backup_desc: "Settings are stored locally. Export a universal .txt backup (JSON format) to your device, or import an existing file to restore.",
    btn_export_txt: "💾 Export (.txt)",
    btn_import_txt: "📥 Import (.txt/.json)",
    share_section_title: "Share & Promote",
    share_section_desc: "Share the FormGo app URL with colleagues, or send your configured form backup file directly via LINE.",
    btn_share_config_file: "📤 Share Config to Colleague",
    gas_advanced_summary: "Advanced: GAS Proxy URL",
    gas_placeholder: "Leave blank to use default GAS URL",
    btn_save_gas: "Save Custom GAS URL",

    // Add Modal
    modal_add_title: "＋ Add Google Form",
    modal_update_title: "🔄 Re-fetch Form {letter}",
    modal_url_label: "Paste Google Form Response URL",
    btn_parse_url: "Auto-Parse via Cloud",
    modal_or_mhtml: "── Or Import Offline .mhtml File ──",
    modal_pick_mhtml: "📂 Choose .mhtml File",
    btn_close: "Close",
    loading_cloud: "Parsing form structure via cloud...",
    loading_mhtml: "Decoding offline MHTML file...",
    prompt_mhtml_url: "Form URL not found in MHTML. Please paste the Google Form response URL (viewform):",

    // Share FormGo App URL only
    share_app_title: "FormGo Quick Prefill Tool",
    share_app_text: "A mobile tool to prefill Google Forms in one tap. Open and add to Home Screen:",
    toast_share_app_opened: "Share sheet opened",
    toast_copied_app_url: "Copied FormGo URL",

    // Share .txt backup & guide
    share_file_title: "FormGo Form Settings",
    share_guide_text: "[FormGo Import Guide]\n1. In LINE, tap the file menu and choose \"Save to Device / Save to Files\".\n2. Open FormGo: https://kostolany-glitch.github.io/car-form/\n3. Tap \"⚙️ Manage\" → \"📥 Import\" and select FormGo_backup.txt!",
    toast_share_file_opened: "Share sheet opened (guide text copied)",
    toast_share_fallback_downloaded: "Backup downloaded & guide copied. Ready to send to colleagues.",

    // Status & Toasts
    toast_launching: "Opening prefilled form...",
    toast_saved: "Form settings saved",
    toast_exported: "Exported FormGo_backup.txt",
    toast_imported: "Successfully imported {n} form(s)!",
    toast_gas_saved: "GAS URL updated",
    toast_deleted: "Deleted Form {letter}",
    toast_no_forms_to_share: "No forms to share yet. Please add a form first.",
    toast_theme_dark: "Switched to Dark Mode",
    toast_theme_light: "Switched to Light Mode",
    confirm_delete: "Delete \"Form {letter}: {title}\"?",
    confirm_import_file: "Import this backup? (Will replace your current {n} form(s))",

    // Validation & Errors
    err_empty_url: "Please enter a Google Form URL",
    err_edit_url: "You pasted an edit URL (/edit). Please use the response URL (/viewform or forms.gle).",
    err_invalid_domain: "Invalid URL. Only docs.google.com/forms/ or forms.gle/ URLs are supported.",
    err_not_whitelisted: "This form URL is not in the allowed whitelist.",
    err_no_gas_url: "GAS proxy URL is not configured",
    err_fetch_timeout: "Request timed out. Please check your connection and try again.",
    err_network_fail: "Network connection failed. Please check your internet.",
    err_gas_bad_json: "Invalid GAS response (verify deployment access is 'Anyone' or quota not exceeded).",
    err_gas_failed: "GAS failed to fetch form",
    err_mhtml_need_url: "Form URL is required to create launcher",
    err_missing_launch_url: "Missing valid form URL. Please check form settings.",
    err_backup_format: "Invalid backup file format",
    err_import_failed: "Import failed: {msg}",
    err_import_whitelist_blocked: "Import blocked: contains a form URL not in the whitelist ({title})"
  }
};

const I18N = {
  currentLang: "zh",

  setLang(lang) {
    this.currentLang = lang === "en" ? "en" : "zh";
  },

  t(key, params = {}) {
    const dict = I18N_DICT[this.currentLang] || I18N_DICT.zh;
    let text = dict[key] !== undefined ? dict[key] : (I18N_DICT.zh[key] || key);
    Object.keys(params).forEach((k) => {
      text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(params[k]));
    });
    return text;
  }
};
