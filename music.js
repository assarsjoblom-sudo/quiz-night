/* Recordings from FreePD, marked CC0 1.0 in OpenAlarm Sources:
https://github.com/gretzke/open-alarm/blob/main/OpenAlarm/Resources/Ringtones/SOURCES.md
Wisdom in the Sun and Hear What They Say — Kevin MacLeod. Motions — Rafael Krux. */
window.quizMusic=(()=>{
  const names=['dawn_wisdominthesun','energetic_hearwhattheysay','dawn_motions'];
  const offsets=[0,0,0],cache=new Map();
  let context,voice,enabled=false,phase='',active=-1,ticket=0,level=0.25,failed=false,sv=true,paused=false;
  const panel=document.createElement('div'),button=document.createElement('button'),slider=document.createElement('input');
  panel.style.cssText='display:flex;align-items:center;justify-content:center;gap:8px;margin:6px auto;max-width:290px';
  button.style.cssText='cursor:pointer;border:1px solid #536385;border-radius:22px;background:#142039;color:#fff;font:700 13px system-ui;padding:7px 12px;width:auto;margin:0';
  slider.type='range';slider.min=0;slider.max=100;slider.value=25;
  slider.style.cssText='width:84px;min-width:0;padding:0;height:22px;margin:0;accent-color:#7dd3fc';
  panel.append(button,slider);
  function paint(){
    button.textContent=failed?(sv?'Ljudfel · försök igen':'Retry audio'):enabled?(sv?'🔊 Ljud på':'🔊 Sound on'):(sv?'🔇 Slå på ljud':'🔇 Enable sound');
    button.setAttribute('aria-pressed',String(enabled));slider.setAttribute('aria-label',sv?'Volym':'Volume');slider.hidden=!enabled;
  }
  function stop(){
    ++ticket;
    if(voice){
      const {src,gain,index,start,offset}=voice,t=context.currentTime;
      offsets[index]=(offset+t-start)%src.buffer.duration;
      gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(0,t,.055);src.stop(t+.32);voice=null;
    }
    active=-1;
  }
  function volume(){if(voice)voice.gain.gain.setTargetAtTime(level*[.68,.37,.75][active],context.currentTime,.12)}
  async function update(){
    const next=(!enabled||paused||!phase)?-1:phase==='lobby'?0:phase==='e'?2:['q','inter','wager'].includes(phase)?1:-1;
    if(next===active)return;
    stop();if(next<0)return;
    active=next;const id=ticket;
    try{
      if(!cache.has(next))cache.set(next,fetch(names[next]+'.m4a').then(r=>{if(!r.ok)throw Error('Missing audio');return r.arrayBuffer()}).then(b=>context.decodeAudioData(b)));
      const buffer=await cache.get(next);
      if(id!==ticket)return;
      const src=context.createBufferSource(),gain=context.createGain();
      src.buffer=buffer;src.loop=true;gain.gain.value=0;src.connect(gain);gain.connect(context.destination);
      const offset=offsets[next]%buffer.duration;
      voice={src,gain,index:next,start:context.currentTime,offset};src.start(0,offset);volume();
    }catch(e){cache.delete(next);if(ticket===id){stop();failed=true;enabled=false;paint()}}
  }
  function effects(){window.quizEffectLevel?.(enabled?level:0)}
  button.onclick=()=>{
    try{
      if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
      if(!enabled)context.resume().catch(()=>{failed=true;enabled=false;stop();paint();effects()});
      enabled=!enabled;failed=false;effects();paint();update();
    }catch(e){failed=true;enabled=false;paint()}
  };
  slider.oninput=()=>{level=Number(slider.value)/100;volume();effects()};
  window.addEventListener('pagehide',stop);
  return function(mode,isPaused,language,tv){
    sv=language==='sv';paused=isPaused;
    if(!mode){enabled=false;panel.remove();effects()}
    if(mode==='e'&&phase!=='e')offsets[2]=0;
    phase=mode;
    if(tv){
      if(!panel.isConnected){panel.style.cssText+=';position:fixed;bottom:4px;right:12px;z-index:101';document.body.append(panel)}
    }else{
      const mount=document.getElementById('hostMusic');
      if(mount&&!mount.contains(panel))mount.append(panel);
    }
    paint();update();
  };
})();
