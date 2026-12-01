{
/* ---------- 随机：mulberry32 + 派生种子（不使用 Math.random） ---------- */
function fmix(h){h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0}
function hash(){var h=0x811c9dc5;for(var i=0;i<arguments.length;i++){var s=String(arguments[i]);for(var j=0;j<s.length;j++){h^=s.charCodeAt(j);h=Math.imul(h,16777619)}h^=0xff;h=Math.imul(h,16777619)}return fmix(h>>>0)}
function mulberry(a){return function(){a=(a+0x6D2B79F5)|0;var t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function sub(){return mulberry(hash.apply(null,[S.seed].concat([].slice.call(arguments))))}
var B32='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function codeOf(seed,wi){wi=wi||0;var v=seed>>>0,c='';for(var i=0;i<7;i++){c=B32[v&31]+c;v=Math.floor(v/32)}c+=B32[wi&31]+B32[hash(seed,wi,'rj')%32];return 'RJ-'+c.slice(0,5)+'-'+c.slice(5)}
function decodeCode(s){s=String(s||'').toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');if(s.indexOf('RJ')===0)s=s.slice(2);if(s.length!==9)return null;var v=0;for(var i=0;i<7;i++){var d=B32.indexOf(s[i]);if(d<0)return null;v=v*32+d}if(v>4294967295)return null;var wi=B32.indexOf(s[7]);if(wi<0||wi>WISHES.length)return null;if(B32[hash(v>>>0,wi,'rj')%32]!==s[8])return null;return{seed:v>>>0,wish:wi?WISHES[wi-1]:null}}
function wishIdx(w){return w?WISHES.indexOf(w)+1:0}
function freshSeed(){var t=Date.now(),p=(typeof performance!=='undefined'?performance.now():0);return hash(t,p,tapX,tapY,lives.length)}
var tapX=0,tapY=0;document.addEventListener('pointerdown',function(e){tapX=e.clientX|0;tapY=e.clientY|0});

/* ---------- 数据与参数 ---------- */
var DATA={urban:0.6789,he:0.613,e0:79.25,marry:28.67,incU:56502,incR:24456};
var STAGES=[
  {n:'降生',a:0,b:0},{n:'童年',a:1,b:17},{n:'起步',a:18,b:24},{n:'立业',a:25,b:34},
  {n:'当家',a:35,b:44},{n:'中年',a:45,b:59},{n:'初老',a:60,b:69},{n:'晚年',a:70,b:104}];
var SKY=['#F3C969','#F6D98A','#9CC3D5','#9CC3D5','#B8C4CC','#E89B5B','#7A84A8','#2E3350'];
var WISHES=[
  {id:'rich',t:'出生在大城市的宽裕家庭',d:'起点不错，家里什么都替你想好了。',set:{urban:true,q:5}},
  {id:'artist',t:'年少成名的画家',d:'做喜欢的事，被很多人看见。',set:{path:'artist',job:'artist'}},
  {id:'shop',t:'在海边开一家小店',d:'慢一点，有海风。',set:{path:'shop',job:'shop'}},
  {id:'travel',t:'一个人，自由地走遍世界',d:'不被任何人绑住。',set:{path:'travel',solo:true}},
  {id:'doctor',t:'成为一名医生',d:'受人尊敬，收入稳定。',set:{path:'doctor',job:'doctor',minWork:6}},
  {id:'family',t:'早早成家，儿孙满堂',d:'热热闹闹的一大家子。',set:{path:'family'}},
  {id:'phd',t:'读到博士，做研究',d:'把一个问题想得比谁都深。',set:{path:'phd',job:'phd'}}];
var QUOTES={
  early:['这一生很短，但它确实发生过，被人好好地爱过。','有些事情不由你决定，比如天气；有些事情由你决定，比如出门时带不带伞。'],
  divorce:['有些人陪你走一段，路分开了，走过的那段还在。'],
  work:['你把最好的时间给了工作，它也回报了你。只是有些晚饭，再也补不回来。'],
  family:['你的一生里，有几十个人记得你的名字，有几个人记得你的笑声。'],
  long:['活得久，是运气；活得好，是你和身边的人一起做到的。','逝者如斯夫，不舍昼夜。——《论语·子罕》'],
  moved:['你离开了家乡，家乡也一直没有离开你。','人生到处知何似，应似飞鸿踏雪泥。——苏轼'],
  wish:['你得到了想要的那种人生，也得到了它附带的一切。'],
  solo:['一个人生活，也可以把日子过得很满。'],
  base:['起点是抽到的，路是自己一步步走出来的。','很多年后你才发现，那天下午的选择，比你想的要重要。','莫听穿林打叶声，何妨吟啸且徐行。——苏轼']};

/* ---------- 联合国 WPP 2024（232 个国家和地区，2023 年估计值；CC BY 3.0 IGO），数据在 data.js ---------- */
var RAW=window.RJ_WPP;
var WORLD={births:RAW.world.births,e0:RAW.world.e0,tfr:RAW.world.tfr};
/* 暂不作为出生地的国家和地区（数据也已从 data.js 移除） */
var SKIP={158:1,344:1,446:1,408:1,376:1,760:1,368:1,364:1,4:1,887:1,729:1,728:1,706:1,434:1,804:1,643:1,104:1,422:1,332:1,466:1,854:1,562:1,140:1,180:1,196:1,292:1};
var COUNTRIES=RAW.c.filter(function(r){return !SKIP[r[0]]}).map(function(r){return{code:r[0],name:r[1],region:r[2],b:r[3],births:r[4],srb:r[5],tfr:r[6],e0:[r[7],r[8]],qx:[r[9],r[10]]}}).sort(function(x,y){return y.births-x.births});
/* 模型参数（不是统计数据，待接入世界银行 / UNESCO）：城镇比例、上大学的大致概率。中国用统计公报；其余按预期寿命粗略估计 */
var PARAM0={156:{u:DATA.urban,uni:DATA.he},840:{u:.8,uni:.6},392:{u:.9,uni:.6},276:{u:.75,uni:.55},250:{u:.8,uni:.6},620:{u:.65,uni:.55},152:{u:.85,uni:.55},
  76:{u:.85,uni:.35},484:{u:.8,uni:.35},704:{u:.4,uni:.3},360:{u:.55,uni:.3},608:{u:.5,uni:.3},818:{u:.43,uni:.3},356:{u:.36,uni:.28},50:{u:.4,uni:.2},586:{u:.38,uni:.12},
  566:{u:.53,uni:.12},231:{u:.23,uni:.1},404:{u:.29,uni:.12},344:{u:1,uni:.5},446:{u:1,uni:.5}};
function param(c){if(PARAM0[c.code])return PARAM0[c.code];var e=(c.e0[0]+c.e0[1])/2;return{u:Math.max(.15,Math.min(.92,.2+(e-55)*.025)),uni:Math.max(.05,Math.min(.65,(e-55)*.025))}}
/* ---------- 地方：中国各地 + 其他国家和地区的生活细节（原创文字；只写食物、天气、风景、日常） ---------- */
var CN_CITY=[
 {n:'武汉',b:'temperate',food:'热干面',k:'每天早上，你跟着大人去巷口「过早」，一碗热干面拌得满嘴芝麻香。',l:['夏天热得像蒸笼，晚上大家搬着竹床到街上睡。','春天，江边的樱花开了，人比花还多。','你学会了坐轮渡过江，风很大。']},
 {n:'上海',b:'coast',food:'生煎包',k:'弄堂里，隔壁阿婆总会塞给你一块糖。',l:['梅雨季来了，衣服一个星期都晾不干。','周末去江边吹风，对岸的楼一年比一年高。','早上排队买生煎，烫得直吸气。']},
 {n:'北京',b:'temperate',food:'炸酱面',k:'胡同口的大爷教你认鸽子。',l:['秋天的银杏黄了一整条街。','冬天屋里有暖气，窗户上结了一层雾。','春天刮了几场大风，嘴里都是沙子。']},
 {n:'广州',b:'tropical',food:'早茶点心',k:'周末全家去喝早茶，你一个人能吃三笼虾饺。',l:['回南天来了，墙上地上都在冒水。','夏天的雨来得快，走得也快。','街坊们在榕树下聊了一整个下午。']},
 {n:'成都',b:'temperate',food:'火锅',k:'外婆带你去茶馆，一坐就是一下午。',l:['一年里难得见几次大太阳，出太阳那天全城都去晒。','朋友聚会，十次有八次是火锅。','日子过得慢悠悠的。']},
 {n:'重庆',b:'mountain',food:'小面',k:'你家住在坡上，上学要爬好多级台阶。',l:['轻轨从楼里穿过去，你早就见怪不怪了。','一碗小面，是你每天早上的开始。','雾很大的早晨，对面的山看不见了。']},
 {n:'西安',b:'temperate',food:'肉夹馍',k:'放学路过城墙根，你总要买一个肉夹馍。',l:['周末骑车上城墙，绕了一大圈。','你吃面的本事，家里没人比得过。','秋天下了一场雨，空气里都是土的味道。']},
 {n:'杭州',b:'coast',food:'片儿川',k:'春天，爸妈带你去湖边放风筝。',l:['梅雨季，空气湿得能拧出水来。','新茶下来了，家里飘着茶香。','湖边散步的人里，常常有你。']},
 {n:'长沙',b:'temperate',food:'米粉',k:'早上一碗米粉，是一天里最重要的事。',l:['晚上的夜宵摊，比白天还热闹。','夏天的江风也是热的。','你吃辣的本事，是从小练出来的。']},
 {n:'哈尔滨',b:'cold',food:'红肠',k:'冬天，你在院子里堆了一个比你还高的雪人。',l:['零下三十度的早上，睫毛都冻上了霜。','冬天的冰灯一年比一年漂亮。','夏天很短，所以大家都特别珍惜。']},
 {n:'南京',b:'temperate',food:'鸭血粉丝汤',k:'梧桐树的影子铺满了你上学的路。',l:['夏天热得不想出门。','冬天湿冷，冷到骨头里。','路边的梧桐叶落了一地。']},
 {n:'厦门',b:'coast',food:'沙茶面',k:'你在海边捡了一口袋贝壳。',l:['傍晚，天边的云是橙色的。','海风一年四季都吹着。','你学会了游泳，夏天总泡在海里。']},
 {n:'郑州',b:'temperate',food:'烩面',k:'你家楼下的烩面馆，开了二十年。',l:['麦收的时候，城外一片金黄。','冬天的风很硬。','火车站人来人往，你常常想它们都去了哪里。']},
 {n:'深圳',b:'tropical',food:'肠粉',k:'楼下的小公园里，全是和你一样大的孩子。',l:['这座城市很年轻，身边的人都来自天南地北。','夏天的雨说来就来。','周末去海边，人挤人。']},
 {n:'天津',b:'coast',food:'煎饼果子',k:'早上排队买煎饼果子，摊主跟每个人都能聊两句。',l:['河边总有人在钓鱼。','冬天的海风吹得人直缩脖子。','街坊说话都带着笑。']},
 {n:'沈阳',b:'cold',food:'鸡架',k:'冬天放学，你在结冰的路上一路滑回家。',l:['大雪下了一夜，第二天全楼的人一起铲雪。','夏天的夜市，烤串的烟飘了一条街。','暖气来的那天，屋里一下子活了过来。']},
 {n:'长春',b:'cold',food:'锅包肉',k:'冬天的早晨，你家窗户上结满了冰花。',l:['秋天的落叶厚得能埋住脚。','冬天去公园看冰雕。','夏天很凉快，蚊子也少。']},
 {n:'济南',b:'temperate',food:'把子肉',k:'你家附近有一眼泉，夏天的水是凉的。',l:['夏天去泉边打水的人排着队。','秋天的山上，红叶很好看。','冬天难得下一场雪，全城都很高兴。']},
 {n:'青岛',b:'coast',food:'海鲜大排档',k:'你小时候最喜欢去海边赶海。',l:['夏天的海边人山人海。','老城的红瓦屋顶，在坡上一层一层。','冬天的海雾，把整座城都包住了。']},
 {n:'合肥',b:'temperate',food:'小龙虾',k:'夏天的夜里，一家人在楼下吃小龙虾。',l:['梅雨季，雨一下就是半个月。','湖边的风很大。','这座城市每年都在长高。']},
 {n:'南昌',b:'temperate',food:'拌粉',k:'早上一碗拌粉，配一碗瓦罐汤。',l:['夏天热得出奇。','江边的楼上，晚上亮起了灯。','冬天没有暖气，大家都穿得很厚。']},
 {n:'福州',b:'coast',food:'鱼丸',k:'巷子里的老榕树，比你家的房子还老。',l:['雨天，全家在屋里包了一下午鱼丸。','夏天又湿又热。','你从小就会说一点本地话。']},
 {n:'昆明',b:'mountain',food:'过桥米线',k:'这里一年四季都像春天，你很少穿厚衣服。',l:['冬天有很多海鸥从远方飞来。','花市里的花，便宜得像菜。','雨季的雨，下一阵就停。']},
 {n:'贵阳',b:'mountain',food:'肠旺面',k:'夏天很凉快，你家亲戚都来避暑。',l:['山城的路弯弯绕绕。','雨下得很勤，但不大。','早上一碗面，是一天的开始。']},
 {n:'南宁',b:'tropical',food:'老友粉',k:'路边的芒果树上，挂满了芒果。',l:['夏天很长，冬天很短。','街上到处都是绿树。','夜市的糖水，一碗接一碗。']},
 {n:'海口',b:'tropical',food:'清补凉',k:'你从小就在海边长大，皮肤晒得黝黑。',l:['夏天的海边，有很多放风筝的人。','椰子树下总有人在乘凉。','冬天也只穿一件短袖。']},
 {n:'太原',b:'temperate',food:'刀削面',k:'你看面馆师傅削面，一看就是半天。',l:['冬天的风又干又冷。','醋的味道，是家里的味道。','秋天的天特别蓝。']},
 {n:'石家庄',b:'temperate',food:'驴肉火烧',k:'放学路上，你总要买一个火烧。',l:['冬天常常是灰蒙蒙的。','夏天的夜晚，广场上有人跳舞。','这座城市在一年年变大。']},
 {n:'兰州',b:'arid',food:'牛肉面',k:'早上一碗牛肉面，是这座城市的开始。',l:['黄河从城中间流过。','夏天的瓜果特别甜。','风沙大的日子，出门要戴口罩。']},
 {n:'呼和浩特',b:'cold',food:'烧麦',k:'早上一笼烧麦，配一碗热茶。',l:['城外就是大草原，夏天绿得发亮。','冬天很冷，但天很蓝。','你学会了骑马，虽然只骑过一次。']},
 {n:'苏州',b:'coast',food:'苏式汤面',k:'你家门口就是小河，河上有石桥。',l:['园林里的假山，你钻了无数遍。','梅雨季，青石板路总是湿的。','早上一碗汤面，要配一块大排。']},
 {n:'大连',b:'coast',food:'海鲜',k:'夏天，你常常在海边捡海星。',l:['海边的风，一年四季都在吹。','坡道很多，骑车很累。','冬天的海，是灰蓝色的。']}];
var CN_RURAL=[
 {n:'东北的一个村子',b:'cold',food:'冻梨',k:'冬天，一家人挤在热炕上，窗外是没膝的大雪。',l:['过年杀了年猪，全村人都来吃。','春天化雪，路上全是泥。','冬天的冻梨，要放在凉水里化开才能吃。']},
 {n:'江南的一个水乡',b:'coast',food:'青团',k:'你在河边看大人摇船。',l:['清明前后，家家户户做青团。','梅雨季，石板路总是湿的。','夏天的晚上，河边全是乘凉的人。']},
 {n:'四川山里的一个村子',b:'mountain',food:'腊肉',k:'你跟着大人去镇上「赶场」，看什么都新鲜。',l:['山上的梯田一层一层，秋天是金色的。','腊月里，家家户户熏腊肉。','雨后的竹林里能找到很多笋。']},
 {n:'河南的一个村子',b:'temperate',food:'蒸馍',k:'麦收的时候，你在麦垛上跑来跑去。',l:['六月麦子熟了，全家都下地。','冬天的晚上，大家围着火炉拉家常。','村口的大槐树下，总有人在下棋。']},
 {n:'湖南山里的一个村子',b:'mountain',food:'擂茶',k:'你放学要走一个小时的山路。',l:['油菜花开的时候，整座山都是黄的。','山里的雾，早上来，中午散。','过年的时候，在外打工的人都回来了。']},
 {n:'黄土高原上的一个村子',b:'arid',food:'油泼面',k:'你家住在窑洞里，冬暖夏凉。',l:['风一吹，满天都是黄土。','一场雨下来，大家都很高兴。','你学会了唱几句当地的老调子。']},
 {n:'广东的一个侨乡',b:'tropical',food:'艾糍',k:'村里的老房子，墙上还有百年前的雕花。',l:['春节的时候，从远方回来的亲戚带来了很多故事。','荔枝熟了，满树通红。','你帮着家里摘香蕉，一串比你还重。']},
 {n:'山东的一个海边渔村',b:'coast',food:'鱼肉饺子',k:'你很小就跟着大人去码头等渔船回来。',l:['开海的日子，整个村子都忙起来。','冬天的海风很硬。','晒鱼干的味道，飘满了整个村子。']},
 {n:'云南的一个山村',b:'mountain',food:'饵块',k:'你家门口就能看见雪山。',l:['雨季来了，山上长出了很多菌子。','赶集的日子，山路上全是人。','茶树在山坡上一排一排。']},
 {n:'江西的一个茶村',b:'mountain',food:'米粉',k:'春天，你跟着妈妈去山上采茶。',l:['清明前的茶最贵。','山里的溪水，夏天也是凉的。','冬天，大家围着炭盆烤火。']}];
var COUNTRY_FLAVOR={
 158:{u:'一座海边的城市',r:'一个山脚下的小镇',food:'夜市小吃',l:['夜市的灯一亮，整条街都香了。','雨天，家里煮了一锅热汤。','你骑着机车，穿过一条条小巷。']},
 344:{u:'一座高楼林立的海港城市',r:'一个海边的小村',food:'菠萝包',l:['茶餐厅的菠萝包，要配一杯奶茶。','你每天坐叮叮车上学。','周末，你们一家去海边的步道散步。']},
 446:{u:'一座小小的海边城市',r:'一个海边的老街区',food:'葡式蛋挞',l:['老街的石板路，又窄又弯。','你家楼下的蛋挞，刚出炉的最好吃。','夏天的海风，吹着湿湿的咸味。']},
 356:{u:'一座热闹的大城市',r:'一个种水稻的村子',food:'街边的奶茶',l:['雨季来了，街道变成了小河。','街边的奶茶，一杯接一杯。','夏天最热的时候，热风吹得人睁不开眼。']},
 566:{u:'一座很大的海边城市',r:'一个种木薯的村子',food:'番茄焗饭',l:['市场上的人很多，声音很大。','雨季和旱季，是一年最重要的两件事。','家里的大锅饭，总是一群人一起吃。']},
 586:{u:'一座很大的城市',r:'一个种小麦的村子',food:'刚出炉的烤饼',l:['街上的孩子们在空地上打板球。','夏天热得出奇。','早上的烤饼，是刚从炉子里拿出来的。']},
 360:{u:'一座热带的大城市',r:'一个种椰子的村子',food:'炒饭',l:['每天下午都有一场大雨。','你会骑摩托车的时候，比会写字还早。','路边的炒饭摊，是你最常去的地方。']},
 231:{u:'一座高原上的城市',r:'一个高原上的村子',food:'刚煮好的咖啡',l:['高原的早上很冷，中午又很晒。','家里来客人，要煮一壶咖啡。','你跑步很快，很多人说你可以去参加比赛。']},
 840:{u:'一座大城市的郊区',r:'一个种玉米的小镇',food:'周末的烤肉',l:['你每天坐黄色的校车上学。','秋天，满地都是落叶。','开车去哪里都要很久。']},
 76:{u:'一座海边的大城市',r:'一个内陆的小镇',food:'黑豆饭',l:['周末，大家都去海边。','街上的空地，永远有人在踢球。','周末的海滩上，总有人在打沙滩排球。']},
 50:{u:'一座很大的城市',r:'一个河边的村子',food:'米饭配鱼',l:['雨季的时候，河水涨得很高，孩子们在岸边看船。','你学会了划小船。','米饭配鱼，是家里最常见的一顿饭。']},
 818:{u:'一座大河边的城市',r:'一个大河边的村子',food:'豆子饼',l:['夏天热得出奇，大家等到晚上才出门。','你常常坐在河边看船。','早上的豆子饼，又香又烫。']},
 608:{u:'一座海边的大城市',r:'一个海岛上的村子',food:'烤鱼',l:['雨季来了，屋檐下挂满了雨帘。','你很小就学会了游泳。','街上的小巴，花花绿绿的。']},
 484:{u:'一座高原上的大城市',r:'一个种玉米的村子',food:'玉米饼',l:['家里每天都做玉米饼。','节日的时候，整条街都挂满了彩纸。','中午的太阳很晒，下午大家都歇一会儿。']},
 704:{u:'一座摩托车很多的城市',r:'一个种水稻的村子',food:'一碗河粉',l:['早上一碗河粉，坐在路边的小板凳上吃。','街上的摩托车像河一样流。','雨季的午后，雨下得又急又大。']},
 392:{u:'一座很大的城市',r:'一个海边的小镇',food:'妈妈做的便当',l:['春天，学校门口的樱花开了。','你每天坐电车上学，车上很安静。','夏天的夜里，远处有人在放烟火。']},
 276:{u:'一座有很多老房子的城市',r:'一个森林边的小镇',food:'早上的面包',l:['冬天很长，下午四点天就黑了。','周末全家去森林里散步。','早上的面包店，排着长长的队。']},
 250:{u:'一座很大的城市',r:'一个种葡萄的小镇',food:'刚出炉的面包',l:['楼下的面包店，每天早上都飘着香味。','夏天的假期很长。','广场上的咖啡馆，总坐满了人。']},
 404:{u:'一座高原上的城市',r:'一个草原边的村子',food:'玉米糊',l:['草原上的日落，红得像火。','你跑步很快，常常跑在最前面。','雨季来了，草一下子绿了。']},
 620:{u:'一座海边的老城',r:'一个海边的小镇',food:'蛋挞',l:['海风一年四季都吹着。','你家楼下的小店卖最好吃的蛋挞。','老城的石板路，又陡又滑。']},
 152:{u:'一座山脚下的大城市',r:'一个山谷里的小镇',food:'玉米派',l:['抬头就能看见远处的雪山。','学校的操场上，抬头就能看见雪山。','葡萄园在山谷里铺开一大片。']},
 410:{u:'一座很大的城市',r:'一个海边的小镇',food:'泡菜汤',l:['冬天，全家一起腌了一缸泡菜。','你每天晚上都在补习班待到很晚。','秋天的山上，红叶漫山遍野。']},
 643:{u:'一座很大的城市',r:'一个森林边的村子',food:'红菜汤',l:['冬天的雪，可以一直下到四月。','夏天全家去郊外的小木屋住几周。','森林里能采到很多蘑菇。']},
 826:{u:'一座很大的城市',r:'一个丘陵间的小镇',food:'下午茶',l:['雨说下就下，大家都习惯了。','周末去公园喂鸭子。','下午茶的时候，奶奶会拿出饼干。']},
 380:{u:'一座有很多老房子的城市',r:'一个山丘上的小镇',food:'番茄面',l:['奶奶做的番茄面，是你最想念的味道。','广场上的喷泉边，总有很多人。','夏天热得大家都去海边。']},
 724:{u:'一座阳光很好的城市',r:'一个种橄榄的小镇',food:'海鲜饭',l:['晚饭总是很晚才开始。','夏天的午后，街上空荡荡的。','节日的晚上，广场上有人跳舞。']},
 792:{u:'一座跨着海峡的大城市',r:'一个种榛子的村子',food:'烤饼配红茶',l:['红茶一天要喝好几杯。','海峡上的船来来往往。','集市上的香料，堆得像小山。']},
 764:{u:'一座热闹的大城市',r:'一个种水稻的村子',food:'酸辣汤',l:['雨季的下午，雨来得快走得也快。','夜市里的小吃，你一样一样吃过去。','雨季来的时候，街上一下子凉快了。']},
 36:{u:'一座海边的大城市',r:'一个草原上的牧场',food:'周末的烧烤',l:['夏天在十二月，过年的时候在海边。','你很小就学会了冲浪。','牧场离最近的邻居，开车要一个小时。']},
 124:{u:'一座很大的城市',r:'一个湖边的小镇',food:'枫糖煎饼',l:['冬天很长，湖面结了厚厚的冰。','你学会了滑冰，比走路还稳。','秋天的枫叶，红得像火。']},
 710:{u:'一座山脚下的海边城市',r:'一个草原上的小村',food:'烤肉卷',l:['抬头就是一座平顶的大山。','周末全家去海边烧烤。','草原上的日落，你看了很多年也没看够。']}};
var REGION_FLAVOR={
 af:{u:'一座热闹的城市',r:'一个村子',food:'玉米糊和豆子',l:['雨季来的时候，整个村子都高兴起来。','集市上的布，颜色鲜艳得晃眼。','晚上，大家坐在树下听老人讲故事。']},
 mena:{u:'一座古老的城市',r:'一个绿洲边的村子',food:'刚烤好的大饼',l:['夏天很热，大家等到傍晚才出门。','集市里的香料，香得让人打喷嚏。','晚上的风终于凉了下来。']},
 sa:{u:'一座热闹的城市',r:'一个种稻子的村子',food:'米饭和咖喱',l:['雨季来了，路上全是水。','街上的小摊，从早到晚都有人。','节日的晚上，家家户户点起了灯。']},
 ea:{u:'一座很大的城市',r:'一个山脚下的村子',food:'热汤面',l:['冬天很冷，夏天很热。','你每天很早就去上学。','节日的时候，一大家子人聚在一起吃饭。']},
 se:{u:'一座热带的城市',r:'一个种稻子的村子',food:'米粉',l:['每天下午都有一场雨。','街边的小吃摊，一直开到深夜。','你很小就学会了游泳。']},
 ca:{u:'一座草原边的城市',r:'一个山谷里的村子',food:'抓饭',l:['夏天很干，冬天很冷。','集市上的瓜，甜得流汁。','远处的雪山，一年四季都是白的。']},
 eu:{u:'一座有很多老房子的城市',r:'一个森林边的小镇',food:'刚出炉的面包',l:['冬天的天黑得很早。','周末，全家去郊外散步。','广场上的钟，每个小时都会响。']},
 la:{u:'一座热闹的城市',r:'一个山间的小镇',food:'玉米饼和豆子',l:['节日的时候，整条街都挂满了彩旗。','空地上永远有人在踢球。','午后的阳光很晒，大家都歇一会儿。']},
 cb:{u:'一座海边的小城',r:'一个海岛上的村子',food:'烤鱼和米饭',l:['傍晚的海风，吹得椰子树沙沙响。','你在海边长大，天天都在水里。','晚上，街上有人弹琴唱歌。']},
 na:{u:'一座很大的城市',r:'一个平原上的小镇',food:'周末的烤肉',l:['冬天的雪下得很大。','开车去哪里都要很久。','秋天，满地都是落叶。']},
 oc:{u:'一座海边的城市',r:'一个海岛上的村子',food:'椰子和烤鱼',l:['海就在家门口。','雨季的晚上，大家都待在家里听雨。','你很小就学会了划独木舟。']}};
/* ---------- 像素绘制 ---------- */
var cv=document.getElementById('sc'),g=cv.getContext('2d');g.imageSmoothingEnabled=false;
var SPR={
 adult:['...hhhhhh...','..hhhhhhhh..','..hssssssh..','..sessssess.','..ssssssss..','...ssssss...','....ssss....','..cccccccc..','.cccccccccc.','.sccccccccs.','.sccccccccs.','..pppppppp..','..ppp..ppp..','..ppp..ppp..','..ppp..ppp..','..kkk..kkk..'],
 adultB:['...hhhhhh...','..hhhhhhhh..','..hssssssh..','..sessssess.','..ssssssss..','...ssssss...','....ssss....','..cccccccc..','.cccccccccc.','.sccccccccs.','.sccccccccs.','..pppppppp..','..ppp..ppp..','.ppp....ppp.','.pp......pp.','.kk......kk.'],
 kidB:['..hhhhhh..','.hhhhhhhh.','.hssssssh.','.sesssses.','..ssssss..','.cccccccc.','scccccccs.','.cccccccc.','.pp....pp.','.pp....pp.','.kk....kk.'],
 kid:['..hhhhhh..','.hhhhhhhh.','.hssssssh.','.sesssses.','..ssssss..','.cccccccc.','scccccccs.','.cccccccc.','..pp..pp..','..pp..pp..','..kk..kk..'],
 baby:['..hhhh..','.ssssss.','.esssse.','.ssssss.','cccccccc','cccccccc','.cccccc.']};
(function(){var HF=['...hhhhhh...','..hhhhhhhh..','.hhsssssshh.','.hsessssesh.','.hssssssssh.','.hhsssssshh.','.hh.ssss.hh.'];
  SPR.adultF=HF.concat(SPR.adult.slice(7));SPR.adultFB=HF.concat(SPR.adultB.slice(7));
  var KF=SPR.kid.slice();KF[2]='hhsssssshh';KF[4]='h.ssssss.h';SPR.kidF=KF;var KFB=SPR.kidB.slice();KFB[2]=KF[2];KFB[4]=KF[4];SPR.kidFB=KFB})();
function spr(name,x,y,pal,flip,alpha){var m=SPR[name];g.globalAlpha=alpha==null?1:alpha;for(var r=0;r<m.length;r++)for(var c=0;c<m[r].length;c++){var k=m[r][flip?m[r].length-1-c:c];if(k==='.')continue;g.fillStyle=pal[k]||'#3B3540';g.fillRect(x+c,y+r,1,1)}g.globalAlpha=1}
function pal(h,c,s){return{h:h,s:s||'#F2CDA8',e:'#3B3540',c:c,p:'#3B3540',k:'#3B3540'}}
function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function bodyFor(age){return age<3?'baby':age<14?'kid':'adult'}

var LAMP=1;
function drawRoom(){
  rect('#2E3350',0,0,180,112);
  rect('#3C5F7D',18,14,52,40);rect('#7A84A8',20,16,48,36);
  for(var i=0;i<14;i++){var r=mulberry(hash('star',i));rect('#EEF2F3',21+(r()*46|0),17+(r()*20|0),1,1)}
  rect('#2E3350',43,16,2,36);rect('#2E3350',20,33,48,2);
  rect('#5b4a3f',0,84,180,28);rect('#9B7048',96,62,70,6);rect('#6E4630',100,68,4,22);rect('#6E4630',158,68,4,22);
  rect(LAMP>.5?'#F3C969':'#6B6070',140,44,10,6);rect('#C8A35F',144,50,2,12);g.globalAlpha=.18*LAMP;rect('#F3C969',112,40,66,30);g.globalAlpha=1;
  rect(LAMP>.8?'#9CC3D5':'#3C5F7D',112,50,20,12);rect('#3B3540',111,49,22,1);rect('#3B3540',120,62,4,2);
  spr('adult',112,58,pal('#3B3540','#C8604E'));rect('#6B6070',108,72,22,4);rect('#6B6070',110,76,3,10);
  LIGHT={glows:[{x:145,y:47,r:34,a:.75*LAMP},{x:122,y:56,r:14,a:.35*Math.max(0,LAMP*5-4),c:'#9CC3D5'}],threads:[],sun:{x:44,y:30,r:30,a:.25,c:'#9AA6C8'}};
  lives.forEach(function(l,i){rect(['#F4ECD8','#E6D9BC','#C9B793'][i%3],20+i*9,64-(i%2)*2,7,9);rect('#3B3540',20+i*9,64-(i%2)*2,7,1)});
}
var JOBC={doctor:'#EEF2F3',coder:'#6B6070',worker:'#3C5F7D',chef:'#EEF2F3',farmer:'#9B7048',athlete:'#C8604E',teacher:'#7A84A8',driver:'#9B7048',office:'#3B3540',shop:'#E89B5B',artist:'#6E9A5A',phd:'#5E8FAF'};
var SEASON_GROUND=['#A9C47F','#6E9A5A','#C8A35F','#EEF2F3'];
function snowy(){return S.biome==='cold'||S.biome==='temperate'||S.biome==='mountain'}
function tree(x,y,season){
  var b=S.biome;
  if(b==='tropical'){rect('#7A5A3A',x+3,y+2,2,14);rect('#7A5A3A',x+4,y,2,4);g.fillStyle='#3F6248';[[-6,0],[6,0],[-4,-3],[4,-3],[0,-4]].forEach(function(d){g.fillRect(x+4+d[0]-(d[0]<0?0:0),y+d[1],Math.abs(d[0])||2,2)});rect('#6E9A5A',x+1,y-1,7,2);return}
  if(b==='arid'){rect('#6E9A5A',x+3,y+6,3,10);rect('#6E9A5A',x,y+8,2,4);rect('#6E9A5A',x+7,y+9,2,3);return}
  if(b==='cold'||b==='mountain'){var c=season===3?'#D5DCE0':'#3F6248';rect(c,x+3,y,2,2);rect(c,x+2,y+2,4,3);rect(c,x+1,y+5,6,3);rect(c,x,y+8,8,4);rect('#6E4630',x+3,y+12,2,4);if(season===3){rect('#EEF2F3',x+2,y+2,4,1);rect('#EEF2F3',x+1,y+5,6,1);rect('#EEF2F3',x,y+8,8,1)}return}
  rect('#6E4630',x+3,y+8,2,8);
  if(season===3){rect('#6E4630',x+1,y+4,1,5);rect('#6E4630',x+6,y+3,1,6);rect('#6E4630',x+2,y+6,4,1);return}
  rect(['#E7A9B8','#3F6248','#D98A3D'][season],x,y,8,9);rect(['#F2CDD5','#6E9A5A','#E8B04A'][season],x+1,y+1,4,3);
}
function landmark(kind,x){
  var gy=76;
  if(kind==='school'){rect('#E6D9BC',x,gy-30,54,30);rect('#C8604E',x-2,gy-33,58,4);for(var i=0;i<4;i++){rect('#9CC3D5',x+5+i*12,gy-24,7,6);rect('#9CC3D5',x+5+i*12,gy-13,7,6)}rect('#F4ECD8',x+23,gy-42,8,9);rect('#3B3540',x+26,gy-40,1,4);rect('#3B3540',x+26,gy-37,3,1)}
  else if(kind==='clinic'){rect('#EEF2F3',x,gy-28,44,28);rect('#B8C4CC',x,gy-30,44,3);rect('#4FA3A0',x+18,gy-24,8,2);rect('#4FA3A0',x+21,gy-27,2,8);for(var j=0;j<3;j++)rect('#9CC3D5',x+4+j*14,gy-14,8,6);rect('#6B6070',x+18,gy-8,8,8)}
  else if(kind==='office'){rect('#3C5F7D',x+6,gy-58,30,58);for(var a=0;a<9;a++)for(var bx=0;bx<3;bx++)rect((a+bx)%3?'#9CC3D5':'#F3C969',x+10+bx*8,gy-54+a*6,5,3)}
  else if(kind==='home'){rect('#E6D9BC',x+4,gy-20,34,20);g.fillStyle='#C8604E';g.beginPath();g.moveTo(x,gy-19);g.lineTo(x+21,gy-34);g.lineTo(x+42,gy-19);g.fill();rect('#F3C969',x+10,gy-14,7,6);rect('#6E4630',x+25,gy-12,7,12)}
  else if(kind==='station'){rect('#B8C4CC',x-10,gy-16,70,16);rect('#6B6070',x-14,gy-20,78,4);rect('#F4ECD8',x+20,gy-30,10,10);rect('#3B3540',x+25,gy-28,1,4);rect('#3B3540',x+25,gy-25,3,1);rect('#3B3540',0,gy+14,180,1);rect('#3B3540',0,gy+18,180,1)}
  else if(kind==='factory'){rect('#9B7048',x,gy-22,50,22);g.fillStyle='#7A5A3A';for(var k=0;k<4;k++){g.beginPath();g.moveTo(x+k*12,gy-22);g.lineTo(x+k*12+12,gy-30);g.lineTo(x+k*12+12,gy-22);g.fill()}rect('#6B6070',x+40,gy-44,6,22);for(var m=0;m<4;m++)rect('#F3C969',x+4+m*12,gy-14,6,5)}
  else if(kind==='cafe'){rect('#F4ECD8',x+4,gy-22,38,22);for(var n=0;n<6;n++)rect(n%2?'#F4ECD8':'#C8604E',x+2+n*7,gy-26,7,5);rect('#9CC3D5',x+8,gy-16,14,9);rect('#6E4630',x+28,gy-14,8,14)}
}
function drawLife(){
  var sky=skyAt(S.age),season=S.age%4,now=performance.now();
  rect(sky,0,0,180,112);
  var r=sub('land'),off=(S.scroll||0);
  for(var cl=0;cl<3;cl++){var cx=((cl*70-off*0.15)%220+220)%220-30;rect('rgba(244,236,216,.55)',cx,10+cl*7,22,4);rect('rgba(244,236,216,.55)',cx+5,7+cl*7,12,3)}
  if(S.biome==='mountain'||S.biome==='cold'&&!S.urban){g.fillStyle='rgba(122,132,168,.7)';g.beginPath();g.moveTo(0,64);for(var mx0=0;mx0<=200;mx0+=40){var px=mx0-(off*0.1)%40;g.lineTo(px,64);g.lineTo(px+20,30+(mx0%80?8:0))}g.lineTo(180,64);g.fill();g.fillStyle='#EEF2F3';for(var mx1=0;mx1<=200;mx1+=40){var p2=mx1-(off*0.1)%40+20,pk=30+(mx1%80?8:0);g.beginPath();g.moveTo(p2-5,pk+6);g.lineTo(p2,pk);g.lineTo(p2+5,pk+6);g.fill()}}
  if(S.biome==='arid'){g.fillStyle='#E8C98E';g.beginPath();g.moveTo(0,66);for(var dx=0;dx<=200;dx+=10){var p3=dx-(off*0.2)%60;g.lineTo(p3,60+Math.sin(p3/20)*4)}g.lineTo(180,70);g.lineTo(0,70);g.fill()}
  if(S.biome==='coast'||S.biome==='tropical'&&!S.urban||S.job==='shop'||S.path==='travel'){rect('#5E8FAF',0,62,180,10);rect('#9CC3D5',0,62,180,1);var bxp=((60-off*0.08)%220+220)%220-20;rect('#F4ECD8',bxp,58,10,3);rect('#C8604E',bxp+4,52,1,6);g.fillStyle='#F4ECD8';g.beginPath();g.moveTo(bxp+5,52);g.lineTo(bxp+9,57);g.lineTo(bxp+5,57);g.fill()}
  if(S.urban){for(var i=0;i<9;i++){var h=18+(r()*34|0),w=12+(r()*10|0),x=((i*21-off*0.5)%189+189)%189-12;rect(S.age>=62?'#3C5F7D':'#B8C4CC',x,74-h,w,h);for(var y=78-h;y<70;y+=6)for(var xx=x+2;xx<x+w-2;xx+=4)rect(S.age>=62?'#F3C969':'#EEF2F3',xx,y,2,2)}}
  else{rect(snowy()&&season===3?'#EEF2F3':S.biome==='arid'?'#D9B87A':SEASON_GROUND[season===3?0:season],0,64,180,12);for(var j=0;j<6;j++){var tx=(((r()*170|0)-off*0.6)%190+190)%190-10;tree(tx,52,season)}if(S.biome!=='arid')rect(season===2?'#C8A35F':'#A9C47F',0,72,180,2)}
  if(S.lm)landmark(S.lm,112);
  var topc=S.biome==='arid'?'#B8945A':snowy()&&season===3?'#EEF2F3':S.biome==='tropical'?'#3F6248':SEASON_GROUND[season===3?1:season];
  rect(S.biome==='arid'?'#C8A35F':'#9B7048',0,76,180,36);rect(topc,0,76,180,3);
  if(S.urban)for(var lp=0;lp<4;lp++){var lx=((lp*60-off)%240+240)%240-20;rect('#3B3540',lx,60,1,17);rect('#F3C969',lx-1,59,3,2)}
  for(var st2=0;st2<12;st2++){var sx=((st2*17-off)%204+204)%204-12;rect('rgba(0,0,0,.12)',sx,86,6,1)}
  var me=S.age,mxp=78,base=96,walk=S.walking&&me>=2,wf=walk&&(Math.floor(off/4)%2===1);
  var body=bodyFor(me);if(S.sex===1&&body!=='baby')body+='F';var h0=SPR[body].length;var bodyD=wf&&SPR[body+'B']?body+'B':body;var bob=me<2&&S.walking&&Math.floor(off/6)%2?1:0;
  var hair=me>=60?'#EEF2F3':me>=50?'#B8C4CC':'#3B3540';
  var shirt=me>=23&&S.job&&!S.retired?JOBC[S.job]||'#C8604E':'#C8604E';
  spr(bodyD,mxp,base-h0-bob,pal(hair,shirt,S.skin));
  if(me>=23&&!S.retired&&S.job==='farmer'){rect('#E8C98E',mxp+1,base-h0-1,10,2);rect('#E8C98E',mxp+3,base-h0-3,6,2)}
  if(me>=23&&!S.retired&&S.job==='chef'){rect('#EEF2F3',mxp+3,base-h0-4,6,4)}
  if(me>=75)rect('#6E4630',mxp+12,base-10,1,10);
  var ppl=[],psex=S.sex===1?'':'F';
  if(S.parents.alive&&S.age<75)ppl.push({c:S.parents.close,side:-1,sp:'adult',p:pal(S.age>30?'#EEF2F3':'#6B6070','#5E8FAF')});
  if(S.partner)ppl.push({c:S.partner.close,side:1,sp:'adult'+psex,p:pal('#6E4630','#6E9A5A')});
  S.kids.forEach(function(k,i){var f=sub('ksex',i)()<.49?'F':'';ppl.push({c:k.close,side:i%2?-1:1,sp:(S.age-k.born>=18?'adult':'kid')+f,p:pal('#3B3540','#F3C969')})});
  if(S.friends>0)ppl.push({c:S.friends,side:1,sp:'adult',p:pal('#9B7048','#7A84A8')});
  var used={'-1':0,'1':0},th=[];
  ppl.forEach(function(q){var n=used[q.side]++;var dist=14+n*11+(100-q.c)*0.62;var x=q.side<0?mxp-dist:mxp+dist;var hh=SPR[q.sp].length;var a=q.c<20?.45:1;var spd=wf&&SPR[q.sp+'B']?q.sp+'B':q.sp;spr(spd,Math.round(x),base-hh,q.p,q.c<30&&q.side>0,a);if(q.c>35)th.push({x1:mxp+6,y1:base-h0*0.55,x2:Math.round(x)+SPR[q.sp][0].length/2,y2:base-hh*0.55,a:(q.c-35)/65})});
  if(snowy()&&season===3){for(var sf=0;sf<34;sf++){var fx=(sf*53%180+Math.sin(now/900+sf)*3)|0,fy=((sf*37+now/40*(0.6+sf%3*0.2))%112)|0;rect('#FFFFFF',fx,fy,1,1)}}
  if(S.biome==='tropical'&&season===1){g.fillStyle='rgba(234,242,243,.55)';for(var rn=0;rn<26;rn++){var rx=(rn*41%180),ry=((rn*29+now/9)%112)|0;g.fillRect(rx,ry,1,3)}}
  var sunA=S.age<62?.55:.25;LIGHT={threads:th,glows:[{x:mxp+6,y:base-h0*0.55,r:12,a:.5}].concat(S.urban&&S.age>=62?[{x:30,y:50,r:20,a:.25,c:'#F3C969'},{x:150,y:46,r:22,a:.25,c:'#F3C969'}]:[]).concat(S.lm?[{x:140,y:60,r:24,a:.25,c:'#F3C969'}]:[]),sun:{x:150,y:S.age<20?18:S.age<50?14:S.age<70?60:70,r:60,a:sunA,c:S.age<50?'#FFF1C9':'#F2A97A'}};
  for(var k=1;k<STAGES.length;k++){rect(k<=S.stage?'#F4ECD8':'rgba(244,236,216,.25)',6+(k-1)*12,4,9,6)}
}

var gl=document.getElementById('gl'),gx=gl.getContext('2d'),LIGHT={glows:[],threads:[],sun:null};
var MOTES=[];(function(){var r=mulberry(hash('motes'));for(var i=0;i<22;i++)MOTES.push({x:r(),y:r(),s:.6+r()*1.2,v:.012+r()*.03})})();
var reduceM=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function halo(x,X,Y,R,col,a){if(a<=0)return;var gr=x.createRadialGradient(X,Y,0,X,Y,R);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=Math.min(1,a);x.fillStyle=gr;x.fillRect(X-R,Y-R,R*2,R*2);x.globalAlpha=1}
function paintGlow(x,W,H,t){
  var s=W/180;x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';
  if(LIGHT.sun)halo(x,LIGHT.sun.x*s,LIGHT.sun.y*s,LIGHT.sun.r*s,LIGHT.sun.c,LIGHT.sun.a);
  LIGHT.threads.forEach(function(q){x.strokeStyle='rgba(255,227,176,'+(q.a*.75)+')';x.lineWidth=Math.max(1,s*.55);x.beginPath();x.moveTo(q.x1*s,q.y1*s);var mx=(q.x1+q.x2)/2,lift=6+Math.abs(q.x2-q.x1)*.18;x.quadraticCurveTo(mx*s,(q.y1-lift)*s+Math.sin(t/900+q.x2)*s,q.x2*s,q.y2*s);x.stroke();halo(x,q.x2*s,q.y2*s,7*s,'#FFE3B0',q.a*.5)});
  LIGHT.glows.forEach(function(g){halo(x,g.x*s,g.y*s,g.r*s,g.c||'#FFE3B0',g.a)});
  MOTES.forEach(function(m){var y=((m.y-(t/1000)*m.v)%1+1)%1;halo(x,m.x*W,y*H*.9,m.s*1.6*s,'#FFF1C9',.22)});
  x.globalCompositeOperation='source-over';
}
function glowLoop(t){var d=Math.min(2,window.devicePixelRatio||1),w=Math.round(gl.clientWidth*d),hh=Math.round(gl.clientHeight*d);if(w&&gl.width!==w){gl.width=w;gl.height=hh}paintGlow(gx,gl.width,gl.height,t||0);if(!reduceM)requestAnimationFrame(glowLoop)}
function snapNow(){var c=document.createElement('canvas');c.width=360;c.height=224;var x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(cv,0,0,360,224);var o=document.createElement('canvas');o.width=360;o.height=224;paintGlow(o.getContext('2d'),360,224,performance.now());x.drawImage(o,0,0);return c}
function skyAt(a){var K=[0,10,20,35,50,62,75,92],i=0;while(i<K.length-2&&a>K[i+1])i++;var f=Math.max(0,Math.min(1,(a-K[i])/(K[i+1]-K[i])));function c(s){return[1,3,5].map(function(k){return parseInt(s.substr(k,2),16)})}var A=c(SKY[i]),B=c(SKY[i+1]);return'rgb('+A.map(function(v,k){return Math.round(v+(B[k]-v)*f)}).join(',')+')'}
/* ---------- 状态 ---------- */
var lives=[],S=null,view=document.getElementById('view');
function newLife(seed,wish,custom){
  S={seed:seed,wish:wish||null,stage:0,age:0,path:'',solo:false,minWork:0,urban:false,q:3,edu:'basic',money:0,health:80,heart:60,career:20,
     parents:{alive:true,close:70,age:28},job:'',special:'',studyUntil:0,cd:{},partner:null,kids:[],friends:55,alloc:{w:4,f:3,b:2,s:1},flags:{},log:[],path_:[],peakMoney:0,retireTo:0,cause:'',skin:'#F2CDA8',moved:false,checked:-99,house:0};
  var r=sub('birth');
  var tot=COUNTRIES.reduce(function(s,c){return s+c.births},0),x=r()*tot;S.C=COUNTRIES[COUNTRIES.length-1];
  for(var ci=0;ci<COUNTRIES.length;ci++){x-=COUNTRIES[ci].births;if(x<0){S.C=COUNTRIES[ci];break}}
  S.cn=S.C.code===156;S.sex=r()<S.C.srb/(1+S.C.srb)?0:1;S.urban=r()<param(S.C).u;S.q=1+(r()*5|0);
  var sk={ea:[0,1],se:[1,2],sa:[1,2,3],af:[2,3],mena:[0,1,2],ca:[0,1],eu:[0,0,1],la:[0,1,2,3],cb:[1,2,3],na:[0,1,2,3],oc:[0,1,2,3]}[S.C.region]||[0,1,2,3];S.skin=['#F2CDA8','#D9A47A','#A86E4A','#6E4630'][sk[r()*sk.length|0]];
  if(wish){var w=wish.set;for(var k in w){if(k==='q')S.q=w.q;else if(k==='urban')S.urban=w.urban;else S[k]=w[k]}}
  applyCustom(custom);
  if(S.special==='orphan'){S.parents.alive=false;S.parents.close=0}if(S.special==='left')S.parents.close=35;if(S.special==='single'){S.q=Math.max(1,S.q-1);S.parents.close=78}
  if(S.cn){var L=S.urban?CN_CITY:CN_RURAL;S.place=S.customPlace?(S.customPlace[0]==='c'?CN_CITY:CN_RURAL)[+S.customPlace.slice(1)]:L[r()*L.length|0];S.biome=S.place.b;S.food=S.place.food;S.placeName='中国'+S.place.n}
  else{var F=COUNTRY_FLAVOR[S.C.code]||REGION_FLAVOR[S.C.region]||REGION_FLAVOR.ea;var RB={arid:'一个种小麦的村子',mountain:'一个山谷里的村子',tropical:'一个种稻子的村子',cold:'一个森林边的村子',coast:'一个海边的村子',temperate:'一个平原上的村子'};S.place={k:'',l:F.l,n:S.urban?F.u:(COUNTRY_FLAVOR[S.C.code]?F.r:RB[S.C.b]||F.r)};S.biome=S.C.b;S.food=F.food;S.placeName=S.C.name+'的'+S.place.n}
  S.money=[2000,8000,20000,50000,200000][S.q-1];
  document.getElementById('code').textContent=custom?'定制的假如':codeOf(seed,wishIdx(wish));
}
function clamp(v){return Math.max(0,Math.min(100,v))}
function yearCost(){var base=((S.urban?DATA.incU:DATA.incR)*0.42+0.3*(S.lastInc||0))*(S.age<23?0.5:S.retired?0.8:1);return base+S.kids.filter(function(k){return S.age-k.born<22}).length*16000+S.house+S.alloc.b*700+S.alloc.s*900}
function yearIncome(){
  if(S.age<Math.max(18,S.studyUntil||0))return 0;
  if(S.retired)return S.pension;
  if(S.path==='free'&&S.flags.windfall)return 0;
  var base=(S.urban?DATA.incU:DATA.incR)*({basic:.75,craft:.95,college:1.25,phd:1.35}[S.edu]);
  var mult=careerMult();
  return base*mult*(0.4+0.12*S.alloc.w)*(0.6+S.career/100)*(S.sick?0.6:1);
}
function monthsLeft(){return Math.max(0,Math.round(S.money/(yearCost()/12)))}
function closeAvg(){var a=[S.parents.alive?S.parents.close:null,S.partner?S.partner.close:null].concat(S.kids.map(function(k){return k.close}));a=a.filter(function(x){return x!=null});return a.length?a.reduce(function(s,x){return s+x},0)/a.length:S.friends}
function qx(age,sex){return S.C.qx[sex][Math.min(100,age)]/1e5}
function hazard(age){if(age<60)return 0;var q=qx(age,S.sex);return Math.min(0.7,q*(age<18?1:Math.exp((65-S.health)/50)))}

function simYear(){
  var a=S.alloc,inc=yearIncome(),cost=yearCost();S.lastInc=inc;
  if(S.age>=18)S.money+=inc-cost;S.peakMoney=Math.max(S.peakMoney,S.money);
  var decline=S.age>40?(S.age-40)*0.05:0;
  if(S.age>=18){
    S.health=clamp(S.health+(a.b-2)*1.2-Math.max(0,a.w-5)*1.3-decline-(S.money<0?1:0)+(S.job==='shop'?0.5:0)+((CAREERS[S.job]||{}).hp||0)*(S.retired?0:1));
    S.heart=clamp(S.heart+(a.s-2)*1.4-Math.max(0,a.w-6)*1.5+(closeAvg()-50)/30-(S.money<0?2:0)+(S.job==='artist'||S.path==='travel'?0.8:0));
    if(!S.retired)S.career=clamp(S.career+(a.w-4)*1.6);
    if(S.partner)S.partner.close=clamp(S.partner.close+(a.f-2.5)*2.4-(a.w>=7?1.5:0));
    S.kids.forEach(function(k){k.close=clamp(k.close+(a.f-2.5)*2.2)});
    if(S.parents.alive)S.parents.close=clamp(S.parents.close+(a.f-2.5)*1.4);
    S.friends=clamp(S.friends+(a.s-2)*1.2-(S.partner?0.4:0)-(S.age>65?0.6:0));
  }else S.health=clamp(S.health+0.6);
  if(S.parents.alive){var pa=S.parents.age+S.age;if(sub('pd',S.age)()<qx(pa,0)){S.parents.alive=false;note('这一年，你常常想起小时候，爸妈牵着你的样子。')}}
  if(sub('death',S.age)()<hazard(S.age)){S.dead=true;S.cause=''};
}

/* ---------- 事件 ---------- */
function money(n){if(!S||S.cn)return(n<0?'−':'+')+'¥'+Math.abs(Math.round(n)).toLocaleString('zh-CN');var m=Math.max(1,Math.round(Math.abs(n)/(yearCost()/12)));return(n<0?'−':'+')+'约 '+m+' 个月生活费'}
var EV=[
 {st:1,t:function(){return '放学的铃声响了，'+(S.urban?'楼下的小卖部挤满了人':'田埂上的风很大')+'。你最常做的事是——'},o:[
   {l:'抱着一本书',f:function(){S.flags.reader=1;S.heart+=5}},
   {l:'帮家里干活',f:function(){S.flags.helper=1;S.career+=6}},
   {l:'在外面跑到天黑',f:function(){S.health+=8;S.friends+=10}}]},
 {st:2,t:function(){var p=S.cn?(S.urban?.72:.48)+(S.q-3)*.07:param(S.C).uni*(S.urban?1.25:.7)+(S.q-3)*.06;if(S.wish&&S.wish.id==='phd')p=.95;if(CAREERS[S.job]&&CAREERS[S.job].uni)p=Math.max(p,.92);S.admit=sub('exam')()<p;return S.admit?'录取通知到了。你可以去读大学了。':'分数差了一点，没考上想去的学校。'},o:function(){return S.admit?[
   {l:'去读大学',c:'四年学费和生活费 '+money(-60000),f:function(){S.edu=S.job==='phd'?'phd':'college';S.studyUntil=S.edu==='phd'?27:22;S.money-=60000*(S.cn?1:yearCost()/30000);S.career+=10;return '你收拾好行李，去了大学。'}},
   {l:'先去工作，早点赚钱',f:function(){S.career+=12;S.money+=20000}}]:[
   {l:'再考一年',c:'一年 '+money(-15000),f:function(){S.money-=15000;if(sub('re')()<.55){S.edu='college';note('第二年，你考上了。')}else note('第二年也没考上。你去学了一门手艺。'),S.edu=S.edu==='college'?'college':'craft'}},
   {l:'学一门手艺',f:function(){S.edu='craft';S.career+=8}},
   {l:'去城里打工',f:function(){S.urban=true;S.moved=true;S.money+=15000}}]}},
 {st:2,if:function(){return !S.urban},t:function(){return '火车站的广播在报下一班车。你口袋里有一张去大城市的票，也有一把家门钥匙。'},o:[
   {l:'去大城市',c:'收入更高，开销也更大；离爸妈远了',f:function(){S.urban=true;S.moved=true;S.parents.close-=12}},
   {l:'留在家乡',f:function(){S.parents.close+=10;S.friends+=8}}]},
 {st:2,if:function(){return S.path==='rich'},t:function(){return '爸妈希望你毕业后回家，接手家里的生意。'},o:[
   {l:'回去接手',f:function(){S.career+=25;S.heart-=12;S.parents.close+=10;S.money+=300000}},
   {l:'我想做自己的事',f:function(){S.parents.close-=25;S.heart+=10}}]},
 {st:3,if:function(){return !S.partner&&!S.solo&&!S.flags.single},t:function(){return ['雨天的公交站','朋友的生日会','一次加班后的夜宵'][sub('love')()*3|0]+'，你认识了一个人。后来，你们认真地想过要不要一起生活。'},o:[
   {l:'好啊，一起过',c:'安家 '+money(-40000),f:function(){S.partner={close:75};S.money-=40000}},
   {l:'再等等',f:function(){if(sub('wait')()<.5){S.partner={close:65};note('又过了两年，你们还是在一起了。')}else note('后来你们慢慢不联系了。')}},
   {l:'一个人也很好',f:function(){S.flags.single=1;S.heart+=3}}]},
 {st:3,if:function(){return S.urban&&!S.house},t:function(){return '房东说明年要涨租。身边的人都在聊首付。'},o:[
   {l:'贷款买一套',c:'首付 '+money(-300000)+'，之后每年还 ¥36,000',f:function(){S.money-=300000;S.house=36000;S.flags.house=1}},
   {l:'继续租着',c:'每年房租 ¥26,000',f:function(){S.house=26000}},
   {l:'回老家的城市',f:function(){S.urban=false;S.house=8000;S.parents.close+=10;S.career-=8}}]},
 {st:3,if:function(){return S.age<70&&S.path!=='free'},t:function(){return '领导问你，愿不愿意接一个大项目。接下来两年会常常加班。'},o:[
   {l:'接',c:'职位会升，身体和家人会被挤掉一些',f:function(){S.career+=18;S.health-=8;if(S.partner)S.partner.close-=10;S.money+=40000}},
   {l:'不接',f:function(){S.career-=6;S.heart+=5}}]},
 {st:3,if:function(){return S.job==='artist'},t:function(){return '有一年，你的画一张都没卖出去。一家公司请你画商业稿，报酬不错。'},o:[
   {l:'接商业稿',f:function(){S.money+=80000;S.heart-=10}},
   {l:'继续画自己的',f:function(){S.money-=20000;S.heart+=8}}]},
 {st:3,if:function(){return S.path==='family'&&!S.partner},t:function(){return '二十三岁，你们决定早点成家。'},o:[{l:'就这样',f:function(){S.partner={close:80}}}]},
 {st:4,if:function(){return S.partner&&S.kids.length===0&&!S.flags.nokid&&!S.flags.kidLater},t:function(){return '一天晚上，你们聊起了要不要孩子。'},o:function(){return KIDOPTS()}},
 {st:5,if:function(){return S.partner&&S.kids.length===0&&S.flags.kidLater&&!S.flags.nokid&&S.age<=46},t:function(){return '几年过去了。你们又聊起了孩子的事。'},o:function(){S.flags.kidLater=0;return KIDOPTS(true)}},
 {st:4,if:function(){return S.kids.length>0&&S.age-S.kids[0].born<=3&&!S.flags.care},t:function(){S.flags.care=1;return '凌晨三点，你抱着一个很小的人在屋里来回走。窗外'+(S.biome==='cold'?'下着雪':S.biome==='tropical'?'下着雨':'很安静')+'。以后谁来带孩子？'},o:function(){return[
   {l:'你多带孩子',c:'工作要放慢一些',f:function(){S.career-=10;S.kids.forEach(function(k){k.close+=15});return '你错过了一次升职，但没有错过孩子第一次走路。'}},
   {l:'请爸妈来帮忙',f:function(){S.parents.close+=8;S.heart-=4;return '家里多了两个人，也多了很多意见。'}},
   {l:'请人照看',c:'每年 '+money(-60000)+'（共三年）',f:function(){S.money-=180000*(S.cn?1:yearCost()/30000);return '你每天下班回家，孩子已经睡了。'}}]}},
 {st:4,t:function(){return '体检通知来了。自费的几个项目一共 ¥1,200，这个月本来就有点紧。'},o:[
   {l:'去查',c:money(-1200),f:function(){S.money-=1200;S.checked=S.age}},
   {l:'这次先不去了',f:function(){}}]},
 {st:4,if:function(){return S.parents.alive},t:function(){return '电话里，妈妈说爸爸的腰不太好，让你别担心。'},o:[
   {l:'请假回去陪几天',c:'工作会受点影响',f:function(){S.parents.close+=15;S.career-=6;S.money-=10000}},
   {l:'买一个按摩椅寄回去',c:money(-8000),f:function(){S.money-=8000;S.parents.close+=4}}]},
 {st:4,if:function(){return S.job==='doctor'},t:function(){return '这个月你连续值了七个夜班。下班的路上，天刚亮。'},o:[
   {l:'调一个轻松点的科室',f:function(){S.career-=10;S.health+=6}},
   {l:'再坚持一下',f:function(){S.health-=8;S.career+=10;S.heart+=4}}]},
 {st:5,if:function(){return S.partner&&S.partner.close<55},t:function(){return 'TA 说：「我们好像很久没有好好说过话了。」'},o:[
   {l:'请个长假，一起出去走走',c:money(-20000)+'，工作要停一停',f:function(){S.partner.close+=25;S.money-=20000;S.career-=4}},
   {l:'等忙完这阵子',f:function(){S.partner.close-=15}}]},
 {st:5,if:function(){return S.health<70||sub('ill')()<.25},t:function(){return '体检单上多了几个向上的箭头。医生说，要多注意休息。'},o:[
   {l:'听医生的，慢下来',c:'工作要放一放',f:function(){S.health+=8;S.career-=6;S.alloc.b=Math.max(S.alloc.b,3);return '你开始每天早上去公园走一圈。'}},
   {l:'先忙完这阵子',f:function(){S.health-=6;return '你把体检单夹进了抽屉。'}}]},
 {st:5,if:function(){return !S.retired&&S.path!=='doctor'&&S.path!=='free'&&sub('lay')()<.3},t:function(){return '公司换了新的方向，你的岗位要调整。'},o:[
   {l:'学一门新手艺',c:'学费 '+money(-15000),f:function(){S.money-=15000;S.career=Math.max(20,S.career-15);S.heart+=4}},
   {l:'跟着搬过去',f:function(){S.moved=true;if(S.partner)S.partner.close-=12;S.friends-=10}},
   {l:'找一份差不多的工作',f:function(){S.career-=8}}]},
 {st:5,if:function(){return S.kids.some(function(k){var a=S.age-k.born;return a>=10&&a<=18})},t:function(){return '孩子要考学了。补习班一年 ¥40,000，班里大部分同学都报了。'},o:[
   {l:'报',c:money(-80000)+'（两年）',f:function(){S.money-=80000}},
   {l:'不报，周末你陪着一起学',f:function(){S.kids.forEach(function(k){k.close+=12});S.career-=4}}]},
 {st:5,if:function(){return S.job==='shop'},t:function(){return '街口开了一家连锁店，东西比你便宜。'},o:[
   {l:'降价，硬撑',f:function(){S.money-=60000;S.health-=5}},
   {l:'改成只卖自己做的东西',f:function(){S.heart+=8;S.money-=20000}}]},
 {st:6,t:function(){var gap=yearCost()-S.pension;var yrs=gap<=0?99:Math.floor(Math.max(0,S.money)/gap);S.retireTo=S.age+yrs;return '到了退休的年纪。你坐下来算了一笔账：退休金'+(S.pension>=yearCost()?'够日常花销':'大约只够日常花销的 '+Math.round(S.pension/yearCost()*100)+'%')+'。'+(gap<=0?'够用了。':'加上积蓄，大概能撑到 '+(S.retireTo>110?'很久以后':S.retireTo+' 岁')+'。')},o:[
   {l:'再干几年',c:'收入继续，身体会累一些',f:function(){S.retired=false;S.extra=5;S.health-=5}},
   {l:'按时退休',f:function(){S.heart+=4}},
   {l:'把房子换小一点',f:function(){S.money+=S.flags.house?400000:0;S.house=0;S.heart-=3}}]},
 {st:6,t:function(){return '又到体检的时候了。这几年你的退休金不算多，自费项目要 ¥2,000。'},o:[
   {l:'去查',c:money(-2000),f:function(){S.money-=2000;S.checked=S.age;S.health+=2}},
   {l:'身体还行，不去了',f:function(){}}]},
 {st:6,if:function(){return S.kids.length>0},t:function(){return '孩子问你，能不能帮忙带一带小孙子。'},o:[
   {l:'好啊',f:function(){S.heart+=8;S.health-=5;S.kids.forEach(function(k){k.close+=10})}},
   {l:'我想过几年自己的日子',f:function(){S.heart+=4;S.kids.forEach(function(k){k.close-=8})}}]},
 {st:6,if:function(){return S.path==='travel'},t:function(){return '你去过了第四十个国家和地区。护照上的章，已经快盖不下了。'},o:[
   {l:'继续走',c:money(-60000),f:function(){S.money-=60000;S.heart+=6}},
   {l:'找个地方住下来',f:function(){S.friends+=10}}]},
 {st:7,if:function(){return !S.partner&&closeAvg()<45},t:function(){return '过年的时候，屋里很安静。电视开着，你没在看。'},o:[
   {l:'去社区的书画班',f:function(){S.heart+=10;S.friends+=15}},
   {l:'给很久没联系的老朋友打个电话',f:function(){S.friends+=20}}]},
 {st:3,if:function(){return S.job==='coder'},t:function(){return '项目上线前一周，你几乎住在了公司。'},o:[
   {l:'扛下来',c:'职位会升，身体和家人会被挤掉一些',f:function(){S.career+=15;S.health-=8;if(S.partner)S.partner.close-=8;return '上线那天凌晨，你在楼下便利店吃了一碗关东煮。'}},
   {l:'跟领导说，需要休息',f:function(){S.career-=5;S.heart+=5;return '那个周末，你睡了两天。'}}]},
 {st:4,if:function(){return S.job==='teacher'},t:function(){return '你带的第一届学生毕业了。有个孩子给你写了一封很长的信。'},o:[
   {l:'把信收进抽屉',f:function(){S.heart+=12;return '后来很多年，你偶尔还会拿出来看。'}}]},
 {st:4,if:function(){return S.job==='chef'},t:function(){return '你攒了一些钱，想开一家自己的小馆子。'},o:[
   {l:'开',c:'差不多要用掉一年的收入',f:function(){S.money-=yearCost();S.job='shop';S.heart+=10;return '开张那天，来了很多老街坊。'}},
   {l:'再等等',f:function(){return '你继续在别人的厨房里颠勺。'}}]},
 {st:3,if:function(){return S.job==='athlete'},t:function(){return '这几年，你的膝盖越来越疼。'},o:[
   {l:'退役，去当教练',f:function(){S.job='teacher';S.health+=6;return '你第一次站在场边，看别人跑。'}},
   {l:'再拼一个赛季',f:function(){S.health-=12;S.career+=10;return '最后一场比赛，全场都在喊你的名字。'}}]},
 {st:4,if:function(){return S.job==='driver'},t:function(){return '你一年有两百天在路上。孩子长得，比你想象的快。'},o:[
   {l:'换一份离家近的活',f:function(){S.money-=yearCost()/4;S.kids.forEach(function(k){k.close+=12});return '你开始每天回家吃晚饭。'}},
   {l:'继续跑',f:function(){S.money+=yearCost()/3;S.kids.forEach(function(k){k.close-=6});return '服务区的饭，你吃遍了。'}}]},
 {st:5,if:function(){return S.job==='worker'},t:function(){return '厂里换了新机器，很多活要重新学。'},o:[
   {l:'去学',f:function(){S.career+=10;return '你是车间里最后一个下班的，也是第一个学会的。'}},
   {l:'换一家厂',f:function(){S.career-=5;S.moved=true;return '新厂离家更远，但工资多了一点。'}}]},
 {st:2,t:function(){return '第一份工资到手了。比想象的少一点，但这是你自己挣的。'},o:[
   {l:'给家里买点东西',f:function(){S.parents.close+=10;S.money-=yearCost()/12;return '妈妈嘴上说乱花钱，转头就给邻居看了。'}},
   {l:'全部存起来',f:function(){S.money+=yearCost()/12;S.heart-=1;return '你看着账户里的数字，心里很踏实。'}},
   {l:'买一样想了很久的东西',f:function(){S.heart+=6;S.money-=yearCost()/12;return '那天晚上，你把它摆在床头看了很久。'}}]},
 {st:2,if:function(){return S.age>=18},t:function(){return '好朋友约你一起去南方闯一闯，说那边机会多。'},o:[
   {l:'一起去',f:function(){S.moved=true;S.urban=true;S.parents.close-=8;S.friends+=10;return '你们挤在一间十平米的出租屋里，畅想了一整夜。'}},
   {l:'不去了',f:function(){S.parents.close+=4;return '车站送别的时候，你们约好了常联系。'}}]},
 {st:3,t:function(){return '老同学要结婚了，问你愿不愿意当伴'+(S.sex?'娘':'郎')+'。'},o:[
   {l:'当然愿意',f:function(){S.friends+=10;S.money-=yearCost()/20;return '婚礼上你哭得比新人还厉害。'}},
   {l:'那几天正好加班，只能发个红包',f:function(){S.friends-=8;S.career+=2;return '你在工位上看完了朋友圈里的婚礼照片。'}}]},
 {st:3,if:function(){return !S.retired&&S.job},t:function(){return '公司想派你去外地两年，回来就能升一级。'},o:[
   {l:'去',c:'事业会往前走，离家人远了',f:function(){S.career+=14;S.moved=true;if(S.partner)S.partner.close-=12;S.parents.close-=6;return '你在陌生城市的出租屋里，学会了一个人吃饭。'}},
   {l:'不去',f:function(){S.career-=4;if(S.partner)S.partner.close+=4;return '你推掉了。后来那个位置给了别人。'}}]},
 {st:3,t:function(){return '一个多年的朋友找你借一笔钱，说家里急用。'},o:[
   {l:'借',c:'大约三个月的生活费',f:function(){S.money-=yearCost()/4;S.friends+=6;var back=sub('lend')()<.6;if(back)note('两年后，朋友把钱还了回来，还多带了一箱水果。');else note('那笔钱后来没有还回来。你们也渐渐不联系了。');return '你把钱转了过去。'}},
   {l:'婉拒',f:function(){S.friends-=8;return '你们之间好像多了一点什么。'}}]},
 {st:3,if:function(){return S.alloc.w>=6},t:function(){return '你开始失眠。凌晨两点，你还在看手机。'},o:[
   {l:'去看看医生',c:'要花一点钱',f:function(){S.money-=yearCost()/30;S.health+=4;return '医生让你少熬夜。你试着十二点前关灯。'}},
   {l:'忍一忍就过去了',f:function(){S.health-=6;S.heart-=4;return '黑眼圈成了你的标志。'}}]},
 {st:4,if:function(){return S.kids.length>0&&!S.retired},t:function(){return '孩子半夜发烧了。明天一早，你有一个很重要的会。'},o:[
   {l:'请假在家陪孩子',f:function(){S.kids.forEach(function(k){k.close+=10});S.career-=5;return '孩子退烧后，抱着你睡了一整个下午。'}},
   {l:'交给家人，照常去开会',f:function(){S.career+=5;S.kids.forEach(function(k){k.close-=5});return '会开得很顺利。你一整天都心不在焉。'}}]},
 {st:4,t:function(){return '你一直想学一样东西。现在开始，会不会太晚了？'},o:[
   {l:'学钢琴',f:function(){S.heart+=8;S.money-=yearCost()/10;return '你是琴行里年纪最大的学生。'}},
   {l:'学游泳',f:function(){S.health+=8;return '第一次一口气游完五十米，你在水里笑出了声。'}},
   {l:'算了，没时间',f:function(){S.heart-=3;return '你把那张宣传单夹进了书里。'}}]},
 {st:5,t:function(){return '有一天下班，你在车里坐了很久，没有上楼。'},o:[
   {l:'给老朋友打个电话',f:function(){S.friends+=10;S.heart+=6;return '你们聊到半夜，像回到了二十岁。'}},
   {l:'一个人去江边走走',f:function(){S.heart+=4;S.health+=2;return '风很大，你想通了一些事。'}},
   {l:'上楼，什么都没说',f:function(){S.heart-=4;return '家里的灯是暖的。你没有说出口。'}}]},
 {st:5,if:function(){return S.kids.some(function(k){var a=S.age-k.born;return a>=14&&a<=20})},t:function(){return '孩子说，想去学一样你没听说过的专业。'},o:[
   {l:'支持 TA',f:function(){S.kids.forEach(function(k){k.close+=12});S.heart+=2;return 'TA 抱了你一下。你已经很多年没被这么抱过了。'}},
   {l:'劝 TA 选个稳妥的',f:function(){S.kids.forEach(function(k){k.close-=10});return 'TA 没有再说话，关上了房门。'}}]},
 {st:5,t:function(){return '一个很久没见的老朋友，来你的城市出差。'},o:[
   {l:'请他吃顿饭',f:function(){S.friends+=8;S.heart+=3;return '他胖了一点，还是那样爱开玩笑。'}},
   {l:'这次太忙，下次吧',f:function(){S.friends-=3;return '他发来一个笑脸：下次一定。'}}]},
 {st:6,if:function(){return !!S.partner},t:function(){return '两个人都退休了，整天待在一起，反而不知道说什么。'},o:[
   {l:'一起报个旅行团',f:function(){S.partner.close+=12;S.money-=yearCost()/6;return '在一座山顶上，你们又像年轻时那样拍了合照。'}},
   {l:'各忙各的',f:function(){S.partner.close-=4;S.heart+=2;return 'TA 去跳广场舞，你去公园下棋。'}}]},
 {st:6,t:function(){return '孩子教你用手机视频通话。你点了半天，镜头还是对着天花板。'},o:[
   {l:'学会了，天天打',f:function(){S.kids.forEach(function(k){k.close+=8});S.friends+=6;return '你学会了发表情包，还常常发错。'}},
   {l:'还是打电话方便',f:function(){return '你把手机放回了抽屉。'}}]},
 {st:6,t:function(){return '社区在找志愿者，帮忙照看放学没人接的孩子。'},o:[
   {l:'报名',f:function(){S.heart+=10;S.health+=2;return '孩子们都叫你一声「'+(S.sex?'奶奶':'爷爷')+'」。'}},
   {l:'算了，腿脚不方便',f:function(){return '你站在窗口，看着他们放学。'}}]},
 {st:7,t:function(){return '你在柜子里翻出一本旧相册。'},o:[
   {l:'一页一页慢慢看',f:function(){S.heart+=8;return '很多人你已经叫不出名字了，但你记得那天的阳光。'}},
   {l:'拿给家里的孩子们看',f:function(){S.kids.forEach(function(k){k.close+=6});S.heart+=6;return '孩子们指着照片笑：「这是你吗？」'}}]},
 {st:7,if:function(){return S.kids.length>0},t:function(){return '小孙辈问你：你年轻的时候，梦想是什么？'},o:[
   {l:'讲给 TA 听',f:function(){S.heart+=6;return '你讲着讲着，自己先笑了。'}},
   {l:'笑着说，早忘了',f:function(){return 'TA 说：那你现在的梦想是什么？你想了很久。'}}]},
 {st:7,if:function(){return S.age>=78},t:function(){return '最近，你常常想不起刚刚放下的东西在哪里。'},o:[
   {l:'在本子上记下来',f:function(){S.heart+=2;return '本子越写越厚，字越写越大。'}},
   {l:'不急，慢慢找',f:function(){return '钥匙最后在口袋里。你笑了笑。'}}]},
 {st:7,t:function(){return S.kids.length?'孩子打来电话，问你要不要搬去一起住。':'老朋友问你，要不要一起去海边住几年。'},o:function(){return[
   {l:S.kids.length?'搬过去':'一起去',f:function(){S.heart+=6;S.moved=true}},
   {l:'留在老房子',f:function(){S.friends+=6}}]}}
];

var SRC={'录取':'数据：中国高等教育毛入学率约 61%（教育部，2025）','火车站':'数据：中国常住人口城镇化率约 68%（国家统计局，2025）','公交站':'数据：中国人平均初婚年龄约 28.7 岁（第七次全国人口普查）','退休':'数据：中国人均预期寿命约 79 岁（国家卫健委，2025）','体检':'数据：中国人均预期寿命约 79 岁（国家卫健委，2025）'};
EV.forEach(function(e){var s=String(e.t);for(var k in SRC)if(s.indexOf(k)>=0){e.src=SRC[k];break}});
var SRC={'录取':'数据：中国高等教育毛入学率约 61%（教育部，2025）','火车站':'数据：中国常住人口城镇化率约 68%（国家统计局，2025）','公交站':'数据：中国人平均初婚年龄约 28.7 岁（第七次全国人口普查）','退休':'数据：中国人均预期寿命约 79 岁（国家卫健委，2025）','体检':'数据：中国人均预期寿命约 79 岁（国家卫健委，2025）'};
EV.forEach(function(e){var s=String(e.t);for(var k in SRC)if(s.indexOf(k)>=0){e.src=SRC[k];break}});
var LMMAP={'录取':'school','分数':'school','补习班':'school','学生':'school','书画班':'school','火车站':'station','房东':'home','凌晨三点':'home','搬去一起住':'home','小孙子':'home','老房子':'home','领导':'office','项目':'office','体检':'clinic','医院':'clinic','复查':'clinic','夜班':'clinic','膝盖':'clinic','搬到别的城市':'factory','厂里':'factory','新机器':'factory','公交站':'cafe','小馆子':'cafe','连锁店':'cafe','退休':'home'};
EV.forEach(function(e){var s=String(e.t);for(var k in LMMAP)if(s.indexOf(k)>=0){e.lm=LMMAP[k];break}});
function KIDOPTS(again){return[
  {l:'要一个孩子',f:function(){var r=sub('kids'),tf=S.C.tfr,L=Math.exp(-tf),n=0,pp=1;do{n++;pp*=r()}while(pp>L);n=Math.max(1,Math.min(4,n-1));if(S.path==='family')n=Math.max(n,3);for(var ki=0;ki<n;ki++)S.kids.push({born:S.age+1+ki*2,close:70});if(n>1)note('后来，家里一共有了 '+n+' 个孩子。');return '一年后，家里多了一个很小的人。'}},
  {l:again?'还是再等等吧':'再等等',f:function(){if(!again)S.flags.kidLater=1;else S.flags.nokid=1;return again?'后来，这件事就慢慢不再提了。':'你们说好，过几年再说。'}},
  {l:'两个人的日子也很好',f:function(){S.flags.nokid=1;S.heart+=2;return '你们把那间小屋，改成了书房。'}}]}
/* ---------- 流程 ---------- */
function h(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function show(html){view.innerHTML='<div class="fade">'+html+'</div>';window.scrollTo(0,0)}
function on(id,fn){var e=document.getElementById(id);if(e)e.addEventListener('click',fn)}

function hub(){
  MUS.set('room');clearTimeout(timer);rpId++;S=null;document.getElementById('code').textContent='';drawRoom();
  var can=lives.length>=2;
  show('<div class="card"><h1>'+(lives.length?'又回到了这个房间':'一个普通的晚上')+'</h1>'+
   '<p>'+(lives.length?'你已经试过了 '+lives.length+' 种人生。窗外还是今天。':'你坐在自己的房间里，打开了一台「假如机」。它可以让你试一试另一种人生，从出生一直走到最后。')+'</p>'+
   (lives.length?'<div class="shelf">'+lives.map(function(l,i){return'<div class="pc"><canvas id="pc'+i+'" width="90" height="56"></canvas>'+h(l.title)+'<br>'+l.age+' 岁</div>'}).join('')+'</div>':'')+
   '<button class="btn main" id="rand">抽一个起点<small>出生在哪里、什么样的家，都交给概率</small></button>'+
   '<button class="btn" id="wish">选一种想过的人生<small>它会实现。代价往往在后面才出现</small></button>'+
   '<button class="btn" id="usecode">输入朋友的起点码<small>从 TA 的起点出发，看看换成你会怎么过</small></button>'+
   (can?'<button class="btn door" id="today">回到今天<small>把试过的人生放在一起看看</small></button>':(lives.length?'<p class="tiny" style="margin-top:12px">再试一种人生，房间里会出现一扇门。</p>':''))+'</div>');
  lives.forEach(function(l,i){var c=document.getElementById('pc'+i);if(c)c.getContext('2d').drawImage(l.snap,0,0,90,56)});
  on('rand',function(){start(freshSeed(),null)});
  on('wish',pickWish);on('today',today);on('usecode',codeUI);
}
function codeUI(){
  show('<div class="card"><h2>输入朋友的起点码</h2><p class="tiny">形如 RJ-XXXXX-XXXX，可以粘贴，也可以照着抄；大小写、空格、横杠都不要紧。</p><input id="codein" class="codein" type="text" maxlength="20" autocomplete="off" autocapitalize="characters" placeholder="RJ-"><p class="tiny minus" id="codeerr"></p><button class="btn main" id="codego">从这个起点出发</button><button class="btn" id="codeback">算了，回房间</button></div>');
  on('codego',function(){var d=decodeCode(document.getElementById('codein').value);if(!d){document.getElementById('codeerr').textContent='这个起点码好像不对，检查一下有没有抄错。';return}start(d.seed,d.wish)});on('codeback',hub);
}
function pickWish(){
  var r=mulberry(freshSeed()),pool=WISHES.slice(),pick=[];
  while(pick.length<3)pick.push(pool.splice(r()*pool.length|0,1)[0]);
  show('<div class="card"><h2>你想过哪一种人生？</h2><p class="tiny">从三张里选一张。</p>'+pick.map(function(w){return'<button class="btn" data-w="'+w.id+'">'+h(w.t)+'<small>'+h(w.d)+'</small></button>'}).join('')+
   '<button class="btn door" id="cust">自己定制一个假如<small>出生在哪、家境、想做的工作、心愿</small></button><button class="btn" id="back">算了，回房间</button></div>');
  on('cust',customUI);
  [].forEach.call(view.querySelectorAll('[data-w]'),function(b){b.addEventListener('click',function(){start(freshSeed(),WISHES.filter(function(w){return w.id===b.getAttribute('data-w')})[0])})});
  on('back',hub);
}
function start(seed,wish,custom){newLife(seed,wish,custom);S.pension=0;birth()}
function intimacy(){var a=[];if(S.parents.alive)a.push(S.parents.close);if(S.partner)a.push(S.partner.close);S.kids.forEach(function(k){a.push(k.close)});a.push(S.friends*.8+10);return a.reduce(function(s,x){return s+x},0)/a.length}
function word(v,w){return v>=75?w[0]:v>=55?w[1]:v>=35?w[2]:w[3]}
function hud(){
  var sav=S.age<18?'还靠家里':S.money<=0?'精打细算中':'够生活 '+monthsLeft()+' 个月';
  var rows=[['身体',word(S.health,['很好','不错','有点累','要多照顾自己']),'#6E9A5A'],['亲密关系',word(intimacy(),['很亲近','还不错','有点疏远','很久没好好聊过']),'#C8604E'],['事业',S.age<18||!S.job&&S.age<23?'还在读书':word(S.career,['很有成就','稳稳向前','慢慢起步','在找方向']),'#5E8FAF'],['心情',word(S.heart,['很满足','挺开心','平平常常','有点低落']),'#E89B5B']];
  return '<div class="dims"><div class="dh"><b>这一年的你</b><span class="tiny">颜色和下面的时间一一对应</span></div><div class="dm money"><b>积蓄</b><span>'+sav+'</span></div>'+
   rows.map(function(r){return'<div class="dm wd"><b><i class="sw" style="background:'+r[2]+'"></i>'+r[0]+'</b><span>'+r[1]+'</span></div>'}).join('')+'</div>';
}
var timer=null,fast=false,SPEED={slow:2100,normal:1300,quick:500},speedK='normal';
var CAREERS={
 doctor:{n:'医生',inc:function(a){return a<30?.6:1.6},hp:-.3,uni:1},teacher:{n:'老师',inc:1,uni:1},coder:{n:'程序员',inc:function(a){return a<35?1.5:1.2},hp:-.4,uni:1},
 artist:{n:'画家',inc:function(a){return .5+sub('art',a)()*2.2}},chef:{n:'厨师',inc:.9},athlete:{n:'运动员',inc:function(a){return a<32?1.3:.7},hp:.5},
 shop:{n:'小店老板',inc:.85},phd:{n:'研究者',inc:function(a){return a<32?.45:1.15},uni:1},worker:{n:'工厂技工',inc:.9},driver:{n:'跑运输的司机',inc:.95,hp:-.2},
 farmer:{n:'种地',inc:.6,hp:.2},office:{n:'公司职员',inc:1.1}};
function careerMult(){var c=CAREERS[S.job];if(!c)return 1;return typeof c.inc==='function'?c.inc(S.age):c.inc}
function birth(){
  clearTimeout(timer);S.stage=0;S.age=0;S.frames=[];S.paused=false;S.marks={};S.cd={};drawLife();
  var where=S.placeName;
  var fam=['家里过得很节俭','家里过日子精打细算','家里过得平平稳稳','家里过得挺宽裕','家里条件不错'][S.q-1];
  var sp='';
  var share=Math.round(WORLD.births/S.C.births);
  show('<div class="card"><div class="age">0 岁 · 降生</div><div id="twb" class="twbox big"></div><div id="brest" hidden>'+
   '<p class="tiny">今天出生的婴儿里，约每 '+share+' 个就有 1 个出生在'+h(S.C.name)+'（联合国，2023）。'+(S.cn?'在中国，约 '+Math.round(DATA.urban*100)+'% 的人住在城镇（2025）。':'')+'</p>'+
   '<button class="btn main" id="go">开始这一生</button></div></div>');
  typeLines(document.getElementById('twb'),['你出生在'+where+'，是个'+(S.sex?'女孩':'男孩')+'。',fam+'。'+(S.wish?'这是你选的人生：'+S.wish.t+'。':'')],function(){var r=document.getElementById('brest');if(r){r.hidden=false;r.className='fade'}});
  on('go',function(){frame('出生在'+where);startFlow()});
}
function frame(txt){if(!S.frames)S.frames=[];if(S.frames.length>=14)S.frames.splice(1,1);S.frames.push({img:snapNow(),age:S.age,t:txt})}
function flowUI(){
  show('<div class="card"><div class="clock"><span id="ag">'+S.age+'</span><small> 岁</small><span class="stn" id="stn">'+STAGES[S.stage].n+'</span></div>'+
    '<div class="yb"><i id="yb"></i></div><ul class="log" id="log"></ul><div id="ask"></div></div>'+
    '<div id="hudw">'+hud()+'</div><div class="card panel" id="panel"><div class="ph"><b>你的一周时间</b><span class="tiny" id="pnote">18 岁以后由你来分配</span></div><div id="alloc"></div><div class="chips" id="chips"></div></div>'+
    '<div class="ctl"><div class="seg">'+['slow','normal','quick'].map(function(k){return'<button data-sp="'+k+'" class="'+(k===speedK?'on':'')+'">'+{slow:'慢',normal:'正常',quick:'快'}[k]+'</button>'}).join('')+'</div><span class="tiny">点画面跳到下一个路口</span></div>');
  [].forEach.call(view.querySelectorAll('[data-sp]'),function(b){b.addEventListener('click',function(){speedK=b.getAttribute('data-sp');[].forEach.call(view.querySelectorAll('[data-sp]'),function(x){x.className=x===b?'on':''})})});
  renderPanel();
}
function addLog(t,key,cls){var ul=document.getElementById('log');if(!ul)return;var li=document.createElement('li');if(cls)li.className=cls;li.innerHTML='<b>'+S.age+' 岁</b> '+h(t);ul.insertBefore(li,ul.firstChild);while(ul.children.length>5)ul.removeChild(ul.lastChild);if(key)frame(t)}
function note(t){addLog(t,true)}
/* ---------- 打字机：一行一行打出来，轻微打字音；点屏幕直接打完 ---------- */
var typing=null;
function typeLines(el,lines,done){
  if(typing)typing.finish(true);
  el.innerHTML='';var li=0,ci=0,cur=null,tm=null,fin=false;
  function all(){el.innerHTML=lines.map(function(l){return'<p class="tw">'+h(l)+'</p>'}).join('')}
  function over(){fin=true;typing=null;if(done)setTimeout(done,260)}
  function finish(silent){if(fin)return;clearTimeout(tm);all();fin=true;typing=null;if(done&&!silent)setTimeout(done,260)}
  typing={finish:finish};
  if(reduceM){finish();return}
  function step(){if(fin)return;if(li>=lines.length){over();return}
    if(!cur){cur=document.createElement('p');cur.className='tw';el.appendChild(cur)}
    ci++;cur.textContent=lines[li].slice(0,ci);if(ci%2===1&&MUS.tick)MUS.tick();
    if(ci>=lines[li].length){li++;ci=0;cur=null;tm=setTimeout(step,420)}else tm=setTimeout(step,/[，。、！？：；]/.test(lines[li][ci-1])?170:45)}
  step();
}
document.addEventListener('pointerdown',function(e){if(typing&&!(e.target&&e.target.id==='mus'))typing.finish()},true);
var STAGE_LINES={1:['你来到了这个世界。','世界很大，你还很小。'],2:['十八岁。','从这里开始，很多路要自己选了。'],3:['二十五岁。','你开始知道，时间是有限的。'],4:['三十五岁。','身边的人，开始需要你。'],5:['四十五岁。','有些事情，你终于想明白了。'],6:['六十岁。','日子慢了下来。'],7:['七十岁。','你开始常常想起从前。']};
function stageIntro(then){
  S.paused=true;var box=document.getElementById('ask');box.innerHTML='<div class="askc"><div id="twq" class="twbox"></div></div>';
  typeLines(document.getElementById('twq'),STAGE_LINES[S.stage]||[],function(){setTimeout(then,700)});
}
function startFlow(){MUS.set('child');S.stage=1;S.fired=0;S.queue=planEvents(1);flowUI();transition(function(){stageIntro(function(){document.getElementById('ask').innerHTML='';S.paused=false;addLog('你来到了这个世界。');schedule(delay())})})}
function planEvents(st){
  var s=STAGES[st],r=sub('fate',st);
  var list=EV.filter(function(e){return e.st===st&&(e.if||r()<.55)});
  var span=st===7?12:s.b-s.a;
  return list.map(function(e,i){return{e:e,age:st===1?[5,9,12,14][i]||15:s.a+1+Math.floor(i*(span-1)/Math.max(list.length,1))}});
}
function delay(){return fast?70:SPEED[speedK]}
function schedule(ms){
  clearTimeout(timer);timer=setTimeout(tick,ms);
  var yb=document.getElementById('yb');if(yb){yb.style.transition='none';yb.style.width='0%';void yb.offsetWidth;yb.style.transition='width '+ms+'ms linear';yb.style.width='100%'}
}
function transition(cb){
  var tr=document.getElementById('tr'),st=STAGES[S.stage];
  tr.innerHTML='<b>'+st.n+'</b><span>'+st.a+(S.stage===7?' 岁以后':'–'+st.b+' 岁')+'</span>';
  tr.className='tr on';setTimeout(function(){tr.className='tr'},fast?300:1600);setTimeout(cb,fast?350:1900);
}
function tick(){
  timer=null;if(!S||S.paused||S.dead)return;
  var st=STAGES[S.stage];
  for(var i=0;i<S.queue.length;i++){var q=S.queue[i];if(!q.done&&q.age<=S.age){q.done=true;if(S.fired<4&&(!q.e.if||q.e.if())){S.fired++;return ask(q.e)}}}
  if(S.age>=st.b&&S.stage<7)return nextStage();
  S.age++;yearStep();
  if(S.dead)return end();
  refresh();schedule(delay());
}
function refresh(){drawLife();var ag=document.getElementById('ag');if(ag){ag.textContent=S.age;ag.className='bump';setTimeout(function(){ag.className=''},300)}var hw=document.getElementById('hudw');if(hw)hw.innerHTML=hud();renderChips()}
function nextStage(){
  S.stage++;S.fired=0;S.queue=planEvents(S.stage);
  if(S.stage===6&&!S.retired){S.pension=yearIncome()*0.6;S.retired=true;note('你退休了。最后一天，同事们送了你一束花。')}
  MUS.set(S.stage<=3?'youth':S.stage<=5?'adult':'elder');document.getElementById('stn').textContent=STAGES[S.stage].n;drawLife();
  transition(function(){stageIntro(function(){
    if(S.stage===2&&!S.allocIntro){S.allocIntro=1;S.paused=true;renderPanel();
      var box=document.getElementById('ask');box.innerHTML='<div class="askc"><h2>你就要 18 岁了。</h2><p>从现在起，下面的「你的一周」由你来分配：10 格精力，分给工作、家人、身体和自己。<b>随时都可以调</b>，调了马上生效。18 岁以后，面板下面还会出现几个小行动（打电话回家、去体检、出去走走……），也随时可以做。</p><button class="btn main" id="okintro">知道了</button></div>';
      document.getElementById('panel').className='card panel glow';
      on('okintro',function(){box.innerHTML='';document.getElementById('panel').className='card panel';S.paused=false;schedule(delay())});return}
    document.getElementById('ask').innerHTML='';S.paused=false;addLog('进入「'+STAGES[S.stage].n+'」。');schedule(delay());})
  });
}
var NAMES={w:['工作','→ 事业'],f:['家人','→ 亲密关系'],b:['身体','→ 身体'],s:['自己','→ 心情']};
function renderPanel(){
  var box=document.getElementById('alloc'),pn=document.getElementById('pnote');if(!box)return;
  var on18=S.age>=17;
  if(pn)pn.textContent=on18?'随时可以调，加一格会从别处挪一格':'18 岁以后由你来分配';
  if(!on18){box.innerHTML='<p class="tiny" style="margin:6px 0 0">现在，是大人们替你安排时间。</p>';renderChips();return}
  var a=S.alloc;if(a.w<S.minWork){a.w=S.minWork;var over=a.w+a.f+a.b+a.s-10;while(over>0){if(a.s>0)a.s--;else if(a.b>0)a.b--;else a.f--;over--}}
  var COL={w:'#5E8FAF',f:'#C8604E',b:'#6E9A5A',s:'#E89B5B'},bar='';['w','f','b','s'].forEach(function(k){for(var i=0;i<a[k];i++)bar+='<i style="background:'+COL[k]+'"></i>'});
  box.innerHTML='<div class="ten">'+bar+'</div><p class="tenl">一周的时间就这么多：一共 <b>10</b> 格，多给一边，另一边就会少。</p>'+['w','f','b','s'].map(function(k){var dots='';for(var i=0;i<10;i++)dots+='<i class="'+(i<a[k]?(k==='w'&&i<S.minWork?'lock':'on'):'')+'" style="'+(i<a[k]&&!(k==='w'&&i<S.minWork)?'background:'+COL[k]:'')+'"></i>';
    return'<div class="row"><div class="nm"><i class="sw" style="background:'+COL[k]+'"></i>'+NAMES[k][0]+'<small>'+NAMES[k][1]+'</small></div><div class="dots">'+dots+'</div><div class="step"><button data-k="'+k+'" data-d="-1" aria-label="少一格">−</button><button data-k="'+k+'" data-d="1" aria-label="多一格">+</button></div></div>'}).join('');
  [].forEach.call(box.querySelectorAll('[data-k]'),function(b){b.addEventListener('click',function(e){e.stopPropagation();shift(b.getAttribute('data-k'),+b.getAttribute('data-d'))})});
  renderChips();
}
function shift(k,d){
  var a=S.alloc,keys=['w','f','b','s'].filter(function(x){return x!==k});
  function minOf(x){return x==='w'?S.minWork:0}
  if(d>0){if(a[k]>=10)return;var from=keys.filter(function(x){return a[x]>minOf(x)}).sort(function(x,y){return a[y]-a[x]})[0];if(!from)return;a[from]--;a[k]++}
  else{if(a[k]<=minOf(k))return;var to=keys.sort(function(x,y){return a[x]-a[y]})[0];a[k]--;a[to]++}
  renderPanel();
}
var ACTIONS=[
 {id:'call',l:'打个电话回家',cd:1,ok:function(){return S.parents.alive&&S.age>=18},f:function(){S.parents.close+=6;return '你给家里打了个电话，聊了很久。'}},
 {id:'date',l:'和 TA 约会',cd:2,ok:function(){return !!S.partner},f:function(){S.partner.close+=9;S.money-=yearCost()/24;return '你们去吃了一顿好的，像刚认识的时候一样。'}},
 {id:'kids',l:'陪孩子一整天',cd:2,ok:function(){return S.kids.some(function(k){return S.age-k.born<18})},f:function(){S.kids.forEach(function(k){k.close+=8});S.career-=2;return '你请了一天假，陪孩子玩了一整天。'}},
 {id:'check',l:'去做个体检',cd:2,ok:function(){return S.age>=25},f:function(){S.money-=1200*(S.cn?1:yearCost()/40000);S.checked=S.age;return '你去做了体检。医生说，还算可以。'}},
 {id:'trip',l:'出去走走',cd:3,ok:function(){return S.age>=18},f:function(){S.money-=yearCost()/6;S.heart+=8;S.health+=2;return '你出去走了一趟。回来的时候，心里松快了很多。'}}];
function renderChips(){
  var box=document.getElementById('chips');if(!box||!S)return;
  var list=ACTIONS.filter(function(a){return a.ok()});
  box.innerHTML=list.map(function(a){var wait=(S.cd[a.id]||0)>S.age;return'<button data-a="'+a.id+'" '+(wait||S.paused?'disabled':'')+'>'+a.l+(wait?' · '+(S.cd[a.id]-S.age)+' 年后':'')+'</button>'}).join('');
  [].forEach.call(box.querySelectorAll('[data-a]'),function(b){b.addEventListener('click',function(e){e.stopPropagation();var a=ACTIONS.filter(function(x){return x.id===b.getAttribute('data-a')})[0];var t=a.f();fix();S.cd[a.id]=S.age+a.cd;addLog(t,false,'act');var hw=document.getElementById('hudw');if(hw)hw.innerHTML=hud();drawLife();renderChips()})});
}
function ask(e){
  S.paused=true;fast=false;S.lm=e.lm||null;drawLife();renderChips();
  var text=e.t(),opts=typeof e.o==='function'?e.o():e.o,box=document.getElementById('ask');
  box.innerHTML='<div class="askc"><div id="twq" class="twbox q"></div><div id="opts"></div></div>';
  var hw=document.getElementById('hudw');if(hw)hw.innerHTML=hud();
  typeLines(document.getElementById('twq'),[text],function(){
    var ob=document.getElementById('opts');if(!ob)return;
    ob.innerHTML=(e.src&&S.cn?'<p class="tiny src">'+h(e.src)+'</p>':'')+opts.map(function(o,j){return'<button class="btn fade" data-o="'+j+'">'+h(o.l)+(o.c?'<span class="cost">'+h(o.c)+'</span>':'')+'</button>'}).join('');
    [].forEach.call(ob.querySelectorAll('[data-o]'),function(b){b.addEventListener('click',function(){var o=opts[+b.getAttribute('data-o')];S.path_.push(+b.getAttribute('data-o'));var res=o.f();fix();drawLife();if(hw)hw.innerHTML=hud();
      addLog(o.l,true,'pick');box.innerHTML='<div class="askc res"><div id="twr" class="twbox"></div><span class="tiny">日子继续往前走……</span></div>';
      typeLines(document.getElementById('twr'),[typeof res==='string'?res:'你选择了：'+o.l],function(){setTimeout(function(){box.innerHTML='';S.lm=null;S.paused=false;renderChips();schedule(delay()+300)},1200)})})});
  });
}
var FLAVOR=['那年冬天下了很大的雪。','你学会了做一道拿手菜。','老同学聚会，来了一半的人。','你养了一盆怎么也养得很好的绿萝。','夏天的夜里，你在阳台上吹了很久的风。','你搬了一次家，扔掉了很多旧东西。','那一年过得很快，几乎想不起发生了什么。','你开始喜欢早起。','你在旧箱子里翻到一张小时候的照片。'];
var QUIET=['日子平平常常地过着。','又是平常的一年。','春天来了又走了。','这一年没什么大事。'];
function allocLine(a){
  var A=S.alloc,P=[];
  if(S.retired){if(A.f>=4&&S.kids.length)P.push('孙辈来家里住了几天，屋里热闹得不行。');if(A.b>=3)P.push('你每天早上去公园打一套拳。');if(A.s>=3)P.push('你在老年大学报了书法班。');if(A.w>=4)P.push('退休了，你还是闲不下来，到处帮忙。')}
  else{
  if(A.w>=6)P.push('又一个加班到深夜的周末。','你在工位上吃完了午饭。','你出差了大半个月。','年底，你拿到了一笔奖金。');
  if(A.w<=2)P.push('你下班很准时，傍晚的时间都是自己的。');
  if(A.f>=4&&S.partner)P.push('晚饭后，你们沿着河边散步。','周末你们一起去了菜市场。');
  if(A.f>=4&&S.kids.length)P.push('你陪孩子搭了一下午积木。','家长会上，老师夸了你的孩子。');
  if(A.f>=4&&S.parents.alive)P.push('你回家看了爸妈，带了一箱水果。');
  if(A.f<=1&&(S.partner||S.kids.length))P.push('你已经很久没回家吃晚饭了。','TA 发来消息，你忙到半夜才看到。');
  if(A.b>=3)P.push('你坚持每天早上跑步。','你学会了游泳。','体重秤上的数字，终于降了一点。');
  if(A.b===0)P.push('你又熬了一个通宵。','你的腰开始隐隐地疼。');
  if(A.s>=3)P.push('你报了一个画画班。','你读完了一本很厚的书。','你和老朋友去爬了一次山。');
  if(A.s===0)P.push('你想不起来上一次只为自己做点什么，是什么时候。');}
  return P.length?P[sub('al',a)()*P.length|0]:null;
}
function once(k){if(S.marks[k])return false;S.marks[k]=1;return true}
function assignJob(a){
  if(S.job||a<18||a<(S.studyUntil||18))return;
  var L=S.edu==='college'||S.edu==='phd'?['teacher','coder','office','office','doctor']:S.edu==='craft'?['worker','chef','driver','shop']:S.urban?['worker','driver','chef','shop','office']:['farmer','farmer','worker','driver'];
  S.job=L[sub('job')()*L.length|0];if(S.job==='doctor')S.minWork=Math.max(S.minWork,6);
  note('你找到了第一份工作：'+CAREERS[S.job].n+'。');renderPanel();
}
function yearStep(){
  if(S.extra&&S.age<70){S.retired=false;S.extra--;if(!S.extra)S.retired=true}
  var p0=S.partner?S.partner.close:null;
  simYear();fix();
  if(S.dead)return;
  if(S.partner&&S.partner.close<22&&!S.flags.divorced){S.flags.divorced=1;note('你们谈了很久，决定各自生活。');S.partner=null;S.heart-=12;S.money*=0.7}
  var a=S.age,said=false;function say(t,k){addLog(t,k);said=true}
  assignJob(a);
  if(a===17)renderPanel();
  if(a===1)say('你会走路了，摔了很多跤。');
  if(a===3&&S.special!=='orphan'&&sub('kg')()<.93)say('你上幼儿园了，第一天哭了一上午。');
  if(a===5&&S.place.k&&S.special!=='orphan')say(S.place.k,true);
  if(a===6)say('你上小学了。书包比你还大。',true);
  if(a===12)say('你上初中了。');
  if(a===22&&S.edu==='college')say('大学毕业了。合影里大家都在笑。',true);
  if(S.moved&&a>=20&&once('miss'))say('你开始想念家乡的'+S.food+'。');
  if(S.moved&&(a===35||a===50)&&!S.solo)say('过年回家，第一件事是去吃一口'+S.food+'。');
  if(S.money>100000*(S.cn?1:yearCost()/30000)&&a>=18&&once('m10'))say('你的积蓄，第一次够生活好几年了。');
  if(S.money<0&&a>=18&&once('debt'))say('这一年手头有点紧，你学会了精打细算。',true);
  if(S.health<60&&a>=30&&once('h60'))say('爬楼梯开始喘了。');
  if(S.health<40&&once('h40'))say('医生让你每天散散步，你照做了。',true);
  if(S.career>60&&once('c60'))say('你升职了。');
  if(S.career>88&&once('c88'))say('行里很多人都认识你了。');
  if(p0!=null&&S.partner&&S.partner.close<45&&p0>=45)say('你们最近常常吵架，又都不知道在吵什么。',true);
  S.kids.forEach(function(k){var ka=a-k.born;if(ka===1)say('孩子会叫人了。');if(ka===6)say('孩子上小学了。');if(ka===18)say('孩子离家去读书了。家里一下子空了。',true)});
  if(S.parents.alive&&S.parents.age+a===75)say('爸妈的头发全白了。');
  if(S.friends<25&&a>=30&&once('fr'))say('你发现，能约出来吃饭的朋友越来越少了。');
  if(!said&&a>=4){var r=sub('fl',a)(),line=null;
    if(a>=18&&r<.45)line=allocLine(a);
    else if(r<.75)line=S.place.l[sub('fl3',a)()*S.place.l.length|0];
    else line=FLAVOR[sub('fl4',a)()*FLAVOR.length|0];
    if(line&&once('fl:'+line+':'+Math.floor(a/8)))say(line);
    else if(sub('q',a)()<.5)say(QUIET[sub('q2',a)()*QUIET.length|0]);}
}
/* ---------- 自己定制一个假如 ---------- */
var CUSTOM_WISH=[{v:'',t:'随它去'},{v:'family',t:'儿孙满堂'},{v:'solo',t:'一个人自在'},{v:'travel',t:'走遍世界'},{v:'rich',t:'出生在宽裕的家庭'}];
function customUI(){
  var sel={country:'',place:'',sex:'',q:'',special:'',job:'',wish:''};
  function opt(v,t,cur){return'<option value="'+v+'"'+(v===cur?' selected':'')+'>'+h(t)+'</option>'}
  function chips(g,list){return'<div class="pick">'+list.map(function(x){return'<button data-g="'+g+'" data-v="'+x.v+'" class="'+(sel[g]===x.v?'on':'')+'">'+h(x.t)+'</button>'}).join('')+'</div>'}
  function render(){
    var cn=sel.country==='156';
    view.innerHTML=('<div class="card"><h2>定制一个假如</h2><p class="tiny">没选的部分，交给概率。选好的部分会实现，后面的路还是要自己走。</p>'+
     '<label class="lab">出生在<select id="cty">'+opt('','随机（按全球出生人数）',sel.country)+COUNTRIES.map(function(c){return opt(String(c.code),c.name,sel.country)}).join('')+'</select></label>'+
     (cn?'<label class="lab">中国的哪里<select id="cpl">'+opt('','随机',sel.place)+CN_CITY.map(function(p,i){return opt('c'+i,p.n,sel.place)}).join('')+CN_RURAL.map(function(p,i){return opt('r'+i,p.n,sel.place)}).join('')+'</select></label>':'')+
     '<div class="lab">性别</div>'+chips('sex',[{v:'',t:'随机'},{v:'1',t:'女孩'},{v:'0',t:'男孩'}])+
     '<div class="lab">家境</div>'+chips('q',[{v:'',t:'随机'},{v:'1',t:'很节俭'},{v:'2',t:'精打细算'},{v:'3',t:'普通'},{v:'4',t:'宽裕'},{v:'5',t:'条件不错'}])+
     '<div class="lab">想做的工作</div>'+chips('job',[{v:'',t:'随它去'}].concat(Object.keys(CAREERS).map(function(k){return{v:k,t:CAREERS[k].n}})))+
     '<div class="lab">心愿</div>'+chips('wish',CUSTOM_WISH)+
     '<button class="btn main" id="cgo">就这样开始</button><button class="btn" id="cback">算了，回房间</button></div>');
    var c=document.getElementById('cty');c.addEventListener('change',function(){sel.country=c.value;sel.place='';render()});
    var p=document.getElementById('cpl');if(p)p.addEventListener('change',function(){sel.place=p.value});
    [].forEach.call(view.querySelectorAll('[data-g]'),function(b){b.addEventListener('click',function(){sel[b.getAttribute('data-g')]=b.getAttribute('data-v');render()})});
    on('cgo',function(){start(freshSeed(),null,sel)});on('cback',hub);
  }
  render();window.scrollTo(0,0);
}
function applyCustom(c){
  if(!c)return;
  var r=sub('custom');
  if(c.country){S.C=COUNTRIES.filter(function(x){return String(x.code)===c.country})[0];S.cn=S.C.code===156;S.urban=r()<param(S.C).u}
  if(c.q)S.q=+c.q;if(c.sex)S.sex=+c.sex;if(c.special)S.special=c.special;
  if(c.job){S.job=c.job;if(c.job==='doctor')S.minWork=6;if(['artist','doctor','shop','phd'].indexOf(c.job)>=0)S.path=c.job}
  if(c.wish==='solo'){S.solo=true;S.flags.single=1}else if(c.wish==='rich'){S.q=5;S.urban=true}else if(c.wish){S.path=c.wish;if(c.wish==='travel')S.solo=true}
  if(c.place){S.cn=true;S.C=COUNTRIES.filter(function(x){return x.code===156})[0];S.urban=c.place[0]==='c'}
  if(S.special==='left')S.urban=false;
  S.customPlace=c.place||'';
  S.wish=null;S.custom=c;
}
function closeKids(){return S.kids.length?S.kids.reduce(function(s,k){return s+k.close},0)/S.kids.length:null}
function fix(){S.health=clamp(S.health);S.heart=clamp(S.heart);S.career=clamp(S.career);S.friends=clamp(S.friends);S.parents.close=clamp(S.parents.close);if(S.partner)S.partner.close=clamp(S.partner.close);S.kids.forEach(function(k){k.close=clamp(k.close)})}
function keywords(){
  var k=[];if(S.age<18)k.push('短暂');if(S.age>=85)k.push('长寿');if(S.moved)k.push('远行');if(S.flags.divorced)k.push('分开');if(S.partner&&S.partner.close>70)k.push('相伴');
  if(S.kids.length>=2)k.push('热闹');if(S.edu==='college'||S.edu==='phd')k.push('读书');if(S.edu==='craft')k.push('手艺');if(S.peakMoney>1000000)k.push('安稳');if(S.money<0)k.push('拮据');
  if(S.heart>75)k.push('自在');if(S.career>80)k.push('事业');if(S.friends>70)k.push('朋友');if(!k.length)k.push('平常');return k.slice(0,3);
}
function quote(){var r=sub('text','quote');var key=S.age<18?'early':S.flags.divorced?'divorce':S.age>=88?'long':S.wish?'wish':S.career>80&&closeAvg()<45?'work':closeAvg()>70?'family':S.moved?'moved':S.flags.single||S.solo?'solo':'base';var a=QUOTES[key];return a[r()*a.length|0]}
function gains(){
  var g1=[],l1=[];
  if(S.peakMoney>800000)g1.push('最多时有 ¥'+Math.round(S.peakMoney/10000)+' 万积蓄');if(S.career>75)g1.push('事业做得很好');if(S.heart>70)g1.push('大多数日子过得自在');if(S.partner&&S.partner.close>65)g1.push('身边一直有人陪');if(S.kids.length&&closeKids()>65)g1.push('和孩子很亲');if(S.age>=85)g1.push('活到了 '+S.age+' 岁');if(S.wish)g1.push('实现了「'+S.wish.t+'」');
  if(S.flags.divorced)l1.push('和伴侣分开了');if(S.kids.length&&closeKids()<40)l1.push('孩子和你不太亲');if(S.retireTo&&S.retireTo<S.e)l1.push('退休后积蓄只够撑到 '+S.retireTo+' 岁');if(S.health<40&&S.age>50)l1.push('后半生身体不太好');if(S.friends<25)l1.push('朋友越来越少');if(S.heart<35)l1.push('心里常常空落落的');
  return{g:g1.length?g1:['平平常常地过完了一生'],l:l1.length?l1:['说不上缺了什么']};
}
function end(){
  MUS.set('end');clearTimeout(timer);S.e=S.age;fix();drawLife();frame(S.age+' 岁，旅程走到了终点。');
  var snap=snapNow();
  var kw=keywords(),q=quote(),gl=gains();
  var title=S.wish?S.wish.t:S.placeName;
  var stats=['你活到了 '+S.age+' 岁。'+(S.cn?'中国人均预期寿命约 '+Math.round(DATA.e0)+' 岁（国家卫健委，2025）。':S.C.name+'的'+(S.sex?'女性':'男性')+'平均能活到约 '+Math.round(S.C.e0[S.sex])+' 岁（联合国，2023）。'),'全世界今天出生的婴儿，平均能活到约 '+Math.round((WORLD.e0[0]+WORLD.e0[1])/2)+' 岁（联合国，2023）。'];
  if(S.cn&&(S.edu==='college'||S.edu==='phd'))stats.push('你读了大学。中国高等教育毛入学率约 '+Math.round(DATA.he*100)+'%（2025）。');
  else if(S.cn&&S.age>=18)stats.push('你没有读大学。在中国，这一代年轻人里约 '+Math.round((1-DATA.he)*100)+'% 也没有读。');
  if(S.cn&&(S.partner||S.flags.divorced))stats.push('中国人平均在约 '+Math.round(DATA.marry)+' 岁第一次结婚（2020 年人口普查）。');
  lives.push({title:title,age:S.age,kw:kw,g:gl.g,l:gl.l,snap:snap,seed:S.seed,wish:S.wish,custom:!!S.custom,q:q,n:lives.length+1,place:S.placeName});persist();
  var mine=lives[lives.length-1];
  show('<div class="card out"><div class="age">一生的记录</div><div id="twe" class="twbox big"></div><div id="erest" hidden>'+
   '<canvas id="cardc" width="540" height="720"></canvas><div class="two" style="margin-top:8px"><button class="mini" id="rep">再看一遍回忆</button><button class="mini" id="savec">保存这张记录</button></div><div class="two" style="margin-top:8px"><button class="mini" id="postc">用这张图发笔记</button><button class="mini" id="cmtc">'+(S.custom?'发到评论区':'把起点码发到评论区')+'</button></div><p class="tiny" id="sharemsg"></p>'+
   '<div class="two" style="margin-top:12px"><div><b class="plus">得到了</b><ul class="chg">'+gl.g.map(function(x){return'<li>'+h(x)+'</li>'}).join('')+'</ul></div><div><b class="minus">没能留住</b><ul class="chg">'+gl.l.map(function(x){return'<li>'+h(x)+'</li>'}).join('')+'</ul></div></div>'+
   '<ul class="chg tiny" style="margin-top:10px">'+stats.map(function(x){return'<li>'+h(x)+'</li>'}).join('')+'</ul>'+
   '<button class="btn" id="again">从同一个起点再走一次<small>出生和际遇不变，看看换一种选择会怎样</small></button>'+
   '<button class="btn main" id="home">回到房间</button></div></div>');
  var cc=document.getElementById('cardc'),fr=S.frames.slice(),fin=function(c){drawCard(c,mine,q,kw)};var season=['春天','夏天','秋天','冬天'][sub('end')()*4|0];
  typeLines(document.getElementById('twe'),[S.age+' 岁那年'+season+'。','这段旅程，慢慢走到了终点。'],function(){var r=document.getElementById('erest');if(r){r.hidden=false;r.className='fade'}playReplay(cc,fr,fin)});
  on('rep',function(){playReplay(cc,fr,fin)});
  var code=mine.custom?'':codeOf(mine.seed,wishIdx(mine.wish));
  on('savec',function(){shareMsg('正在保存…');RJ.saveImage(cardURL(mine)).then(function(r){shareMsg(r==='ok'?'已保存到相册。':r==='unsupported'?'这里不能直接保存，可以截图保存。':'没有保存成功，可以再试一次或截图。')})});
  on('postc',function(){RJ.postNote({title:'我在人生假如里活了一辈子',content:'我在「人生假如」里出生在'+mine.place+'，活到了 '+mine.age+' 岁。关键词：'+mine.kw.join('、')+'。\n「'+mine.q+'」'+(code?'\n起点码 '+code+'，你从这里出发会怎样？':'')+'\n#人生假如',dataUrl:cardURL(mine)}).then(function(r){if(r!=='ok')shareMsg(r==='unsupported'?'这里不能直接发笔记，可以先保存图片。':'没有打开发笔记页，可以再试一次。')})});
  on('cmtc',function(){var txt='我在「人生假如」里出生在'+mine.place+'，活到了 '+mine.age+' 岁。'+(code?'你从这里出发会怎样？起点码 '+code:'');RJ.comment({content:txt,dataUrl:cardURL(mine)}).then(function(r){if(r!=='ok')shareMsg((r==='unsupported'?'这里不能直接发评论。':'没有打开评论区。')+(code?'起点码是 '+code+'，可以抄下来发给朋友。':''))})});
  on('again',function(){start(S.seed,S.wish,S.custom)});on('home',hub);
}
var rpId=0;
function playReplay(c,frames,finish,onDone){
  var x=c.getContext('2d'),my=++rpId,per=1500,t0=null,n=frames.length;
  function step(ts){
    if(my!==rpId||!document.body.contains(c))return;
    if(t0==null)t0=ts;var t=ts-t0,i=Math.floor(t/per);
    if(i>=n){finish(c);if(onDone)onDone();return}
    var f=frames[i],p=(t-i*per)/per;
    var sc=c.width/270;x.setTransform(sc,0,0,sc,0,0);x.imageSmoothingEnabled=false;x.fillStyle='#2E3350';x.fillRect(0,0,270,360);
    x.globalAlpha=Math.min(1,p*3);x.drawImage(f.img,0,20,270,168);x.globalAlpha=1;
    x.fillStyle='#F3C969';x.font='12px RJPixel,sans-serif';x.fillText('人生假如 · 一生回忆',14,15);
    x.fillStyle='#F4ECD8';x.font='bold 46px Silkscreen,monospace';var aw=x.measureText(String(f.age)).width;x.fillText(String(f.age),14,250);
    x.font='12px RJPixel,sans-serif';x.fillText('岁',22+aw,250);
    x.font='12px RJPixel,sans-serif';x.globalAlpha=Math.min(1,p*2.5);wrap(x,f.t,14,282,242,18);x.globalAlpha=1;
    for(var k=0;k<n;k++){x.fillStyle=k<=i?'#F3C969':'#4A4F78';x.fillRect(14+k*(242/n),344,242/n-3,4)}
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
function shareMsg(t){var e=document.getElementById('sharemsg');if(e)e.textContent=t}
function cardURL(l){var c=document.createElement('canvas');c.width=1080;c.height=1440;drawCard(c,l,l.q,l.kw);return c.toDataURL('image/png')}
function drawCard(c,l,q,kw){
  var x=c.getContext('2d'),sc=c.width/270;x.setTransform(sc,0,0,sc,0,0);x.imageSmoothingEnabled=false;
  x.fillStyle='#F4ECD8';x.fillRect(0,0,270,360);x.fillStyle='#3B3540';x.fillRect(0,0,270,3);x.fillRect(0,357,270,3);x.fillRect(0,0,3,360);x.fillRect(267,0,3,360);
  x.font='12px RJPixel,sans-serif';x.fillText('人生假如',14,22);x.fillStyle='#6B6070';x.fillText('第 '+(l.n||lives.length)+' 种人生',200,22);
  x.drawImage(l.snap,14,30,242,150);x.strokeStyle='#3B3540';x.lineWidth=2;x.strokeRect(14,30,242,150);
  x.fillStyle='#3B3540';x.font='12px RJPixel,sans-serif';wrap(x,l.title,14,200,180,16);x.font='24px RJPixel,sans-serif';var ag=String(l.age);x.fillText(ag,256-x.measureText(ag).width-14,206);x.font='12px RJPixel,sans-serif';x.fillText('岁',244,206);
  x.fillStyle='#6B6070';x.fillText(kw.join(' / '),14,226);
  x.fillStyle='#C9B793';x.fillRect(14,236,242,2);
  x.fillStyle='#3B3540';x.font='12px RJPixel,sans-serif';wrap(x,'「'+q+'」',14,258,242,18);
  x.fillStyle='#6B6070';x.font='12px RJPixel,sans-serif';x.fillText((l.custom?'定制的假如':'起点码 '+codeOf(l.seed,wishIdx(l.wish)))+'  ·  K.Y.',14,346);
}
function wrap(x,t,X,Y,W,L){var line='';for(var i=0;i<t.length;i++){var tt=line+t[i];if(x.measureText(tt).width>W){x.fillText(line,X,Y);Y+=L;line=t[i]}else line=tt}x.fillText(line,X,Y)}
function today(){
  drawRoom();
  show('<div class="card"><h1>回到今天</h1><p>你试过了 '+lives.length+' 种人生。</p>'+
   lives.map(function(l){return'<div class="lv"><b>'+h(l.title)+'</b> · '+l.age+' 岁<br><span class="plus">得到了：</span>'+h(l.g.join('，'))+'<br><span class="minus">没能留住：</span>'+h(l.l.join('，'))+'</div>'}).join('')+
   '<p style="margin-top:8px">每一种都有你想要的，也都有你不想要的。窗外还是今天，你也还是你。</p><h2>回到今天，你想多给哪一格一点时间？</h2>'+
   ['w','f','b','s'].map(function(k){return'<button class="btn" data-t="'+k+'">'+NAMES[k][0]+'<small>'+NAMES[k][1]+'</small></button>'}).join('')+'</div>');
  [].forEach.call(view.querySelectorAll('[data-t]'),function(b){b.addEventListener('click',function(){todayCard(b.getAttribute('data-t'))})});
}
function drawToday(c,line){
  var x=c.getContext('2d'),sc=c.width/270;x.setTransform(sc,0,0,sc,0,0);x.imageSmoothingEnabled=false;
  x.fillStyle='#2E3350';x.fillRect(0,0,270,360);x.drawImage(todaySnap,14,30,242,150);x.strokeStyle='#F4ECD8';x.lineWidth=2;x.strokeRect(14,30,242,150);
  x.fillStyle='#F3C969';x.font='12px RJPixel,sans-serif';x.fillText('人生假如 · 今天',14,22);
  x.fillStyle='#F4ECD8';x.font='24px RJPixel,sans-serif';x.fillText('我试过了 '+lives.length+' 种人生，',14,208);x.fillText('然后回到了今天。',14,238);
  x.font='12px RJPixel,sans-serif';x.fillStyle='#C9C3D8';lives.slice(-4).forEach(function(l,i){x.fillText('· '+l.title+'，'+l.age+' 岁',14,262+i*16)});
  x.fillStyle='#F3C969';x.font='12px RJPixel,sans-serif';wrap(x,'今天我想：'+line,14,330,242,16);
}
var todaySnap=null;
function todayCard(k){
  var line={w:'把想做的事，认真做下去。',f:'今晚给家里打个电话。',b:'明天早上，出门走一走。',s:'留一点时间，给自己喜欢的事。'}[k];
  todaySnap=snapNow();
  show('<div class="card out"><h2>今天卡</h2><canvas id="tc" width="540" height="720"></canvas><div class="two" style="margin-top:8px"><button class="mini" id="savet">保存今天卡</button><button class="mini" id="postt">用这张图发笔记</button></div><p class="tiny" id="sharemsg"></p><button class="btn" id="home2">回到房间</button></div>');
  drawToday(document.getElementById('tc'),line);
  function url(){var c=document.createElement('canvas');c.width=1080;c.height=1440;drawToday(c,line);return c.toDataURL('image/png')}
  on('savet',function(){shareMsg('正在保存…');RJ.saveImage(url()).then(function(r){shareMsg(r==='ok'?'已保存到相册。':r==='unsupported'?'这里不能直接保存，可以截图保存。':'没有保存成功，可以再试一次或截图。')})});
  on('postt',function(){RJ.postNote({title:'我试过了 '+lives.length+' 种人生',content:'我在「人生假如」里试过了 '+lives.length+' 种人生，然后回到了今天。\n今天我想：'+line+'\n#人生假如',dataUrl:url()}).then(function(r){if(r!=='ok')shareMsg(r==='unsupported'?'这里不能直接发笔记，可以先保存图片。':'没有打开发笔记页，可以再试一次。')})});
  on('home2',hub);
}
/* ---------- 记录：只存容器 Storage，拿不到时只在内存 ---------- */
var RJ=window.RJ_PLATFORM||{load:function(){return Promise.resolve({ok:false,data:{}})},save:function(){return Promise.resolve(false)},saveImage:function(){return Promise.resolve('unsupported')},postNote:function(){return Promise.resolve('unsupported')},comment:function(){return Promise.resolve('unsupported')}};
var storeOK=false;
function persist(){if(!storeOK)return;RJ.save({v:1,seen:META.seen,muted:META.muted,lives:lives.slice(-12).map(function(l){var c=document.createElement('canvas');c.width=180;c.height=112;c.getContext('2d').drawImage(l.snap,0,0,180,112);return{title:l.title,age:l.age,kw:l.kw,g:l.g,l:l.l,seed:l.seed,wish:l.wish?l.wish.id:null,custom:l.custom,q:l.q,n:l.n,place:l.place,img:c.toDataURL('image/png')}})})}
function restore(){
  RJ.load().then(function(r){
    storeOK=r.ok;var sn=document.getElementById('storenote');if(sn)sn.hidden=r.ok;
    var d0=r.data||{};META.seen=!!d0.seen;META.muted=!!d0.muted;if(META.muted&&MUS.setWant){MUS.setWant(false);musLabel()}
    var L=d0.lives;
    if(L&&L.length&&!lives.length)L.forEach(function(d){var c=document.createElement('canvas');c.width=360;c.height=224;var img=new Image();img.onload=function(){var x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(img,0,0,360,224);if(!S&&!document.getElementById('twi'))hub()};img.src=d.img;
      lives.push({title:d.title,age:d.age,kw:d.kw||[],g:d.g||[],l:d.l||[],snap:c,seed:d.seed,wish:WISHES.filter(function(w){return w.id===d.wish})[0]||null,custom:!!d.custom,q:d.q||'',n:d.n,place:d.place||d.title})});
    if(!META.seen)intro();else hub();
  },function(){intro()});
}
document.getElementById('scene').addEventListener('click',function(){if(S&&!S.paused&&!S.dead&&S.queue){fast=true}});
var lastT=0;function sceneLoop(ts){var dt=Math.min(100,ts-lastT);lastT=ts;if(S&&S.queue&&!S.dead&&document.getElementById('ag')){var tr=document.getElementById('tr'),tron=tr&&tr.className==='tr on';var moving=!S.paused&&(!!timer||tron);S.walking=moving;if(moving){var boost=tron?5:1;S.scroll=(S.scroll||0)+dt*0.012*boost*(fast?4:speedK==='quick'?1.8:speedK==='slow'?.7:1)}if(ts-(S.lastDraw||0)>80){S.lastDraw=ts;drawLife()}}requestAnimationFrame(sceneLoop)}
requestAnimationFrame(sceneLoop);
requestAnimationFrame(glowLoop);
var MUS=window.RJ_MUSIC||{set:function(){},toggle:function(){return false},isOn:function(){return false}};
function musLabel(){var b=document.getElementById('mus');if(b)b.textContent=MUS.isOn()?'音乐 开':'音乐 关'}
var mb=document.getElementById('mus');if(mb)mb.addEventListener('click',function(e){e.stopPropagation();MUS.toggle();META.muted=!MUS.isOn();musLabel();persist()});musLabel();
var META={seen:false,muted:false};
function intro(){
  LAMP=0;drawRoom();var t0=null;
  show('<div class="card intro"><button class="skip" id="skip">跳过</button><div id="twi" class="twbox big"></div><div id="irest" hidden><button class="btn main" id="istart">打开假如机</button></div></div>');
  function lamp(ts){if(t0==null)t0=ts;LAMP=reduceM?1:Math.min(1,(ts-t0)/1400);if(!S)drawRoom();if(LAMP<1&&document.getElementById('twi'))requestAnimationFrame(lamp)}
  requestAnimationFrame(lamp);
  function done(){META.seen=true;persist();LAMP=1;if(typing)typing.finish(true);hub()}
  on('skip',done);on('istart',done);
  setTimeout(function(){var el=document.getElementById('twi');if(el)typeLines(el,['一个普通的晚上。','台灯亮了。','你打开了一台「假如机」。','它可以让你，试一试另一种人生。'],function(){var r=document.getElementById('irest');if(r){r.hidden=false;r.className='fade'}})},reduceM?0:900);
}
restore();
/* 顶部避让：内容从系统安全区和可见宿主按钮（胶囊或返回 / 作者 / 分享）的下方开始 */
if(RJ.windowInfo)RJ.windowInfo().then(function(info){if(!info||!info.safeArea)return;var mb=info.menuButtons||{};function ok(r){return r&&r.width>0&&r.height>0}
  var rects=ok(mb.capsule)?[mb.capsule]:[mb.back,mb.me,mb.share].filter(ok);var top=rects.reduce(function(m,r){return Math.max(m,r.bottom)},info.safeArea.top||0);
  var w=document.querySelector('.wrap');if(w&&top>=0){w.style.setProperty('--top',Math.round(top+10)+'px');w.className+=' measured'}});
try{if(document.fonts&&document.fonts.load){document.fonts.load('12px RJPixel');document.fonts.load('12px Silkscreen')}}catch(e){}
}
