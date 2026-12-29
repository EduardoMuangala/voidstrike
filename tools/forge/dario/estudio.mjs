// node estudio.mjs <file.glb> <tag> [views]  -> <tag>.png : full front, full back three-quarter, chest, face, side
import {createRequire} from 'module';import fs from 'fs';const {chromium}=createRequire(import.meta.url)('playwright');
const [f,tag,only]=process.argv.slice(2);
const V={corpo:[24,1.0,.0,4.6,24,0],costas:[205,1.0,0,4.6,24,0],peito:[20,1.30,0,1.9,22,0],frente:[0,1.665,0,1.15,16,0],perfil:[78,1.665,0,1.15,16,0],cara:[28,1.665,0,1.15,16,0],calcas:[-28,.55,0,2.7,24,0],lado:[90,1.2,0,2.6,24,0]};
const L=(only?only.split(','):Object.keys(V));
const W=620,H=900;
const html=`<!doctype html><body style="margin:0;background:#777"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><script type="module">
import * as T from 'three';import {GLTFLoader} from '/node_modules/three/examples/jsm/loaders/GLTFLoader.js';import {RoomEnvironment} from '/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(${W},${H});document.body.append(r.domElement);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.72;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
const s=new T.Scene();s.background=new T.Color(0x55585c);s.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;s.environmentIntensity=.4;
const o=(await new GLTFLoader().loadAsync('/modelo.glb')).scene,g=new T.Group();g.add(o);s.add(g);const D=Math.PI/180,B=n=>o.getObjectByName(n);let tri=0;
o.traverse(m=>{if(m.isMesh){tri+=m.geometry.index.count/3;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;const t=m.material;t.metalnessMap=null;t.metalness=0;for(const k of ['map','normalMap','roughnessMap','aoMap'])if(t[k])t[k].anisotropy=8}});
for(const [a,z] of [['armL',-1],['armR',1]])if(B(a)){B(a).rotation.z=z*24*D;B(a).rotation.x=5*D}for(const [a,z] of [['foreL',-1],['foreR',1]])if(B(a)){B(a).rotation.x=-16*D;B(a).rotation.y=z*10*D}
const fl=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshStandardMaterial({color:0x4c4f52,roughness:.9}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;s.add(fl);
const K=(c,i,p,sh)=>{const l=new T.SpotLight(c,i,0,.42,.9,2);l.position.set(...p);l.target.position.set(0,1.0,0);s.add(l,l.target);if(sh){l.castShadow=true;l.shadow.mapSize.set(4096,4096);l.shadow.bias=-.0002;l.shadow.normalBias=.002;l.shadow.radius=4;l.shadow.camera.near=1;l.shadow.camera.far=9}};
K(0xfff0dc,150,[2.4,3.0,3.2],true);K(0xcfe0ff,26,[-3,1.6,2.6]);K(0xffe0c0,90,[-2,2.6,-3],true);
const c=new T.PerspectiveCamera(24,${W/H},.05,30);
window.ver=(yaw,y,x,d,fov)=>{g.rotation.y=yaw*D;c.fov=fov;c.position.set(0,y+.06*d,d);c.lookAt(x,y,0);c.updateProjectionMatrix();s.updateMatrixWorld(true);r.render(s,c)};window.tri=tri;window.pronto=1</script>`;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('ERRO',e.message));
await p.route('**/*',q=>{const u=new URL(q.request().url()).pathname;if(u==='/ver.html')return q.fulfill({contentType:'text/html',body:html});if(u==='/modelo.glb')return q.fulfill({contentType:'model/gltf-binary',body:fs.readFileSync(f)});try{q.fulfill({contentType:'text/javascript',body:fs.readFileSync('/home/user/voidstrike'+u)})}catch{q.fulfill({status:404})}});
await p.goto('http://localhost:9/ver.html');await p.waitForFunction('window.pronto',null,{timeout:50000});
for(const k of L){await p.evaluate(a=>ver(...a),V[k]);await p.screenshot({path:`_${tag}_${k}.png`})}
console.log(tag,'tri',await p.evaluate('tri'),(fs.statSync(f).size/1024|0)+' KB');await b.close();
