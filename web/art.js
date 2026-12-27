"use strict";

// A 900-unit stage. Portrait crops use the same horizon and keep subjects in view.
const Art = (() => {
  const tones = {
    clear: ["#087acd","#53c9ef","#fff5d7","#29b7d7","#0871ae","#609bb7","#15566d","#ffe595","#f24822","#123849","#fffef2","#9fdaef"],
    honey: ["#2e95b4","#a5dfd0","#fff0ba","#71ccc0","#1a8394","#6d9e97","#265a54","#ffca66","#e84c23","#163b3d","#fff6d6","#ddceb1"],
    pink: ["#554687","#f88f90","#ffcc89","#fc9d78","#5b5a91","#ad7185","#633f66","#ffe997","#da3638","#292442","#ffdbb6","#cd8394"],
    blue: ["#07143f","#1d4fb2","#f89e97","#477dc3","#0c295b","#46498a","#222e69","#ffdf9c","#e44c30","#0e1537","#aac0f0","#485394"]
  };
  let c, p, rnd;
  function seed(n) {
    return () => { n = (Math.imul(1664525,n) + 1013904223) >>> 0; return n / 4294967296; };
  }
  function grad(y, end, ...colors) {
    const g = c.createLinearGradient(0, y, 0, end);
    colors.forEach((col,i) => g.addColorStop(i / (colors.length - 1), col));
    return g;
  }
  function rect(x,y,w,h,color) {
    c.fillStyle=color; c.fillRect(x,y,w,h);
  }
  function dot(x,y,a,b,color,angle=0) {
    c.fillStyle=color; c.beginPath(); c.ellipse(x,y,a,b,angle,0,2*Math.PI); c.fill();
  }
  function path(color,...pts) {
    c.fillStyle=color; c.beginPath(); c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2) c.lineTo(pts[i],pts[i+1]);
    c.closePath(); c.fill();
  }
  function line(color,w,...pts) {
    c.beginPath(); c.strokeStyle=color; c.lineWidth=w; c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2) c.lineTo(pts[i],pts[i+1]);
    c.stroke();
  }
  function curve(color,w,x,y,cx,cy,ex,ey) {
    c.beginPath(); c.strokeStyle=color; c.lineWidth=w; c.moveTo(x,y);
    c.quadraticCurveTo(cx,cy,ex,ey); c.stroke();
  }
  function local(x,y,scale,fn) {
    c.save(); c.translate(x,y); c.scale(scale,scale); fn(); c.restore();
  }

  function cloud(x,y,scale) {
    local(x,y,scale,()=>{
      const parts = [[-162,-28,45],[-100,-40,66],[-50,-74,70],[22,-116,108],[96,-84,84],[161,-43,64],[225,-21,33]];
      const base = p[11], top=p[10];
      for (const [a,b,r] of parts) {
        dot(a,b,r*1.14,r,top);
        for (let i=0;i<14;i++) {
          const angle = rnd()*Math.PI*2;
          dot(a+Math.cos(angle)*r,b+Math.sin(angle)*r,8+rnd()*22,8+rnd()*19,top);
        }
      }
      dot(8,-7,279,21,top);
      for (const [a,b,r] of parts) {
        dot(a-16,b*0.5,r*1.06,r*0.53,base);
        for (let i=0;i<6;i++) {
          dot(a-70+rnd()*130,b*0.5+12+rnd()*18,22+rnd()*44,4+rnd()*12,base);
        }
        dot(a+24,b*.65,r*.72,r*.34,top);
      }
      dot(0,0,250,15,base);
      for(let i=0;i<18;i++) {
        const cx=rnd()*620-310,cy=rnd()*30-8;
        dot(cx,cy,15+rnd()*70,1+rnd()*6,i%4?base:top);
      }
    });
  }
  function hills(y,amp,color,phase) {
    const pts = [-50, y+25];
    for(let x=-50;x<1670;x+=8) {
      const a = x/103+phase;
      const h = amp*(.43+.25*Math.sin(a*.7)+.14*Math.cos(a*2)+.07*Math.sin(a*3.4)+rnd()*.054);
      pts.push(x,y-h);
    }
    path(color,...pts,1670,y+25);
  }
  function sky(night, sun) {
    rect(-70,-70,1740,670,grad(-10,515,p[0],p[1],p[2]));
    if (night) {
      for(let i=0;i<170;i++) {
        const r=rnd()*1.75;
        dot(rnd()*1600,rnd()*405,r,r,"#fffce2da");
      }
    }
    if(sun || night) {
      const x=night?933:839, y=night?184:417, r=night?46:94;
      const halo=c.createRadialGradient(x,y,3,x,y,r*3.7);
      halo.addColorStop(0,"#fff5b47a"); halo.addColorStop(1,"#fff4aa00");
      dot(x,y,r*3.7,r*3.7,halo);
      dot(x,y,r,r,night?"#fff4ce":"#fff1b4");
      if(night) {
        for(let j=0;j<10;j++) dot(x+35*rnd()-22,y+55*rnd()-27,rnd()*8,5,"#e4c39755");
      }
    }
    for(let i=0;i<48;i++) {
      const x=rnd()*1600,y=rnd()*140+290;
      dot(x,y,10+rnd()*85,1+rnd()*4,p[10]+"73");
    }
    if(!night) {
      cloud(38,350,1.55);
      cloud(260,384,.76);
      cloud(473,403,.38);
      cloud(1438,273,1.25);
      cloud(1220,348,.78);
      cloud(1014,404,.3);
      cloud(1575,405,.84);
      cloud(683,399,.22);
    } else {
      cloud(190,398,.71);cloud(1302,358,.62);
      line("#d7f1ff86",1.5,400,210,618,141);
      dot(618,141,3,3,"#fdfcd9");
    }
    hills(522,86,p[5]+"88",1.7);
    hills(534,67,p[5],6.1);
    path(p[6],-70,396,36,412,119,449,178,456,237,481,359,509,471,530,-70,540);
    path(p[6],1670,388,1450,451,1331,464,1241,495,1190,498,1073,527,1670,548);
    for(let i=0;i<160;i++) {
      const x=rnd()*1530;
      rect(x,504+rnd()*25,2+rnd()*6,rnd()*8,rnd()>.73?p[7]:p[10]+"a0");
    }
  }
  function sea(late) {
    rect(-70,525,1740,451,grad(525,930,p[4],p[3],p[4]));
    for(let i=0;i<1800;i++) {
      const x=rnd()*1730-65, y=rnd()**1.25*410+525;
      const w=(rnd()*72+7)*(y/840);
      rect(x,y,w,rnd()*2+.45,i%4?p[0]+"47":p[10]+"91");
    }
    if(late) for(let i=0;i<410;i++) {
      const d = rnd()*380;
      const x = 839+(rnd()-.5)*(d*.92+90);
      rect(x,526+d,8+rnd()*52,1+rnd()*3,p[7]+"bd");
    }
    for(let i=0;i<26;i++) {
      const x=rnd()*1580,y=rnd()*285+536;
      dot(x,y,23+rnd()*79,.7+rnd()*2.1,p[10]+"b2");
    }
  }
  function boat(x,y,scale) {
    local(x,y,scale,()=>{
      dot(0,7,96,3,p[10]+"be");
      path(p[9],-62,-14,64,-15,40,0,-39,0);
      rect(-1,-161,3,155,p[9]);
      path("#fffbee",-5,-149,-60,-26,-5,-22);
      path("#ffd59d",6,-134,63,-28,5,-22);
      path(p[8],2,-161,36,-155,3,-148);
      line(p[9],1.2,-58,-15,-2,-156,65,-15);
      rect(-28,-23,39,9,p[10]);
      for(let i=0;i<4;i++) rect(17*i-32,13+8*i,20+i*3,1.5,p[10]+"a1");
    });
  }
  function birds(t, x=984, y=322) {
    for(let i=0;i<5;i++) {
      const a=x+i*37-t*58,b=y+Math.sin(i*1.8)*18-9*i-t*12;
      const f=4+Math.sin(i*2+t*16)*6;
      const s=i===3?1.25:.72;
      curve(p[9],2*s,a-12*s,b-f*s,a-2*s,b-3*s,a,b+3*s);
      curve(p[9],2*s,a,b+3*s,a+4*s,b-6*s,a+14*s,b-(f+2)*s);
    }
  }
  function plant(x,y,size,flowers) {
    const cols=[p[9],p[6],p[6],p[3]+"77"];
    for (let j=0;j<23;j++) {
      const h=(.13+rnd()*.87)*size, a=(rnd()-.5)*1.55;
      const ex=x+Math.sin(a)*h,ey=y-Math.cos(a)*h;
      line(p[9],1.7,x,y,ex,ey);
      dot(ex,ey,h*.2,Math.max(h*.08,3),cols[j%4],a-1.55);
      if(flowers && j%3===0) {
        for(let k=0;k<5;k++) dot(ex+Math.cos(k*1.26)*5,ey+Math.sin(k*1.26)*5,4.6,4.6,j%2?p[7]:p[10]);
        dot(ex,ey,2.7,2.7,p[8]);
      }
    }
  }
  function wires(x,y,h) {
    const col=p[9];
    rect(x-5,y,11,h,col);rect(x-3,y,2,h,p[10]+"70");
    for(let i=0;i<3;i++) {
      rect(x-41,y+20+i*27,82,5,col);
      rect(x-31,y+10+i*27,5,11,col);rect(x+24,y+10+i*27,5,11,col);
    }
    line(col,5,x,y+120,x+136,y+120);
    line(col,3,x,y+62,x+82,y+120);
  }
  function tracks(y) {
    rect(-70,y+1,1750,34,p[9]);rect(-70,y+6,1750,3,p[5]);
    for(let x=38;x<1670;x+=370) {
      path(p[6],x-65,y+35,x+70,y+35,x+33,y+67,x+32,y+222,x-27,y+222,x-30,y+66);
      path(p[9],x-64,y+34,x+47,y+35,x-13,y+75,x-12,y+212,x-32,y+212,x-31,y+66);
    }
    for(let x=-60;x<1650;x+=23) rect(x,y+15,6,4,p[5]);
  }
  function carriage(x,y,front) {
    local(x,y,1,()=>{
      const ink="#1a3442", cream="#fff2c7", orange=p[8];
      rect(-16,-102,28,71,ink);
      for (const a of [46,290]) {
        rect(a-25,-25,90,20,ink);
        for (let i=0;i<2;i++) {
          dot(a+45*i,-10,11,11,ink);
          dot(a+45*i,-10,6,6,"#75818a");
        }
      }
      rect(122,-22,107,13,ink);
      rect(39,-164,104,19,"#6d8791");rect(241,-164,80,21,"#6d8791");
      for(let j=0;j<15;j++) rect(43+6*j,-161,3,8,ink);
      line(ink,3,197,-151,164,-184,225,-210,216,-210);
      line(ink,3,198,-151,223,-185,174,-208);
      line(ink,3,156,-211,238,-211);
      c.beginPath();c.roundRect(0,-153,393,134,front?[14,32,13,9]:12);c.fillStyle=orange;c.fill();
      path("#d8d9c4",4,-144,17,-155,366,-155,388,-140,9,-140);
      rect(0,-120,392,58,cream);
      rect(0,-54,393,5,cream);
      rect(0,-28,391,9,"#af3022");
      rect(6,-127,374,2,"#ff9452");
      const glass=grad(-112,-67,"#153754","#416983");
      for(let i=0;i<8;i++) {
        const a=14+i*44;
        if(i===1 || i===6) {
          rect(a-1,-125,39,99,"#ba4630");
          rect(a+1,-124,35,96,orange);
          rect(a,-119,36,57,cream);rect(a,-54,36,5,cream);
          for(let j=0;j<2;j++) rect(a+3+17*j,-110,13,38,glass);
          rect(a+17,-121,1.6,93,"#a13721");
        } else {
          c.beginPath();c.roundRect(a,-113,36,43,4);c.fillStyle=glass;c.fill();
          path("#93ddde72",a,-84,a+20,-113,a+32,-113,a+3,-70,a,-70);
          rect(a,-104,36,1,"#bedadd");
          rect(a+17,-113,1,43,cream);
          if(i%3===0) {dot(a+11,-84,5,6,ink);dot(a+10,-75,9,5,ink);}
        }
      }
      if(front) {
        path(ink,349,-131,381,-131,393,-112,393,-70,348,-70);
        path("#427488",361,-127,378,-127,388,-115,388,-79,369,-79);
        dot(378,-55,8,8,ink);dot(378,-55,5,5,"#fff2a3");
        rect(356,-33,38,9,ink);rect(388,-27,10,6,ink);
      }
      rect(177,-43,26,7,cream);
    });
  }
  function train(t) {
    const front=1120+310*t;
    for(let i=4;i>=0;i--) carriage(front-394-i*403,735,i===0);
  }

  function lighthouse() {
    path(p[9],480,905,633,709,734,624,781,588,1053,572,1177,628,1375,614,1700,634,1700,954);
    path(p[6],481,905,639,704,794,568,986,556,1146,600,1300,570,1700,600,1700,950);
    path("#6d9d62",573,793,645,692,793,559,951,549,1170,596,1630,545,1660,714,1114,687,906,603);
    path(p[7],774,595,893,562,1150,613,1095,621,848,576);
    local(884,566,.94,()=>{
      path("#fff3d3",-76,0,75,0,41,-271,-42,-271);
      path("#a6cbcf",13,0,75,0,41,-271,17,-271);
      path(p[8],-64,-84,64,-84,56,-148,-57,-148);
      rect(-64,-283,128,17,p[9]); rect(-51,-266,102,14,p[8]);
      rect(-43,-346,86,63,p[9]); rect(-39,-338,78,42,"#ffdb72");
      rect(-25,-336,14,37,"#fffce0");
      for(let i=-36;i<=40;i+=18) rect(i,-344,3,56,p[9]);
      path(p[8],-62,-345,0,-391,62,-345);rect(-2,-412,4,30,p[9]);
      rect(-77,-304,154,4,p[9]);rect(-77,-284,154,4,p[9]);
      for(let i=-77;i<81;i+=14) rect(i,-304,2,23,p[9]);
      rect(-25,-51,27,51,p[9]);rect(-19,-218,16,31,p[9]);rect(-20,-113,15,21,p[9]);
    });
    house(1026,554,.88);
    for(let i=0;i<29;i++) plant(630+rnd()*1030,680+rnd()*245,35+rnd()*119,true);
  }
  function house(x,y,s) {
    local(x,y,s,()=>{
      rect(-63,-91,127,91,"#fbe0ae");rect(23,-91,41,91,"#cf9e80");
      rect(-44,-143,13,49,"#ffdebc");
      path(p[8],-82,-89,-30,-135,31,-135,80,-89);
      path("#ffedc9",-82,-89,-29,-135,24,-89);
      line(p[9],5,-82,-89,-29,-136,24,-89,79,-89);
      for(let i=0;i<3;i++) {
        rect(-50+i*39,-71,22,25,p[6]);
        rect(-47+i*39,-69,7,20,p[1]);
      }
      rect(-37,-34,20,34,p[9]);rect(0,-32,16,16,p[6]);
    });
  }
  function town() {
    for(let j=0;j<4;j++) {
      const scale=.55+j*.24;
      for(let x=-100;x<1750;x+=127*scale) {
        const y=540+Math.sin(x/220+1.9)*90+j*105+rnd()*55;
        dot(x,y,104*scale,96*scale,p[6]);
        house(x,y,scale*(rnd()*.35+.89));
        plant(x-65*scale,y+9,65*scale,false);
      }
    }
    wires(1188,181,811);
    for(let i=0;i<3;i++) {
      curve(p[9],2,-55,80+i*29,466,372+i*29,1188,197+i*27);
      curve(p[9],2,1188,197+i*27,1451,227+i*27,1700,119+i*27);
    }
  }
  function beach() {
    path("#f4b47b",-70,851,543,816,1037,702,1670,632,1670,966,-70,966);
    path("#b5676d",237,930,1185,749,1700,706,1700,958);
    for(let i=0;i<70;i++) {
      const x=rnd()*1600;
      dot(x,858-x*.136+rnd()*70,5+rnd()*22,1.8,p[10]+"7c");
    }
    local(1031,791,.93,()=>{
      line(p[9],8,0,0,76,-268);
      path(p[8],-90,-212,19,-273,72,-267,144,-228,215,-137);
      path("#ffe5b6",-6,-191,75,-266,96,-166);
      path(p[9],-21,-7,225,-34,260,-29,0,0);
      dot(-63,-49,12,13,p[9]);dot(-64,-18,15,24,p[9]);
      line(p[9],9,-66,-4,-108,-15,-137,5);
    });
  }
  function station() {
    tracks(717);
    rect(-60,715,1780,216,p[9]);rect(-60,716,1780,9,p[7]);
    for(let i=0;i<18;i++) rect(i*103,729,89,5,p[7]+"cd");
    for(let x=545;x<1660;x+=465) {
      rect(x,321,22,398,p[9]);line(p[9],13,x-76,327,x+8,408,x+85,321);
      const glow=c.createRadialGradient(x,354,0,x,354,175);
      glow.addColorStop(0,"#ffdb9866");glow.addColorStop(1,"#ffd19000");
      dot(x,354,175,175,glow);rect(x-84,329,169,8,"#fffaca");
    }
    path(p[9],300,329,421,270,1680,270,1680,329);
    rect(407,294,1280,5,p[5]);
    rect(713,574,230,82,p[9]);rect(700,648,256,17,p[7]);
    for(let j=0;j<5;j++) rect(725,581+j*15,204,3,p[5]);
    rect(724,658,12,59,p[9]);rect(917,658,12,59,p[9]);
    rect(1145,355,200,84,p[9]);rect(1150,360,190,74,"#fce0b3");
    c.font="bold 32px sans-serif"; c.textAlign="center";c.fillStyle=p[9];c.fillText("海 风 站",1245,407);
  }
  function courier(t) {
    local(566,220+6*Math.cos(t*7),1.45,()=>{
      c.fillStyle="#f49122";c.strokeStyle="#261b45";c.lineWidth=5;c.lineJoin="round";
      const poly=(color,points)=>{
        c.fillStyle=color;c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill();c.stroke();
      };
      const gold="#f18b29",ivory="#fff3d2";
      c.save();c.translate(130,286);c.rotate(Math.sin(t*6)*.15);c.translate(-130,-286);
      poly(gold,[[168,312],[82,226],[35,248],[115,326]]);
      poly(ivory,[[42,251],[33,222],[91,235],[62,266]]);
      c.restore();
      poly("#df5036",[[116,310],[147,205],[215,200],[254,316]]);
      poly(gold,[[112,182],[108,67],[161,115],[195,117],[261,79],[241,166],[264,191],[194,229],[97,198]]);
      poly(ivory,[[101,197],[134,185],[171,196],[197,173],[243,177],[264,191],[195,229]]);
      for(const x of [157,206]) {c.fillStyle="#211537";c.beginPath();c.ellipse(x,x===157?171:164,5,Math.abs(t-.66)<.025?1:8,0,0,Math.PI*2);c.fill();}
      poly("#24153f",[[174,187],[182,185],[179,192]]);
      poly("#fed973",[[142,222],[211,211],[216,230],[148,242]]);
      poly(ivory,[[151,250],[231,240],[237,279],[157,291]]);
      poly("#ffd2b2",[[151,250],[231,240],[196,268]]);
      poly("#df5036",[[217,273],[231,257],[249,268],[237,285],[219,283]]);
      poly("#ffb057",[[190,255],[201,265],[190,276],[179,265]]);
    });
  }
  function studio() {
    rect(-70,-70,1740,1100,grad(0,900,p[0],p[1],p[10]));
    dot(830,477,354,354,p[10]+"38");
    path(p[10]+"40",0,450,1424,-60,1722,-60,46,820);
    rect(-67,613,1740,341,p[2]);dot(976,761,427,65,p[5]+"66");
    rect(530,666,540,116,p[10]);
    dot(800,782,270,65,p[10]);
    rect(530,666,540,117,p[6]+"58");dot(800,783,270,64,p[6]+"58");
    dot(800,666,270,68,p[10]);dot(856,667,135,27,p[5]+"8f");
    const gl=c.createLinearGradient(700,0,900,0);
    gl.addColorStop(0,p[6]);gl.addColorStop(.3,p[3]);gl.addColorStop(.85,p[4]);gl.addColorStop(1,p[6]);
    c.fillStyle=gl;c.beginPath();c.roundRect(702,406,196,270,[60,60,28,28]);c.fill();
    rect(744,350,112,65,p[6]);rect(739,320,122,80,p[9]);
    rect(754,323,14,73,p[6]);rect(702,479,196,122,p[10]);
    c.fillStyle=p[9];c.textAlign="center";c.font="600 32px Georgia";c.fillText("Xiu",800,545);
    c.font="12px sans-serif";c.fillText("S T U D I O",800,571);
    rect(725,453,11,195,"#ffffff59");
    for(let i=0;i<7;i++) {
      const x=952+rnd()*146, y=400+rnd()*200;
      line(p[6],3,939,674,x,y);
      dot(x,y,18,65,p[6],.6);dot(x+50,y-47,20,51,p[5],1.1);
    }
  }
  function rounded(x,y,w,h,r,fill) {
    c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  // Each product study shares the same silhouette.
  function tumbler(t,open) {
    const steel=c.createLinearGradient(-104,0,104,0);
    [["#083841",0],["#226568",.2],["#3c9292",.31],["#207373",.47],["#0c5459",.78],["#073d40",1]]
      .forEach(([color,at])=>steel.addColorStop(at,color));
    rounded(-94,-134,188,376,32,steel);
    dot(0,-115,94,19,"#09444c");
    rounded(-94,209,188,39,[1,1,35,35],"#0e4347");
    line("#84c6bd77",3,-82,209,82,209);
    rounded(-98,-174,196,73,17,"#112f36");
    rounded(-99,-115,198,13,6,"#e5c79c");
    rounded(-80,-97,13,274,7,"#bce9e627");
    rounded(-22,-169,44,40,10,"#fba253");line("#ffc88d",2,-13,-148,13,-148);
    rounded(-53,-198,106,29,9,"#0b3136");
    const m=open?Math.sin(Math.min(t*1.5,1)*Math.PI/2):0;
    c.save();c.translate(-86,-181);c.rotate(-1.91*m);
    rounded(-8,-42,188,53,[24,24,7,7],"#153b41");
    rounded(-7,2,187,7,4,"#517c79");c.restore();
    c.fillStyle="#fff5da";c.font="bold 40px Georgia";c.textAlign="center";c.fillText("Xiu",0,45);
    c.font="12px sans-serif";c.fillText("S T U D I O",0,69);
    if(m>.18) for(let i=0;i<3;i++) {
      const y=-208-((t*130+i*20)%49);
      curve("#ffffffad",3,-25+i*20,y,14+i*20,y-26,-14+i*20,y-70);
    }
  }
  function product(scene,t) {
    const colors={pack:["#faddae","#f8a775"],detail:["#ed8f5b","#f7c58b"],
      flip:["#1e9fba","#9be4ec"],carry:["#076b85","#78d6c8"]};
    rect(-90,-90,1800,1100,grad(-25,950,...colors[scene]));
    dot(868,410,338,338,"#fff5cd4d");
    for(let i=0;i<8;i++) {
      const x=360+i*121+t*20;
      line("#fffcde4e",1.5,x,990,x+572,-60);
    }
    if(scene==="carry") {
      rect(0,617,1620,320,"#f7b264");
      for(let i=0;i<18;i++) {
        const x=i*118-180-t*75;
        const h=78+(i*83)%160;
        rect(x,617-h,115,h,"#134b56aa");
        for(let j=0;j<4;j++) rect(x+9+j*23,637-h,14,28,"#ffefbcaa");
      }
      local(825,349+Math.sin(t*5)*8,.97,()=>{c.rotate(.18);tumbler(t,false);});
      rounded(589,443,427,427,[30,30,42,42],"#db743d");
      rounded(612,458,382,410,21,"#f59150");
      curve("#974621",16,716,503,795,203,907,503);
      curve("#ffcb76",4,716,503,795,203,907,503);
      line("#fff0cc",3,637,540,971,540);
      return;
    }
    if(scene==="flip") {
      for(let i=0;i<26;i++) {
        const x=371+rnd()*841,y=(rnd()*860+t*112)%850;
        dot(x,y,4+rnd()*8,6+rnd()*15,"#e7fdffab",.12);
      }
      local(800,422,.86,()=>{c.rotate(Math.PI*Math.min(t*1.65,1));tumbler(t,false);});
    } else if(scene==="detail") {
      local(829,606,1.31,()=>tumbler(t,true));
    } else {
      rect(0,655,1600,312,"#ffdbad");
      dot(868,702,232,35,"#9a482939");dot(799,700,106,22,"#4d402951");
      local(799,448,.99,()=>{c.rotate(.03*Math.cos(t*3));tumbler(t,false);});
    }
  }
  function background(scene) {
    if(scene==="studio") {studio();return;}
    sky(scene==="night",scene==="dusk");
    sea(scene==="dusk"||scene==="night");
    if(scene==="train") {
      boat(496,576,.39);boat(956,547,.21);tracks(735);
      for(let i=0;i<2;i++) curve(p[9],2.4,-80,380+i*61,646,532+i*25,1660,280+i*42);
      line(p[9],2,-87,523,1690,523);
    }
    if(scene==="beacon") {boat(446,647,.48);lighthouse();}
    if(scene==="sail") {boat(343,627,.63);boat(1092,607,.35);boat(1243,703,.88);}
    if(scene==="town") town();
    if(scene==="night") station();
    if(scene==="dusk") beach();
  }
  function foreground(scene) {
    if(scene==="train") {
      wires(248,287,458);wires(1370,258,493);
      for(let i=0;i<2;i++) {
        curve(p[9],2,-70,251+i*35,103,317+i*29,248,305+i*31);
        curve(p[9],2,248,305+i*31,901,415+i*31,1370,276+i*28);
        curve(p[9],2,1370,276+i*28,1512,291+i*28,1700,228+i*28);
      }
      for(let i=0;i<69;i++) {
        const x=rnd()*1600;
        plant(x,965,98+rnd()*112+186*Math.pow(Math.abs(x-800)/800,3),true);
      }
    }
    if(scene==="sail") {
      for(let i=0;i<25;i++) plant(-20+rnd()*273,1002,220+rnd()*230,false);
    }
    if(scene==="night"||scene==="town"||scene==="beacon") {
      for(let i=0;i<39;i++) plant(rnd()*1660,995,95+rnd()*77,true);
    }
  }
  function moving(scene,t) {
    if(scene==="studio") return;
    birds(t,scene==="dusk"?567:925,scene==="train"?338:242);
    if(scene!=="town") for(let i=0;i<130;i++) {
      const x=rnd()*1610,y=530+rnd()*(scene==="train"?42:scene==="beacon"?105:162);
      if((scene==="beacon"&&x>602)||(scene==="dusk"&&x>901)) continue;
      const a=Math.sin(rnd()*10+t*13);
      if(a>0) dot(x+t*14,y,10*a,1.9*a,p[10]);
    }
    if(scene==="train") train(t);
    if(scene==="sail") boat(705+t*118,723+Math.sin(8*t)*3,2.22);
    if(scene==="beacon") {
      dot(884,268,10+Math.sin(t*10)*3,10,p[7]);
    }
    if(scene==="dusk") curve(p[10],4,-85,842+13*Math.sin(6*t),609,826,915,722+Math.cos(9*t)*8);
  }

  const cached=new Map(), photos=new Map();
  function layer(scene,tone,front) {
    const key=[scene,tone,front].join("/");
    if(!cached.has(key)) {
      const canvas=document.createElement("canvas");
      canvas.width=1740;canvas.height=1040;
      const prev=c;
      c=canvas.getContext("2d");c.translate(70,70);
      rnd=seed(front?429:scene.charCodeAt(1)*29+42);
      if(front) foreground(scene); else background(scene);
      c=prev;
      if(cached.size>=12) cached.delete(cached.keys().next().value);
      cached.set(key,canvas);
    }
    return cached.get(key);
  }
  async function loadImage(url) {
    if(photos.has(url)) return photos.get(url);
    const img=new Image();img.src=url;
    await img.decode();
    photos.set(url,img);
    return img;
  }
  function retain(projects) {
    const used = new Set(projects.flatMap(project=>project.shots.map(s=>s.picture)));
    for(const key of photos.keys()) if(!used.has(key)) photos.delete(key);
  }
  function draw(canvas,project,s,t=0,labels=true) {
    const ctx=canvas.getContext("2d");
    const w=900*canvas.width/canvas.height;
    const scene=s.scene==="fox"?"night":s.scene;
    const tone=scene==="dusk"?"pink":scene==="night"?"blue":project.tone;
    p=tones[tone];c=ctx;c.save();c.scale(canvas.height/900,canvas.height/900);
    const u=s.motion==="still"?0:t;
    const zoom=s.motion==="push"?1+.08*u:s.motion==="pan"?1.12:1;
    const pan=s.motion==="pan"?(u-.5)*.1*w:0;
    c.save();c.translate(w/2+pan,450);c.scale(zoom,zoom);
    const image=s.picture && photos.get(s.picture);
    if(image) {
      const scale=Math.max(w/image.width,900/image.height);
      const iw=image.width*scale,ih=image.height*scale;
      c.drawImage(image,-iw/2,-ih/2,iw,ih);
    } else {
      c.translate(-800,-450);
      rnd=seed(891);
      if(["pack","detail","flip","carry"].includes(s.scene)) {
        product(s.scene,u);
      } else {
        c.drawImage(layer(scene,tone,false),-70,-70);
        rnd=seed(891);
        moving(scene,u);
        if(s.scene==="fox") courier(u);
        if(!["dusk","studio"].includes(s.scene)) c.drawImage(layer(scene,tone,true),-70,-70);
      }
    }
    c.restore();
    if(labels) lettering(project,s,w,t);
    c.restore();
  }

  function lettering(project,s,w,t) {
    const title=s.text==="title";
    const caption=s.text==="none"?"":s.caption.trim();
    const by=project.credit?project.by.trim():"";
    if(!caption && !by) return;
    c.textAlign="center";c.textBaseline="middle";
    const face='"PingFang SC","Microsoft YaHei",sans-serif';
    if(caption) {
      const maxWidth=w*.85;
      let font=title?Math.min(94,w*.098):Math.min(42,w*.051);
      const glyphs=Array.from(caption);
      const per=Math.floor(maxWidth/font);
      const linesNeeded=Math.min(3,Math.ceil(glyphs.length/(per+2)));
      font=Math.max(22,Math.min(font,maxWidth*.99/Math.ceil(glyphs.length/linesNeeded)));
      c.font=`${title?750:600} ${font}px ${face}`;
      const rows=[];
      let row="";
      for(const chr of glyphs) {
        const closing=/[。！？，、；：,.!?）」』】”’]/.test(chr);
        if(chr==="\n" || (row && !closing && c.measureText(row+chr).width>maxWidth)) {
          if(row) rows.push(row);
          row="";
        }
        if(chr!=="\n") row+=chr;
      }
      if(row) rows.push(row);
      const page=Math.min(Math.floor(t*Math.ceil(rows.length/3)),Math.ceil(rows.length/3)-1);
      const lines=rows.slice(page*3,page*3+3);
      const y=title?(s.scene==="studio"&&!s.picture?148:208):789-(lines.length-1)*font*.66;
      if(!title) rect(0,555,w,345,grad(555,900,"#06162700","#061627bb"));
      if(title && s.picture) rect(0,0,w,441,grad(0,441,"#0616278d","#06162700"));
      c.fillStyle="#fffef6";c.shadowColor="#00315999";c.shadowBlur=8;c.shadowOffsetY=3;
      lines.forEach((v,i)=>c.fillText(v,w/2,y+(i-(lines.length-1)/2)*font*1.29,maxWidth));
      if(title && by) {
        const ypos=y+(lines.length-1)*font*.645+font*.94;
        c.font=`500 ${Math.min(27,w*.036)}px ${face}`;
        const text=by+"  作品";
        const half=Math.min(w*.31,c.measureText(text).width/2);
        c.fillText(text,w/2,ypos,w*.62);
        for(const side of [-1,1]) line("#fffef6cf",1.7,w/2+side*(half+19),ypos,w/2+side*(half+70),ypos);
      }
    }
    if(by && (!title || !caption)) {
      c.fillStyle="#ffffffe6";c.textAlign="right";c.shadowColor="#001835bb";c.shadowBlur=4;
      c.font=`500 ${Math.min(23,w*.033)}px ${face}`;c.fillText(by,w-37,853,w*.45);
    }
  }
  return {draw, loadImage, retain};
})();
