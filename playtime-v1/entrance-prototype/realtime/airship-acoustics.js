const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t)};

// The hull travels in -Z. Intersect its flight line with the camera's left
// frustum plane (clip.x + clip.w = 0), even while its nose is off screen.
export function airshipAcoustics(position,listener,right,projection,active=true){
 const {x,y,z}=position,m=projection.elements;
 const edge=(m[0]+m[3])*x+(m[4]+m[7])*y+(m[8]+m[11])*z+m[12]+m[15];
 const passed=edge/Math.max(.001,-m[8]-m[11]);
 // Signed metres from the window edge. The hull is about 9 metres long.
 // Build before the nose enters, hold the peak through the crossing, then recede.
 const approach=smooth((passed+13)/13)*smooth((10-z)/3);
 const departure=smooth((passed-3.6)/18);
 const level=active?approach*(1-departure):0;
 const dx=x-listener.x,dy=y-listener.y,dz=z-listener.z;
 const distance=Math.max(1,Math.hypot(dx,dy,dz));
 const direction=(dx*right.x+dy*right.y+dz*right.z)/distance;
 const travel=smooth((passed+4)/15);
 const radialVelocity=-1.8*dz/distance;
 return {
  distance,level,
  pan:clamp(direction*.72-.41+.63*travel,-.93,.64),
  cutoff:420+level*2440,
  doppler:(1.14-.27*travel)*343/(343+radialVelocity)
 }
}
