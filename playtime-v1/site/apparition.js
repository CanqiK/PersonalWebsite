import * as T from 'three';

// All lengths are in the city coordinate system. At the front cornice +Y is up,
// +Z is out of the facade. The office windows are over 15 m from the nearest claw.
const V=T.Vector3, pi=Math.PI;
function anatomy(){
 const positions=[],faces=[],colors=[],skin=[],moving=[];
 const vertex=(p,tint,u=-1,v=0,swing=0)=>{
  if(swing>.16)moving.push(positions.length/3,(swing-.16)/.84);
  positions.push(p.x,p.y,p.z);skin.push(u,v);
  colors.push(tint*.40,tint*.70,tint)
 };
 // Sweep tapered sections along a parallel-transport frame. Splines follow the
 // authored joints even where adjacent segments have very different lengths.
 function sweep(knots,radii,tint=.016,detail=8,steps=knots.length*3,mode=''){
  const path=new T.CatmullRomCurve3(knots.map(v=>new V(...v)));
  const f=path.computeFrenetFrames(steps,false),base=positions.length/3;
  const tail=mode==='tail',armored=mode==='armor'||tail;
  const axis=new V(),center=new V();
  for(let i=0;i<=steps;i++){
   const t=i/steps,u=path.getUtoTmapping(t)*(radii.length-1),k=Math.floor(u);
   const r=T.MathUtils.lerp(radii[k],radii[k+1]??radii[k],u-k);
   path.getPointAt(t,center);
   const groove=armored?.88+.12*Math.cos(t*knots.length*14):1;
   for(let j=0;j<=detail;j++){
    const a=2*pi*j/detail;
    const cross=armored?1+.049*Math.sin(a*7+t*3)+.028*Math.cos(a*13):1;
    axis.copy(f.normals[i]).multiplyScalar(Math.cos(a)*r*cross)
     .addScaledVector(f.binormals[i],Math.sin(a)*r*cross*(armored?.84:1)).add(center);
    const highlight=armored?(.82+.34*Math.cos(a*6+t*3)+.16*Math.sin(37*t)):1;
    vertex(axis,tint*highlight*groove,armored?j/detail:-1,t*knots.length*.075,tail?t:0);
    const l=base+i*(detail+1)+j,b=l-detail-1;
    if(i&&j<detail)faces.push(b,b+1,l,l,b+1,l+1)
   }
  }
  return path
 }
 function fin(path,start,end,span,trail,n,tail=false){
  const base=positions.length/3;
  for(let i=0;i<=n;i++){
   const t=i/n,u=start+(end-start)*t,root=path.getPointAt(u);
   const fork=tail&&start>.8;
   const height=(fork?t**1.48:Math.sin(t*pi)**.71)*(i%2?.94:1);
   const tip=root.clone().addScaledVector(new V(...span),height).addScaledVector(new V(...trail),fork?t**.72:t);
   if(fork)tip.x+=.32*Math.sin(t*pi);
   vertex(root,.008,-1,0,tail?u:0);
   vertex(tip,i%2?.035:.081,-1,0,tail?u:0);
   const a=base+i*2;
   if(i)faces.push(a-2,a-1,a,a-1,a+1,a)
  }
 }
 function build(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(skin,2));
  g.setIndex(faces);g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({
   vertexColors:true,side:T.DoubleSide,roughness:.41,metalness:.16,fog:false,alphaHash:true
  }));
  // Only the free end of the tail needs a rest pose and a per-frame update.
  if(!moving.length)return mesh;
  const pos=g.attributes.position,base=pos.array.slice();
  mesh.userData.flex=age=>{
   for(let i=0;i<moving.length;i+=2){
    const j=moving[i],v=moving[i+1],phase=age*4.4-v*3.2;
    pos.setY(j,base[3*j+1]+.64*v*v*Math.sin(phase));
    pos.setZ(j,base[3*j+2]+.4*v*v*Math.cos(phase))
   }
   pos.needsUpdate=true
  };
  return mesh
 }
 return {sweep,fin,build}
}

