import { assembly } from '../immersive/assembly.js';

const silver='#91a8bc', dark='#101926', rubber='#070c14', edge='#455c71';
const sides=[-1,1];

// Separate finish batches keep the keyboard and the milled shell distinct.
export const shell = {
  LID: assembly(box=>{
    box(0,0,0,8.4,4.82,.15,silver,.074);
    for(const s of sides) box(3.94*s,0,-.08,.018,4.45,.01,edge);
    box(0,0,-.08,.85,.048,.012,'#c4e6ed');
  }),
  DISPLAY: assembly(box=>box(0,0,0,8.12,4.51,.06,'#10375a',.03)),
  BEZEL: assembly(box=>{
    for(const s of sides) {
      box(s*4.12,0,0,.16,4.81,.07,dark,.03);
      box(0,s*2.325,0,8.09,.17,.07,dark,.03);
    }
    box(0,2.32,.04,.32,.092,.015,rubber);
    box(0,2.32,.05,.048,.048,.01,'#68cadd');
    box(0,-2.325,.04,.62,.02,.015,edge);
  }),
  HINGES: assembly(box=>{
    for(const s of sides) {
      box(2.95*s,0,0,1.12,.21,.24,edge,.1);
      for(let i=-2;i<=2;i++) box(2.95*s+i*.19,0,0,.02,.22,.25,dark);
    }
  }),
  TOP_CASE: assembly(box=>{
    box(0,0,0,8.4,.18,5.2,silver,.085);
    box(0,.093,-.75,7.94,.02,2.93,edge,.01);
    box(0,.093,1.56,2.96,.014,1.48,edge,.006);
    for(let i=0;i<60;i++) box((i-29.5)*.119,.096,-2.35,.066,.012,.091,dark);
    box(3.62,.1,1.98,.34,.01,.34,edge);
  }),
  KEYBOARD: assembly(box=>{
    for(let row=0;row<6;row++) {
      const sizes = row===5 ? [1,1,1,1,5,1,1,1,1,1,1] :
        row===0 ? Array(15).fill(1) : [1+row*.25,...Array(11).fill(1),3-row*.25];
      let x=-3.85;
      sizes.forEach((units,i)=>{
        const width=units*7.7/15;
        const z=(row-2.5)*.46;
        box(x+width/2,0,z,width-.046,.086,.41,dark,.038);
        box(x+width/2,.045,z,units===5?1.2:.08,.008,.031,row===0&&i===14?'#43e6f4':'#aec2cf');
        x+=width;
      });
    }
  }),
  TOUCHPAD: assembly(box=>{
    box(0,0,0,2.88,.032,1.41,'#adbed1',.015);
    box(0,.018,.55,.022,.006,.27,edge);
  }),
  BOTTOM_CASE: assembly(box=>{
    box(0,0,0,8.36,.19,5.16,edge,.09);
    box(0,.302,2.53,8.22,.415,.079,edge,.034);
    box(-4.11,.302,0,.09,.415,5.04,edge,.04);
    box(4.11,.302,1.35,.09,.415,2.32,edge,.04);
    box(0,.302,-2.51,8.2,.415,.079,edge,.034);
    for(const s of sides) {
      box(0,-.112,2.13*s,6.94,.058,.18,rubber,.025);
      for(let i=0;i<24;i++) box(s*(.61+i*.125),-.096,-1.25,.062,.01,.82,rubber);
      for(let i=-1;i<=1;i++) box(3.84*s,-.098,i*2.26,.095,.015,.095,silver);
    }
  }),
  BATTERY: assembly(box=>{
    box(0,0,0,6.07,.173,1.84,dark,.074);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*1.48;
      box(x,.092,0,1.42,.048,1.67,'#222f3c',.018);
      for(let j=0;j<4;j++) box(x,.12,-.34+.079*j,.94-.08*j,.005,.019,'#647487');
      box(x,.12,.42,.45,.005,.052,'#80919e');
    }
  }),
  SPEAKERS: assembly(box=>{
    for(const s of sides){
      box(s*3.57,0,0,.64,.245,1.78,rubber,.115);
      for(let i=0;i<15;i++) box(s*3.57,.123,(i-7)*.094,.41,.012,.032,'#425568');
    }
  }),
};
