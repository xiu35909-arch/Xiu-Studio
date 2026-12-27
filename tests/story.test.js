"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {test} = require("node:test");
const source = fs.readFileSync(path.join(__dirname, "../web/story.js"), "utf8");
const Story = vm.runInNewContext(source + "\nStory", {crypto:require("node:crypto")});

test("首发示例是六个独立镜头", () => {
  const project = Story.demo();
  assert.equal(project.by, "小貅");
  assert.equal(Story.total(project), 18);
  assert.equal(new Set(project.shots.map(s=>s.scene)).size, 6);
});

test("任意镜头数保留文稿内容且没有空镜", () => {
  const project = Story.blank();
  for (const text of ["日出🌅，海风吹过。\n云层散去！", "明天", "月亮。月亮。月亮。", "春风\n\n又绿\n 江南岸。"]) {
    project.script=text;
    for(let count=1;count<=24;count++) {
      project.count=count;
      const shots=Story.arrange(project);
      assert(shots.length>0 && shots.length<=count && shots.every(s=>s.caption));
      assert.equal(shots.map(s=>s.caption).join("").replace(/\s/g,""),text.replace(/\s/g,""));
    }
  }
});

test("导入工程时生成新编号，拒绝未知素材地址和无效时长", () => {
  const item={format:"xiu-studio/1",project:Story.demo()};
  const restored=Story.importFile(item);
  assert.notEqual(restored.id,item.project.id);
  assert.deepEqual(restored.shots,item.project.shots);
  item.project.shots[0].seconds=999;
  assert.equal(Story.importFile(item).shots[0].seconds,15);
  item.project.shots[0].picture="https://example.invalid";
  assert.throws(()=>Story.importFile(item));
  item.project.shots=[];
  assert.throws(()=>Story.importFile(item));
});

test("海报保持单张画面", () => {
  const p=Story.blank("午后","poster");
  p.script="海盐。清风。阳光。";
  assert.equal(Story.arrange(p).length,1);
  assert.equal(p.ratio,"3:4");
});
test("商品简报保留完整卖点，按指定时长出片", () => {
  const p=Story.blank("随行杯","ad");
  p.script="帮我做一条30秒的保温杯广告，主打单手开盖、倒置防漏、通勤方便。";
  const shots=Story.arrange(p);
  assert.equal(Story.total({shots}),30);
  for(const tip of ["单手开盖","倒置防漏","通勤方便"]) assert(shots.some(s=>s.caption.includes(tip)));
  assert(new Set(shots.map(s=>s.scene)).size>=4);
  assert(!shots.some(s=>s.caption.includes("帮我做")));
  p.script="做一条45秒的手冲咖啡广告，卖点是中度烘焙、果香、便携。";
  assert.equal(Story.total({shots:Story.arrange(p)}),45);
});
test("五个随包工程均可在离线编辑器导入，时长和署名一致", () => {
  const expected={letter:["film",18],cup:["ad",30],fox:["comic",18],coast:["trip",18],fragrance:["poster",3]};
  for (const [name,[kind,seconds]] of Object.entries(expected)) {
    const file=path.join(__dirname,"../recipes",name+".xiu.json");
    const project=Story.importFile(JSON.parse(fs.readFileSync(file,"utf8")));
    assert.equal(project.type,kind);
    assert.equal(project.by,"小貅");
    assert.equal(Story.total(project),seconds);
    assert(project.shots.every(s=>s.caption && !s.picture && Object.hasOwn(Story.scenes,s.scene)));
  }
});

test("漫剧默认竖屏，星星邮差场景可独立成镜", () => {
  const project=Story.blank("星邮局","comic");
  assert.equal(project.ratio,"9:16");
  project.script="小狐狸是一名邮差。";
  assert.equal(Story.arrange(project)[0].scene,"fox");
});
