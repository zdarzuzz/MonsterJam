// Original, acoustic-modelled tone generator for the four melodic monsters.
// Each modal bank represents a material (bowed wood, marimba, string, bell).
// Wave selection still changes the oscillator/excitation spectrum; it is not an inert control.
const TAU=Math.PI*2;
const colour={sine:[1,.73,.60,.48],triangle:[1,.92,.82,.62],sawtooth:[1,1.28,1.42,1.53],square:[1,.65,1.45,.78]};
const SPECS={
 gudun:{length:2.6,attack:.055,modes:[[1,1,.95],[2,.40,.86],[3,.25,.81],[4,.13,.78],[5,.072,.69],[6,.055,.68],[7,.027,.58],[8,.02,.54]],noise:.05,noiseDecay:.10,kind:'bow'},
 pereliv:{length:1.8,attack:.002,modes:[[1,1,.39],[4.00,.24,.048],[9.1,.058,.018],[2.0,.07,.17],[3.02,.024,.085]],noise:.06,noiseDecay:.012,kind:'wood'},
 shchipun:{length:1.65,attack:.003,modes:[[1,1,.34],[2.001,.58,.21],[3.003,.30,.15],[4.005,.18,.10],[5.01,.12,.068],[6.02,.07,.055],[7.03,.04,.040],[8.045,.025,.028]],noise:.08,noiseDecay:.022,kind:'string'},
 zvonar:{length:2.15,attack:.002,modes:[[1,1,.49],[2.002,.32,.28],[3.007,.14,.18],[4.03,.10,.12],[2.77,.061,.17],[5.42,.055,.06],[6.81,.031,.048]],noise:.033,noiseDecay:.016,kind:'bell'}
};
const seedRandom=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return ((seed>>>0)/4294967296)*2-1};
const profile=(wave,index)=>(colour[wave]||colour.sine)[Math.min(3,index)];
export function makeTone(type,frequency,wave='sine',rate=32000){
 const spec=SPECS[type]; if(!spec)throw Error('Unknown melodic instrument');
 const samples=new Float32Array(Math.ceil(spec.length*rate));
 const random=seedRandom(Math.round(frequency*71)+type.length*429);let filtered=0,prevNoise=0;
 const partials=spec.modes.filter(([ratio])=>ratio*frequency<rate*.46).map(([ratio,amplitude,decay],i)=>({omega:TAU*ratio*frequency/rate,amplitude:amplitude*profile(wave,i),damp:Math.exp(-1/(decay*rate)),phase:random()*.2,env:1}));
 const bow=spec.kind==='bow';const n=samples.length;
 for(let i=0;i<n;i++){
  const t=i/rate;const excitation=Math.min(1,t/spec.attack);const vibrato=bow?.27*Math.sin(TAU*4.4*t)*Math.min(1,t/.35):0;let value=0;
  for(let p=0;p<partials.length;p++){const h=partials[p];value+=h.amplitude*h.env*Math.sin(h.phase+vibrato*(p+1));h.phase+=h.omega;h.env*=h.damp;}
  const noise=random();filtered=.90*filtered+.10*noise;
  // Real instruments have attack transients, breathing amplitude and a small body resonance.
  const rasp=spec.noise*(.65*filtered+.35*(noise-prevNoise))*Math.exp(-t/spec.noiseDecay);prevNoise=noise;
  const body=bow?(1+.032*Math.sin(TAU*3.1*t)+.014*Math.sin(TAU*6.2*t)):1;
  value=excitation*(value*body+rasp);
  const endFade=Math.min(1,(n-i)/(rate*.045));samples[i]=value*endFade;
 }
 let peak=0;for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(samples[i]));
 const scale=.86/Math.max(peak,.001);for(let i=0;i<n;i++)samples[i]*=scale;
 return samples;
}
// Quiet local fallback when a device fails to decode a bundled one-shot.
export function makeTexture(kind,rate=32000){
 const duration=kind==='whisper'?.75:kind==='call'?.43:.34,n=Math.floor(duration*rate),samples=new Float32Array(n),random=seedRandom(kind.length*989);let low=0,band=0,phase=0;
 for(let i=0;i<n;i++){const t=i/rate,white=random();low=.955*low+.045*white;band=.78*band+.22*white;let y=0;
  if(kind==='whisper'){let breath=Math.sin(Math.PI*t/duration)**1.5;y=(white*.43+band*.57)*breath*(.6+.4*Math.sin(TAU*3*t)**2);}
  else if(kind==='call'){phase+=TAU*(170+110*Math.sin(Math.PI*t/duration))/rate;y=(Math.sin(phase)+.36*Math.sin(phase*2)+.18*Math.sin(phase*3)+.12*band)*.5*Math.sin(Math.PI*t/duration)**1.25;}
  else if(kind==='stomp'){phase+=TAU*(59+58*Math.exp(-t*38))/rate;y=(.65*Math.sin(phase)+.35*low)*Math.exp(-t*16);}
  else if(kind==='crack'){y=(white*.7+band*.3)*Math.exp(-t*28)*(1+.3*Math.sin(TAU*50*t));}
  else {y=(white-band)*Math.exp(-t*15)*(.5+.5*Math.sin(TAU*21*t)**2);}
  samples[i]=.79*y*Math.min(1,t/.003,(duration-t)/.015);
 }
 return samples;
}
