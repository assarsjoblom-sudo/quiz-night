/* Recordings from FreePD, marked CC0 1.0 in OpenAlarm Sources:
https://github.com/gretzke/open-alarm/blob/main/OpenAlarm/Resources/Ringtones/SOURCES.md
Wisdom in the Sun and Hear What They Say — Kevin MacLeod. Motions — Rafael Krux. */
window.quizMusic=(()=>{
  const names=['dawn_wisdominthesun',null,'dawn_motions'];
  const offsets=[0,0,0],cache=new Map();
  let context,voice,enabled=false,phase='',active=-1,ticket=0,level=0.18,failed=false,sv=true,paused=false;
  const panel=document.createElement('div'),button=document.createElement('button'),slider=document.createElement('input');
  panel.style.cssText='display:flex;align-items:center;justify-content:center;gap:8px;margin:6px auto;max-width:360px';
  button.style.cssText='cursor:pointer;border:1px solid #536385;border-radius:22px;background:#142039;color:#fff;font:700 13px system-ui;padding:7px 12px;width:auto;margin:0';
  slider.type='range';slider.min=0;slider.max=100;slider.value=18;
  slider.style.cssText='width:84px;min-width:0;padding:0;height:22px;margin:0;accent-color:#7dd3fc';
  const songs=document.createElement('button');
  songs.style.cssText=button.style.cssText;
  let withMusic=false,limit;
  panel.append(button,songs,slider);
  panel.style.flexWrap='wrap';
  songs.onclick=()=>{withMusic=!withMusic;paint();update()};
  function paint(){
    button.textContent=failed?(sv?'Ljudfel · försök igen':'Retry audio'):enabled?(sv?'🔊 Ljud på':'🔊 Sound on'):(sv?'🔇 Slå på ljud':'🔇 Enable sound');
    songs.hidden=!enabled;songs.textContent=(sv?'Musik ':'Music ')+(withMusic?(sv?'på':'on'):(sv?'av':'off'));songs.setAttribute('aria-pressed',String(withMusic));
    button.setAttribute('aria-pressed',String(enabled));slider.setAttribute('aria-label',sv?'Volym':'Volume');slider.hidden=!enabled;
  }
  function stop(){
    ++ticket;clearTimeout(limit);
    if(voice){
      const {src,gain,index,start,offset}=voice,t=context.currentTime;
      offsets[index]=(offset+t-start)%src.buffer.duration;
      gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(0,t,.055);src.stop(t+.32);voice=null;
    }
    active=-1;
  }
  function volume(){if(voice)voice.gain.gain.setTargetAtTime(level*[.68,.37,.75][active],context.currentTime,.12)}
  async function update(){
    const next=(!enabled||!withMusic||paused||!phase)?-1:phase==='lobby'?0:phase==='e'?2:-1;
    if(next===active)return;
    stop();if(next<0)return;
    active=next;const id=ticket;
    try{
      if(!cache.has(next))cache.set(next,fetch(names[next]+'.m4a').then(r=>{if(!r.ok)throw Error('Missing audio');return r.arrayBuffer()}).then(b=>context.decodeAudioData(b)));
      const buffer=await cache.get(next);
      if(id!==ticket)return;
      const src=context.createBufferSource(),gain=context.createGain();
      src.buffer=buffer;src.loop=false;gain.gain.value=0;src.connect(gain);gain.connect(context.destination);
      const offset=offsets[next]%buffer.duration;
      voice={src,gain,index:next,start:context.currentTime,offset};src.start(0,offset);volume();limit=setTimeout(()=>{if(ticket===id){stop();active=next}},next===0?18000:11000);
    }catch(e){cache.delete(next);if(ticket===id){stop();failed=true;enabled=false;paint()}}
  }
  function cue(final){
    if(!context||context.state!=='running')return;
    const o=context.createOscillator(),gain=context.createGain(),t=context.currentTime;
    o.frequency.value=final?660:510;gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime(.21*level,t+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.32);
    o.connect(gain);gain.connect(context.destination);o.start();o.stop(t+.34);
  }
  let tickTimer=null,deadline=0,lastTick=0,questionId='';
  function tick(){
    if(!enabled||paused||phase!=='q'||!context||context.state!=='running')return;
    const left=Math.ceil((deadline-Date.now())/1000);
    if(left<1||left>5||left===lastTick||!level)return;
    lastTick=left;
    const t=context.currentTime,gain=context.createGain(),o=context.createOscillator();
    o.type='triangle';o.frequency.setValueAtTime(left%2?1090:910,t);
    o.frequency.exponentialRampToValueAtTime(420,t+.038);
    gain.gain.setValueAtTime(.00001,t);
    gain.gain.linearRampToValueAtTime(level*(.26+.025*(5-left)),t+.003);
    gain.gain.exponentialRampToValueAtTime(.00001,t+.066);
    o.connect(gain);gain.connect(context.destination);o.start(t);o.stop(t+.07);
  }
  function syncTicks(){
    if(enabled&&phase==='q'&&!paused){
      if(tickTimer===null){tick();tickTimer=setInterval(tick,55)}
    }else if(tickTimer!==null){clearInterval(tickTimer);tickTimer=null}
  }
  function effects(){syncTicks();window.quizEffectLevel?.(enabled?level:0)}
  button.onclick=()=>{
    try{
      if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
      if(!enabled)context.resume().catch(()=>{failed=true;enabled=false;stop();paint();effects()});
      enabled=!enabled;failed=false;effects();paint();update();
    }catch(e){failed=true;enabled=false;paint()}
  };
  slider.oninput=()=>{level=Number(slider.value)/100;volume();effects()};
  window.addEventListener('pagehide',stop);
  return function(mode,isPaused,language,tv,ends,index){
    const key=mode+'-'+index;if(key!==questionId){lastTick=0;questionId=key}deadline=ends||0;
    sv=language==='sv';paused=isPaused;
    if(!mode){enabled=false;withMusic=false;panel.remove();effects()}
    if(mode==='e'&&phase!=='e')offsets[2]=0;
    if(!tv&&enabled&&!paused&&phase!==mode&&['r','e'].includes(mode))cue(mode==='e');
    phase=mode;syncTicks();
    if(tv){
      if(!panel.isConnected){panel.style.cssText+=';position:fixed;bottom:4px;right:12px;z-index:101';document.body.append(panel)}
    }else{
      const mount=document.getElementById('hostMusic');
      if(mount&&!mount.contains(panel))mount.append(panel);
    }
    paint();update();
  };
})();
