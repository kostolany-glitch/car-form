/**
 * 檔案名稱：share-utils.js
 * 功能說明：FormGo 分享與備份檔案建置工具模組，定義 FormGo 線上網址常數，
 *          並負責將表單設定打包為標準 JSON 字串與 FormGo_backup.txt File 物件。
 */
const ShareUtils = {
  APP_URL: "https://kostolany-glitch.github.io/car-form/",

  /**
   * 建置標準備份 JSON 字串
   */
  buildBackupJson(forms) {
    const payload = {
      version: "3.2",
      exportedAt: new Date().toISOString(),
      forms: Array.isArray(forms) ? forms : []
    };
    return JSON.stringify(payload, null, 2);
  },

  /**
   * 打包為可供 navigator.share 分享的 .txt 檔案物件
   */
  createBackupFile(forms) {
    const jsonText = this.buildBackupJson(forms);
    if (typeof File === "function") {
      return new File([jsonText], "FormGo_backup.txt", { type: "text/plain;charset=utf-8" });
    }
    return new Blob([jsonText], { type: "text/plain;charset=utf-8" });
  }
};
