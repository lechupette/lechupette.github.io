
// ---- Gato enojado (síntesis WebAudio): siseo de ruido + maullido con glissando, vibrato y gruñido (AM ~62 Hz) ----
function angryCat(){try{audio();const t=AC.currentTime,out=AC.createGain();out.gain.value=.5;out.connect(AC.destination);
 const hs=AC.createBufferSource();hs.buffer=NB;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=3500;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=6500;bp.Q.value=.6;const hg=AC.createGain();
 hg.gain.setValueAtTime(0,t);hg.gain.linearRampToValueAtTime(.55,t+.03);hg.gain.exponentialRampToValueAtTime(.001,t+.5);hs.connect(hp);hp.connect(bp);bp.connect(hg);hg.connect(out);hs.start(t);hs.stop(t+.55);
 const o1=AC.createOscillator(),o2=AC.createOscillator();o1.type=o2.type='sawtooth';o2.detune.value=14;
 [o1,o2].forEach(o=>{o.frequency.setValueAtTime(380,t+.1);o.frequency.exponentialRampToValueAtTime(900,t+.34);o.frequency.exponentialRampToValueAtTime(330,t+1)});
 const vib=AC.createOscillator(),vg=AC.createGain();vib.frequency.value=6.5;vg.gain.value=22;vib.connect(vg);vg.connect(o1.frequency);vg.connect(o2.frequency);
 const am=AC.createGain(),lf=AC.createOscillator(),lg=AC.createGain();am.gain.value=.55;lf.frequency.value=62;lg.gain.value=.45;lf.connect(lg);lg.connect(am.gain);
 const f1=AC.createBiquadFilter(),f2=AC.createBiquadFilter(),g2=AC.createGain();f1.type=f2.type='bandpass';f1.frequency.value=900;f1.Q.value=4;f2.frequency.value=2300;f2.Q.value=5;g2.gain.value=.6;
 const mg=AC.createGain();mg.gain.setValueAtTime(0,t+.1);mg.gain.linearRampToValueAtTime(.7,t+.2);mg.gain.setValueAtTime(.7,t+.7);mg.gain.exponentialRampToValueAtTime(.001,t+1.05);
 o1.connect(am);o2.connect(am);am.connect(f1);am.connect(f2);f2.connect(g2);f1.connect(mg);g2.connect(mg);mg.connect(out);
 [o1,o2,vib,lf].forEach(o=>{o.start(t+.1);o.stop(t+1.1)})}catch(e){}}

document.getElementById('shot').addEventListener('click',()=>document.getElementById('ov').classList.add('cat-on'));
{const ct=document.getElementById('cat');ct.addEventListener('pointerdown',angryCat);ct.addEventListener('click',()=>{ct.classList.remove('hit');void ct.offsetWidth;ct.classList.add('hit')})}
addEventListener('dragstart',e=>{if(e.target.tagName==='IMG')e.preventDefault()},true);
