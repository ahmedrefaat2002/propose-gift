import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* -------------------------------------------------------
   EVER TIDE — Ahmed & Victoria
   Browser-based 3D island scene. No external 3D assets.
-------------------------------------------------------- */

const scene = new THREE.Scene();
const skyColor = new THREE.Color(0x071525);
function createSkyTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=512;
  const context=canvas.getContext('2d');
  const gradient=context.createLinearGradient(0,0,0,canvas.height);
  gradient.addColorStop(0,'#030817');
  gradient.addColorStop(.12,'#071329');
  gradient.addColorStop(.16,'#0b1c34');
  gradient.addColorStop(.2,'#102b42');
  gradient.addColorStop(.245,'#17394c');
  gradient.addColorStop(.3,'#123044');
  gradient.addColorStop(.38,'#0b2236');
  gradient.addColorStop(1,'#061525');
  context.fillStyle=gradient;
  context.fillRect(0,0,canvas.width,canvas.height);

  context.save();
  context.filter='blur(24px)';
  context.fillStyle='rgba(139,181,215,.12)';
  for (const [x,y,width,height] of [[115,142,180,25],[350,165,220,20],[675,136,185,24],[900,174,170,22]]) {
    context.beginPath();
    context.ellipse(x,y,width/2,height/2,0,0,Math.PI*2);
    context.fill();
  }
  context.restore();

  for (let i=0;i<220;i++) {
    const x=Math.random()*canvas.width;
    const y=Math.random()*175;
    const radius=.5+Math.random()*1.25;
    context.globalAlpha=.35+Math.random()*.55;
    context.fillStyle='#fff1d2';
    context.beginPath();
    context.arc(x,y,radius,0,Math.PI*2);
    context.fill();
  }
  context.globalAlpha=1;

  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}
scene.background = createSkyTexture();
scene.fog = new THREE.Fog(skyColor, 38, 105);

const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 150);
camera.position.set(0, 8.5, 23);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
document.body.appendChild(renderer.domElement);

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.target.set(0, 1.25, -4);
orbit.enableDamping = true;
orbit.dampingFactor = 0.055;
orbit.maxPolarAngle = Math.PI * 0.49;
orbit.minDistance = 5;
orbit.maxDistance = 34;
orbit.update();

const hemi = new THREE.HemisphereLight(0x829ac8, 0x18202d, 0.8);
scene.add(hemi);
const moonLight = new THREE.DirectionalLight(0x91b6ff, 1.15);
moonLight.position.set(-7, 12, 7);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.left = -22;
moonLight.shadow.camera.right = 22;
moonLight.shadow.camera.top = 22;
moonLight.shadow.camera.bottom = -22;
scene.add(moonLight);

const mat = (color, roughness = 0.85, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });

const materials = {
  sand: mat(0x78634e),
  wetSand: mat(0x453943),
  sea: new THREE.MeshStandardMaterial({ color: 0x0b4352, roughness: 0.24, metalness: 0.2, emissive: 0x031722 }),
  deepSea: mat(0x071c2b),
  wood: mat(0x50352f),
  woodLight: mat(0x956044),
  leaf: mat(0x193b35),
  leafLight: mat(0x356344),
  stone: mat(0x8b8179),
  white: mat(0xe4ddca),
  lanternGlass: new THREE.MeshStandardMaterial({ color: 0xffc76a, emissive: 0xff951f, emissiveIntensity: 3.4, roughness: 0.28 }),
  lanternFrame: mat(0x382820)
};

function mesh(geometry, material, parent = scene, position = [0,0,0]) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...position);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function box(parent, size, material, position) {
  return mesh(new THREE.BoxGeometry(...size), material, parent, position);
}
function sphere(parent, radius, material, position, scale = [1,1,1]) {
  const m = mesh(new THREE.SphereGeometry(radius, 20, 16), material, parent, position);
  m.scale.set(...scale);
  return m;
}

/* Moon above the twilight horizon */
const moonDisc = new THREE.Mesh(
  new THREE.SphereGeometry(0.62, 32, 24),
  new THREE.MeshBasicMaterial({ color: 0xe4ebff })
);
moonDisc.position.set(5.5, 7.5, -26);
scene.add(moonDisc);

/* Sand island */
const island = mesh(new THREE.CylinderGeometry(15, 16, 0.7, 80), materials.sand, scene, [0, -0.42, 0]);
island.scale.z = 0.72;
island.receiveShadow = true;

/* Sea plane */
const seaGeometry = new THREE.PlaneGeometry(180, 180, 90, 90);
const sea = new THREE.Mesh(seaGeometry, materials.sea);
sea.rotation.x = -Math.PI / 2;
sea.position.set(0, -0.13, -16);
sea.receiveShadow = true;
scene.add(sea);
const seaBase = mesh(new THREE.CylinderGeometry(90, 90, 0.12, 64), materials.deepSea, scene, [0,-0.26,-16]);
seaBase.visible = false;
const seaOriginal = seaGeometry.attributes.position.array.slice();

/* Wet shoreline ribbon */
const shore = mesh(new THREE.TorusGeometry(11.3, 0.12, 8, 100), materials.wetSand, scene, [0,-0.015,0]);
shore.rotation.x = Math.PI/2;
shore.scale.set(1.25,0.77,1);

/* Wooden pier extending toward sea */
const pier = new THREE.Group();
scene.add(pier);
for (let i=0; i<43; i++) {
  box(pier, [4.6,0.16,0.48], i%2 ? materials.wood : materials.woodLight, [0,0.06,4.5-i*0.5]);
}
for (const x of [-1.65,1.65]) {
  for (let z=4; z>-17; z-=1.8) {
    mesh(new THREE.CylinderGeometry(.09,.12,1,10), materials.wood, pier, [x,-.36,z]);
  }
}

/* Palm trees with curved-looking trunks and fronds */
const palmGroups = [];
function createPalm(x,z,scale=1,lean=0.12) {
  const group = new THREE.Group();
  group.position.set(x,0,z);
  group.scale.setScalar(scale);
  group.rotation.z = lean;
  scene.add(group);
  const trunk = mesh(new THREE.CylinderGeometry(.13,.23,3.2,12), materials.wood, group, [0,1.6,0]);
  trunk.rotation.z = -0.10;
  for (let i=0; i<8; i++) {
    const angle = i*Math.PI/4;
    const pivot = new THREE.Group();
    pivot.position.set(0,3.12,0);
    pivot.rotation.y = angle;
    group.add(pivot);
    const frond = mesh(new THREE.ConeGeometry(.24,2.65,8), i%2 ? materials.leaf : materials.leafLight, pivot, [0.12,-.38,1.0]);
    frond.rotation.x = Math.PI/2.45;
    frond.rotation.z = Math.PI/2;
    frond.scale.set(1,1,0.42);
  }
  palmGroups.push(group);
}
createPalm(-6,-1,1.25,-.12);
createPalm(6,-2,1.1,.10);
createPalm(-7,5,.85,.12);
createPalm(7,5,.9,-.12);

/* Small tropical plants */
for (let i=0; i<35; i++) {
  const a = Math.random()*Math.PI*2;
  const r = 8.2 + Math.random()*3.3;
  const x = Math.cos(a)*r, z = Math.sin(a)*r*.72;
  const plant = new THREE.Group();
  plant.position.set(x,0,z);
  scene.add(plant);
  for(let j=0;j<5;j++) {
    const leaf = mesh(new THREE.ConeGeometry(.12,.65,6), materials.leafLight, plant,
      [Math.cos(j*1.25)*.18,.28,Math.sin(j*1.25)*.18]);
    leaf.rotation.z = Math.cos(j*1.25)*.45;
    leaf.rotation.x = Math.sin(j*1.25)*.45;
  }
  sphere(plant,.10,mat(i%2 ? 0xffa3a6 : 0xffe1a0),[0,.45,0]);
}

