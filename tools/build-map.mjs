/* Rebuilds assets/europe-map.js for the star map.
   cd tools && npm i mapshaper d3-geo
   curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
   mv ne_50m_admin_0_countries.geojson ne50.geojson && node build-map.mjs 15% && mv europe-map.js ../assets/
   (the argument is how much detail mapshaper keeps; 15% gives about 34 KB) */
import fs from 'fs';
import mapshaper from 'mapshaper';
import * as d3 from 'd3-geo';
import {fixWinding} from './fix-winding.mjs';
const SIMP = process.argv[2]||'15%';
const src = JSON.parse(fs.readFileSync('ne50.geojson','utf8'));
for (const f of src.features){ const p=f.properties; let c=p.ISO_A2_EH; if(p.ADM0_A3==='CYN')c='CY'; if(c==='-99')c=null;
  f.properties={code:c,name:p.NAME_EN||p.NAME,lx:p.ADM0_A3==='CYN'?null:p.LABEL_X,ly:p.ADM0_A3==='CYN'?null:p.LABEL_Y}; }
src.features=src.features.filter(f=>f.properties.code);
src.features.sort((a,b)=>(a.properties.lx==null)-(b.properties.lx==null));
fs.writeFileSync('in.json',JSON.stringify(src)); // temporary
const out = await mapshaper.applyCommands(`-i in.json -clip bbox=-40,25,70,75 -dissolve code copy-fields=name,lx,ly -simplify ${SIMP} keep-shapes -o out.json format=geojson`);
const gj = JSON.parse(out['out.json']);
const proj = d3.geoAzimuthalEqualArea().rotate([-10,-52]);
const pts=[[12.5,35.2],[24,34.7],[-24.5,63.3],[-24.5,66.5],[28,71.2],[44.8,39.7],[34.6,34.6],[-9.5,36],[44,58]];
const pp=pts.map(p=>proj(p)); const xs=pp.map(p=>p[0]),ys=pp.map(p=>p[1]);
let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
const padx=(x1-x0)*.02,pady=(y1-y0)*.02;x0-=padx;x1+=padx;y0-=pady;y1+=pady;
const W=1000, k=W/(x1-x0), H=Math.round((y1-y0)*k);
const P = d3.geoAzimuthalEqualArea().rotate([-10,-52]).scale(proj.scale()*k).translate([(proj.translate()[0]-x0)*k,(proj.translate()[1]-y0)*k]).clipExtent([[-2,-2],[W+2,H+2]]);
const path=d3.geoPath(P).digits(1);
const inFrame=([x,y])=>x>=4&&x<=W-4&&y>=4&&y<=H-4;
const rows=[];
for(const f of gj.features){ fixWinding(f);
  let d=path(f); if(!d) continue;
  d=d.replace(/(\d)\.0(?=\D|$)/g,'$1');
  const b=path.bounds(f); const area=path.area(f);
  let a=null; const {lx,ly}=f.properties;
  const ok=pt=>pt&&inFrame(pt)&&d3.geoContains(f,P.invert(pt));
  if(lx!=null){const q=P([lx,ly]); if(ok(q)) a=q;}
  if(!a){const c=path.centroid(f); if(ok(c)) a=c;}
  if(!a){ // nearest interior point to the visible centroid
    const c=path.centroid(f);let best=null,bd=1e9;
    for(let x=b[0][0];x<=b[1][0];x+=Math.max(.5,(b[1][0]-b[0][0])/60))for(let y=b[0][1];y<=b[1][1];y+=Math.max(.5,(b[1][1]-b[0][1])/60)){
      if(!ok([x,y]))continue;const dd=Math.hypot(x-c[0],y-c[1]);if(dd<bd){bd=dd;best=[x,y]}}
    a=best||c;
  }
  const r=v=>Math.round(v*10)/10;
  rows.push([f.properties.code,d,r(a[0]),r(a[1]),r(Math.max(0,b[0][0])),r(Math.max(0,b[0][1])),r(Math.min(W,b[1][0])),r(Math.min(H,b[1][1])),Math.round(area)]);
}
rows.sort((a,b)=>b[8]-a[8]);
const js=`/* Europe for the star map: Natural Earth 1:50m country borders (public domain), clipped to Europe,
   simplified and projected (Lambert azimuthal equal-area, centred 10°E 52°N) into a ${W}×${H} box.
   Each row: [ISO code, SVG path, cluster centre x, y, bbox x0, y0, x1, y1, area]. Built by tools/build-map.mjs. */
window.EUROPE_MAP={w:${W},h:${H},c:${JSON.stringify(rows)}};\n`;
fs.writeFileSync('europe-map.js',js);
console.log(W,H,rows.length,js.length);
