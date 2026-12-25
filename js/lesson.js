/* 課程播放器：動畫／板書舞台 + 對話 + 隨堂互動 */
(function () {
  "use strict";
  var $ = AS.$, S = AS.S, esc = AS.esc, L, i, playing, scene, locked, root, bcast = null;

  function open(id, el) {
    L = AS_LESSONS[id - 1]; root = el; scene = null; playing = false; locked = false;
    i = Math.min(S.step[id] || 0, L.steps.length - 1); if (S.lesson[id]) i = 0;
    el.innerHTML = '<section class="lesson"><div class="lhead"><a class="back" href="#home">課程地圖</a><h1><span class="pt">' + L.port + "</span>第 " + id + " 關　" + L.title + '</h1><button class="btn ghost" id="listBtn" aria-expanded="false">逐字稿</button></div>' +
      '<div class="stage" id="stage"><div class="v3" id="v3"></div><div class="board" id="board" hidden></div><div class="info" id="info" hidden></div><button class="cover" id="cover"><img alt="" src="assets/char/allan-full.webp"><span><b>' + L.title + "</b><small>" + L.sub + '</small><em>本章目標</em><i>' + L.goal.join("</i><i>") + '</i><u>' + (i ? "從上次的進度繼續" : "開始上課") + "</u></span></button></div>" +
      '<div class="talk" id="talk"><div class="talker" data-w="A" id="ta"><img alt="Allan 講師" src="assets/char/allan-smile.webp"></div><div class="said" aria-live="polite"><b id="who"></b><p id="txt">按下畫面上的「開始上課」，就會播放語音與動畫。</p></div><div class="talker" data-w="R" id="tr"><img alt="阿拉蕾 助教" src="assets/char/arale-happy.webp"></div></div>' +
      '<div class="ctl"><button id="prev" class="ic" aria-label="上一句">◀</button><button id="play" class="btn red">播放</button><button id="next" class="ic" aria-label="下一句">▶</button><input id="seek" type="range" min="0" max="' + (L.steps.length - 1) + '" value="' + i + '" aria-label="進度"><output id="pos"></output><label class="sel">語速<select id="rate">' + [0.8, 1, 1.25, 1.5].map(function (r) { return '<option value="' + r + '"' + (r === S.rate ? " selected" : "") + ">" + r + "×</option>"; }).join("") + '</select></label><button id="mute" class="btn ghost">' + (S.mute ? "開啟語音" : "靜音") + "</button></div>" +
      '<ol class="script" id="script" hidden></ol></section>';
    $("#script").innerHTML = L.steps.map(function (s, k) { return '<li><button data-k="' + k + '"><b>' + AS.WHO[s.w].n.split(" ")[0] + "</b>" + esc(s.t) + "</button></li>"; }).join("");
    $("#script").onclick = function (e) { var b = e.target.closest("button"); if (b) { start(); go(+b.dataset.k); } };
    $("#listBtn").onclick = function () { var s = $("#script"); s.hidden = !s.hidden; this.setAttribute("aria-expanded", !s.hidden); };
    $("#cover").onclick = start0; $("#play").onclick = function () { if (!$("#cover").hidden) start0(); else playing ? pause() : resume(); };
    $("#prev").onclick = function () { start(); go(Math.max(0, i - 1)); }; $("#next").onclick = function () { start(); if (i < L.steps.length - 1) go(i + 1); else finish(); };
    $("#seek").oninput = function () { start(); go(+this.value); };
    $("#rate").onchange = function () { S.rate = +this.value; AS.audio.playbackRate = S.rate; AS.save(); };
    $("#mute").onclick = function () { S.mute = !S.mute; AS.save(); this.textContent = S.mute ? "開啟語音" : "靜音"; if (playing && !locked) go(i); };
    /* 封面後方先擺好第一個場景 */
    for (var k = i; k >= 0; k--) if (L.steps[k].s) { show(L.steps[k]); break; }
    pos();
  }
  function start() { $("#cover").hidden = true; playing = true; label(); }
  function start0() { start(); go(i); }
  function label() { $("#play").textContent = playing ? "暫停" : "播放"; }
  function pause() { playing = false; AS.stop(); label(); }
  function resume() { playing = true; label(); if (!locked) go(i); }
  function pos() { $("#seek").value = i; $("#pos").textContent = (i + 1) + " / " + L.steps.length; AS.$$("#script button").forEach(function (b, k) { b.classList.toggle("on", k === i); }); }

  function mountScene(n) {
    if (scene === n && $("#v3").firstChild) return; scene = n; G3.mount($("#v3"), n, hot);
  }
  function hot(id) {
    var s = L.steps[i];
    if (s.find && locked) { answer(id === s.find.id, s.find.x, id === s.find.id ? null : "這是「" + AS_SPOTS[scene][id][0] + "」，再找找看。"); return; }
    var p = AS_SPOTS[scene][id]; if (!p) return;
    var el = $("#info"); el.hidden = false;
    el.innerHTML = "<b>" + p[0] + "</b><p>" + p[1] + "</p><small>相關控制項：" + p[2] + '</small><button class="x" aria-label="關閉">×</button>'; el.querySelector(".x").onclick = function () { el.hidden = true; };
  }
  function show(s) {
    var b = $("#board"), v = $("#v3");
    if (s.b) { b.hidden = false; v.classList.add("off"); b.innerHTML = '<div class="bin">' + s.b + "</div>"; b.scrollTop = 0; }
    else if (s.s) { b.hidden = true; b.innerHTML = ""; v.classList.remove("off"); mountScene(s.s[0]); G3.cue(s.s[1]); G3.spots(s.sp || []); }
  }
  /* 跳到某一步時，還原該步應有的舞台 */
  function stageOf(k) { for (; k >= 0; k--) if (L.steps[k].b || L.steps[k].s) return L.steps[k]; return {}; }

  function go(k) {
    i = k; locked = false; var s = L.steps[i], st = stageOf(i); S.step[L.id] = i; AS.save();
    $("#info").hidden = true; var q = $("#qbox"); if (q) q.remove();
    show(st); pos(); face(s);
    if (s.ask || s.find) { locked = true; ask(s); }
    if (playing) AS.say(s, function () { if (!locked && playing) setTimeout(function () { if (playing && L.steps[i] === s && !locked) i < L.steps.length - 1 ? go(i + 1) : finish(); }, 350); }, L.steps[i + 1]);
  }
  function face(s) {
    var guest = s.w === "D", ta = $("#ta");
    $("#talk").className = "talk w" + s.w; ta.dataset.w = guest ? "D" : "A";
    if (guest || s.w === "A") ta.firstChild.src = AS.WHO[s.w].img(s.m); else if (ta.firstChild.src.indexOf("devil") > 0) ta.firstChild.src = AS.WHO.A.img("smile");
    if (s.w === "R") $("#tr").firstChild.src = AS.WHO.R.img(s.m);
    $("#who").textContent = AS.WHO[s.w].n; $("#txt").textContent = s.t;
  }
  function ask(s) {
    var box = document.createElement("div"); box.id = "qbox"; box.className = "qbox" + (s.find ? " find" : "");
    if (s.find) box.innerHTML = "<p>在畫面上點選正確的標籤</p>";
    else {
      box.innerHTML = "<h3>" + esc(s.t) + "</h3>" + AS.shuffle(s.ask.o.map(function (o, k) { return '<button data-k="' + k + '">' + esc(o) + "</button>"; })).join("");
      box.onclick = function (e) { var b = e.target.closest("button[data-k]"); if (!b || !locked) return; var ok = +b.dataset.k === s.ask.a; b.classList.add(ok ? "good" : "wrong"); b.disabled = true; answer(ok, s.ask.x, ok ? null : "再想想看，換一個答案。"); };
    }
    $("#stage").appendChild(box);
  }
  function answer(ok, x, retry) {
    AS.beep(ok ? "ok" : "no"); var box = $("#qbox");
    if (!ok) { var r = box.querySelector(".retry") || box.appendChild(document.createElement("p")); r.className = "retry"; r.textContent = retry; $("#tr").firstChild.src = AS.WHO.R.img("sad"); return; }
    locked = false; AS.$$("button", box).forEach(function (b) { b.disabled = true; });
    if (L.steps[i].find) G3.spots(L.steps[i].sp, L.steps[i].find.id);
    face({ w: x.w, t: x.t, m: "wink" });
    var d = document.createElement("div"); d.className = "exp"; d.innerHTML = "<p>" + esc(x.t) + '</p><button class="btn red">繼續</button>'; box.appendChild(d); box.scrollTop = 9999;
    var cur = i, nx = function () { if (i === cur) i < L.steps.length - 1 ? go(i + 1) : finish(); }; d.lastChild.onclick = nx; d.lastChild.focus({ preventScroll: true });
    playing = true; label(); AS.say(x, function () { setTimeout(function () { if (playing && i === cur) nx(); }, 600); });
  }
  function finish() {
    playing = false; AS.stop(); label(); S.lesson[L.id] = 1; S.step[L.id] = 0; AS.save(); AS.beep("win");
    var o = document.createElement("div"); o.className = "qbox done"; o.id = "qbox";
    o.innerHTML = "<h3>第 " + L.id + " 關課程完成</h3><p>接著挑戰「" + AS_GAMES[L.id].name + '」，拿到一顆星以上就能解鎖下一關。</p><a class="btn red" href="#game' + L.id + '">開始闖關</a><button class="btn ghost" id="again">重看一次</button>';
    var old = $("#qbox"); if (old) old.remove(); $("#stage").appendChild(o); $("#again").onclick = function () { start(); go(0); };
  }
  window.Lesson = { open: open };
})();