// Four limbs bear weight at the parapet. The upper pair break the skyline.
// Each digit bends through a knuckle to a tapered, inward-curving nail.
function limbs({sweep,fin},w,phone){
 function hand(p,dir,spread,size,turn,raised=false){
  const palm=new V(...p),along=new V(...dir).normalize(),side=new V(...spread).normalize();
  const pt=(length,offset,depth)=>palm.clone().addScaledVector(along,size*length).addScaledVector(side,size*offset).addScaledVector(new V(0,0,1),size*depth).toArray();
  sweep([p,pt(.22,0,.015),pt(.41,0,0)],[size*.126,size*.245,size*.147],.022,10);
  for(let i=0;i<5;i++){
   const j=(i-2)*turn,thumb=i===0,len=raised?[.66,.945,1.14,1.02,.83][i]:thumb?.61:1.03-.073*Math.abs(j);
   const s=raised?[-.72,-.37,.015,.35,.64][i]*turn:thumb?-.58*turn:j*.258;
   const knuckle=pt(thumb?.31:.56,s*.87,.03),tip=pt(len,s,raised?.14:.019);
   sweep([pt(thumb?.15:.29,j*.071,.01),knuckle,pt(len*.86,s*.94,.054),tip],[.071*size,.062*size,.047*size,.036*size],.026,7,11);
   const turnIn=raised?.2:.061;
   sweep([tip,pt(len+.095,s*.97,.064),pt(len+.15,s*.88,-.028),pt(len+.18-turnIn,s*.69+.053,-.18)],[.048*size,.039*size,.024*size,.002],.066,7,10)
  }
 }
 for(const sign of [-1,1]){
  const r=sign>0;
  // Front arms bend outwards, then clamp the ledge below the head.
  const anchor=[sign*(w-.21),-.56,.42];
  sweep([[.03,.72,-.41],[sign*.84,.66,-.24],[sign*(w+.52),.56,-.04],
    [sign*(w+.38),.26,.36],[sign*(w+.035),-.2,.49],anchor],
    [.42,.38,.194,.241,.172,.099],.017,14,39,'armor');
  hand(anchor,[sign*.04,-1,-.092],[1,0,0],.98,sign);
  // Rear legs straddle the building and fold around the outside corners.
  const foot=[sign*(w+.45),-1.16,-.75];
  sweep([[.35,.94,-1.61],[sign*1.38,.86,-1.78],[sign*(w+1.35),.49,-1.55],
   [sign*(w+1.57),-.13,-1.02],[sign*(w+.71),-.65,-.91],foot],
    [.38,.395,.22,.17,.226,.112],.014,12,36,'armor');
  hand(foot,[sign*.19,-1,.24],[1,0,.02],.95,-sign);
  // Raised arms have asymmetric elbow and wrist angles.
  // Reach into clear sky between the actual vertical window bars. In
  // portrait the elbows fold back so both hands fit inside the narrow pane.
  const wrist=phone?[r?2.37:-2.49,r?1.18:1.1,-1.46]:
   [r?3.49:-5.95,r?1.1:.96,r?-.28:-.54];
  const bend=phone?1.8:r?2.7:3.85;
  const arm=sweep([[0,.87,-1.31],[sign*.81,1.02,-1.74],
   [sign*bend*.75,.98,-2.25],[sign*bend,.54,-2.06],
   [sign*bend*1.1,.56,-1.67],[(sign*bend+wrist[0])*.5,.71,-1.34],wrist],
   [.35,.345,.266,.157,.232,.199,.128],.017,14,48,'armor');
  fin(arm,.46,.85,[sign*.18,-.31,-.21],[sign*.17,.04,-.15],12);
  hand(wrist,[sign*(phone?.23:r?.37:.8),1,.36],[sign,r?-.31:-.56,.08],phone?.96:1.36,1,true)
 }
}

