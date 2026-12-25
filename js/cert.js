/* 通過證明書：以 canvas 繪製，可下載 PNG 或列印 */
(function () {
  "use strict";
  function load(src) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = src; }); }
  function draw(d) {
    var W = 1684, H = 1191, F = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif", c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d");
    var fonts = document.fonts && document.fonts.load ? Promise.all(["900 60px 'Noto Sans TC'", "700 30px 'Noto Sans TC'", "400 30px 'Noto Sans TC'"].map(function (f) { return document.fonts.load(f, "應用程式安全管理互動課通過證明書茲證明單位職稱成績日期編號講師顧問完成並測驗特此涵蓋開發生命週期需求與設計環境區隔資料變更上線委外供應鏈相關控制措施稽核實務" + d.name + d.co + d.dept + d.job); })).catch(function () { }) : Promise.resolve();
    return Promise.all([load(CERT_IMG["allan-full"]), load(CERT_IMG["arale-thumb"]), load(CERT_IMG["allan-smile"]), fonts]).then(function (r) {
      x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
      /* 左側深色色塊 */
      for (var row = 0; row < 25; row++) for (var k = -1; k < 5; k++) { x.fillStyle = ["#20262e", "#262d36", "#1b2026", "#2b333d"][(row * 3 + k + 4) % 4]; var bx = k * 104 + (row % 2 ? 52 : 0), bw = Math.min(100, 384 - bx); if (bw > 0) x.fillRect(bx, row * 48, bw, 44); }
      x.fillStyle = "#fff"; x.fillRect(384, 0, 8, H);
      if (r[0]) x.drawImage(r[0], -6, 330, 420, 420 * r[0].height / r[0].width);
      function t(s, px, py, font, col, al) { x.font = font + " " + F; x.fillStyle = col || "#14171c"; x.textAlign = al || "left"; x.fillText(s, px, py); }
      function fit(s, px, py, w, wt, size, col) { do { x.font = wt + " " + size + "px " + F; } while (x.measureText(s).width > w && --size > 18); x.fillStyle = col || "#14171c"; x.textAlign = "left"; x.fillText(s, px, py); }
      var L = 470; t("通過證明書", L, 190, "900 92px"); t("Certificate of Completion", L + 4, 240, "500 30px", "#5a6370");
      x.fillStyle = "#d63a1e"; x.fillRect(L, 272, 1110, 6);
      t("茲證明", L, 348, "500 32px", "#5a6370"); fit(d.name, L, 446, 700, "900", 88);
      fit([d.co, d.dept, d.job].filter(Boolean).join("　"), L, 506, 1100, "500", 34, "#39414b");
      t("完成「應用程式安全管理互動課」並通過課後測驗，特此證明。", L, 592, "700 38px");
      t("課程涵蓋：安全開發生命週期、安全需求與設計、安全程式開發、環境區隔與測試資料、", L, 652, "400 25px", "#39414b"); t("安全測試、變更管理與上線、委外開發與供應鏈、ISO/IEC 27001:2022 相關控制措施與稽核實務", L, 690, "400 25px", "#39414b");
      [["測驗成績", d.score + " 分"], ["通過日期", d.date], ["證明編號", d.no]].forEach(function (a, i) { t(a[0], L + [0, 270, 590][i], 790, "500 24px", "#5a6370"); t(a[1], L + [0, 270, 590][i], 836, "900 38px"); });
      x.fillStyle = "#c4ccd4"; x.fillRect(L, 878, 1110, 2);
      /* 講師簽名：Allan 頭像 + 文字簽名 */
      if (r[2]) { x.save(); x.beginPath(); x.arc(L + 56, 946, 54, 0, 7); x.fillStyle = "#ffc414"; x.fill(); x.clip(); x.drawImage(r[2], L + 11, 901, 90, 90 * r[2].height / r[2].width); x.restore(); }
      x.save(); x.font = "italic 700 60px Georgia,'Times New Roman',serif"; x.fillStyle = "#1c2a4a"; x.textAlign = "left"; x.fillText("Allan Lo", L + 128, 978); x.restore();
      x.fillStyle = "#14171c"; x.fillRect(L, 1010, 390, 2); t("講師　Allan Lo 顧問", L, 1050, "700 28px"); t("www.123hi.org", L, 1086, "400 22px", "#5a6370");
      if (r[1]) x.drawImage(r[1], 1330, 850, 278, 292); 
      t("本證明為課程完成證明，非 ISO/IEC 27001 驗證證書或稽核員資格證明。", L, 1140, "400 20px", "#5a6370");
      return c.toDataURL("image/png");
    });
  }
  function no() { var a = new Uint8Array(3); crypto.getRandomValues(a); var d = new Date(); return "AS" + d.getFullYear() + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + [].map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("").toUpperCase(); }
  window.Cert = { draw: draw, no: no };
})();
