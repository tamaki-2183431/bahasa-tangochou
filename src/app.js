(function(){
'use strict';
var KEY='bahasa-tangochou-v1', DAY=86400000, INTERVAL=[1,3,7,14,30];
var LI={ja:0,id:1,en:2}, LANGS=['ja','id'];
var $=function(s,r){return (r||document).querySelector(s);};
var app=$('#app'), study=$('#study'), sheetWrap=$('#sheet');

/* ---------- storage ---------- */
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
function seedDeck(s){
  return {id:s.id,name:s.name,icon:s.icon,guide:s.guide||null,builtin:true,
    cards:s.cards.map(function(c,i){return {id:s.id+'-'+i,ja:c[0],yomi:c[1],romaji:c[2],id_:c[3],kana:c[4],note:c[5]||''};})};
}
function initial(){
  var nav=(navigator.language||'ja').slice(0,2);
  var ui=nav==='ja'?'ja':(nav==='id'||nav==='in')?'id':'en';
  return {v:1,settings:{ui:ui,learn:ui==='id'?'ja':'id',front:{ja:'id',id:'ja'},readings:true,autoplay:false,goal:10,order:'seq'},
    decks:SEED.map(seedDeck),progress:{ja:{},id:{}},sessions:{ja:{},id:{}},last:{ja:null,id:null},history:[]};
}
var DB, loadError=false;
try{
  var raw=localStorage.getItem(KEY);
  DB=raw?sanitizeBackup(JSON.parse(raw)):initial();
}catch(e){
  loadError=true; DB=initial();
  try{localStorage.setItem(KEY+'-broken',localStorage.getItem(KEY));}catch(_){}
}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){toast(t('saveFail'));}
}
if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(function(){});

/* ---------- helpers ---------- */
function t(k,v){
  var s=STR[k][LI[DB?DB.settings.ui:'ja']];
  if(v) s=s.replace(/\{(\w+)\}/g,function(_,n){return v[n];});
  return s;
}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function loc(v){if(!v)return ''; if(typeof v==='string')return v; return v[DB.settings.ui]||v.ja||v.en||v.id||'';}
function langName(l){return t(l==='ja'?'japanese':'indonesian');}
function deck(id){return DB.decks.filter(function(d){return d.id===id;})[0];}
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function prog(cid){return DB.progress[DB.settings.learn][cid];}
function isDone(cid){var p=prog(cid);return !!(p&&p.m);}
function isDue(cid){var p=prog(cid);return !!(p&&p.m&&p.due<=dayKey());}
function allCards(){return DB.decks.reduce(function(a,d){return a.concat(d.cards);},[]);}
function stats(cards){
  var m=0,l=0; cards.forEach(function(c){var p=prog(c.id); if(p){p.m?m++:l++;}});
  return {total:cards.length,m:m,l:l,n:cards.length-m-l,pct:cards.length?Math.round(m/cards.length*100):0};
}
function dayLog(){
  var k=dayKey(),lg=DB.settings.learn;
  return DB.history.filter(function(h){return h.d===k&&h.l===lg;})[0];
}
function streak(){
  var days={}; DB.history.forEach(function(h){if(h.l===DB.settings.learn&&h.a>0)days[h.d]=1;});
  var d=new Date(),n=0; d.setHours(12,0,0,0);
  if(!days[dayKey(d)]) d=new Date(d-DAY);
  while(days[dayKey(d)]){n++;d=new Date(d-DAY);}
  return n;
}
var toastTimer;
function toast(m){var el=$('#toast');el.textContent=m;el.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.classList.remove('on');},3200);}
var ICON={
 home:'<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
 decks:'<rect x="4" y="8" width="13" height="12" rx="2.5"/><path d="M8 4h10a2 2 0 0 1 2 2v10"/>',
 records:'<path d="M5 20V11M12 20V4M19 20v-6"/>',
 settings:'<circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
 sound:'<path d="M5 10v4h3l5 4V6l-5 4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>', check:'<path d="M5 12.5l4.2 4.2L19 7"/>', clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', undo:'<path d="M9 8H5V4M5.2 8.2A8 8 0 1 1 4 14"/>', back:'<path d="M15 5l-7 7 7 7"/>'
};
function ic(n){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+ICON[n]+'</svg>';}
function seg(act,val,opts,label){
  return '<div class="seg" role="group" aria-label="'+esc(label||'')+'">'+opts.map(function(o){
    return '<button data-act="'+act+'" data-v="'+o[0]+'" aria-pressed="'+(String(val)===String(o[0]))+'">'+esc(o[1])+'</button>';}).join('')+'</div>';
}
function bar(s){return '<div class="bar"><i style="width:'+(s.total?s.m/s.total*100:0)+'%"></i><b style="width:'+(s.total?s.l/s.total*100:0)+'%"></b></div>';}

