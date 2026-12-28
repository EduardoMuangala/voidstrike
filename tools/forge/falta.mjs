// Finds words in the code that are said but not in the list of lines: `node falta.mjs lines.json`. Papers, notices and buttons turn up as well; they are only read.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const {parseAst}=await import(createRequire(import.meta.url).resolve('vite')).then(async v=>v.parseAst?v:await import(createRequire(import.meta.url).resolve('rolldown/parseAst')));
const have=new Set();for(const l of Object.values(JSON.parse(fs.readFileSync(process.argv[2]))))for(const x of l){have.add(x.text);if(x.say)have.add(x.say);for(const t of x.all??[])have.add(t)}
const files=[];const walk=d=>{for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p):p.endsWith('.ts')&&files.push(p)}};walk(new URL('../../src/ops', import.meta.url).pathname);
const got={};const kids=n=>Object.entries(n).filter(([k])=>k!=='type').flatMap(([,v])=>Array.isArray(v)?v:[v]).filter(v=>v&&typeof v==='object'&&v.type);
let src;const words=(n,o=[])=>{if(n.type==='Literal'&&typeof n.value==='string')o.push(n.value);else if(n.type==='TemplateLiteral')o.push(src.slice(n.start,n.end));else kids(n).forEach(c=>words(c,o));return o};
for(const f of files){src=fs.readFileSync(f,'utf8');const ast=parseAst(src,{lang:'ts'},f);
 const put=(k,n,t)=>{if(!/[a-zà-ú]{3,}/i.test(t)||(t.length<9&&!/[!?.]$/.test(t))||have.has(t))return;const g=got[k]??=new Map();if(!g.has(t))g.set(t,path.basename(f)+':'+src.slice(0,n.start).split('\n').length)};
 const v=n=>{if(n.type==='CallExpression'){const e=n.callee,c=e.property?.name??e.name;const A={say:[1,0],aloud:[1],tellAs:[1],tellMe:[0],radio:[0],line:[1],speak:[0,1],shout:[0,1],utter:[0,1],voice:[1]}[c];if(Array.isArray(A))for(const i of A)if(n.arguments[i])for(const t of words(n.arguments[i]))put('CHAMADA '+c,n,t)}
 if(n.type==='Property'){const k=n.key.name??n.key.value;if(['say','lines','says','cry','shout','calls','waves','said','care'].includes(k))for(const t of words(n.value))put('CAMPO '+k,n,t)}
 kids(n).forEach(v)};v(ast)}
for(const k in got){console.log('\n### '+k+' '+got[k].size);got[k].forEach((w,t)=>console.log(w+'  '+t.slice(0,240)))}
