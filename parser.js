const FormParser = {
  parseHtml(html, fallbackUrl = "") {
    // 1. 萃取 FB_PUBLIC_LOAD_DATA_
    const match = html.match(/var\s+FB_PUBLIC_LOAD_DATA_\s*=\s*(\[[\s\S]*?\]);\s*<\/script>/);
    if (!match) {
      throw new Error("無法從網頁中解析表單結構（可能為非公開表單或網址有誤）");
    }

    let publicData;
    try {
      publicData = JSON.parse(match[1]);
    } catch (e) {
      throw new Error("表單資料格式解析異常");
    }

    // 2. 取得表單標題
    const rawTitle = (publicData[1] && (publicData[1][8] || publicData[1][0])) || "未命名表單";
    const title = String(rawTitle).trim();

    // 3. 取得標準 viewform 填答網址
    let formUrl = this.extractCanonicalUrl(html) || fallbackUrl;
    if (formUrl.includes("?")) {
      formUrl = formUrl.split("?")[0];
    }

    // 4. 解析所有題目與選項
    const rawItems = (publicData[1] && publicData[1][1]) || [];
    const fields = [];

    rawItems.forEach((item) => {
      if (!Array.isArray(item)) return;
      const qTitle = item[1] ? String(item[1]).trim() : "";
      const qType = item[3]; // 0:簡答, 1:段落, 2:單選, 3:下拉, 4:核取方塊, 9:日期, 10:時間
      const entryGroup = item[4];

      // 略過純標題/說明文字區塊 (qType === 6 或 8)
      if (!Array.isArray(entryGroup) || entryGroup.length === 0) return;

      entryGroup.forEach((eg) => {
        const entryIdNum = eg[0];
        if (!entryIdNum) return;

        const entryId = `entry.${entryIdNum}`;
        const rawOptions = Array.isArray(eg[1]) ? eg[1] : [];
        // 過濾掉 Google 表單「其他」選項產生的空字串
        const options = rawOptions
          .map((opt) => (Array.isArray(opt) && opt[0] !== null ? String(opt[0]).trim() : ""))
          .filter((txt) => txt !== "");

        // 預設全部為「留白 (blank)」，但若為日期題(9)可自動提示為系統日期
        const defaultMode = qType === 9 ? "auto_date" : "blank";

        fields.push({
          id: entryId,
          title: qTitle || `未命名欄位 (${entryId})`,
          qType: qType,
          options: options,
          mode: defaultMode,     // "blank" | "prefill" | "auto_date"
          value: options.length > 0 ? options[0] : "",
          showOnHome: false      // true 時會出現在主畫面方便出車前切換
        });
      });
    });

    if (fields.length === 0) {
      throw new Error("這份表單沒有解析到任何可填寫的欄位");
    }

    return {
      title,
      url: formUrl,
      fields
    };
  },

  extractCanonicalUrl(html) {
    // 優先從 og:url 或 form action 抓取標準 /d/e/.../viewform 網址
    const actionMatch = html.match(/action="(https:\/\/docs\.google\.com\/forms\/d\/e\/[^"]+\/formResponse)"/);
    if (actionMatch) {
      return actionMatch[1].replace("/formResponse", "/viewform");
    }
    const ogMatch = html.match(/property="og:url"\s+content="([^"]+)"/);
    if (ogMatch && ogMatch[1].includes("docs.google.com/forms")) {
      return ogMatch[1];
    }
    return "";
  }
};