/* Bright flower beds around the beach and boardwalk */
const flowerGroups=[];
const flowerStemMaterial=mat(0x315c40);
const flowerCenterMaterial=mat(0xffd05c);
function createFlowerbed(x,z,scale,color) {
  const group=new THREE.Group();
  group.position.set(x,0,z);
  group.scale.setScalar(scale);
  scene.add(group);
  const petals=mat(color);
  const stem=mesh(new THREE.CylinderGeometry(.018,.026,.48,6),flowerStemMaterial,group,[0,.24,0]);
  stem.castShadow=false;
  stem.receiveShadow=false;
  for (const side of [-1,1]) {
    const leaf=sphere(group,.12,flowerStemMaterial,[side*.09,.24,0],[1,.35,.55]);
    leaf.rotation.z=side*.45;
    leaf.castShadow=false;
    leaf.receiveShadow=false;
  }
  for (let i=0;i<5;i++) {
    const angle=i*Math.PI*2/5;
    const petal=sphere(group,.09,petals,[Math.cos(angle)*.095,.52+Math.sin(angle)*.095,.015],[1,.55,.55]);
    petal.castShadow=false;
    petal.receiveShadow=false;
  }
  const center=sphere(group,.055,flowerCenterMaterial,[0,.52,.075]);
  center.castShadow=false;
  center.receiveShadow=false;
  flowerGroups.push({group,phase:Math.random()*Math.PI*2});
}
const flowerColors=[0xff668a,0xffd1e0,0xffc04e,0xb99aff,0xfff0cc];
let flowerCount=0;
for (let i=0;i<220 && flowerCount<88;i++) {
  const angle=Math.random()*Math.PI*2;
  const radius=8.5+Math.random()*5;
  const x=Math.cos(angle)*radius;
  const z=Math.sin(angle)*radius*.72;
  const onPier=Math.abs(x)<3.1 && z>-17 && z<5;
  const byJeep=x>5.1 && x<10.5 && z>-.5 && z<5.5;
  const byBench=x>-4.5 && x<-1.5 && z>1.5 && z<3.8;
  if (onPier || byJeep || byBench) continue;
  createFlowerbed(x,z,.65+Math.random()*.55,flowerColors[i%flowerColors.length]);
  flowerCount++;
}
for (let z=3.5;z>-8;z-=2.3) {
  createFlowerbed(-3.8,z,.8,flowerColors[Math.floor(Math.random()*flowerColors.length)]);
  createFlowerbed(3.8,z,.8,flowerColors[Math.floor(Math.random()*flowerColors.length)]);
}

/* A heart-shaped floral arch framing the couple */
const flowerHeart=new THREE.Group();
flowerHeart.position.set(0,0,-2.2);
scene.add(flowerHeart);
const heartPoints=[];
for (let i=0;i<120;i++) {
  const angle=i/120*Math.PI*2;
  const x=16*Math.pow(Math.sin(angle),3)*.15;
  const y=(13*Math.cos(angle)-5*Math.cos(2*angle)-2*Math.cos(3*angle)-Math.cos(4*angle)+17)*.14;
  heartPoints.push(new THREE.Vector3(x,y,0));
}
const heartCurve=new THREE.CatmullRomCurve3(heartPoints,true,'catmullrom',.5);
mesh(new THREE.TubeGeometry(heartCurve,180,.075,10,true),mat(0x396044,.82),flowerHeart);
const heartPetalMaterials=[0xff547c,0xffb3c5,0xffd26a,0xffe6ee].map(color=>
  new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.24,roughness:.72})
);
const heartCenterMaterial=new THREE.MeshStandardMaterial({color:0xffd767,emissive:0xff9d35,emissiveIntensity:.35});
for (let i=0;i<72;i++) {
  const point=heartCurve.getPointAt(i/72);
  const blossom=new THREE.Group();
  blossom.position.copy(point);
  blossom.position.z=.09;
  blossom.scale.setScalar(.58+Math.random()*.2);
  flowerHeart.add(blossom);
  const petalMaterial=heartPetalMaterials[i%heartPetalMaterials.length];
  for (let petalIndex=0;petalIndex<5;petalIndex++) {
    const angle=petalIndex*Math.PI*2/5;
    const petal=sphere(blossom,.08,petalMaterial,[Math.cos(angle)*.075,Math.sin(angle)*.075,.025],[1,.65,.6]);
    petal.castShadow=false;
    petal.receiveShadow=false;
  }
  const center=sphere(blossom,.045,heartCenterMaterial,[0,0,.075]);
  center.castShadow=false;
  center.receiveShadow=false;
  flowerGroups.push({group:blossom,phase:Math.random()*Math.PI*2});
}

/* Lanterns along the pier */
const lanternLights=[];
function lantern(x,z) {
  const g = new THREE.Group();
  g.position.set(x,0,z);
  scene.add(g);
  box(g,[.48,.12,.48],materials.woodLight,[0,.17,0]);
  box(g,[.3,.42,.3],materials.lanternGlass,[0,.45,0]);
  for (const side of [-1,1]) {
    box(g,[.055,.52,.055],materials.lanternFrame,[side*.18,.45,side*.18]);
    box(g,[.055,.52,.055],materials.lanternFrame,[side*.18,.45,-side*.18]);
  }
  box(g,[.48,.1,.48],materials.woodLight,[0,.73,0]);
  const light=new THREE.PointLight(0xffa54c,2.7,6,2);
  light.position.set(0,.48,0);
  g.add(light);
  lanternLights.push({light,phase:Math.random()*Math.PI*2});
}
for (let z=3.5;z>-16;z-=3.5) {
  lantern(-2.75,z);
  lantern(2.75,z);
}

/* Overwater villas inspired by the Maldives */
function createVilla(x,z,walkwayDirection) {
  const villa = new THREE.Group();
  villa.position.set(x,0,z);
  scene.add(villa);
  box(villa,[3.2,.2,2.5],materials.woodLight,[0,.24,0]);
  for (const px of [-1.25,1.25]) {
    for (const pz of [-.9,.9]) {
      mesh(new THREE.CylinderGeometry(.08,.11,1.05,10),materials.wood,villa,[px,-.32,pz]);
    }
  }
  box(villa,[1.75,1.05,1.5],materials.wood,[0,.86,0]);
  const windowMaterial=new THREE.MeshStandardMaterial({color:0xffd38c,emissive:0xff8a30,emissiveIntensity:2.4});
  box(villa,[.62,.65,.08],windowMaterial,[0,.74,.77]);
  const roof = mesh(new THREE.ConeGeometry(1.55,.85,4),materials.woodLight,villa,[0,1.8,0]);
  roof.rotation.y=Math.PI/4;
  box(villa,[4,.14,.42],materials.woodLight,[walkwayDirection*3,.24,0]);
  for (const offset of [1.5,4.2]) {
    mesh(new THREE.CylinderGeometry(.06,.08,.9,8),materials.wood,villa,[walkwayDirection*offset,-.23,0]);
  }
  const interiorLight=new THREE.PointLight(0xffaa55,2.2,9,2);
  interiorLight.position.set(0,1,.8);
  villa.add(interiorLight);
}
createVilla(-9,-17,1);
createVilla(9,-17,-1);

