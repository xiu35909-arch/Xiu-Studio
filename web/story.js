"use strict";

const Story = (() => {
  const scenes = {
    train: "海岸列车", beacon: "岬角灯塔", sail: "帆影", town: "山城屋顶",
    dusk: "落日海滩", night: "月光车站", studio: "静物展台", fox: "星星邮差",
    pack: "产品亮相", detail: "结构微距", flip: "翻转展示", carry: "随行特写"
  };
  const tones = { clear: "晴空", honey: "暖阳", pink: "霞光", blue: "蓝调" };
  const types = { film: "故事短片", comic: "连载漫剧", trip: "旅行日记", ad: "商品短片", poster: "单张海报" };
  const ratios = ["16:9", "9:16", "1:1", "3:4"];
  const cues = [
    [/狐狸|邮差|星邮局|星星派送/, "fox"],
    [/月光|入夜|夜色|深夜|星空|星光|车站|站台|月亮/, "night"],
    [/火车|铁路|列车|铁道|电车|轨道/, "train"],
    [/灯塔|礁石|悬崖|岛屿|岬角/, "beacon"],
    [/夕阳|晚霞|落日|日落|暮色|黄昏|沙滩|海滩/, "dusk"],
    [/帆|船|远航|水面|波光|海鸥|海风|大海/, "sail"],
    [/房|窗|小镇|村|城|家|街|屋顶|屋檐/, "town"],
    [/特写|产品|商品|展台|静物|瓶子|陶罐/, "studio"]
  ];
  const defaults = ["train","beacon","sail","town","dusk","night"];
  const id = () => crypto.randomUUID();
  const total = p => p.shots.reduce((n, s) => n + s.seconds, 0);
  const inRange = (n, low, high) => Math.min(high, Math.max(low, Math.round(Number(n) || low)));
  const valid = (key, dict) => typeof key === "string" && Object.hasOwn(dict, key);
  function shot(caption = "", scene = "train", seconds = 3) {
    return {caption, scene, seconds, prompt: caption, picture: "", motion: "push", text: "subtitle"};
  }
  function blank(name = "未命名作品", type = "film") {
    const card = type === "poster", ad = type === "ad";
    const first = shot(card ? name : "", ad || card ? "studio" : type === "comic" ? "fox" : "train");
    first.text = "title";
    return {
      id: id(), name, type, ratio: card ? "3:4" : (ad || type === "comic") ? "9:16" : "16:9", script: "", count: card ? 1 : 6,
      seconds: 3, tone: "clear", by: "小貅", credit: true, shots: [first]
    };
  }
  function demo() {
    const p = blank("开往夏天的列车");
    p.script = "那年夏天，我搭上了去海边的列车。白色灯塔站在风里。一艘小船，慢慢驶过蓝色的午后。山城的屋顶，晒着刚洗好的云。落日把海滩染成橘子色。月亮升起，车站只剩下我和晚风。";
    p.shots = arrange(p);
    p.shots[0].caption = p.name;
    return p;
  }

  // Preserve the whole script. Prefer natural pauses, even when two lines differ in length.
  function split(text, count) {
    const chars = Array.from(text.trim());
    const cuts = [0];
    const stops = /[。！？!?\n]/;
    const words = chars.filter(ch=>!/[\s，。、！？；：,.!?:;]/.test(ch)).length;
    const phrases = text.split(/[。！？!?\n]+/).filter(s=>s.trim()).length;
    const n = Math.min(count, Math.max(1, phrases, Math.floor(words/5)));
    const sentences = chars.flatMap((c, i) => stops.test(c) ? [i + 1] : []);
    if (sentences.at(-1) !== chars.length) sentences.push(chars.length);
    if (sentences.length === n) cuts.push(...sentences.slice(0, -1));
    else for (let i = 1; i < n; i++) {
      const from = cuts.at(-1);
      const end = chars.length - (n - i);
      const aim = from + (chars.length - from) / (n - i + 1);
      const limit = Math.min(end, Math.ceil(aim + chars.length / n));
      let best = from + 1, score = Infinity;
      for (let j = best; j <= limit; j++) {
        const mark = chars[j - 1];
        const penalty = stops.test(mark) ? 0 : /[，、；,.\s]/.test(mark) ? 0.28 : 0.56;
        const cost = Math.abs(aim - j) + penalty * chars.length / n;
        if (cost < score) { best = j; score = cost; }
      }
      cuts.push(best);
    }
    const parts = [];
    for(const [i,a] of cuts.entries()) {
      const line=chars.slice(a, cuts[i+1]).join("").trim();
      if(!line) continue;
      if(parts.length && /^[，。、！？；：,.!?:;]+$/.test(line)) parts[parts.length-1]+=line;
      else parts.push(line);
    }
    return parts;
  }
  function adBrief(p) {
    const brief=p.script.trim();
    if(p.type!=="ad" || !/广告|带货|卖点|主打/.test(brief)) return null;
    const span=brief.match(/(\d{1,3})\s*(秒|分钟|s\b)/i);
    const duration=inRange(span?+span[1]*(span[2]==="分钟"?60:1):p.count*p.seconds,1,360);
    const n=Math.min(duration, Math.max(p.count, Math.ceil(duration/15)));
    const subject=brief.split(/广告|宣传|[，,。]/)[0].replace(/^.*?(?:\d+\s*(?:秒|分钟|s)|一条|一支|一个)\s*的?/i,"")
      .replace(/^.*?\d+\s*(?:秒|分钟|s)的?/i,"").replace(/^[为给]/,"").trim() || p.name;
    const claims=brief.split(/主打|卖点(?:是|为)?|突出|强调/).at(-1).replace(/^[：:\s]+/,"").split(/[，、。；,;\n]+/).map(s=>s.trim()).filter(Boolean);
    const features=claims.length && claims[0]!==subject?claims:[subject];
    const slots=Math.max(1,n-3);
    const parts=Array.from({length:slots},(_,i)=>features.slice(Math.floor(i*features.length/slots),Math.floor((i+1)*features.length/slots)).join("，") || features[i%features.length]);
    const lines=n<4?[subject,...features].slice(0,n):["出发之前，带上什么？",subject,...parts,"带上"+subject+"，即刻出发"];
    const shotsForProduct=/杯|水壶|随行瓶/.test(subject);
    const scenes=shotsForProduct?["train","pack","detail","flip","carry","studio"]:["town","studio","sail","dusk","train","beacon"];
    return Array.from({length:n},(_,i)=>{
      const scene=i===n-1?(shotsForProduct?"pack":"studio"):scenes[i%scenes.length];
      const s=shot(lines[i] || subject,scene,Math.floor(duration*(i+1)/n)-Math.floor(duration*i/n));
      s.prompt=subject+" · "+Story.scenes[scene]+"，"+s.caption+"，保持产品外形与材质一致";
      s.motion=i%3===1?"pan":"push";
      return s;
    });
  }
  function arrange(p) {
    const ad=adBrief(p);
    if(ad) return ad;
    const lines = split(p.script, p.type === "poster" ? 1 : p.count);
    return lines.map((line, i) => {
      const fallback = p.type === "comic" ? ["fox","night","town","fox","dusk","night"][i%6] : p.type === "ad" || p.type === "poster" ? "studio" : defaults[(i + (p.type === "trip" ? 2 : 0)) % defaults.length];
      const scene = cues.find(([regex]) => regex.test(line))?.[1] || fallback;
      const s = shot(line, scene, p.seconds);
      if (!i && Array.from(line).length <= 24) s.text = "title";
      return s;
    });
  }
  function importFile(data) {
    const p = data?.project;
    const fail = () => { throw new Error("工程文件格式或内容不支持"); };
    if (data?.format !== "xiu-studio/1" || !p || !valid(p.type, types) || !valid(p.tone, tones)
        || !ratios.includes(p.ratio) || !Array.isArray(p.shots) || !p.shots.length || p.shots.length > 24
        || (p.type === "poster" && p.shots.length !== 1)) fail();
    const check = (s, max) => { if (typeof s !== "string" || s.length > max) fail(); return s; };
    const fresh = blank(check(p.name, 80), p.type);
    Object.assign(fresh, {ratio:p.ratio, tone:p.tone, script:check(p.script, 4000),
      by:check(p.by, 40), credit:!!p.credit, seconds:inRange(p.seconds, 1, 15), count:inRange(p.count, 1, 24)});
    fresh.shots = p.shots.map(s => {
      if (!s || !valid(s.scene, scenes) || !["push","still","pan"].includes(s.motion)
          || !["title","subtitle","none"].includes(s.text)) fail();
      const picture = check(s.picture, 12000000);
      if (picture && !/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(picture)) fail();
      return {scene:s.scene, caption:check(s.caption, 4000), prompt:check(s.prompt, 4000), picture,
        seconds:inRange(s.seconds, 1, 15), motion:s.motion, text:s.text};
    });
    return fresh;
  }

  return {scenes, tones, types, ratios, total, inRange, shot, blank, demo, arrange, importFile};
})();
