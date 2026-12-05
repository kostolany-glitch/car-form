const DEFAULT_CONFIG = {
  gasUrl: "",
  rules: {
    blankKeywords: ["公里", "里程", "油量", "備註"],
    bindings: {
      date: ["日期"],
      driver: ["駕駛", "王弘仁"],
      vehicleType: ["車種", "口腔車", "子抹車", "糖尿車", "視力車"],
      plate: ["車號", "210-BX", "AAD-075"],
      tireAge: ["胎齡", "6年以下"]
    },
    fixedRules: [
      { keywords: ["正常"], value: "正常" },
      { keywords: ["異常檢修", "若無則填無"], value: "無" }
    ]
  },
  options: {
    driver: ["王弘仁", "林俊錄", "姚智評", "洪英竣", "連俊雄"],
    vehicleType: ["口腔車", "子抹車", "糖尿車", "視力車"],
    plate: ["210-BX", "AAD-075", "AAS-9271", "AKP-9382", "KEC-0151", "KEC-0680", "KEC-0887", "099-WD", "417-WB", "850-WB", "WH-693", "WZ-163", "KEA-3359"],
    tireAge: ["6年以下", "6以上-未滿10年", "10年以上"]
  },
  forms: {
    formA: {
      title: "📋 表單 A：行車前檢查表單",
      url: "https://docs.google.com/forms/d/e/1FAIpQLSePFs7lsUHVfwcqPcShWrtn6rYnOG5AB8YhwuBIfDdTCgpUnw/viewform",
      fields: [
        { id: "entry.1887778241", title: "檢查日期", mode: "bind:date", value: "" },
        { id: "entry.641342452", title: "車種", mode: "bind:vehicleType", value: "" },
        { id: "entry.401210827", title: "駕駛", mode: "bind:driver", value: "" },
        { id: "entry.949050452", title: "車號", mode: "bind:plate", value: "" },
        { id: "entry.1095205939", title: "引擎潤滑(機)油量是否在指示位置內", mode: "fixed", value: "正常" },
        { id: "entry.1309884822", title: "水箱(副水箱是否在指示位置內)", mode: "fixed", value: "正常" },
        { id: "entry.1481270322", title: "燃油箱油量是否適量", mode: "fixed", value: "正常" },
        { id: "entry.1229209845", title: "動力方向機油量是否在指示位置內", mode: "fixed", value: "正常" },
        { id: "entry.441483594", title: "剎車油油量是否在指示位置", mode: "fixed", value: "正常" },
        { id: "entry.1636306724", title: "風扇皮帶無過度磨損或糜爛", mode: "fixed", value: "正常" },
        { id: "entry.1220251555", title: "電瓶水量是否在指示位置", mode: "fixed", value: "正常" },
        { id: "entry.2082982169", title: "電瓶椿頭與電源線接頭是否鬆動", mode: "fixed", value: "正常" },
        { id: "entry.85582763", title: "全車電系(各燈具應正常、光亮)", mode: "fixed", value: "正常" },
        { id: "entry.341972486", title: "全車電系(儀表指示應正常)", mode: "fixed", value: "正常" },
        { id: "entry.1004707783", title: "胎壓(依各車輛使用手冊之標準)", mode: "fixed", value: "正常" },
        { id: "entry.1521731376", title: "輪胎胎面(依各車輛使用手冊之標準)", mode: "fixed", value: "正常" },
        { id: "entry.1597107224", title: "鋼圈本體(無變形或損壞)", mode: "fixed", value: "正常" },
        { id: "entry.737701876", title: "胎紋深度是否低於1.6mm", mode: "fixed", value: "正常" },
        { id: "entry.1276302314", title: "車內安全帶應完整無破損", mode: "fixed", value: "正常" },
        { id: "entry.647807228", title: "後照鏡應清晰，角度適當", mode: "fixed", value: "正常" },
        { id: "entry.357703953", title: "雨刷無變形損壞，動作正常", mode: "fixed", value: "正常" },
        { id: "entry.143018491", title: "車室空間整齊清潔，無異味", mode: "fixed", value: "正常" },
        { id: "entry.277191123", title: "異常檢修(若無則填無)", mode: "fixed", value: "無" },
        { id: "entry.68838182", title: "胎齡(該車輪胎製造年份)", mode: "bind:tireAge", value: "" },
        { id: "entry.607622772", title: "引擎運轉發動後無異聲", mode: "fixed", value: "正常" },
        { id: "entry.391794842", title: "儀表板警示燈亮與否", mode: "fixed", value: "正常" },
        { id: "entry.753675852", title: "加速踏板應順暢、無卡住", mode: "fixed", value: "正常" },
        { id: "entry.402872460", title: "腳煞車性能良好", mode: "fixed", value: "正常" },
        { id: "entry.1170255993", title: "手煞車性能良好", mode: "fixed", value: "正常" },
        { id: "entry.2060485330", title: "離合器作用正常，無異聲", mode: "fixed", value: "正常" },
        { id: "entry.783059255", title: "車輛於每日出車前進行消毒(上午時段)", mode: "fixed", value: "正常" },
        { id: "entry.656674335", title: "車輛於每日出車前進行消毒(下午時段)", mode: "fixed", value: "正常" },
        { id: "entry.1230075012", title: "異常檢修(若無則填無)", mode: "fixed", value: "無" }
      ]
    },
    formB: { title: "⛽ 表單 B：待設定", url: "", fields: [] },
    formC: { title: "📝 表單 C：待設定", url: "", fields: [] },
    formD: { title: "📂 表單 D：待設定", url: "", fields: [] }
  }
};