/* ---------- views ---------- */
var view='home', openDeck=null;
function render(){
  document.documentElement.lang=DB.settings.ui;
  app.innerHTML=({home:vHome,decks:vDecks,deck:vDeck,records:vRecords,settings:vSettings})[view]();
  var cur=view==='deck'?'decks':view;
  $('#nav').innerHTML=['home','decks','records','settings'].map(function(v){
    return '<button data-act="nav" data-v="'+v+'"'+(v===cur?' aria-current="page"':'')+'>'+ic(v)+'<span>'+t(v)+'</span></button>';}).join('');
}
function go(v){view=v;render();window.scrollTo(0,0);}
function deckRow(d,act){
  var s=stats(d.cards);
  return '<button class="deck-row" data-act="'+act+'" data-v="'+esc(d.id)+'"><span class="deck-ic">'+esc(d.icon||'📘')+'</span>'+
   '<span class="deck-main"><span class="deck-name">'+esc(loc(d.name))+'</span><span class="deck-sub">'+t('cardsN',{n:s.total})+'<em>'+t('mastered')+' '+s.m+'</em></span>'+bar(s)+'</span><span class="deck-pct">'+s.pct+'<small>%</small></span></button>';
}
function resumable(){
  var lg=DB.settings.learn,k=DB.last[lg],s=k&&DB.sessions[lg][k];
  return s&&s.queue.length?k:null;
}
function vHome(){
  var S=DB.settings, st=stats(allCards()), k=resumable(), log=dayLog(), n=log?log.a:0;
  var due=allCards().filter(function(c){return isDue(c.id);}).length;
  var rs=k&&DB.sessions[S.learn][k];
  return '<header class="hero"><img src="'+HERO+'" width="1774" height="887" alt="Bahasa 単語帳 ことばで、もっと近くなる"></header>'+
  '<div class="page">'+
  '<div class="langs"><label><span>'+t('uiLang')+'</span><select data-change="ui">'+
    [['ja','日本語'],['id','Indonesia'],['en','English']].map(function(o){return '<option value="'+o[0]+'"'+(S.ui===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>'+
  '<div><span>'+t('learnLang')+'</span>'+seg('learn',S.learn,[['ja','🇯🇵 日本語'],['id','🇮🇩 Indonesia']],t('learnLang'))+'</div></div>'+
  '<section class="card-box summary"><div class="ring" style="--p:'+st.pct+'"><strong>'+st.pct+'<small>%</small></strong></div>'+
   '<div class="sum-side"><h2>'+t('mastery')+'</h2><dl><div><dt><i class="dot g"></i>'+t('mastered')+'</dt><dd>'+st.m+'</dd></div><div><dt><i class="dot o"></i>'+t('learning')+'</dt><dd>'+st.l+'</dd></div></dl>'+
   '<p class="today">'+t('today',{n:n,g:S.goal})+(streak()?'　🔥 '+t('streak',{n:streak()}):'')+'</p></div></section>'+
  (k?'<button class="btn primary big" data-act="resume">'+t('resume')+'<small>'+esc(k==='*'?t('allDecks'):loc((deck(k)||{}).name))+' ・ '+t('left',{n:rs.queue.length})+'</small></button>'+
     '<button class="btn ghost" data-act="setup" data-v="*">'+t('start')+'</button>'
   :'<button class="btn primary big" data-act="setup" data-v="*">'+t('start')+'</button>')+
  (due?'<button class="btn orange" data-act="due">'+t('reviewDue',{n:due})+'</button>':'')+
  '<h2 class="sec">'+t('deckList')+'</h2><div class="list">'+(DB.decks.length?DB.decks.map(function(d){return deckRow(d,'setup');}).join(''):'<p class="empty">'+t('emptyDecks')+'</p>')+'</div></div>';
}
function vDecks(){
  return '<div class="page top"><h1>'+t('decks')+'</h1><div class="two"><button class="btn primary" data-act="newDeck">＋ '+t('newDeck')+'</button><button class="btn ghost" data-act="import">'+t('importDeck')+'</button></div>'+
  '<div class="list">'+(DB.decks.length?DB.decks.map(function(d){return deckRow(d,'open');}).join(''):'<p class="empty">'+t('emptyDecks')+'</p>')+'</div></div>';
}
function vDeck(){
  var d=deck(openDeck); if(!d){view='decks';return vDecks();}
  return '<div class="page top"><button class="link" data-act="nav" data-v="decks">'+ic('back')+t('decks')+'</button>'+
  '<h1>'+esc(d.icon||'📘')+' '+esc(loc(d.name))+'</h1>'+(d.guide?'<p class="note">'+esc(loc(d.guide))+'</p>':'')+
  '<button class="btn primary" data-act="setup" data-v="'+esc(d.id)+'">'+t('study')+'</button>'+
  '<div class="chips"><button data-act="addCard">＋ '+t('addCard')+'</button><button data-act="rename">'+t('rename')+'</button><button data-act="export">'+t('exportDeck')+'</button><button class="danger" data-act="delDeck">'+t('delDeck')+'</button></div>'+
  '<div class="list">'+(d.cards.length?d.cards.map(function(c){
    var p=prog(c.id), s=p?(p.m?'mastered':'learning'):'fresh';
    return '<button class="word-row" data-act="editCard" data-v="'+esc(c.id)+'"><span><b lang="ja">'+esc(c.ja)+'</b><span lang="id">'+esc(c.id_)+'</span></span><em class="tag '+s+'">'+t(s)+'</em></button>';
  }).join(''):'<p class="empty">'+t('empty')+'</p>')+'</div></div>';
}
function vRecords(){
  var lg=DB.settings.learn, st=stats(allCards());
  var hist=DB.history.filter(function(h){return h.l===lg;}).sort(function(a,b){return b.d.localeCompare(a.d);});
  var days=[],max=1,d=new Date(); d.setHours(12,0,0,0);
  for(var i=6;i>=0;i--){var x=new Date(d-i*DAY),k=dayKey(x),h=hist.filter(function(e){return e.d===k;})[0];days.push({l:(x.getMonth()+1)+'/'+x.getDate(),a:h?h.a:0});max=Math.max(max,h?h.a:0);}
  return '<div class="page top"><h1>'+t('records')+'</h1>'+seg('learn',lg,[['ja','🇯🇵 '+t('japanese')],['id','🇮🇩 '+t('indonesian')]])+
  '<div class="tiles"><div><strong>'+(st.m+st.l)+'</strong><span>'+t('studied')+'</span></div><div><strong>'+st.m+'</strong><span>'+t('mastered')+'</span></div><div><strong>'+st.l+'</strong><span>'+t('learning')+'</span></div><div><strong>'+st.pct+'%</strong><span>'+t('mastery')+'</span></div></div>'+
  '<h2 class="sec">'+t('week')+'</h2><div class="card-box chart">'+days.map(function(x){return '<div><em>'+(x.a||'')+'</em><i style="height:'+Math.round(x.a/max*80)+'px"></i><span>'+x.l+'</span></div>';}).join('')+'</div>'+
  '<h2 class="sec">'+t('byDeck')+'</h2><div class="list">'+DB.decks.map(function(q){return deckRow(q,'open');}).join('')+'</div>'+
  '<h2 class="sec">'+t('history')+'</h2>'+(hist.length?'<ul class="card-box hist">'+hist.slice(0,60).map(function(h){return '<li><b>'+h.d+'</b><span>'+t('histRow',{a:h.a,b:h.r})+'</span></li>';}).join('')+'</ul>':'<p class="empty">'+t('noHistory')+'</p>')+'</div>';
}
function vSettings(){
  var S=DB.settings, on=[[1,'ON'],[0,'OFF']];
  function row(l,c){return '<div class="set"><span>'+l+'</span>'+c+'</div>';}
  return '<div class="page top"><h1>'+t('settings')+'</h1><div class="card-box">'+
   row(t('uiLang'),seg('ui',S.ui,[['ja','日本語'],['id','Indonesia'],['en','English']]))+
   row(t('learnLang'),seg('learn',S.learn,[['ja',t('japanese')],['id',t('indonesian')]]))+
   row(t('front'),seg('front',S.front[S.learn],[['ja',t('japanese')],['id',t('indonesian')]]))+
   row(t('showRead'),seg('readings',S.readings?1:0,on))+row(t('autoplay'),seg('autoplay',S.autoplay?1:0,on))+
   row(t('goal'),seg('goal',S.goal,[[5,'5'],[10,'10'],[20,'20'],[30,'30']]))+'</div>'+
  '<h2 class="sec">'+t('data')+'</h2><div class="menu"><button data-act="import">'+t('importDeck')+'</button><button data-act="guide">'+t('guide')+'</button><button data-act="backup">'+t('backup')+'</button><button data-act="restore">'+t('restore')+'</button><button data-act="reseed">'+t('reseed')+'</button><button class="danger" data-act="reset">'+t('resetP')+'</button></div>'+
  '<p class="note">'+t('howMastery')+'</p></div>';
}

/* ---------- sheet (modal) ---------- */
function openSheet(html,onClick){
  sheetWrap.innerHTML='<div class="scrim" data-s="x"></div><div class="panel" role="dialog" aria-modal="true">'+html+'</div>';
  sheetWrap.hidden=false;
  sheetWrap.onclick=function(e){
    var b=e.target.closest('[data-s]'); if(!b) return;
    if(b.dataset.s==='x') closeSheet(); else onClick(b.dataset.s,b.dataset.v,b);
  };
}
function closeSheet(){sheetWrap.hidden=true;sheetWrap.innerHTML='';sheetWrap.onclick=null;}
function confirmSheet(msg,label,yes){
  openSheet('<p class="ask">'+esc(msg)+'</p><div class="two"><button class="btn ghost" data-s="x">'+t('cancel')+'</button><button class="btn red" data-s="ok">'+esc(label)+'</button></div>',function(){closeSheet();yes();});
}
function fields(list){return list.map(function(f){return '<label class="field"><span>'+f[1]+'</span><input name="'+f[0]+'" value="'+esc(f[2])+'" maxlength="'+(f[3]||200)+'" autocomplete="off"></label>';}).join('');}
function val(n){return $('[name="'+n+'"]',sheetWrap).value.trim();}

function deckSheet(d){
  openSheet('<h2>'+t(d?'rename':'newDeck')+'</h2>'+fields([['name',t('deckName'),d?loc(d.name):'',60]])+'<button class="btn primary" data-s="ok">'+t('save')+'</button>',function(){
    var n=val('name'); if(!n) return;
    if(d){ if(n!==loc(d.name)) d.name=n; }
    else { d={id:'d-'+uid(),name:n,icon:'📘',cards:[]}; DB.decks.push(d); openDeck=d.id; view='deck'; }
    save();closeSheet();render();
  });
}
function cardSheet(d,c){
  var o=c||{};
  openSheet('<h2>'+t(c?'editCard':'addCard')+'</h2>'+fields([['ja',t('fJa'),o.ja],['yomi',t('fYomi'),o.yomi],['romaji',t('fRo'),o.romaji],['id_',t('fId'),o.id_],['kana',t('fKana'),o.kana],['note',t('fNote'),loc(o.note),500]])+
   '<button class="btn primary" data-s="ok">'+t('save')+'</button>'+(c?'<button class="btn text-red" data-s="del">'+t('del')+'</button>':''),function(a){
    if(a==='del'){confirmSheet(t('delCardQ'),t('del'),function(){
      d.cards.splice(d.cards.indexOf(c),1); LANGS.forEach(function(l){delete DB.progress[l][c.id];}); pruneSessions(); save();render();});return;}
    if(!val('ja')||!val('id_')){toast(t('required'));return;}
    var n=c||{id:'c-'+uid()};
    ['ja','yomi','romaji','id_','kana'].forEach(function(k){n[k]=val(k);});
    if(!c||val('note')!==loc(c.note)) n.note=val('note');
    if(!c) d.cards.push(n);
    save();closeSheet();render();toast(t('saved'));
  });
}
function pruneSessions(){
  var ids={}; allCards().forEach(function(c){ids[c.id]=1;});
  LANGS.forEach(function(l){Object.keys(DB.sessions[l]).forEach(function(k){
    var s=DB.sessions[l][k]; s.queue=s.queue.filter(function(i){return ids[i];});
    if(!s.queue.length||(k!=='*'&&!deck(k))) delete DB.sessions[l][k];
  });});
}

/* ---------- import / export ---------- */
function str(v,max){return typeof v==='string'?v.trim().slice(0,max||200):'';}
function txt(v){ /* 文字列 or {ja,id,en} */
  if(v&&typeof v==='object') return {ja:str(v.ja,800),id:str(v.id,800),en:str(v.en,800)};
  return str(v,800);
}
function cleanCard(c,n){
  var ja=str(c&&c.ja), ind=str(c&&(c.indonesian||c.id_||c.id));
  if(!ja||!ind) throw new Error('#'+n+': ja / indonesian');
  return {id:'c-'+uid(),ja:ja,yomi:str(c.yomi),romaji:str(c.romaji),id_:ind,kana:str(c.kana),note:txt(c.note)};
}
function importDecks(text){
  var m=String(text).match(/\{[\s\S]*\}/); if(!m) throw new Error('JSON');
  var j=JSON.parse(m[0]);
  var list=Array.isArray(j.decks)?j.decks:[j.deck||j];
  if(j.type==='bahasa-backup') throw new Error(t('restore'));
  var out=list.map(function(d){
    var name=txt(d&&d.name); if(!(typeof name==='string'?name:name.ja||name.id||name.en)) throw new Error('name');
    if(!Array.isArray(d.cards)||!d.cards.length) throw new Error('cards');
    if(d.cards.length>2000) throw new Error('cards > 2000');
    return {id:'d-'+uid(),name:name,icon:str(d.icon,4)||'📘',guide:d.guide?txt(d.guide):null,cards:d.cards.map(function(c,i){return cleanCard(c,i+1);})};
  });
  DB.decks=DB.decks.concat(out); save();
  return {d:out.length,c:out.reduce(function(a,d){return a+d.cards.length;},0)};
}
/* 保存データ・バックアップの形を検証する。壊れていれば例外 */
function sanitizeBackup(d){
  if(!d||d.v!==1||!Array.isArray(d.decks)||!d.settings||!d.progress) throw new Error('format');
  var S=d.settings;
  if(!(S.ui in LI)||LANGS.indexOf(S.learn)<0) throw new Error('settings');
  if(!S.front) S.front={ja:'id',id:'ja'};
  S.goal=Number(S.goal)||10;
  d.decks.forEach(function(k){
    if(!k||typeof k.id!=='string'||!Array.isArray(k.cards)) throw new Error('deck');
    k.cards.forEach(function(c){if(!c||typeof c.id!=='string'||typeof c.ja!=='string'||typeof c.id_!=='string') throw new Error('card');});
  });
  d.sessions=d.sessions||{}; d.last=d.last||{}; d.history=Array.isArray(d.history)?d.history:[];
  LANGS.forEach(function(l){
    d.progress[l]=d.progress[l]||{}; d.sessions[l]=d.sessions[l]||{};
    Object.keys(d.sessions[l]).forEach(function(k){var s=d.sessions[l][k]; if(!s||!Array.isArray(s.queue)||!Array.isArray(s.missed)) delete d.sessions[l][k];});
  });
  d.history=d.history.filter(function(h){return h&&/^\d{4}-\d\d-\d\d$/.test(h.d)&&(h.l==='ja'||h.l==='id');}).map(function(h){return {d:h.d,l:h.l,a:Number(h.a)||0,r:Number(h.r)||0};});
  return d;
}
function download(name,obj){
  var json=JSON.stringify(obj,null,2), file;
  try{file=new File([json],name,{type:'application/json'});}catch(e){}
  function dl(){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();a.remove();}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})&&matchMedia('(pointer:coarse)').matches){
    navigator.share({files:[file],title:name}).catch(function(e){if(e.name!=='AbortError')dl();});
  } else dl();
}
function exportDeck(d){
  download('bahasa-deck-'+(loc(d.name).replace(/[\\/:*?"<>|\s]+/g,'_')||'deck')+'.json',{type:'bahasa-deck',version:1,decks:[{name:d.name,icon:d.icon,guide:d.guide||undefined,
    cards:d.cards.map(function(c){return {ja:c.ja,yomi:c.yomi,romaji:c.romaji,indonesian:c.id_,kana:c.kana,note:c.note};})}]});
}
function fileSheet(title,onText){
  openSheet('<h2>'+title+'</h2><label class="btn ghost file">'+t('pick')+'<input type="file" accept=".json,application/json,text/plain" hidden></label><textarea rows="6" placeholder="'+esc(t('paste'))+'"></textarea><button class="btn primary" data-s="ok">'+t('load')+'</button>',
    function(){var v=$('textarea',sheetWrap).value; if(v.trim()) onText(v);});
  $('input[type=file]',sheetWrap).onchange=function(e){
    var f=e.target.files[0]; if(!f) return;
    if(f.size>5e6){toast(t('badJson',{e:'> 5MB'}));return;}
    f.text().then(onText);
  };
}
function importSheet(){
  fileSheet(t('importDeck'),function(x){
    try{var r=importDecks(x);closeSheet();render();toast(t('imported',r));}catch(e){toast(t('badJson',{e:e.message}));}
  });
}
function restoreSheet(){
  fileSheet(t('restore'),function(x){
    var d; try{var j=JSON.parse(x); if(j.type!=='bahasa-backup') throw new Error('type'); d=sanitizeBackup(j.data);}catch(e){toast(t('badJson',{e:e.message}));return;}
    confirmSheet(t('restoreQ'),t('restore'),function(){DB=d;save();render();toast(t('restored'));});
  });
}
var AI_PROMPT='日本人とインドネシア人が一緒に使う単語帳を作ります。\nテーマ：（例：Web制作のオンライン会議）\n枚数：10\n直訳ではなく、実際の会話で自然な表現にしてください。\n説明は書かず、次の形式のJSONだけを出力してください。\n\n{\n  "decks": [{\n    "name": {"ja": "デッキ名", "id": "Nama dek", "en": "Deck name"},\n    "cards": [{\n      "ja": "確認をお願いします",\n      "yomi": "かくにんをおねがいします",\n      "romaji": "kakunin o onegai shimasu",\n      "indonesian": "Tolong dicek, ya.",\n      "kana": "トロン ディチェッ ヤ",\n      "note": {"ja": "使う場面", "id": "Kapan dipakai", "en": "When to use it"}\n    }]\n  }]\n}';
function guideSheet(){
  openSheet('<h2>'+t('guide')+'</h2><p class="note">'+t('guideText')+'</p><textarea rows="12" readonly>'+esc(AI_PROMPT)+'</textarea><button class="btn primary" data-s="copy">'+t('copy')+'</button><button class="btn ghost" data-s="imp">'+t('importDeck')+'</button>',function(a){
    if(a==='imp') return importSheet();
    var ta=$('textarea',sheetWrap);
    function old(){ta.select();if(document.execCommand('copy'))toast(t('copied'));}
    if(navigator.clipboard) navigator.clipboard.writeText(AI_PROMPT).then(function(){toast(t('copied'));},old); else old();
  });
}
function resetSheet(){
  openSheet('<h2>'+t('resetP')+'</h2><p class="note">'+t('resetWhich')+'</p><button class="btn ghost" data-s="ja">'+t('japanese')+'</button><button class="btn ghost" data-s="id">'+t('indonesian')+'</button><button class="btn ghost" data-s="both">'+t('both')+'</button>',function(a){
    var ls=a==='both'?LANGS:[a], nm=a==='both'?t('both'):langName(a);
    confirmSheet(t('resetOk',{l:nm}),t('resetP'),function(){
      ls.forEach(function(l){DB.progress[l]={};DB.sessions[l]={};DB.last[l]=null;DB.history=DB.history.filter(function(h){return h.l!==l;});});
      save();render();
    });
  });
}

