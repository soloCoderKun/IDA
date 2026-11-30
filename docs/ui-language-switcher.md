# 语言切换（下拉）组件说明

所有 *.attention-alpha.com 网站共用的语言切换样式。用户已确认（2026-11-30）。主页的实现：`sites/attention-alpha/src/langmenu.js`（`langMenu()`、`LANG_CSS`、`LANG_JS`），这里整理成可以照抄的片段。

## 规则
- 顶部只占一个位置：细线地球图标 + 当前语言的短名称（英文 **EN**，日文 **日本語**，中文 **中文**）+ 小箭头。
- 菜单里每一项都用该语言自己的名字：**English / 日本語 / 中文**，顺序固定；当前语言加 `aria-current="true"`，右侧显示一个玫瑰色（#c48b7e）小圆点。
- 用 `<details><summary>` 实现：**没有 JS 也能开关**。菜单项是真正的 `<a href hreflang lang>` 链接，指向同一页面的另一语言版本（不要做成 JS 跳转）。
- JS 只做三件事：点外部关闭、Esc 关闭并把焦点放回 summary、点击时把选择记进 cookie（主页用 `aa_lang`，各站可以用自己的 cookie 名）。
- summary 的 `aria-label` 用当前语言写「语言: 当前语言名」，例如 ja「言語: 日本語」、en「Language: English」、zh「语言: 中文」。
- 菜单靠右对齐（`right: 0`），手机 390 宽也不会超出屏幕。
- 颜色用各站自己的 CSS 变量：`--bg`（背景）、`--line`（细线）、`--ink` / `--ink-soft`（文字）、`--rose`（当前语言的圆点）。hover 底色 #ecebe7。
- 页眉整体要紧凑：上下 padding 约 14px（滚动后约 9px），logo 26px，品牌名 19px；语言切换放在导航最右边，和导航之间用一条 1px 细竖线隔开（手机上去掉这条线）。

## HTML（日文页面的例子）
```html
<details class="lang">
  <summary aria-label="言語: 日本語"><svg class="globe" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.1"><circle cx="8" cy="8" r="6.5"/><path d="M1.5 8h13M8 1.5c2 2 2.8 4.2 2.8 6.5S10 12.5 8 14.5M8 1.5C6 3.5 5.2 5.7 5.2 8S6 12.5 8 14.5"/></svg><span>日本語</span><svg class="caret" viewBox="0 0 10 10" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M2 3.5 5 6.5 8 3.5"/></svg></summary>
  <ul class="lang-menu">
    <li><a href="/about" hreflang="en" lang="en" data-lang="en">English</a></li>
    <li><a href="/ja/about" hreflang="ja" lang="ja" data-lang="ja" aria-current="true">日本語</a></li>
    <li><a href="/zh/about" hreflang="zh-Hans" lang="zh" data-lang="zh">中文</a></li>
  </ul>
</details>
```

## CSS
```css
  .lang { position: relative; }
  .lang summary { list-style: none; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-size: 13px; color: var(--ink-soft); padding: 6px 2px; border-radius: 6px; user-select: none; }
  .lang summary::-webkit-details-marker { display: none; }
  .lang summary:hover, .lang[open] summary { color: var(--ink); }
  .lang summary:focus-visible { outline-offset: 2px; }
  .lang .globe { width: 14px; height: 14px; }
  .lang .caret { width: 9px; height: 9px; transition: transform .2s ease; }
  .lang[open] .caret { transform: rotate(180deg); }
  .lang-menu { position: absolute; right: 0; top: calc(100% + 8px); min-width: 150px; margin: 0; padding: 6px; list-style: none; background: var(--bg); border: 1px solid var(--line); border-radius: 10px; box-shadow: 0 18px 40px -24px rgba(30, 29, 31, .35); z-index: 30; }
  .lang-menu a { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 9px 10px; border-radius: 6px; font-size: 14px; color: var(--ink-soft); text-decoration: none; }
  .lang-menu a:hover, .lang-menu a:focus-visible { background: #ecebe7; color: var(--ink); outline: none; }
  .lang-menu a[aria-current="true"] { color: var(--ink); }
  .lang-menu a[aria-current="true"]::after { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--rose); }
```

## JS
```js
document.querySelectorAll("details.lang").forEach((d) => {
  const s = d.querySelector("summary");
  document.addEventListener("click", (e) => { if (d.open && !d.contains(e.target)) d.open = false; });
  d.addEventListener("keydown", (e) => { if (e.key === "Escape" && d.open) { d.open = false; s.focus(); } });
  d.querySelectorAll("a[data-lang]").forEach((a) => a.addEventListener("click", () => { document.cookie = "aa_lang=" + a.dataset.lang + "; path=/; max-age=31536000; samesite=lax"; }));
});
```

## 检查清单
- [ ] 不开 JS 时能打开菜单、点链接切换语言。
- [ ] 键盘：Tab 移到按钮，Enter 或空格打开，Tab 在菜单项之间移动，Esc 关闭。
- [ ] 点菜单外面会关闭。
- [ ] 当前语言有 `aria-current="true"` 和圆点；hreflang 用 en / ja / zh-Hans。
- [ ] 1440 和 390 宽下都不溢出，没有横向滚动。
