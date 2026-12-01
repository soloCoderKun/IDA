// 敏感词 / 规避词清单（来自总控 2026-12-01 的审核调研 + COMPLIANCE.md）。扫描 public/ 下全部文案和代码注释。
// scan() 返回命中项 [{ file, line, word, text }]；测试要求零命中。
import { readFileSync, readdirSync } from "node:fs";

export const BANNED = [
  // 性相关
  "处女", "处女膜", "性生活", "性行为", "性经历", "避孕", "私处", "私密", "下面", "张开腿", "插入", "拔出", "上环", "节育环", "IUD",
  // 医疗 / 广告用语
  "治疗", "治愈", "预防", "缓解", "消炎", "抗菌", "杀菌", "妇科病", "医用级", "医用硅胶", "无痛", "最安全", "最健康", "最好", "零风险", "绝对", "首选", "神器",
  // 导流 / 商业
  "购买", "下单", "优惠", "私信", "加V", "加 V", "加微信", "链接",
  // 画面相关的描述
  "滴血", "渗漏",
];
// 「第一」只禁止作最高级用（第一名、第一选择），「第一次」「第一天」「第一步」等时间 / 序数用法允许
const FIRST = /第一(?![次天关步件个年张条])/;
// 「100%」只查文案用法；CSS 写法（width:100%、translateY(100%)、关键帧 100% {）不算
const PCT = /(?<![:(\d])100%(?!\s*[{;),])/;
// 宫内节育器只允许出现在这一句里
const IUD_OK = "如果放置了宫内节育器，使用月经杯前请先咨询医生";

export function scan(dir) {
  const hits = [];
  for (const f of readdirSync(dir)) {
    if (!/\.(html|js)$/.test(f)) continue; // CSS 里没有文案
    readFileSync(new URL(f, dir), "utf8").split("\n").forEach((text, i) => {
      for (const w of BANNED) if (text.includes(w)) hits.push({ file: f, line: i + 1, word: w, text: text.trim().slice(0, 120) });
      if (PCT.test(text)) hits.push({ file: f, line: i + 1, word: "100%", text: text.trim().slice(0, 120) });
      if (FIRST.test(text)) hits.push({ file: f, line: i + 1, word: "第一（最高级）", text: text.trim().slice(0, 120) });
      if (text.includes("宫内节育器") && text.split("宫内节育器").length - 1 > text.split(IUD_OK).length - 1) hits.push({ file: f, line: i + 1, word: "宫内节育器（非标准句）", text: text.trim().slice(0, 120) });
    });
  }
  return hits;
}