/* ---------- speech ---------- */
var speakToken=0, repeatOn=false;
function stopSpeech(){speakToken++;repeatOn=false;if(window.speechSynthesis)speechSynthesis.cancel();var b=$('[data-st="repeat"]');if(b)b.setAttribute('aria-pressed','false');}
function speak(text,lang,rate,loop){
  if(!window.speechSynthesis){toast(t('noSpeech'));return;}
  var tk=++speakToken; speechSynthesis.cancel();
  var code=lang==='ja'?'ja':'id', voices=speechSynthesis.getVoices();
  var v=voices.filter(function(x){var l=x.lang.toLowerCase();return l.indexOf(code)===0||(code==='id'&&l.indexOf('in')===0&&l.indexOf('in-id')===0);})[0];
  if(voices.length&&!v){toast(t('noVoice',{l:langName(lang)}));return;}
  (function once(){
    var u=new SpeechSynthesisUtterance(text.replace(/（[^）]*）/g,''));
    u.lang=lang==='ja'?'ja-JP':'id-ID'; if(v)u.voice=v; u.rate=rate;
    if(loop) u.onend=function(){setTimeout(function(){if(tk===speakToken)once();},700);};
    speechSynthesis.speak(u);
  })();
}

/* ---------- study setup ---------- */
function cardsFor(scope){return scope==='*'?allCards():(deck(scope)||{cards:[]}).cards;}
function poolFor(scope,mode){
  return cardsFor(scope).filter(function(c){return mode==='all'?true:mode==='done'?isDone(c.id):mode==='due'?isDue(c.id):!isDone(c.id);});
}
function setupSheet(scope){
  var lg=DB.settings.learn, saved=DB.sessions[lg][scope];
  var mode=poolFor(scope,'todo').length?'todo':'all';
  function draw(){
    var d=deck(scope);
    openSheet('<h2>'+esc(scope==='*'?t('allDecks'):loc(d.name))+'</h2>'+(d&&d.guide?'<p class="note">'+esc(loc(d.guide))+'</p>':'')+
     (saved?'<button class="btn orange" data-s="resume">'+t('resume')+'（'+t('left',{n:saved.queue.length})+'）</button>':'')+
     '<p class="lbl">'+t('which')+'</p><div class="choices">'+[['todo','mTodo'],['all','mAll'],['done','mDone']].map(function(m){
       var n=poolFor(scope,m[0]).length; return '<button data-s="mode" data-v="'+m[0]+'" aria-pressed="'+(mode===m[0])+'"'+(n?'':' disabled')+'><span>'+t(m[1])+'</span><b>'+n+'</b></button>';}).join('')+'</div>'+
     '<p class="lbl">'+t('order')+'</p><div class="seg">'+[['seq','seq'],['shuffle','shuffle']].map(function(o){return '<button data-s="order" data-v="'+o[0]+'" aria-pressed="'+(DB.settings.order===o[0])+'">'+t(o[1])+'</button>';}).join('')+'</div>'+
     '<p class="lbl">'+t('front')+'</p><div class="seg">'+LANGS.map(function(l){return '<button data-s="front" data-v="'+l+'" aria-pressed="'+(DB.settings.front[lg]===l)+'">'+langName(l)+'</button>';}).join('')+'</div>'+
     '<button class="btn primary big" data-s="go">'+t('go')+'</button>',function(a,v){
      if(a==='mode'){mode=v;draw();}
      else if(a==='order'){DB.settings.order=v;save();draw();}
      else if(a==='front'){DB.settings.front[lg]=v;save();draw();}
      else if(a==='resume'){closeSheet();openStudy(scope);}
      else {closeSheet();startSession(scope,poolFor(scope,mode).map(function(c){return c.id;}),DB.settings.order==='shuffle');}
    });
  }
  draw();
}
function startSession(scope,ids,mix){
  if(!ids.length){toast(t('noCards'));return;}
  ids=ids.slice();
  if(mix) for(var i=ids.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=ids[i];ids[i]=ids[j];ids[j]=x;}
  DB.sessions[DB.settings.learn][scope]={queue:ids,total:ids.length,missed:[],got:0};
  openStudy(scope);
}

