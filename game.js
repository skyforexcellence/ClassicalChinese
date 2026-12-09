import * as THREE from 'three';
import './style.css';
import { questionsFor } from './question-bank.js';
import lessonData from './lesson-data.json';

const lessonDefinitions=lessonData.map(item=>({...item}));
const lessons=lessonDefinitions.map(lesson=>({...lesson,reading:lesson}));
if(lessons.some(lesson=>!lesson.reading))throw new Error('篇章原文或譯文資料未能與篇名對應。');
const questionBanks=lessons.map(lesson=>questionsFor(lesson));
const key='wenyan-academy-v1';let state=JSON.parse(localStorage.getItem(key)||'null')||{wood:0,ink:0,fame:0,done:[],wrong:[],built:[]};state.done??=[];state.wrong??=[];state.built??=[];state.facilities??={library:0,alchemy:0};state.facilityMissions??={library:null,alchemy:null};state.wood??=0;state.ink??=0;state.fame??=0;let tab='lessons',sound=true;
const $=s=>document.querySelector(s),lessonGrid=$('#lessonGrid'),dialog=$('#studyDialog'),dialogContent=$('#dialogContent'),readingDialog=$('#readingDialog'),readingContent=$('#readingContent');
const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const shortAuthor=value=>String(value).split(/[（(《]/)[0].replace(/[ ·，,。；;]+$/,'').slice(0,4)||'不詳';
const passageHtml=text=>text.trim().split(/\n\s*\n/).map(paragraph=>`<p>${escapeHtml(paragraph).replace(/\n/g,'<br>')}</p>`).join('');
function save(){localStorage.setItem(key,JSON.stringify(state));render()}
function render(){updateAcademyCaption(); $('#wood').textContent=state.wood;$('#ink').textContent=state.ink;$('#fame').textContent=state.fame;$('#wrongCount').textContent=state.wrong.length;$('#tabWrong').textContent=state.wrong.length;$('#progressText').textContent=`${state.built.length} / ${buildings.length}`;$ ('#progressBar').style.width=`${Math.min(100,state.built.length/buildings.length*100)}%`;$('#sectionTitle').textContent=tab==='lessons'?'選一篇開始研讀':tab==='academy'?'用資源修復書院':'再試一次，溫故知新';document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));if(tab==='lessons')renderLessons();else if(tab==='academy')renderBuildings();else renderReview()}
function renderLessons(){
  const q=$('#search').value.trim().toLowerCase();
  lessonGrid.className='lesson-grid';
  const list=lessons.filter(x=>x.title.toLowerCase().includes(q)||x.author.toLowerCase().includes(q));
  lessonGrid.innerHTML=list.map(x=>{
    const done=state.done.includes(x.id);
    const title=escapeHtml(x.title),author=escapeHtml(shortAuthor(x.author)),section=`篇章 ${String(x.id).padStart(2,'0')}`;
    return `<article class="lesson-card ${done?'completed':''}"><span class="code">${section} · ${questionBanks[x.id-1].length} 題</span>${done?'<span class="check">✓ 已研讀</span>':''}<h3>${title}</h3><p>${author}</p><div class="lesson-actions"><button class="button button-primary" type="button" data-quiz="${x.id}">開始測驗</button><button class="button button-quiet" type="button" data-read="${x.id}">原文＋白話</button></div></article>`;
  }).join('')||'<div class="empty">找不到相符篇名。</div>';
  lessonGrid.querySelectorAll('[data-quiz]').forEach(button=>button.onclick=()=>openLesson(+button.dataset.quiz));
  lessonGrid.querySelectorAll('[data-read]').forEach(button=>button.onclick=()=>openReading(+button.dataset.read));
}
function openReading(id){
  const lesson=lessons[id-1],record=lesson?.reading;
  if(!record)return;
  const sources=record.sources.filter(url=>/^https?:\/\//i.test(url));
  readingContent.innerHTML=`<div class="dialog-kicker">篇章 ${String(id).padStart(2,'0')} / 課文閱讀</div><h2 class="dialog-title">${escapeHtml(lesson.title)}</h2><p class="dialog-copy">${escapeHtml(shortAuthor(lesson.author))} · 原文及白話翻譯</p><section class="reading-section"><h3>原文</h3>${passageHtml(record.original)}</section><section class="reading-section translation-section"><h3>白話文翻譯</h3>${passageHtml(record.translation)}</section><div class="reading-sources"><b>參考來源</b>${sources.map((url,index)=>`<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">來源 ${index+1} ↗</a>`).join('')}</div>`;
  readingDialog.showModal();
}
function openLesson(id){
  const x=lessons[id-1],bank=questionBanks[id-1];
  let qi=0;
  function show(){
    if(qi===0){
      dialogContent.innerHTML=`<div class="dialog-kicker">篇章 ${String(id).padStart(2,'0')} / 文言字詞研習</div><h2 class="dialog-title">${escapeHtml(x.title)}</h2><p class="dialog-copy"><b>${escapeHtml(shortAuthor(x.author))}</b></p><div class="vocab"><div><b>學習重點</b>逐題認識本篇 10 個文言字詞、短語及其語境義。</div><div><b>答題方法</b>選出最貼近文句的意思；答題後會顯示詞義提示。</div></div><button class="button button-primary next-button" id="quizStart">開始字詞測驗 →</button>`;
      $('#quizStart').onclick=()=>{qi=1;show()};
    }else{
      const index=qi-1,z=bank[index];
      dialogContent.innerHTML=`<div class="dialog-kicker">文言詞義 · ${qi} / ${bank.length}</div><h2 class="dialog-title">${escapeHtml(x.title)}</h2><p class="dialog-copy">${escapeHtml(z.q)}</p><div class="quiz-options">${z.a.map((answer,i)=>`<button class="quiz-option" data-i="${i}">${escapeHtml(answer)}</button>`).join('')}</div><div id="explanation"></div>`;
      dialogContent.querySelectorAll('.quiz-option').forEach(button=>button.onclick=()=>{
        dialogContent.querySelectorAll('.quiz-option').forEach(option=>option.disabled=true);
        const ok=+button.dataset.i===z.ok;
        button.classList.add(ok?'correct':'wrong');
        dialogContent.querySelector(`[data-i="${z.ok}"]`).classList.add('correct');
        if(!ok&&!state.wrong.some(w=>w.lesson===id&&w.qi===index))state.wrong.push({lesson:id,qi:index});
        state.wood+=ok?3:1;state.ink+=1;if(ok)state.fame+=2;
        const last=qi===bank.length;
        $('#explanation').innerHTML=`<div class="explanation"><b>${ok?'答對了！ +3 木材、+1 墨點、+2 聲望':'再記一記！ +1 木材、+1 墨點'}</b><br>${escapeHtml(z.why)}</div><button class="button button-primary next-button" id="finish">${last?'完成本章':'下一題 →'}</button>`;
        $('#finish').onclick=()=>{if(last){if(!state.done.includes(id))state.done.push(id);dialog.close();save();toast('本章研讀完成！')}else{qi++;show()}};
      });
    }
  }
  show();dialog.showModal();
}
function renderReview(){
  lessonGrid.className='lesson-grid';
  if(!state.wrong.length){lessonGrid.innerHTML='<div class="empty">暫時沒有錯題。完成篇章測驗後，答錯的詞義題會收錄在這裏。</div>';return}
  lessonGrid.innerHTML=state.wrong.map((wrong,index)=>{
    const question=questionBanks[wrong.lesson-1]?.[wrong.qi];
    const lesson=lessons[wrong.lesson-1];
    return question&&lesson?`<button class="lesson-card" data-w="${index}"><span class="code">錯題重溫</span><h3>${escapeHtml(lesson.title)}</h3><p>${escapeHtml(question.q)}</p></button>`:'';
  }).join('');
  lessonGrid.querySelectorAll('[data-w]').forEach(button=>button.onclick=()=>reviewQuestion(+button.dataset.w));
}
function reviewQuestion(index){
  const wrong=state.wrong[index],question=questionBanks[wrong.lesson-1]?.[wrong.qi],lesson=lessons[wrong.lesson-1];
  if(!question||!lesson){state.wrong.splice(index,1);save();return}
  dialogContent.innerHTML=`<div class="dialog-kicker">錯題重溫 · 文言詞義</div><h2 class="dialog-title">${escapeHtml(lesson.title)}</h2><p class="dialog-copy">${escapeHtml(question.q)}</p><div class="quiz-options">${question.a.map((answer,i)=>`<button class="quiz-option" data-i="${i}">${escapeHtml(answer)}</button>`).join('')}</div><div id="explanation"></div>`;
  dialogContent.querySelectorAll('.quiz-option').forEach(button=>button.onclick=()=>{
    dialogContent.querySelectorAll('.quiz-option').forEach(option=>option.disabled=true);
    const ok=+button.dataset.i===question.ok;
    button.classList.add(ok?'correct':'wrong');
    dialogContent.querySelector(`[data-i="${question.ok}"]`).classList.add('correct');
    if(ok){state.wrong.splice(index,1);state.ink+=1;save()}
    $('#explanation').innerHTML=`<div class="explanation">${escapeHtml(question.why)}${ok?' 答對了，已從錯題冊移除，獲得 1 墨點。':' 記住正確答案後再挑戰一次。'}</div><button class="button button-primary next-button" id="closeReview">返回</button>`;
    $('#closeReview').onclick=()=>dialog.close();
  });
  dialog.showModal();
}

let repairAudio=null;function playRepairSound(stage){if(!sound)return;try{const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;repairAudio??=new AudioContextClass();if(repairAudio.state==='suspended')repairAudio.resume();const now=repairAudio.currentTime,notes=[523.25,659.25,783.99,1046.5];notes.slice(0,Math.min(2+Math.floor(stage/3),4)).forEach((frequency,index)=>{const osc=repairAudio.createOscillator(),gain=repairAudio.createGain();osc.type=index===0?'triangle':'sine';osc.frequency.setValueAtTime(frequency*(1+stage*.025),now+index*.075);gain.gain.setValueAtTime(.0001,now+index*.075);gain.gain.exponentialRampToValueAtTime(.11,now+index*.075+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+index*.075+.38);osc.connect(gain);gain.connect(repairAudio.destination);osc.start(now+index*.075);osc.stop(now+index*.075+.4)})}catch{}}
const facilities=[
 {id:'library',name:'藏書閣',description:'收藏古籍、擴充藏書，營造靜心研讀之所。',levels:[{wood:25,ink:12,label:'增建藏書架'},{wood:38,ink:20,label:'設置珍本書庫'},{wood:55,ink:30,label:'建成藏經高閣'}]},
 {id:'alchemy',name:'煉丹房',description:'添置丹爐與藥材，逐步擴建煉丹工坊。',levels:[{wood:28,ink:14,label:'安置基礎丹爐'},{wood:42,ink:22,label:'增設藥材藥櫃'},{wood:60,ink:32,label:'建成煉丹秘室'}]}
];
const missionRewards={library:{resource:'ink',label:'墨點',amount:[0,4,7,11],duration:[0,300000,240000,180000]},alchemy:{resource:'wood',label:'木材',amount:[0,5,9,14],duration:[0,300000,240000,180000]}};
function missionReadyAt(id){const m=state.facilityMissions[id];return m?m.startedAt+m.durationMs:0}
function missionStatus(f,level){const mission=state.facilityMissions[f.id];if(level<1)return '升至 1 級後即可派遣弟子。';if(!mission)return `可派遣弟子外出採集，完成後獲得${missionRewards[f.id].label}。`;const remaining=missionReadyAt(f.id)-Date.now();if(remaining<=0)return `弟子已回院，可領取 ${mission.reward.amount} ${mission.reward.label}。`;const mins=Math.floor(remaining/60000),secs=Math.floor(remaining/1000)%60;return `弟子外出中，約 ${mins} 分 ${String(secs).padStart(2,'0')} 秒後帶回 ${mission.reward.amount} ${mission.reward.label}。`}
function updateMissionControls(){document.querySelectorAll('[data-mission-status]').forEach(status=>{const id=status.dataset.missionStatus,f=facilities.find(x=>x.id===id),level=state.facilities[id]||0,mission=state.facilityMissions[id],button=document.querySelector(`[data-mission-action="${id}"]`);status.textContent=missionStatus(f,level);if(button){const ready=mission&&missionReadyAt(id)<=Date.now();button.disabled=level<1||!!mission&&!ready;button.textContent=level<1?'先升至 1 級':ready?'領取資源':mission?'弟子外出中':'派遣弟子'}})}
function dispatchOrClaim(id){const f=facilities.find(x=>x.id===id),level=state.facilities[id]||0;if(level<1)return;const mission=state.facilityMissions[id];if(!mission){const reward=missionRewards[id],tier=Math.min(level,3);state.facilityMissions[id]={startedAt:Date.now(),durationMs:reward.duration[tier],reward:{resource:reward.resource,label:reward.label,amount:reward.amount[tier]}};playRepairSound(1);save();toast(`已派遣弟子前往${f.name}`);return}if(missionReadyAt(id)>Date.now())return;state[mission.reward.resource]+=mission.reward.amount;state.facilityMissions[id]=null;state.fame+=1;playRepairSound(2);save();toast(`${f.name}弟子歸來，帶回 ${mission.reward.amount} ${mission.reward.label}`)}
const buildings=[['山門','修復入口門樓，迎接求學之人',6,0],['講堂','庭院燈火亮起，夜間也可共讀',8,2],['石徑','鋪設石徑，通往書院深處',10,4],['藏書閣','添置經卷典籍，擴展藏書',12,6],['魁星樓','書院地標落成，魁星高照',15,10],['曲水池','引水入池，增添池畔景致',18,12],['聽雨軒','建成小軒，添置亭台雅座',22,14],['書院圍牆','修築院牆與月門，庭院更完整',26,16],['竹林清幽','栽植竹林與石燈，營造清幽小徑',30,18],['文昌殿','文昌殿正式落成，書院全面修復',36,22]];
function renderBuildings(){
 lessonGrid.className='buildings';
 const facilityCards=facilities.map(f=>{const level=Math.min(state.facilities[f.id]||0,3),next=f.levels[level],affordable=next&&state.wood>=next.wood&&state.ink>=next.ink;return `<article class="building facility-card"><span class="code">專屬建築 · ${level}/3 級</span><h3>${f.name} ${'★'.repeat(level)}${'☆'.repeat(3-level)}</h3><p>${f.description}<br>目前等級：${level===0?'尚待修建':`第 ${level} 級`}<br>${next?`下一級：${next.label}<br>需求：${next.wood} 木材 · ${next.ink} 墨點`:'已達最高級'}</p><button data-facility="${f.id}" ${affordable?'':'disabled'}>${next?(affordable?'投入資源升級':'資源不足，暫不可升級'):'已達最高級'}</button><div class="mission-box"><p class="mission-status" data-mission-status="${f.id}">${missionStatus(f,level)}</p><button class="mission-button" data-mission-action="${f.id}" ${level<1?'disabled':''}>${level<1?'先升至 1 級':state.facilityMissions[f.id]?'弟子外出中':'派遣弟子'}</button></div></article>`}).join('');
 const repairCards=buildings.map(([n,d,w,i],idx)=>{let built=state.built.includes(idx),prev=idx===0||state.built.includes(idx-1),can=prev&&state.wood>=w&&state.ink>=i&&!built;return `<article class="building"><span class="code">書院修復 ${idx+1}/${buildings.length} 級</span><h3>${built?'✓ ':''}${n}</h3><p>${d}<br>需求：${w} 木材 · ${i} 墨點</p><button data-build="${idx}" ${can?'':'disabled'}>${built?'已修復':prev?'投入資源修復':'先完成前一級'}</button></article>`}).join('');
 lessonGrid.innerHTML=`<h2 class="facility-heading">專屬建築升級</h2><div class="facility-upgrades">${facilityCards}</div><h2 class="facility-heading">書院整體修復</h2>${repairCards}`;
 lessonGrid.querySelectorAll('[data-build]').forEach(b=>b.onclick=()=>{let n=+b.dataset.build,[, ,w,i]=buildings[n];if(state.wood>=w&&state.ink>=i){state.wood-=w;state.ink-=i;state.built.push(n);state.fame+=3;syncUpgrades(n);playRepairSound(n);save();toast(`${buildings[n][0]}修復完成！新景觀已落成`)}});
 lessonGrid.querySelectorAll('[data-facility]').forEach(b=>b.onclick=()=>{const facility=facilities.find(f=>f.id===b.dataset.facility),level=state.facilities[facility.id],cost=facility.levels[level];if(!cost||state.wood<cost.wood||state.ink<cost.ink)return;state.wood-=cost.wood;state.ink-=cost.ink;state.facilities[facility.id]=level+1;state.fame+=2;syncFacilityGroups(facility.id,level);playRepairSound(level+buildings.length);save();toast(`${facility.name}升至第 ${level+1} 級：${cost.label}`)});lessonGrid.querySelectorAll('[data-mission-action]').forEach(b=>b.onclick=()=>dispatchOrClaim(b.dataset.missionAction));updateMissionControls();
}
function toast(t){let e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2300)}
setInterval(()=>{if(tab==='academy')updateMissionControls()},1000);document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});$('#search').oninput=()=>{if(tab==='lessons')renderLessons()};$('#beginStudy').onclick=()=>{tab='lessons';render();document.querySelector('.content-grid').scrollIntoView({behavior:'smooth'})};$('#reviewWrong').onclick=()=>{tab='review';render();document.querySelector('.content-grid').scrollIntoView({behavior:'smooth'})};$('#soundToggle').onclick=()=>{sound=!sound;$('#soundToggle').textContent=sound?'♫':'♪';toast(sound?'音效提示開啟':'音效提示關閉')};
// Temporary, lightweight Three.js geometry scene; all materials are procedural and replaceable.
const canvas=$('#academy'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xb8cbb0,12,32);const camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(8,7,11);camera.lookAt(0,1,0);scene.add(new THREE.HemisphereLight(0xf7f2d9,0x455c45,2));const sun=new THREE.DirectionalLight(0xffe5b3,3);sun.position.set(-5,10,7);scene.add(sun);const ground=new THREE.Mesh(new THREE.CylinderGeometry(7,8,.35,48),new THREE.MeshStandardMaterial({color:0x829875,roughness:1}));ground.position.y=-.3;scene.add(ground);const stone=new THREE.MeshStandardMaterial({color:0xe6d8b7}),wood=new THREE.MeshStandardMaterial({color:0x765136}),roof=new THREE.MeshStandardMaterial({color:0x39534a}),trim=new THREE.MeshStandardMaterial({color:0xc89b54});function box(x,y,z,sx,sy,sz,mat){let m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);scene.add(m);return m}function roofMesh(x,y,z,w,d){let r=new THREE.Mesh(new THREE.ConeGeometry(w*.75,.8,4),roof);r.position.set(x,y,z);r.rotation.y=Math.PI/4;r.scale.set(1,1,d/w);scene.add(r);box(x,y-.35,z,w,.12,d,trim)}function hall(x,z,s=1){box(x,.55,z,2*s,1.1*s,1.6*s,wood);box(x,.24,z,2.12*s,.16,.16,trim);roofMesh(x,1.75*s,z,2.65*s,2.15*s);for(let dx of [-.7,.7])box(x+dx*s,.6,z-.83*s,.13,.95*s,.13,stone)}hall(0,0,1.15);hall(-3,.1,.68);hall(3,.2,.62);for(let i=0;i<3;i++){let t=new THREE.Mesh(new THREE.CylinderGeometry(.07,.12,.55,8),new THREE.MeshStandardMaterial({color:0xe7ae55}));t.position.set(-.7+i*.7,2.35,0);scene.add(t)}for(let i=0;i<8;i++){let m=new THREE.Mesh(new THREE.ConeGeometry(.8,2,8),new THREE.MeshStandardMaterial({color:i%2?0x536d50:0x6e845d}));let a=i*Math.PI/4;m.position.set(Math.cos(a)*6,.8,Math.sin(a)*6);scene.add(m)}
const upgradeGroups=[];function upgradeGroup(){const g=new THREE.Group();scene.add(g);upgradeGroups.push(g);return g}function addBox(g,x,y,z,sx,sy,sz,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);g.add(m);return m}function addTree(g,x,z){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.08,.13,.7,7),wood);trunk.position.set(x,.35,z);g.add(trunk);const crown=new THREE.Mesh(new THREE.SphereGeometry(.48,9,7),new THREE.MeshStandardMaterial({color:0x607c57,roughness:1}));crown.position.set(x,.9,z);g.add(crown)}
// Each repaired building adds a distinct, animated landmark to the courtyard.
{
 const g=upgradeGroup();for(const x of [-1.35,1.35]){addBox(g,x,.8,2.15,.16,1.55,.16,wood);const lamp=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),new THREE.MeshStandardMaterial({color:0xf3c66c,emissive:0xb87426,emissiveIntensity:1.2}));lamp.position.set(x,1.75,2.15);g.add(lamp)}
}
{
 const g=upgradeGroup();for(let i=0;i<4;i++){const tile=new THREE.Mesh(new THREE.BoxGeometry(.72,.1,.65),stone);tile.position.set(0,.05,1.3+i*.78);g.add(tile)}
}
{
 const g=upgradeGroup();const rack=new THREE.Mesh(new THREE.BoxGeometry(1.25,.12,.42),wood);rack.position.set(-2.55,.56,1.2);g.add(rack);for(let i=0;i<4;i++){const book=new THREE.Mesh(new THREE.BoxGeometry(.2,.48,.3),new THREE.MeshStandardMaterial({color:[0x9c5340,0x47715e,0xb88a42,0x53698b][i]}));book.position.set(-3.0+i*.3,.85,1.2);g.add(book)}
}
{
 const g=upgradeGroup();[[-4,0],[4,0],[-4,2.5],[4,2.5]].forEach(([x,z])=>addTree(g,x,z));for(let i=0;i<12;i++){const f=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshStandardMaterial({color:i%2?0xe6b7a3:0xf1d37d,emissive:i%2?0x502016:0x514313,emissiveIntensity:.12}));const a=i*Math.PI/6;f.position.set(Math.cos(a)*2.25,.12,Math.sin(a)*2.25);g.add(f)}
}
{
 const g=upgradeGroup();addBox(g,0,.08,-2.4,1.5,.12,.9,trim);addBox(g,0,.58,-2.4,.16,.95,.16,wood);const star=new THREE.Mesh(new THREE.OctahedronGeometry(.58),new THREE.MeshStandardMaterial({color:0xf3d37e,emissive:0x9a7025,emissiveIntensity:.7,metalness:.35,roughness:.3}));star.position.set(0,1.55,-2.4);g.add(star);g.userData.star=star;
}
{
 const g=upgradeGroup();const water=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.13,32),new THREE.MeshStandardMaterial({color:0x6fa6a5,metalness:.16,roughness:.26,transparent:true,opacity:.9}));water.position.set(3.7,.08,-1.6);g.add(water);for(let i=0;i<6;i++){const pebble=new THREE.Mesh(new THREE.DodecahedronGeometry(.22,0),stone);pebble.position.set(2.45+(i%3)*.85,.09,-2.3+Math.floor(i/3)*1.35);g.add(pebble)}
}
{
 const g=upgradeGroup();addBox(g,-2.6,.45,-2.25,1.25,.12,.78,wood);for(let x=-3.1;x<=-2.1;x+=1){addBox(g,x,.82,-2.25,.1,.72,.1,wood)}const roofMat=new THREE.MeshStandardMaterial({color:0x675349});const canopy=new THREE.Mesh(new THREE.ConeGeometry(.92,.45,4),roofMat);canopy.position.set(-2.6,1.3,-2.25);canopy.rotation.y=Math.PI/4;g.add(canopy);for(let i=0;i<3;i++){const seat=new THREE.Mesh(new THREE.BoxGeometry(.36,.16,.3),trim);seat.position.set(-2.85+i*.25,.28,-1.9);g.add(seat)}
}
{
 const g=upgradeGroup();for(const x of [-5,5])for(const z of [-1.8,1.8])addBox(g,x,.5,z,.14,1,.14,stone);for(const z of [-1.8,1.8])addBox(g,0,.78,z,9.8,.14,.14,stone);const moon=new THREE.Mesh(new THREE.TorusGeometry(.62,.11,8,24,Math.PI),trim);moon.position.set(0,.06,1.85);moon.rotation.z=Math.PI;g.add(moon)
}
{
 const g=upgradeGroup();for(const [x,z] of [[-5,-2],[5,-2],[-5,2.5],[5,2.5]]){addTree(g,x,z);const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.08,.16,.68,7),stone);lamp.position.set(x+.55,.34,z);g.add(lamp);const flame=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshStandardMaterial({color:0xffdc7a,emissive:0xc77a25,emissiveIntensity:1.5}));flame.position.set(x+.55,.77,z);g.add(flame)}
}
{
 const g=upgradeGroup();const base=new THREE.Mesh(new THREE.BoxGeometry(2.1,.15,1.5),stone);base.position.set(0,.1,-4.35);g.add(base);addBox(g,0,.8,-4.35,1.65,1.25,wood);const roofTop=new THREE.Mesh(new THREE.ConeGeometry(1.35,.7,4),new THREE.MeshStandardMaterial({color:0x5a3d32}));roofTop.position.set(0,1.72,-4.35);roofTop.rotation.y=Math.PI/4;g.add(roofTop);for(let dx of [-.55,.55])addBox(g,dx,.82,-3.56,.12,1.3,.12,trim);const plaque=new THREE.Mesh(new THREE.SphereGeometry(.3,12,8),new THREE.MeshStandardMaterial({color:0xf4d37c,emissive:0xb48630,emissiveIntensity:.8}));plaque.position.set(0,1.3,-3.57);g.add(plaque)
}
const facilityGroups={library:[],alchemy:[]};function makeFacilityGroup(type,level){const g=new THREE.Group();scene.add(g);facilityGroups[type].push(g);return g}
// Library levels: shelves, expanding book stacks, then a lantern-lit upper gallery.
{
 const g=makeFacilityGroup('library',1);addBox(g,-4.2,.44,-.1,1.05,.1,.48,wood);for(let i=0;i<5;i++){const book=new THREE.Mesh(new THREE.BoxGeometry(.14,.38,.28),new THREE.MeshStandardMaterial({color:[0x9c5340,0x47715e,0xb88a42,0x53698b,0x8b5c7a][i]}));book.position.set(-4.58+i*.19,.67,-.1);g.add(book)}
}
{
 const g=makeFacilityGroup('library',2);addBox(g,-4.2,.92,-.1,1.12,.1,.5,wood);for(let i=0;i<4;i++){const book=new THREE.Mesh(new THREE.BoxGeometry(.18,.45,.3),new THREE.MeshStandardMaterial({color:[0x70453b,0x45674f,0x9a783b,0x4d5b7e][i]}));book.position.set(-4.58+i*.24,1.2,-.1);g.add(book)}const scroll=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.7,8),new THREE.MeshStandardMaterial({color:0xe6d4a8}));scroll.position.set(-4.2,1.52,-.1);scroll.rotation.z=Math.PI/2;g.add(scroll)
}
{
 const g=makeFacilityGroup('library',3);addBox(g,-4.2,1.72,-.1,.13,1.5,.13,wood);addBox(g,-3.6,1.72,-.1,.13,1.5,.13,wood);for(const y of [1.15,1.65,2.2])addBox(g,-3.9,y,-.1,.72,.1,.48,trim);const glow=new THREE.PointLight(0xf6d58a,1.4,3);glow.position.set(-3.9,2.3,.2);g.add(glow)
}
// Alchemy room levels: a working cauldron, stocked herb cabinets, then a glowing furnace.
{
 const g=makeFacilityGroup('alchemy',1);addBox(g,4.1,.45,-.3,1.05,.1,.85,wood);const cauldron=new THREE.Mesh(new THREE.CylinderGeometry(.32,.22,.42,12),new THREE.MeshStandardMaterial({color:0x485653,metalness:.65,roughness:.34}));cauldron.position.set(4.1,.72,-.3);g.add(cauldron);const liquid=new THREE.Mesh(new THREE.CircleGeometry(.23,16),new THREE.MeshStandardMaterial({color:0x68b58d,emissive:0x23633e,emissiveIntensity:.55}));liquid.rotation.x=-Math.PI/2;liquid.position.set(4.1,.94,-.3);g.add(liquid);g.userData.liquid=liquid
}
{
 const g=makeFacilityGroup('alchemy',2);addBox(g,4.8,.62,-.35,.5,1.05,.5,wood);for(let i=0;i<3;i++){const jar=new THREE.Mesh(new THREE.CylinderGeometry(.12,.1,.32,10),new THREE.MeshStandardMaterial({color:[0xb66d58,0x718d62,0xc3a55b][i],roughness:.42}));jar.position.set(4.58+i*.2,.62,-.05);g.add(jar)}for(let i=0;i<3;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),new THREE.MeshStandardMaterial({color:0x76955b}));leaf.scale.set(.55,1.2,.35);leaf.position.set(3.6+i*.36,1.1,-.35);g.add(leaf)}
}
{
 const g=makeFacilityGroup('alchemy',3);const furnace=new THREE.Mesh(new THREE.CylinderGeometry(.42,.52,.82,12),new THREE.MeshStandardMaterial({color:0x80513e,roughness:.55}));furnace.position.set(4.1,.6,-1.2);g.add(furnace);const chimney=new THREE.Mesh(new THREE.CylinderGeometry(.13,.19,.85,8),stone);chimney.position.set(4.1,1.38,-1.2);g.add(chimney);const fire=new THREE.PointLight(0xff803a,1.8,4);fire.position.set(4.1,.65,-.78);g.add(fire);g.userData.fire=fire
}
let facilityAnimating=null,facilityAnimationStart=0;function syncFacilityGroups(type=null,level=null){for(const [id,groups] of Object.entries(facilityGroups))groups.forEach((g,i)=>{g.visible=(state.facilities[id]||0)>i;if(g.visible)g.scale.setScalar(1)});if(type&&facilityGroups[type][level]){facilityAnimating=facilityGroups[type][level];facilityAnimating.visible=true;facilityAnimating.scale.setScalar(.03);facilityAnimationStart=performance.now()}}
let upgradeAnimating=-1,upgradeStart=0;function syncUpgrades(animateIndex=-1){const completed=new Set(state.built);upgradeGroups.forEach((g,i)=>{g.visible=completed.has(i);if(g.visible)g.scale.setScalar(1)});if(animateIndex>=0&&upgradeGroups[animateIndex]){const g=upgradeGroups[animateIndex];g.visible=true;g.scale.setScalar(.03);upgradeAnimating=animateIndex;upgradeStart=performance.now()}}
const stageCaptions=[['山門未啟','開始修復，迎接學子入院'],['燈火初明','修復山門後，庭院亮起燈火'],['石徑通幽','石徑鋪就，通往書院深處'],['藏書有閣','藏書閣添置經卷典籍'],['庭院新綠','庭園花木復甦，春意盎然'],['魁星高照','魁星樓落成，迎來新氣象'],['曲水流觴','曲水池完成，池畔景致漸成'],['聽雨清軒','聽雨軒落成，可坐看庭景'],['月門深院','圍牆與月門修築完成'],['竹影婆娑','竹林石燈相映，書院更幽雅'],['文昌興院','文昌殿落成，書院全面修復']];function updateAcademyCaption(){const stage=Math.min(state.built.length,stageCaptions.length-1),caption=document.querySelector('.scene-caption');if(caption){caption.querySelector('span').textContent=stageCaptions[stage][0];caption.querySelector('small').textContent=stageCaptions[stage][1]}}
syncUpgrades();syncFacilityGroups();let dragging=false,lastX=0;canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointermove',e=>{if(dragging){scene.rotation.y+=(e.clientX-lastX)*.008;lastX=e.clientX}});function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(canvas);resize();function animate(){requestAnimationFrame(animate);if(!dragging)scene.rotation.y+=.001;if(upgradeAnimating>=0){const g=upgradeGroups[upgradeAnimating],t=Math.min(1,(performance.now()-upgradeStart)/950),ease=1-Math.pow(1-t,3);g.scale.setScalar(.03+.97*ease);if(t>=1)upgradeAnimating=-1}if(facilityAnimating){const t=Math.min(1,(performance.now()-facilityAnimationStart)/1000),ease=1-Math.pow(1-t,3);facilityAnimating.scale.setScalar(.03+.97*ease);if(t>=1)facilityAnimating=null}if(facilityGroups.alchemy[0]?.visible)facilityGroups.alchemy[0].userData.liquid.material.emissiveIntensity=.35+Math.sin(performance.now()*.004)*.3;if(facilityGroups.alchemy[2]?.visible)facilityGroups.alchemy[2].userData.fire.intensity=1.2+Math.sin(performance.now()*.006)*.8;upgradeGroups[4]?.userData.star && (upgradeGroups[4].userData.star.rotation.y+=.012);if(upgradeGroups[5]?.visible)upgradeGroups[5].children[0].scale.y=.88+Math.sin(performance.now()*.003)*.16;renderer.render(scene,camera)}animate();render();
