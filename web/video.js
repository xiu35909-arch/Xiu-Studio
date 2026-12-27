"use strict";

const VideoFile = (() => {
  const fps = 24;
  const bytes = (...items) => new Uint8Array(items);
  const u16 = v => bytes(v >>> 8, v);
  const u32 = v => bytes(v >>> 24, v >>> 16, v >>> 8, v);
  const zeros = n => new Uint8Array(n);
  const ascii = s => new TextEncoder().encode(s);
  const box = (tag,...fields) => {
    const payload = new Blob([ascii(tag),...fields]);
    return new Blob([u32(payload.size+4),payload]);
  };
  const full = (tag,flags,...fields) => box(tag,u32(flags),...fields);
  const matrix = [1<<16,0,0,0,1<<16,0,0,0,1<<30].map(u32);

  // One silent AVC track, stored as a single chunk. Each sample spans one frame.
  function movie(width,height,frames,config) {
    const n=frames.length;
    const file = box("ftyp",ascii("isom"),u32(512),ascii("isomiso2avc1mp41"));
    const content=new Blob(frames.map(f=>f.data));
    const track=full("tkhd",7,zeros(8),u32(1),zeros(4),u32(n),zeros(16),...matrix,u32(width<<16),u32(height<<16));
    const avc=box("avc1",zeros(6),u16(1),zeros(16),u16(width),u16(height),
      u32(72<<16),u32(72<<16),zeros(4),u16(1),zeros(32),u16(24),u16(65535),box("avcC",config));
    const keys=frames.flatMap((f,i)=>f.key?[u32(i+1)]:[]);
    const tables=box("stbl",
      full("stsd",0,u32(1),avc),
      full("stts",0,u32(1),u32(n),u32(1)),
      full("stss",0,u32(keys.length),...keys),
      full("stsc",0,u32(1),u32(1),u32(n),u32(1)),
      full("stsz",0,u32(0),u32(n),new Blob(frames.map(f=>u32(f.data.byteLength)))),
      full("stco",0,u32(1),u32(file.size+8)));
    const info=box("minf",full("vmhd",1,zeros(8)),box("dinf",full("dref",0,u32(1),full("url ",1))),tables);
    const media=box("mdia",full("mdhd",0,zeros(8),u32(fps),u32(n),u16(0x55c4),zeros(2)),
      full("hdlr",0,zeros(4),ascii("vide"),zeros(12),ascii("Xiu Studio\0")),info);
    const header=full("mvhd",0,zeros(8),u32(fps),u32(n),u32(1<<16),u16(256),zeros(10),...matrix,zeros(24),u32(2));
    return new Blob([file,box("mdat",content),box("moov",header,box("trak",track,media))],{type:"video/mp4"});
  }
  async function format(canvas) {
    const options={codec:"avc1.42001f",width:canvas.width,height:canvas.height,bitrate:5000000,framerate:fps,
      latencyMode:"realtime",avc:{format:"avc"}};
    if(window.VideoEncoder && (await VideoEncoder.isConfigSupported(options).catch(()=>null))?.supported) {
      return {ext:"mp4",options};
    }
    const mime=["video/mp4;codecs=avc1.42001f","video/mp4","video/webm;codecs=vp8"].find(type=>window.MediaRecorder?.isTypeSupported(type));
    return mime?{ext:mime.includes("mp4")?"mp4":"webm",mime}:null;
  }
  async function encode(canvas,format,p,signal,progress) {
    if(!format.options) return record(canvas,format.mime,p,signal,progress);
    const frames=[];
    let config, problem, i=0;
    const encoder=new VideoEncoder({
      output(chunk,meta) {
        if(meta?.decoderConfig?.description) config=meta.decoderConfig.description;
        const data=new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        frames.push({key:chunk.type==="key",data,ts:chunk.timestamp});
      }, error(e) {problem=e;}
    });
    try {
      encoder.configure(format.options);
      const count=Story.total(p)*fps;
      for(const s of p.shots) for(let j=0;j<s.seconds*fps;j++) {
        signal.throwIfAborted();
        if(problem) throw problem;
        Art.draw(canvas,p,s,j/(s.seconds*fps));
        const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1000000/fps),duration:Math.round(1000000/fps)});
        try {encoder.encode(frame,{keyFrame:j%fps===0});} finally {frame.close();}
        progress(++i/count);
        if(encoder.encodeQueueSize>6 || i%8===0) {
          do {await new Promise(r=>setTimeout(r,1));} while(encoder.encodeQueueSize>6 && !problem && !signal.aborted);
        }
      }
      await encoder.flush();
      signal.throwIfAborted();
      if(problem) throw problem;
      if(!config || frames.length!==count || frames.some((f,j)=>f.ts!==Math.round(j*1000000/fps))) {
        throw new Error("浏览器没有输出完整画面，请用新版 Chrome 重试");
      }
      return movie(canvas.width,canvas.height,frames,config);
    } finally {if(encoder.state!=="closed") encoder.close();}
  }
  function record(canvas,mimeType,p,signal,progress) {
    return new Promise((resolve,reject)=>{
      const stream=canvas.captureStream(fps);
      const chunks=[];
      const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:5000000});
      let done=false;
      const stop=()=>{
        if(done) return;
        done=true;
        if(recorder.state!=="inactive") recorder.stop();
        stream.getTracks().forEach(t=>t.stop());
      };
      recorder.ondataavailable=e=>{if(e.data.size) chunks.push(e.data);};
      recorder.onerror=e=>{reject(e.error);stop();};
      recorder.onstop=()=>{
        if(signal.aborted || !chunks.length) reject(new Error("导出已中止"));
        else resolve(new Blob(chunks,{type:mimeType}));
      };
      const total=Story.total(p);
      const tick=()=>{
        if(done) return;
        if(document.hidden) {reject(new Error("录制时请保持页面可见"));stop();return;}
        const elapsed=(performance.now()-start)/1000;
        if(elapsed>=total) {stop();return;}
        let time=elapsed;
        for(const s of p.shots) {
          if(time<s.seconds) {Art.draw(canvas,p,s,time/s.seconds);break;}
          time-=s.seconds;
        }
        progress(elapsed/total);
        requestAnimationFrame(tick);
      };
      signal.addEventListener("abort",stop,{once:true});
      Art.draw(canvas,p,p.shots[0],0);
      recorder.start();
      const start=performance.now();tick();
    });
  }
  return {format,encode};
})();
