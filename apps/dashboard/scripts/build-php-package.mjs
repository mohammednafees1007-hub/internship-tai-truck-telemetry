import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const target=path.resolve('output/cpanel-php');fs.mkdirSync(target,{recursive:true});
const web=path.join(target,'public_html/truck-tracking'),privateDir=path.join(target,'truck-tracking-private');fs.mkdirSync(web,{recursive:true});fs.mkdirSync(privateDir,{recursive:true});
fs.cpSync('php_backend/public',web,{recursive:true,filter:p=>!p.endsWith('router.php')});
for(const name of fs.readdirSync('dist'))if(!/^server\.cjs/.test(name))fs.cpSync(path.join('dist',name),path.join(web,name),{recursive:true});
fs.copyFileSync('private-assets/PiGPS.apk',path.join(web,'PiGPS.apk'));
for(const name of ['core.php','config.example.php'])fs.copyFileSync(path.join('php_backend/private',name),path.join(privateDir,name));
fs.copyFileSync('../../docs/PHP_CPANEL_INSTALL.md',path.join(target,'INSTALL.md'));
const files=[];const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);e.isDirectory()?walk(p):files.push(p);}};walk(target);
const env=Object.fromEntries((fs.existsSync('.env')?fs.readFileSync('.env','utf8'):'').split(/\r?\n/).filter(l=>l.includes('=')).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]));
for(const p of files){if(['config.php','.env','state.json','pi-bridge-config.json'].includes(path.basename(p)))throw Error('Private runtime file must not be in public release package');const bytes=fs.readFileSync(p);for(const k of ['PHONE_WRITE_KEY','PI_READER_KEY','PI_DEVICE_KEY','BROWSER_PASSWORD','SESSION_SECRET'])if(env[k]&&bytes.includes(Buffer.from(env[k])))throw Error('Live secret found in release');}
console.log(JSON.stringify({release_directory:'output/cpanel-php',files:files.length,live_secret_matches:0,private_config_included:false}));