/* ---------- study screen & swipe（操作感はFolioの仕分け画面を踏襲） ---------- */
var cur=null; /* {scope, flipped, busy, undo} */
function session(){return DB.sessions[DB.settings.learn][cur.scope];}
function findCard(id){return allCards().filter(function(c){return c.id===id;})[0];}
function openStudy(scope){
  cur={scope:scope,flipped:false,busy:false,undo:[]};
  DB.last[DB.settings.learn]=scope; save();
  study.hidden=false; document.body.classList.add('studying');
  if(!(history.state&&history.state.study)) history.pushState({study:1},'');
  drawStudy();
}
function closeStudy(){stopSpeech();cur=null;study.hidden=true;study.innerHTML='';document.body.classList.remove('studying');render();}
window.addEventListener('popstate',function(){closeSheet();if(cur)closeStudy();});
function leaveStudy(){ if(history.state&&history.state.study) history.back(); else closeStudy(); }

function face(c,l){
  var R=DB.settings.readings;
  var main=l==='ja'?c.ja:c.id_;
  var read=!R?'':l==='ja'?[c.yomi!==c.ja?c.yomi:'',c.romaji].filter(Boolean).map(esc).join('<br>'):esc(c.kana);
  return '<div class="phrase'+(main.length>14?' long':'')+'" lang="'+l+'">'+esc(main)+'</div>'+(read?'<div class="reading">'+read+'</div>':'');
}
function playBtn(l){return '<button class="play" data-st="say" data-v="'+l+'" aria-label="'+esc(langName(l))+'">'+ic('sound')+'</button>';}
function cardHTML(c){
  var f=DB.settings.front[DB.settings.learn], b=f==='ja'?'id':'ja', note=loc(c.note);
  return '<div class="flip"><div class="face front"><span class="flag">'+langName(f)+'</span>'+face(c,f)+playBtn(f)+'<span class="hint">'+t('tapFlip')+'</span></div>'+
   '<div class="face back"><div class="scroll"><span class="flag o">'+langName(b)+'</span>'+face(c,b)+playBtn(b)+'<hr><div class="sub">'+face(c,f)+playBtn(f)+'</div>'+(note?'<p class="memo">'+esc(note)+'</p>':'')+'</div></div></div>'+
   '<span class="stamp keep">'+t('remembered')+'</span><span class="stamp later">'+t('later')+'</span>';
}
function drawStudy(){
  var s=session();
  stopSpeech(); cur.flipped=false; cur.busy=false;
  var name=cur.scope==='*'?t('allDecks'):loc(deck(cur.scope).name);
  if(!s||!s.queue.length) return drawDone(name);
  var c=findCard(s.queue[0]), next=s.queue[1]&&findCard(s.queue[1]);
  var done=s.total-s.queue.length;
  study.innerHTML='<div class="st-head"><button class="ib" data-st="close" aria-label="'+t('close')+'">'+ic('x')+'</button><div><b>'+esc(name)+'</b><span>'+done+' / '+s.total+'</span></div><button class="ib" data-st="undo" aria-label="'+t('undo')+'"'+(cur.undo.length?'':' disabled')+'>'+ic('undo')+'</button></div>'+
   '<div class="st-bar"><i style="width:'+(done/s.total*100)+'%"></i></div>'+
   '<div class="stage">'+(next?'<article class="fc behind" aria-hidden="true"><div class="flip"><div class="face front">'+face(next,DB.settings.front[DB.settings.learn])+'</div></div></article>':'')+
   '<article class="fc" id="fc" tabindex="0">'+cardHTML(c)+'</article></div>'+
   '<div class="audio"><button data-st="rate" data-v="1">'+ic('sound')+t('normal')+'</button><button data-st="rate" data-v="0.55">🐢 '+t('slow')+'</button><button data-st="repeat" aria-pressed="false">🔁 '+t('repeat')+'</button></div>'+
   '<div class="judge"><button class="later" data-st="later">'+ic('clock')+t('later')+'</button><button class="keep" data-st="keep">'+ic('check')+t('remembered')+'</button></div>'+
   '<p class="swipe-hint">'+t('swipeHint')+'</p>';
  bindSwipe($('#fc'));
}
function drawDone(name){
  var s=session()||{got:0,missed:[]}, missed=s.missed.filter(findCard), got=s.got;
  delete DB.sessions[DB.settings.learn][cur.scope]; save();
  cur.undo=[]; cur.missed=missed;
  study.innerHTML='<div class="finish"><div class="party">🎉</div><h1>'+t('done')+'</h1><p>'+esc(name)+'</p><p class="note">'+t('doneSum',{a:got,b:missed.length})+'</p>'+
   (missed.length?'<button class="btn orange" data-st="again">'+t('again')+'</button>':'')+'<button class="btn primary" data-st="close">'+t('toHome')+'</button></div>';
}
function flip(){
  var el=$('#fc'); if(!el||cur.busy) return;
  cur.flipped=!cur.flipped; stopSpeech();
  el.classList.toggle('flipped',cur.flipped);
  if(cur.flipped&&DB.settings.autoplay) sayVisible(1);
}
function visibleLang(){var f=DB.settings.front[DB.settings.learn];return cur.flipped?(f==='ja'?'id':'ja'):f;}
function sayLang(l,rate,loop){var c=findCard(session().queue[0]);speak(l==='ja'?c.ja:c.id_,l,rate,loop);}
function sayVisible(rate,loop){sayLang(visibleLang(),rate,loop);}
function judge(ok){
  if(!cur||cur.busy) return;
  var s=session(); if(!s||!s.queue.length) return;
  cur.busy=true; stopSpeech();
  var el=$('#fc'), id=s.queue[0], lg=DB.settings.learn;
  /* 戻す用のスナップショット */
  var k=dayKey(), log=dayLog();
  cur.undo.push({s:JSON.stringify(s),id:id,p:DB.progress[lg][id]?JSON.stringify(DB.progress[lg][id]):null,day:k,hadLog:!!log,ok:ok});
  if(!log){log={d:k,l:lg,a:0,r:0};DB.history.push(log);}
  log.a++; if(ok)log.r++;
  var p=DB.progress[lg][id]||{m:false,box:0,due:'',seen:0};
  p.seen++;
  var missedBefore=s.missed.indexOf(id)>=0;
  s.queue.shift();
  if(ok){
    s.got++;
    if(!missedBefore){
      /* 期限前の復習では段階を進めない */
      if(!p.m||p.due<=k){p.box=Math.min(p.box+1,INTERVAL.length);p.due=dayKey(new Date(Date.now()+INTERVAL[p.box-1]*DAY));}
      p.m=true;
    }
  } else {
    p.m=false;p.box=0;p.due='';
    if(!missedBefore)s.missed.push(id);
    s.queue.splice(Math.min(3,s.queue.length),0,id);
  }
  DB.progress[lg][id]=p;
  save();
  el.style.transition='transform .32s cubic-bezier(.3,.8,.4,1), opacity .32s ease';
  el.style.transform='translate('+(ok?1:-1)*window.innerWidth*0.9+'px,0) rotate('+(ok?16:-16)+'deg)';
  el.style.opacity='0';
  el.querySelector(ok?'.stamp.keep':'.stamp.later').style.opacity=1;
  var me=cur; setTimeout(function(){if(cur===me)drawStudy();},290);
}
function undo(){
  if(cur.busy||!cur.undo.length) return;
  var u=cur.undo.pop(), lg=DB.settings.learn;
  DB.sessions[lg][cur.scope]=JSON.parse(u.s);
  if(u.p) DB.progress[lg][u.id]=JSON.parse(u.p); else delete DB.progress[lg][u.id];
  var log=DB.history.filter(function(h){return h.d===u.day&&h.l===lg;})[0];
  if(log){log.a--; if(u.ok)log.r--; if(!u.hadLog&&log.a<=0)DB.history.splice(DB.history.indexOf(log),1);}
  save(); drawStudy();
}
function bindSwipe(card){
  var drag=null, keep=card.querySelector('.stamp.keep'), later=card.querySelector('.stamp.later');
  card.addEventListener('pointerdown',function(e){
    if(cur.busy||drag||e.button>0) return;
    drag={x:e.clientX,y:e.clientY,dx:0,dy:0,moved:false,id:e.pointerId,btn:!!e.target.closest('button')};
  });
  card.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.id) return;
    drag.dx=e.clientX-drag.x; drag.dy=e.clientY-drag.y;
    if(!drag.moved){
      /* 音声ボタンの上から始めてもスワイプできるよう、動き出してから捕捉する */
      if(Math.abs(drag.dx)<=5&&Math.abs(drag.dy)<=5) return;
      drag.moved=true; card.style.transition='none';
      try{card.setPointerCapture(e.pointerId);}catch(err){}
    }
    var dx=drag.dx;
    card.style.transform='translate('+dx+'px,'+(drag.dy*0.15)+'px) rotate('+(dx/18)+'deg)';
    keep.style.opacity=dx>0?Math.min(1,dx/90):0;
    later.style.opacity=dx<0?Math.min(1,-dx/90):0;
    card.style.setProperty('--tint',dx>0?'var(--green)':'var(--orange)');
    card.style.setProperty('--tint-o',Math.min(1,Math.abs(dx)/90));
  });
  function springBack(){
    card.style.transition='transform .26s cubic-bezier(.22,.8,.3,1)';
    card.style.transform='translate(0,0) rotate(0)';
    keep.style.opacity=0;later.style.opacity=0;card.style.setProperty('--tint-o',0);
  }
  card.addEventListener('pointerup',function(e){
    if(!drag||e.pointerId!==drag.id) return;
    var d=drag; drag=null;
    if(!d.moved){if(!d.btn){springBack();flip();}return;}
    if(Math.abs(d.dx)>Math.abs(d.dy)&&Math.abs(d.dx)>86) judge(d.dx>0); else springBack();
  });
  function cancel(){if(drag){drag=null;springBack();}}
  card.addEventListener('pointercancel',cancel);
  /* 子要素の暗黙キャプチャ解除は無視する */
  card.addEventListener('lostpointercapture',function(e){if(e.target===card)cancel();});
}
study.addEventListener('click',function(e){
  var b=e.target.closest('[data-st]'); if(!b||!cur) return;
  var a=b.dataset.st;
  if(a==='close') leaveStudy();
  else if(a==='keep') judge(true);
  else if(a==='later') judge(false);
  else if(a==='undo') undo();
  else if(a==='say') sayLang(b.dataset.v,1);
  else if(a==='rate'){stopSpeech();sayVisible(Number(b.dataset.v));}
  else if(a==='repeat'){
    if(repeatOn) stopSpeech();
    else {repeatOn=true;b.setAttribute('aria-pressed','true');sayVisible(0.9,true);}
  }
  else if(a==='again') startSession(cur.scope,cur.missed,false);
});
document.addEventListener('keydown',function(e){
  if(!cur||!$('#fc')||e.target.closest('button,input,textarea')) return;
  if(e.key==='ArrowRight') judge(true); else if(e.key==='ArrowLeft') judge(false);
  else if(e.key===' '||e.key==='Enter'){e.preventDefault();flip();}
});
document.addEventListener('visibilitychange',function(){if(document.hidden&&cur)stopSpeech();});