/* A timber welcome arch at the end of the lantern-lit pier */
const welcomeArch=new THREE.Group();
welcomeArch.position.z=-15.3;
scene.add(welcomeArch);
for (const x of [-1.9,1.9]) {
  box(welcomeArch,[.2,2.8,.22],materials.woodLight,[x,1.4,0]);
  const cap=mesh(new THREE.SphereGeometry(.16,12,10),materials.lanternGlass,welcomeArch,[x,2.9,0]);
  cap.castShadow=false;
}
mesh(new THREE.TorusGeometry(1.9,.13,10,32,Math.PI),materials.woodLight,welcomeArch,[0,2.8,0]);
box(welcomeArch,[4.1,.2,.3],materials.woodLight,[0,2.8,0]);

/* A tiny beach bench */
const bench = new THREE.Group();
scene.add(bench);
box(bench,[2.1,.16,.55],materials.woodLight,[-3,.55,2.5]);
box(bench,[2.1,.65,.14],materials.wood,[-3,.9,2.75]);
for (const x of [-3.8,-2.2]) {
  box(bench,[.14,.65,.14],materials.wood,[x,.25,2.5]);
}

/* Candlelit dinner for two, set beside the flower-lined pier */
const dinnerTable=new THREE.Group();
dinnerTable.position.set(-6.5,0,1.2);
scene.add(dinnerTable);
const dinnerWood=mat(0x51352f,.55);
const dinnerCloth=mat(0xf0dfc5,.92);
const dinnerGold=mat(0xd2a35f,.38,{metalness:.55});
const dinnerPlate=mat(0xfff0d7,.35);
const dinnerFood=mat(0xc87842,.72);
const dinnerDrink=mat(0xd96b87,.28,{transparent:true,opacity:.8});
mesh(new THREE.CylinderGeometry(.13,.25,.86,16),dinnerWood,dinnerTable,[0,.48,0]);
mesh(new THREE.CylinderGeometry(.45,.6,.12,24),dinnerWood,dinnerTable,[0,.12,0]);
mesh(new THREE.CylinderGeometry(1.18,1.18,.16,48),dinnerWood,dinnerTable,[0,.98,0]);
mesh(new THREE.CylinderGeometry(1.17,1.17,.045,48),dinnerCloth,dinnerTable,[0,1.085,0]);
const clothTrim=mesh(new THREE.TorusGeometry(1.12,.025,8,48),dinnerGold,dinnerTable,[0,1.11,0]);
clothTrim.rotation.x=Math.PI/2;

function diningChair(x,yaw) {
  const chair=new THREE.Group();
  chair.position.set(x,0,0);
  chair.rotation.y=yaw;
  dinnerTable.add(chair);
  box(chair,[.72,.13,.72],dinnerWood,[0,.53,0]);
  box(chair,[.72,.78,.13],dinnerWood,[0,.95,-.34]);
  for (const cx of [-.27,.27]) {
    for (const cz of [-.26,.26]) box(chair,[.1,.55,.1],dinnerWood,[cx,.28,cz]);
  }
}
diningChair(-1.55,Math.PI/2);
diningChair(1.55,-Math.PI/2);

for (const x of [-.55,.55]) {
  const plate=mesh(new THREE.CylinderGeometry(.25,.25,.035,28),dinnerPlate,dinnerTable,[x,1.14,0]);
  const rim=mesh(new THREE.TorusGeometry(.205,.014,6,28),dinnerGold,dinnerTable,[x,1.165,0]);
  rim.rotation.x=Math.PI/2;
  sphere(dinnerTable,.15,dinnerFood,[x,1.23,0],[1.3,.42,.9]);
  sphere(dinnerTable,.055,mat(0x79a64e),[x-.13,1.22,.1],[1,.5,1]);
  sphere(dinnerTable,.05,mat(0xe4b84f),[x+.12,1.22,-.1],[1,.5,1]);

  const glassX=x*1.43;
  mesh(new THREE.CylinderGeometry(.012,.018,.16,8),dinnerGold,dinnerTable,[glassX,1.25,.25]);
  mesh(new THREE.CylinderGeometry(.07,.07,.018,12),dinnerGold,dinnerTable,[glassX,1.17,.25]);
  sphere(dinnerTable,.12,dinnerDrink,[glassX,1.38,.25],[.82,1,.82]);
}

for (const x of [-.2,.2]) {
  mesh(new THREE.CylinderGeometry(.07,.08,.2,12),dinnerCloth,dinnerTable,[x,1.2,-.33]);
  const flame=sphere(dinnerTable,.055,materials.lanternGlass,[x,1.33,-.33],[.65,1.25,.65]);
  flame.castShadow=false;
  const candleLight=new THREE.PointLight(0xffa653,1.8,4,2);
  candleLight.position.set(x,1.38,-.33);
  dinnerTable.add(candleLight);
  lanternLights.push({light:candleLight,phase:Math.random()*Math.PI*2});
}
const vase=mesh(new THREE.CylinderGeometry(.09,.15,.28,12),dinnerGold,dinnerTable,[0,1.25,.34]);
for (let i=0;i<3;i++) {
  const angle=i*Math.PI*2/3;
  const x=Math.cos(angle)*.14;
  const z=.34+Math.sin(angle)*.14;
  mesh(new THREE.CylinderGeometry(.012,.018,.32,6),flowerStemMaterial,dinnerTable,[x,1.48,z]);
  sphere(dinnerTable,.095,heartPetalMaterials[i],[x,1.67,z],[1,.8,.8]);
  for (let petalIndex=0;petalIndex<5;petalIndex++) {
    const petalAngle=petalIndex*Math.PI*2/5;
    sphere(dinnerTable,.045,heartPetalMaterials[i],[x+Math.cos(petalAngle)*.07,1.67+Math.sin(petalAngle)*.05,z+.025],[1,.7,.7]);
  }
}

/* A parked, open-top Jeep Wrangler-style 4x4 */
const jeep=new THREE.Group();
jeep.position.set(8,0,1.2);
scene.add(jeep);
const jeepPaint=mat(0x426b4c,.38,{metalness:.35});
const jeepTrim=mat(0x1b2425,.45,{metalness:.25});
const tireMaterial=mat(0x101719,.9);
const wheelRimMaterial=mat(0xb9a77d,.36,{metalness:.65});
const jeepGlass=new THREE.MeshStandardMaterial({color:0x9bd5dc,roughness:.18,metalness:.25,transparent:true,opacity:.48});
box(jeep,[2.35,.36,3.8],jeepPaint,[0,.79,0]);
box(jeep,[2.25,.42,1.25],jeepPaint,[0,1.12,1.02]);
box(jeep,[2.2,.44,.95],jeepPaint,[0,1.12,-1.32]);
box(jeep,[1.95,.08,.08],jeepTrim,[0,1.28,.6]);
const windshield=mesh(new THREE.PlaneGeometry(1.92,.78),jeepGlass,jeep,[0,1.73,.62]);
windshield.rotation.x=.14;
for (const x of [-.92,.92]) {
  box(jeep,[.09,1.12,.1],jeepTrim,[x,1.82,.58]);
  box(jeep,[.09,1.1,.1],jeepTrim,[x,1.82,-.78]);
}
box(jeep,[1.95,.1,.1],jeepTrim,[0,2.38,-.78]);
box(jeep,[2.3,.16,.22],jeepTrim,[0,.62,1.98]);
box(jeep,[2.3,.13,.2],jeepTrim,[0,.62,-1.95]);

