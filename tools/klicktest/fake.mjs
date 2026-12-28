// Nachbau der Supabase-Schnittstelle, um den Server-Modus zu testen
import http from 'http';import fs from 'fs';import path from 'path';import {PGlite} from '@electric-sql/pglite';
const R=new URL('../../',import.meta.url).pathname,db=new PGlite();
await db.exec(fs.readFileSync(R+'js/demo-setup.txt','utf8'));await db.exec(fs.readFileSync(R+'schema.txt','utf8'));await db.exec(`insert into app.invites(code,admin) values('START',true)`);
const pw={};const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml'};
http.createServer(async(q,r)=>{const u=new URL(q.url,'http://x');let b='';for await(const c of q)b+=c;const out=(s,j)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(j===undefined?'':JSON.stringify(j))};
 const ses=id=>({access_token:'A'+id,refresh_token:'R'+id,expires_in:61});
 try{if(u.pathname=='/auth/v1/signup'){const {email,password}=JSON.parse(b);if(pw[email])return out(422,{error_code:'user_already_exists'});const id=(await db.query('insert into auth.users(email) values($1) returning id',[email])).rows[0].id;pw[email]=[password,id];return out(200,ses(id))}
 if(u.pathname=='/auth/v1/token'){const j=JSON.parse(b);if(j.refresh_token){globalThis.ref=(globalThis.ref||0)+1;return out(200,ses(j.refresh_token.slice(1)))}const p=pw[j.email];return p?.[0]===j.password?out(200,ses(p[1])):out(400,{})}
 if(u.pathname=='/auth/v1/recover')return out(200,{});
 if(u.pathname=='/auth/v1/verify'){const j=JSON.parse(b),p=pw[j.email];return j.type=='recovery'&&p&&j.token==='123456'?out(200,ses(p[1])):out(403,{error_code:'otp_expired'})}
 if(u.pathname=='/auth/v1/user'&&q.method=='PUT'){const id=q.headers.authorization.slice(8),p=Object.values(pw).find(x=>x[1]===id);p[0]=JSON.parse(b).password;return out(200,{})}
 if(u.pathname.startsWith('/rest/v1/rpc/')){const uid=(q.headers.authorization||'').slice(8),a=JSON.parse(b||'{}'),k=Object.keys(a);try{const v=await db.transaction(async t=>{await t.query(`select set_config('demo.uid',$1,true)`,[uid]);await t.exec('set local role authenticated');return (await t.query(`select public.${u.pathname.split('/').pop()}(${k.map((x,i)=>x+' => $'+(i+1))}) r`,Object.values(a))).rows[0].r});return v===''||v===null?out(200,null):out(200,v)}catch(e){return out(400,{message:e.message})}}
 let f=u.pathname=='/'?'/index.html':u.pathname;let d=fs.readFileSync(R+f);if(f=='/js/config.js')d=`export const SUPABASE_URL='http://localhost:8200',SUPABASE_KEY='k',CONTACT='x@example.org',NATIVE=false,MAIL=true,BASE=location.href.split(/[?#]/)[0];`;r.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});r.end(d)}catch(e){out(404,{})}}).listen(8200,()=>console.log('up'));
