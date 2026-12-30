
const $=s=>document.querySelector(s),R='imagenes/',P=R+'parallax/';
const LEAF_EVERY=30000;
// ---- Audio sintetizado ----
let AC,NB,fanN,DISP;
function audio(){if(AC)return;AC=new(window.AudioContext||window.webkitAudioContext)();NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);fetch('audio/disparo.mp3').then(r=>r.arrayBuffer()).then(b=>AC.decodeAudioData(b)).then(x=>DISP=x).catch(()=>{});const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
function burst(t,g,dur,type,f){const s=AC.createBufferSource();s.buffer=NB;const h=AC.createBiquadFilter();h.type=type;h.frequency.value=f;const v=AC.createGain();v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(h);h.connect(v);v.connect(AC.destination);s.start(t);s.stop(t+dur+.02)}
function fanSnd(on){if(!AC)return;const n=AC.currentTime;
 if(on){const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=700;const g=AC.createGain();g.gain.value=0;const l=AC.createOscillator();l.frequency.value=34;const lg=AC.createGain();lg.gain.value=.12;l.connect(lg);lg.connect(g.gain);s.connect(f);f.connect(g);g.connect(AC.destination);s.start();l.start();g.gain.linearRampToValueAtTime(.35,n+1.5);fanN={s,l,g}}
 else if(fanN){const{s,l,g}=fanN;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(0,n+1);s.stop(n+1.1);l.stop(n+1.1);fanN=null}}

// ---- Disparo de revólver sintetizado ----
function tiro(){if(DISP){const s=AC.createBufferSource(),v=AC.createGain();v.gain.value=.9;s.buffer=DISP;s.connect(v);v.connect(AC.destination);s.start();return}
 const t=AC.currentTime+.02,sr=AC.sampleRate,out=AC.createDynamicsCompressor();out.threshold.value=-6;out.ratio.value=12;out.attack.value=.002;out.release.value=.25;const vol=AC.createGain();vol.gain.value=1.28;out.connect(vol);vol.connect(AC.destination);
 const sat=AC.createWaveShaper();sat.curve=Float32Array.from({length:1024},(_,i)=>Math.tanh((i/511.5-1)*4));sat.connect(out);
 const eco=AC.createConvolver(),ir=AC.createBuffer(2,sr*1.4|0,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.5)}eco.buffer=ir;const eg=AC.createGain();eg.gain.value=.3;sat.connect(eco);eco.connect(eg);eg.connect(out);
 const ruido=(g,dur,type,f)=>{const s=AC.createBufferSource();s.buffer=NB;const q=AC.createBiquadFilter();q.type=type;q.frequency.value=f;const v=AC.createGain();v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(q);q.connect(v);v.connect(sat);s.start(t,Math.random());s.stop(t+dur)};
 ruido(3,.06,'highpass',900);ruido(2.5,.22,'lowpass',3500);ruido(2,.6,'lowpass',600);
 const o=AC.createOscillator(),v=AC.createGain();o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(38,t+.28);v.gain.setValueAtTime(1.6,t);v.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(v);v.connect(sat);o.start(t);o.stop(t+.45)}

