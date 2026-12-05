const FormFetcher = {
  getGasUrl() {
    const custom = localStorage.getItem(APP_CONFIG.storageKeys.customGasUrl);
    return (custom && custom.trim()) ? custom.trim() : APP_CONFIG.defaultGasUrl;
  },

  async fetchFromUrl(targetUrl) {
    const url = targetUrl.trim();
    if (!url) throw new Error("請輸入 Google 表單網址");
    if (url.includes("/edit")) {
      throw new Error("你貼成「後台編輯網址 (/edit)」了，請改貼「填答網址 (/viewform 或 forms.gle)」");
    }

    const gasUrl = this.getGasUrl();
    if (!gasUrl) throw new Error("尚未設定 GAS 轉譯網址");

    const requestUrl = `${gasUrl}?url=${encodeURIComponent(url)}`;
    let response;
    try {
      response = await fetch(requestUrl);
    } catch (e) {
      throw new Error("網路連線失敗，請檢查手機網路狀態");
    }

    const data = await response.json();
    if (!data.ok) {
      throw new Error(data.error || "GAS 抓取表單失敗");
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
