export const LIMIT = 100000;
export const goods = [
  {name:'Soap bar', cents:2500}, {name:'Notebook', cents:5000},
  {name:'Toothbrush', cents:3500}, {name:'Pencil', cents:750}
];
export const pesos = cents => new Intl.NumberFormat('en-PH', {style:'currency',currency:'PHP'}).format(cents / 100);
export function money(text) {
  const match = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) throw Error('Enter a peso amount with up to two decimal places.');
  const cents = Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
  if (cents < 1) throw Error('Enter an amount above zero.');
  return cents;
}
export function card(text) {
  const value = text.trim().toUpperCase();
  if (!/^[A-Z0-9-]{1,64}$/.test(value)) throw Error('Use 1–64 letters, digits or hyphens for the card ID.');
  return value;
}
const manilaDate = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'});
export function weekStart(time) {
  const parts = Object.fromEntries(manilaDate.formatToParts(time).map(p => [p.type,p.value]));
  const monday = new Date(Date.UTC(Number(parts.year), Number(parts.month)-1, Number(parts.day)));
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay()+6)%7);
  return monday.toISOString().slice(0,10);
}
export function totals(entries, week) {
  let balance=0,spent=0;
  for(const row of entries) {
    balance += row.kind === 'Deposit' ? row.cents : -row.cents;
    if (row.kind === 'Purchase' && row.week === week) spent+=row.cents;
  }
  return {balance,spent};
}
export function post(book, uid, input, now = new Date()) {
  const account = book.accounts.find(a => a.uid === uid);
  if (!account) throw Error('Open an assigned test card first.');
  const week = weekStart(now);
  const {balance,spent} = totals(account.entries,week);
  let cents,detail;
  if (input.kind === 'Deposit') {
    cents = money(input.amount);
    detail = input.ref.trim().toUpperCase();
    if (!/^[A-Z0-9-]{1,40}$/.test(detail)) throw Error('Enter a receipt reference using letters, digits or hyphens.');
    if (book.accounts.some(a => a.entries.some(e => e.kind==='Deposit' && e.detail===detail))) throw Error('This deposit receipt has already been posted.');
  } else if(input.kind === 'Purchase') {
    const item=goods[input.item],qty=Number(input.qty);
    if(!item || !Number.isSafeInteger(qty) || qty<1 || qty>999) throw Error('Choose an item and a quantity from 1 to 999.');
    cents=item.cents*qty;
    if (cents>balance) throw Error('Insufficient account balance.');
    if (spent+cents>LIMIT) throw Error('Purchase exceeds the ₱1,000 weekly limit.');
    detail=qty+' × '+item.name;
  } else throw Error('Unknown transaction.');
  const row={id:book.next++,kind:input.kind,cents,detail,week,time:now.toISOString()};
  account.entries.push(row);
  return row;
}