for (const x of [-.55,.55]) {
  box(jeep,[.55,.62,.48],mat(0x473b32),[x,1.34,-.38]);
  box(jeep,[.55,.22,.52],mat(0x6b5140),[x,1.05,-.42]);
}
const steeringWheel=mesh(new THREE.TorusGeometry(.23,.035,8,20),jeepTrim,jeep,[0,1.48,.28]);
steeringWheel.rotation.x=.16;

for (const x of [-.78,-.52,-.26,0,.26,.52,.78]) {
  box(jeep,[.075,.32,.045],jeepTrim,[x,1.02,1.67]);
}
const headlightMaterial=new THREE.MeshStandardMaterial({color:0xffe6a8,emissive:0xffb84f,emissiveIntensity:3});
for (const x of [-.83,.83]) {
  const headlight=sphere(jeep,.16,headlightMaterial,[x,1.18,1.72],[1,.85,.4]);
  headlight.castShadow=false;
  const beam=new THREE.PointLight(0xffc56a,2.2,8,2);
  beam.position.set(x,1.15,1.95);
  jeep.add(beam);
}

for (const x of [-1.12,1.12]) {
  for (const z of [-1.22,1.22]) {
    const wheel=new THREE.Group();
    wheel.position.set(x,.55,z);
    jeep.add(wheel);
    const tire=mesh(new THREE.CylinderGeometry(.49,.49,.34,24),tireMaterial,wheel,[0,0,0]);
    tire.rotation.z=Math.PI/2;
    for (const side of [-.19,.19]) {
      const rim=mesh(new THREE.TorusGeometry(.3,.045,8,20),wheelRimMaterial,wheel,[side,0,0]);
      rim.rotation.y=Math.PI/2;
      const hub=mesh(new THREE.CylinderGeometry(.17,.17,.035,16),jeepTrim,wheel,[side*1.12,0,0]);
      hub.rotation.z=Math.PI/2;
    }
    box(jeep,[.42,.15,.68],jeepPaint,[x,1.02,z]);
  }
}
const spareTire=mesh(new THREE.CylinderGeometry(.38,.38,.26,20),tireMaterial,jeep,[0,1.28,-1.88]);
spareTire.rotation.x=Math.PI/2;
const spareRim=mesh(new THREE.CylinderGeometry(.19,.19,.28,16),wheelRimMaterial,jeep,[0,1.28,-1.88]);
spareRim.rotation.x=Math.PI/2;

/* An animated skywriter plane towing a readable love banner */
function createSkyBanner() {
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=192;
  const context=canvas.getContext('2d');
  context.fillStyle='#fff0c8';
  context.beginPath();
  context.roundRect(10,12,1004,168,28);
  context.fill();
  context.strokeStyle='#9d3e42';
  context.lineWidth=10;
  context.stroke();
  context.fillStyle='#7d263f';
  context.font='bold 78px Arial';
  context.textAlign='center';
  context.textBaseline='middle';
  context.fillText('I LOVE U VICTORIA',512,98);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const banner=new THREE.Sprite(new THREE.SpriteMaterial({
    map:texture,
    transparent:true,
    depthWrite:false,
    toneMapped:false
  }));
  banner.scale.set(5.8,1.08,1);
  banner.position.set(-5.3,.1,0);
  return banner;
}
const skyPlane=new THREE.Group();
scene.add(skyPlane);
const planePaint=mat(0xffc65d,.38,{metalness:.28});
const planeTrim=mat(0x653c3c,.45);
const planeGlass=new THREE.MeshStandardMaterial({color:0x9dcbd2,roughness:.2,metalness:.25,transparent:true,opacity:.8});
const fuselage=mesh(new THREE.CylinderGeometry(.16,.19,2.8,12),planePaint,skyPlane,[0,0,0]);
fuselage.rotation.z=-Math.PI/2;
const nose=mesh(new THREE.ConeGeometry(.19,.48,12),planeTrim,skyPlane,[1.58,0,0]);
nose.rotation.z=-Math.PI/2;
box(skyPlane,[.3,.09,3.7],planePaint,[0,.02,0]);
box(skyPlane,[.2,.07,1.3],planePaint,[-1.08,.05,0]);
box(skyPlane,[.55,.52,.09],planeTrim,[-1.08,.3,0]);
const cockpit=sphere(skyPlane,.3,planeGlass,[.15,.18,0],[1.2,.7,.56]);
cockpit.castShadow=false;
const propeller=new THREE.Group();
propeller.position.set(1.82,0,0);
skyPlane.add(propeller);
box(propeller,[.08,.9,.1],planeTrim,[0,0,0]);
box(propeller,[.08,.1,.9],planeTrim,[0,0,0]);
const towLine=mesh(new THREE.CylinderGeometry(.018,.018,2.15,6),materials.white,skyPlane,[-2.05,.08,0]);
towLine.rotation.z=Math.PI/2;
skyPlane.add(createSkyBanner());
const skyPlaneFlight={progress:0,active:false,delay:2.5};
skyPlane.visible=false;
function startSkyPlaneFlyby() {
  skyPlaneFlight.progress=0;
  skyPlaneFlight.active=true;
  skyPlane.visible=true;
}
function updateSkyPlane(dt,time) {
  if (!skyPlaneFlight.active) {
    skyPlaneFlight.delay-=dt;
    if (skyPlaneFlight.delay<=0) startSkyPlaneFlyby();
    else return;
  }
  skyPlaneFlight.progress+=dt/18;
  const progress=THREE.MathUtils.clamp(skyPlaneFlight.progress,0,1);
  skyPlane.position.set(
    THREE.MathUtils.lerp(-24,24,progress),
    6.3+Math.sin(progress*Math.PI*4)*.22,
    -13
  );
  skyPlane.rotation.y=-.24;
  skyPlane.rotation.z=Math.sin(time*.0015)*.025;
  propeller.rotation.x=time*.045;
  if (progress>=1) {
    skyPlane.visible=false;
    skyPlaneFlight.active=false;
    skyPlaneFlight.delay=13;
  }
}

