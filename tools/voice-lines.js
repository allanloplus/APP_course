/* 列出課程中所有會念出來的台詞：node tools/voice-lines.js → JSON [[檔名, 角色, 台詞], ...] */
var path = require("path"), root = path.join(__dirname, "..", "js");
global.window = global;
var VoiceKey = require(path.join(root, "voice-key.js"));
["data-lessons", "data-games", "data-drills", "data-findings"].forEach(function (f) { require(path.join(root, f + ".js")); });
var seen = {}, out = [];
(function walk(o) {
  if (Array.isArray(o)) return o.forEach(walk);
  if (!o || typeof o !== "object") return;
  if (typeof o.w === "string" && typeof o.t === "string" && /^[ARDFM]$/.test(o.w)) {
    var k = VoiceKey.key(o.w, o.t);
    if (!seen[k]) { seen[k] = 1; out.push([k, o.w, o.t]); }
  }
  Object.keys(o).forEach(function (x) { walk(o[x]); });
})([global.AS_LESSONS, global.AS_GAMES, global.AS_DRILLS, global.AS_TALKS]);
console.log(JSON.stringify(out));
