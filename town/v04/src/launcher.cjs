// Rasterize the same vector face used by the compass at launcher sizes.
const fs=require('node:fs'),path=require('node:path');
const {Resvg}=require('../../../work/v4/pwa/node_modules/@resvg/resvg-js');
const template=fs.readFileSync(path.join(__dirname,'emblem.svg'),'utf8');
const dest=process.argv[2];
for(const [name,px,padding] of [['192',192,0],['512',512,0],['mask',512,11],['apple',180,4]]){
 const width=64+2*padding;
 const svg=template.replace('viewBox="0 0 64 64"','viewBox="-'+padding+' -'+padding+' '+width+' '+width+'"')
  .replace('width="64" height="64" rx="15"','x="-'+padding+'" y="-'+padding+'" width="'+width+'" height="'+width+'" rx="0"');
 const png=new Resvg(svg,{fitTo:{mode:'width',value:px}}).render().asPng();
 fs.writeFileSync(path.join(dest,'clock-'+name+'.png'),png);
}
