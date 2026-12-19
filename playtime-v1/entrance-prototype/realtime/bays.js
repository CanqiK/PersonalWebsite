import * as T from 'three';
import {surface} from './kit.js';
export function bays(k,scene,small){
 const {box:b,rod,can,orb,lit,steel,paint}=k;
 const wall=surface(0xffffff,'04',.88,.27),edge=0x7b949b,sole=0x182633,linen=0xa3b4ad;
 const sign=document.createElement('canvas');sign.width=1024;sign.height=512;
 const ctx=sign.getContext('2d'),verts=[],uv=[];
 // Vary the sheets and out-trays with each workstation's department.
 for(let r=0;r<14;r++)for(let i=0;i<4;i++){
  const x=[-9.5,-4.6,-.2,4.2][i],z=-3.8-r*4.3,q=i+r*4,near=r<(small?3:5)&&i<3;
  const c=[0x566d76,0x516876,0x516e74,0x596f76][(r+i)%4];
  // Narrow base shadow and extrusion along the rim catch the ceiling light.
  function panel(dx,dz,w,d){
   b(x+dx,.692,z+dz,w,1.371,d,c,wall);
   b(x+dx,1.387,z+dz,w+.009,.024,d+.009,edge,steel);
   if(r<7)b(x+dx,.078,z+dz,w+.009,.135,d+.009,sole)
  }
  panel(0,-1.775,2.7,.065);panel(0,1.775,2.7,.065);
  const side=i%2===0?1:-1;
  panel(-side*1.35,0,.065,3.55);panel(side*1.35,-.53,.065,2.49);panel(side*1.35,1.692,.065,.166);
  const rot=(q%5===0?.94:q%3===0?.37:.035)*side;
  const hinge=x+side*1.35;
  function door(dx,y,t,w,h,d,color,m){
   b(hinge+dx*Math.cos(rot)-Math.sin(rot)*t,y,z+.721+Math.cos(rot)*t+dx*Math.sin(rot),w,h,d,color,m,-rot)
  }
  door(0,.697,.44,.054,1.342,.873,0x617781,wall);
  door(0,1.38,.44,.065,.024,.877,edge,steel);
  if(r<7){
   door(side*.042,.88,.791,.041,.149,.037,sole,steel);
   b(hinge+side*.044,1.093,z+.58,.032,.23,.093,sole);
   b(hinge+side*.067,1.151,z+.58,.022,.042,.057,q%3?0xd3a556:0x7de1e0,lit);
   for(let dx of [-1.29,-.54,.53,1.29]){
    b(x+dx,.74,z+1.811,.011,1.25,.008,0x364c59);
    b(x+dx,.74,z-1.737,.01,1.25,.008,0x344d55)
   }
   b(x,.163,z+1.816,2.69,.017,.016,edge,steel);
   b(x,.155,z-1.715,2.62,.24,.034,sole);
   // Desk plinth, CRT vents, tray slots and wall phone.
   b(x,.655,z-.92,2.07,.045,.7,0x262a2d);
   b(x,.735,z-.563,2.116,.026,.024,edge,steel);
   b(x+.3,.93,z-1.098,.335,.26,.195,0x1d232c);
   b(x+.3,1.046,z-.966,.331,.027,.086,0x37434c,steel);
   b(x-.5,1.01,z-1.714,.118,.32,.052,0x1d2a32);
   b(x-.5,1.026,z-1.666,.054,.215,.052,0x0e151d);
   for(let j of [-1,1])b(x-.5,1.023+.099*j,z-1.64,.078,.054,.071,0x1d2228);
   b(x-.38,1.13,z-1.731,.035,.033,.02,q%4===1?0xff9367:0x8bc1bb,lit);
   b(x-.93,1.169,z-1.733,.432,.023,.025,edge,steel);
   b(x-.94,1.054,z-1.715,.312,.21,.01,linen,paint,0,0,(i-1)*.044);
   b(x-.96,1.145,z-1.707,.075,.034,.008,0xc29353);
   for(let j=0;j<3;j++)b(x+.812,.41+.1*j,z-.613,.229,.085,.023,0x37434a);
   b(x-.825,.868,z-.998,.195,.245,.22,q%2?0x344351:0x61413a);
   b(x-.825,.87,z-.88,.124,.047,.01,linen)
  }
  if(!near)continue;
  // Fine workstation fittings are only generated in the first few bays.
  for(let j=0;j<5;j++){
   b(x+.432,1.03,z-1.032-j*.023,.034,.006,.009,0x0f181e);
   b(x-.936,1.084-j*.023,z-1.708,.205-j%2*.047,.008,.003,0x46515b)
  }
  for(let j=0;j<7;j++)b(x+.165+j*.043,.817,z-.942,.021,.011,.009,j===0?0xf1b163:edge,j===0?lit:steel);
  for(let j=0;j<3;j++){
   b(x+.865,.517+.067*j,z-.69,.09,.018,.124,edge,steel);
   b(x+.67,.758+j*.019,z-.71,.275,.011,.187,j===1?0x915540:linen,paint,.05*j);
   for(let a=0;a<9;a++)b(x-.077+a*.034,.817,z-.67-j*.045,.029,.016,.031,0xc8cec1)
  }
  for(let a=0;a<8;a++){
   const u=a*Math.PI/8,v=(a+1)*Math.PI/8;
   rod(x-.51+.047*Math.cos(u),.93-.213*Math.sin(u),z-1.648,x-.51+.047*Math.cos(v),.93-.213*Math.sin(v),z-1.648,.009,0x121a22)
  }
  const mx=x-.54,mz=z-.795;
  can(mx,.811,mz,.098,.132,.098,q%3?0xc4c7ac:0x43525a);
  can(mx,.879,mz,.079,.003,.079,0x362925);
  b(mx+.062,.819,mz,.039,.057,.016,0xadb6b0);
  if(q%2===0){
   can(x+.013,.805,z-1.12,.099,.119,.099,0x834633);
   for(let j=0;j<5;j++)rod(x+.014,.811,z-1.12,x-.045+.025*j,.961+j%2*.034,z-1.103,.01,j%2?0x394452:0xe1b55e)
  }
  const px=q%4*256,py=Math.floor(q/4)*96;
  ctx.fillStyle='#b2beb8';ctx.fillRect(px,py,256,94);
  ctx.fillStyle='#192932';ctx.font='bold 68px monospace';ctx.fillText('ABCD'[i]+'–'+String(r+1).padStart(2,'0'),px+24,py+71);
  const u=px/1024,v=1-py/512;
  for(const [a,d] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]){
   verts.push(x-.221+.442*a,1.075+.162*d,z+1.812);uv.push(u+.25*a,v-.182*(1-d))
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const map=new T.CanvasTexture(sign);map.colorSpace=T.SRGBColorSpace;
 scene.add(new T.Mesh(g,new T.MeshBasicMaterial({map,color:0x8598ac})))
}
