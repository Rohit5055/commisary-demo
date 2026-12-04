import {LIMIT,goods,pesos,card,post,totals,weekStart} from './ledger.js';
const $ = id => document.getElementById(id);
const scope = new URL('./',document.baseURI).pathname;
const clock = new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
const opening = indexedDB.open('commissary-training-v1:'+scope,1);
opening.onupgradeneeded = () => {
  const store=opening.result.createObjectStore('ledger');
  store.put({next:1,accounts:[{id:1,uid:'DEMO-1001',entries:[]}]},'book');
};
const db = new Promise((resolve,reject) => {
  opening.onsuccess=()=>resolve(opening.result);
  opening.onerror=()=>reject(Error('Local storage is unavailable. Try a regular browser profile.'));
});
async function access(mode, work){
  const connection = await db;
  return new Promise((resolve,reject)=>{
    const tx=connection.transaction('ledger',mode);
    const store=tx.objectStore('ledger');
    const get=store.get('book');
    let value, error;
    get.onsuccess=()=>{
      try {
        const book=get.result;
        value=work(book);
        if(mode==='readwrite') store.put(book,'book');
      } catch(e) {error=e;tx.abort();}
    };
    tx.oncomplete=()=>resolve(value);
    tx.onabort=()=>reject(error || Error('Storage operation failed. Check the account before retrying.'));
  });
}
let selected=null;
let busy=false;
function notice(message,error=false){$('message').textContent=message;$('message').classList.toggle('error',error);}
function showAccount(visible){$('welcome').hidden=visible;$('active').hidden=!visible;}
function closeAccount(){selected=null;showAccount(false);$('uid').value='';$('uid').focus();notice('');}
function tab(deposit){
  $('purchase').hidden=deposit;$('deposit').hidden=!deposit;
  $('buyTab').setAttribute('aria-pressed',String(!deposit));$('depTab').setAttribute('aria-pressed',String(deposit));
}
function preview(){
  const qty=Number($('qty').value);
  $('buy').textContent=qty>0 && Number.isInteger(qty) && qty<=999
    ? 'Confirm purchase · '+pesos(goods[Number($('item').value)].cents*qty) : 'Confirm purchase';
}
async function render(){
  const uid=selected;
  if(!uid) return;
  const a=await access('readonly',b=>b.accounts.find(x=>x.uid===uid));
  if(selected!==uid) return;
  if(!a) throw Error('Card has no assigned account.');
  const week=weekStart(new Date());
  const {balance,spent}=totals(a.entries,week);
  $('account').textContent='Test account '+String(a.id).padStart(3,'0');
  $('balance').textContent=pesos(balance);$('left').textContent=pesos(LIMIT-spent);
  $('week').textContent='Week of '+week+' · Manila time · '+pesos(spent)+' spent';
  $('history').replaceChildren();
  for(const row of a.entries.slice(-8).reverse()){
    const li=document.createElement('li'),small=document.createElement('small');
    li.textContent=row.kind+' · '+pesos(row.cents)+' · '+row.detail;
    small.textContent='Receipt #'+row.id+' · '+clock.format(new Date(row.time))+' (Manila)';
    li.append(small);$('history').append(li);
  }
  if(!a.entries.length) $('history').textContent='No entries yet.';
  showAccount(true);
}
async function openCard(text){
  closeAccount();
  const uid=card(text);
  const found=await access('readonly',book=>book.accounts.some(a=>a.uid===uid));
  if(!found) throw Error('Unknown test card. Assign it before use.');
  selected=uid;$('uid').value=uid;$('purchase').reset();$('deposit').reset();preview();tab(false);
  await render();
}
function action(id,event,fn){
  $(id).addEventListener(event,async e=>{
    e.preventDefault();
    if(busy) return;
    busy=true;const root=document.querySelector('.grid');root.inert=true;
    try{notice('');await fn();}catch(error){notice(error.message,true);}
    finally{root.inert=false;busy=false;}
  });
}
for(const [index,g] of goods.entries()) $('item').add(new Option(g.name+' · '+pesos(g.cents),index));
preview();
$('qty').oninput=preview;$('item').onchange=preview;
$('close').onclick=closeAccount;
$('buyTab').onclick=()=>tab(false);$('depTab').onclick=()=>tab(true);
$('uid').oninput=()=>{selected=null;showAccount(false);notice('');};
action('lookup','submit',()=>openCard($('uid').value));
action('sample','click',()=>openCard('DEMO-1001'));
action('enroll','submit',async()=>{
  const uid=card($('newuid').value);
  await access('readwrite',book=>{
    if(book.accounts.some(a=>a.uid===uid)) throw Error('Card already assigned.');
    book.accounts.push({id:book.accounts.length+1,uid,entries:[]});
  });
  $('enroll').reset();document.querySelector('details').open=false;
  await openCard(uid);notice('Test card assigned.');
});
async function transact(input){
  const uid=selected;
  const row=await access('readwrite',book=>post(book,uid,input));
  if(input.kind==='Purchase'){$('qty').value='';preview();}else{$('deposit').reset();}
  await render();notice(row.kind+' recorded · '+pesos(row.cents)+' · receipt #'+row.id);
}
action('purchase','submit',()=>transact({kind:'Purchase',item:Number($('item').value),qty:$('qty').value}));
action('deposit','submit',()=>transact({kind:'Deposit',amount:$('amount').value,ref:$('ref').value}));
function refresh(){render().catch(e=>notice(e.message,true));}
window.addEventListener('focus',refresh);
setInterval(refresh,60000);
db.catch(e=>notice(e.message,true));
async function cacheApp(){
  try{
    if(!('serviceWorker' in navigator)) throw Error();
    await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
    const status=()=>{$('offline').textContent=navigator.onLine?'Ready for offline use':'Offline · ready to use';};
    status();window.addEventListener('online',status);window.addEventListener('offline',status);
  }catch{$('offline').textContent='Offline setup unavailable · open via HTTPS or localhost';}
}
cacheApp();
