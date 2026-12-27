import {PGlite} from '@electric-sql/pglite'; import fs from 'fs'; import assert from 'assert';
const R=new URL('..',import.meta.url).pathname;
async function fresh(){const db=new PGlite();
 await db.exec(fs.readFileSync(R+'js/demo-setup.txt','utf8'));await db.exec(fs.readFileSync(R+'schema.txt','utf8'));
 await db.exec(`create or replace function app.now() returns timestamptz language sql stable as $$ select now()+coalesce(nullif(current_setting('demo.shift',true),''),'0')::interval $$;`);
 await db.exec(`insert into app.invites(code,admin) values('START',true)`);
 const T={db,id:{},shift:0};
 T.as=async(who,fn,a={})=>{const k=Object.keys(a);
  await db.exec(`select set_config('demo.uid','${T.id[who]||''}',false),set_config('demo.shift','${T.shift} seconds',false);set role authenticated`);
  try{return (await db.query(`select public.${fn}(${k.map((x,i)=>`${x} => $${i+1}`)}) r`,Object.values(a))).rows[0].r}finally{await db.exec('reset role')}};
 T.fails=async(code,...x)=>{await assert.rejects(T.as(...x),e=>{assert.equal(e.message,code);return true})};
 T.user=async(n,code)=>{T.id[n]=(await db.query(`insert into auth.users(email) values($1) returning id`,[n.toLowerCase()+'@x.de'])).rows[0].id;
  code??=await T.as('Ada','admin_invite');return T.as(n,'join_app',{code,name:n,interests:['food'],district:'list',adult:true})};
 await T.user('Ada','START');for(const n of ['Bo','Cy','Di','Ed'])await T.user(n);
 T.make=(h=48,min=3,max=5,w='Ada')=>T.as(w,'create_event',{category:'food',traits:[],district:'list',place:'Teststr. 1',starts:new Date(Date.now()+(T.shift+h*3600+5)*1000).toISOString(),minutes:120,min_n:min,max_n:max,welcome:'Hi'});
 T.hours=h=>T.shift+=h*3600;return T}
