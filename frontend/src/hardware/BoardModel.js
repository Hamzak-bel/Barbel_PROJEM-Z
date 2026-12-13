import { assembly } from '../immersive/assembly.js';

const pcb='#12615e', gold='#eebc53', chip='#101b28', steel='#98aabd', smd='#b48a5a', sticker='#cfd9e2';
// Close-up detail (V2): bare die, SMD capacitors, pin-1 marker; footprint unchanged.
function processor(color) {
  return assembly(box=>{
    box(0,0,0,1.14,.103,.91,pcb);
    box(0,.058,0,.93,.025,.78,color,.012);
    box(0,.078,0,.46,.018,.36,'#26303c',.004);
    for(let i=0;i<6;i++) for(const z of [-.27,.27]) box(-.3+i*.12,.074,z,.05,.012,.03,smd);
    box(-.42,.073,-.35,.05,.006,.05,gold);
    for(let i=0;i<10;i++) box(-.49+i*.107,.055,.42,.043,.012,.035,gold);
  });
}

export const electronics = {
  MOTHERBOARD: assembly(box=>{
    box(0,0,0,7.83,.115,2.83,'#115053',.055);
    for(let i=0;i<34;i++){
      const x=-3.56+i*.213;
      const end=-1.1+(i%7)*.14;
      box(x,.06,end+.72,.015,.005,1.44,'#39988d');
      box(x+.09,.06,end,.19,.005,.012,'#39988d');
      box(x+.19,.064,end,.032,.01,.032,gold);
      box(x,.083,-1.26,.094,.046,.084,i%4?steel:chip);
    }
    for(let i=0;i<7;i++){
      box(1.49,.1,-.94+i*.172,.275,.071,.123,chip);
      box(1.71,.087,-.94+i*.172,.079,.05,.089,steel);
    }
    for(const x of [-3.73,3.73]) for(const z of [-1.25,1.25]) {
      box(x,.07,z,.11,.024,.11,gold);
      box(x,.084,z,.066,.01,.066,chip);
    }
    box(-.84,.098,1.16,2.9,.075,.077,chip);
    box(1.49,.104,.64,.115,.079,.69,chip);
  }),
  CPU: processor('#d6dbe1'),
  GPU: processor('#607997'),
  RAM: assembly(box=>{
    for(const z of [-.204,.204]){
      box(0,0,z,2.72,.056,.378,'#207b5d');
      for(let i=0;i<8;i++) box(-1.15+i*.328,.053,z-.026,.275,.059,.225,chip);
      box(-.33,.0855,z-.026,.9,.003,.17,sticker);
      for(let i=0;i<10;i++) box(-1.1+i*.24,.036,z+.105,.05,.016,.03,smd);
      // Gold edge fingers with the key notch gap.
      for(let i=0;i<42;i++) if(i!==17 && i!==18) box(-1.27+i*.062,.032,z+.147,.034,.012,.078,gold);
    }
  }),
  SSD: assembly(box=>{
    box(0,0,0,2.04,.066,.61,'#174381',.026);
    box(-.55,.062,0,.42,.06,.42,'#1d2633',.01);
    box(-.55,.0935,0,.22,.003,.06,'#8fa3b5');
    box(-.12,.058,.1,.22,.05,.16,chip);
    for(const x of [.21,.63]) {
      box(x,.065,0,.4,.066,.46,chip);
      box(x,.0995,.08,.3,.003,.16,sticker);
    }
    for(let i=0;i<8;i++) box(-.3+i*.08,.045,-.25,.04,.02,.025,smd);
    // M-key: one finger position left empty.
    for(let i=0;i<12;i++) if(i!==4) box(-.966,.034,-.258+i*.046,.115,.009,.029,gold);
    box(.89,.05,0,.14,.051,.14,steel);
    box(.95,.052,0,.07,.052,.07,'#0c1520');
  }),
  WIFI_MODULE: assembly(box=>{
    box(0,0,0,1.03,.062,.85,pcb);
    box(0,.06,0,.85,.084,.57,steel,.033);
    for(const x of [-.34,.34]) box(x,.05,-.347,.092,.062,.09,gold);
  }),
  POWER_CONNECTOR: assembly(box=>{
    box(0,0,0,.36,.21,.41,chip,.039);
    box(.18,0,0,.024,.134,.277,gold);
    box(.2,0,0,.018,.07,.18,chip);
  }),
  PORTS: assembly(box=>{
    for(let i=-1;i<=1;i++){
      box(0,0,i*.61,.31,.202,.49,steel,.019);
      box(.16,0,i*.61,.011,.139,.39,chip);
      box(.17,0,i*.61,.012,.035,.31,i?'#5781be':gold);
    }
  }),
  CABLES: assembly(box=>{
    for(let i=0;i<14;i++) box(i*.024,0,0,.021,.016,.48,i%3?steel:gold);
    for(const z of [-.227,.227]) box(.155,.014,z,.4,.073,.095,chip);
  }),
  HEATSINK: assembly(box=>{
    for(let i=0;i<24;i++) box(-.88+i*.075,0,0,.044,.247,.279,steel);
  }),
  COOLING_SYSTEM: assembly(box=>{
    box(0,-.099,0,1.64,.049,1.63,chip,.024);
    for(const x of [-.706,.706]) for(const z of [-.706,.706]) box(x,.012,z,.111,.135,.11,steel);
    // Exhaust fins on the outer edge.
    for(let i=0;i<10;i++) box(-.79,-.03,-.585+i*.13,.06,.12,.03,steel);
  }),
};