/* Characters */
function makeCharacter({ name, hairColor, skinColor, shirtColor, pantsColor, shoeColor, longHair=false }) {
  const root = new THREE.Group();
  const skin=mat(skinColor,.78);
  const hair=mat(hairColor,.78);
  const shirt=mat(shirtColor,.72);
  const pants=mat(pantsColor,.82);
  const shoes=mat(shoeColor,.7);
  const dark=mat(0x241c20,.65);
  const eyeWhite=mat(0xfff8ed,.4);
  const mouthMaterial=mat(0x6b393b,.75);

  const torso=mesh(new THREE.CapsuleGeometry(.3,.55,8,16),shirt,root,[0,1.48,0]);
  torso.scale.set(1,.98,.78);
  mesh(new THREE.CapsuleGeometry(.24,.18,6,12),pants,root,[0,1.02,0]);
  mesh(new THREE.CapsuleGeometry(.09,.16,6,12),skin,root,[0,1.98,0]);

  const head=new THREE.Group();
  head.position.set(0,2.27,0);
  root.add(head);
  sphere(head,.285,skin,[0,0,.015],[.94,1.08,.88]);
  sphere(head,.31,hair,[0,.18,-.035],[1.02,.66,1]);
  for(let i=0;i<7;i++) {
    sphere(head,.078,hair,[-.22+i*.073,.25,.145],[1,.82,1]);
  }
  if (longHair) {
    sphere(head,.27,hair,[0,-.04,-.2],[1.05,1.15,.68]);
    for (const x of [-.23,.23]) {
      mesh(new THREE.CapsuleGeometry(.075,.44,6,10),hair,head,[x,-.42,-.11]);
    }
  } else {
    for(let i=0;i<5;i++) {
      sphere(head,.075,hair,[-.19+i*.095,.29,-.035],[1,.8,1]);
    }
  }

  const eyes=[];
  for(const x of [-.105,.105]) {
    const white=sphere(head,.04,eyeWhite,[x,.025,.264],[.88,1,.48]);
    const pupil=sphere(head,.021,dark,[x,.022,.286],[.9,1,.5]);
    eyes.push({white,pupil});
  }
  for (const x of [-.27,.27]) sphere(head,.065,skin,[x,-.015,0],[.7,1,.7]);
  sphere(head,.043,skin,[0,-.07,.277],[1,1.1,.82]);
  const smile=sphere(head,.052,mouthMaterial,[0,-.14,.255],[1,.28,.3]);

  function makeArm(side) {
    const arm=new THREE.Group();
    arm.position.set(side*.37,1.78,0);
    root.add(arm);
    sphere(arm,.13,shirt,[0,0,0],[1,.95,1]);
    mesh(new THREE.CapsuleGeometry(.105,.32,6,12),shirt,arm,[0,-.2,0]);
    const elbow=new THREE.Group();
    elbow.position.set(0,-.4,0);
    arm.add(elbow);
    mesh(new THREE.CapsuleGeometry(.078,.29,6,12),skin,elbow,[0,-.18,.005]);
    sphere(elbow,.086,skin,[0,-.4,.035],[1,.9,.85]);
    return {arm,elbow};
  }
  const leftArmRig=makeArm(-1);
  const rightArmRig=makeArm(1);
  const leftArm=leftArmRig.arm, rightArm=rightArmRig.arm;
  const leftElbow=leftArmRig.elbow, rightElbow=rightArmRig.elbow;

  const leftLeg=new THREE.Group(); leftLeg.position.set(-.17,1.12,0); root.add(leftLeg);
  const rightLeg=new THREE.Group(); rightLeg.position.set(.17,1.12,0); root.add(rightLeg);
  for (const leg of [leftLeg,rightLeg]) {
    mesh(new THREE.CapsuleGeometry(.13,.31,6,12),pants,leg,[0,-.2,0]);
  }
  const leftKnee=new THREE.Group(); leftKnee.position.set(0,-.41,0); leftLeg.add(leftKnee);
  const rightKnee=new THREE.Group(); rightKnee.position.set(0,-.41,0); rightLeg.add(rightKnee);
  for (const knee of [leftKnee,rightKnee]) {
    mesh(new THREE.CapsuleGeometry(.105,.3,6,12),pants,knee,[0,-.2,0]);
    sphere(knee,.15,shoes,[0,-.4,.11],[1,.62,1.45]);
  }

  root.userData={name,torso,leftArm,rightArm,leftElbow,rightElbow,leftLeg,rightLeg,leftKnee,rightKnee,head,eyes,smile};
  return root;
}

const ahmed = makeCharacter({
  name:'Ahmed', hairColor:0x211a1a, skinColor:0xc98d68,
  shirtColor:0xc92d43, pantsColor:0x25232b, shoeColor:0x60402f
});
const victoria = makeCharacter({
  name:'Victoria', hairColor:0x171313, skinColor:0xf0c5a6,
  shirtColor:0xc92d43, pantsColor:0xf0e5d6, shoeColor:0xd5c8bd, longHair:true
});
scene.add(ahmed,victoria);
ahmed.position.set(-1.35,0,.65);
victoria.position.set(1.35,0,.65);

/* Small hand-held flower bouquet and proposal ring */
function makeBouquet() {
  const bouquet = new THREE.Group();
  bouquet.position.set(0,-.63,.16);
  bouquet.visible=false;
  const stemMaterial=mat(0x39734a);
  const roseMaterial=mat(0xd83e5b);
  const wrapperMaterial=mat(0xe8cba8);
  mesh(new THREE.ConeGeometry(.22,.48,6),wrapperMaterial,bouquet,[0,-.25,0]).rotation.z=Math.PI;
  for (const [x,y,z] of [[-.12,.2,0],[0,.3,.03],[.12,.2,0]]) {
    mesh(new THREE.CylinderGeometry(.012,.018,.42,6),stemMaterial,bouquet,[x,-.02,z]);
    sphere(bouquet,.105,roseMaterial,[x,y,z],[1,.85,.85]);
    for (let i=0;i<5;i++) {
      const angle=i*Math.PI*2/5;
      sphere(bouquet,.055,roseMaterial,[x+Math.cos(angle)*.075,y+Math.sin(angle)*.055,z+.045],[1,.8,.65]);
    }
  }
  return bouquet;
}
const bouquet=makeBouquet();
ahmed.userData.rightArm.add(bouquet);

const ringBox=new THREE.Group();
ringBox.position.set(0,-.66,.19);
ringBox.scale.setScalar(1.4);
ringBox.visible=false;
ahmed.userData.rightArm.add(ringBox);
box(ringBox,[.25,.14,.22],mat(0x7d263f),[0,-.02,0]);
box(ringBox,[.27,.055,.24],mat(0xb78a52),[0,.07,0]);
const ring=mesh(new THREE.TorusGeometry(.065,.014,8,20),mat(0xffdf8a),ringBox,[0,.15,.035]);
ring.rotation.x=.25;

/* Name labels */
function nameLabel(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width=512; canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='rgba(43,35,46,.78)';
  ctx.beginPath(); ctx.roundRect(65,18,382,88,35); ctx.fill();
  ctx.fillStyle=color; ctx.font='bold 42px Arial'; ctx.textAlign='center';
  ctx.fillText(text,256,76);
  const texture=new THREE.CanvasTexture(canvas);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));
  sprite.scale.set(1.65,.42,1);
  return sprite;
}
const ahmedLabel=nameLabel('Ahmed','#ffffff');
const victoriaLabel=nameLabel('Victoria','#ffd9dc');
ahmed.add(ahmedLabel); ahmedLabel.position.set(0,3.15,0);
victoria.add(victoriaLabel); victoriaLabel.position.set(0,3.15,0);

/* Floating heart particles for romantic moments */
const hearts=[];
function makeHeart() {
  const shape = new THREE.Shape();
  shape.moveTo(0,0);
  shape.bezierCurveTo(-.5,.45,-.95,.15,0,-.55);
  shape.bezierCurveTo(.95,.15,.5,.45,0,0);
  const geo=new THREE.ShapeGeometry(shape);
  const heart=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xff7f91,side:THREE.DoubleSide,transparent:true,opacity:.9}));
  heart.scale.set(.20,.20,.20);
  scene.add(heart);
  hearts.push({mesh:heart,life:0});
}
function heartBurst() { for(let i=0;i<12;i++) makeHeart(); }