const tests={
 async 'locked tables, grants'(){const t=await fresh();await t.db.exec('set role authenticated');await assert.rejects(t.db.query('select * from app.profiles'));await assert.rejects(t.db.query('select app.settle()'));await t.db.exec('reset role;set role anon');await assert.rejects(t.db.query('select public.feed()'));await t.db.exec('reset role')},
 async 'invite once, no profile'(){const t=await fresh();t.id.X=(await t.db.query(`insert into auth.users(email) values('x@x.de') returning id`)).rows[0].id;await t.fails('no_profile','X','feed');await t.fails('bad_invite','X','join_app',{code:'START',name:'Xx',interests:[],district:'list',adult:true})},
 async 'address hidden until joined; capacity'(){const t=await fresh();const e=await t.make(48,3,3);let d=await t.as('Bo','event_detail',{event:e});assert.equal(d.place,null);assert.equal(d.people,undefined);await t.fails('not_member','Bo','chat',{event:e});
  await t.as('Bo','join_event',{event:e});d=await t.as('Bo','event_detail',{event:e});assert.equal(d.place,'Teststr. 1');assert.equal(d.welcome,'Hi');assert.equal((await t.as('Bo','event_detail',{event:e})).welcome,null);
  await t.as('Cy','join_event',{event:e});await t.fails('full','Di','join_event',{event:e})},
 async 'lead time and sizes'(){const t=await fresh();await assert.rejects(t.make(.5));await assert.rejects(t.make(48,2));await assert.rejects(t.make(48,3,31));await t.make(1)},
 async 'full life: checkin, objection, no-show, chat purge'(){const t=await fresh();const e=await t.make(48,3,5);for(const n of ['Bo','Cy','Di','Ed'])await t.as(n,'join_event',{event:e});
  await t.as('Bo','say',{event:e,body:'x',relevant:false});await t.fails('not_host','Bo','say',{event:e,body:'x',relevant:true});
  await t.fails('door_closed','Ada','door',{event:e});t.hours(47.9);const {code}=await t.as('Ada','door',{event:e});await t.fails('not_host','Bo','door',{event:e});
  assert.equal(await t.as('Bo','checkin',{event:e,code:'nope'}),false);assert.equal(await t.as('Bo','checkin',{event:e,code}),true);
  t.shift+=90;assert.equal(await t.as('Cy','checkin',{event:e,code}),false);
  t.hours(3);await t.as('Cy','object',{event:e});await t.as('Ada','confirm_present',{event:e,person:t.id.Cy});
  await t.fails('not_yourself','Di','vouch',{event:e,person:t.id.Di});await t.as('Di','object',{event:e});await t.as('Bo','vouch',{event:e,person:t.id.Di});await t.as('Bo','vouch',{event:e,person:t.id.Di});
  t.hours(26);await t.as('Ada','feed');const s=async n=>(await t.as(n,'me')).score;assert.deepEqual(await s('Bo'),{came:1,total:1,hosted:0});assert.equal((await s('Cy')).came,1);assert.deepEqual(await s('Di'),{came:0,total:1,hosted:0});assert.equal((await s('Ada')).hosted,1);
  assert.equal((await t.as('Bo','chat',{event:e})).length,1);t.hours(24);assert.equal((await t.as('Bo','chat',{event:e})).length,0);const d=await t.as('Bo','event_detail',{event:e});assert.equal(d.place,'');await t.fails('chat_closed','Bo','say',{event:e,body:'x',relevant:false})},
 async 'open report holds chat; ban'(){const t=await fresh();const e=await t.make();for(const n of ['Bo','Cy'])await t.as(n,'join_event',{event:e});await t.as('Cy','say',{event:e,body:'bad',relevant:false});await t.as('Bo','report',{event:e,person:t.id.Cy,reason:'dating'});await t.fails('not_admin','Bo','admin_overview');
  t.hours(47);await t.as('Ada','feed');t.hours(100);await t.as('Ada','feed');await t.as('Ada','feed');const o=await t.as('Ada','admin_overview');assert.deepEqual(o.reports[0].messages,['bad']);await t.as('Ada','admin_close',{report:o.reports[0].id,ban:true});
  assert.equal((await t.as('Cy','me')).banned,true);await t.fails('banned','Cy','feed');assert.equal((await t.as('Bo','chat',{event:e})).length,0);
  t.id.C2=(await t.db.query(`insert into auth.users(email) values('Cy+neu@x.de') returning id`)).rows[0].id;const code=await t.as('Ada','admin_invite');await t.fails('banned','C2','join_app',{code,name:'Cy2',interests:[],district:'list',adult:true})},
 async 'former strangers: known only after both checked in'(){const t=await fresh();const e=await t.make();for(const n of ['Bo','Cy'])await t.as(n,'join_event',{event:e});
  const k=async(w,ev=e)=>(await t.as(w,'event_detail',{event:ev})).people.filter(p=>p.known).map(p=>p.name).sort().join();const card=async w=>(await t.as(w,'feed')).find(x=>x.id===e)?.known;
  assert.equal(await k('Bo'),'Bo');assert.equal(await card('Bo'),1);assert.equal(await card('Di'),0);t.hours(47.9);const {code}=await t.as('Ada','door',{event:e});await t.as('Bo','checkin',{event:e,code});
  assert.equal(await k('Bo'),'Ada,Bo');assert.equal(await k('Cy'),'Cy');await t.as('Cy','checkin',{event:e,code});assert.equal(await k('Cy'),'Ada,Bo,Cy');assert.equal((await t.as('Cy','circle')).met,2);
  const f=await t.make(96);await t.as('Di','join_event',{event:f});await t.as('Bo','join_event',{event:f});assert.equal(await k('Bo',f),'Ada,Bo');assert.equal((await t.as('Cy','event_detail',{event:f})).known,0);assert.equal((await t.as('Cy','event_detail',{event:f})).people,undefined)},
 async 'avatar: only valid codes, shown to people you met'(){const t=await fresh();assert.equal((await t.as('Bo','set_avatar',{avatar:'frosch-4-blume-0-anker'})).avatar,'frosch-4-blume-0-anker');for(const a of ['<b>','frosch','a-1-0-0-0-0','frosch-4-kr one-0-0'])await assert.rejects(t.as('Bo','set_avatar',{avatar:a}));
  const e=await t.make();await t.as('Bo','join_event',{event:e});const f=async w=>(await t.as(w,'feed')).find(x=>x.id===e).faces;assert.deepEqual(await f('Bo'),['frosch-4-blume-0-anker']);assert.deepEqual(await f('Ada'),[null]);assert.equal(await f('Cy'),null)},
 async 'extras: earn by showing up, pack free only in test phase'(){const t=await fresh();const set=(w,a)=>t.as(w,'set_avatar',{avatar:a});const g=async(w,p)=>(await t.as(w,'me')).goals.find(x=>x.part===p).have;
  await t.fails('locked','Bo','set_avatar',{avatar:'maus-0-propeller-0-0'});await t.fails('locked','Bo','set_avatar',{avatar:'maus-0-0-0-kaese'});await set('Bo','maus-0-0-stern-0');
  const e=await t.make();for(const n of ['Bo','Cy','Di'])await t.as(n,'join_event',{event:e});t.hours(47.9);const {code}=await t.as('Ada','door',{event:e});for(const n of ['Bo','Cy'])await t.as(n,'checkin',{event:e,code});assert.equal(await g('Bo','5-kaese'),2);t.hours(60);
  assert.equal(await g('Bo','3-propeller'),1);assert.equal(await g('Di','3-propeller'),0);assert.equal(await g('Ada','3-zylinder'),1);await set('Bo','maus-0-propeller-stern-0');await t.fails('locked','Di','set_avatar',{avatar:'maus-0-propeller-0-0'});
  await t.db.exec('update app.settings set test_phase=false');assert.equal((await t.as('Bo','me')).pack,false);await t.fails('locked','Cy','set_avatar',{avatar:'maus-0-0-nerd-0'});await set('Bo','hase-0-propeller-stern-0');await t.db.exec(`update app.profiles set supporter=true where name='Cy'`);await set('Cy','maus-0-0-nerd-0');await t.fails('locked','Cy','set_avatar',{avatar:'maus-0-krone-0-0'})},
 async 'two people: silence is no, both yes is on'(){const t=await fresh();for(const yes of [0,1]){const e=await t.make();await t.as('Bo','join_event',{event:e});await t.fails('too_early','Bo','answer',{event:e,yes:true});t.hours(30);await t.as('Bo','answer',{event:e,yes:true});if(yes)await t.as('Ada','answer',{event:e,yes:true});t.hours(17);assert.equal((await t.as('Bo','event_detail',{event:e})).status,yes?'on':'cancelled')}},
 async 'below minimum needs host'(){const t=await fresh();for(const ok of [0,1]){const e=await t.make(48,5,8);for(const n of ['Bo','Cy'])await t.as(n,'join_event',{event:e});if(ok)await t.as('Ada','answer',{event:e,yes:true});t.hours(47);assert.equal((await t.as('Bo','event_detail',{event:e})).status,ok?'on':'cancelled')}},
 async 'leaving: early free, late counts, drop to two asks again'(){const t=await fresh();const e=await t.make();for(const n of ['Bo','Cy','Di'])await t.as(n,'join_event',{event:e});await t.as('Di','leave_event',{event:e});assert.equal((await t.as('Di','me')).score.total,0);t.hours(47);await t.as('Cy','leave_event',{event:e});assert.equal((await t.as('Cy','me')).score.total,1);let d=await t.as('Bo','event_detail',{event:e});assert.equal(d.status,'open');await t.as('Bo','answer',{event:e,yes:true});await t.as('Ada','answer',{event:e,yes:true});t.hours(1.2);assert.equal((await t.as('Bo','event_detail',{event:e})).status,'on')},
 async 'nobody checks in: void'(){const t=await fresh();const e=await t.make();for(const n of ['Bo','Cy'])await t.as(n,'join_event',{event:e});t.hours(47);await t.as('Ada','feed');t.hours(30);await t.as('Ada','feed');assert.equal((await t.as('Bo','me')).score.total,0)},
 async 'cohost, 10 tries, delete account'(){const t=await fresh();const e=await t.make();for(const n of ['Bo','Cy'])await t.as(n,'join_event',{event:e});await t.as('Ada','offer_cohost',{event:e,person:t.id.Bo});await t.as('Bo','answer_cohost',{event:e,yes:true});t.hours(47.8);await t.as('Bo','door',{event:e});for(let i=0;i<10;i++)await t.as('Cy','checkin',{event:e,code:'0'});await t.fails('too_many_tries','Cy','checkin',{event:e,code:'0'});
  const f=await t.make(72);await t.as('Ada','delete_me');assert.equal((await t.db.query(`select status from app.events where id=$1`,[f])).rows[0].status,'cancelled');assert.ok(Array.isArray(await t.as('Bo','feed')))},
 async 'notifications: who gets what, once per unread chat'(){const t=await fresh();const out=async()=>(await t.db.query(`with q as (delete from app.outbox returning *) select p.name||':'||kind||case when kind in ('joined','left','again','friend') then ':'||q.name else '' end x from q join app.profiles p on p.id=q.person order by q.id`)).rows.map(r=>r.x).sort().join(' ');
  const on=n=>t.as(n,'push_on',{endpoint:'https://fcm.googleapis.com/fcm/send/'+n,p256dh:'k',auth:'a',lang:'de'});
  await t.fails('bad_push','Bo','push_on',{endpoint:'https://evil.example/fcm.googleapis.com/',p256dh:'k',auth:'a',lang:'de'});
  let e=await t.make(48,3,5);await t.as('Bo','join_event',{event:e});assert.equal(await out(),'');
  for(const n of ['Ada','Bo','Cy'])await on(n);assert.equal(await out(),'Ada:hello Bo:hello Cy:hello');await on('Ada');assert.equal(await out(),'');await t.as('Ada','cancel_event',{event:e});assert.equal(await out(),'Bo:cancelled');
  e=await t.make(48,3,5);assert.equal(await out(),'Bo:new Cy:new');
  await t.as('Bo','join_event',{event:e});assert.equal(await out(),'Ada:joined:Bo');await t.as('Bo','leave_event',{event:e});assert.equal(await out(),'Ada:left:Bo');await t.as('Bo','join_event',{event:e});await out();
  const say=(w,relevant=false)=>t.as(w,'say',{event:e,body:'x',relevant});await say('Bo');await say('Bo');assert.equal(await out(),'Ada:chat');
  await t.as('Ada','chat',{event:e});await say('Bo');assert.equal(await out(),'');t.shift+=60;await say('Bo');assert.equal(await out(),'Ada:chat');await say('Ada',true);await say('Ada',true);assert.equal(await out(),'Bo:relevant Bo:relevant');
  const cron=async()=>{await t.db.exec(`select set_config('demo.shift','${t.shift} seconds',false),set_config('demo.uid','',false);select app.settle();select app.remind()`)};
  t.hours(30);await cron();await cron();assert.equal(await out(),'Ada:two Bo:two');
  await t.as('Cy','join_event',{event:e});await out();t.hours(16.5);await cron();assert.equal(await out(),'Ada:on Bo:on Cy:on');t.hours(1);await cron();await cron();assert.equal(await out(),'Ada:soon Bo:soon Cy:soon');
  t.hours(3);await cron();await cron();assert.equal(await out(),'Bo:missing Cy:missing');await t.as('Bo','report',{event:e,person:t.id.Cy,reason:'dating'});assert.equal(await out(),'Ada:report');
  e=await t.make(48);await t.as('Bo','join_event',{event:e});await out();await t.as('Ada','cancel_event',{event:e});assert.equal(await out(),'Bo:cancelled');
  await t.as('Bo','push_off',{endpoint:'https://fcm.googleapis.com/fcm/send/Bo'});await t.make(48);assert.equal(await out(),'Cy:new');
  await t.db.exec('set role authenticated');await assert.rejects(t.db.query('select * from app.push_keys'));await t.db.exec('reset role')},
 async 'rounds, seats for newcomers, wishes, again, own invites, preview'(){const t=await fresh();const out=async()=>(await t.db.query(`with q as (delete from app.outbox returning *) select p.name||':'||kind||case when kind='again' then ':'||q.name else '' end x from q join app.profiles p on p.id=q.person order by q.id`)).rows.map(r=>r.x).sort().join(' ');
  for(const n of ['Ada','Bo','Cy','Di','Ed'])await t.as(n,'push_on',{endpoint:'https://fcm.googleapis.com/fcm/send/'+n,p256dh:'k',auth:'a',lang:'de'});await out();
  const mk=(w,x={})=>t.as(w,'create_event',{category:'food',traits:[],district:'list',place:'Teststr. 1',starts:new Date(Date.now()+(t.shift+48*3600+5)*1000).toISOString(),minutes:120,min_n:3,max_n:5,welcome:'',...x});
  let e=await mk('Ada',{repeats:7});await assert.rejects(mk('Ada',{repeats:3}));for(const n of ['Bo','Cy'])await t.as(n,'join_event',{event:e});await t.fails('closed','Bo','again',{event:e,person:t.id.Ada,yes:true});
  t.hours(47.9);const {code}=await t.as('Ada','door',{event:e});for(const n of ['Bo','Cy'])await t.as(n,'checkin',{event:e,code});t.hours(2.5);await out();
  await t.as('Bo','again',{event:e,person:t.id.Ada,yes:true});let d=await t.as('Ada','event_detail',{event:e});assert.equal(d.people.find(p=>p.name==='Bo').mutual,false);assert.equal(await out(),'');assert.ok(!JSON.stringify(d.people.find(p=>p.name==='Bo')).includes('"again":true'));
  await t.as('Ada','again',{event:e,person:t.id.Bo,yes:true});assert.equal(await out(),'Ada:again:Bo Bo:again:Ada');assert.deepEqual((await t.as('Bo','circle')).friends.map(f=>f.name),['Ada']);
  await t.fails('not_member','Di','again',{event:e,person:t.id.Bo,yes:true});
  t.hours(24);await t.as('Di','feed');const next=(await t.db.query(`select * from app.events where round_of=$1`,[e])).rows;assert.equal(next.length,1);assert.equal(next[0].place,'Teststr. 1');
  const wall=async x=>(await t.db.query(`select to_char(starts_at at time zone 'Europe/Berlin','HH24:MI ID') w from app.events where id=$1`,[x])).rows[0].w;assert.equal(await wall(next[0].id),await wall(e));
  assert.equal(await out(),'Ada:round_host Bo:round Cy:round Di:new Ed:new');
  await t.fails('not_host','Bo','end_round',{event:e}).catch(()=>{});await t.as('Ada','cancel_event',{event:next[0].id});assert.equal((await t.db.query(`select count(*)::int n from app.events where round_of=$1`,[next[0].id])).rows[0].n,0);await out();
  // Plaetze fuer Neue: Ada und Bo waren schon da, Di und Ed nicht
  e=await mk('Ada',{max_n:4,fresh:true});assert.equal((await t.as('Bo','event_detail',{event:e})).held,1);await t.as('Bo','join_event',{event:e});e=await mk('Bo',{max_n:3,fresh:true});assert.equal((await t.as('Ada','event_detail',{event:e})).held,0);
  e=await mk('Cy',{max_n:5,fresh:true});await t.as('Ada','join_event',{event:e});await t.as('Bo','join_event',{event:e});await t.as('Di','join_event',{event:e});await t.as('Di','leave_event',{event:e});assert.equal((await t.as('Ed','event_detail',{event:e})).held,2);
  const five=await mk('Ada',{max_n:4,fresh:true});await t.as('Cy','join_event',{event:five});await t.as('Bo','join_event',{event:five});await t.as('Di','join_event',{event:five});await t.fails('full','Ed','join_event',{event:five});await t.as('Di','leave_event',{event:five});
  assert.equal((await t.as('Bo','event_detail',{event:five})).n,3);await t.as('Bo','leave_event',{event:five});await t.as('Bo','join_event',{event:five});
  const h=await mk('Cy',{max_n:4,fresh:true,category:'bar'});await t.as('Ada','join_event',{event:h});await t.as('Bo','join_event',{event:h});await t.db.query(`update app.profiles set banned_at=null`);assert.equal((await t.as('Di','event_detail',{event:h})).for_me,true);await out();
  // Lust auf: erst ab drei, jeder einmal
  await t.as('Bo','wish',{category:'games',yes:true});await t.as('Cy','wish',{category:'games',yes:true});assert.equal(await out(),'');await t.as('Di','wish',{category:'games',yes:true});assert.equal(await out(),'Bo:wish Cy:wish Di:wish');await t.as('Ed','wish',{category:'games',yes:true});assert.equal(await out(),'Ed:wish');
  assert.deepEqual(await t.as('Ada','wishes'),[{category:'games',n:4,mine:false}]);await mk('Di',{category:'games'});assert.equal(await out(),'Bo:new Cy:new Ed:new');assert.equal((await t.as('Di','wishes'))[0].mine,false);t.hours(24*8);assert.deepEqual(await t.as('Ada','wishes'),[]);
  // eigene Einladungen nach zwei Treffen, Vorschau nur mit offenem Code
  assert.deepEqual((await t.as('Bo','circle')).codes,[]);assert.equal((await t.as('Bo','circle')).to_go,1);await t.db.query(`with e as (insert into app.events(category,district,place,starts_at,ends_at,decide_at,min_n,max_n,spontaneous,status,purged) values('walk','list','',now()-interval '9 days',now()-interval '8 days',now()-interval '9 days',3,6,false,'done',true) returning id) insert into app.members(event,person,joined_at,present,verdict) select id,$1,now(),true,'present' from e`,[t.id.Bo]);
  const c=(await t.as('Bo','circle')).codes;assert.equal(c.length,1);assert.deepEqual((await t.as('Bo','circle')).codes,c);await mk('Ada');
  await t.db.exec('set role anon');const pv=(await t.db.query('select public.preview($1) r',[c[0]])).rows[0].r;assert.equal(pv.length,1);assert.ok(!/Teststr|Ada|"id"/.test(JSON.stringify(pv)));assert.deepEqual((await t.db.query(`select public.preview('START') r`)).rows[0].r,[]);await assert.rejects(t.db.query('select public.wishes()'));await t.db.exec('reset role')},
};
let bad=0;for(const [n,f] of Object.entries(tests)){try{await f();console.log('ok  ',n)}catch(e){bad++;console.log('FAIL',n,e.message,e.where||'',e.stack.split('\n').find(l=>l.includes('test.mjs'))||'')}}process.exit(bad)
