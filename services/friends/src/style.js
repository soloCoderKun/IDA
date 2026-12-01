// Site stylesheet (served at /style.css). Mobile-first; 390px is the design width.
export const CSS = `
:root{--bg:#FBF7F2;--card:#fff;--ink:#1E1B2E;--muted:#6B6578;--line:#ECE5DA;--self:#F2603E;--self-soft:#FFE6DE;--fr:#5B4BDB;--fr-soft:#E7E4FF;--ok:#1F9D6B;--radius:22px;
--sans-zh:"Inter","Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
--sans-ja:"Inter","Noto Sans JP","Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif;
--sans-en:"Inter","Noto Sans JP","Noto Sans SC",system-ui,-apple-system,"Segoe UI",sans-serif;color-scheme:light}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans-en);font-size:16px;line-height:1.65;-webkit-font-smoothing:antialiased;overflow-wrap:anywhere}
html:lang(zh-Hans) body{font-family:var(--sans-zh)}
html:lang(ja) body{font-family:var(--sans-ja);word-break:auto-phrase}
a{color:inherit}
img,svg{max-width:100%}
h1,h2,h3{line-height:1.3;margin:0 0 .5em;font-weight:700;letter-spacing:-.01em}
:lang(zh-Hans) h1,:lang(ja) h1{letter-spacing:0}
p{margin:0 0 1em}
.wrap{max-width:600px;margin:0 auto;padding:0 16px}
.wide{max-width:1080px}
header.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;max-width:1080px;margin:0 auto}
.brand{display:flex;align-items:center;gap:8px;text-decoration:none;font-weight:700;font-size:15px;white-space:nowrap}
.brand svg{width:28px;height:28px;flex:none}
.brand span{font-family:"Inter",sans-serif;font-weight:800;letter-spacing:.04em;font-size:17px}
.brand small{font-weight:600;color:var(--muted);font-size:12px;display:none}
@media (min-width:600px){.brand small{display:inline}}
.langs{display:flex;gap:2px;background:#fff;border:1px solid var(--line);border-radius:999px;padding:3px;font-size:13px}
.langs a{padding:4px 10px;border-radius:999px;text-decoration:none;color:var(--muted)}
.langs a[aria-current]{background:var(--ink);color:#fff}
main{padding-bottom:40px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:54px;padding:14px 26px;border-radius:999px;border:0;background:var(--ink);color:#fff;font:inherit;font-weight:700;font-size:17px;text-decoration:none;cursor:pointer;transition:transform .15s ease,opacity .15s}
.btn:active{transform:scale(.98)}
.btn.grad{background:linear-gradient(120deg,var(--self),#C2479B 55%,var(--fr));box-shadow:0 10px 30px -12px rgba(91,75,219,.55)}
.btn.ghost{background:#fff;color:var(--ink);border:1.5px solid var(--line)}
.btn.small{min-height:44px;padding:10px 18px;font-size:15px}
.btn.block{display:flex;width:100%}
.btn[disabled]{opacity:.35;cursor:not-allowed}
.card{background:var(--card);border-radius:var(--radius);padding:22px 20px;box-shadow:0 1px 0 var(--line),0 12px 32px -24px rgba(30,27,46,.35);margin:0 0 16px}
.card h2{font-size:19px}
.muted{color:var(--muted)}
.small{font-size:14px}
.tiny{font-size:12.5px}
.center{text-align:center}
.stack>*+*{margin-top:12px}
/* Home */
.hero{padding:18px 0 8px}
.hero h1{font-size:30px;line-height:1.28;margin-bottom:14px}
.hero .sub{font-size:17px;color:#45405A;margin-bottom:22px}
.hero .meta{font-size:13.5px;color:var(--muted);margin-top:12px}
.demo{position:relative;width:100%;height:250px;margin:30px auto 10px;max-width:360px}
.demo .t{position:absolute;width:62%;padding:18px 18px 16px;border-radius:24px;background:#fff;box-shadow:0 20px 40px -24px rgba(30,27,46,.45)}
.demo .t span{display:block;font-size:13px;font-weight:700}
.demo .t b{display:block;font-weight:800;font-size:25px;line-height:1.25;margin-top:6px}
.demo .t i{display:block;font-style:normal;font-family:"Inter",sans-serif;font-weight:800;font-size:15px;letter-spacing:.12em;opacity:.7;margin-top:4px}
.demo .s{left:0;top:0;transform:rotate(-5deg);color:var(--self)}
.demo .f{right:0;top:70px;transform:rotate(4deg);color:var(--fr)}
.demo .line{position:absolute;left:4%;right:4%;bottom:0;background:var(--ink);color:#fff;border-radius:16px;padding:10px 14px;font-size:14px;font-weight:700;text-align:center}
.steps{counter-reset:s;list-style:none;padding:0;margin:0}
.steps li{position:relative;padding:0 0 18px 50px}
.steps li::before{counter-increment:s;content:counter(s);position:absolute;left:0;top:0;width:34px;height:34px;border-radius:50%;background:var(--ink);color:#fff;font-weight:800;display:grid;place-items:center;font-family:"Inter",sans-serif}
.steps b{display:block}
.steps span{color:var(--muted);font-size:15px}
.section{margin:30px 0}
.section h2{font-size:21px}
.disclaimer{font-size:12.5px;color:var(--muted);line-height:1.6}
footer.foot{border-top:1px solid var(--line);padding:22px 16px 40px;max-width:1080px;margin:0 auto;font-size:13px;color:var(--muted)}
footer.foot nav{display:flex;flex-wrap:wrap;gap:6px 18px;margin-bottom:12px}
footer.foot a{color:var(--muted)}
@media (min-width:880px){
  .hero-grid{display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:center;padding-top:40px}
  .hero h1{font-size:44px}
  .hero .sub{font-size:19px}
  .demo{height:300px;max-width:420px}
  .demo .t b{font-size:30px}
  .home-cols{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
}
/* Quiz */
.quiz .step{border:0;margin:0 0 22px;padding:0;min-width:0}
.quiz legend{font-weight:700;font-size:18px;line-height:1.45;margin-bottom:14px;padding:0}
.quiz.js .step{display:none}
.quiz.js .step.on{display:block;animation:fade .25s ease}
@keyframes fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.bar{height:6px;background:var(--line);border-radius:6px;overflow:hidden;margin:6px 0 18px}
.bar i{display:block;height:100%;background:linear-gradient(90deg,var(--self),var(--fr));width:0;transition:width .3s ease}
.qcount{font-size:13px;color:var(--muted);font-family:"Inter",sans-serif;font-weight:600}
.choices{display:grid;gap:10px}
.choice{position:relative;display:flex;align-items:center;gap:12px;min-height:54px;padding:12px 16px;border-radius:16px;background:#fff;border:1.5px solid var(--line);cursor:pointer;font-size:16px;transition:border-color .15s,background .15s}
.choice input{position:absolute;opacity:0;pointer-events:none}
.choice .dot{width:20px;height:20px;border-radius:50%;border:2px solid #C9C1D6;flex:none;transition:all .15s}
.choice:has(input:checked){border-color:var(--ink);background:#F6F3FF}
.choice:has(input:checked) .dot{border:6px solid var(--ink)}
.choice:has(input:focus-visible){outline:3px solid var(--fr);outline-offset:2px}
.qtext{font-size:20px;font-weight:700;line-height:1.5;margin:4px 0 20px;min-height:3em}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{position:relative;display:inline-flex;align-items:center;min-height:44px;padding:9px 16px;border-radius:999px;background:#fff;border:1.5px solid var(--line);cursor:pointer;font-size:15px;transition:all .15s}
.chip input{position:absolute;opacity:0;pointer-events:none}
.chip:has(input:checked){background:var(--ink);border-color:var(--ink);color:#fff}
.chip:has(input:focus-visible){outline:3px solid var(--fr);outline-offset:2px}
.chip:has(input:disabled){opacity:.4;cursor:not-allowed}
.navrow{display:flex;gap:10px;align-items:center;margin-top:18px}
.navrow .btn{flex:1}
.linkbtn{background:none;border:0;color:var(--muted);font:inherit;font-size:15px;padding:10px 4px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
input[type=text],input[type=email]{width:100%;min-height:54px;padding:12px 16px;border-radius:16px;border:1.5px solid var(--line);background:#fff;font:inherit;font-size:17px;color:var(--ink)}
input:focus{outline:3px solid var(--fr-soft);border-color:var(--fr)}
label.field{display:block;font-weight:700;margin-bottom:8px}
.hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}
.error{background:#FFF0EC;color:#A3321A;border-radius:14px;padding:12px 14px;margin-bottom:16px;font-size:15px}
.nojs-note{font-size:14px;color:var(--muted)}
.quiz.js .nojs-note{display:none}
.quiz .jsonly{display:none}
.quiz.js .jsonly{display:flex}
.quiz.js .nojs-submit{display:none}
/* Owner page */
.types{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:6px 0 4px}
.type{border-radius:20px;padding:16px 14px 14px;text-align:center}
.type.s{background:var(--self-soft);color:#B23A1E}
.type.f{background:var(--fr-soft);color:#3B2DB0}
.type.lock{background:#F1EDE6;color:var(--muted)}
.type small{display:block;font-weight:700;font-size:13px}
.type strong{display:block;font-size:19px;line-height:1.3;margin:6px 0 2px}
.type b{display:block;font-family:"Inter",sans-serif;font-weight:800;font-size:20px;line-height:1.1;letter-spacing:.12em;margin:2px 0 4px;opacity:.75}
.type em{font-style:normal;font-size:13.5px;font-weight:600}
.headline{font-size:21px;font-weight:700;line-height:1.45;margin:16px 0 4px}
.progress{display:flex;gap:6px;margin:12px 0}
.progress i{flex:1;height:10px;border-radius:10px;background:var(--line)}
.progress i.on{background:linear-gradient(90deg,var(--self),var(--fr))}
.keybox{border:2px dashed #E3B9A8;background:#FFF8F4}
.keybox.quiet{border:1px solid var(--line);background:#fff}
.urlrow{display:flex;gap:8px;align-items:stretch;margin:10px 0 6px}
.urlrow input{flex:1;min-width:0;font-size:14px;min-height:46px;font-family:"Inter",sans-serif}
.share-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}
.qrbox{display:flex;gap:14px;align-items:center;margin-top:14px}
.qrbox svg{width:112px;height:112px;flex:none;border-radius:10px;border:1px solid var(--line)}
.texts{display:grid;gap:8px;margin-top:10px}
.copytext{display:block;width:100%;text-align:left;background:#FAF8F5;border:1px solid var(--line);border-radius:14px;padding:10px 12px;font:inherit;font-size:14px;line-height:1.55;color:var(--ink);cursor:pointer}
.copytext b{display:block;font-size:12px;color:var(--muted);margin-bottom:2px}
.copytext.done{border-color:var(--ok)}
.dim{margin:18px 0}
.dim .ends{display:flex;justify-content:space-between;font-size:13.5px;font-weight:700}
.track{position:relative;height:12px;border-radius:12px;background:linear-gradient(90deg,#EFE9E0,#F7F3EE 50%,#EFE9E0);margin:10px 0 8px}
.track::after{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;background:#D9D0C3}
.mark{position:absolute;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.18);z-index:1}
.mark.s{background:var(--self)}
.mark.f{background:var(--fr)}
.dim p{font-size:14.5px;margin:0;color:#45405A}
.legend{display:flex;gap:16px;font-size:13px;color:var(--muted)}
.legend i{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;vertical-align:-1px}
.adjs{display:flex;flex-wrap:wrap;gap:8px}
.adj{padding:8px 14px;border-radius:999px;background:var(--fr-soft);color:#3B2DB0;font-weight:700;font-size:15px}
.adj small{font-weight:600;opacity:.7;margin-left:4px;font-family:"Inter",sans-serif}
.johari{display:grid;gap:10px}
.jbox{border-radius:16px;padding:12px 14px;background:#FAF8F5}
.jbox b{display:block}
.jbox span{font-size:13px;color:var(--muted)}
.jbox .adjs{margin-top:8px}
.jbox .adj{background:#fff;color:var(--ink);border:1px solid var(--line);font-weight:600;font-size:14px;padding:5px 12px}
.jbox.blind{background:#F3F0FF}
.jbox.hidden{background:#FFF3EE}
@media (min-width:600px){.johari{grid-template-columns:1fr 1fr 1fr}}
details.danger summary{cursor:pointer;color:var(--muted);font-size:14px}
.btn.danger{background:#fff;color:#B42318;border:1.5px solid #F1C3BD}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:#fff;padding:10px 18px;border-radius:999px;font-size:14px;z-index:30;opacity:0;transition:opacity .2s;pointer-events:none}
.toast.on{opacity:1}
.modal{position:fixed;inset:0;background:rgba(20,18,30,.72);display:none;align-items:center;justify-content:center;padding:16px;z-index:20}
.modal.on{display:flex}
.modal .inner{background:#fff;border-radius:22px;padding:16px;max-width:420px;width:100%;max-height:100%;overflow:auto;text-align:center}
.modal img{width:100%;border-radius:12px;display:block;margin:0 auto 10px;max-height:62vh;object-fit:contain}
.modal .row{display:flex;gap:8px;margin-top:10px}
.modal .row .btn{flex:1}
/* FBTI */
.kicker{display:inline-block;font-family:"Inter",sans-serif;font-weight:800;font-size:12px;letter-spacing:.06em;color:var(--fr);background:var(--fr-soft);padding:4px 10px;border-radius:999px;margin:0 0 12px}
:lang(zh-Hans) .kicker,:lang(ja) .kicker{letter-spacing:.04em}
.kicker.warn{color:#9A3412;background:#FFEDD5}
.modes{display:grid;gap:12px;margin-top:6px}
.mode{display:block;text-decoration:none;background:#fff;border:1.5px solid var(--line);border-radius:22px;padding:16px 18px}
.mode.main{border:2px solid var(--ink);box-shadow:0 14px 30px -20px rgba(30,27,46,.5)}
.mname{display:block;font-weight:800;font-size:18px}
.mname em{font-style:normal;font-size:12px;font-weight:700;color:#fff;background:var(--self);border-radius:999px;padding:2px 8px;margin-left:6px;vertical-align:2px}
.mmeta{display:block;color:var(--muted);font-size:14px;margin:4px 0 12px}
.mode .btn{width:100%}
.mlink{font-weight:700;font-size:15px;text-decoration:underline;text-underline-offset:3px}
.quizhead{display:flex;align-items:center;gap:10px;margin:6px 0 18px}
.quizhead .bar{flex:1;margin:0}
.sound{background:#fff;border:1px solid var(--line);border-radius:999px;font:inherit;font-size:12px;padding:5px 10px;color:var(--muted);cursor:pointer;white-space:nowrap}
.scene{background:linear-gradient(150deg,#fff,#FFF6F1);border-radius:26px;padding:22px 20px;margin:4px 0 16px;box-shadow:0 18px 40px -26px rgba(30,27,46,.55);border:1px solid var(--line)}
.sprompt{font-size:13px;font-weight:700;color:var(--fr);margin:0 0 8px}
.stext{font-size:21px;font-weight:800;line-height:1.5;margin:0}
.quiz.js .sstep.on .scene{animation:dealin .35s cubic-bezier(.2,.8,.2,1)}
.quiz.js .step.fly .scene{transform:translateX(-120%) rotate(-12deg);opacity:0;transition:transform .25s ease-in,opacity .25s}
.quiz.js .step.fly .choices{opacity:.3;transition:opacity .2s}
@keyframes dealin{from{transform:translateX(40%) rotate(6deg);opacity:0}to{transform:none;opacity:1}}
.choice.opt{align-items:flex-start;font-size:15.5px;line-height:1.5}
.choice .ol{flex:none;width:26px;height:26px;border-radius:8px;background:#F1EDE6;font-family:"Inter",sans-serif;font-weight:800;font-size:13px;display:grid;place-items:center;margin-top:1px}
.choice.opt:has(input:checked) .ol{background:var(--ink);color:#fff}
.file{background:linear-gradient(160deg,#fff 40%,#F4F1FF)}
.bigtitle{font-size:34px;line-height:1.25;margin:4px 0 0}
.typecode{display:inline-block;font-family:"Inter",sans-serif;font-weight:800;letter-spacing:.14em;font-size:14px;color:var(--muted);margin:4px 0 8px}
.roast{font-size:16px;margin:0 0 16px}
.meter{background:#FFF3EE;border-radius:20px;padding:16px 18px;margin:14px 0 0;text-align:left}
.meter.alt{background:var(--fr-soft)}
.mlabel{display:block;font-size:13px;font-weight:700;color:var(--muted)}
.mnum{display:inline-block;font-family:"Inter",sans-serif;font-weight:800;font-size:56px;line-height:1;margin:6px 10px 4px 0;letter-spacing:-.02em}
.mnum small{font-size:24px;margin-left:2px}
.mtier{display:inline-block;font-weight:800;font-size:19px;vertical-align:10px}
.mtier.big{display:block;font-size:30px;margin:6px 0 2px;vertical-align:0}
.meter p{margin:6px 0 0}
.hidden-badge{margin-top:14px;border-radius:20px;padding:14px 16px;background:linear-gradient(120deg,#FFF4D6,#FFE8F0);text-align:left}
.hidden-badge span{font-size:13px;font-weight:700;color:#8A5A00}
.hidden-badge b{display:block;font-size:20px;margin:2px 0}
.hidden-badge p{margin:0}
.quote{font-size:14px;color:var(--muted);font-style:normal;margin:16px 0 0;text-align:center}
.board{list-style:none;counter-reset:b;padding:0;margin:0}
.board li{counter-increment:b;display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);font-weight:600}
.board li::before{content:counter(b);font-family:"Inter",sans-serif;font-weight:800;width:26px;color:var(--fr)}
.board li span{flex:1}
.board li b{font-family:"Inter",sans-serif}
.agent{font-size:22px;font-weight:800;margin:0}
.agent .typecode{font-size:13px;margin:0 0 0 6px;vertical-align:2px}
.cta{background:linear-gradient(140deg,#FFF1EC,#EFEBFF)}
/* Slider answers (classic) */
.slide{background:#fff;border:1.5px solid var(--line);border-radius:22px;padding:18px 18px 12px;margin:6px 0 4px}
.readout{display:block;text-align:center;font-weight:800;font-size:20px;min-height:1.5em;margin-bottom:6px;color:var(--ink);transition:color .15s}
.readout.dis{color:var(--self)}
.readout.agr{color:var(--fr)}
.slide input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:46px;background:transparent;margin:0;cursor:pointer;touch-action:pan-y;--v:50%}
.slide input[type=range]:focus{outline:none}
.slide input[type=range]::-webkit-slider-runnable-track{height:14px;border-radius:14px;background:linear-gradient(90deg,#FFD9CE,#EFE9E0 50%,#DCD7FF)}
.slide input[type=range]::-moz-range-track{height:14px;border-radius:14px;background:linear-gradient(90deg,#FFD9CE,#EFE9E0 50%,#DCD7FF)}
.slide input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:38px;height:38px;margin-top:-12px;border-radius:50%;background:#fff;border:3px solid var(--ink);box-shadow:0 4px 12px rgba(30,27,46,.25)}
.slide input[type=range]::-moz-range-thumb{width:34px;height:34px;border-radius:50%;background:#fff;border:3px solid var(--ink);box-shadow:0 4px 12px rgba(30,27,46,.25)}
.slide input[type=range]:focus-visible::-webkit-slider-thumb{outline:3px solid var(--fr);outline-offset:2px}
.slide .ends{display:flex;justify-content:space-between;font-size:13px;color:var(--muted);font-weight:600;margin-top:2px}
.jsonly-block{display:none}
.quiz.js .jsonly-block{display:block}
.newbanner{background:var(--ink);color:#fff;border-radius:18px;padding:14px 16px;font-size:14.5px;font-weight:600;line-height:1.55;margin:4px 0 16px}
.invite{border:2px solid var(--ink)}
.returntip{background:#F3F0FF;border-radius:14px;padding:10px 12px;margin:14px 0 0;font-weight:600;color:#3B2DB0}
/* Next button on scene cards: only once the card has an answer (e.g. after going back) */
.sstep .nextbtn{display:none}
.quiz.js .sstep:has(input:checked) .nextbtn{display:inline-flex}
.navrow .btn.small{flex:0 0 auto;margin-left:auto;min-width:120px}
/* Invite link: big and obvious */
.linkbox{display:grid;gap:8px;margin:8px 0 10px}
.linkbox input{font-size:16px;font-weight:600;min-height:54px;background:#FAF8F5;font-family:"Inter",sans-serif;text-align:center}
.linkbox .btn{width:100%}
.jsonly-flex{display:none}
.stickybar{position:fixed;left:0;right:0;bottom:0;z-index:15;gap:8px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:rgba(251,247,242,.94);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-top:1px solid var(--line)}
.stickybar .btn{min-height:48px;font-size:16px}
.stickybar .btn.grad{flex:1}
html.js .jsonly-flex{display:flex}
html.js body:has(.stickybar) footer.foot{padding-bottom:110px}
@media (min-width:880px){.stickybar{left:50%;right:auto;transform:translateX(-50%);width:560px;border:1px solid var(--line);border-radius:999px;bottom:16px;padding:8px}}
/* Share text: one platform at a time */
.ptabs{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 8px}
.ptab{position:relative;padding:6px 12px;border-radius:999px;border:1px solid var(--line);background:#fff;font-size:13px;font-weight:600;cursor:pointer}
.ptab input{position:absolute;opacity:0;pointer-events:none}
.ptab:has(input:checked){background:var(--ink);border-color:var(--ink);color:#fff}
.ptab:has(input:focus-visible){outline:3px solid var(--fr);outline-offset:2px}
.texts .copytext{display:none;position:relative;padding-right:64px}
.texts:not(:has(.ptab input:checked)) .pt-wechat,
.texts:has(input[value=wechat]:checked) .pt-wechat,.texts:has(input[value=xhs]:checked) .pt-xhs,
.texts:has(input[value=line]:checked) .pt-line,.texts:has(input[value=x]:checked) .pt-x{display:block}
.copyhint{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:12px;font-weight:700;color:var(--fr);background:var(--fr-soft);padding:4px 8px;border-radius:999px}
.linkline{font-family:"Inter",sans-serif;font-size:12.5px;color:var(--muted);text-align:center;margin:6px 0 10px;word-break:break-all}
details.more{margin-top:14px;border-top:1px solid var(--line);padding-top:10px}
details.more summary{cursor:pointer;font-weight:700;font-size:14px;color:var(--muted)}
.hidden-next{margin-top:14px;border-radius:18px;padding:12px 14px;background:#FFF8E6;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.hidden-next p{margin:0;flex:1 1 200px}
.mask{font-weight:700;color:var(--fr);background:var(--fr-soft);display:inline-block;padding:6px 12px;border-radius:12px;margin:0 0 10px}
.reveal{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:16px 0 6px}
.reveal div{background:#FAF8F5;border-radius:16px;padding:10px}
.reveal small{display:block;font-size:12px;color:var(--muted)}
.reveal b{display:block;font-size:17px;line-height:1.35;margin-top:4px}
.wxtip{font-weight:800;font-size:15px;color:var(--fr);background:var(--fr-soft);border-radius:12px;padding:10px;margin:4px 0 0}
.poledesc{font-size:13px;color:var(--muted);margin:4px 0 0!important;line-height:1.55}
.headline.serious{font-size:17px;font-weight:600;line-height:1.7}
details.combine{margin:14px 0 0}
details.combine summary{list-style:none;cursor:pointer}
details.combine summary::-webkit-details-marker{display:none}
details.combine[open] summary{display:none}
.combo{background:linear-gradient(150deg,#FFF6F1,#F1EEFF);border-radius:20px;padding:16px 16px 12px;text-align:left;animation:fade .3s ease}
.combotype{font-size:24px;font-weight:800;margin:2px 0 6px}
.combodims{list-style:none;padding:0;margin:10px 0}
.combodims li{font-size:14px;padding:8px 0;border-top:1px solid rgba(30,27,46,.08)}
/* Docs */
.doc h1{font-size:28px;margin-top:10px}
.doc h2{font-size:18px;margin-top:28px}
.doc ul,.doc ol{padding-left:1.3em}
.doc li{margin:.3em 0}
.doc .refs li{margin:.7em 0;font-size:14.5px}
.doc .note{font-size:13px;color:var(--muted)}
.stats table{border-collapse:collapse;width:100%;font-size:14px;font-family:"Inter",sans-serif}
.stats td,.stats th{border-bottom:1px solid var(--line);padding:6px 8px;text-align:right}
.stats th:first-child,.stats td:first-child{text-align:left}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
`;