/* Firework rockets and particle bursts above the lagoon */
const fireworkRockets=[];
const activeFireworks=[];
let fireworkCountdown=1.8;
function explodeFirework(rocket,color) {
  const count=110;
  const positions=new Float32Array(count*3);
  const velocities=new Float32Array(count*3);
  for (let i=0;i<count;i++) {
    const theta=Math.random()*Math.PI*2;
    const vertical=Math.random()*2-1;
    const spread=Math.sqrt(1-vertical*vertical);
    const speed=2.2+Math.random()*3.8;
    velocities[i*3]=Math.cos(theta)*spread*speed;
    velocities[i*3+1]=vertical*speed;
    velocities[i*3+2]=Math.sin(theta)*spread*speed;
  }
  const geometry=new THREE.SphereGeometry(.12,8,6);
  const material=new THREE.MeshBasicMaterial({
    color,
    transparent:true,
    opacity:1,
    blending:THREE.AdditiveBlending,
    depthWrite:false,
    toneMapped:false
  });
  const particles=new THREE.InstancedMesh(geometry,material,count);
  particles.position.copy(rocket.mesh.position);
  particles.frustumCulled=false;
  const identity=new THREE.Quaternion();
  const scale=new THREE.Vector3(1,1,1);
  const matrix=new THREE.Matrix4();
  for (let i=0;i<count;i++) particles.setMatrixAt(i,matrix.compose(new THREE.Vector3(),identity,scale));
  particles.instanceMatrix.needsUpdate=true;
  scene.add(particles);
  activeFireworks.push({particles,positions,velocities,age:0,lifetime:2.5});
}
function launchFirework(x=(Math.random()<.5?-1:1)*(12+Math.random()*3)) {
  const color=new THREE.Color().setHSL(Math.random(),.9,.72);
  const rocket=mesh(
    new THREE.SphereGeometry(.075,10,8),
    new THREE.MeshBasicMaterial({color}),
    scene,
    [x,.4,-13]
  );
  rocket.castShadow=false;
  rocket.receiveShadow=false;
  const glow=new THREE.PointLight(color,2.4,4,2);
  rocket.add(glow);
  fireworkRockets.push({mesh:rocket,color,speed:9.5,targetHeight:8+Math.random()*2.5});
}
const fireworkTransform={
  position:new THREE.Vector3(),
  rotation:new THREE.Quaternion(),
  scale:new THREE.Vector3(1,1,1),
  matrix:new THREE.Matrix4()
};
function updateFireworks(dt) {
  fireworkCountdown-=dt;
  if (fireworkCountdown<=0) {
    launchFirework();
    fireworkCountdown=5+Math.random()*2.5;
  }
  for (let i=fireworkRockets.length-1;i>=0;i--) {
    const rocket=fireworkRockets[i];
    rocket.mesh.position.y+=rocket.speed*dt;
    rocket.speed-=1.4*dt;
    if (rocket.mesh.position.y>=rocket.targetHeight || rocket.speed<=0) {
      explodeFirework(rocket,rocket.color);
      scene.remove(rocket.mesh);
      rocket.mesh.geometry.dispose();
      rocket.mesh.material.dispose();
      fireworkRockets.splice(i,1);
    }
  }
  for (let i=activeFireworks.length-1;i>=0;i--) {
    const burst=activeFireworks[i];
    burst.age+=dt;
    const positions=burst.positions;
    for (let p=0;p<burst.velocities.length/3;p++) {
      const offset=p*3;
      burst.velocities[offset+1]-=2.2*dt;
      positions[offset]+=burst.velocities[offset]*dt;
      positions[offset+1]+=burst.velocities[offset+1]*dt;
      positions[offset+2]+=burst.velocities[offset+2]*dt;
      fireworkTransform.position.set(positions[offset],positions[offset+1],positions[offset+2]);
      fireworkTransform.matrix.compose(fireworkTransform.position,fireworkTransform.rotation,fireworkTransform.scale);
      burst.particles.setMatrixAt(p,fireworkTransform.matrix);
    }
    burst.particles.instanceMatrix.needsUpdate=true;
    burst.particles.material.opacity=Math.max(0,1-burst.age/burst.lifetime);
    if (burst.age>=burst.lifetime) {
      scene.remove(burst.particles);
      burst.particles.geometry.dispose();
      burst.particles.material.dispose();
      activeFireworks.splice(i,1);
    }
  }
}

/* Action state and messages */
const message = document.querySelector('#message');
const quote = document.querySelector('#quote');
let currentAction='idle';
let actionStarted=performance.now();
let actionDuration=0;
let walkPhase=0;

const messages = {
  hug:'Come here, my love. A hug across every mile. 🤗❤️',
  kiss:'Sending you a kiss all the way to you. 💋',
  dance:'One song, two hearts, our own little world. 💃',
  hands:'I wish I could hold your hand right now. ❤️',
  walk:'Let’s walk together by the sea. 🌊',
  sit:'Let’s watch the sunset and forget the distance. 🌅',
  flower:'A little flower for you, from our island in the Maldives. 🌹',
  girlfriend:'Will you be my girlfriend? 💖',
  propose:'Will you marry me? 💍',
  dinner:'A candlelit dinner under the stars, just for us. 🕯️🌹',
  fireworks:'A sky full of wishes, just for us. 🎆',
  skyMessage:'Look up, Victoria! I love you! ✈️❤️',
  reset:'Welcome home, my love. Our little paradise. 🏝️❤️'
};
const quotes = {
  hug:'“If I could be anywhere, I would be right beside you.”',
  kiss:'“A thousand miles cannot stop a kiss from finding you.”',
  dance:'“You are my favourite person to dance through life with.”',
  hands:'“One day, no screens. Just your hand in mine.”',
  walk:'“Every road is worth it when it leads to you.”',
  sit:'“The same sunset, two places, one heart.”',
  flower:'“For the person who makes every place feel like paradise.”',
  girlfriend:'“Victoria, will you make this little paradise ours?”',
  propose:'“A lifetime together would still not be long enough.”',
  dinner:'“Good food, warm candlelight, and my favourite person.”',
  fireworks:'“Every spark in the sky is a little celebration of you.”',
  skyMessage:'“A message written across the night sky, just for you.”',
  reset:'“5,000 miles apart, but never far from my heart.”'
};

function setAction(action) {
  currentAction=action;
  actionStarted=performance.now();
  actionDuration=0;
  message.textContent=messages[action] || messages.reset;
  quote.textContent=quotes[action] || quotes.reset;
  bouquet.visible=['flower','girlfriend'].includes(action);
  ringBox.visible=action==='propose';
  if(['hug','kiss','dance','hands','flower','girlfriend','propose','dinner'].includes(action)) heartBurst();
  if(action==='fireworks') {
    launchFirework(-14);
    launchFirework(14);
  }
  if(action==='skyMessage') startSkyPlaneFlyby();
  if(action==='reset') {
    ahmed.position.set(-1.35,0,.65);
    victoria.position.set(1.35,0,.65);
  }
}
document.querySelectorAll('[data-action]').forEach(button=>{
  button.addEventListener('click',()=>setAction(button.dataset.action));
});

/* Original, gentle Web Audio soundtrack; browsers may require a user gesture */
const musicButton=document.querySelector('#musicToggle');
const AudioContextConstructor=window.AudioContext||window.webkitAudioContext;
const musicMelody=[523.25,392,440,392,349.23,392,440,392,329.63,392,440,523.25,392,349.23,329.63,293.66];
const musicChords=[
  [261.63,329.63,392],
  [220,261.63,329.63],
  [174.61,220,261.63],
  [196,246.94,293.66]
];
let musicContext=null;
let musicOutput=null;
let musicTimer=null;
let musicStep=0;
let musicWanted=true;
let musicStarted=false;

function setMusicButton(label,playing) {
  musicButton.textContent=label;
  musicButton.setAttribute('aria-pressed',String(playing));
}

function playSoftNote(frequency,duration,volume) {
  const startAt=musicContext.currentTime+.025;
  const oscillator=musicContext.createOscillator();
  const filter=musicContext.createBiquadFilter();
  const envelope=musicContext.createGain();
  oscillator.type='sine';
  oscillator.frequency.setValueAtTime(frequency,startAt);
  filter.type='lowpass';
  filter.frequency.setValueAtTime(1650,startAt);
  filter.Q.setValueAtTime(.45,startAt);
  envelope.gain.setValueAtTime(.0001,startAt);
  envelope.gain.exponentialRampToValueAtTime(volume,startAt+.16);
  envelope.gain.exponentialRampToValueAtTime(.0001,startAt+duration);
  oscillator.connect(filter);
  filter.connect(envelope);
  envelope.connect(musicOutput);
  oscillator.start(startAt);
  oscillator.stop(startAt+duration+.03);
}

