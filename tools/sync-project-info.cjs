/* Update static project facts from data/project-info.json. No runtime network dependency.
   node tools/sync-project-info.cjs           -- update HTML
   node tools/sync-project-info.cjs --check   -- verify committed HTML
*/
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const data=JSON.parse(fs.readFileSync(path.join(root,'data/project-info.json'),'utf8'));
const pages=['index.html','en/index.html','apps/index.html','en/apps/index.html','neposeda/index.html','neposeda/en/index.html','mods/index.html','en/mods/index.html'];
const expected={'neposeda.version':4,'neposeda.platform':6,'freeride.version':2,'freeride.platform':4,'freeride.game':2};
// Continuum copies use the same authoritative facts.
const continuumPages=["origins/continuum/mods/index.html","origins/continuum/apps/index.html","origins/continuum/neposeda/index.html","origins/en/continuum/mods/index.html","origins/en/continuum/apps/index.html","origins/en/continuum/neposeda/index.html"];
if(continuumPages.some(p=>fs.existsSync(path.join(root,p)))){
 for(const p of continuumPages){if(!fs.existsSync(path.join(root,p)))throw Error('Missing Continuum page '+p);pages.push(p)}
 for(const [key,n] of Object.entries({"freeride.platform":2,"freeride.game":2,"freeride.version":2,"neposeda.platform":4,"neposeda.version":4}))expected[key]+=n;
}
const count={};let changed=0;
function escape(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
for(const page of pages){
 const file=path.join(root,page),old=fs.readFileSync(file,'utf8');
 const next=old.replace(/(<span data-project-value="([a-z.]+)">)[^<]*(<\/span>)/g,(_,start,key,end)=>{
  if(!Object.hasOwn(expected,key))throw Error('Unknown field '+key+' in '+page);
  const [project,field]=key.split('.');
  const val=data[project]?.[field];
  if(typeof val!=='string'||!val.trim()||val.length>120)throw Error('Invalid project field '+key);
  count[key]=(count[key]||0)+1;
  return start+escape(val)+end;
 });
 if(/os-app-number|110\s+(?:идей|приключений|ideas|unusual|adventures)/i.test(next))throw Error('Stale catalogue count in '+page);
 if(next!==old){
  changed++;
  if(process.argv.includes('--check'))console.error('Outdated project facts: '+page);
  else fs.writeFileSync(file,next);
 }
}
for(const [key,n] of Object.entries(expected))if(count[key]!==n)throw Error('Expected '+n+' bindings for '+key+', got '+(count[key]||0));
if(process.argv.includes('--check')&&changed)process.exitCode=1;
else console.log('Project facts: '+Object.values(count).reduce((a,b)=>a+b,0)+' bindings in '+pages.length+' static pages; '+changed+' files updated.');