// A long dorsal ridge crosses the roof, then curls down its flank.
function carapace(shape,w,phone){
 const {sweep,fin}=shape;
 const back=sweep([[-1.36,-.83,1.16],[-1.13,-.23,1.03],[-.71,.52,.48],[-.37,.94,-.38],[.16,1.02,-1.33],[.74,.89,-2.12],[1.53,.64,-2.32],[w+.66,.36,-2.18]],
  [.47,.68,.82,.87,.97,.86,.63,.46],.018,28,88,'armor');
 fin(back,.28,.73,[0,1.76,-.32],[.82,.04,-.27],24);
 for(let i=0;i<12;i++){
  const t=i/11,x=-1.11+2.2*t,y=.17+1.3*Math.sin(t*2.5),z=.89-3.07*t;
  sweep([[x-.68,y-.37,z-.19],[x-.49,y+.12,z],[x+.02,y+.23,z+.08],[x+.53,y-.1,z+.32]],
   [.022,.089,.082,.008],.034,8)
 }
 // Whip-like tendrils with independent arcs and curled, split ends.
 for(const sign of [-1,1])for(let n=0;n<8;n++){
  const phase=2.17*n+sign*.93,D=n<5?-1.91:-.85;
  const high=n<4, span=high?[1.08,1.74,2.03,2.59][n]:[3.32,5.15,7.54,8.36][n-4];
  const H=high?[2.73,1.52,2.06,2.52][n]+.47*Math.cos(phase):.48+.66*Math.sin(phase);
  const curve=[];
  for(let j=0;j<=15;j++){
   const t=j/15,wobble=Math.sin(7*t+phase);
   const x=high?.11+span*t*(phone?.60:sign<0?1.41:1.03)+t*wobble*.42:.31+span*t;
   const y=high?.71+H*t+.84*Math.sin(t*pi)+wobble*.36:
     .56-H*t-.44*Math.sin(pi*t)+wobble*.47-(n===6?.79:0);
   curve.push([sign*x,y,D+Math.sin(5*t+phase)*.71+t*(n%3-1)])
  }
  const [x,y,z]=curve.at(-1),c=sign*(n%2?1:-1);
  curve.push([x+.4*sign,y+c*.47,z+.18],[x+.28*sign,y+c*.79,z+.24],[x+.008*sign,y+c*.81,z+.31],[x-.11*sign,y+c*.61,z+.21]);
  const radius=curve.map((_,i)=>(.106+.044*Math.cos(phase))*(1-i/(curve.length-1))**1.22+.004);
  sweep(curve,radius,.015+n*.001,7,52);
  if(n%2&&high){
   const [a,b,d]=curve[12];
   sweep([[a,b,d],[a+sign*.45,b-.26,d],[a+.9*sign,b-.8,d+.25],[a+1.32*sign,b-.74,d+.28]],[.053,.04,.024,.002],.024,6)
  }
 }
}
function fishTail({sweep,fin},w){
 const path=sweep([[w+.35,.51,-2.23],[w+1.1,.22,-1.95],[w+1.42,-.35,-1.15],
  [w+1.3,-1.42,-.25],[w+1.76,-2.13,.66],[w+2.88,-2.39,1.07],
  [w+3.98,-1.59,1.21],[w+4.32,-.52,1.31],[w+4.86,.06,1.52],[w+5.36,.29,1.68]],
  [.538,.548,.465,.46,.408,.353,.276,.217,.175,.094],.021,22,103,'tail');
 fin(path,.14,.62,[0,-.69,.45],[.59,.09,-.18],25,true);
 fin(path,.75,1,[.82,1.61,.29],[.86,.55,-.08],22,true);
 fin(path,.82,1,[.62,-1.12,.12],[.79,-.63,.16],21,true)
}