function playMusicBeat() {
  if (!musicWanted||!musicContext||musicContext.state!=='running') return;
  const step=musicStep%musicMelody.length;
  const chord=musicChords[Math.floor(step/4)];
  if(step%4===0) {
    chord.forEach(note=>playSoftNote(note,3.05,.012));
    playSoftNote(chord[0]/2,3.05,.01);
  }
  playSoftNote(musicMelody[step],1.2,.04);
  musicStep++;
}

async function startRomanticMusic() {
  if(!musicWanted) return;
  if(!AudioContextConstructor) {
    musicButton.disabled=true;
    musicButton.title='This browser does not support Web Audio.';
    setMusicButton('Music unavailable',false);
    return;
  }
  try {
    if(!musicContext) {
      musicContext=new AudioContextConstructor({latencyHint:'playback'});
      musicOutput=musicContext.createGain();
      musicOutput.gain.value=.0001;
      musicOutput.connect(musicContext.destination);
    }
    if(musicContext.state!=='running') await musicContext.resume();
    if(musicContext.state!=='running') {
      setMusicButton('Start music',false);
      return;
    }
    musicOutput.gain.cancelScheduledValues(musicContext.currentTime);
    musicOutput.gain.setTargetAtTime(.34,musicContext.currentTime,.45);
    if(!musicTimer) {
      playMusicBeat();
      musicTimer=setInterval(playMusicBeat,750);
    }
    musicStarted=true;
    setMusicButton('Music: On',true);
  } catch(error) {
    if(error&&error.name==='NotAllowedError') {
      setMusicButton('Start music',false);
      return;
    }
    musicButton.disabled=true;
    musicButton.title='Could not start the soundtrack. Check browser audio settings.';
    console.error('Could not start romantic music:',error);
    setMusicButton('Music unavailable',false);
  }
}

function stopRomanticMusic() {
  musicWanted=false;
  musicStarted=false;
  if(musicTimer) {
    clearInterval(musicTimer);
    musicTimer=null;
  }
  if(musicContext&&musicOutput) {
    musicOutput.gain.cancelScheduledValues(musicContext.currentTime);
    musicOutput.gain.setTargetAtTime(.0001,musicContext.currentTime,.12);
  }
  setMusicButton('Music: Off',false);
}

musicButton.addEventListener('click',()=>{
  if(musicStarted) stopRomanticMusic();
  else {
    musicWanted=true;
    void startRomanticMusic();
  }
});
document.addEventListener('pointerdown',event=>{
  if(musicWanted&&!musicStarted&&!musicButton.contains(event.target)) void startRomanticMusic();
},{once:true});
document.addEventListener('keydown',event=>{
  if(musicWanted&&!musicStarted&&event.target!==musicButton) void startRomanticMusic();
},{once:true});
void startRomanticMusic();

