"""人生假如 · 小红书小工具构建脚本。

python3 marketing/life-sim/xhs-minitool/build.py

1. 把 src/ 复制到 dist/（只复制官方白名单里的文件类型）。
2. 按官方规范做静态检查：禁用 Web API / 浏览器存储 / 动态执行 / 内联脚本与行内事件 / 外部 URL /
   ES2017 以上语法（有 node 和 acorn 时用 acorn 以 ecmaVersion 2017 解析）/ 不用 Math.random。
3. 打包 renshengjiaru-minitool.zip（index.html 在 zip 根目录）。
4. 生成讨论用的单文件原型 ../prototype/relife.html（CSS、JS、字体内联），用于在网页里预览。
官方审计脚本另行运行：python3 <minitool-zip-builder>/scripts/audit_artifact.py dist / zip。
"""
import base64
import os
import re
import shutil
import subprocess
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, DIST = os.path.join(HERE, "src"), os.path.join(HERE, "dist")
ZIP = os.path.join(HERE, "renshengjiaru-minitool.zip")
PROTO = os.path.join(HERE, "..", "prototype", "relife.html")
ALLOWED = {".html", ".css", ".js", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".woff", ".woff2", ".json"}

BANNED_JS = [
    (r"\bMath\.random\b", "Math.random（要用种子 PRNG）"),
    (r"\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|document\.cookie|\bcaches\.", "浏览器存储"),
    (r"\bfetch\s*\(|XMLHttpRequest|\bWebSocket\b|EventSource|RTCPeerConnection", "网络请求"),
    (r"\beval\s*\(|new\s+Function\s*\(", "动态执行"),
    (r"navigator\.clipboard|execCommand\s*\(", "剪贴板"),
    (r"window\.open\s*\(|window\.prompt\s*\(|requestFullscreen", "禁用窗口能力"),
    (r"navigator\.geolocation|DeviceMotionEvent|DeviceOrientationEvent", "禁用传感器 / 定位"),
    (r"new\s+Worker\s*\(|serviceWorker", "Worker"),
    (r"MediaRecorder|captureStream", "未验证的录制能力"),
    (r"\?\.(?!\d)|\?\?|\*\*", "ES2017 以上语法（可选链 / 空值合并 / 幂运算）"),
    (r"\bimport\s|\bexport\s", "ES module"),
]


def fail(msg):
    print("✗", msg)
    sys.exit(1)


def strip_comments(js):
    js = re.sub(r"/\*.*?\*/", "", js, flags=re.S)
    return re.sub(r"(^|[^:'\"\\])//[^\n]*", r"\1", js)


def check():
    for root, _, files in os.walk(DIST):
        for f in files:
            if os.path.splitext(f)[1].lower() not in ALLOWED:
                fail("不允许的文件类型：" + f)
    html = open(os.path.join(DIST, "index.html"), encoding="utf-8").read()
    if re.search(r"<script(?![^>]*\bsrc=)[^>]*>", html):
        fail("index.html 有内联脚本")
    if re.search(r"\son[a-z]+\s*=", html):
        fail("index.html 有行内事件")
    if 'type="module"' in html or "<base" in html:
        fail("index.html 用了 module 或 base")
    for root, _, files in os.walk(DIST):
        for f in files:
            if not f.endswith((".html", ".css", ".js")):
                continue
            text = open(os.path.join(root, f), encoding="utf-8").read()
            body = strip_comments(text) if f.endswith(".js") else re.sub(r"/\*.*?\*/", "", text, flags=re.S)
            if re.search(r"(https?:)?//[a-z0-9.-]+\.[a-z]{2,}/", body, re.I) and not f.endswith(".js"):
                fail(f + " 引用了外部 URL")
            if re.search(r"""["'(]https?://""", body):
                fail(f + " 引用了外部 URL")
            if f.endswith(".js"):
                for pat, why in BANNED_JS:
                    m = re.search(pat, body)
                    if m:
                        fail("%s：%s（%r）" % (f, why, m.group(0)))
            if f.endswith(".css") and re.search(r"aspect-ratio|\binset\s*:|(?<![-\w])gap\s*:", body):
                fail(f + "：用了 Chrome 61 不支持的 CSS（aspect-ratio / inset / flex gap）")
    # ES2017：用 acorn 解析（可选）
    try:
        out = subprocess.run(["node", "-e", ACORN_CHECK, DIST], capture_output=True, text=True, timeout=60)
        print(out.stdout.strip() or out.stderr.strip())
        if out.returncode == 2:
            fail("ES2017 解析失败")
    except FileNotFoundError:
        print("（没有 node，跳过 ES2017 语法解析，已做正则检查）")


ACORN_CHECK = r"""
let acorn;try{acorn=require('acorn')}catch(e){console.log('（没有找到 acorn，跳过 ES2017 解析；可 npm i acorn 后用 NODE_PATH 指定）');process.exit(0)}
const fs=require('fs'),path=require('path');let bad=0;
for(const f of fs.readdirSync(process.argv[1])){if(!f.endsWith('.js'))continue;try{acorn.parse(fs.readFileSync(path.join(process.argv[1],f),'utf8'),{ecmaVersion:2017,sourceType:'script'})}catch(e){bad=1;console.log('ES2017 ✗',f,e.message)}}
if(!bad)console.log('✓ 所有 JS 都能以 ES2017 解析');process.exit(bad?2:0);
"""


def build():
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    shutil.copytree(SRC, DIST)
    check()
    if os.path.exists(ZIP):
        os.remove(ZIP)
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
        for root, _, files in os.walk(DIST):
            for f in sorted(files):
                full = os.path.join(root, f)
                z.write(full, os.path.relpath(full, DIST).replace(os.sep, "/"))
    print("✓ zip：%s（%.1f KB）" % (os.path.relpath(ZIP, HERE), os.path.getsize(ZIP) / 1024))
    # 单文件原型（网页预览用）
    css = open(os.path.join(SRC, "style.css"), encoding="utf-8").read()
    fonts = ""
    for w in ("400", "700"):
        b = base64.b64encode(open(os.path.join(SRC, "fonts", "silkscreen-%s.woff2" % w), "rb").read()).decode()
        fonts += "@font-face{font-family:'Silkscreen';font-weight:%s;src:url(data:font/woff2;base64,%s) format('woff2')}\n" % (w, b)
    b = base64.b64encode(open(os.path.join(SRC, "fonts", "pixel-zh.woff2"), "rb").read()).decode()
    fonts += "@font-face{font-family:'RJPixel';src:url(data:font/woff2;base64,%s) format('woff2')}\n" % b
    html = open(os.path.join(SRC, "index.html"), encoding="utf-8").read()
    body = html[html.index("<body>") + 6: html.index('<script src="./data.js">')]
    data = open(os.path.join(SRC, "data.js"), encoding="utf-8").read()
    js = open(os.path.join(SRC, "music.js"), encoding="utf-8").read() + "\n" + open(os.path.join(SRC, "app.js"), encoding="utf-8").read()
    proto = "<title>人生假如</title>\n<meta name=\"claude:viewport-fit-sides\" content=\"cover\">\n<style>\n/* 由 xhs-minitool/build.py 生成，源码在 xhs-minitool/src/ */\n" + fonts + css + "</style>\n" + body + "<script>\n" + data + "</script>\n<script>\n" + js + "</script>\n"
    open(PROTO, "w", encoding="utf-8").write(proto)
    print("✓ 原型：prototype/relife.html")


if __name__ == "__main__":
    build()
