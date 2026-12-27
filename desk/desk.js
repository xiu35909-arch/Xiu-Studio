"use strict";

const $=id=>document.getElementById(id);
const icons={
  home:"M3 10 12 3l9 7v10H3zM9 20v-7h6v7",
  folder:"M3 18V6a2 2 0 012-2h5l3 3h6a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2ZM3 10h18",
  grid:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  movie:"M3 8h18v11a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 8V4l17-2 1 4M7 4l3 3m4-4 3 3m-7 6 5 3-5 3z",
  spark:"M10 5q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8ZM18 2v6m-3-3h6M19 16v4m-2-2h4",
  mic:"M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8",
  move:"M4 9l4-5h11m-4-3 4 3-4 4M20 15l-4 5H5m4 3-4-3 4-4M7 12h10",
  image:"M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 9h.4",
  editor:"M3 4h18v16H3zM7 4v16m10-16v16M3 9h4m-4 6h4m10-6h4m-4 6h4M7 12h10",
  plus:"M5 12h14M12 5v14",close:"M5 5l14 14M19 5L5 19",next:"M9 5l7 7-7 7",
  back:"M20 12H4m7 7-7-7 7-7",arrow:"M4 12h16m-7-7 7 7-7 7",play:"M7 4l13 8-13 8Z",
  gear:"M9 3h6l1 3 4 1 2 5-2 3v3l-5 3-3-1-3 1-5-3v-3l-2-3 2-5 4-1zM15 12a3 3 0 11-6 0 3 3 0 016 0",
  book:"M3 4h6l3 3 3-3h6v15h-6l-3 2-3-2H3zM12 7v14",
  menu:"M3 5h18M3 12h18M3 19h18",external:"M14 3h7v7m0-7L10 14M9 5H4v15h15v-5",
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const esc=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
document.querySelectorAll("[data-i]").forEach(b=>b.insertAdjacentHTML("afterbegin",icon(b.dataset.i)));

const modes=[
  {id:"short_film",name:"剧情短片",type:"film",scene:"sail",tone:"honey",ratio:"16:9",hint:"人物、场景与叙事",title:"寄往夏天的信",text:"女孩在海边小镇的旧书店发现一封没有寄出的信。她沿着信里的路线寻找收信人，最后来到灯塔下。用三幕讲述一次与过去的告别。"},
  {id:"ecommerce_ad",name:"电商广告",type:"ad",scene:"pack",ratio:"9:16",hint:"从商品卖点到成片",title:"带杯出发",text:"帮我做一条30秒的保温杯广告，主打单手开盖、倒置防漏、通勤方便。"},
  {id:"comic_drama",name:"连载漫剧",type:"comic",scene:"fox",ratio:"9:16",hint:"连续剧情和角色设定",title:"星邮局的第七封信",text:"夜班邮差每天为星星派送信件。这一晚，云端邮局收到了一封来自明天的退信。主角是一只穿橙色斗篷的小狐狸，每集结尾保留一个线索。"},
  {id:"travel_promo",name:"文旅宣传",type:"trip",scene:"beacon",ratio:"16:9",hint:"风光、路线与人文",title:"海岸小镇一日",text:"清晨乘列车到达海边。沿着山城的屋顶寻找早餐。下午去白色灯塔看海风吹帆。日落时沿沙滩散步。月光下回到车站。"},
  {id:"product_poster",name:"商品海报",type:"poster",scene:"studio",tone:"pink",ratio:"3:4",hint:"主视觉与系列海报",title:"落日余香",text:"为一款海盐香氛做一组海报。暖色瓶身配礁石与海浪，第一张突出轮廓，第二张聚焦瓶盖的质感，第三张留出短标题的位置。"}
];
const examples={
  short_film:[
    ["town","寄往夏天的信"],["town","旧书里掉出一封信，邮票还没贴。"],
    ["sail","信里只画了一条去海边的路。"],["beacon","沿着那条路，她又见到了白灯塔。"],
    ["dusk","落款，是十年前的自己。"],["night","她在背面写下，我过得很好。"]
  ],
  comic_drama:[
    ["night","星邮局的第七封信"],["fox","小狐狸送走了今晚最后一颗星。"],
    ["town","山城的窗户，一扇一扇熄灭。"],["fox","邮袋里，忽然多了一封退信。"],
    ["train","邮戳上的日期，是明天。"],["fox","收信人，怎么会是我？"]
  ],
  travel_promo:[
    ["train","海岸小镇一日"],["town","第一站，去老街吃一碗热面。"],
    ["beacon","顺着花坡，爬到白色灯塔下。"],["sail","下午，在港口数一数船帆。"],
    ["dusk","晚霞亮起，沿着沙滩慢慢走。"],["night","搭上末班车，把海风带回家。"]
  ],
  product_poster:[["studio","落日余香"]]
};
const panels={
  produce:["AI 制片","/"],lab:["模型实验室","/sandbox"],graphic:["图文成片","/pipelines/standard"],
  host:["数字人口播","/pipelines/digital-human"],dance:["动作迁移","/pipelines/action-transfer"],settings:["模型设置","/settings"]
};
const tools=[
  ["lab","spark","试文案、图片和视频"],["graphic","image","套用模板，配音成片"],
  ["host","mic","形象与口播文案"],["dance","move","参考动作驱动角色"]
];
const paths={home:"创作首页",library:"我的项目",templates:"模板库",models:"模型目录",help:"使用指南"};
let service={active:false,voices:{}},catalog={scenarios:[],templates:[],models:{}};
let activeRoute=0, notification;
const dialog=$("dialog"), page=$("page");
async function api(path,data) {
  const res=await fetch("/desk/"+path,data?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}:{});
  const body=await res.json();
  if(!res.ok) throw new Error(body.error||"服务没有返回结果");
  return body;
}
function toast(text) {
  clearTimeout(notification);$("toast").hidden=false;$("toast").textContent=text;
  notification=setTimeout(()=>{$("toast").hidden=true;},3600);
}
function popup(title,body) {
  $("dialogTitle").textContent=title;$("form").innerHTML=body;
  if(!dialog.open) dialog.showModal();
}
function heading(title,more="") {
  return `<div class="listHead"><h2>${title}</h2>${more}</div>`;
}
function more(label,href) {return `<a class="more" href="#${href}">${label} ${icon("next")}</a>`;}
function cover(s,badge=true) {
  return `<div class="cover"><canvas width="504" height="292" data-cover="${s.id}"></canvas>${badge?`<span class="tag">${icon(s.type==="poster"?"image":"movie")} ${s.ratio}</span>`:""}</div>`;
}
function posterArt() {
  document.querySelectorAll("[data-cover]").forEach(canvas=>{
    const s=modes.find(item=>item.id===canvas.dataset.cover);
    if(!s) return;
    Art.draw(canvas,{tone:s.tone||"clear"},Story.shot("",s.scene),.26,false);
  });
}
function home() {
  const cards=modes.map(s=>`<button class="card" data-new="${s.id}">${cover(s)}
    <div class="desc"><h3>${s.name} ${icon("arrow")}</h3><small>${s.hint}</small></div></button>`).join("");
  const quick=tools.map(([link,glyph,hint])=>`<a class="tool" href="#${link}"><span class="glyph">${icon(glyph)}</span>
    <div><b>${panels[link][0]}</b><small>${hint}</small></div></a>`).join("");
  page.innerHTML=`<section class="hero">
    <canvas id="horizon" width="1536" height="864"></canvas>
    <div><small>XIU STUDIO　/　创作工作台</small>
    <h2>今天，拍点什么？</h2><p>写下一个想法，从第一幕开始。</p>
    <div class="actions"><button class="hot" id="mainAction">${icon("spark")}${service.active?"进入 AI 制片":"新建本地作品"}</button>
      <button class="glass" id="local">${icon("editor")}本地剪辑</button></div></div>
    <button class="folio" id="sample">${icon("play")}体验《开往夏天的列车》</button>
  </section>
  ${heading("开始创作",more("我的项目","library"))}<div class="cards">${cards}</div>
  ${heading("创作工具",more("浏览模板","templates"))}<div class="shortcuts">${quick}</div>
  ${heading("灵感手记",'<span class="hint">选取示例，改成自己的故事</span>')}
  <div class="cases">${[modes[1],modes[2],modes[3]].map(s=>`<button class="case" data-example="${s.id}"><em>${s.name}</em><b>${s.title}</b><p class="hint">${s.text}</p></button>`).join("")}</div>`;
  Art.draw($("horizon"),{tone:"clear"},Story.shot("","train"),.65,false);
  posterArt();
  $("mainAction").onclick=()=>{if(service.active) location.hash="produce";else compose();};
  $("local").onclick=()=>location.assign("/editor.html");
  $("sample").onclick=()=>{
    sessionStorage.setItem("xiu-transfer",JSON.stringify({demo:true}));
    location.assign("/editor.html?from=desk");
  };
}
function compose(id=modes[0].id,useExample=false) {
  popup("新建项目",`
    <div class="split">
      <label>创作类型<select id="mode">${modes.map(s=>`<option value="${s.id}">${s.name}</option>`).join("")}</select></label>
      <label>画幅<select id="ratio">${Story.ratios.map(r=>`<option>${r}</option>`).join("")}</select></label>
      <label>集数<input id="parts" type="number" min="1" max="20" value="1"></label>
    </div>
    <div class="strip" id="steps"></div>
    <label>项目名<input id="title" type="text" maxlength="65" placeholder="给作品取个名字"></label>
    <div><div class="row"><label for="idea">创作简报</label><button id="example">填入示例</button></div>
      <textarea id="idea" rows="5" maxlength="4000"></textarea></div>
    <p class="hint" id="note"></p>
    <p role="alert" class="warn" hidden id="error"></p>
    <div class="actions">
      <button id="localDraft" class="${service.active?"outline":"hot"}">${icon("editor")}本地试剪</button>
      ${service.active?`<button id="submit" class="hot">${icon("plus")}创建 AI 草稿</button>`:'<button id="setup" class="outline">连接服务</button>'}
    </div>`);
  const selected=()=>modes.find(s=>s.id===$("mode").value);
  $("mode").value=id;
  function choose() {
    const s=selected(),info=catalog.scenarios.find(v=>v.id===s.id);
    $("ratio").value=s.ratio;
    $("parts").value=info?.defaults?.episodes || 1;
    $("parts").disabled=!service.active||s.type==="poster";
    $("steps").innerHTML=(info?.steps||["导入文字","本地编排","导出"]).map(v=>`<em>${esc(v)}</em>`).join(icon("next"));
    $("idea").placeholder=s.text;
    $("note").textContent=(service.active?"AI 草稿仅保存在本机，进入项目后再按需调用模型。":"未连接 AI 服务。")+
      (s.type==="poster"?"本地试剪只制作一张海报。":"本地试剪按一集编排，使用插画或自己的图片。");
  }
  $("mode").onchange=choose;choose();
  $("example").onclick=()=>{const s=selected();$("title").value=s.title;$("idea").value=s.text;};
  if(useExample) $("example").click();
  function values() {
    const s=selected(),idea=$("idea").value.trim(),title=$("title").value.trim()||idea.slice(0,20);
    if(!idea) {$("idea").focus();fail("请写下创作简报，或点击「填入示例」。");return;}
    return {idea,title,type:s.type,scenario:s.id,episodes:Number($("parts").value),ratio:$("ratio").value};
  }
  const fail=msg=>{$("error").hidden=false;$("error").textContent=msg;};
  $("localDraft").onclick=()=>{
    const data=values();if(!data) return;
    const s=selected(),local=Story.blank(data.title,data.type);
    local.ratio=data.ratio;local.script=data.idea;
    const preset=data.idea===s.text && examples[s.id];
    if(preset) {
      local.tone=s.tone||"clear";
      local.shots=preset.map(([scene,caption],i)=>{
        const shot=Story.shot(i?caption:local.name,scene);
        if(!i)shot.text="title";
        return shot;
      });
    } else local.shots=Story.arrange(local);
    if(local.type==="ad" && local.shots.every(shot=>shot.seconds===local.shots[0].seconds)) local.seconds=local.shots[0].seconds;
    sessionStorage.setItem("xiu-transfer",JSON.stringify({format:"xiu-studio/1",project:local}));
    location.assign("/editor.html?from=desk");
  };
  if(service.active) $("submit").onclick=async()=>{
    const data=values();if(!data) return;
    if(!$("parts").checkValidity()) {fail("集数需为 1 到 20 之间的整数");return;}
    const button=$("submit");button.disabled=true;
    try {
      await api("drafts",data);
      dialog.close();location.hash="library";
      if($("heading").textContent===paths.library) render();
      toast("已创建草稿。打开项目后可开始生成，可能产生模型费用。");
    } catch(e) {fail(e.message);}
    finally {button.disabled=false;}
  };
  else $("setup").onclick=()=>{dialog.close();location.hash="help";};
}
function empty(title,desc,href,label) {
  page.innerHTML=`<div class="empty"><h2>${esc(title)}</h2><p>${esc(desc)}</p>
    <a href="${href}" data-i="next">${label} ${icon("next")}</a></div>`;
}
function disconnected() {
  empty("连接独立创作服务",service.problem||"完整模式需要安装创作服务。安装前可以使用本地剪辑与工程导出。","#help","查看启动说明");
}
async function library(token) {
  const records=service.active?await api("projects"):[];
  if(token!==activeRoute)return;
  page.innerHTML=`<section class="block"><h2>本地作品库</h2><p class="hint">离线剪辑作品保存在当前浏览器，打开编辑器可继续剪辑或导入工程。</p>
    <div class="actions"><a href="/editor.html?library=1" class="more">打开本地作品库 ${icon("arrow")}</a></div></section>`;
  page.insertAdjacentHTML("beforeend",heading("AI 项目 · "+records.length,more("进入制片","produce")));
  if(!records.length) {
    page.insertAdjacentHTML("beforeend",`<section class="empty"><h3>${service.active?"还没有 AI 项目":"尚未连接独立服务"}</h3>
      <p>${service.active?"新建一个草稿，从脚本开始。":"连接后，可在此继续本机的 AI 项目。"}</p>
      <button class="hot" id="first">${service.active?"新建草稿":"使用指南"}</button></section>`);
    $("first").onclick=()=>service.active?compose():location.hash="help";return;
  }
  const names={script_generation:"脚本",character_design:"视觉设定",storyboard:"分镜",reference_generation:"画面",video_generation:"视频",post_production:"成片"};
  records.forEach(s=>{
    const mode=modes.find(m=>m.id===s.scenario)||modes[0];
    page.insertAdjacentHTML("beforeend",`<a class="project" href="#produce/${encodeURIComponent(s.id)}">
      ${cover(mode,false)}<div class="desc"><b>${esc(s.title||mode.name)}</b>
      <small>${mode.name} · ${esc(names[s.current_stage]||"草稿")}　${esc(s.date||"")}</small></div>${icon("next")}</a>`);
  });
  posterArt();
}
function segmentation(items,fn) {
  page.insertAdjacentHTML("beforeend",'<div class="segment" id="filter"></div><section id="results"></section>');
  for(const [k,name] of items) {
    const b=document.createElement("button");b.textContent=name;
    b.onclick=()=>{for(const other of $("filter").children) other.classList.toggle("chosen",other===b);fn(k);};
    $("filter").append(b);
  }
  $("filter").firstChild.click();
}
const previewResize=new ResizeObserver(entries=>{
  for(const {target} of entries) {
    const iframe=target.querySelector("iframe");
    if(iframe) {
      const scale=Math.min(target.clientWidth/iframe.width,target.clientHeight/iframe.height);
      iframe.style.transform="scale("+scale+")";
    }
  }
});
function frame(t) {
  return `<iframe sandbox="allow-scripts" title="${esc(t.label)}" width="${Number(t.width)}" height="${Number(t.height)}" loading="lazy"
    tabindex="-1" src="${esc(service.url+t.preview_url)}"></iframe>`;
}
let previewBlob="";
async function compress(file) {
  if(!file)return "";
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>20*1024*1024)throw Error("请选择 20 MB 内的 JPG、PNG 或 WebP 图片");
  const img=await createImageBitmap(file);
  const ratio=Math.min(1,1920/Math.max(img.width,img.height));
  const c=document.createElement("canvas");
  c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio));
  const ctx=c.getContext("2d");ctx.fillStyle="white";ctx.fillRect(0,0,c.width,c.height);
  ctx.drawImage(img,0,0,c.width,c.height);img.close();return c.toDataURL("image/jpeg",.9);
}
function design(t) {
  popup("制作海报 · "+t.label,`<div class="preview" id="bigPreview">${frame(t)}</div>
    <div class="twin"><label>标题<input id="cardTitle" maxlength="60" value="海风来信"></label>
    <label>署名<input id="cardAuthor" maxlength="36" value="小貅"></label></div>
    <label>正文<input id="cardText" maxlength="400" value="沿着海岸线，去找夏天。"></label>
    <label>副标题<input id="cardSub" maxlength="80" value="小貅的影像日记"></label>
    <label>图片<input type="file" id="cardImage" accept="image/jpeg,image/png,image/webp"></label>
    <p class="hint">${t.width} × ${t.height} · 仅在本机渲染。不同版式使用的文字字段不同，请以预览为准。</p>
    <div id="cardError" role="status" class="warn"></div>
    <div class="actions"><button id="useTemplate">图文成片</button>
    <button id="render" class="outline">更新预览</button>
    <button class="hot" id="download">下载 PNG</button></div>`);
  previewResize.observe($("bigPreview"));
  const controller=new AbortController();
  dialog.addEventListener("close",()=>{
    controller.abort();
    if(previewBlob) {URL.revokeObjectURL(previewBlob);previewBlob="";}
  },{once:true});
  let dirty=true;
  $("form").oninput=()=>{dirty=true;};
  $("useTemplate").onclick=()=>{dialog.close();location.hash="graphic";};
  async function generate(save) {
    const buttons=Array.from($("form").querySelectorAll("button,input"));
    buttons.forEach(el=>el.disabled=true);
    const text=$("cardError");
    try {
      if(dirty) {
        text.textContent="正在本机渲染…";
        const body={id:t.id,title:$("cardTitle").value,text:$("cardText").value,
          author:$("cardAuthor").value,subtitle:$("cardSub").value,image:await compress($("cardImage").files[0])};
        const res=await fetch("/desk/poster",{method:"POST",body:JSON.stringify(body),
          headers:{"Content-Type":"application/json"},signal:controller.signal});
        if(!res.ok)throw Error((await res.json()).error);
        const image=await res.blob();controller.signal.throwIfAborted();
        if(previewBlob)URL.revokeObjectURL(previewBlob);
        previewBlob=URL.createObjectURL(image);
        const img=new Image();img.src=previewBlob;img.alt="本机渲染的海报";
        $("bigPreview").replaceChildren(img);dirty=false;text.textContent="";
      }
      if(save) {
        const a=document.createElement("a");a.download=($("cardTitle").value||"Xiu-Studio")+"-海报.png";
        a.href=previewBlob;a.click();
      } else $("bigPreview").scrollIntoView({block:"nearest"});
    } catch(e) {if(!controller.signal.aborted) text.textContent=e.message;}
    finally {buttons.forEach(el=>el.disabled=false);}
  }
  $("download").onclick=()=>generate(true);$("render").onclick=()=>generate(false);
}
function templates() {
  if(!service.active)return disconnected();
  const all=catalog.templates;
  page.innerHTML=heading("画面模板 · "+all.length,more("前往图文成片","graphic"));
  const ratios=[...new Set(all.map(t=>t.ratio))];
  segmentation([["all","全部"],...ratios.map(v=>[v,v])],ratio=>{
    const results=$("results");results.className="templates";
    const subset=all.filter(t=>ratio==="all"||t.ratio===ratio);
    results.innerHTML=subset.map(t=>`<button class="paper">
      <div class="preview">${frame(t)}</div><div class="desc"><b>${esc(t.label)}</b>
      <small>${esc(t.ratio)} · ${t.width} × ${t.height}</small></div></button>`).join("");
    Array.from(results.children).forEach((card,i)=>{
      previewResize.observe(card.firstElementChild);
      card.onclick=()=>design(subset[i]);
    });
  });
}
function models() {
  if(!service.active)return disconnected();
  page.innerHTML=heading("可用接口",more("配置服务商和默认模型","settings"))+
    '<p class="hint" style="margin-bottom:20px">模型目录由本机服务提供。实际可调用范围取决于所填凭据和服务商权限。</p>';
  const kinds={llm:"文本",vlm:"图像理解",t2i:"文生图",i2i:"图生图",video:"视频"};
  segmentation(Object.entries(kinds).map(([k,v])=>[k,v+" · "+catalog.models[k].length]),kind=>{
    const results=$("results");results.className="models";
    results.innerHTML=catalog.models[kind].map(m=>`<div class="block"><b>${esc(m.label||m.id)}</b>
      <small>${esc(m.provider)}</small><p class="hint">${esc(m.id)}</p></div>`).join("");
  });
}
function help() {
  page.innerHTML=`<div class="block"><h3>第一次使用</h3><p class="hint">选择「本地剪辑」即可体验插画、运镜、字幕、导入图片与导出。
    ${Object.keys(service.voices).length?"此设备可在导出时选择本机中文配音。":"要使用本机配音，请安装 FFmpeg 和中文语音。"}
    打开「作品库」导入旧版工程。清理浏览器数据前请导出工程文件。</p>
    <div class="actions"><a href="/editor.html">打开本地剪辑 →</a></div></div>
  <div class="block"><h3>连接 AI 创作服务</h3>
    <p class="hint">${service.active?"独立服务正在本机运行。":"在项目目录的终端里执行下面的命令，安装后重新打开创作台。"}
    完整模式需要 Python、uv、Git 和 Node.js 22。安装时会另行下载独立服务与依赖，保留它们各自的许可。</p>
    <code>python3 setup_studio.py --full --run</code>
    <p class="hint">模型设置保存在独立服务的本机配置中。请勿分享配置文件。提交生成任务可能把素材发给所选服务商并产生费用。数字人口播、动作迁移请使用已获授权的素材。</p>
    ${service.active?'<div class="actions"><a href="#settings">打开模型设置 →</a></div>':""}</div>
  <div class="block"><h3>从简报到成片</h3>
    <p class="hint">新建 AI 草稿只会保存简报。打开草稿后，在空白剧本页点击「重新生成」开始第一阶段。也可以从「AI 制片」直接进入，选择逐步创作或一键生成。每个场景按自身的制作顺序推进，海报流程在出图后结束。</p>
    <p class="hint">在本地剪辑里试做商品广告时，选「电商广告」并填入示例。模型生成的素材可以下载后用作分镜画面。</p></div>
  <div class="block"><h3>Xiu Studio · 小貅</h3><p class="hint">创作台 ${esc(service.version||"2.0.0")}　·　独立服务 ${service.active?"已连接":"未连接"}</p>
    <div class="actions"><a href="https://github.com/xiu35909-arch/Xiu-Studio" target="_blank" rel="noreferrer">源代码与使用说明 →</a></div></div>`;
}
function showPanel(k,id) {
  const [name,path]=panels[k];
  const suffix=k==="produce" && /^[a-zA-Z0-9_-]+$/.test(id||"")?"?session="+encodeURIComponent(id):"";
  const url=service.url+path+suffix;
  $("panelName").textContent=name;$("external").href=url;
  $("panel").src=url;$("panel").title=name;
  $("studio").hidden=true;$("work").hidden=false;
  document.title=name+" · Xiu Studio";
}
async function render() {
  const token=++activeRoute;
  dialog.close();document.body.classList.remove("show");
  previewResize.disconnect();scrollTo(0,0);
  const [key,id]=location.hash.slice(1).split("/");
  const panel=Object.hasOwn(panels,key);
  const k=Object.hasOwn(paths,key)||panel?key:"home";
  if(panel&&service.active) {showPanel(k,id);return;}
  $("work").hidden=true;$("studio").hidden=false;
  $("panel").removeAttribute("src");
  document.querySelectorAll("aside nav a").forEach(a=>a.classList.toggle("active",a.hash==="#"+k));
  const name=panel?panels[k][0]:paths[k];
  document.title=name+" · Xiu Studio";$("heading").textContent=name;
  if(panel) {disconnected();return;}
  page.replaceChildren();
  try {await ({home,templates,models,help,library})[k](token);}
  catch(e){empty("暂时无法加载",e.message,"#home","回到首页");}
}
async function init() {
  try {
    service=await api("status");
    if(service.active)catalog=await api("catalogue");
  } catch {
    service.active=false;service.problem="创作服务连接中断，请检查安装后重新启动";
  }
  $("status").innerHTML="<i></i>"+(service.active?"服务已连接":"本地模式");
  $("status").classList.toggle("ok",service.active);
  $("status").href=service.active?"#models":"#help";
  window.addEventListener("hashchange",render);
  render();
}
$("create").onclick=()=>compose();
$("close").onclick=()=>dialog.close();
$("menu").onclick=()=>document.body.classList.toggle("show");
document.addEventListener("click",e=>{
  if(!e.target.closest("#menu"))document.body.classList.remove("show");
  const b=e.target.closest("[data-new],[data-example]");
  if(b)compose(b.dataset.new||b.dataset.example,!!b.dataset.example);
});
init();
