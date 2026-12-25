/* 動畫場景（SVG）。對外介面 G3：mount(容器, 場景, 點選標籤的回呼)、cue(鏡頭)、spots(要顯示的標籤, 已找到的標籤)、unmount()。
   每個場景的元素用 data-on="鏡頭1 鏡頭2" 標示在哪些鏡頭出現；沒有 data-on 的元素永遠顯示。
   標籤文字與說明在 js/data-spots.js。 */
(function () {
  "use strict";
  var W = 800, H = 450, cur = null;

  /* ── 繪圖小工具 ── */
  function on(c, s) { return '<g data-on="' + c + '">' + s + "</g>"; }
  function T(x, y, s, cls, a) { return '<text x="' + x + '" y="' + y + '" class="' + (cls || "") + '" text-anchor="' + (a || "middle") + '">' + s + "</text>"; }
  function B(x, y, w, h, label, cls, sub) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" class="bx ' + (cls || "") + '"/>' +
      (label ? T(x + w / 2, y + h / 2 + (sub ? -4 : 6), label, "tb" + (/drk|red/.test(cls || "") ? " tw" : "")) : "") +
      (sub ? T(x + w / 2, y + h / 2 + 18, sub, "ts" + (/drk|red/.test(cls || "") ? " tw" : "")) : "");
  }
  function A(d, cls) { return '<path d="' + d + '" class="ar ' + (cls || "") + '" marker-end="url(#ah' + (/red/.test(cls || "") ? "r" : /grn/.test(cls || "") ? "g" : "") + ')"/>'; }
  function P(x, y, label, cls) { return '<g class="pp ' + (cls || "") + '"><circle cx="' + x + '" cy="' + y + '" r="15"/><path d="M' + (x - 24) + " " + (y + 52) + "q0-32 24-32t24 32z\"/></g>" + T(x, y + 74, label, "ts"); }
  function DB(x, y, label, cls) { return '<g class="db ' + (cls || "") + '"><path d="M' + (x - 44) + " " + (y - 30) + "v60a44 14 0 0 0 88 0v-60\"/><ellipse cx=\"" + x + '" cy="' + (y - 30) + '" rx="44" ry="14"/><path class="ln" d="M' + (x - 44) + " " + (y - 8) + "a44 14 0 0 0 88 0M" + (x - 44) + " " + (y + 12) + 'a44 14 0 0 0 88 0"/></g>' + T(x, y + 66, label, "ts"); }
  function SH(x, y, label, sub) { return '<g class="sh"><path d="M' + x + " " + (y - 22) + "l19 7v13q0 15-19 24q-19-9-19-24v-13z\"/><path class=\"ck\" d=\"M" + (x - 8) + " " + y + "l6 6l11-12\"/></g>" + (label ? T(x, y + 40, label, "ts em") : "") + (sub ? T(x, y + 57, sub, "tt") : ""); }
  function BUG(c) { return '<path class="bug ' + (c || "") + '" d="M0-13l4 7 8-3-3 8 7 4-7 4 3 8-8-3-4 7-4-7-8 3 3-8-7-4 7-4-3-8 8 3z"/>'; }
  function DOT() { return '<rect x="-8" y="-8" width="16" height="16" rx="3" class="okp"/>'; }
  function MV(shape, path, dur, begin) { return "<g>" + shape + '<animateMotion dur="' + dur + 's" begin="' + (begin || 0) + 's" repeatCount="indefinite" path="' + path + '"/></g>'; }
  function X(x, y) { return '<path class="xx" d="M' + (x - 11) + " " + (y - 11) + "l22 22M" + (x + 11) + " " + (y - 11) + 'l-22 22"/>'; }
  function HL(x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" class="hl"/>'; }
  function TAG(x, y, s, cls) { var w = s.length * 16 + 22; return '<rect x="' + (x - w / 2) + '" y="' + (y - 19) + '" width="' + w + '" height="28" rx="5" class="tag ' + (cls || "") + '"/>' + T(x, y + 1, s, "ts tw"); }
  function DOC(x, y, label, cls) { return '<g class="doc ' + (cls || "") + '"><path d="M' + x + " " + y + "h44l16 16v64h-60z\"/><path class=\"ln\" d=\"M" + (x + 44) + " " + y + "v16h16M" + (x + 10) + " " + (y + 32) + "h40M" + (x + 10) + " " + (y + 46) + "h40M" + (x + 10) + " " + (y + 60) + 'h28"/></g>' + T(x + 30, y + 100, label, "ts"); }
  function WALL(x, y, h) { var s = ""; for (var r = 0; r * 22 < h; r++) s += '<rect x="' + x + '" y="' + (y + r * 22) + '" width="26" height="19" rx="2" class="brick b' + r % 3 + '"/>'; return s; }
  function CODE(x, y, lines) { return lines.map(function (l, i) { return '<text x="' + x + '" y="' + (y + i * 24) + '" class="cd ' + (l[1] || "") + '" text-anchor="start" xml:space="preserve">' + l[0] + "</text>"; }).join(""); }

  var S = {};

  /* 1 應用程式與攻擊 */
  S.app = {
    cue: "main",
    pos: { user: [72, 100], attacker: [72, 268], fw: [243, 52], app: [430, 108], db: [668, 196], shield: [430, 330] },
    svg: P(72, 128, "一般使用者") + P(72, 296, "攻擊者", "red") +
      WALL(230, 70, 320) + T(243, 412, "防火牆", "ts") + T(243, 430, "443 允許", "tt") +
      B(340, 130, 180, 190, "", "") + T(430, 160, "網頁應用程式", "tb") + B(358, 176, 144, 34, "登入", "soft") + B(358, 218, 144, 34, "查詢訂單", "soft") + B(358, 260, 144, 34, "檔案上傳", "soft") +
      A("M110 150H226") + A("M260 190H336") + A("M524 225H616") +
      on("open fw", DB(668, 225, "資料庫", "no") + MV(DOT(), "M110 150L340 195L620 225", 3.2) + MV(BUG(), "M110 310L340 235L640 225", 3.2, 0.8) + MV(BUG(), "M110 310L340 235L640 225", 3.2, 2.2) + TAG(668, 120, "資料外洩", "red") + T(152, 240, "攻擊走的也是 443", "ts em")) +
      on("main hero", DB(668, 225, "資料庫", "ok") + MV(DOT(), "M110 150L340 195L620 225", 3.2) + MV(BUG("fade"), "M110 310L330 238", 2.4, 0.5) + X(318, 244) +
        SH(350, 356, "輸入驗證") + SH(430, 356, "存取控制") + SH(510, 356, "日誌") + TAG(668, 120, "資料安全", "grn"))
  };

  /* 2 安全開發生命週期 */
  var ST = ["需求", "設計", "開發", "測試", "上線", "維運"], SC = ["8.26", "8.27", "8.28", "8.29", "8.32", "8.8"], SK = ["req", "des", "dev", "test", "rel", "ops"];
  function sx(i) { return 28 + i * 128; }
  S.sdlc = {
    cue: "gates",
    pos: { req: [sx(0) + 52, 268], des: [sx(1) + 52, 268], dev: [sx(2) + 52, 268], test: [sx(3) + 52, 268], rel: [sx(4) + 52, 268], ops: [sx(5) + 52, 268] },
    svg: T(400, 40, "安全開發生命週期（8.25）", "th") +
      ST.map(function (n, i) { return B(sx(i), 170, 104, 70, n, "drk") + (i < 5 ? A("M" + (sx(i) + 106) + " 205h18") : ""); }).join("") +
      on("gates cost " + SK.join(" "), ST.map(function (n, i) { return SH(sx(i) + 52, 110, "", "") + T(sx(i) + 52, 78, SC[i], "ts em"); }).join("")) +
      SK.map(function (k, i) { return on(k, HL(sx(i) - 6, 164, 116, 82)); }).join("") +
      on("none", MV(BUG(), "M80 290H720", 5) + T(400, 110, "每一關都沒有人檢查", "tb") + TAG(690, 340, "上線後才發現", "red") + T(400, 400, "弱點跟著程式一路走到正式環境", "ts")) +
      on("gates", MV(BUG("fade"), "M80 290H200", 2.6) + X(212, 290) + T(400, 340, "越早攔下，修正越便宜", "tb") + T(400, 400, "每個階段都有對應的安全活動與證據", "ts")) +
      on("cost", [14, 24, 40, 64, 96, 140].map(function (h, i) { return '<rect x="' + (sx(i) + 22) + '" y="' + (420 - h) + '" width="60" height="' + h + '" class="cbar' + (i > 3 ? " hot" : "") + '"/>'; }).join("") + T(40, 272, "修正成本", "ts em", "start"))
  };

  /* 3 程式碼 */
  S.code = {
    cue: "bad",
    pos: { editor: [200, 62], input: [620, 62], db: [668, 300], secret: [400, 216], lib: [430, 226], repo: [620, 62] },
    svg: '<rect x="30" y="50" width="460" height="360" rx="10" class="ed"/><circle cx="52" cy="70" r="6" class="d1"/><circle cx="72" cy="70" r="6" class="d2"/><circle cx="92" cy="70" r="6" class="d3"/>' +
      on("bad", T(260, 76, "order.js", "cdh") + '<rect x="40" y="170" width="440" height="56" class="lnb"/>' + CODE(52, 120, [["function findOrder(input) {"], ["  // 把使用者輸入直接接進 SQL"], ['  var sql = "SELECT * FROM orders', "r"], ['    WHERE id = \'" + input + "\'";', "r"], ["  return db.query(sql);"], ["}"]]) +
        B(540, 90, 230, 60, "輸入：' OR '1'='1", "no") + A("M655 152V236", "red") + MV(BUG(), "M655 150L655 250", 1.8) + DB(655, 300, "訂單資料庫", "no") + TAG(655, 400, "整張表被撈走", "red")) +
      on("good", T(260, 76, "order.js", "cdh") + '<rect x="40" y="170" width="440" height="80" class="lng"/>' + CODE(52, 120, [["function findOrder(input) {"], ["  // 參數化查詢：輸入只會被當成資料"], ['  var stmt = db.prepare(', "g"], ['    "SELECT * FROM orders WHERE id = ?");', "g"], ["  return stmt.run([input]);", "g"], ["}"]]) +
        B(540, 90, 230, 60, "輸入：' OR '1'='1", "no") + A("M655 152V236") + X(655, 196) + DB(655, 300, "訂單資料庫", "ok") + TAG(655, 400, "查無此訂單", "grn")) +
      on("secret", T(260, 76, "config.js", "cdh") + '<rect x="40" y="170" width="440" height="32" class="lnb"/>' + CODE(52, 120, [["// 資料庫連線設定"], ['var host = "db.internal";'], ['var user = "admin";'], ['var password = "Summer2026!";', "r"], [""], ["// 金鑰應放在保管系統，執行時才讀取"], ['var key = vault.read("db/password");', "g"]]) +
        B(540, 90, 230, 60, "原始碼庫", "drk") + P(590, 210, "開發") + P(655, 210, "委外") + P(720, 210, "離職未停權", "red") + T(655, 330, "看得到程式的人", "tb") + T(655, 356, "都看得到這組密碼", "tb")) +
      on("lib", T(260, 76, "相依元件", "cdh") + CODE(52, 120, [["我們的系統"], ["├─ 網頁框架 5.2"], ["│   └─ 範本引擎 2.1"], ["├─ 報表元件 3.4"], ["│   └─ 日誌元件 1.9   ← 已知重大弱點", "r"], ["└─ 加密函式庫 4.0"]]) +
        B(540, 90, 230, 60, "軟體組成清單", "drk", "SBOM") + T(655, 200, "自己寫的只占一小部分", "ts") + T(655, 226, "其餘都是別人的程式", "ts") + TAG(655, 300, "弱點通報", "red") + A("M655 316V372", "red") + T(655, 400, "查清單，十分鐘知道有沒有中", "ts em")) +
      on("review", T(260, 76, "合併請求", "cdh") + CODE(52, 120, [["#128 新增訂單查詢功能"], [""], ["✓ 自動檢查：靜態掃描通過", "g"], ["✓ 自動檢查：元件掃描通過", "g"], ["✓ 審查人：資深工程師（非作者）", "g"], [""], ["→ 可以合併到主線"]]) +
        P(600, 130, "作者") + P(710, 130, "審查人") + A("M624 150H684", "grn") + T(655, 280, "寫的人不能自己核准", "tb") + T(655, 306, "審查紀錄就是證據", "ts"))
  };

  /* 4 環境區隔 */
  S.env = {
    cue: "split",
    pos: { dev: [140, 92], test: [400, 92], prod: [660, 92], wall: [270, 200], mask: [530, 360], pipe: [400, 400] },
    svg: B(30, 90, 220, 230, "", "") + T(140, 122, "開發環境", "tb") + P(100, 170, "開發人員") + T(190, 200, "{ }", "th") +
      B(290, 90, 220, 230, "", "") + T(400, 122, "測試環境", "tb") + DB(400, 220, "測試資料") +
      B(550, 90, 220, 230, "", "") + T(660, 122, "正式環境", "tb") + DB(660, 220, "正式資料") +
      on("mixed", A("M124 196C200 20 600 20 640 180", "red") + T(400, 44, "開發人員直接登入正式機修改", "ts em") + A("M612 240H452", "red") + T(532, 268, "複製真實個資", "ts em") + MV(BUG(), "M612 240L452 240", 2.4) + TAG(400, 372, "誰改了什麼，沒有人說得清楚", "red")) +
      on("split mask", '<rect x="262" y="70" width="16" height="270" class="wl"/><rect x="522" y="70" width="16" height="270" class="wl"/>' + T(400, 36, "帳號、網路、資料都分開", "tb")) +
      on("split", A("M140 344V386H660V344", "grn") + MV(DOT(), "M140 344L140 386L660 386L660 344", 4) + T(400, 412, "只能經由部署管線，帶著核准紀錄往前走", "ts") + TAG(660, 340, "僅維運人員可登入", "grn")) +
      on("mask", A("M612 356H452", "grn") + B(476, 372, 112, 40, "遮蔽", "red") + T(700, 362, "王小明", "ts") + T(700, 386, "A123456789", "ts") + T(352, 362, "王○○", "ts em") + T(352, 386, "A1******89", "ts em"))
  };

  /* 5 安全測試 */
  var TS = [["sast", 110, "靜態掃描", "SAST", "讀原始碼"], ["sca", 270, "元件掃描", "SCA", "查第三方元件"], ["dast", 430, "動態掃描", "DAST", "打執行中的系統"], ["pen", 590, "滲透測試", "人工", "模擬攻擊者"]];
  S.test = {
    cue: "all",
    pos: { sast: [110, 102], sca: [270, 102], dast: [430, 102], pen: [590, 102], gate: [640, 250] },
    svg: TS.map(function (t) { return B(t[1] - 66, 96, 132, 76, t[2], "", t[3]) + '<path class="ar dash" d="M' + t[1] + ' 174v58"/>' + on(t[0], HL(t[1] - 72, 90, 144, 88) + T(t[1], 56, t[4], "ts em")); }).join("") +
      B(40, 250, 110, 60, "程式碼", "drk") + A("M152 280h46") + B(200, 250, 110, 60, "建置", "drk") + A("M312 280h46") + B(360, 250, 140, 60, "測試環境", "drk") + A("M502 280h100") + B(690, 250, 90, 60, "正式", "drk") +
      on("all sast sca dast pen", '<rect x="632" y="236" width="16" height="88" class="wl"/>' + T(640, 350, "上線閘門", "ts") + T(400, 400, "四種方法看的東西不一樣，不能互相取代", "ts")) +
      on("gate", '<rect x="632" y="236" width="16" height="88" class="wl hot"/>' + X(640, 280) + MV(BUG("fade"), "M520 280H610", 2) + TAG(400, 372, "高風險 2 項未修補，不放行", "red") + T(400, 414, "除非有核准的風險接受與期限", "ts")) +
      on("pass", '<rect x="632" y="200" width="16" height="30" class="wl ok"/>' + A("M604 280h82", "grn") + MV(DOT(), "M520 280H720", 2.4) + TAG(400, 372, "高風險 0 項，報告已簽核，放行", "grn"))
  };

  /* 6 變更與上線 */
  var RL = [["req", "申請"], ["risk", "評估"], ["appr", "核准"], ["deploy", "部署"], ["verify", "驗證"]];
  function rx(i) { return 40 + i * 150; }
  S.release = {
    cue: "flow",
    pos: { req: [rx(0) + 60, 266], risk: [rx(1) + 60, 266], appr: [rx(2) + 60, 266], deploy: [rx(3) + 60, 266], verify: [rx(4) + 60, 266], back: [400, 358] },
    svg: T(400, 40, "變更管理（8.32）", "th") + RL.map(function (r, i) { return B(rx(i), 170, 120, 64, r[1], "drk") + (i < 4 ? A("M" + (rx(i) + 122) + " 202h24") : ""); }).join("") +
      on("flow", MV(DOT(), "M100 150H700", 5) + T(400, 300, "每一步都留下紀錄：誰申請、誰核准、誰執行、結果如何", "ts") + B(300, 356, 200, 50, "回復計畫", "soft")) +
      on("sod", P(100, 76, "申請人") + P(400, 76, "核准人") + P(550, 76, "部署人員") + T(400, 330, "申請、核准、部署，至少要有兩雙眼睛", "tb") + T(400, 370, "人力不足時，以主管事後覆核作為補償措施", "ts")) +
      on("skip", P(100, 76, "開發人員", "red") + A("M124 96C300 60 500 60 600 164", "red") + MV(BUG(), "M124 96C300 60 500 60 600 164", 2.6) + X(250, 202) + X(400, 202) + TAG(400, 310, "沒有單、沒有核准、沒有測試", "red") + T(400, 356, "出了事，連改了什麼都查不到", "ts")) +
      on("rollback", HL(rx(4) - 6, 164, 132, 76) + X(rx(4) + 60, 140) + A("M700 238V370H550", "red") + B(300, 345, 246, 50, "回復到前一版", "red") + A("M298 370H100V238", "grn") + T(400, 318, "驗證失敗，依計畫回復", "tb")) +
      on("emerg", A("M100 238V330H550V238", "red") + TAG(325, 330, "緊急變更：主管口頭核准", "red") + B(560, 345, 200, 50, "事後補單與檢討", "soft") + A("M700 238V342") + T(400, 420, "緊急不是免程序，是另一條有期限的程序", "ts"))
  };

  /* 7 委外與供應鏈 */
  S.supply = {
    cue: "main",
    pos: { vendor: [110, 122], contract: [300, 152], oss: [690, 62], sbom: [736, 232], accept: [340, 250], us: [470, 150] },
    svg: B(380, 170, 180, 130, "", "") + T(470, 200, "我們的系統", "tb") + B(396, 216, 148, 30, "自行開發", "soft") + B(396, 254, 148, 30, "委外開發", "soft") +
      B(40, 190, 140, 90, "委外廠商", "drk") + A("M182 235H376") +
      B(620, 80, 140, 70, "開源元件", "drk") + A("M690 152C690 200 620 220 564 226") +
      B(620, 320, 140, 70, "雲端服務", "drk") + A("M690 318C690 280 620 262 564 256") +
      on("main", T(400, 44, "系統的安全，取決於最弱的那一個來源", "tb") + T(400, 420, "責任可以委外，當責不能委外", "ts em")) +
      on("vendor", HL(34, 184, 152, 102) + DOC(220, 110, "合約") + T(250, 90, "安全要求、驗收、稽核權", "ts em") + T(280, 420, "先寫進合約，後面才有依據", "ts")) +
      on("accept", '<rect x="332" y="180" width="16" height="110" class="wl"/>' + T(340, 320, "驗收閘門", "ts") + MV(DOT(), "M190 235H320", 2.4) + T(250, 372, "掃描報告、測試證據、原始碼交付", "ts em") + T(250, 400, "驗收通過才付款、才上線", "ts")) +
      on("oss", HL(614, 74, 152, 82) + B(600, 200, 180, 40, "日誌元件 1.9", "no") + TAG(690, 270, "已知重大弱點", "red") + T(400, 420, "免費的元件，維護責任在使用的人身上", "ts")) +
      on("sbom", DOC(660, 190, "元件清單") + T(400, 60, "用了哪些元件、哪個版本、誰負責更新", "tb") + T(400, 420, "有清單，弱點通報時才知道要查哪裡", "ts")) +
      on("backdoor", HL(34, 184, 152, 102) + MV(BUG(), "M182 235L420 235", 2.2) + TAG(280, 150, "廠商留下的維護帳號", "red") + T(280, 360, "合約結束，帳號還在", "tb") + T(280, 390, "密碼三年沒有換過", "ts"))
  };

  /* 8 稽核與證據鏈 */
  var CH = [["policy", "政策", "說要做什麼"], ["proc", "程序", "說怎麼做"], ["rec", "紀錄", "證明做過"], ["sys", "系統實況", "現在的樣子"]];
  function cx(i) { return 80 + i * 180; }
  S.audit = {
    cue: "chain",
    pos: { policy: [cx(0) + 30, 110], proc: [cx(1) + 30, 110], rec: [cx(2) + 30, 110], sys: [cx(3) + 30, 110], sample: [400, 300] },
    svg: T(400, 44, "稽核員看的是證據鏈", "th") + CH.map(function (c, i) { return DOC(cx(i), 130, c[1]) + T(cx(i) + 30, 252, c[2], "tt"); }).join("") +
      on("chain trace sample", [0, 1, 2].map(function (i) { return A("M" + (cx(i) + 66) + " 176h108", "grn"); }).join("")) +
      on("chain", T(400, 320, "四份東西說的是同一件事，才算符合", "tb") + T(400, 360, "寫了要做、做了要留紀錄、紀錄要對得上系統", "ts")) +
      on("gap", A("M" + (cx(0) + 66) + " 176h108", "grn") + '<path class="ar red dash" d="M' + (cx(1) + 66) + " 176h108\"/>" + X(cx(1) + 120, 176) + A("M" + (cx(2) + 66) + " 176h108", "grn") + TAG(400, 320, "程序寫每次上線都要掃描，抽到三筆沒有報告", "red") + T(400, 366, "寫了沒做，就是不符合", "tb")) +
      on("sample", [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<rect x="' + (120 + i * 72) + '" y="296" width="56" height="40" rx="4" class="bx ' + (i === 1 || i === 4 || i === 6 ? "no" : "soft") + '"/>' + T(148 + i * 72, 322, "CR-" + (31 + i), "tt"); }).join("") + T(400, 380, "稽核員自己抽，不是受稽方挑給他看", "tb")) +
      on("trace", A("M" + (cx(3) + 30) + " 276V330H" + (cx(0) + 30) + "V282", "red") + T(400, 356, "從正式環境的版本，倒著追回變更單、測試報告、需求", "tb") + T(400, 396, "任何一段接不上，就是缺口", "ts"))
  };

  var DEFS = '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#14171c"/></marker><marker id="ahr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#d63a1e"/></marker><marker id="ahg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#14703a"/></marker></defs>';

  /* 寬螢幕：整張圖縮放到容器內。窄螢幕（手機、窄的嵌入框）：以高度為準，左右可滑動，文字才看得清楚。 */
  function fit() {
    if (!cur) return; var el = cur.el, r = el.getBoundingClientRect(), pan = r.width < 560 && !el.closest(".hero") && r.height * W / H > r.width * 1.25, w, h;
    if (pan) { h = r.height; w = h * W / H; } else { w = Math.min(r.width, r.height * W / H); h = w * H / W; }
    el.classList.toggle("pan", pan);
    cur.box.style.cssText = "width:" + w + "px;height:" + h + "px;left:" + (pan ? 0 : (r.width - w) / 2) + "px;top:" + (r.height - h) / 2 + "px";
    if (pan && !cur.panned) { cur.panned = 1; el.scrollLeft = (w - r.width) / 2; }
  }
  function mount(el, name, hot) {
    unmount(); var sc = S[name] || S.app; if (!S[name]) name = "app";
    el.innerHTML = '<div class="svb"><svg class="sv" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="動畫示意圖">' + DEFS + sc.svg + '</svg><div class="spots"></div></div>';
    cur = { el: el, name: name, sc: sc, hot: hot, box: el.firstChild, svg: el.querySelector("svg"), sp: el.querySelector(".spots"), controls: {} };
    cur.sp.onclick = function (e) { var b = e.target.closest(".spot"); if (b && cur && cur.hot) cur.hot(b.dataset.id); };
    if (window.ResizeObserver) { cur.ro = new ResizeObserver(fit); cur.ro.observe(el); } fit(); cue(sc.cue);
  }
  function cue(c) {
    if (!cur) return; var all = {}; [].forEach.call(cur.svg.querySelectorAll("[data-on]"), function (g) { g.dataset.on.split(" ").forEach(function (k) { all[k] = 1; }); });
    if (!all[c]) c = cur.sc.cue; cur.svg.setAttribute("data-cue", c);
    [].forEach.call(cur.svg.querySelectorAll("[data-on]"), function (g) { var show = g.dataset.on.split(" ").indexOf(c) >= 0; g.style.display = show ? "" : "none"; });
    try { cur.svg.setCurrentTime(0); } catch (e) { }
  }
  function spots(ids, hit) {
    if (!cur) return; var names = (window.AS_SPOTS || {})[cur.name] || {};
    cur.sp.innerHTML = (ids || []).filter(function (id) { return cur.sc.pos[id] && names[id]; }).map(function (id) { var p = cur.sc.pos[id]; return '<button class="spot' + (id === hit ? " hit" : "") + '" data-id="' + id + '" style="left:' + p[0] / W * 100 + "%;top:" + p[1] / H * 100 + '%">' + names[id][0] + "<i></i></button>"; }).join("");
  }
  function unmount() { if (cur) { if (cur.ro) cur.ro.disconnect(); cur.el.classList.remove("pan"); cur.el.innerHTML = ""; cur = null; } }
  window.G3 = { mount: mount, cue: cue, spots: spots, unmount: unmount, current: function () { return cur; } };
})();
