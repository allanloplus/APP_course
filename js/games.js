/* 八個闖關遊戲。六種玩法由 js/data-games.js 的 kind 指定：
   judge 二選一判斷、multi 複選、spot 在程式碼中找出問題行、zones 分區擺放、triage 逐張分級、boss 稽核對決 */
(function () {
  "use strict";
  var $ = AS.$, $$ = AS.$$, S = AS.S, esc = AS.esc, G, id, root, alive = 0;
  function say(l, done) { AS.bubble($("#gsay"), l, done); }
  function ok() { AS.beep("ok"); say(AS.pick(AS_GAMES.fb.ok)); }
  function no() { AS.beep("no"); say(AS.pick(AS_GAMES.fb.no)); }

  function open(n, el) {
    id = n; G = AS_GAMES[n]; root = el; alive++;
    el.innerHTML = '<section class="game g' + n + '"><div class="lhead"><a class="back" href="#home">課程地圖</a><h1><span class="pt">' + AS_LESSONS[n - 1].port + "</span>" + G.name + '</h1><a class="btn ghost" href="#ch' + n + '">回到課程</a></div><div id="gsay" class="say"></div><div id="gbody" class="gbody"></div></section>';
    $("#gbody").innerHTML = '<div class="how"><h2>怎麼玩</h2><p>' + G.how + "</p>" + (G.kind === "boss" ? '<div class="who2"><button data-p="F"><img alt="" src="assets/char/auditee-f.webp"><b>阿花</b><small>文件整理派</small></button><button data-p="M"><img alt="" src="assets/char/auditee-m.webp"><b>阿發</b><small>系統實作派</small></button></div>' : '<button class="btn red big" id="gstart">開始</button>') + (S.best[n] != null ? '<p class="note">最佳成績 ' + S.best[n] + " 分 " + AS.stars(S.stars[n] || 0) + "</p>" : "") + "</div>";
    AS.bubble($("#gsay"), G.intro);
    var run = { judge: judge, multi: multi, spot: spot, zones: zones, triage: triage, boss: boss }[G.kind];
    if (G.kind === "boss") $$(".who2 button").forEach(function (b) { b.onclick = function () { run(b.dataset.p); }; });
    else $("#gstart").onclick = function () { run(); };
  }
  function close() { alive++; }
  /* 結算：60 分一星、75 分二星、90 分三星 */
  function end(score, extra, line) {
    score = Math.max(0, Math.min(100, Math.round(score))); var st = score >= 90 ? 3 : score >= 75 ? 2 : score >= 60 ? 1 : 0;
    S.best[id] = Math.max(S.best[id] || 0, score); S.stars[id] = Math.max(S.stars[id] || 0, st); if (st) S.lesson[id] = 1; AS.save();
    AS.beep(st ? "win" : "no"); say(line || (st === 3 ? AS_GAMES.fb.perfect : st ? AS_GAMES.fb.clear : AS_GAMES.fb.fail));
    $("#gbody").innerHTML = '<div class="result ' + (st ? "win" : "") + '">' + AS.stars(st) + "<h2>" + score + " 分</h2><p>" + (st ? (id < 8 ? "第 " + id + " 關過關，下一關已解鎖。" : "八關全破！可以參加課後測驗了。") : "60 分以上過關，再試一次吧。") + '</p><div class="row">' + (st ? '<a class="btn red" href="#' + (id < 8 ? "ch" + (id + 1) : "exam") + '">' + (id < 8 ? "前往第 " + (id + 1) + " 關" : "參加課後測驗") + "</a>" : "") + '<button class="btn ' + (st ? "ghost" : "red") + '" id="re">再玩一次</button><a class="btn ghost" href="#home">課程地圖</a></div></div>' + (extra || "");
    $("#re").onclick = function () { open(id, root); }; AS.into($("#gbody"));
  }
  function why(good, t, next, label, head) {
    var d = document.createElement("div"); d.className = "why " + (good ? "good" : "wrong"); d.innerHTML = "<b>" + (head || (good ? "正確" : "不對")) + "</b><p>" + t + '</p><button class="btn red">' + (label || "下一題") + "</button>";
    d.lastChild.onclick = next; return d;
  }
  function review(h, rows) { return '<div class="rev"><h3>' + h + '</h3><ul>' + rows.map(function (r) { return '<li class="' + (r[0] ? "good" : "wrong") + '"><b>' + r[1] + "</b>　" + r[2] + "</li>"; }).join("") + "</ul></div>"; }
  function head(i, n, right) { return '<div class="meta"><span>第 ' + (i + 1) + " / " + n + " 題</span><span>" + (right || "") + '</span></div><div class="bar"><i style="width:' + (i + 1) / n * 100 + '%"></i></div>'; }

  /* 二選一：G.btn [左, 右]，items {t 標題, f [[欄位, 值]], a 0 左 1 右, x 說明} */
  function judge() {
    var Q = AS.shuffle(G.items).slice(0, G.n || G.items.length), i = 0, good = 0, log = [];
    function draw() {
      var q = Q[i];
      $("#gbody").innerHTML = '<div class="pk">' + head(i, Q.length, "答對 " + good + " 題") + "<h2>" + q.t + "</h2>" + (q.f ? "<dl>" + q.f.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + f[1] + "</dd></div>"; }).join("") + "</dl>" : "") + '<div class="row two"><button class="btn deny" data-a="0">' + G.btn[0] + '</button><button class="btn allow" data-a="1">' + G.btn[1] + "</button></div></div>";
      $$(".two button").forEach(function (b) { b.onclick = function () {
        var g = +b.dataset.a === q.a; $$(".two button").forEach(function (x) { x.disabled = true; }); g ? (good++, ok()) : no(); log.push([g, q.t, "應為「" + G.btn[q.a] + "」。" + q.x]);
        var w = why(g, "應為「" + G.btn[q.a] + "」。" + q.x, function () { ++i < Q.length ? draw() : end(good / Q.length * 100, review("題目回顧", log)); }, i === Q.length - 1 ? "看結果" : "下一題"); $(".pk").appendChild(w); AS.into(w);
      }; });
    }
    draw();
  }

  /* 複選：rounds {t, d, pool [[選項, 是否該選, 說明]]} */
  function multi() {
    var i = 0, total = 0, log = [];
    function draw() {
      var r = G.rounds[i], P = AS.shuffle(r.pool.map(function (_, k) { return k; })), need = r.pool.filter(function (p) { return p[1]; }).length;
      $("#gbody").innerHTML = '<div class="case">' + head(i, G.rounds.length, "應選 " + need + " 項") + "<h2>" + r.t + "</h2><p>" + r.d + '</p><div class="pool">' + P.map(function (k) { return '<button data-k="' + k + '" aria-pressed="false">' + r.pool[k][0] + "</button>"; }).join("") + '</div><div class="row"><button class="btn red" id="ck">送出</button></div></div>';
      $$(".pool button").forEach(function (b) { b.onclick = function () { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); AS.beep("tick"); }; });
      $("#ck").onclick = function () {
        var hit = 0, fa = 0; $$(".pool button").forEach(function (b) {
          var p = r.pool[+b.dataset.k], on = b.getAttribute("aria-pressed") === "true"; b.disabled = true; b.setAttribute("aria-pressed", "false");
          if (p[1] && on) hit++; if (!p[1] && on) fa++; if (p[1]) b.classList.add("good"); else if (on) b.classList.add("wrong");
          b.insertAdjacentHTML("beforeend", "<small>" + (p[1] ? (on ? "選對了。" : "漏掉了。") : (on ? "不該選。" : "")) + (p[1] || on ? p[2] : "") + "</small>");
        });
        var sc = Math.max(0, (hit - fa) / need), g = hit === need && !fa; total += sc; g ? ok() : no(); log.push([g, r.t, "選對 " + hit + " / " + need + " 項" + (fa ? "，多選 " + fa + " 項" : "")]);
        $("#ck").parentNode.remove(); var w = why(g, g ? "全部選對。" : "綠色是應該選的項目，紅色是多選的項目。", function () { ++i < G.rounds.length ? draw() : end(total / G.rounds.length * 100, review("回合回顧", log)); }, i === G.rounds.length - 1 ? "看結果" : "下一回合", g ? "完全正確" : "選對 " + hit + " / " + need + " 項" + (fa ? "，多選 " + fa + " 項" : ""));
        $(".case").appendChild(w); AS.into(w);
      };
    }
    draw();
  }

  /* 程式碼找碴：snips {t, lines [], bad 行號, why, fix {q, o [], a, x}} */
  function spot() {
    var i = 0, pts = 0, log = [];
    function draw() {
      var s = G.snips[i], miss = 0;
      $("#gbody").innerHTML = '<div class="case">' + head(i, G.snips.length, "找出有問題的那一行") + "<h2>" + s.t + '</h2><div class="codeb">' + s.lines.map(function (l, k) { return '<button data-k="' + k + '"><i>' + (k + 1) + "</i><code>" + esc(l) + "</code></button>"; }).join("") + "</div></div>";
      $$(".codeb button").forEach(function (b) { b.onclick = function () {
        if (+b.dataset.k !== s.bad) { miss++; b.classList.add("wrong"); b.disabled = true; no(); if (miss < 2) return; }
        $$(".codeb button").forEach(function (x) { x.disabled = true; }); $$(".codeb button")[s.bad].classList.add(miss ? "hlrow" : "good"); if (!miss) ok();
        var got = miss === 0 ? 1 : miss === 1 ? 0.5 : 0; pts += got;
        var d = document.createElement("div"); d.className = "why " + (miss < 2 ? "good" : "wrong"); d.innerHTML = "<b>第 " + (s.bad + 1) + " 行" + (miss >= 2 ? "才是問題所在" : "") + "</b><p>" + s.why + '</p><h3 style="margin-top:14px">' + s.fix.q + '</h3><div class="opts">' + AS.shuffle(s.fix.o.map(function (o, k) { return '<button data-k="' + k + '">' + esc(o) + "</button>"; })).join("") + "</div>";
        $(".case").appendChild(d); AS.into(d);
        $$(".opts button", d).forEach(function (o) { o.onclick = function () {
          var g = +o.dataset.k === s.fix.a; $$(".opts button", d).forEach(function (x) { x.disabled = true; x.classList.toggle("good", +x.dataset.k === s.fix.a); }); if (!g) o.classList.add("wrong"); g ? (pts++, ok()) : no();
          log.push([got === 1 && g, s.t, (got === 1 ? "一次找到" : got ? "第二次找到" : "沒有找到") + "，修正方式" + (g ? "正確" : "錯誤")]);
          var w = why(g, s.fix.x, function () { ++i < G.snips.length ? draw() : end(pts / (G.snips.length * 2) * 100, review("審查回顧", log)); }, i === G.snips.length - 1 ? "看結果" : "下一段程式"); $(".case").appendChild(w); AS.into(w);
        }; });
      }; });
    }
    draw();
  }

  /* 分區擺放：bins [[id, 名稱, 樣式, 說明]]，items [[名稱, 正確的 bin, 說明]] */
  function zones() {
    var place = {}, sel = null, I = AS.shuffle(G.items.map(function (_, k) { return k; }));
    function chip(k) { return '<button class="chip' + (sel === k ? " on" : "") + '" data-k="' + k + '">' + G.items[k][0] + "</button>"; }
    function draw() {
      var left = I.filter(function (k) { return place[k] == null; });
      $("#gbody").innerHTML = '<div class="task"><p class="q">' + (left.length ? "先點一張卡片，再點要放的位置。放錯可以再點一次卡片重新擺放。" : "全部放好了，按下「檢查」。") + '</p><div class="tray">' + left.map(chip).join("") + '</div></div><div class="zones z4" style="margin-top:14px">' + G.bins.map(function (b) { return '<div class="zone ' + b[2] + '" data-b="' + b[0] + '" role="button" tabindex="0"><b>' + b[1] + "</b><small>" + b[3] + "</small><span>" + I.filter(function (k) { return place[k] === b[0]; }).map(chip).join("") + "</span></div>"; }).join("") + '</div><div class="row"><button class="btn red" id="ck"' + (left.length ? " disabled" : "") + ">檢查</button></div>";
      $$(".chip").forEach(function (c) { c.onclick = function (e) { e.stopPropagation(); var k = +c.dataset.k; if (place[k] != null) { delete place[k]; sel = k; } else sel = sel === k ? null : k; AS.beep("tick"); draw(); }; });
      $$(".zone").forEach(function (z) { z.onclick = function () { if (sel == null) return; place[sel] = z.dataset.b; sel = null; AS.beep("tick"); draw(); }; z.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); z.onclick(); } }; });
      $("#ck").onclick = check;
    }
    function check() {
      var good = 0, name = {}; G.bins.forEach(function (b) { name[b[0]] = b[1]; });
      var log = G.items.map(function (it, k) { var g = place[k] === it[1]; if (g) good++; return [g, it[0], (g ? "" : "應放在「" + name[it[1]] + "」。") + it[2]]; });
      good === G.items.length ? ok() : no(); end(good / G.items.length * 100, review("擺放結果", log));
    }
    draw();
  }

  /* 逐張分級：acts [按鈕]，items {t, f [[欄位, 值]], a 正解索引, x} */
  function triage() {
    var Q = AS.shuffle(G.items), i = 0, good = 0, log = [];
    function draw() {
      var q = Q[i];
      $("#gbody").innerHTML = '<div class="pk">' + head(i, Q.length, "答對 " + good + " 題") + "<h2>" + q.t + "</h2><dl>" + q.f.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + f[1] + "</dd></div>"; }).join("") + '</dl><h3 style="margin-top:16px">' + G.ask + '</h3><div class="acts" style="margin-top:10px">' + G.acts.map(function (a, k) { return '<button data-k="' + k + '">' + a + "</button>"; }).join("") + "</div></div>";
      $$(".acts button").forEach(function (b) { b.onclick = function () {
        var g = +b.dataset.k === q.a; $$(".acts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", +x.dataset.k === q.a); }); if (!g) b.classList.add("wrong"); g ? (good++, ok()) : no(); log.push([g, q.t, "應為「" + G.acts[q.a] + "」。" + q.x]);
        var w = why(g, q.x, function () { ++i < Q.length ? draw() : end(good / Q.length * 100, review("處理回顧", log)); }, i === Q.length - 1 ? "看結果" : "下一張"); $(".pk").appendChild(w); AS.into(w);
      }; });
    }
    draw();
  }

  /* 稽核對決：qs {q 大魔王台詞, c 控制項, o [[回答, 判定 0 符合 1 觀察事項 2 不符合, 稽核敘述]], tip} 第一個選項是最佳回答 */
  var LV = ["符合", "觀察事項", "不符合"];
  function boss(p) {
    var i = 0, hp = 100, find = [], step = 100 / G.qs.length;
    function arena() { return '<div class="arena"><figure><img alt="受稽人員" src="' + AS.WHO[p].img() + '"><figcaption>' + (p === "F" ? "阿花" : "阿發") + '</figcaption></figure><div class="hp"><b>大魔王的疑慮</b><span><i style="width:' + hp + '%"></i></span><em>' + Math.round(hp) + '</em></div><figure class="dv"><img alt="大魔王稽核員" src="assets/char/devil.webp"><figcaption>大魔王</figcaption></figure></div>'; }
    $("#gbody").innerHTML = arena() + '<div class="case"><p>' + G.hello[p].t + '</p><div class="row"><button class="btn red" id="go8">迎接第一題</button></div></div>'; AS.bubble($("#gsay"), G.hello[p]); $("#go8").onclick = draw;
    function draw() {
      var q = G.qs[i]; say(q.q);
      $("#gbody").innerHTML = arena() + '<div class="case"><div class="meta"><span>第 ' + (i + 1) + " / " + G.qs.length + " 題</span><span>" + q.c + "</span></div><h2>" + q.q.t + '</h2><div class="opts">' + AS.shuffle(q.o.map(function (o, k) { return '<button data-k="' + k + '">' + o[0] + "</button>"; })).join("") + "</div></div>";
      $$(".opts button").forEach(function (b) { b.onclick = function () {
        var o = q.o[+b.dataset.k], best = +b.dataset.k === 0; $$(".opts button").forEach(function (x) { x.disabled = true; x.classList.toggle("good", +x.dataset.k === 0); }); if (!best) b.classList.add("wrong");
        find.push({ c: q.c, lv: o[1], t: o[2], best: best }); hp = Math.max(0, hp - (best ? step : o[1] === 1 ? step * 0.5 : 0));
        $(".hp i").style.width = hp + "%"; $(".hp em").textContent = Math.round(hp); $(".dv").classList.add(best ? "hurt" : "mad"); AS.beep(best ? "ok" : "no");
        var d = document.createElement("div"); d.className = "why " + (best ? "good" : "wrong"); d.innerHTML = "<b>判定：" + LV[o[1]] + "</b><p>稽核紀錄：" + o[2] + '</p><p class="tip">Allan 提醒：' + q.tip + '</p><button class="btn red">' + (i === G.qs.length - 1 ? "結束會議" : "下一題") + "</button>"; $(".case").appendChild(d); AS.into(d);
        d.lastChild.onclick = function () { ++i < G.qs.length ? draw() : fin(); };
      }; });
    }
    function fin() {
      var n = [0, 0, 0]; find.forEach(function (f) { n[f.lv]++; });
      end(100 - hp, '<div class="rev"><h3>結束會議：稽核結果</h3><ul class="cnt"><li class="l0"><b>' + n[0] + '</b>符合</li><li class="l2"><b>' + n[1] + '</b>觀察事項</li><li class="l3"><b>' + n[2] + '</b>不符合</li></ul><div class="scroll"><table class="stack"><thead><tr><th>相關要求</th><th>判定</th><th>稽核紀錄</th></tr></thead><tbody>' + find.map(function (f) { return '<tr><td data-l="要求"><b>' + f.c + '</b></td><td data-l="判定"><span class="lv l' + (f.lv === 2 ? 3 : f.lv === 1 ? 2 : 0) + '">' + LV[f.lv] + '</span></td><td data-l="紀錄">' + f.t + "</td></tr>"; }).join("") + "</tbody></table></div></div>", hp <= 10 ? G.win : hp <= 40 ? G.soso : G.lose);
    }
  }
  window.Games = { open: open, close: close };
})();
