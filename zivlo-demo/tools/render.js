const {chromium}=require('playwright');const fs=require('fs');const out=__dirname+'/../img/';
const S=JSON.parse(fs.readFileSync(__dirname+'/specs.json'));const HERO=['eko-nights','kings-of-awka','harmattan','monsoon-letters'];
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage();await p.goto('file://'+__dirname+'/gen.html');await p.evaluate(()=>document.fonts.ready);
await p.evaluate(()=>Promise.all(['Bebas','Anton','Playfair','Cormorant','Oswald','Inter'].map(f=>document.fonts.load('40px '+f)).concat([document.fonts.load('italic 900 40px Playfair'),document.fonts.load('300 40px Oswald'),document.fonts.load('800 40px Inter'),document.fonts.load('700 40px Playfair'),document.fonts.load('600 40px Cormorant'),document.fonts.load('500 40px Oswald')])));
await p.evaluate(n=>loadPhotos(n),[...new Set(S.filter(s=>s.ph).map(s=>s.ph).concat(['jollof']))]);
const save=(f,d)=>fs.writeFileSync(out+f,Buffer.from(d.split(',')[1],'base64'));
for(const s of S){save(s.id+'.jpg',await p.evaluate(([s])=>poster(s,500,750),[s]));save('bd-'+s.id+'.jpg',await p.evaluate(([s,w,h])=>backdrop(s,w,h),[s,HERO.includes(s.id)?1920:1280,HERO.includes(s.id)?1080:720]));
 if(HERO.includes(s.id))save('logo-'+s.id+'.png',await p.evaluate(([s])=>logo(s,1000,220),[s]));}
save('sponsor.jpg',await p.evaluate(()=>backdrop({id:'sp',scene:'photo',ph:'jollof',fx:.2,fy:.7,z:1.3,f:'saturate(1.2)'},1600,500)));
await b.close();})();
