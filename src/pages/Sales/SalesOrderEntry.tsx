import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { financeErrorMessage } from '@/lib/financeApiErrors';
import { Card } from '@/components/ui/Card';
import { ENTRY_INPUT, SearchSelect } from '@/components/ui/SearchSelect';

type Options={currency:string;products:{id:string|number;name:string;unit:string}[];customers:{id:number;name:string}[];orders:{id:number;number:string;date:string;requiredDate:string;customer:string;item:string;unit:string;quantity:string;unitPrice:string;discount:string;currency:string}[]};
const config={headers:{'X-Accounting-Company':'1'}};
const today=()=>new Date().toLocaleDateString('en-CA');
export function SalesOrderEntry({kind='sale'}:{kind?:'sale'|'purchase'}){
  const purchase=kind==='purchase';
  const endpoint=purchase?'/accounting/purchase-orders/':'/accounting/sales-orders/';
  const partyLabel=purchase?'Supplier':'Customer';
  const title=purchase?'Purchase':'Sales';
  const [data,setData]=useState<Options>(),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const [fields,setFields]=useState({product:'',number:'',date:today(),requiredDate:today(),party:'',quantity:'',unitPrice:'',discount:'0',currency:''});
  const [itemName,setItemName]=useState(''),[customerName,setCustomerName]=useState('');
  const change=(key:keyof typeof fields,value:string)=>setFields(f=>({...f,[key]:value}));
  const load=async()=>{try{const result=(await api.get<Options>(endpoint,config)).data;setData(result);setFields(f=>({...f,currency:f.currency||result.currency}));}catch(e){setError(financeErrorMessage(e));}};
  useEffect(()=>{void load();},[kind]);
  const save=async(e:FormEvent)=>{e.preventDefault();if(busy)return;setBusy(true);setError('');setNotice('');try{const result=await api.post(endpoint,fields,config);setNotice(`${title} Order ${result.data.number} saved in AccountERP.`);setFields(f=>({...f,number:'',quantity:''}));await load();}catch(e){setError(financeErrorMessage(e));}finally{setBusy(false);}};
  return <Card><h2 className="text-lg font-semibold text-navy">{title} Orders</h2><p className="my-2 text-sm text-gray-500">Orders are shared with AccountERP. {purchase?'Record goods received and the supplier bill separately.':'Invoice the order to record revenue and stock delivery.'}</p>{error&&<p role="alert" className="text-red-700">{error}</p>}{notice&&<p role="status">{notice}</p>}
    {!data?<button className="border px-3 py-2" onClick={()=>void load()}>Reload order options</button>:<><form onSubmit={save}><fieldset disabled={busy} className="grid gap-4 mt-4 sm:grid-cols-2 lg:grid-cols-3">
      <label>Item{!data.products.length&&<span role="status" className="block text-sm text-amber-800">No inventory items found. Add a finished-goods item in Stock or a stock item in AccountERP.</span>}<SearchSelect label="Item" value={itemName} options={data.products.map(p=>({id:String(p.id),name:p.name,detail:p.unit}))} onChange={name=>{setItemName(name);change('product','');}} onSelect={p=>{setItemName(p.name);change('product',p.id);}}/></label>
      <label>Order number<input required className={ENTRY_INPUT} value={fields.number} onChange={e=>change('number',e.target.value)}/></label>
      <label>Order date<input required className={ENTRY_INPUT} type="date" value={fields.date} onChange={e=>change('date',e.target.value)}/></label>
      <label>Required date<input required className={ENTRY_INPUT} type="date" min={fields.date} value={fields.requiredDate} onChange={e=>change('requiredDate',e.target.value)}/></label>
      <label>{partyLabel}<SearchSelect label={partyLabel} value={customerName} options={data.customers.map(p=>({id:String(p.id),name:p.name}))} onChange={name=>{setCustomerName(name);change('party','');}} onSelect={p=>{setCustomerName(p.name);change('party',p.id);}}/></label>
      <label>Ordered quantity<input required className={ENTRY_INPUT} type="number" min="0.000001" step="any" value={fields.quantity} onChange={e=>change('quantity',e.target.value)}/></label>
      <label>Unit price<input required className={ENTRY_INPUT} type="number" min="0" step="any" value={fields.unitPrice} onChange={e=>change('unitPrice',e.target.value)}/></label>
      <label>Discount (%)<input required className={ENTRY_INPUT} type="number" min="0" max="100" step="any" value={fields.discount} onChange={e=>change('discount',e.target.value)}/></label>
      <label>Currency<input required className={ENTRY_INPUT} maxLength={3} value={fields.currency} onChange={e=>change('currency',e.target.value.toUpperCase())}/></label>
      <div><button disabled={busy||!fields.product||!fields.party} className="border bg-navy text-white px-4 py-2">{busy?'Saving...':'Save order'}</button></div>
    </fieldset></form></>}
  </Card>;
}
