// The active card has its own closing snapshot. Checking keeps its original start date.
function cardPosition(f,core){
 const p=f.activeCard, cents=n=>Math.round(n*100);
 const rows=f.tx.filter(t=>t.account==='Credit card'&&(p?t.date>p.asOf:t.date>=f.start));
 const current=(cents(f.card)+rows.reduce((n,t)=>n+cents(t.delta),0))/100;
 if(!p)return {total:current,current};
 const paid=rows.some(t=>t.type==='Card payment'&&cents(-t.delta)===cents(p.statement)&&t.date>=p.planned);
 const pending=paid?0:p.statement;
 const paycheck=Math.min(pending,Math.max(0,f.budget?.pay||0));
 return {current,total:(cents(current)+cents(core.promo||0))/100,limit:p.limit,
 available:(cents(p.limit)-cents(current))/100,util:(current/p.limit*100).toFixed(1)+'%',
 after:(cents(current)-cents(pending))/100,checking:(cents(pending)-cents(paycheck))/100,
 paid,statement:p.statement,planned:p.planned,paycheck};
}
