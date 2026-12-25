#!/usr/bin/env python3
"""產生課程旁白語音（edge-tts，zh-TW）。

用法：pip install edge-tts && python3 tools/gen_voice.py
- 只合成還沒有的句子；台詞改了檔名會變，舊檔會被清掉。
- 產生 audio/<檔名>.mp3 與 audio/manifest.js（window.AS_AUDIO）。
- audio/allan/ 是講師本人聲音，這支工具不會動它。
"""
import asyncio, json, os, subprocess, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio")
# 角色 → (語音, 語速, 音高)
VOICE = {
    "A": ("zh-TW-YunJheNeural", "+0%", "+0Hz"),      # Allan
    "R": ("zh-TW-HsiaoYuNeural", "+8%", "+30Hz"),     # 阿拉蕾
    "D": ("zh-TW-YunJheNeural", "-8%", "-25Hz"),      # 大魔王
    "F": ("zh-TW-HsiaoChenNeural", "+0%", "+0Hz"),    # 阿花
    "M": ("zh-TW-YunJheNeural", "+4%", "+12Hz"),      # 阿發
}

async def one(sems, key, who, text):
    dst = os.path.join(OUT, key + ".mp3")
    if os.path.exists(dst) and os.path.getsize(dst) > 2000:
        return True
    v, rate, pitch = VOICE[who]
    async with sems[v]:
        for n in range(20):
            try:
                await asyncio.wait_for(edge_tts.Communicate(text, v, rate=rate, pitch=pitch).save(dst + ".tmp"), 40)
                if os.path.getsize(dst + ".tmp") > 2000:
                    os.replace(dst + ".tmp", dst)
                    return True
            except Exception as e:  # 服務偶爾會斷線，重試即可
                err = e
            await asyncio.sleep(1 + n % 4)
    print("失敗", key, text[:20], file=sys.stderr)
    return False

async def main():
    os.makedirs(OUT, exist_ok=True)
    lines = json.loads(subprocess.check_output(["node", os.path.join(ROOT, "tools", "voice-lines.js")]))
    sems = {v[0]: asyncio.Semaphore(3) for v in VOICE.values()}  # 每種語音各自排隊，慢的不拖累快的
    ok = await asyncio.gather(*[one(sems, *l) for l in lines])
    keys = sorted(l[0] for l, o in zip(lines, ok) if o)
    for f in os.listdir(OUT):
        if f.endswith(".tmp") or (f.endswith(".mp3") and f[:-4] not in keys):
            os.remove(os.path.join(OUT, f))
    with open(os.path.join(OUT, "manifest.js"), "w", encoding="utf-8") as fp:
        fp.write("/* 由 tools/gen_voice.py 產生 */\nwindow.AS_AUDIO=" + json.dumps(keys) + ";\n")
    print("完成 %d / %d 句" % (len(keys), len(lines)))
    return 0 if len(keys) == len(lines) else 1

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
