// YZU v9.3. Ground coordinates are metres. The 11504 plan is rotated from
// geographic north. Facility 43 faces the path from the central roundabout.
// The scene builder imports these same centres and barriers.
const angle=.148, c=Math.cos(angle), s=Math.sin(angle);
export const sportPoint=(u,v)=>[2+c*u-s*v,303+s*u+c*v];
export const courtOffsets=[-33.3,-16.3,.7,17.7,34.7];
export const courtBarriers=[
  // Local centre u/v, full width/depth. Two 4 m entrances on the walk side.
  ['green-wall',-4.5,-18.12,14,.94],
  ['mesh',-38.5,-17.62,21.4,.10],['mesh',0,-17.62,47.6,.10],
  ['mesh',38.5,-17.62,21.4,.10],['mesh',0,17.62,98.4,.10],
  ['mesh',-49.2,0,.10,35.24],['mesh',49.2,0,.10,35.24],
  ...courtOffsets.map(u=>['net',u,.24,12.91,.14]),
];
// Relocate the continuous 64 m hedge away from the road and the main path.
// The planting centres below are also used by the offline generator.
export const plantingRows=[[-29.5,-27.5],[21.5,-28.5]];
export function registerSports(fromMetres,addStaticBox) {
  const [x0,z0]=fromMetres(0,0), [x1,z1]=fromMetres(c,s);
  const factor=Math.hypot(x1-x0,z1-z0),rotationY=Math.atan2(z0-z1,x1-x0);
  for(const [tag,u,v,w,d] of [...courtBarriers,...plantingRows.map(([u,v])=>['hedge',u,v,32.7,1.8])]) {
    const [x,z]=fromMetres(...sportPoint(u,v));
    addStaticBox({x,z,width:w*factor,depth:d*factor,rotationY,tag:'tennis-'+tag});
  }
}
