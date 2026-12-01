// 讲解员角色（SVG，无图片文件）。三个候选：moon 月月 / jelly 软软 / cloud 绵绵。
// 页面用哪一个由 GUIDE_PICK 决定，用户选定前默认月月。表情：normal / happy / think / wow。
(() => {
  "use strict";
  const INK = "#3a2a2f";
  // 通用五官：cx, cy 为两眼中点
  function face(cx, cy, expr, cheek = "#f7a1b0") {
    const L = cx - 11, R = cx + 11;
    let eyes, mouth;
    if (expr === "happy") {
      eyes = `<path d="M${L - 4} ${cy + 1}q4-6 8 0M${R - 4} ${cy + 1}q4-6 8 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
      mouth = `<path d="M${cx - 6} ${cy + 9}q6 8 12 0z" fill="#c8324a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
    } else if (expr === "think") {
      eyes = `<circle cx="${L + 1}" cy="${cy - 2}" r="3.6" fill="${INK}"/><circle cx="${R + 1}" cy="${cy - 2}" r="3.6" fill="${INK}"/><circle cx="${L + 2.2}" cy="${cy - 3.4}" r="1.2" fill="#fff"/><circle cx="${R + 2.2}" cy="${cy - 3.4}" r="1.2" fill="#fff"/>`;
      mouth = `<path d="M${cx - 4} ${cy + 10}h8" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
    } else if (expr === "wow") {
      eyes = `<circle cx="${L}" cy="${cy}" r="5" fill="${INK}"/><circle cx="${R}" cy="${cy}" r="5" fill="${INK}"/><circle cx="${L + 1.6}" cy="${cy - 1.8}" r="1.8" fill="#fff"/><circle cx="${R + 1.6}" cy="${cy - 1.8}" r="1.8" fill="#fff"/>`;
      mouth = `<ellipse cx="${cx}" cy="${cy + 11}" rx="3.5" ry="4.2" fill="#c8324a" stroke="${INK}" stroke-width="2"/>`;
    } else {
      eyes = `<ellipse cx="${L}" cy="${cy}" rx="3.8" ry="4.6" fill="${INK}"/><ellipse cx="${R}" cy="${cy}" rx="3.8" ry="4.6" fill="${INK}"/><circle cx="${L + 1.3}" cy="${cy - 1.6}" r="1.4" fill="#fff"/><circle cx="${R + 1.3}" cy="${cy - 1.6}" r="1.4" fill="#fff"/>`;
      mouth = `<path d="M${cx - 5} ${cy + 8}q5 5 10 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
    }
    const cheeks = `<ellipse cx="${L - 7}" cy="${cy + 8}" rx="5.5" ry="3.5" fill="${cheek}" opacity=".75"/><ellipse cx="${R + 7}" cy="${cy + 8}" rx="5.5" ry="3.5" fill="${cheek}" opacity=".75"/>`;
    return cheeks + eyes + mouth;
  }
  const star = (x, y, r, fill) => {
    let d = "";
    for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.48 : r; d += (i ? "L" : "M") + (x + rr * Math.cos(a)).toFixed(1) + " " + (y + rr * Math.sin(a)).toFixed(1); }
    return `<path d="${d}z" fill="${fill}" stroke="#b83a55" stroke-width="1.5" stroke-linejoin="round"/>`;
  };
  let uid = 0;
  const CHARS = {
    moon: {
      name: "月月", proto: "月亮", colors: ["#ffe7a3", "#f7c45c", "#d9506b"],
      persona: "靠谱的学姐。说话温柔但直接，不绕弯子；自己也经历过第一次的手忙脚乱，所以特别懂你的紧张。",
      catch: ["别慌，我们一步一步来。", "这很正常，好多人都这样。", "拿不准？问医生总没错。"],
      why: "月亮对应「月经」「周期」，也呼应「月经杯」；形象中性、跟身体无关，审核上最稳；暖黄色和页面的莓果粉互补。",
      svg(expr) {
        const id = "mc" + ++uid;
        return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" class="guide-svg"><defs><clipPath id="${id}"><circle cx="60" cy="62" r="40"/></clipPath></defs>
<ellipse cx="60" cy="110" rx="28" ry="5" fill="#000" opacity=".06"/>
<ellipse cx="22" cy="78" rx="8" ry="6" fill="#ffe7a3" stroke="#e9b44c" stroke-width="3"/><ellipse cx="98" cy="78" rx="8" ry="6" fill="#ffe7a3" stroke="#e9b44c" stroke-width="3"/>
<ellipse cx="46" cy="102" rx="9" ry="6" fill="#ffd66e" stroke="#e9b44c" stroke-width="3"/><ellipse cx="74" cy="102" rx="9" ry="6" fill="#ffd66e" stroke="#e9b44c" stroke-width="3"/>
<circle cx="60" cy="62" r="40" fill="#ffe7a3"/>
<g clip-path="url(#${id})"><circle cx="100" cy="50" r="40" fill="#ffd66e"/><circle cx="84" cy="36" r="5" fill="#f7c45c" opacity=".6"/><circle cx="92" cy="80" r="3.5" fill="#f7c45c" opacity=".6"/><ellipse cx="40" cy="38" rx="10" ry="5" fill="#fff" opacity=".55" transform="rotate(-25 40 38)"/></g>
<circle cx="60" cy="62" r="40" fill="none" stroke="#e9b44c" stroke-width="3"/>
${star(86, 26, 10, "#ff8fa6")}
${face(56, 62, expr)}</svg>`;
      },
    },
    jelly: {
      name: "软软", proto: "小水母", colors: ["#e6d8fb", "#b79ce6", "#7fd3c9"],
      persona: "细心的同桌姐妹。有点慢热，但查资料特别认真，什么都要「有出处」才肯说。",
      catch: ["嗯…我查过了！", "慢慢来，不着急。", "这条我记在小本本上了。"],
      why: "水母柔软、透明，传达「温柔、不尴尬」；紫色在粉色页面里辨识度高。触手的波浪线适合做动效。",
      svg(expr) {
        return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" class="guide-svg">
<ellipse cx="60" cy="112" rx="26" ry="4" fill="#000" opacity=".06"/>
<g fill="none" stroke="#b79ce6" stroke-width="4" stroke-linecap="round"><path d="M38 70c-4 8 4 12 0 20s2 10-2 14"/><path d="M52 72c-3 8 3 12 0 20s3 10 0 14"/><path d="M68 72c3 8-3 12 0 20s-3 10 0 14"/><path d="M82 70c4 8-4 12 0 20s-2 10 2 14"/></g>
<path d="M20 66C20 30 100 30 100 66c-5 6-10 6-13.3 0-3.3 6-10 6-13.3 0-3.4 6-10 6-13.4 0-3.3 6-10 6-13.3 0-3.3 6-10 6-13.4 0-3.3 6-8.3 6-13.3 0z" fill="#e6d8fb" stroke="#9a7bd0" stroke-width="3" stroke-linejoin="round"/>
<ellipse cx="44" cy="40" rx="11" ry="6" fill="#fff" opacity=".6" transform="rotate(-20 44 40)"/>
<circle cx="84" cy="34" r="5" fill="#7fd3c9" stroke="#4aa79b" stroke-width="2"/>
${face(60, 54, expr)}</svg>`;
      },
    },
    cloud: {
      name: "绵绵", proto: "小云朵", colors: ["#ffffff", "#ffd3dc", "#8ec5f0"],
      persona: "元气小姐妹。乐观、爱鼓励人，遇到你紧张就先逗你笑，再认真讲重点。",
      catch: ["没事没事，有我在！", "你已经做得很好啦。", "记住这一句就够了 ↓"],
      why: "云朵最「软」，降低距离感；白底+粉边干净清爽。缺点是辨识度比月亮弱一点，和品牌元素的呼应也少。",
      svg(expr) {
        const shapes = `<circle cx="38" cy="66" r="22"/><circle cx="62" cy="50" r="28"/><circle cx="86" cy="66" r="22"/><rect x="24" y="60" width="76" height="34" rx="17"/>`;
        return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" class="guide-svg">
<ellipse cx="62" cy="108" rx="34" ry="5" fill="#000" opacity=".06"/>
<g fill="#f2a3b3" stroke="#f2a3b3" stroke-width="7">${shapes}</g><g fill="#fff">${shapes}</g>
<ellipse cx="50" cy="36" rx="10" ry="5" fill="#ffe3ea" transform="rotate(-20 50 36)"/>
<path d="M92 26l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#8ec5f0"/>
${face(62, 66, expr)}</svg>`;
      },
    },
  };
  window.Guide = { CHARS, PICK: "moon", svg: (expr = "normal", who) => CHARS[who || window.Guide.PICK].svg(expr) };
})();
