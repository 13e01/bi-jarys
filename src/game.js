const $ = id => document.getElementById(id);
const cv = $('wheel'), c = cv.getContext('2d');
let rot=0,spinning=false,used=new Set(),selected=-1,ctx,beatTimer,countTimer,activeAudio,activeBufferSource,activeBufferGain,playingToken=0,volume=.35;
const colors=[['#75132c','#cb3354','#3f091d'],['#134163','#4c8db6','#0b2237'],['#124e42','#3b9f82','#062e27'],['#815b26','#c49b52','#3d2810'],['#342a89','#8481dd','#1a174d'],['#9e193b','#fa647d','#4d0f29'],['#087075','#39d4ce','#07464b'],['#264e83','#79a4ee','#132c50'],['#855019','#ebbf63','#432708'],['#6b2583','#c36fcd','#30183c'],['#08583f','#59bf85','#043a30'],['#9a2846','#e35b61','#57182b']];
function draw(){
 c.clearRect(0,0,1000,1000);c.save();c.translate(500,487);
 const circle=(r,fill,x=0,y=0)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()};
 const gradient=(stops,x0,y0,x1,y1)=>{let g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach(([p,col])=>g.addColorStop(p,col));return g};
 const metal=gradient([[0,'#fff9d6'],[.17,'#d4a450'],[.30,'#7f471a'],[.45,'#fce6a1'],[.60,'#916029'],[.72,'#f5d17f'],[1,'#6e3514']],-360,-470,360,470);
 const darkMetal=gradient([[0,'#f3d58a'],[.28,'#744016'],[.55,'#b88435'],[.78,'#442109'],[1,'#ac7131']],-200,-480,200,520);
 // Solid disk depth, highlighted rim, concentric bevels.
 for(let y=28;y>=4;y-=2)circle(469,darkMetal,0,y);
 circle(470,metal);circle(461,'#7d4b20');circle(456,metal);circle(447,'#201207');circle(438,'#0b1627');
 c.save();c.rotate(rot);
 const step = Math.PI * 2 / game.sectors.length;
 for(let i=0;i<game.sectors.length;i++){
   let a=i*step-Math.PI/2-step/2,b=a+step,mid=(a+b)/2;let col=game.random && used.has(i) && game.noRepeat?['#42495a','#68788b','#242b36']:colors[i%colors.length];
   let g=c.createRadialGradient(0,0,76,0,0,435);g.addColorStop(0,col[2]);g.addColorStop(.26,col[0]);g.addColorStop(.65,col[1]);g.addColorStop(.91,col[0]);g.addColorStop(1,col[2]);
   c.beginPath();c.moveTo(0,0);c.arc(0,0,435,a,b);c.closePath();c.fillStyle=g;c.fill();c.lineWidth=4;c.strokeStyle='#402710';c.stroke();
   c.beginPath();c.moveTo(110*Math.cos(a+.009),110*Math.sin(a+.009));c.lineTo(428*Math.cos(a+.004),428*Math.sin(a+.004));c.strokeStyle='#ffdf9cbb';c.lineWidth=3;c.stroke();
   const inset = Math.min(.014, step / 4);
   c.beginPath();c.arc(0,0,430,a+inset,b-inset);c.lineWidth=3;c.strokeStyle='#ffffff4d';c.stroke();
   c.save();c.rotate(mid);c.translate(272,0);if(Math.cos(mid)<-0.001)c.rotate(Math.PI);
   c.textAlign='center';c.textBaseline='middle';c.font='700 '+Math.min(45, step * 180)+'px "Award Display", Georgia,serif';c.fillStyle=game.random && used.has(i) && game.noRepeat?'#d2dae5':'#fff1cf';c.shadowColor='#08120fe0';c.shadowBlur=5;c.shadowOffsetY=3;c.lineJoin='round';
   let label=game.sectors[i].title,words=label.split(' ');const labelText=(str,x,y,w)=>{c.strokeStyle='#30210eaf';c.lineWidth=4.2;c.strokeText(str,x,y,w);c.shadowBlur=0;c.shadowOffsetY=0;c.strokeStyle=c.fillStyle;c.lineWidth=2.8;c.strokeText(str,x,y,w);c.fillText(str,x,y,w);c.shadowBlur=5;c.shadowOffsetY=3};if(words.length===2){labelText(words[0],0,-25,258);labelText(words[1],0,24,258)}else{labelText(label,0,1,274)}
   c.restore();
 }
 c.restore();
 // Fixed polished frame with embedded light bulbs.
 for(let i=0;i<48;i++){let a=i*Math.PI/24,x=Math.cos(a)*451,y=Math.sin(a)*451;circle(7.3,'#4a2c11',x,y);let bulb=c.createRadialGradient(x-1.7,y-2,0,x,y,6);bulb.addColorStop(0,'#ffffff');bulb.addColorStop(.27,'#fff6c9');bulb.addColorStop(.68,'#f7d386');bulb.addColorStop(1,'#956329');c.shadowColor='#ffce76';c.shadowBlur=8;circle(5.9,bulb,x,y);c.shadowBlur=0}
 // Raised gold medallion with a domed enamel center.
 circle(116,'#1b1010',0,7);circle(116,metal);circle(105,'#855124');circle(101,metal);
 let cap=c.createRadialGradient(-29,-33,8,0,0,95);cap.addColorStop(0,'#537494');cap.addColorStop(.5,'#173650');cap.addColorStop(1,'#081725');circle(92,cap);
 c.beginPath();c.arc(0,0,87,Math.PI*1.05,Math.PI*1.83);c.lineWidth=2;c.strokeStyle='#fdf4d5aa';c.stroke();
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffe0a0';c.font='700 23px "Award Display", Georgia,serif';c.fillText('ЖАҢА ЖЫЛ',0,-24);c.font='700 42px "Award Display", Arial';c.fillStyle='#fff5d0';c.shadowColor='#000';c.shadowOffsetY=3;c.fillText('2027',0,18);c.shadowOffsetY=0;c.restore()
}
function audioCtx(){try{ctx ||= new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx}catch(e){return null}}
function tone(f,d=.06,gain=.09,type='sine',end=f){let a=audioCtx();if(!a)return;let o=a.createOscillator(),v=a.createGain();o.type=type;o.frequency.setValueAtTime(f,a.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),a.currentTime+d);v.gain.setValueAtTime(gain*volume,a.currentTime);v.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);o.connect(v);v.connect(a.destination);o.start();o.stop(a.currentTime+d+.01)}
function stopAudio(){playingToken++;if(activeBufferSource){try{activeBufferSource.stop()}catch(e){}try{activeBufferSource.disconnect()}catch(e){}activeBufferSource=null}if(activeBufferGain){try{activeBufferGain.disconnect()}catch(e){}activeBufferGain=null}clearInterval(beatTimer);if(activeAudio){activeAudio.pause();activeAudio=null}}
function demo(i){let n=0;const bpm=game.sectors[i].bpm;function tick(){if(n%4===0||n%4===2)tone(125,.16,.65,'sine',40);if(n%4===1||n%4===3)tone(180,.07,.18,'triangle',72);tone(3400,.025,.09,'square',1200);if(n%2===0)tone([82,98,110,73][(Math.floor(n/8)+i)%4],.13,.16,'triangle');n++}tick();beatTimer=setInterval(tick,60000/bpm/2)}
// Prepare the selected track on the same user gesture as the wheel spin.
// While the wheel animates, decode the music and unlock a silent fallback player.
let preparedTrack=null;
function releasePreparation(p){
 if(!p)return;
 p.disposed=true;
 if(p.audio){try{p.audio.pause()}catch(e){} p.audio=null}
}
function prepareTrack(i){
 const track = game.sectors[i].audio;
 releasePreparation(preparedTrack);preparedTrack=null;
 if(!track)return;
 const p={i,track,buffer:null,audio:null,disposed:false};
 preparedTrack=p;
 const ac=audioCtx();
 if(ac&&typeof ac.decodeAudioData==='function'){
   p.decode=readAudioBytes(track).then(bytes=>ac.decodeAudioData(bytes)).then(buffer=>{if(!p.disposed)p.buffer=buffer;return buffer}).catch(()=>null);
 }
 try{
   const a=new Audio(track.src);p.audio=a;
   a.preload='auto';a.loop=true;a.volume=.85;a.muted=true;
   // Start silently in the original click/keyboard event; the round reveals the sound.
   Promise.resolve(a.play()).catch(()=>{});
 }catch(e){releasePreparation(p);p.disposed=false}
}
function startRound(i,manual=false){
 const track = game.sectors[i].audio;
 const prep=(!manual&&preparedTrack?.i===i&&preparedTrack.track===track)?preparedTrack:null;
 if(preparedTrack!==prep)releasePreparation(preparedTrack);preparedTrack=null;
 $('result').classList.remove('round-ended');stopAudio();clearInterval(countTimer);
 const t=game.duration,token=playingToken,btn=$('play'),note=$('audioNote');
 btn.textContent='МУЗЫКАНЫ ҚАЙТАЛАУ';$('clock').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');$('progressFill').style.width='100%';
 let timerStarted=false;
 function beginTimer(){if(token!==playingToken||timerStarted)return;timerStarted=true;const end=Date.now()+t*1000;
  function count(){let left=Math.max(0,Math.ceil((end-Date.now())/1000));$('clock').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');$('progressFill').style.width=(left/t*100)+'%';if(!left){clearInterval(countTimer);stopAudio();note.textContent='Уақыт аяқталды!';$('result').classList.add('round-ended')}}count();countTimer=setInterval(count,150);
 }
 function blocked(e){if(token!==playingToken)return;if(activeAudio){activeAudio.pause();activeAudio=null}btn.textContent='МУЗЫКАНЫ ҚОСУ';note.textContent=e?.name==='NotAllowedError'?'Браузер рұқсат сұрайды. «МУЗЫКАНЫ ҚОСУ» батырмасын басыңыз.':'Дыбыс қосылмады. «МУЗЫКАНЫ ҚОСУ» батырмасын басыңыз.'}
 function htmlAudio(p=null){
  if(token!==playingToken){releasePreparation(p);return}
  try{
   let a;
   if(p&&p.audio){a=p.audio;p.audio=null;releasePreparation(p)}
   else{releasePreparation(p);a=new Audio(track.src)}
   activeAudio=a;a.volume=.85;a.loop=true;a.preload='auto';
   const offset=()=>Math.min(track.start,Math.max(0,a.duration-.05));
   const seek=()=>{if(token===playingToken&&Number.isFinite(a.duration))try{a.currentTime=offset()}catch(e){}};
   let announced=false;
   const soundOn=()=>{if(token!==playingToken||announced)return;announced=true;a.muted=false;note.textContent='Музыка қосылды';beginTimer()};
   const seekReady=()=>{if(a.seeking){a.addEventListener('seeked',soundOn,{once:true});setTimeout(soundOn,250)}else soundOn()};
   if(Number.isFinite(a.duration))seek();
   else if(a.readyState<1)a.addEventListener('loadedmetadata',seek,{once:true});
   a.addEventListener('error',()=>blocked(a.error),{once:true});
   // The fallback has already been silently started by the user's spin click.
   // Unmute immediately after seeking back to the chosen start.
   Promise.resolve(a.play()).then(seekReady).catch(blocked);
  }catch(e){blocked(e)}
 }
 function bufferAudio(buffer,ac){
  if(token!==playingToken||!buffer||!ac||ac.state!=='running')return false;
  try{
   const source=ac.createBufferSource(),gain=ac.createGain();
   source.buffer=buffer;source.loop=buffer.duration<t+track.start;
   gain.gain.value=.85;source.connect(gain);gain.connect(ac.destination);
   source.start(0,Math.min(track.start,Math.max(0,buffer.duration-.05)));
   activeBufferSource=source;activeBufferGain=gain;
   releasePreparation(prep);note.textContent='Музыка қосылды';beginTimer();return true;
  }catch(e){return false}
 }
 if(!track){releasePreparation(prep);demo(i);note.textContent='Үлгі ырғақ • әнді баптаулардан қосуға болады ♫';beginTimer();return}
 note.textContent='Музыка жүктелуде…';
 if(manual){htmlAudio();return}
 const ac=audioCtx();
 // Normally decoding is already complete after the 5.4-second wheel animation.
 if(prep?.buffer&&bufferAudio(prep.buffer,ac))return;
 // Never wait for a decode at reveal if the unlocked media player is available.
 if(prep?.audio){htmlAudio(prep);return}
 // Fallback for an unavailable media element: try the in-flight decode.
 if(prep?.decode){prep.decode.then(buffer=>{if(token===playingToken&&!bufferAudio(buffer,ac))htmlAudio(prep)});return}
 htmlAudio(prep);

}

function reveal(i){selected=i;let theme=game.sectors[i].theme;let dancer=document.querySelector('.miniRam');dancer.dataset.motion=theme[0];setDanceFrames(i);$('result').style.setProperty('--genre-a',theme[1]);$('result').style.setProperty('--genre-b',theme[2]);used.add(i);draw();$('danceName').textContent=game.sectors[i].title;$('songName').textContent=game.sectors[i].audio?.title || 'Музыка әлі таңдалмаған';$('result').classList.add('show');fitResultTitle();if(typeof window.getComputedStyle==='function')requestAnimationFrame(fitResultTitle);$('confetti').replaceChildren();for(let k=0;k<65;k++){let el=document.createElement('i');el.style.left=Math.random()*100+'%';el.style.background=['#ffd37c','#fff5df','#75c9ff','#d62e48','#43d5bb'][k%4];el.style.setProperty('--dx',(Math.random()-.5)*40+'cqw');el.style.animationDelay=Math.random()*.7+'s';$('confetti').append(el)}tone(700,.16,.2,'sine',1100);startRound(i)}
function spin(){if(spinning||$('result').classList.contains('show')||$('settings').classList.contains('show'))return;audioCtx();const i=nextSector(), step=Math.PI*2/game.sectors.length;prepareTrack(i);let start=rot,full=Math.PI*2,target=(((-i*step)%full)+full)%full,delta=5*full+((target-(start%full)+full)%full);let begin=performance.now(),prev=-1;spinning=true;$('spin').disabled=true;$('reset').disabled=true;$('gear').disabled=true;function frame(now){let p=Math.min(1,(now-begin)/5400),e=1-Math.pow(1-p,3);rot=start+delta*e;let tick=Math.floor(rot/step);if(tick!==prev){tone(840,.035,.16,'triangle',440);prev=tick}draw();if(p<1)requestAnimationFrame(frame);else{rot=target;spinning=false;$('spin').disabled=false;$('reset').disabled=false;$('gear').disabled=false;reveal(i)}}requestAnimationFrame(frame)}
function fitResultTitle(){let title=$('danceName');if(!title||!$('result').classList.contains('show')||typeof window.getComputedStyle!=='function')return;title.style.fontSize='';let width=title.clientWidth;if(!width)return;let cs=window.getComputedStyle(title),size=parseFloat(cs.fontSize);if(!Number.isFinite(size))return;for(let k=0;k<5&&title.scrollWidth>width;k++){size=Math.max(12,size*(width/title.scrollWidth)*.98);title.style.fontSize=size+'px'}}
window.addEventListener?.('resize',fitResultTitle);document.fonts?.ready.then(fitResultTitle);
function back(){clearInterval(countTimer);stopAudio();$('result').classList.remove('show');$('confetti').replaceChildren()}
function nextSector() {
 if (!game.random) {
   const sector = game.sequence[sequenceIndex];
   sequenceIndex = (sequenceIndex + 1) % game.sequence.length;
   return sector;
 }
 let choices = game.sectors.map((_, i) => i).filter(i => !game.noRepeat || !used.has(i));
 if (!choices.length) {
   used.clear();
   choices = game.sectors.map((_, i) => i);
 }
 return choices[Math.floor(Math.random() * choices.length)];
}

function readAudioBytes(track) {
 if (track.src.startsWith('data:')) {
   const raw = atob(track.src.slice(track.src.indexOf(',') + 1));
   return Promise.resolve(Uint8Array.from(raw, char => char.charCodeAt(0)).buffer);
 }
 return fetch(track.src).then(response => response.arrayBuffer());
}

function showFrames(parent, sources, label) {
 parent.setAttribute('aria-label', label);
 parent.classList.toggle('custom-image', sources.length === 1);
 parent.replaceChildren(...sources.map(src => {
   const frame = document.createElement('div');
   frame.className = 'character-frame';
   frame.style.backgroundImage = 'url("' + src + '")';
   return frame;
 }));
}

function setDanceFrames(i) {
 const sector = game.sectors[i];
 showFrames(document.querySelector('.miniRam'), sector.frames, sector.title);
 $('result').style.setProperty('--cycle', Math.max(.65, 120 / sector.bpm) + 's');
}
function startSnow() {
 for(let i=0;i<42;i++){let el=document.createElement('i');el.style.left=Math.random()*100+'%';let s=.12+Math.random()*.22;el.style.width=el.style.height=s+'cqw';let d=8+Math.random()*13;el.style.animationDuration=d+'s';el.style.animationDelay=-Math.random()*d+'s';$('snow').append(el)}
}
