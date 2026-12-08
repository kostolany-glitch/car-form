/**
 * 檔案名稱：fetcher.js
 * 功能說明：FormGo（自用版）表單資料擷取模組，負責驗證 Google 表單網址格式與白名單、
 *          透過個人 GAS 代理抓取表單原始碼（含請求超時防呆），並支援本機 .mhtml 檔案離線解碼。
 */
const FormFetcher = {
  getGasUrl() {
    const custom = localStorage.getItem(APP_CONFIG.storageKeys.customGasUrl);
    return (custom && custom.trim()) ? custom.trim() : APP_CONFIG.defaultGasUrl;
  },

  /**
   * 驗證網址是否為有效的 Google 表單填答網址，並檢查是否符合 config.js 中的白名單設定。
   * 回傳 { ok: boolean, url?: string, errorKey?: string }
   */
  validateFormUrl(rawUrl) {
    const url = String(rawUrl || "").trim();
    if (!url) {
      return { ok: false, errorKey: "err_empty_url" };
    }
    if (url.includes("/edit")) {
      return { ok: false, errorKey: "err_edit_url" };
    }

    // 核心防線：僅允許 Google 表單網域
    if (!/^https:\/\/(docs\.google\.com\/forms\/|forms\.gle\/)/i.test(url)) {
      return { ok: false, errorKey: "err_invalid_domain" };
    }

    // 白名單檢查：若 WHITELIST_FORMS 為空陣列則預設放行所有 Google Forms 網址
    const whitelist = Array.isArray(APP_CONFIG.WHITELIST_FORMS)
      ? APP_CONFIG.WHITELIST_FORMS.map((item) => String(item || "").trim()).filter(Boolean)
      : [];

    if (whitelist.length > 0) {
      const lowerUrl = url.toLowerCase();
      const matched = whitelist.some((pattern) => lowerUrl.includes(pattern.toLowerCase()));
      if (!matched) {
        return { ok: false, errorKey: "err_not_whitelisted" };
      }
    }

    return { ok: true, url };
  },

  async fetchFromUrl(targetUrl) {
    const check = this.validateFormUrl(targetUrl);
    if (!check.ok) {
      const err = new Error(check.errorKey);
      err.i18nKey = check.errorKey;
      throw err;
    }
    const url = check.url;

    const gasUrl = this.getGasUrl();
    if (!gasUrl) {
      const err = new Error("err_no_gas_url");
      err.i18nKey = "err_no_gas_url";
      throw err;
    }

    const requestUrl = `${gasUrl}?url=${encodeURIComponent(url)}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 秒超時防呆

    let response;
    try {
      response = await fetch(requestUrl, { signal: controller.signal });
    } catch (e) {
      const key = e.name === "AbortError" ? "err_fetch_timeout" : "err_network_fail";
      const err = new Error(key);
      err.i18nKey = key;
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }

    // 防止 GAS 權限異常或配額滿載時回傳 HTML 頁面，導致 JSON 解析噴出亂碼
    let data;
    try {
      data = await response.json();
    } catch (e) {
      const err = new Error("err_gas_bad_json");
      err.i18nKey = "err_gas_bad_json";
      throw err;
    }

    if (!data || !data.ok) {
      const err = new Error((data && data.error) || "err_gas_failed");
      if (!data || !data.error) err.i18nKey = "err_gas_failed";
      throw err;
    }
    return { html: data.html, sourceUrl: url };
  },

  readMhtmlFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error("未選擇任何檔案"));
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const rawText = e.target.result;
          const decodedHtml = this.decodeMhtml(rawText);
          resolve({ html: decodedHtml, sourceUrl: "" });
        } catch (err) {
          reject(new Error("MHTML 檔案解碼失敗：" + err.message));
        }
      };
      reader.onerror = () => reject(new Error("檔案讀取失敗"));
      reader.readAsText(file, "UTF-8");
    });
  },

  // 處理 Chrome 下載的 .mhtml Quoted-Printable 編碼
  decodeMhtml(raw) {
    // 若本身就是純 HTML 直接回傳
    if (raw.includes("FB_PUBLIC_LOAD_DATA_") && !raw.includes("=3D")) {
      return raw;
    }
    // 移除軟換行 (=\r\n 或 =\n)
    let cleaned = raw.replace(/=\r?\n/g, "");
    // 將 =XX 十六進位轉回 UTF-8 位元組並解碼
    const bytes = [];
    for (let i = 0; i < cleaned.length; i++) {
      if (cleaned[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(cleaned.substr(i + 1, 2))) {
        bytes.push(parseInt(cleaned.substr(i + 1, 2), 16));
        i += 2;
      } else {
        bytes.push(cleaned.charCodeAt(i));
      }
    }
    try {
      return new TextDecoder("utf-8").decode(new Uint8Array(bytes));
    } catch (e) {
      return cleaned.replace(/=3D/g, "=");
    }
  }
};
