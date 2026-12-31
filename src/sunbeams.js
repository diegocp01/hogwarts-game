// Trace back to the actual window planes. Both the low-resolution air pass
// and the receiving materials use the same lancet, muntins and penumbra.
export const windowBeam=/*glsl*/`
float lancet(vec3 p, float room, float soft){
 float across,deep,base,H,r,shift;
 if(room<1.5){
  p-=vec3(838.,0.,733.);
  deep=31.4-p.x;across=p.z;shift=-.15;
  base=-7.13;H=29.86;r=3.06;
 }else if(room<2.5){
  p-=vec3(731.5,34.54,730.);
  deep=11.53-p.z;across=p.x;shift=.42;
  base=2.71;H=7.54;r=2.56;
 }else if(room<3.5){
  p-=vec3(640.,69.08,747.);
  deep=13.45-dot(p.xz,vec2(-.309,.951));
  across=dot(p.xz,vec2(.951,.309));shift=-.44;
  base=3.79;H=11.71;r=2.24;
 }else if(room<4.5){
  p-=vec3(812.,51.81,595.);
  deep=16.94+p.x;across=p.z;shift=.35;
  base=4.42;H=11.04;r=2.38;
 }else{
  p-=vec3(813.3,239.,724.83);
  deep=8.68-dot(p.xz,vec2(.115,.993));
  across=dot(p.xz,vec2(.993,-.115));shift=.23;
  base=1.12;H=11.36;r=1.43;
 }
 if(deep<=0.)return 0.;
 float x=across+deep*shift,y=p.y+deep*(room<1.5?.34:.62)-base;
 float fade=smoothstep(.0,.85,deep)*(1.-smoothstep(1.,room<1.5?46.:25.,deep));
 if(room<1.5){fade*=1.-smoothstep(163.,166.,y);y=mod(y,34.54);}
 if(room>1.5&&room<2.5){fade*=1.-smoothstep(29.,31.,abs(x));x=mod(x+13.,26.)-13.;}
 if(room>3.5&&room<4.5){fade*=1.-smoothstep(14.3,15.1,abs(x));x=mod(x,8.)-4.;}
 float blur=.043+deep*.015+soft;
 float crown=H-r*1.17*pow(abs(x)/r,1.47);
 float mask=smoothstep(-blur,blur,min(min(y,crown-y),r-abs(x)));
 float mullion=smoothstep(.04,.095+blur,abs(x));
 float bar=smoothstep(.045,.115+blur,abs(y-H*.58));
 return fade*mask*(.19+.81*mullion*bar);
}
`