/* ---------- actions ---------- */
function setOpt(k,v){
  var S=DB.settings;
  if(k==='ui'||k==='learn') S[k]=v;
  else if(k==='front') S.front[S.learn]=v;
  else if(k==='goal') S.goal=Number(v);
  else S[k]=v==='1';
  save();render();
}
document.addEventListener('change',function(e){var k=e.target.dataset&&e.target.dataset.change;if(k)setOpt(k,e.target.value);});
function handle(e){
  var b=e.target.closest('[data-act]'); if(!b) return;
  var a=b.dataset.act,v=b.dataset.v,d=deck(openDeck);
  if(a==='nav') go(v);
  else if(['ui','learn','front','goal','readings','autoplay'].indexOf(a)>=0) setOpt(a,v);
  else if(a==='open'){openDeck=v;go('deck');}
  else if(a==='setup') setupSheet(v);
  else if(a==='resume') openStudy(resumable());
  else if(a==='due') startSession('*',poolFor('*','due').map(function(c){return c.id;}),DB.settings.order==='shuffle');
  else if(a==='newDeck') deckSheet();
  else if(a==='rename') deckSheet(d);
  else if(a==='addCard') cardSheet(d);
  else if(a==='editCard') cardSheet(d,d.cards.filter(function(c){return c.id===v;})[0]);
  else if(a==='export') exportDeck(d);
  else if(a==='delDeck') confirmSheet(t('delDeckQ',{n:loc(d.name)}),t('delDeck'),function(){
    d.cards.forEach(function(c){LANGS.forEach(function(l){delete DB.progress[l][c.id];});});
    DB.decks.splice(DB.decks.indexOf(d),1);pruneSessions();save();go('decks');});
  else if(a==='import') importSheet();
  else if(a==='guide') guideSheet();
  else if(a==='backup') download('bahasa-backup-'+dayKey()+'.json',{type:'bahasa-backup',version:1,data:DB});
  else if(a==='restore') restoreSheet();
  else if(a==='reset') resetSheet();
  else if(a==='reseed'){SEED.forEach(function(s){if(!deck(s.id))DB.decks.push(seedDeck(s));});save();go('home');}
}
app.addEventListener('click',handle);
$('#nav').addEventListener('click',handle);
window.addEventListener('storage',function(e){ /* 別タブでの変更を取り込む */
  if(e.key===KEY&&e.newValue&&!cur){try{DB=sanitizeBackup(JSON.parse(e.newValue));render();}catch(_){}}
});
if(window.speechSynthesis) speechSynthesis.getVoices();
render();
if(loadError) toast(t('saveFail'));
else save();
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0) navigator.serviceWorker.register('sw.js').catch(function(){});
})();
