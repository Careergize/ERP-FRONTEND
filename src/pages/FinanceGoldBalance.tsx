import { useState } from 'react';
type Row=Record<string,unknown>;
export function FinanceGoldBalance({company,date,currency,accounts,retained,onLedger}:{company:string;date:string;currency:string;accounts:Row[];retained:string;onLedger:(code:string)=>void}) {
  const [selected,setSelected]=useState('');
  const fmt=(n:number)=>n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const render=(kinds:string[],sign:number)=>{
    const filtered=accounts.filter(a=>kinds.includes(String(a.kind)));
    const groups=Array.from(new Set(filtered.map(a=>String(a.group||a.kind))));
    return groups.map(group=>{const rows=filtered.filter(a=>String(a.group||a.kind)===group);const total=rows.reduce((n,a)=>n+Number(a.balance)*sign,0);return <div key={group}><div className="gold-bs-group"><strong>{group}</strong><strong>{fmt(total)}</strong></div>{rows.map(a=><button key={String(a.code)} className={'gold-bs-row '+(selected===String(a.code)?'gold-bs-selected':'')} onFocus={()=>setSelected(String(a.code))} onClick={()=>onLedger(String(a.code))} onKeyDown={e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const all=Array.from(e.currentTarget.closest('section')!.querySelectorAll<HTMLButtonElement>('.gold-bs-row'));all[all.indexOf(e.currentTarget)+(e.key==='ArrowDown'?1:-1)]?.focus();}}}><span>{String(a.name)}</span><span>{fmt(Number(a.balance)*sign)}</span><span/></button>)}</div>});
  };
  const source=accounts.filter(a=>['liability','equity'].includes(String(a.kind))).reduce((v,a)=>v-Number(a.balance),Number(retained));
  const assets=accounts.filter(a=>a.kind==='asset').reduce((v,a)=>v+Number(a.balance),0);
  return <section className="gold-balance-sheet" aria-label="Balance Sheet"><header className="gold-report-heading"><strong>{company}</strong><div>as at {date}</div><small>{currency}</small></header><h2 className="gold-balance-section">Sources of Funds:</h2>{render(['equity','liability'],-1)}<div className="gold-bs-group"><strong>Profit &amp; Loss A/c</strong><strong>{fmt(Number(retained))}</strong></div><div className="gold-bs-row gold-bs-total"><strong>Total</strong><span/><strong>{fmt(source)}</strong></div><h2 className="gold-balance-section">Application of Funds:</h2>{render(['asset'],1)}<div className="gold-bs-row gold-bs-total"><strong>Total</strong><span/><strong>{fmt(assets)}</strong></div>{Math.abs(source-assets)>.005&&<p role="alert">Difference: {fmt(assets-source)}. Review opening balances and journals.</p>}</section>;
}
