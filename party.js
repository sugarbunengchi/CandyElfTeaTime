/* 茶会：所有动作均可轻点或键盘操作，茶壶也可以拖动。 */
window.teaParty=function teaParty(root,{icon,sticker,art,title,burst,toast,chime,letter,read,save,reduced,swipe}){
  const tasks=[['teapot','草莓奶茶'],['shortcake','草莓蛋糕'],['candy','糖纸蝴蝶'],['ribbon','缎带结']];
  const labels=[['把小茶壶拖到杯子上，也可以轻点茶壶。','牛奶和草莓酱拌匀啦，点茶杯喝一口。','刚好一小杯，连杯底的草莓也喝到了。'],['轻点餐刀，把蛋糕切成三块。','用小叉子尝尝最尖的那一块。','第二口，夹着一层草莓奶油。','最后一口，草莓留给你。','只剩一点点蛋糕屑了。'],['点一点糖果，慢慢拆开两边的糖纸。','再点一下，吃掉这颗草莓糖。','糖纸还在呀，点一下把它折起来。','一只糖纸蝴蝶，轻轻碰它就会飞。'],['轻点蝴蝶结，把两边的缎带解开。','拉好两边的丝带，点一下重新系好。','系好啦。还可以再解开一次。']];
  const commands=[['倒一杯奶茶','喝一口','再倒一杯'],['切开蛋糕','吃第一口','吃第二口','吃最后一口','再来一块'],['拆开糖纸','吃掉草莓糖','折成蝴蝶','再拆一颗'],['解开蝴蝶结','重新系好','再解一次']];
  const collected=new Set((read('stamps',[])||[]).filter(n=>Number.isInteger(n)&&n>=0&&n<4));
  const progress=[0,0,0,0];let tab=0, held=false, busy=false, drag=null, tl=null, active=true, ignoreUntil=0;
  root.innerHTML=`${title('Tea Party','下午茶会')}<div class="tea wrap"><section class="tabletop"><div class="awning"></div><div class="tablecloth"></div><div class="host">${sticker('s29','砂糖和她的小蛋糕')}<span>给你留了最甜的那颗。</span></div><div class="tea-stage"></div><div class="menu-tabs" aria-label="茶会游戏">${tasks.map(([file,name],i)=>`<button type="button" data-game="${i}">${sticker(file)}<span>${name}</span></button>`).join('')}</div></section><section class="recipe"><div class="tiny" id="course"></div><h2 id="flavor"></h2><p aria-live="polite" id="recipe-help"></p><div class="tea-actions"><button class="primary" id="taste"></button><button class="round" id="reset" aria-label="重玩这一项" title="重玩这一项">${icon('arrows-clockwise')}</button></div><div class="stampcard"><div><b>茶会印章</b><small id="score"></small></div><div id="stamps"></div><button id="surprise" class="textlink"></button></div></section></div>`;
  const find=s=>root.querySelector(s), stage=find('.tea-stage');
  const draw=()=>{
    if(!active)return;
    const step=progress[tab];const finished=step===labels[tab].length-1;
    root.querySelectorAll('[data-game]').forEach((b,i)=>b.setAttribute('aria-pressed',i===tab));
    find('#course').textContent=`Nº 0${tab+1}  /  ${['Strawberry Tea','Shortcake','Candy Butterfly','Satin Ribbon'][tab]}`;
    find('#flavor').textContent=tasks[tab][1];find('#recipe-help').textContent=labels[tab][step];
    find('#taste').innerHTML=commands[tab][step]+icon('arrow-right');
    find('#score').textContent=collected.size+' / 4';
    find('#stamps').innerHTML=tasks.map(([k,t],i)=>`<button class="stamp ${collected.has(i)?'inked':''}" data-stamp="${i}" aria-label="${t}${collected.has(i)?'已收集':'未收集'}">${collected.has(i)?sticker(k):icon('heart')}</button>`).join('');
    find('#surprise').innerHTML=collected.size===4?`${icon('envelope-open')} 拆开砂糖的回信`:'集齐四枚印章，收一封回信。';find('#surprise').disabled=collected.size!==4;
    stage.dataset.course=tab;stage.dataset.step=step;
    const but=(cls,name,content)=>`<button type="button" class="prop ${cls}" data-item="${cls}" aria-label="${name}">${content}</button>`;
    const plate='<div class="saucer"></div>';
    if(tab===0)stage.innerHTML=`${but('cup',step===1?'喝一口奶茶':'茶杯',sticker(step===1?'hot-beverage':'teacup-without-handle')+'<i class="vapor"></i>')}${but('pot','倒一杯奶茶',sticker('teapot'))}<i class="pour"></i>`;
    if(tab===1)stage.innerHTML=plate+but('dessert',commands[tab][step],['tip','middle','end'].map((cls,i)=>`<span class="piece ${cls} ${step>=2+i?'gone':''}">${sticker('shortcake')}</span>`).join('')+(finished?'<span class="crumbs">· ˚ . ˙</span>':''))+but('fork','叉子',sticker('fork-and-knife'))+but('knife','餐刀',sticker('fork-and-knife'));
    if(tab===2)stage.innerHTML=but('sweet',commands[tab][step],`<span class="wrapper">${sticker('candy')}</span><span class="bonbon"></span><span class="paper"></span><span class="folded">${icon('butterfly-fill')}</span>`);
    if(tab===3)stage.innerHTML=but('knot',commands[tab][step],`<span class="strand strand-l"></span><span class="strand strand-r"></span><span class="loops">${sticker('ribbon')}</span>`);
    setBusy(false);
  };
  function setBusy(v){busy=v;find('#taste').disabled=v;stage.setAttribute('aria-busy',v)}
  function stop(){if(tl)tl.kill();tl=null;setBusy(false);drag=null;held=false;ignoreUntil=0}
  function switchTab(i){stop();tab=i;draw();chime(2);if(!reduced())gsap.from(stage,{scale:.9,autoAlpha:.15,duration:.35,ease:'back.out(1.3)',overwrite:true,clearProps:'transform,opacity,visibility'})}
  function advance(){
    if(!active)return;
    const step=++progress[tab];
    if(step===labels[tab].length-1){
      const fresh=!collected.has(tab);collected.add(tab);save('stamps',[...collected]);
      burst(stage,14);chime(4);if(fresh)toast(collected.size===4?'集齐啦，砂糖给你写了一封信。':`盖上了第 ${collected.size} 枚茶会印章。`);
    }else chime(step);
    draw();
  }
  function doAction(){
    if(busy||held||!active)return;
    const step=progress[tab];
    if(step===labels[tab].length-1){progress[tab]=tab===3?1:0;draw();chime(1);return}
    if(reduced()){advance();return}
    setBusy(true);tl=gsap.timeline({defaults:{duration:.32,ease:'power2.inOut'},onComplete:advance});
    if(tab===0&&step===0){
      const pot=find('.pot'),drop=find('.pour'),cup=find('.cup');
      tl.to(pot,{x:0,y:0,xPercent:-76,yPercent:-45,rotation:-38,duration:.43})
        .fromTo(drop,{autoAlpha:0,scaleY:0},{autoAlpha:1,scaleY:1,duration:.2},'-=.08')
        .to(cup,{scale:1.05,duration:.3}).to(drop,{autoAlpha:0,scaleY:0,duration:.16})
        .to(pot,{xPercent:0,yPercent:0,rotation:0,duration:.36},'<');
    }else if(tab===0){tl.to(find('.cup'),{yPercent:-55,rotation:-16,scale:1.09}).to(find('.cup'),{yPercent:0,rotation:0,scale:1})}
    else if(tab===1&&step===0){
      tl.to(find('.knife'),{xPercent:-100,yPercent:-50,rotation:35}).to(find('.knife'),{yPercent:0,duration:.25}).to(find('.tip'),{xPercent:-7},'<').to(find('.end'),{xPercent:7},'<').to(find('.knife'),{xPercent:0,yPercent:0,rotation:0},'<');
    }else if(tab===1){const fork=find('.fork'),piece=stage.querySelectorAll('.piece')[step-1];
      tl.to(fork,{xPercent:57+step*38,yPercent:-15,rotation:126}).to(piece,{scale:.85,yPercent:-8},'<').to(fork,{yPercent:-86,rotation:98,autoAlpha:0}).to(piece,{yPercent:-68,autoAlpha:0,scale:.4},'<');
    }else if(tab===2&&step===0){
      tl.to(find('.wrapper'),{rotation:-40,scaleX:1.45,scaleY:.66}).to(find('.wrapper'),{autoAlpha:0,scaleY:.15,duration:.24}).to(find('.bonbon'),{autoAlpha:1,scale:1,ease:'back.out(2)'},'<').to(find('.paper'),{autoAlpha:1,scale:1},'<');
    }else if(tab===2&&step===1){tl.to(find('.bonbon'),{yPercent:-80,scale:.1,autoAlpha:0})}
    else if(tab===2){tl.to(find('.paper'),{rotation:135,scaleX:.1,autoAlpha:0}).fromTo(find('.folded'),{scaleX:.05,autoAlpha:0},{scaleX:1,autoAlpha:1,ease:'back.out(2)',duration:.48},'<.15')}
    else if(tab===3&&step===0){tl.to(find('.loops'),{scaleX:1.22,scaleY:.38}).to(find('.loops'),{scaleX:.1,autoAlpha:0,duration:.2}).to(stage.querySelectorAll('.strand'),{scaleX:1,autoAlpha:1},'<')}
    else if(tab===3){tl.to(stage.querySelectorAll('.strand'),{scaleX:.2,autoAlpha:0}).fromTo(find('.loops'),{scale:.2,autoAlpha:0},{scale:1,autoAlpha:1,ease:'back.out(2)',duration:.43},'<.15')}
  }
  stage.addEventListener('pointerdown',e=>{
    const pot=e.target.closest('.pot');if(!pot||tab!==0||progress[0]===1||busy||!e.isPrimary||e.button!==0)return;
    gsap.killTweensOf(pot);gsap.set(pot,{x:0,y:0});pot.setPointerCapture(e.pointerId);const b=pot.getBoundingClientRect();
    held=true;drag={pot,id:e.pointerId,x:e.clientX,y:e.clientY,b,dx:0,dy:0};
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const {pot,b,x,y}=drag,zone=stage.getBoundingClientRect();
    drag.dx=Math.max(zone.left-b.left,Math.min(zone.right-b.right,e.clientX-x));
    drag.dy=Math.max(zone.top-b.top,Math.min(zone.bottom-b.bottom,e.clientY-y));
    gsap.set(pot,{x:drag.dx,y:drag.dy});
    stage.classList.toggle('hover-cup',drag.dx<-zone.width*.17);
  });
  function drop(e){
    if(!drag||e.pointerId!==drag.id)return;
    const {pot,dx,dy}=drag,hit=stage.classList.contains('hover-cup');drag=null;held=false;stage.classList.remove('hover-cup');
    if(e.type==='pointerup'&&Math.hypot(dx,dy)<5)return;
    ignoreUntil=Date.now()+400;
    if(hit&&e.type==='pointerup'){if(progress[0]===2)progress[0]=0;doAction()}
    else gsap.to(pot,{x:0,y:0,duration:reduced()?0:.24});
  }
  stage.addEventListener('pointerup',drop);stage.addEventListener('pointercancel',drop);
  function click(e){
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.game!==undefined||b.dataset.stamp!==undefined){switchTab(Number(b.dataset.game??b.dataset.stamp));return}
    if(b.id==='reset'){stop();progress[tab]=0;draw();chime(0);return}
    if(b.id==='surprise'&&collected.size===4){letter(true);return}
    if(b.id==='taste'){doAction();return}
    if(!b.dataset.item||busy||Date.now()<ignoreUntil)return;
    if(b.dataset.item==='sweet'&&progress[2]===3){burst(b,8);chime(2);if(!reduced())gsap.timeline().to(b,{y:-46,x:22,rotation:18,duration:.45}).to(b,{y:0,x:0,rotation:0,duration:.6});return}
    if(tab===1&&((progress[1]===0&&b.dataset.item==='fork')||(progress[1]>0&&progress[1]<4&&b.dataset.item==='knife'))){toast(labels[1][progress[1]]);return}
    doAction();
  }
  root.addEventListener('click',click);draw();
  return ()=>{active=false;stop();root.removeEventListener('click',click)};
};