/* Smooth character animation */
const clock=new THREE.Clock();
function smoothstep(t) { t=THREE.MathUtils.clamp(t,0,1); return t*t*(3-2*t); }
function animateCharacters(time) {
  const t=time*.001;
  const elapsed=(time-actionStarted)/1000;
  const targetGap = ['hug','kiss'].includes(currentAction) ? .40 :
                    currentAction==='hands' ? .88 :
                    currentAction==='dance' ? 1.15 :
                    ['flower','girlfriend','propose'].includes(currentAction) ? 1.45 :
                    currentAction==='sit' ? 1.45 : 2.7;
  const blend=smoothstep(elapsed/.75);
  const desiredA=currentAction==='dinner' ? dinnerTable.position.x-1.55 : -targetGap/2;
  const desiredV=currentAction==='dinner' ? dinnerTable.position.x+1.55 : targetGap/2;
  ahmed.position.x=THREE.MathUtils.lerp(ahmed.position.x,desiredA,.055);
  victoria.position.x=THREE.MathUtils.lerp(victoria.position.x,desiredV,.055);

  const A=ahmed.userData, V=victoria.userData;
  for(const [index,c] of [A,V].entries()) {
    c.leftArm.rotation.set(0,0,0);
    c.rightArm.rotation.set(0,0,0);
    c.leftElbow.rotation.set(0,0,0);
    c.rightElbow.rotation.set(0,0,0);
    c.leftLeg.rotation.set(0,0,0);
    c.rightLeg.rotation.set(0,0,0);
    c.leftLeg.position.y=1.12;
    c.rightLeg.position.y=1.12;
    c.leftKnee.rotation.set(0,0,0);
    c.rightKnee.rotation.set(0,0,0);
    c.torso.rotation.set(0,0,0);
    c.head.rotation.set(0,Math.sin(t*.8+index)*.035,0);
    c.torso.scale.y=.98+Math.sin(t*2+index)*.012;
    const blink=Math.pow(Math.max(0,Math.cos(t*1.35+index*2)),36);
    c.eyes.forEach(({white,pupil})=>{
      white.scale.y=1-blink*.9;
      pupil.scale.y=1-blink*.9;
    });
  }

  ahmed.position.y=Math.sin(t*2)*.025;
  victoria.position.y=Math.sin(t*2+1)*.025;
  const targetZA=currentAction==='dinner' ? dinnerTable.position.z : .65;
  const targetZV=currentAction==='dinner' ? dinnerTable.position.z : .65;
  ahmed.position.z=THREE.MathUtils.lerp(ahmed.position.z,targetZA,.055);
  victoria.position.z=THREE.MathUtils.lerp(victoria.position.z,targetZV,.055);
  ahmed.rotation.z=0;
  victoria.rotation.z=0;

  // Face toward one another
  ahmed.rotation.y=.16;
  victoria.rotation.y=-.16;

  if(currentAction==='hug' || currentAction==='kiss') {
    A.leftArm.rotation.z=-1.65; A.rightArm.rotation.z=1.65;
    V.leftArm.rotation.z=-1.65; V.rightArm.rotation.z=1.65;
    A.leftElbow.rotation.z=.25; A.rightElbow.rotation.z=-.25;
    V.leftElbow.rotation.z=.25; V.rightElbow.rotation.z=-.25;
    A.head.rotation.y=.55; V.head.rotation.y=-.55;
    ahmed.rotation.y=.22; victoria.rotation.y=-.22;
    if(currentAction==='kiss') {
      ahmed.position.y=Math.sin(t*2)*.025+.025;
      victoria.position.y=Math.sin(t*2+1)*.025+.025;
    }
  } else if(currentAction==='hands') {
    A.rightArm.rotation.z=.9;
    V.leftArm.rotation.z=-.9;
    A.rightElbow.rotation.z=-.22;
    V.leftElbow.rotation.z=.22;
    A.head.rotation.y=.4; V.head.rotation.y=-.4;
  } else if(currentAction==='flower' || currentAction==='girlfriend') {
    A.rightArm.rotation.z=.95;
    A.rightArm.rotation.x=-.15;
    A.rightElbow.rotation.z=-.42;
    A.head.rotation.y=.5;
    V.head.rotation.y=-.3;
    ahmed.rotation.y=.25;
    victoria.rotation.y=-.2;
  } else if(currentAction==='propose') {
    ahmed.position.y=-.52;
    ahmed.rotation.y=.28;
    ahmed.rotation.z=-.08;
    A.rightArm.rotation.z=.8;
    A.rightArm.rotation.x=-.15;
    A.rightElbow.rotation.z=-.48;
    A.head.rotation.y=.65;
    V.head.rotation.y=-.45;
    A.leftKnee.rotation.x=Math.PI/2;
    A.rightLeg.position.y=1.5;
    A.rightLeg.rotation.x=-.95;
    A.rightKnee.rotation.x=.95;
  } else if(currentAction==='dinner') {
    ahmed.position.y=-.45;
    victoria.position.y=-.45;
    ahmed.rotation.y=Math.PI/2;
    victoria.rotation.y=-Math.PI/2;
    A.leftLeg.rotation.x=-1.05;
    A.rightLeg.rotation.x=-1.05;
    V.leftLeg.rotation.x=-1.05;
    V.rightLeg.rotation.x=-1.05;
    A.leftKnee.rotation.x=1.05;
    A.rightKnee.rotation.x=1.05;
    V.leftKnee.rotation.x=1.05;
    V.rightKnee.rotation.x=1.05;
    A.leftArm.rotation.x=-.48;
    A.rightArm.rotation.x=-.48;
    V.leftArm.rotation.x=-.48;
    V.rightArm.rotation.x=-.48;
    A.leftElbow.rotation.x=.38;
    A.rightElbow.rotation.x=.38;
    V.leftElbow.rotation.x=.38;
    V.rightElbow.rotation.x=.38;
    A.head.rotation.y=.12;
    V.head.rotation.y=-.12;
  } else if(currentAction==='dance') {
    const swingA=Math.sin(t*4);
    const swingV=Math.sin(t*4+.7);
    A.leftArm.rotation.z=swingA*.65; A.rightArm.rotation.z=-swingA*.65;
    V.leftArm.rotation.z=swingV*.65; V.rightArm.rotation.z=-swingV*.65;
    A.leftElbow.rotation.z=-.35; A.rightElbow.rotation.z=.35;
    V.leftElbow.rotation.z=-.35; V.rightElbow.rotation.z=.35;
    ahmed.position.y=Math.abs(Math.sin(t*8))*.075;
    victoria.position.y=Math.abs(Math.sin(t*8+.7))*.075;
    ahmed.rotation.z=Math.sin(t*4)*.035;
    victoria.rotation.z=Math.sin(t*4+.7)*.035;
    ahmed.rotation.y=.16+Math.sin(t*2)*.32;
    victoria.rotation.y=-.16-Math.sin(t*2)*.32;
    A.leftLeg.rotation.x=swingA*.35;
    A.rightLeg.rotation.x=-swingA*.35;
    V.leftLeg.rotation.x=swingV*.35;
    V.rightLeg.rotation.x=-swingV*.35;
    A.leftKnee.rotation.x=Math.max(0,-swingA)*.35;
    A.rightKnee.rotation.x=Math.max(0,swingA)*.35;
    V.leftKnee.rotation.x=Math.max(0,-swingV)*.35;
    V.rightKnee.rotation.x=Math.max(0,swingV)*.35;
    A.torso.rotation.z=Math.sin(t*4)*.045;
    V.torso.rotation.z=Math.sin(t*4+.7)*.045;
  } else if(currentAction==='walk') {
    const phaseA=t*5;
    const phaseV=t*5+.65;
    const swingA=Math.sin(phaseA);
    const swingV=Math.sin(phaseV);
    for (const [c,swing] of [[A,swingA],[V,swingV]]) {
      c.leftLeg.rotation.x=swing*.42;
      c.rightLeg.rotation.x=-swing*.42;
      c.leftKnee.rotation.x=Math.max(0,-swing)*.78;
      c.rightKnee.rotation.x=Math.max(0,swing)*.78;
      c.leftArm.rotation.x=-swing*.42;
      c.rightArm.rotation.x=swing*.42;
      c.leftElbow.rotation.z=.12;
      c.rightElbow.rotation.z=-.12;
      c.torso.rotation.z=swing*.035;
      c.head.rotation.x=Math.sin(t*5+.4)*.025;
    }
    ahmed.position.y=Math.abs(Math.sin(phaseA*2))*.045;
    victoria.position.y=Math.abs(Math.sin(phaseV*2))*.045;
    ahmed.rotation.z=Math.sin(phaseA)*.025;
    victoria.rotation.z=Math.sin(phaseV)*.025;
    const sharedStride=Math.sin(elapsed*.55)*1.5;
    ahmed.position.z=.65-sharedStride+Math.sin(phaseA)*.08;
    victoria.position.z=.65-sharedStride+Math.sin(phaseV)*.08;
  } else if(currentAction==='sit') {
    // A gentle seated-looking pose using bent legs and relaxed arms.
    A.leftLeg.rotation.x=-.75; A.rightLeg.rotation.x=-.75;
    V.leftLeg.rotation.x=-.75; V.rightLeg.rotation.x=-.75;
    A.leftArm.rotation.z=-.25; A.rightArm.rotation.z=.25;
    V.leftArm.rotation.z=-.25; V.rightArm.rotation.z=.25;
  }
}

/* Heart particle animation */
function updateHearts(dt) {
  for(let i=hearts.length-1;i>=0;i--) {
    const h=hearts[i];
    h.life+=dt;
    h.mesh.position.y+=dt*(.65+Math.random()*.18);
    h.mesh.position.x+=Math.sin(h.life*3+i)*dt*.18;
    h.mesh.material.opacity=Math.max(0,1-h.life/2.2);
    h.mesh.rotation.z=Math.sin(h.life*2)*.2;
    if(h.life>2.2) {
      scene.remove(h.mesh); h.mesh.geometry.dispose(); h.mesh.material.dispose();
      hearts.splice(i,1);
    }
  }
}

/* Photo button: exports a PNG of the current 3D view */
document.querySelector('#photoButton').addEventListener('click',()=>{
  renderer.render(scene,camera);
  const link=document.createElement('a');
  link.download='Ever-Tide-Ahmed-and-Victoria.png';
  link.href=renderer.domElement.toDataURL('image/png');
  link.click();
  message.textContent='A new memory for our little paradise. 📸❤️';
});

/* Gentle wave animation */
function updateSea(time) {
  const positions=seaGeometry.attributes.position;
  const arr=positions.array;
  for(let i=0;i<positions.count;i++) {
    const x=seaOriginal[i*3], y=seaOriginal[i*3+1];
    arr[i*3+2]=Math.sin(x*.24+time*.0007)*.2 + Math.cos(y*.31+time*.0009)*.12;
  }
  positions.needsUpdate=true;
  seaGeometry.computeVertexNormals();
}

/* Render loop */
function animate(now) {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  updateSea(now);
  animateCharacters(now);
  updateHearts(dt);
  updateFireworks(dt);
  updateSkyPlane(dt,now);
  palmGroups.forEach((p,i)=>{ p.rotation.z=Math.sin(now*.0007+i)*.04; });
  flowerGroups.forEach(({group,phase})=>{ group.rotation.z=Math.sin(now*.0018+phase)*.07; });
  lanternLights.forEach(({light,phase})=>{ light.intensity=2.5+Math.sin(now*.004+phase)*.32; });
  orbit.update();
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);

/* Resize */
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});

/* Hide loading overlay once scene is ready */
setTimeout(()=>{
  const loading=document.querySelector('#loading');
  loading.classList.add('hidden');
  loading.style.opacity='0';
  setTimeout(()=>loading.remove(),750);
},900);
