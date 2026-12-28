// Last: viele Leute, Treffen, Nachrichten
import {PGlite} from '@electric-sql/pglite';import fs from 'fs';const R=new URL('../../',import.meta.url).pathname;
const db=new PGlite();await db.exec(fs.readFileSync(R+'js/demo-setup.txt','utf8'));await db.exec(fs.readFileSync(R+'schema.txt','utf8'));
const as=async(id,fn,a={})=>{const k=Object.keys(a);await db.exec(`select set_config('demo.uid','${id}',false);set role authenticated`);try{return (await db.query(`select public.${fn}(${k.map((x,i)=>`${x} => $${i+1}`)}) r`,Object.values(a))).rows[0].r}finally{await db.exec('reset role')}};
const T=async(n,f)=>{const t=performance.now();const r=await f();const ms=performance.now()-t;console.log(n.padEnd(44),ms.toFixed(0).padStart(6),'ms',r===undefined?'':(JSON.stringify(r)?.length/1024).toFixed(1)+' kB');return r};
for(const [U,E] of [[20,15],[200,100],[1000,400]]){
 await db.exec('truncate app.invites, app.profiles, app.events, auth.users cascade');
 await db.exec(`insert into auth.users(email) select 'u'||g||'@x.de' from generate_series(1,${U}) g;
 insert into app.profiles(id,name,district,interests,rules_at,admin) select id,'Name'||row_number() over(),'list',array['food'],now(),row_number() over()=1 from auth.users;
 insert into app.events(host,category,district,place,starts_at,ends_at,decide_at,min_n,max_n,spontaneous,status) select (select id from app.profiles order by md5(id::text||g) limit 1),'food','list','Ort',now()+(g%50+2)*interval '1 day',now()+(g%50+2)*interval '1 day'+interval '2 hours',now()+(g%50+2)*interval '1 day'-interval '2 hours',3,30,false,'open' from generate_series(1,${E}) g;
 insert into app.events(host,category,district,place,starts_at,ends_at,decide_at,min_n,max_n,spontaneous,status,purged) select null,'food','list','',now()-(g%50+4)*interval '1 day',now()-(g%50+4)*interval '1 day'+interval '2 hours',now()-(g%50+4)*interval '1 day'-interval '2 hours',3,30,false,'done',true from generate_series(1,${E*3}) g;
 insert into app.members(event,person,role,joined_at,present,verdict) select e.id,p.id,case when p.id=e.host then 'host' else 'guest' end,now(),e.status='done',case when e.status='done' then 'present' end from app.events e cross join lateral (select id from app.profiles order by md5(id::text||e.id::text) limit 12) p on conflict do nothing;
 insert into app.members(event,person,role,joined_at) select id,host,'host',now() from app.events where host is not null on conflict do nothing;analyze`);
 const u=(await db.query('select id from app.profiles where admin')).rows[0].id;const big=(await db.query(`select id from app.events where status='open' limit 1`)).rows[0].id;
 console.log(`\n${U} Leute, ${E} offene und ${E*3} alte Treffen`);
 await T('feed (Startseite)',()=>as(u,'feed'));await T('feed noch einmal',()=>as(u,'feed'));await T('event_detail',()=>as(u,'event_detail',{event:big}));await T('me',()=>as(u,'me'));await T('circle',()=>as(u,'circle'));await T('wishes',()=>as(u,'wishes'));await T('admin_overview',()=>as(u,'admin_overview'));await T('settle (Cron)',async()=>{await db.exec('select app.settle()')});await T('remind (Cron)',async()=>{await db.exec('select app.remind()')});
}
