// A small original score. Audio is created only on the listener's first click.
const soundtrack = (() => {
  'use strict';
  const Context = window.AudioContext || window.webkitAudioContext;
  let ac,master,roomTone,bus,roomFilter,echo,step=0,wanted=false,nextTick=0,timer;
  let scene='base';
  let volume=.68,ducked=false;
  const radioLevel=()=>volume*(ducked?.18:1);
  const arrangements={
    noon:{bpm:86,hiss:.011,tone:1220,top:[76,79,81,83,86,88,91,88],keys:[[41,57,60,64,67],[40,55,59,62,67],[38,53,57,60,64],[43,53,57,60,64]]},
    base:{bpm:74,hiss:.024,tone:860,top:[72,76,79,83,81,79,76,74],keys:[[41,57,60,64,67],[40,55,59,62,67],[45,55,59,60,64],[43,53,57,60,64]]},
    rain:{bpm:64,hiss:.115,tone:1950,top:[69,72,76,79,81,76,72,71],keys:[[38,53,57,60,64],[41,52,57,60,67],[45,55,59,60,64],[40,55,59,62,66]]}
  };
  function gain(level,output) {
    const n=ac.createGain();n.gain.value=level;n.connect(output);return n;
  }
  function init(){
    ac=new Context();
    const safety=ac.createDynamicsCompressor();
    safety.connect(ac.destination);
    master=gain(0,safety);
    bus=gain(.65,master);
    echo=ac.createDelay(1);echo.delayTime.value=.42;
    bus.connect(echo);const repeat=gain(.21,master);
    echo.connect(repeat);repeat.connect(echo);
    const buf=ac.createBuffer(2,ac.sampleRate*5,ac.sampleRate);
    for(let side=0;side<2;side++){
      const lane=buf.getChannelData(side);
      let prev=0;
      for(let j=0;j<lane.length;j++){
        prev=prev*.77+(Math.random()*2-1)*.23;
        lane[j]=prev;
      }
    }
    const air=ac.createBufferSource();air.buffer=buf;air.loop=true;
    roomFilter=ac.createBiquadFilter();roomFilter.type='lowpass';
    roomTone=gain(0,master);air.connect(roomFilter);roomFilter.connect(roomTone);
    air.start();atmosphere();
  }
  function atmosphere(){
    if(!ac)return;
    const config=arrangements[scene];
    roomTone.gain.setTargetAtTime(config.hiss,ac.currentTime,.48);
    roomFilter.frequency.setTargetAtTime(config.tone,ac.currentTime,.5);
  }
  function playNote(midi,start,volume,decay,attack=.025){
    const frequency=440*2**((midi-69)/12);
    const env=gain(0,bus);
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(volume,start+attack);
    env.gain.exponentialRampToValueAtTime(.00005,start+decay);
    const tone=ac.createOscillator();
    tone.frequency.value=frequency;tone.type='sine';tone.connect(env);
    const bell=ac.createOscillator();bell.frequency.value=2.002*frequency;
    const colour=gain(0,env);
    colour.gain.setValueAtTime(.2,start);colour.gain.exponentialRampToValueAtTime(.006,start+.55);
    bell.connect(colour);
    for(const osc of [tone,bell]){osc.start(start);osc.stop(start+decay+.025)}
  }
  function schedule(){
    if(!wanted||document.hidden||ac.state!=='running')return;
    if(nextTick<ac.currentTime-.1)nextTick=ac.currentTime+.035;
    while(nextTick<ac.currentTime+.19){
      const music=arrangements[scene], t=nextTick, bar=Math.floor(step/8), index=step%8;
      const chord=music.keys[bar%4];
      if(index===0){
        playNote(chord[0],t,.103,3.6,.043);
        for(let j=1;j<5;j++)playNote(chord[j],t+j*.026,.047,3.65+.13*j,.04);
      }
      if(index===5 && scene!=='rain')playNote(chord[2],t+.04,.026,1.7);
      const phrase=[[1,4,6],[2,3],[1,5,6],[3],[1,2,4],[2,6,7],[0,3,4],[2,5]][bar%8];
      if(phrase.includes(index)){
        const melody=[2,1,4,3,0,4,6,3,5,3,2,7,0,2,1,4,2,0];
        const note=music.top[melody[(bar*3+index)%melody.length]];
        playNote(note,t+(index%2?.052:0),.037,2.1);
      }
      nextTick+=30/music.bpm;step=(step+1)%128;
    }
  }
  function run(){
    clearInterval(timer);
    if(!ac)return;
    if(!wanted||document.hidden){
      master.gain.setTargetAtTime(0,ac.currentTime,.05);
      setTimeout(()=>{if((!wanted||document.hidden)&&ac.state==='running')ac.suspend().catch(()=>{})},330);
      return;
    }
    ac.resume().then(()=>{
      if(!wanted||document.hidden)return;
      master.gain.setTargetAtTime(radioLevel(),ac.currentTime,.11);
      clearInterval(timer);schedule();timer=setInterval(schedule,80);
    }).catch(()=>{wanted=false;display()});
  }
  function display(){
    document.documentElement.classList.toggle('playing',wanted);
    document.dispatchEvent(new Event('playstate'));
  }
  function switchSound(){
    if(!ac)init();
    wanted=!wanted;
    display();run();
  }
  if(Context){
    document.addEventListener('visibilitychange',run);
    window.addEventListener('pagehide',()=>{if(ac)ac.suspend().catch(()=>{})});
    window.addEventListener('pageshow',run);
  }
  return {
    get available(){return Boolean(Context)},
    get scene(){return scene},
    get playing(){return wanted},
    get volume(){return volume},
    set volume(value){
      volume=value;
      if(ac&&wanted)master.gain.setTargetAtTime(radioLevel(),ac.currentTime,.035);
    },
    duck(active){
      ducked=active;
      if(ac&&wanted)master.gain.setTargetAtTime(radioLevel(),ac.currentTime,active?.065:.24);
    },
    toggle(){if(Context)switchSound()},
    change(mode){
      if(!Context||!arrangements[mode]||mode===scene)return;
      scene=mode;atmosphere();step=0;nextTick=ac?ac.currentTime+.16:0;display()
    }
  };
})();
