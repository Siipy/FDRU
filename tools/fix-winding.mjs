import * as d3 from 'd3-geo';
export function fixWinding(f){
  const g=f.geometry; const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
  for(const poly of polys){ for(let i=0;i<poly.length;i++){
    const ring={type:'Polygon',coordinates:[poly[i]]};
    const big=d3.geoArea(ring)>2*Math.PI; // ring covers more than a hemisphere -> wrong winding
    if(i===0? big : !big) poly[i].reverse();
  }}
}