// Scale pattern follows the curved spine; subpixel rows fade into the base material.
function scales(mesh){
 mesh.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 skinUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n skinUV=uv;');
  shader.fragmentShader='varying vec2 skinUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 q=skinUV*vec2(17.,69.);
   float detail=(1.-smoothstep(.32,.96,max(fwidth(q.x),fwidth(q.y))))*step(0.,skinUV.x);
   q.x+=.5*mod(floor(q.y),2.);
   vec2 s=fract(q)-.5;
   float rim=s.y+.94*s.x*s.x-.38;
   float shine=exp(-abs(rim)*20.);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(.46+.63*s.y)+vec3(.021,.047,.068)*shine,detail);
  `)
 };
}

function invertedHead(){
 const head=new T.Group(),eye=new T.Group();
 head.add(eye);
 const {sweep,build}=anatomy();
 const solid=new T.MeshStandardMaterial({color:0x071320,roughness:.36,metalness:.22,alphaHash:true,fog:false});
 const pupil=new T.MeshBasicMaterial({color:0x020508,fog:false,alphaHash:true});
 const bone=new T.MeshBasicMaterial({color:0xddeeff,fog:false,alphaHash:true});
 function ellipsoid(group,mat,x,y,z,w,h,d){
  const mesh=new T.Mesh(new T.SphereGeometry(1,40,20),mat);
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);group.add(mesh);return mesh
 }
 ellipsoid(head,solid,0,0,0,1.24,.721,.636);
 // Long brow spurs point at the street once the skull turns over.
 for(const side of [-1,1]){
  sweep([[side*.8,.36,.09],[side*1.17,.6,.16],[side*1.25,1.14,.19],[side*1.09,1.59,.2],[side*.92,1.74,.12]],
   [.225,.16,.081,.044,.002],.025,11,26,'armor');
  for(let i=0;i<5;i++){
   const x=.185*i+.07,y=.61-.21*x;
   sweep([[x*side,y,.28],[side*(x+.02),y+.23,.37],[side*(x+.014),y+.56+.48*Math.sin(i*.85),.23],
    [side*(x+.18),y+.95+.65*Math.sin(i*.85),.17],[side*(x+.31),y+.87+.65*Math.sin(i*.85),.27]],
    [.084,.056,.037,.011,.002],.023,7,22)
  }
  for(let row=0;row<6;row++){
   const points=[],rs=[];
   for(let j=0;j<=26;j++){
    const x=j/13-1,curve=Math.sqrt(1-x*x);
    points.push([x*(.98+.045*row),side*(.025+(.28+row*.073)*curve**1.44)+.016*Math.cos(j*3+row),.22+curve*(.423-.052*row)]);
    rs.push(.013+.029*curve+.011*Math.sin(7*j+row))
   }
   sweep(points,rs,row%2?.011:.037,7,53);
  }
 }
 head.add(build());
 const sclera=new T.ShaderMaterial({vertexShader:`
 varying vec3 point;
 void main(){point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec3 point;
 void main(){
  vec2 p=point.xy*vec2(2.91,1.);
  float r=length(p),a=atan(p.y,p.x);
  float fibre=sin(a*108.+3.*sin(a*27.+r*6.))*.095+.061*sin(a*173.);
  vec3 iris=vec3(.42,.62,.73)*(.88+fibre+.19*cos(10.*r));
  vec3 c=mix(iris,vec3(.068,.095,.11),smoothstep(.63,.85,r));
  c=mix(c,vec3(.177,.225,.266),smoothstep(.84,.97,r));
  c*=.25+.75*smoothstep(-.91,-.04,point.y)*smoothstep(.0,.62,point.z);
  gl_FragColor=vec4(c,1.);
 }`});
 const iris=ellipsoid(eye,sclera,0,.002,.492,.994,.33,.261);
 // Pointed corners like the cut in the printed eyelid.
 const pos=iris.geometry.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)*(1-.74*pos.getX(i)**2));
 ellipsoid(eye,pupil,0,.008,.739,.13,.158,.038);
 ellipsoid(eye,bone,.068,-.098,.78,.034,.026,.02);
 head.rotation.order='YXZ';head.rotation.set(.217,.074,pi+.124);
 return {head,eye}
}

export const apparitionDuration=.76;
export function apparition(room,phone,tower){
 const root=new T.Group(),w=tower.width/2;
 root.name='Watcher / opposite roof';
 root.position.set(tower.x,tower.top,tower.front);
 const body=anatomy(),fluke=anatomy();
 carapace(body,w,phone);limbs(body,w,phone);fishTail(fluke,w);
 const shell=body.build(),tail=fluke.build(),{head,eye}=invertedHead();
 scales(shell);scales(tail);
 root.add(shell,tail,head);room.add(root);
 root.visible=false;
 // Desk geometry uses its own render layer. Reuse the same vertices to occlude
 // the lightning without drawing over the window or allocating duplicate buffers.
 const casterMaterial=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide});
 const casters=[],materials=new Set();
 root.traverse(mesh=>{
  if(!mesh.isMesh)return;
  if(mesh.material.alphaHash)materials.add(mesh.material);
  if(mesh.parent!==eye)casters.push(mesh)
 });
 for(const mesh of casters){
  const shadow=new T.Mesh(mesh.geometry,casterMaterial);
  shadow.layers.set(1);shadow.castShadow=true;mesh.add(shadow)
 }
 return age=>{
  root.visible=age>=0&&age<apparitionDuration;
  if(!root.visible)return;
  const fade=Math.min(1,age/.022,(apparitionDuration-age)/.2);
  head.position.set(-1.36,-1.065+.027*Math.sin(6.2*age),1.16);
  head.rotation.z=pi+.19-.137*Math.sin(4.1*age);
  eye.visible=fade>.17;
  eye.scale.y=.07+.93*T.MathUtils.smoothstep(fade,0,.96);
  tail.userData.flex(age);
  for(const mat of materials)mat.opacity=fade
 }
}
