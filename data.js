/* 問道 V4 — standalone data layer, classic script, no dependencies. */
(function(root){
'use strict';
const REALM_MULT=[1,2.5,6,15,35,80,180,400,900];
const REALMS=['凡人','練氣','築基','結丹','元嬰','化神','煉虛','合體','大乘渡劫'];
const GRADES=['黃','玄','地','天'];
const PRICE_REALMS=[1,3,5,7];
const MASTERY=[0,100,300,700,1500,3000];
const MASTERY_NAMES=['初窺門徑','駕輕就熟','融會貫通','爐火純青','登峰造極','返璞歸真'];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const round=x=>Math.round(x*1e6)/1e6;
const level=x=>MASTERY.reduce((n,v)=>x>=v?n+1:n,0)||1;
const masteryFactor=x=>1+.25*(level(x)-1);
const foundation=xs=>1+.02*xs.filter(x=>x>=3000).length;
const price=(g,minutes=180)=>Math.round(REALM_MULT[PRICE_REALMS[g]]*minutes*1.15);
const breakthroughRates=[1,1,.8,.72,.64,.58,.52,.46,.4];
const STAGES=REALMS.flatMap((name,r)=>Array.from({length:r===0?9:4},(_,s)=>({id:`r${r}s${s}`,realm:r,stage:s,name:name+(r===0?`淬體${s+1}重`:['初期','中期','後期','大圓滿'][s]),exp:480*REALM_MULT[r],stats:{hp:Math.round(100*REALM_MULT[r]*(1+s*.12)),mp:Math.round(45*REALM_MULT[r]*(1+s*.12)),atk:Math.round(18*REALM_MULT[r]*(1+s*.12)),def:Math.round(8*Math.sqrt(REALM_MULT[r])*(1+s*.12)),speed:Math.round(20*Math.sqrt(REALM_MULT[r])*(1+s*.06)),crit:.12,dodge:.06,resist:0}})));
STAGES.forEach((s,i)=>{const next=STAGES[i+1];s.next=next?.id??null;s.exp=next?s.exp:0;s.success=next?(next.realm===s.realm?1:breakthroughRates[next.realm]):0;s.failureLoss=.2;});
function study({realm=0,minutes,mode='read',stoneBonus=0,deep=false}){if(!Number.isFinite(minutes)||minutes<=0||minutes>1440||!Number.isInteger(realm)||realm<0||realm>8||!['read','code'].includes(mode))throw Error('修煉參數錯誤');const c=REALM_MULT[realm],code=mode==='code';return {exp:round(minutes*c*(code?1.6:2)),stones:round(minutes*c*(code?1.3:1)*(1+clamp(stoneBonus,0,.5))),tech:code?round(minutes*c*.5):0,iron:code?round(minutes*c*.2):0,mastery:round(minutes*(deep?4:2))};}
const STUDY_DROPS={read:[['qi',20],['page',15],['herbBox',25],['weaponBox',5],['chaosBox',1],['herb',10],['none',24]],code:[['page',10],['weaponBox',30],['iron',25],['recipe',10],['chaosBox',1],['none',24]]};
function weighted(rows,rng=Math.random){let x=rng()*rows.reduce((a,b)=>a+b[1],0);for(const [id,w] of rows){x-=w;if(x<0)return id;}return rows.at(-1)[0];}
function studyDrops(mode,minutes,carry=0,bonus=0,rng=Math.random){const total=minutes+carry,n=Math.floor(total/10),rows=STUDY_DROPS[mode].map(([id,w])=>[id,id==='none'?w:w*(1+clamp(bonus,0,.2))]);const none=rows.find(x=>x[0]==='none');none[1]=100-rows.filter(x=>x!==none).reduce((a,b)=>a+b[1],0);return {carry:round(total-n*10),drops:Array.from({length:n},()=>weighted(rows,rng)).filter(x=>x!=='none')};}
const TYPES=['spirit','body','sword','blade','fist','shadow','artifact','secret'];
const TYPE_NAMES=['修靈心法','煉體功法','劍','刀','拳','暗器','法器','秘術'];
const PREFIX=[['青木','玄元','紫霞','太陰','星辰','混元','太虛','無極'],['鐵骨','蠻牛','金鐘','血煞','金剛','龍象','神魔','不滅'],['青鋒','落葉','追風','斷水','青蓮','驚雷','御天','誅仙'],['開山','斷骨','狂風','飲血','裂地','修羅','破軍','霸天'],['鐵山','鎮岳','伏虎','金剛','崩山','龍象','撼天','九霄'],['飛針','追魂','百毒','幽影','無相','夜行','破魂','絕影'],['青木','五雷','赤炎','玄冰','紫霄','鎮妖','天元','太乙'],['聚靈','玄陰','周天','回春','封魔','太虛','九宮','混沌']];
const SUFFIX=['心經','鍛體訣','劍訣','刀法','拳經','秘錄','御器法','神通'];
// Effects are executable through applyEffects; all fractions are decimal ratios.
const E=(op,value,extra={})=>({op,value,...extra});
function effects(t,j,g){const k=1+g*.25;const status=(id,chance=.35)=>E('status',.12*k,{id,chance,turns:3});const patterns=[
[E('mp',.12*k),E('regenMp',.025*k),E('crit',.04*k),E('skillPower',.08*k),E('costReduction',.08*k),E('resist',.08*k),E('regenHp',.02*k),E('atk',.10*k)],
[E('hp',.15*k),E('def',.15*k),E('reflect',.06*k),E('regenHp',.025*k),E('resist',.10*k),E('atk',.12*k),E('dodge',.04*k),E('hp',.22*k)],
[E('pierce',.15*k),E('hits',2),E('critBonus',.12*k),status('bleed'),E('hits',3),E('dodgeBuff',.15*k,{turns:2}),E('pierce',.25*k),E('hits',4)],
[status('armorBreak'),status('bleed'),E('lifesteal',.12*k),E('lowHpPower',.25*k),status('stun',.25),E('pierce',.22*k),E('shield',.12*k),E('hits',2)],
[E('shield',.18*k),status('stun',.35),E('heal',.12*k),E('guard',.25*k,{turns:2}),E('reflectBuff',.18*k,{turns:2}),status('armorBreak'),E('hits',2),E('shield',.25*k)],
[status('poison'),E('dodgeBuff',.22*k,{turns:2}),E('critBonus',.35*k),E('hits',3),status('bleed'),E('pierce',.20*k),E('speedBuff',.25*k,{turns:2}),E('sureHit',1)],
[status('burn'),status('stun',.3),E('pierce',.30*k),E('restoreMp',.12*k),E('heal',.18*k),E('hits',3),E('cleanse',1),E('critBonus',.20*k)],
[E('shield',.20*k),status('poison'),E('restoreMp',.20*k),E('heal',.25*k),status('armorBreak'),E('cleanse',1),E('guard',.35*k,{turns:2}),E('sureHit',1)]];return [patterns[t][j]];}
const ALL_SKILLS=TYPES.flatMap((type,t)=>GRADES.flatMap((grade,g)=>Array.from({length:[8,7,8,7][g]},(_,j)=>({id:`skill_${t}_${g}_${j}`,name:`${['凡塵','玄天','地煞','天極'][g]}${PREFIX[t][j]}${SUFFIX[t]}`,type,grade:g,passive:t<2,price:price(g,120+j*16),mp:t<2?0:Math.round((6+j*1.5)*(1+g*.6)),mult:t<2?0:round(1.4+g*.42+j*.065),effects:effects(t,j,g),capstone:t<2?E('resist',.05):[E('pierce',.15),E('hits',1,{add:true}),E('lifesteal',.08),E('shield',.08),E('critBonus',.1),E('restoreMp',.08)][t-2]}))));
const STATUS={poison:{name:'劇毒',turns:3,dot:.025},burn:{name:'灼燒',turns:3,dot:.03},bleed:{name:'流血',turns:3,dot:.02},stun:{name:'暈眩',turns:1},armorBreak:{name:'破甲',turns:3,defReduction:.25}};
function inflict(target,id,chance=1,rng=Math.random,log=()=>{}){if(!STATUS[id])return false;if(rng()>=clamp(chance,0,1))return false;if(rng()<clamp(target.resist||0,0,.85)){log(`${target.name||'目標'}的護身靈光成功抵抗了${STATUS[id].name}！`);return false;}target.status??={};if(id==='stun'&&(target.status.stun||target.stunImmune))return false;target.status[id]=STATUS[id].turns;return true;}
function tickStatus(target){let damage=0;for(const [id,n] of Object.entries(target.status||{})){if(n>0&&STATUS[id]?.dot)damage+=Math.min(target.maxHp*STATUS[id].dot,target.boss?target.maxHp*.015:Infinity);}target.hp=Math.max(0,target.hp-Math.round(damage));return Math.round(damage);}
function endTurn(target){const stunned=target.status?.stun>0;for(const id of Object.keys(target.status||{})){if(--target.status[id]<=0)delete target.status[id];}target.stunImmune=!!stunned;for(const id of Object.keys(target.buffs||{})){if(--target.buffs[id].turns<=0)delete target.buffs[id];}}
function applyEffects(list,actor,target,ctx={},rng=Math.random,log=()=>{}){actor.buffs??={};for(const e of list){const v=e.value;switch(e.op){case 'status':inflict(target,e.id,e.chance,rng,log);break;case 'heal':actor.hp=Math.min(actor.maxHp,actor.hp+actor.maxHp*v);break;case 'restoreMp':actor.mp=Math.min(actor.maxMp,actor.mp+actor.maxMp*v);break;case 'shield':actor.shield=(actor.shield||0)+actor.maxHp*v;break;case 'cleanse':actor.status={};break;case 'hits':ctx.hits=e.add?(ctx.hits||1)+v:Math.max(ctx.hits||1,v);break;case 'pierce':case 'critBonus':case 'lifesteal':case 'lowHpPower':case 'sureHit':ctx[e.op]=(ctx[e.op]||0)+v;break;case 'guard':case 'dodgeBuff':case 'speedBuff':case 'reflectBuff':actor.buffs[e.op]={value:v,turns:e.turns};break;default:ctx[e.op]=(ctx[e.op]||0)+v;}}return ctx;}
function damage(actor,target,skill=null,xp=0,match=false,ctx={},rng=Math.random){const dodge=clamp((target.dodge||0)+(target.buffs?.dodgeBuff?.value||0),0,.65);if(!ctx.sureHit&&rng()<dodge)return {damage:0,crit:false,miss:true,hits:0};const crit=rng()<clamp((actor.crit||0)+(ctx.critBonus||0),0,.85);const def=target.def*(target.status?.armorBreak?.valueOf()>0?.75:1)*(1-clamp(ctx.pierce||0,0,.85));const mult=skill?skill.mult*masteryFactor(xp)*(match?1.15:1)*(1+(actor.skillPower||0)):1;let d=actor.atk*100/(100+def)*mult;if(skill)d+=actor.atk*.12;if(actor.hp/actor.maxHp<.4)d*=1+(ctx.lowHpPower||0);d*=crit?1.6:1;d*=1-clamp(target.buffs?.guard?.value||0,0,.8);return {damage:Math.max(1,Math.round(d)),crit,miss:false,hits:ctx.hits||1};}
function receive(target,amount){const absorbed=Math.min(target.shield||0,amount);target.shield=(target.shield||0)-absorbed;const actual=Math.min(target.hp,amount-absorbed);target.hp-=actual;return actual;}
function speedOrder(a,b,rng=Math.random){const speed=x=>x.speed*(1+(x.buffs?.speedBuff?.value||0));return {playerFirst:speed(a)>=speed(b),extra:speed(a)>=1.5*speed(b)&&rng()<.35};}
const MAP_NAMES=['青雲山脈','黑風妖林','赤焰荒域','血月古墟','北冥冰海','九霄雷域','太虛星海','神魔戰場','九重天'];
const BEASTS=['狼','蛇','豬','狐','蠍','蛛','熊','鷹','蛟','鯨','麒麟'];
const BOSS_NAMES=['山君','妖狐王','狼王','地龍','蠍皇','骨將','蛛皇','鬼王','魔尊'];
const BOSS_OPS=['burst','shield','poison','burn','bleed','stun','armorBreak','heal','enrage'];
function monster(r,j,boss){const c=REALM_MULT[r],scale=1+j*.07,base=STAGES.find(s=>s.realm===r).stats;const op=BOSS_OPS[j%9];return {id:`${boss?'boss':'mob'}_${r}_${j}`,name:MAP_NAMES[r]+(boss?BOSS_NAMES[j]:BEASTS[j]),realm:r,stage:Math.min(r===0?8:3,Math.floor(j*(r===0?9:4)/(boss?r+1:r+3))),boss,hp:Math.round(base.hp*scale*(boss?2.1:.85)),atk:Math.round(base.atk*scale*(boss?1.15:.75)),def:Math.round(base.def*scale*(boss?1.3:.8)),speed:Math.round(base.speed*(.75+j*.06)),crit:.08,dodge:.04,resist:boss?.25:.05,mechanic:{op:boss?op:['poison','burn','bleed','armorBreak','stun'][j%5],every:boss?3+j%2:4,power:round((boss?1.5:1.1)+r*.025+j*.025)},counter:['護盾','破盾','淨化','治療','護盾','抗性','煉體','爆發','控制'][j%9],loot:{stones:Math.round(c*(boss?35:6)*scale),herb:boss?3:1,core:boss?3:1,page:boss?2:1,iron:round(c*(boss?3:.5)),equipmentChance:boss?1:.12,box:boss?'bossBox':null,material:`${MAP_NAMES[r]}${boss?BOSS_NAMES[j]:BEASTS[j]}精魄`}};}
const ALL_MAPS=MAP_NAMES.map((name,r)=>({id:`map_${r}`,name,realm:r,monsters:Array.from({length:r+3},(_,j)=>monster(r,j,false)),bosses:Array.from({length:r+1},(_,j)=>monster(r,j,true))}));
function bossAction(m,actor,target,turn,rng=Math.random,log=()=>{}){const {op,every,power}=m.mechanic;if(turn%every)return 1;if(STATUS[op])inflict(target,op,.65,rng,log);else if(op==='shield')actor.shield=(actor.shield||0)+actor.maxHp*.15;else if(op==='heal')actor.hp=Math.min(actor.maxHp,actor.hp+actor.maxHp*.12);else if(op==='enrage')actor.buffs={...actor.buffs,guard:{value:.15,turns:2}};return ['burst','enrage'].includes(op)?power:1;}
const SLOTS=['weapon','robe','crown','boots','ring','jade'];
const RARITIES=['凡品','靈品','法寶','古寶','通天靈寶','混沌至寶'];
const WEAPONS=['青鋒劍','霸山刀','龍象拳套','追魂匣','五雷杖','周天陣盤'];
const EQUIP_NAMES=['','護身法衣','凝神法冠','踏雲仙靴','聚靈納戒','護心玉佩'];
const EQUIP_PREFIX=['青木','玄鐵','赤霞','紫霄','太乙','混沌'];
const EQUIPMENTS= SLOTS.flatMap((slot,s)=>Array.from({length:6},(_,q)=>Array.from({length:s===0?6:1},(_,w)=>{const k=q+1;const stats=[{atk:4*k,crit:.01*k},{hp:18*k,def:3*k},{mp:9*k,skillPower:.025*k},{speed:3*k,dodge:.012*k},{stoneBonus:.025*k,dropBonus:.02*k},{regenHp:.003*k,regenMp:.005*k,resist:.025*k}][s];return {id:`eq_${s}_${q}_${w}`,name:EQUIP_PREFIX[q]+(s===0?WEAPONS[w]:EQUIP_NAMES[s]),slot,rarity:q,weaponType:s===0?TYPES[w+2]:null,stats,price:Math.round(90*2.6**q)};})).flat());
const BOXES={herbBox:[65,25,8,1.7,.28,.02],weaponBox:[40,35,18,6,.9,.1],bossBox:[15,30,30,19,5,1],chaosBox:[5,15,25,30,20,5]};
function rollEquipment(box,realm,rng=Math.random){const q=weighted(BOXES[box].map((w,i)=>[i,w]),rng);const pool=EQUIPMENTS.filter(e=>e.rarity===q);return {...pool[Math.floor(rng()*pool.length)],realm,upgrade:0};}
function equipmentStats(e){return Object.fromEntries(Object.entries(e.stats).map(([k,v])=>[k,v*(1+.08*e.upgrade)*(['hp','mp','atk'].includes(k)?REALM_MULT[e.realm||0]:['def','speed'].includes(k)?Math.sqrt(REALM_MULT[e.realm||0]):1)]));}
function upgradeQuote(e){const l=e.upgrade;return l>=15?null:{iron:Math.ceil(2*(l+1)*(e.rarity+1)*Math.sqrt(REALM_MULT[e.realm||0])),chance:Math.max(.45,1-l*.04),tech:Math.ceil(5*(l+1)*(e.rarity+1))};}
const RECIPES=[{id:'foundation',name:'築基丹',realm:2,herb:5,core:2,chance:.8,bonus:.18},{id:'gold',name:'結金丹',realm:3,herb:8,core:3,chance:.75,bonus:.18},{id:'nascent',name:'元嬰丹',realm:4,herb:12,core:5,chance:.7,bonus:.2},{id:'heal',name:'九轉回春丹',realm:0,herb:6,core:2,chance:.85,heal:.65},{id:'insight',name:'悟道神丹',realm:0,herb:10,core:4,chance:.7,mastery:300},{id:'heaven',name:'天元破境丹',realm:5,herb:18,core:8,chance:.65,bonus:.22}].map(x=>({...x,price:price(x.realm<=2?0:x.realm<=3?1:x.realm<=5?2:3,150),recipe:1}));
function brewChance(recipe,tech){return clamp(recipe.chance+Math.min(.2,Math.max(0,tech)*.001),0,.98);}
function synthesize(grade,owned,rng=Math.random){const all=ALL_SKILLS.filter(s=>s.grade===grade),fresh=all.filter(s=>!owned.includes(s.id)),pool=fresh.length?fresh:all;const skill=pool[Math.floor(rng()*pool.length)];return {skill,duplicate:owned.includes(skill.id),mastery:owned.includes(skill.id)?150:0,cost:10};}
const TASK_REWARDS=[15,30,60,100,160].map((stones,i)=>({stones,box:i<2?'herbBox':i<4?'weaponBox':'bossBox',count:i===1||i===3?2:1}));
const API={REALM_MULT,REALMS,GRADES,PRICE_REALMS,MASTERY,MASTERY_NAMES,STAGES,TYPES,TYPE_NAMES,ALL_SKILLS,ALL_MAPS,EQUIPMENTS,equipmentsData:EQUIPMENTS,SLOTS,RARITIES,BOXES,RECIPES,STATUS,STUDY_DROPS,TASK_REWARDS,clamp,level,masteryFactor,foundation,price,study,studyDrops,weighted,inflict,tickStatus,endTurn,applyEffects,damage,receive,speedOrder,bossAction,rollEquipment,equipmentStats,upgradeQuote,brewChance,synthesize};
root.GAME_DATA=API;Object.assign(root,{ALL_SKILLS,ALL_MAPS,REALM_MULT});if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof globalThis!=='undefined'?globalThis:this);
