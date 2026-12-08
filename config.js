/**
 * 檔案名稱：config.js
 * 功能說明：FormGo 全域設定檔，定義預設 Google Apps Script 中繼代理網址、localStorage 儲存鍵名，
 *          以及可維護的 Google 表單網址白名單（WHITELIST_FORMS）。
 */
const APP_CONFIG = {
  // 已綁定你的 GAS 中繼轉譯網址（具備白名單防護）
  defaultGasUrl: "https://script.google.com/macros/s/AKfycbyBQrH5y4gjbtEIfR5jyJBCbJZcM-T6Xg-njhDlcSVt8hI0sQ6g1k1k7pCYWRsCvcpi/exec",

  // 表單網址白名單設定：
  // 1. 可填入允許的「完整 Google 表單網址」或「表單 ID 片段」（例如："1FAIpQLSc..." 或 "forms.gle/xxxx"）。
  // 2. 若陣列為空 []，系統預設放行所有有效的 Google Forms 網址（方便測試與初期設定）。
  // 3. 若有填入任何項目，所有解析、手動新增/編輯、備份匯入與分享連結匯入皆須符合名單才會放行。
  WHITELIST_FORMS: [
    // 範例：
    // "1FAIpQLSeExampleFormIdHere",
    // "https://docs.google.com/forms/d/e/1FAIpQLSeAnotherExample/viewform"
  ],

  storageKeys: {
    forms: "pwa_dynamic_forms_v3",
    customGasUrl: "pwa_custom_gas_url_v3",
    activeTab: "car_form_active_tab",
    lang: "formgo_lang_v1",
    theme: "formgo_theme_v1"
  }
};
