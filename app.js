'use strict';
(() => {
const $=(q,root=document)=>root.querySelector(q), $$=(q,root=document)=>[...root.querySelectorAll(q)];
const book=$('#book'),mast=$('#mast'),reader=$('#reader'),note=$('#note'), cfg=window.SUGAR,letters=window.LETTER_CONFIG;
const pages=[['home','首页','house'],['profile','精灵档案','book-open-text'],['closet','甜心衣橱','dress'],['gallery','插画簿','images-square'],['tea','下午茶会','coffee']];
const memory=Object.create(null), media=matchMedia('(prefers-reduced-motion: reduce)');
function read(key,def){if(key in memory)return memory[key];try{return JSON.parse(localStorage.getItem('sugar-forest:'+key))??def}catch{return def}}
function save(key,val){memory[key]=val;try{localStorage.setItem('sugar-forest:'+key,JSON.stringify(val))}catch{}}
const reduced=()=>media.matches||!window.gsap, num=i=>String(i).padStart(2,'0'), cycle=(i,n)=>(i%n+n)%n;
const all=cfg.groups.flatMap(g=>g[1]), fav=new Set(read('fav',[]).filter(i=>all.includes(i)));
const icon=(n,cls='')=>`<svg aria-hidden="true" class="ico ${cls}" viewBox="0 0 256 256"><use href="#ph-${n}"></use></svg>`;
const local=path=>window.SUGAR_MEDIA?.[path]||path;
const sticker=(n,alt='')=>`<img draggable="false" src="${local('assets/'+n+(/^s\d+$/.test(n)?'.webp':'.svg'))}" alt="${alt}">`;
const source=(n,tier='display')=>local(tier==='thumb'?cfg.artRoots.thumb+n+'.webp':(n===93?cfg.artRoot+cfg.artFiles[93]:cfg.artRoots.display+n+'.webp'));
const art=(n,cls='',lazy=false,tier='display')=>`<img class="${cls}" draggable="false" src="${source(n,tier)}" alt="${cfg.titles[n]||'砂糖的插画'}" ${lazy?'loading="lazy"':''} decoding="async">`;
const coverArt=n=>`<picture><source media="(max-width:800px)" srcset="${source(n,'thumb')}"><img class="cover-art" draggable="false" src="${source(n,'display')}" alt="${cfg.titles[n]||'砂糖的插画'}" fetchpriority="high" decoding="async"></picture>`;
const ornament=(symbol='heart-fill')=>`<span class="ornament" aria-hidden="true"><i></i>${icon(symbol)}<i></i></span>`;
const title=(en,cn)=>`<div class="page-title"><div class="script">${en}</div><h1>${cn}</h1>${ornament()}</div>`;
const round=(name,label,attrs='')=>`<button class="round" type="button" title="${label}" aria-label="${label}" ${attrs}>${icon(name)}</button>`;
const navLink=(id,txt)=>`<a class="primary" href="#${id}">${txt}${icon('arrow-right')}</a>`;
let current='',cover=0,look=0,lookPic=0,group=-1,grid=read('grid','album'),dispose=null,intro,toastId,viewerList=[],viewerPos=0,muted=true,audio=null,filterAfterClose=false;
let bgm=null,musicWanted=true,musicNoticeShown=false;
function toast(txt){const w=$('#whisper');w.textContent=txt;w.classList.add('appear');clearTimeout(toastId);toastId=setTimeout(()=>w.classList.remove('appear'),2300)}
function burst(target,count=8){
  if(reduced()||!target)return;
  const b=target.getBoundingClientRect(); const layer=target.closest('dialog')||document.body;
  const pos=layer===document.body?{left:0,top:0}:layer.getBoundingClientRect();
  for(let i=0;i<count;i++){
    const p=document.createElement('span');p.className='spark';p.innerHTML=icon(i%3?'star-four-fill':'heart-fill');
    p.style.cssText=`left:${b.left+b.width*.5-pos.left}px;top:${b.top+b.height*.46-pos.top}px;color:${['#ee899b','#f4b958','#f49abb'][i%3]};position:${layer===document.body?'fixed':'absolute'}`;
    layer.append(p);const a=2*Math.PI*i/count,r=40+Math.random()*68;
    gsap.timeline({onComplete:()=>p.remove()}).fromTo(p,{scale:.1,autoAlpha:.2},{x:Math.cos(a)*r*.6,y:Math.sin(a)*r*.6-14,scale:1+Math.random()*.5,duration:.28,autoAlpha:1,rotation:i*27,ease:'power2.out'}).to(p,{x:Math.cos(a)*r,y:Math.sin(a)*r-27,scale:0,autoAlpha:0,duration:.46});
  }
}
function chime(n=0){
  if(muted||!audio)return;
  try{if(audio.state==='suspended')audio.resume();const t=audio.currentTime;
    [0,2,...(n===4?[4,5]:[])].forEach((j,k)=>{const osc=audio.createOscillator(),gain=audio.createGain(),start=t+.096*k;
      osc.frequency.value=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.51,1567.98,1760][j+n];
      gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.048,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+.65);osc.connect(gain).connect(audio.destination);osc.start(start);osc.stop(start+.7)});
  }catch{/* 声音不可用时保留其他互动。 */}
}
function swipe(el,fn){let start=null;el.addEventListener('touchstart',e=>{start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});el.addEventListener('touchend',e=>{if(!start||!e.changedTouches.length)return;const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];start=null;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.4)fn(dx>0?-1:1)},{passive:true});el.addEventListener('touchcancel',()=>start=null)}
function letter(reward=false){
  const prize=reward===true;
  note.innerHTML=`${round('x','合上信纸','data-dismiss')}<article class="letter"><div class="letterhead">${sticker(prize?'s78':'s73')}<span class="script">Dear friend,</span></div><div class="paper-lines">${prize?`<p>你把全部都吃完了！还在玩我的蝴蝶结，我全部都看见了！</p><p>小精灵本来想把那张糖纸收回来，但是那只蝴蝶好像很喜欢你耶。那就让它跟你回去吧！</p><p>下次再见！小精灵会给你关于幸福的魔法祝福！</p>`:`<p>你找到这封信啦。</p><p>我现在正在去糖果屋的小路上呀，故意每走几步就悄悄丢下一颗糖果，想要给你带路。然后突然想起来，我们的步子大小好像不太一样呀！</p><p>要是没看见糖也没有关系哦，会有戴着粉色蝴蝶结的小兔子给你指路。</p><p>我在桌边等你哦💗</p>`}</div><p class="sign">砂糖 <span class="script">Sugar</span></p>${prize?'<button class="textlink" data-dismiss>把信收好 '+icon('heart-fill')+'</button>':navLink('tea','去赴茶会')}</article>`;
  if(!note.open)note.showModal();if(!reduced())gsap.fromTo(note,{y:18,rotation:-2,opacity:.4},{y:0,opacity:1,rotation:0,duration:.42,ease:'power2.out',clearProps:'transform,opacity'});chime(2);
}
function closeMusicCard(){const c=$('#music-card');if(c&&!c.hidden){c.hidden=true;const b=$('#music');if(b)b.setAttribute('aria-expanded','false')}}
function syncMusic(){
  const playing=!!bgm&&!bgm.paused,b=$('#music'),t=$('#bgm-toggle');
  if(b){b.setAttribute('aria-pressed',String(playing));const credit=cfg.music?`${cfg.music.title} · 原作者：${cfg.music.author}`:'';b.title=`背景音乐${playing?'：播放中':'：点击查看'}${credit?' · '+credit:''}`;b.setAttribute('aria-label',b.title)}
  if(t)t.innerHTML=icon(playing?'pause-fill':'play-fill')+`<span>${playing?'暂停音乐':'播放音乐'}</span>`;
  document.body.classList.toggle('music-on',playing);
}
function tryMusic(showNotice=true){
  if(!bgm||!musicWanted||!bgm.paused)return;
  let p;try{p=bgm.play()}catch{return}
  if(p&&p.catch)p.catch(()=>{
    if(showNotice&&!musicNoticeShown){musicNoticeShown=true;setTimeout(()=>toast('轻点页面，背景音乐就会响起。'),650)}
  });
}
function initMusic(){
  const m=cfg.music||{},card=$('#music-card');if(!m.src||!card)return;
  bgm=document.createElement('audio');bgm.id='bgm';bgm.src=local(m.src);bgm.loop=true;bgm.preload='auto';
  bgm.volume=Math.min(1,Math.max(0,Number(read('bgm-volume',.55))||.55));
  bgm.addEventListener('play',syncMusic);bgm.addEventListener('pause',syncMusic);bgm.addEventListener('volumechange',syncMusic);document.body.appendChild(bgm);
  card.innerHTML=`<div class="music-head"><span class="tiny">BGM · 茶会</span>${round('x','收起音乐面板','id="music-close"')}</div><div class="music-disc" aria-hidden="true">${icon('music-notes')}</div><h2>${m.title}</h2><p class="music-by">原作者：${m.author}</p><div class="music-row"><button class="primary music-play" id="bgm-toggle">${icon('play-fill')}<span>播放音乐</span></button><label class="music-vol"><span>音量</span><input id="bgm-volume" type="range" min="0" max="1" step="0.01" value="${bgm.volume}" aria-label="背景音乐音量"></label></div><p class="music-note">默认打开自动播放；如果浏览器暂时没有允许，轻点页面任意处就会响起。</p>`;
  $('#music-close').onclick=closeMusicCard;
  $('#bgm-toggle').onclick=()=>{
    if(!bgm)return;
    if(bgm.paused){musicWanted=true;tryMusic()}else{musicWanted=false;bgm.pause()}
  };
  $('#bgm-volume').oninput=e=>{if(bgm)bgm.volume=Number(e.target.value);save('bgm-volume',Number(e.target.value))};
  $('#music').onclick=()=>{const open=card.hidden;card.hidden=!open;$('#music').setAttribute('aria-expanded',String(open))};
  const resume=()=>{if(musicWanted&&bgm.paused)tryMusic()};
  ['pointerdown','touchstart','keydown'].forEach(ev=>document.addEventListener(ev,resume,{capture:true,passive:true}));
  document.addEventListener('pointerdown',e=>{if(!card.hidden&&!e.target.closest('#music-card,#music'))closeMusicCard()},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMusicCard()});
  syncMusic();tryMusic();window.addEventListener('load',()=>{if(bgm.paused&&musicWanted)tryMusic(false)});
}
function chrome(){
  mast.innerHTML=`<div class="head-inner"><a href="#home" class="brand" aria-label="砂糖的糖果森林首页">${sticker('s73')}<span>Sugar<small>CANDY FOREST</small></span></a><nav aria-label="画册目录">${pages.map(([id,label,ic])=>`<a href="#${id}" data-route="${id}">${icon(ic)}<span>${label}</span></a>`).join('')}</nav><div class="utilities">${round('envelope','拆开来信','id="mail"')}${round('music-notes','背景音乐','id="music" aria-pressed="false" aria-expanded="false" aria-controls="music-card"')}${round('speaker-slash','开启互动音效','id="sound" aria-pressed="false"')}</div></div><div class="lace-edge"></div><div id="music-card" role="dialog" aria-label="背景音乐" hidden></div>`;
  $('#mail').onclick=()=>letter();
  $('#sound').onclick=e=>{const b=e.currentTarget;
    if(!audio){try{audio=new (window.AudioContext||window.webkitAudioContext)()}catch{toast('当前浏览器暂时不能播放提示音。');return}}
    muted=!muted;b.setAttribute('aria-pressed',!muted);b.innerHTML=icon(muted?'speaker-slash':'music-notes');b.title=muted?'开启互动音效':'关闭互动音效';b.setAttribute('aria-label',b.title);toast(muted?'互动音效已关闭。':'互动音效已开启。');chime(1)};
  initMusic();
}
function home(){
 const decorations=['star-four-fill','sparkle','heart-fill','star-four-fill','sparkle','heart','butterfly-fill','star-four-fill','star-four-fill'];
 book.innerHTML=`<section class="cover"><div class="folio"><div class="intro"><div class="overline"><i></i>${icon('star-four-fill')} CANDY FOREST ${icon('star-four-fill')}<i></i></div><div class="wordmark"><h1 aria-label="砂糖">${[...letters.text].map((c,i)=>`<button aria-label="轻点${c}字，看看藏着什么" class="glyph" data-letter="${i}"><span>${c}</span><img alt="" src="${local('assets/'+letters.imagesByPosition[i][0])}"></button>`).join('')}</h1><span class="autograph script">Sugar</span><button class="bow" title="解开蝴蝶结" aria-label="解开蝴蝶结" aria-pressed="false">${sticker('ribbon')}<i></i><i></i></button>${icon('sparkle-fill','glint')}</div><div class="cover-description"><p>来自童话世界的糖果森林，<br>一只守护孩子们纯真的糖果小精灵。</p><a class="primary" href="#profile">${icon('book-open')}认识砂糖${icon('arrow-right')}</a></div></div>
 <div class="portrait"><div class="cameo"><div class="crust"></div><div class="gingham"></div><button id="cover-open" aria-label="看大图">${coverArt(cfg.covers[cover])}</button><button id="hare" aria-label="摸摸小白兔">${sticker('s73')}</button><span class="floating-candy" aria-hidden="true"><i>${art(60,'',false,'thumb')}</i></span>${decorations.map((name,i)=>icon(name,'dust dust'+i)).join('')}<div class="cover-ctrl">${round('caret-left','上一张封面','id="prev-cover"')}<div class="dots"></div>${round('caret-right','下一张封面','id="next-cover"')}</div></div></div></div><div class="frill"></div></section>
 <section class="chapters wrap" aria-label="其他篇章">${[['closet','Dress Room','甜心衣橱',49],['gallery','Illustrations','插画簿',82],['tea','Tea Party','下午茶会',43]].map(([id,en,cn,n],i)=>`<a href="#${id}" class="chapter c${i}"><div>${art(n,'',true,'thumb')}</div><span><small>${en}</small><b>${cn}</b></span>${icon('arrow-up-right')}</a>`).join('')}</section>`;
 const name=$('.wordmark'),glyphs=$$('.glyph'),hist=[-1,-1];let stopTimer,idleTimer,focusIndex=-1,coverTween;
 function leave(){clearTimeout(stopTimer);focusIndex=-1;glyphs.forEach(g=>g.classList.remove('show','nudgeL','nudgeR'))}
 function play(i,delay=1050){
   leave();focusIndex=i;const variant=hist[i]<0?Math.floor(Math.random()*2):1-hist[i];hist[i]=variant;
   $('img',glyphs[i]).src=local('assets/'+letters.imagesByPosition[i][variant]);glyphs.forEach((g,j)=>g.classList.add(j===i?'show':j<i?'nudgeL':'nudgeR'));
   if(delay)stopTimer=setTimeout(leave,delay);
 }
 glyphs.forEach((g,i)=>{g.onpointerenter=e=>{if(e.pointerType==='mouse')play(i,0)};g.onpointerleave=e=>{if(e.pointerType==='mouse'&&focusIndex===i)leave()};g.onclick=()=>{play(i);burst(g,5);chime(i+1)}});
 idleTimer=setInterval(()=>{if(!document.hidden&&!reader.open&&!note.open&&!reduced()&&focusIndex===-1&&name.getBoundingClientRect().bottom>0)play(Math.random()<.5?0:1,920)},10800);
 const bow=$('.bow');bow.onclick=()=>{const open=bow.classList.toggle('untied');bow.setAttribute('aria-pressed',open);bow.title=open?'系好蝴蝶结':'解开蝴蝶结';bow.setAttribute('aria-label',bow.title);burst(bow,5);chime(open?1:3)};
 const updateDots=()=>{$('.dots').innerHTML=cfg.covers.map((n,i)=>`<button aria-label="封面 ${i+1}" aria-pressed="${i===cover}" data-slide="${i}">${i===cover?icon('heart-fill'):'<i></i>'}</button>`).join('')};
 const change=n=>{cover=cycle(n,cfg.covers.length);const el=$('#cover-open');if(coverTween)coverTween.kill();el.innerHTML=coverArt(cfg.covers[cover]);if(!reduced())coverTween=gsap.from(el.querySelector('img'),{y:10,scale:.97,opacity:.32,duration:.44,ease:'power2.out',clearProps:'transform,opacity'});updateDots();chime(cover)};
 $('#prev-cover').onclick=()=>change(cover-1);$('#next-cover').onclick=()=>change(cover+1);$('.dots').onclick=e=>{const b=e.target.closest('button');if(b)change(+b.dataset.slide)};
 updateDots();swipe($('#cover-open'),d=>change(cover+d));$('#cover-open').onclick=()=>openViewer(cfg.covers,cover);
 let taps=0;$('#hare').onclick=e=>{const b=e.currentTarget;burst(b,6);chime(taps%4);toast(['兔子把一颗草莓糖塞进了你手心。','「嘘，糖糖在写信呢。」','「点一下砂糖的名字试试呀。」'][taps++%3]);if(!reduced())gsap.fromTo($('img',b),{y:0},{y:-14,yoyo:true,repeat:1,duration:.23,ease:'power1.out',overwrite:true})};
 return ()=>{clearTimeout(stopTimer);clearInterval(idleTimer);coverTween?.kill()};
}
function profile(){
 const data=[['称呼','砂糖 / 糖糖'],['生日','12 月 12 日'],['性别','女'],['年龄','未知'],['精灵身高','3 cm'],['人类身高','140 cm']];
 book.innerHTML=`${title('Profile','精灵档案')}<section class="file wrap"><div class="file-left"><div class="photocard"><button aria-label="放大画像" id="profile-art">${art(4)}</button><div><span class="script">Sugar</span>${icon('heart-fill')} 12.12</div></div><button class="tiny-fairy" aria-label="切换精灵和人类的画像">${art(93,'',false,'thumb')}<span>${icon('arrows-clockwise')} 换个形态</span></button></div>
 <div class="bio"><div class="tiny">CANDY FOREST　/　FAIRY</div><h2>砂糖 <span class="script">Sugar</span></h2><p>砂糖住在童话世界的糖果森林，偶尔到人类世界走一走。她的工作，是守护孩子们的纯真。</p><dl>${data.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p>初次见面时她有点胆小，混熟了就很开朗。喜欢看书、写故事，陪小动物玩，也很会安慰人。好奇心强，有时会一个人胡思乱想。</p><div class="sugar-tip">${sticker('s58')}<div><b>随身要带一颗糖</b><p>她自己也是一块糖，遇冷会变硬，遇热会变软，太热了还会融化。</p></div></div></div></section>
 <section class="likes wrap"><div><span class="script">Favorites</span><h2>喜欢的事</h2><p>粉色、白色，还有带着层层花边的小裙子。甜品配草莓奶茶或可可都好，抹茶和苦味就留给别人吧。</p><p>她不太擅长运动，也有点怕蟑螂。要是她悄悄躲到你身后，先帮她看看地上。</p>${navLink('closet','看看她的衣橱')}</div><button aria-label="放大砂糖的随身小物" id="things">${art(60,'',true)}</button></section>`;
 let mode=0;const pair=[4,87];$('#profile-art').onclick=()=>openViewer(pair,mode);$('.tiny-fairy').onclick=e=>{mode=1-mode;$('#profile-art').innerHTML=art(pair[mode]);e.currentTarget.innerHTML=(mode?sticker('s51'):art(93,'',false,'thumb'))+`<span>${icon('arrows-clockwise')} ${mode?'变回人类':'换个形态'}</span>`;burst(e.currentTarget,7);chime(mode+1);if(!reduced())gsap.from($('#profile-art img'),{scale:.91,opacity:.15,duration:.45,ease:'power2.out'})};
 $('#things').onclick=()=>openViewer([60,72,73],0);
}
function closet(){
 book.innerHTML=`${title('Dress Room','甜心衣橱')}<section class="wrap wardrobe"><div class="filters looks">${cfg.looks.map((l,i)=>`<button data-look="${i}">${l.name}</button>`).join('')}</div><div class="spread"><div class="paper-frame"><button id="outfit"></button><div class="flip">${round('caret-left','上一张搭配图','id="look-prev"')}<small></small>${round('caret-right','下一张搭配图','id="look-next"')}</div></div><section class="annotations"></section></div></section>`;
 function selectPhoto(i){const l=cfg.looks[look];lookPic=cycle(i,l.imgs.length);const n=l.imgs[lookPic];$('#outfit').innerHTML=art(n)+icon('magnifying-glass-plus');$('.flip small').textContent=`${num(lookPic+1)} / ${num(l.imgs.length)}`;$$('.samples button').forEach((b,j)=>b.setAttribute('aria-pressed',j===lookPic));$('.photo-label').textContent=cfg.titles[n];if(!reduced())gsap.from($('#outfit img'),{autoAlpha:.2,x:7,duration:.33,clearProps:'transform,visibility,opacity'})}
 function selectLook(i,idx=0){look=i;const l=cfg.looks[i];$$('[data-look]').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));$('.annotations').innerHTML=`<span class="tiny">LOOK ${num(i+1)}　/　${l.en}</span><h2>${l.name}</h2><div class="swatches" aria-label="配色">${l.colors.map(c=>`<i title="${c}" style="background:${c}"></i>`).join('')}</div><p>${l.note}</p><div class="tags">${l.tags.map(t=>`<span>${icon('star-four-fill')}${t}</span>`).join('')}</div><div class="samples">${l.imgs.map((n,j)=>`<button data-sample="${j}" title="${cfg.titles[n]}">${art(n,'',false,'thumb')}</button>`).join('')}</div><div class="photo-label" aria-live="polite"></div>`;selectPhoto(idx)}
 $('.looks').onclick=e=>{const b=e.target.closest('button');if(b){selectLook(+b.dataset.look);chime(1)}};
 $('.annotations').onclick=e=>{const b=e.target.closest('[data-sample]');if(b)selectPhoto(+b.dataset.sample)};
 $('#outfit').onclick=()=>openViewer(cfg.looks[look].imgs,lookPic);$('#look-next').onclick=()=>selectPhoto(lookPic+1);$('#look-prev').onclick=()=>selectPhoto(lookPic-1);swipe($('#outfit'),d=>selectPhoto(lookPic+d));selectLook(look,lookPic);
}
const favoritesGroup=cfg.groups.length;
function selected(){return group===-1?all:group===favoritesGroup?[...fav].reverse():cfg.groups[group][1]}
function heartButton(n){const yes=fav.has(n);return round(yes?'heart-fill':'heart',yes?'移出收藏':'加入收藏',`data-love="${n}" aria-pressed="${yes}"`)}
function love(n,target){const yes=!fav.has(n);yes?fav.add(n):fav.delete(n);save('fav',[...fav]);$$(`[data-love="${n}"]`).forEach(b=>{b.setAttribute('aria-pressed',yes);b.setAttribute('aria-label',b.title=yes?'移出收藏':'加入收藏');b.innerHTML=icon(yes?'heart-fill':'heart')});if(yes){burst(target);chime(2)}if(current==='gallery'){$('#fav-count').textContent=fav.size;if(group===favoritesGroup){if(reader.open)filterAfterClose=true;else renderWall()}}}
function renderWall(){const list=selected(),wall=$('#wall');wall.className=grid;$$('[data-group]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.group===group));$$('[data-grid]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.grid===grid));$('#frames').textContent=`${num(list.length)} 张`;
 wall.innerHTML=list.length?list.map((n,j)=>`<figure class="tile"><button class="art-open" data-index="${j}">${art(n,'',j>5,'thumb')}${n===93?'<small>GIF</small>':''}</button><figcaption><span>${cfg.titles[n]}</span>${heartButton(n)}</figcaption></figure>`).join(''):`<div class="empty">${sticker('s78')}<p>点一下画作旁边的爱心，就能把它藏在这里。</p><button class="textlink" data-group="-1">翻一翻插画簿 ${icon('arrow-right')}</button></div>`;
}
function gallery(){
 book.innerHTML=`${title('Illustrations','插画簿')}<section class="gallery wrap"><div class="filters gallery-filters"><button data-group="-1">全部</button>${cfg.groups.map(([t],i)=>`<button data-group="${i}">${t}</button>`).join('')}<button data-group="${favoritesGroup}">${icon('heart-fill')} 收藏 <small id="fav-count">${fav.size}</small></button></div><div class="layouts"><small id="frames"></small><i></i>${round('images-square','手账排版','data-grid="album"')}${round('grid-four','方格排版','data-grid="grid"')}${round('columns','瀑布流','data-grid="masonry"')}</div><div id="wall"></div></section>`;
 $('.gallery').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('group'in d){group=+d.group;renderWall();chime(1)}else if(d.grid){grid=d.grid;save('grid',grid);renderWall()}else if('index'in d)openViewer(selected(),+d.index);else if(d.love)love(+d.love,b)};renderWall();
}
function openViewer(list,idx){viewerList=[...list];viewerPos=idx;reader.innerHTML=`<div class="view-head"><span id="pic-number"></span><span id="view-love"></span>${round('magnifying-glass-plus','放大或还原','id="zoom" aria-pressed="false"')}${round('x','关闭大图','data-dismiss')}</div><div id="lightbox"></div><div class="view-foot">${round('caret-left','上一张','id="photo-prev"')}<span id="pic-name" aria-live="polite"></span>${round('caret-right','下一张','id="photo-next"')}</div>`;reader.showModal();loadPic(0);swipe($('#lightbox'),d=>{if(!reader.classList.contains('zoomed'))loadPic(d)})}
function setZoom(on=false){reader.classList.toggle('zoomed',on);const z=$('#zoom');z.setAttribute('aria-pressed',on);z.innerHTML=icon(on?'minus':'magnifying-glass-plus');const box=$('#lightbox');box.scrollTop=0;box.scrollLeft=on?(box.scrollWidth-box.clientWidth)/2:0}
function loadPic(d){viewerPos=cycle(viewerPos+d,viewerList.length);const n=viewerList[viewerPos];$('#pic-number').textContent=num(viewerPos+1)+'  /  '+num(viewerList.length);$('#pic-name').textContent=cfg.titles[n];$('#lightbox').innerHTML=art(n);$('#view-love').innerHTML=all.includes(n)?heartButton(n):'';setZoom();if(!reduced())gsap.from($('#lightbox img'),{opacity:.3,duration:.28})}
reader.onclick=e=>{const b=e.target.closest('button');if(b?.dataset.love)love(+b.dataset.love,b);else if(b?.id==='photo-prev')loadPic(-1);else if(b?.id==='photo-next')loadPic(1);else if(b?.id==='zoom'||e.target.matches('#lightbox img'))setZoom(!reader.classList.contains('zoomed'));else if(e.target===reader||b?.hasAttribute('data-dismiss'))reader.close()};
reader.onclose=()=>{reader.classList.remove('zoomed');reader.innerHTML='';if(filterAfterClose&&current==='gallery')renderWall();filterAfterClose=false};
reader.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)&&!reader.classList.contains('zoomed')){e.preventDefault();loadPic(e.key==='ArrowLeft'?-1:1)}};
note.onclick=e=>{if(e.target===note||e.target.closest('[data-dismiss],a'))note.close()};
function render(){
 const page=pages.find(([id])=>id===location.hash.slice(1))||pages[0];if(dispose)dispose();dispose=null;intro?.kill();if(reader.open)reader.close();if(note.open)note.close();closeMusicCard();
 current=page[0];document.body.dataset.page=current;document.title=(current==='home'?'砂糖的糖果森林':page[1]+' · 砂糖')+' ♡ Sugar';
 $$('nav a').forEach((a,i)=>{const selected=a.dataset.route===current;if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');a.querySelector('use').setAttribute('href','#ph-'+pages[i][2]+(selected?'-fill':''))});
 $('#whisper').classList.remove('appear');window.scrollTo(0,0);book.replaceChildren();
 if(current==='tea')dispose=window.teaParty(book,{icon,sticker,art,title,burst,toast,chime,letter,read,save,reduced,swipe});else dispose=({home,profile,closet,gallery})[current]();
 if(!reduced()){
  intro=gsap.timeline({defaults:{duration:.5,ease:'power2.out',clearProps:'transform,opacity,visibility'}});
  if(current==='home')intro.from('.cameo',{opacity:.38,y:9,scale:.98},0).from('.intro>*',{y:13,opacity:.25,stagger:.065},0).from('.chapter',{opacity:.3,y:10,stagger:.055},.16);
  else intro.from(book.children,{y:10,opacity:.32,stagger:.075});
 }
}
chrome();if('scrollRestoration' in history)history.scrollRestoration='manual';window.addEventListener('hashchange',render);document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash)window.scrollTo({top:0,behavior:reduced()?'instant':'smooth'})});render();
})();
