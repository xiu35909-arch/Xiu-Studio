"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const icons = {
    folder:"M3 18V6a2 2 0 012-2h5l3 3h6a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2ZM3 10h18",
    plus:"M5 12h14M12 5v14",minus:"M5 12h14",close:"M5 5l14 14M19 5L5 19",
    export:"M4 14v5a2 2 0 002 2h12a2 2 0 002-2v-5M12 15V3m-5 5 5-5 5 5",
    download:"M4 16v3a2 2 0 002 2h12a2 2 0 002-2v-3M12 3v12m-5-5 5 5 5-5",
    upload:"M4 17v2h16v-2M12 15V4m-5 5 5-5 5 5",
    script:"M5 5a2 2 0 012-2h8l4 4v12a2 2 0 01-2 2H7a2 2 0 01-2-2ZM14 3v5h5M9 12h6m-6 4h4",
    frame:"M3 6V4h5m8 0h5v2M3 18v2h5m8 0h5v-2M7 8h10v8H7z",
    image:"M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 9h.4",
    spark:"M10 5q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8ZM18 2v6m-3-3h6M19 16v4m-2-2h4",
    copy:"M8 8h12v13H8zM4 16H3V3h12v2",
    trash:"M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
    edit:"M5 15 16 4l4 4L9 19l-6 2zm8-8 4 4",
    undo:"M9 4 3 10l6 6M4 10h10a6 6 0 016 6v3",redo:"M15 4l6 6-6 6m5-6H10a6 6 0 00-6 6v3",
    screen:"M3 5h18v14H3z",expand:"M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
    play:"M7 4l13 8-13 8Z",pause:"M6 5h4v14H6zM14 5h4v14h-4z",
    prev:"M18 5 8 12l10 7zM5 5v14",next:"M6 5l10 7-10 7zM19 5v14",
    loop:"M20 10V9a3 3 0 00-3-3H4l4-4M4 14v1a3 3 0 003 3h13l-4 4",
    left:"M15 5l-7 7 7 7",right:"M9 5l7 7-7 7",
    done:"M6 17a4 4 0 01-1-8 7 7 0 0113-1 5 5 0 010 10M9 16l3 3 5-6",
    film:"M3 4h18v16H3zM7 4v16m10-16v16M3 9h4m-4 6h4m10-6h4m-4 6h4M7 12h10"
  };
  const icon = key => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg>`;
  document.querySelectorAll("[data-icon]").forEach(b => {
    b.insertAdjacentHTML("afterbegin",icon(b.dataset.icon));
    if(b.title) b.setAttribute("aria-label",b.title);
  });
  function options(node,items) {
    for(const [value,label] of Object.entries(items)) node.add(new Option(label,value));
  }
  options($("kind"),Story.types);
  options($("scene"),Story.scenes);
  options($("ratio"),Object.fromEntries(Story.ratios.map(v=>[v,v])));
  const seconds=Object.fromEntries(Array.from({length:15},(_,i)=>[i+1,(i+1)+" 秒"]));
  options($("seconds"),seconds);options($("length"),seconds);
  const sizes={"16:9":[1280,720],"9:16":[720,1280],"1:1":[960,960],"3:4":[816,1088]};
  const stage=document.querySelector(".stage"),player=document.querySelector(".player");
  const screen=$("screen"), modal=$("modal"), body=$("dialogBody");

  let p, active=0, elapsed=0, playing=false, start=0, request=0;
  let db, saveTimer, changeNo=0, group="", toastTimer, working=null;
  let history=[], future=[], models={}, voices={};
  const current=()=>p.shots[active];
  const sum=()=>Story.total(p);
  const startOf=i=>p.shots.slice(0,i).reduce((n,s)=>n+s.seconds,0);
  const pad=n=>String(n).padStart(2,"0");
  const clock=n=>pad(Math.floor(n/60))+":"+pad(Math.floor(n%60));
  function toast(message) {
    clearTimeout(toastTimer);$("toast").textContent=message;$("toast").hidden=false;
    toastTimer=setTimeout(()=>{$("toast").hidden=true;},3600);
  }
  function error(e) {
    if(e.name==="AbortError") return;
    const msg=e.message || "操作未完成";
    if(modal.open) {
      const label=document.createElement("p");label.textContent=msg;body.append(label);
    } else toast(msg);
  }
  const run = fn => (...args) => Promise.resolve().then(()=>fn(...args)).catch(error);

  function storage() {
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open("xiu-studio-projects",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("projects",{keyPath:"id"});
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
  }
  const temporary=new Map();
  function query(method,value) {
    if(!db) {
      if(method==="getAll") return Array.from(temporary.values(),entry=>structuredClone(entry));
      if(method==="put") return temporary.set(value.id,structuredClone(value));
      return temporary.delete(value);
    }
    return new Promise((resolve,reject)=>{
      const tx=db.transaction("projects",method.startsWith("get")?"readonly":"readwrite");
      const store=tx.objectStore("projects");
      const req=value===undefined?store[method]():store[method](value);
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  function saved(message) {
    $("saved").innerHTML=message==="已保存到本机"?icon("done"):"";
    $("saved").append(message);
  }
  async function flush() {
    clearTimeout(saveTimer);saveTimer=null;
    const ver=changeNo;
    if(db) try {
      localStorage.setItem("xiu-current",p.id);
      await query("put",{...p,updated:Date.now()});
      if(ver===changeNo) saved("已保存到本机");
      return true;
    } catch {saved("保存失败，请导出工程");return false;}
    query("put",{...p,updated:Date.now()});
    saved("临时模式，请导出工程");return true;
  }
  function dirty() {
    changeNo++;saved("保存中…");
    clearTimeout(saveTimer);saveTimer=setTimeout(flush,260);
    $("undo").disabled=!history.length;$("redo").disabled=!future.length;
  }
  window.addEventListener("pagehide",()=>{if(p && saveTimer) flush();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden && p && saveTimer) flush();});
  function snapshot() {
    return {p:{...p,shots:p.shots.map(s=>({...s}))},active};
  }
  function remember(field="") {
    pause();
    if(!field || field!==group) {
      history.push(snapshot());
      if(history.length>24) history.shift();
      future=[];
    }
    group=field;
  }
  function restore(from,to) {
    if(!from.length) return;
    pause();group="";to.push(snapshot());
    ({p,active}=from.pop());
    refresh();
  }
  async function loadProject(project) {
    pause();
    if(p && !(await flush())) throw new Error("当前作品保存失败，请先导出工程备份");
    for(const s of project.shots) if(s.picture) await Art.loadImage(s.picture);
    p=project;history=[];future=[];group="";active=0;
    refresh();tab(false);modal.close();await flush();
  }

  function resize() {
    if(!p) return;
    const k=Math.min(stage.clientWidth/screen.width,stage.clientHeight/screen.height);
    screen.style.width=Math.floor(k*screen.width)+"px";
    screen.style.height=Math.floor(k*screen.height)+"px";
  }
  new ResizeObserver(resize).observe(stage);
  function draw() {
    const s=current();
    Art.draw(screen,p,s,Math.min(1,Math.max(0,(elapsed-startOf(active))/s.seconds)));
    $("seek").max=sum();$("seek").value=elapsed;
    $("seek").style.setProperty("--played",(100*elapsed/sum())+"%");
    $("now").textContent=clock(elapsed);$("total").textContent=clock(sum());
  }
  function showButton() {
    $("play").innerHTML=icon(playing?"pause":"play");
    $("play").title=playing?"暂停":"播放";$("play").setAttribute("aria-label",$("play").title);
  }
  function pause() {if(playing) {playing=false;cancelAnimationFrame(request);showButton();}}
  function tick(at) {
    if(!playing) return;
    let time=Math.max(0,(at-start)/1000);
    if(time>=sum()) {
      if($("loop").getAttribute("aria-pressed")==="true") {time%=sum();start=at-time*1000;}
      else {seek(sum());pause();return;}
    }
    seek(time);request=requestAnimationFrame(tick);
  }
  function play() {
    if(playing) {pause();return;}
    if(elapsed>=sum()) seek(0);
    start=performance.now()-elapsed*1000;
    playing=true;showButton();request=requestAnimationFrame(tick);
  }
  function seek(time) {
    elapsed=Math.max(0,Math.min(sum(),time));
    let i=0;
    while(i<p.shots.length-1 && elapsed>=startOf(i+1)) i++;
    if(active!==i) {active=i;inspect();}
    draw();
  }
  function go(i) {
    pause();group="";
    active=Math.min(p.shots.length-1,Math.max(0,i));
    elapsed=startOf(active);inspect();draw();
  }
  function tab(shot) {
    $("storyTab").classList.toggle("selected",!shot);
    $("shotTab").classList.toggle("selected",shot);
    $("storyPanel").hidden=shot;$("shotPanel").hidden=!shot;
    if(shot) inspect();
  }
  function inspect() {
    const s=current(), single=p.type==="poster";
    $("shotLabel").textContent="镜头 "+pad(active+1)+" / "+pad(p.shots.length);
    $("caption").value=s.caption;$("prompt").value=s.prompt;$("textMode").value=s.text;
    $("scene").value=s.scene;$("length").value=s.seconds;$("motion").value=s.motion;
    $("scene").disabled=!!s.picture;$("dropPhoto").hidden=!s.picture;
    $("pickPhoto").lastChild.textContent=s.picture?"更换图片":"使用自己的图片";
    $("copyShot").disabled=$("add").disabled=single || p.shots.length>=24;
    $("deleteShot").disabled=p.shots.length<=1;
    $("left").disabled=$("prev").disabled=active===0;
    $("right").disabled=$("next").disabled=active===p.shots.length-1;
    const strip=$("frames");
    Array.from(strip.children).forEach((b,i)=>b.classList.toggle("active",i===active));
    const b=strip.children[active];
    if(b) {
      const rect=b.getBoundingClientRect(), port=strip.getBoundingClientRect();
      if(rect.left<port.left+1) strip.scrollLeft-=port.left-rect.left+5;
      if(rect.right>port.right-1) strip.scrollLeft+=rect.right-port.right+5;
    }
  }
  function thumbs() {
    $("frames").replaceChildren();$("sum").textContent=pad(p.shots.length);
    p.shots.forEach((s,i)=>{
      const b=document.createElement("button");
      b.className="thumb";b.draggable=true;b.title="编辑镜头 "+(i+1);
      const canvas=document.createElement("canvas");
      canvas.width=284;canvas.height=174;
      Art.draw(canvas,p,s,.2,false);
      b.append(canvas);
      b.insertAdjacentHTML("beforeend",`<span class="idx">${pad(i+1)}</span><span class="dur">${s.seconds}s</span>`);
      b.onclick=()=>{go(i);tab(true);};
      b.ondragstart=e=>{pause();e.dataTransfer.setData("application/x-xiu-shot",i);};
      b.ondragover=e=>{e.preventDefault();b.classList.add("drop");};
      b.ondragleave=()=>b.classList.remove("drop");
      b.ondrop=e=>{
        e.preventDefault();b.classList.remove("drop");
        const val=e.dataTransfer.getData("application/x-xiu-shot");
        if(/^\d+$/.test(val)) move(+val,i);
      };
      $("frames").append(b);
    });
  }
  function tones() {
    for(const [tone,name] of Object.entries(Story.tones)) {
      const btn=document.createElement("button");
      const tile=document.createElement("canvas");tile.width=178;tile.height=132;
      Art.draw(tile,{tone},Story.shot("","beacon"),0,false);
      btn.append(tile,name);btn.dataset.tone=tone;
      btn.onclick=()=>{if(p.tone!==tone) {remember();p.tone=tone;refresh();}};
      $("tones").append(btn);
    }
  }
  function changeName() {
    const width=Array.from($("name").value||"未命名作品").reduce((n,c)=>n+(c.charCodeAt(0)>255?19:11),0);
    $("name").style.width=(width+5)+"px";
    document.title=(p.name || "未命名作品")+" · Xiu Studio";
  }
  function counter() {$("charCount").textContent=p.script.length+" / 4000";}
  function refresh() {
    Art.retain([p,...history.map(item=>item.p),...future.map(item=>item.p)]);
    const [w,h]=sizes[p.ratio];
    if(screen.width!==w || screen.height!==h) {screen.width=w;screen.height=h;}
    $("name").value=p.name;changeName();$("kind").value=p.type;
    $("script").value=p.script;counter();$("ratio").value=p.ratio;
    $("by").value=p.by;$("credit").checked=p.credit;$("by").disabled=!p.credit;
    $("count").value=p.count;$("seconds").value=p.seconds;
    $("numbers").hidden=p.type==="poster";
    $("make").lastChild.textContent=p.type==="poster"?"生成海报":"生成分镜";
    for(const b of $("tones").children) b.classList.toggle("active",b.dataset.tone===p.tone);
    thumbs();go(active);resize();dirty();
  }

  function move(from,to) {
    if(from===to || from<0 || to<0 || from>=p.shots.length || to>=p.shots.length) return;
    remember();p.shots.splice(to,0,p.shots.splice(from,1)[0]);active=to;refresh();
  }
  function add(copy) {
    if(p.shots.length>=24 || p.type==="poster") return;
    remember();
    const next=copy?{...current()}:Story.shot("",current().scene,p.seconds);
    p.shots.splice(++active,0,next);refresh();tab(true);$("caption").focus();
  }
  function textInput(field,update) {
    $(field).oninput=()=>{remember(field);update($(field).value);dirty();};
    $(field).onblur=()=>{group="";};
  }
  textInput("name",v=>{
    if(p.shots[0].text==="title" && p.shots[0].caption===p.name) {
      p.shots[0].caption=v;
      if(!active) $("caption").value=v;
      draw();
    }
    p.name=v;changeName();
  });
  textInput("script",v=>{p.script=v;counter();});
  textInput("by",v=>{p.by=v;draw();});
  textInput("prompt",v=>{current().prompt=v;});
  textInput("caption",v=>{current().caption=v;draw();});
  function selectField(node,key,shot,numeric=false) {
    $(node).onchange=()=>{
      remember();(shot?current():p)[key]=numeric?+$(node).value:$(node).value;refresh();
    };
  }
  selectField("ratio","ratio",false);selectField("scene","scene",true);
  selectField("seconds","seconds",false,true);selectField("length","seconds",true,true);
  selectField("motion","motion",true);selectField("textMode","text",true);
  $("kind").onchange=()=>{
    const type=$("kind").value;$("kind").value=p.type;
    const change=()=>{
      remember();
      if(type==="poster") {p.shots=[current()];p.ratio="3:4";active=0;}
      if(p.type==="poster" && type!=="poster") {p.ratio="16:9";p.count=6;}
      p.type=type;refresh();
    };
    if(type==="poster" && p.shots.length>1) confirmAction("切换为单张海报","仅保留当前镜头。切换后可以通过撤销恢复整段短片。","保留当前镜头",change);
    else change();
  };
  $("credit").onchange=()=>{remember();p.credit=$("credit").checked;refresh();};
  $("count").onchange=()=>{remember();p.count=Story.inRange($("count").value,1,24);$("count").value=p.count;dirty();};
  document.querySelectorAll("[data-step]").forEach(btn=>btn.onclick=()=>{
    $("count").value=p.count+Number(btn.dataset.step);$("count").onchange();
  });
  $("storyTab").onclick=()=>tab(false);$("shotTab").onclick=()=>tab(true);
  $("play").onclick=screen.onclick=play;
  $("next").onclick=()=>go(active+1);$("prev").onclick=()=>go(active-1);
  $("seek").oninput=()=>{pause();seek(+$("seek").value);};
  $("loop").onclick=()=>{const b=$("loop");b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true");};
  $("rename").onclick=()=>{$("name").focus();$("name").select();};
  $("undo").onclick=()=>restore(history,future);$("redo").onclick=()=>restore(future,history);
  $("left").onclick=()=>move(active,active-1);$("right").onclick=()=>move(active,active+1);
  $("add").onclick=()=>add(false);$("copyShot").onclick=()=>add(true);
  $("deleteShot").onclick=()=>{
    if(p.shots.length<=1) return;
    remember();p.shots.splice(active,1);active=Math.min(active,p.shots.length-1);refresh();
  };
  $("clearScript").onclick=()=>{remember();p.script="";$("script").value="";counter();dirty();$("script").focus();};
  $("dropPhoto").onclick=()=>{remember();current().picture="";refresh();};
  $("full").onclick=async()=>{
    try {await player.requestFullscreen();} catch {player.classList.add("big");resize();}
  };
  $("closeFull").onclick=()=>{
    if(document.fullscreenElement) document.exitFullscreen();
    player.classList.remove("big");resize();
  };
  window.addEventListener("keydown",e=>{
    if(!p || modal.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if(e.key==="Escape") $("closeFull").click();
    if((e.metaKey || e.ctrlKey) && e.code==="KeyZ") {
      e.preventDefault();$(e.shiftKey?"redo":"undo").click();return;
    }
    if(e.code==="Space" && e.target.tagName!=="BUTTON") {e.preventDefault();play();}
    if(e.code==="ArrowLeft") go(active-1);
    if(e.code==="ArrowRight") go(active+1);
  });

  function dialog(title,content="") {
    pause();$("dialogTitle").textContent=title;body.innerHTML=content;
    if(!modal.open) modal.showModal();
  }
  $("close").onclick=()=>{working?.abort();modal.close();};
  modal.oncancel=()=>working?.abort();
  function action(txt,fn,cls="primary") {
    const b=document.createElement("button");b.textContent=txt;b.className=cls;b.onclick=run(fn);body.append(b);return b;
  }
  function message(txt) {
    const el=document.createElement("p");el.textContent=txt;body.append(el);return el;
  }
  function confirmAction(title,description,button,fn) {
    dialog(title);message(description);
    action(button,()=>{modal.close();return fn();});
  }
  function choice(key,title,subtitle,fn) {
    const b=action("",fn,"choice");
    b.innerHTML=icon(key)+"<span><strong></strong><small></small></span>";
    b.querySelector("strong").textContent=title;b.querySelector("small").textContent=subtitle;
  }
  function progressWindow(title,desc) {
    working=new AbortController();
    dialog(title);
    const note=message(desc);
    const meter=document.createElement("progress");meter.max=1;body.append(meter);
    action("取消",()=>$("close").click(),"outline");
    return {signal:working.signal,note,meter};
  }
  $("newBtn").onclick=()=>{
    dialog("新建作品",`<div class="field"><label for="newName">作品名</label><input id="newName" type="text" maxlength="80" placeholder="未命名作品"></div>
      <div class="field"><label for="newKind">作品类型</label><select id="newKind"></select></div>`);
    options($("newKind"),Story.types);
    const btn=action("开始创作",async()=>{
      await loadProject(Story.blank($("newName").value.trim()||"未命名作品",$("newKind").value));
      $("script").focus();
    });
    $("newName").onkeydown=e=>{if(e.key==="Enter") btn.click();};
    $("newName").focus();
  };
  async function library() {
    dialog("我的作品库");
    if(!db) message("浏览器未开放本地存储。关闭页面前请导出工程保存作品。");
    await flush();
    if(modal.open) {
      const list=document.createElement("div");list.className="dialogList";
      const entries=await query("getAll");
      entries.sort((a,b)=>b.updated-a.updated);
      for(const entry of entries) {
        const row=document.createElement("div");row.className="libraryRow";
        const open=document.createElement("button");open.className="option";
        open.textContent=(entry.name || "未命名作品")+" · "+entry.shots.length+" 镜";
        if(p.id===entry.id) {open.classList.add("active");open.onclick=()=>modal.close();}
        else open.onclick=run(()=>loadProject(entry));
        row.append(open);
        const del=document.createElement("button");del.title="删除作品";del.innerHTML=icon("trash");
        del.onclick=()=>confirmAction("删除作品","将从此浏览器删除《"+(entry.name||"未命名作品")+"》，这一步无法撤销。","确认删除",async()=>{
          if(p.id===entry.id) await loadProject(entries.find(item=>item.id!==entry.id)||Story.blank());
          await query("delete",entry.id);await library();
        });
        row.append(del);list.append(row);
      }
      body.append(list);
    }
    action("导入工程文件",()=>$("projectFile").click());
    action("新建《开往夏天的列车》示例",()=>loadProject(Story.demo()),"outline");
    message("作品保存在当前浏览器。换电脑或清理数据前，请先导出工程文件。");
  }
  $("libraryBtn").onclick=run(library);
  function about() {
    dialog("Xiu Studio · 2.0.0");
    message("首发作者 · 小貅\n© 2026 小貅");
    message("本地模式按分句和关键词选择插画。可导入图片，导出短片、字幕或海报。通过本机服务打开可以使用系统配音。");
    message("AI 编剧"+(models.outline?"已连接本机服务":"未配置")+" · AI 绘图"+(models.paint?"已连接本机服务":"未配置"));
    if(!models.paint || !models.outline) message("如需使用 AI，请按源码包内的 README 配置模型，再用 python3 studio.py 启动。单文件版仅提供离线功能。");
    action("返回创作",()=>modal.close());
  }
  $("about").onclick=about;

  function fileHandler(id,fn) {
    $(id).onchange=run(async()=>{
      const f=$(id).files[0];$(id).value="";
      if(f) {pause();await fn(f);}
    });
  }
  $("loadScript").onclick=()=>$("scriptFile").click();
  $("pickPhoto").onclick=()=>$("imageFile").click();
  fileHandler("scriptFile",async f=>{
    if(f.size>24000) throw new Error("请选择 4000 字以内的 UTF-8 文稿");
    const txt=await f.text();
    if(!txt.trim() || txt.includes("\0") || txt.length>4000) throw new Error("请选择非空且不超过 4000 字的文稿");
    remember();p.script=txt;$("script").value=txt;counter();dirty();toast("文稿已导入，点击生成按钮应用到画面");
  });
  fileHandler("projectFile",async f=>{
    if(f.size>100*1024*1024) throw new Error("工程超过 100 MB，无法在本机打开");
    let data;
    try {data=JSON.parse(await f.text());} catch {throw new Error("无法识别工程文件");}
    const project=Story.importFile(data);
    await loadProject(project);toast("已作为新作品导入");
  });
  async function imageData(blob) {
    if(!["image/jpeg","image/png","image/webp"].includes(blob.type) || blob.size>20*1024*1024)
      throw new Error("请使用 20 MB 以内的 JPG、PNG 或 WebP 图片");
    const image=await createImageBitmap(blob);
    const scale=Math.min(1,1920/Math.max(image.width,image.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
    const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close();
    const url=canvas.toDataURL("image/jpeg",.9);await Art.loadImage(url);return url;
  }
  fileHandler("imageFile",async f=>{
    const s=current(),url=await imageData(f);
    if(s!==current()) return;
    remember();s.picture=url;refresh();toast("图片已应用到当前镜头");
  });

  function useShots(shots) {
    remember();p.shots=shots;active=0;
    if(p.type==="ad" && shots.every(s=>s.seconds===shots[0].seconds)) p.seconds=shots[0].seconds;
    refresh();tab(true);
    const note=shots.length<p.count?"文稿较短，已合并为 "+shots.length+" 镜":"已生成 "+shots.length+" 个镜头，可逐镜编辑";
    toast(p.type==="poster"?"已生成海报":note);
  }
  async function invoke(route,input) {
    const {signal}=progressWindow(route==="paint"?"正在绘图":"正在编排分镜","正在等待你配置的模型返回结果。");
    try {
      const res=await fetch("/"+route,{method:"POST",signal,headers:{"Content-Type":"application/json"},body:JSON.stringify(input)});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error || "模型请求未成功");
      if(route==="paint") {
        const b=await (await fetch(data.image)).blob();
        const url=await imageData(b);
        signal.throwIfAborted();remember();current().picture=url;refresh();
      } else {
        signal.throwIfAborted();
        const shots=data.shots.map((item,i)=>({
          ...Story.shot(item.caption,item.scene,p.seconds),
          prompt:item.prompt,text:!i && item.caption.length<=20?"title":"subtitle"
        }));
        useShots(shots);
      }
    } catch(e) {
      if(!signal.aborted) toast(e.message);
    } finally {
      if(working?.signal===signal) {working=null;modal.close();}
    }
  }
  $("mode").onchange=()=>{
    $("hint").textContent=$("mode").value==="offline"?"按文稿分句，自动匹配内置插画":"使用已配置的模型，可能产生费用";
    if($("mode").value==="ai" && !models.outline) {about();$("mode").value="offline";$("mode").onchange();}
  };
  $("make").onclick=()=>{
    if(!p.script.trim()) {toast("先写下故事文稿，或导入一个文本文件");$("script").focus();return;}
    const ai=$("mode").value==="ai";
    const count=p.type==="poster"?1:p.count;
    const runMake=()=>ai?invoke("outline",{script:p.script,kind:Story.types[p.type],count,seconds:p.seconds}):useShots(Story.arrange(p));
    if(ai || p.shots.length>1 || current().picture || current().caption) {
      const desc=(ai?"将把文稿发给你配置的模型，可能产生费用。取消后服务商仍可能计费。\n":"")+"重新编排将替换当前镜头和配图，可通过撤销恢复。";
      confirmAction("生成"+(p.type==="poster"?"海报":"分镜"),desc,"确认生成",runMake);
    } else runMake();
  };
  $("paint").onclick=()=>{
    if(!models.paint) {about();return;}
    const prompt=current().prompt.trim();
    if(!prompt) {toast("请先填写画面描述");$("prompt").focus();return;}
    confirmAction("为当前镜头绘图","将向你配置的模型发送画面描述和画幅，可能产生费用。成功后将替换当前画面，取消后服务商仍可能计费。","确认绘图",
      ()=>invoke("paint",{prompt,ratio:p.ratio}));
  };

  function download(blob,extension) {
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download=(p.name.trim()||"未命名作品").replace(/[\\/:*?"<>|\x00-\x1f]/g,"_")+extension;
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    toast("文件已生成，请查看浏览器下载列表");
  }
  function png() {
    pause();modal.close();
    screen.toBlob(blob=>{if(blob) download(blob,"-"+pad(active+1)+".png");else toast("图片导出失败");},"image/png");
  }
  function backup() {
    const data=JSON.stringify({format:"xiu-studio/1",project:p});
    download(new Blob([data],{type:"application/json"}),".xiu.json");modal.close();
  }
  function scriptExport() {
    const rows=[p.name||"未命名作品",p.credit?p.by:"",p.ratio+" · "+sum()+" 秒","\n原始文稿",p.script,"\n分镜"];
    p.shots.forEach((s,i)=>rows.push(`\n${pad(i+1)}  ${clock(startOf(i))}  ${s.seconds} 秒  ${s.picture?"自选图片":Story.scenes[s.scene]}`,
      "画面　"+s.prompt,"文字　"+s.caption));
    download(new Blob([rows.join("\n")],{type:"text/plain;charset=utf-8"}),"-分镜.txt");modal.close();
  }
  function subtitles() {
    const stamp=n=>pad(Math.floor(n/3600))+":"+clock(n%3600)+",000";
    const lines=p.shots.map((s,i)=>s.text==="none"||!s.caption.trim()?"":(
      stamp(startOf(i))+" --> "+stamp(startOf(i+1))+"\n"+s.caption.trim()
    )).filter(Boolean).map((s,i)=>(i+1)+"\n"+s);
    if(!lines.length) {message("没有可导出的可见字幕");return;}
    download(new Blob([lines.join("\n\n")+"\n"],{type:"text/plain;charset=utf-8"}),".srt");modal.close();
  }
  function pickVoice(format) {
    dialog("本地配音",'<div class="field"><label for="voice">选择声音</label><select id="voice"></select></div>');
    options($("voice"),voices);
    message("使用系统语音朗读片名和可见字幕，自动对齐镜头。影片和文字仅在本机处理。");
    const long=p.shots.findIndex(s=>s.text!=="none"&&s.caption.length>s.seconds*10);
    if(long>=0) {
      message("第 "+(long+1)+" 镜文字过长，请延长镜头或缩短旁白。");
      action("调整镜头",()=>{modal.close();go(long);tab(true);});return;
    }
    if(!p.shots.some(s=>s.text!=="none"&&s.caption.trim())) {message("请先填写可见字幕。");return;}
    action("导出有声 MP4",()=>video(format,$("voice").value));
  }
  async function video(format, voice="") {
    const {signal,note,meter}=progressWindow("正在导出短片","准备画面…");
    const canvas=document.createElement("canvas");canvas.width=screen.width;canvas.height=screen.height;
    try {
      const blob=await VideoFile.encode(canvas,format,p,signal,n=>{
        meter.value=n;note.textContent=`${Math.floor(n*100)}%　请保持页面打开`;
      });
      signal.throwIfAborted();
      if(!voice) {download(blob,"."+format.ext);return;}
      note.textContent="正在按镜头合成旁白…";meter.removeAttribute("value");
      const cues=p.shots.map(s=>({seconds:s.seconds,text:s.text==="none"?"":s.caption}));
      const header=new TextEncoder().encode(JSON.stringify({voice,cues}));
      const size=new DataView(new ArrayBuffer(4));size.setUint32(0,header.byteLength);
      const body=new Blob([size,header,blob],{type:"application/octet-stream"});
      const response=await fetch("/desk/narrate",{method:"POST",signal,body});
      if(!response.ok) throw new Error((await response.json()).error);
      const film=await response.blob();signal.throwIfAborted();download(film,"-配音.mp4");
    } catch(e) {
      if(!signal.aborted) toast("未导出视频。"+e.message);
    } finally {
      if(working?.signal===signal) {working=null;modal.close();}
    }
  }
  $("posterBtn").onclick=png;
  $("exportBtn").onclick=run(async()=>{
    pause();
    const format=p.type==="poster"?null:await VideoFile.format(screen);
    const size=screen.width+" × "+screen.height;
    dialog("导出作品");
    if(format) choice("film",format.ext.toUpperCase()+" 短片",size+" · "+sum()+" 秒 · 无声"+(format.options?" · 24 帧/秒":" · 实时录制"),()=>video(format));
    else if(p.type!=="poster") message("当前浏览器未提供视频编码，请使用新版 Chrome。");
    if(format && Object.keys(voices).length) choice("film","配音短片 MP4",size+" · 本机中文语音 · 自动对齐镜头",()=>pickVoice(format));
    choice("image","当前画面 PNG",size+" · 保留画面文字和署名",png);
    choice("script","分镜文稿 TXT","原始文稿、镜头时间和画面描述",scriptExport);
    if(p.type!=="poster") choice("script","字幕文件 SRT","导入剪辑软件，按镜头对齐",subtitles);
    choice("folder","工程文件 JSON","完整保留镜头和图片，可在作品库重新导入",backup);
  });
  async function init() {
    let savedProject;
    try {
      db=await storage();
      const last=localStorage.getItem("xiu-current");
      if(last) savedProject=await query("get",last);
    } catch {db=null;}
    if(location.protocol!=="file:") {
      fetch("/desk/status").then(r=>r.json()).then(data=>{voices=data.voices||{};}).catch(()=>{});
      $("home").hidden=false;
      fetch("/capabilities").then(r=>r.json()).then(data=>{models=data;}).catch(()=>{});
    }
    tones();
    const queryParams=new URLSearchParams(location.search);
    if(location.protocol!=="file:" && queryParams.get("from")==="desk") {
      const input=JSON.parse(sessionStorage.getItem("xiu-transfer") || "null");
      if(input) savedProject=input.demo?Story.demo():Story.importFile(input);
      sessionStorage.removeItem("xiu-transfer");
      window.history.replaceState(null,"",location.pathname);
    }
    await loadProject(savedProject||Story.demo());
    if(location.search.includes("library=1")) await library();
    if(!db) toast("当前浏览器未开放本地保存，请导出工程文件");
    else if(!$("saved").textContent.includes("已保存")) toast("浏览器未能保存作品，请导出工程备份");
  }
  init().catch(error);
})();
