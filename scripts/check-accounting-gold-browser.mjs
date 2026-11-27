import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {spawn} from 'node:child_process';
import {mkdtemp, rm, writeFile, readdir, readFile, mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, dirname, resolve} from 'node:path';

const book={company:'Synthetic Packaging Ltd',currency:'UGX',startDate:'2026-01-01',fiscalMonth:1,closedThrough:'',valuation:'weighted-average'};
const bootstrap={book,canWrite:true,canConfigure:true,parties:[{id:1,name:'Customer Alpha',kind:'customer'},{id:2,name:'Supplier Beta',kind:'supplier'}],accounts:[{code:'1100',name:'Cash',kind:'asset',cash:true,control:false},{code:'1200',name:'Bank',kind:'asset',cash:true,control:false},{code:'1210',name:'MTN Mobile Money',kind:'asset',cash:true,control:false},{code:'6100',name:'Transport',kind:'expense',cash:false,control:false}]};
const document={id:1,number:'RCPT-001',date:'2026-10-15',kind:'receipt',party:1,partyName:'Customer Alpha',currency:'UGX',fx:'1',total:'125000',outstanding:null,unallocated:'125000',reversed:false,notes:'Customer collection',items:[],allocations:[],journal:[{id:1,account:'1210',accountName:'MTN Mobile Money',cash:true,debit:'125000',credit:'0'},{id:2,account:'1300',accountName:'Customer receivables',cash:false,debit:'0',credit:'125000'}]};
const report={currency:'UGX',profitLoss:{income:'850000',expenses:'510000',netProfit:'340000',accounts:[]},balanceSheet:{assets:'1300000',liabilities:'420000',equity:'540000',retainedEarnings:'340000',difference:'0',accounts:[]},trialBalance:[{code:'1300',balance:'275000'},{code:'2100',balance:'-180000'}],trialDifference:'0',cashFlow:{operating:'210000'},cashFlowDetails:[{category:'operating',inflows:'400000',outflows:'190000',net:'210000'}],cashBank:[{code:'1100',name:'Cash',closing:'240000'},{code:'1200',name:'Bank',closing:'475000'},{code:'1210',name:'MTN Mobile Money',closing:'90000'}],partyBalances:[],ledger:[],ledgerOpening:'0',ledgerClosing:'0',transactions:[{kind:'invoice',date:'2026-10-15',baseNet:'850000'},{kind:'bill',date:'2026-10-14',baseNet:'320000'}],documents:[document],inventory:[],customerProfit:{rows:[{customerId:1,customer:'Customer Alpha',income:'850000',costOfSales:'460000',otherCosts:'20000',netProfit:'370000'}],details:[],unassignedIncome:'0',unassignedCosts:'30000',unassignedNet:'-30000',companyNetProfit:'340000'},assignableCosts:[{line:5,document:'EXP-001',date:'2026-10-12',account:'Transport',remaining:'30000'}],orderCommitments:{asOf:'2026-10-30',sales:[{number:'SO-001',party:'Customer Alpha',date:'2026-10-12',currency:'USD',item:'Bags',unit:'pcs',ordered:'100',invoiced:'40',remaining:'60',remainingValue:'300',status:'Approved'}],purchases:[],totals:[],issues:[],basis:'Current saved order scope. Values before tax and discounts.'}};
bootstrap.groups=[{id:10,name:'Expenses',kind:'expense',parent_id:null},{id:11,name:'Assets',kind:'asset',parent_id:null}];
bootstrap.accounts.push({code:'3100',name:'Opening equity',kind:'equity',cash:false,control:false});
bootstrap.costCategories=[];bootstrap.currencies=[{code:'UGX',name:'Reporting currency',symbol:'UGX'}];bootstrap.voucherTypes=[];

function profitFixture(customer){
 const scoped=!!customer;
 const values=scoped?{sales:200,cost_of_sales:50,direct_expense:0,other_income:0,indirect_expense:0,unclassified_income:0,unclassified_expense:0}:{sales:1000,cost_of_sales:400,direct_expense:100,other_income:50,indirect_expense:100,unclassified_income:0,unclassified_expense:0};
 const labels={sales:'Sales accounts',cost_of_sales:'Cost of goods sold',direct_expense:'Direct expenses',other_income:'Indirect income',indirect_expense:'Indirect expenses',unclassified_income:'Unclassified income',unclassified_expense:'Unclassified expenses'};
 const gross=scoped?150:500,net=scoped?150:450;
 return {company:'Synthetic Packaging Ltd',currency:'UGX',start:'2026-10-01',end:'2026-10-31',customer:scoped?{id:1,name:'Customer Alpha'}:null,
  sections:Object.entries(values).map(([key,value],i)=>({key,label:labels[key],total:String(value),groups:value?[{name:'Synthetic group',total:String(value)}]:[],accounts:value?[{code:String(4100+i),name:'Synthetic '+labels[key],group:'Synthetic group',amount:String(value),entries:[{line:i+1,document:i+1,number:'PL-VOUCHER-'+key,date:'2026-10-15',voucherType:'Synthetic voucher',kind:'invoice',customer:'Customer Alpha',category:'Synthetic category',amount:String(value),currency:'UGX',fx:'1',paymentType:'credit'}]}]:[]})),
  salesBreakdown:[{kind:'cash',label:'Cash sales',amount:scoped?'0':'400'},{kind:'credit',label:'Credit sales',amount:scoped?'200':'600'},{kind:'unclassified',label:'Sales without recorded cash/credit type',amount:'0'}],
  totals:{income:scoped?'200':'1050',expenses:scoped?'50':'600',grossProfit:String(gross),netProfit:String(net),tradingTotal:scoped?'200':'1000',operatingTotal:scoped?'150':'550'},
  stock:scoped?null:{openingValue:'1000',receipts:'0',issues:'400',closingValue:'600',rows:[{item:'finished:fixture',name:'Synthetic finished goods',unit:'ctn',openingQuantity:'100',openingValue:'1000',receipts:'0',issues:'400',closingQuantity:'60',closingValue:'600'}]},
  purchases:scoped?null:{total:'300',rows:[{document:99,number:'PL-PURCHASE',date:'2026-10-10',supplier:'Supplier Beta',amount:'300'}]},
  companyUnassigned:{income:'0',expenses:'100'},pendingEvents:[],warnings:scoped?['Customer P&L includes attributed entries only. Company stock is not allocated to this customer.']:[],basis:'Posted journals only. Supporting stock and purchases are not added to expenses again.'};
}
const commands=[];const voucherDownloads=[];let failVoucherDownload=false;
const server=await createServer({server:{port:0,host:'127.0.0.1'},define:{'import.meta.env.VITE_API_BASE_URL':JSON.stringify('/__finance-api')},plugins:[{
  name:'finance-browser-fixtures',
  resolveId(id){if(id==='/__finance-check-entry.tsx')return '\0finance-check-entry.tsx';},
  load(id){if(id.replaceAll('\\','/').endsWith('/src/context/InventoryContext.tsx'))return `export const useInventory=()=>({finishedProducts:[],finishedMovements:[],rawMaterials:[],finishedLoading:false,rawLoading:false,finishedError:'',rawError:'',reloadFinished:async()=>{},reloadRaw:async()=>{}});`;if(id==='\0finance-check-entry.tsx')return `import React from 'react';import {createRoot} from 'react-dom/client';import {AccountingPage} from '/src/pages/Accounting.tsx';import '/src/index.css';createRoot(document.getElementById('root')).render(React.createElement(AccountingPage));`;},
  configureServer(vite){vite.middlewares.use(async(req,res,next)=>{
    if(req.url?.startsWith('/__finance-api/')){
      if(req.url.includes('/vouchers/')&&req.url.includes('/pdf/')){
        voucherDownloads.push(req.url);
        if(failVoucherDownload){res.statusCode=403;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({detail:'Voucher download is not permitted.'}));return;}
        res.setHeader('Content-Type','application/pdf');res.setHeader('Content-Disposition','attachment; filename="RCPT-001.pdf"');res.end(Buffer.from('%PDF-1.4\nSynthetic voucher download fixture\n%%EOF'));return;
      }
      let data=report;
      if(req.method==='POST') {let body='';for await(const chunk of req)body+=chunk;const payload=JSON.parse(body);commands.push(payload);data=req.url.includes('/voucher-entry/')?{document:1,number:payload.kind==='invoice'?'SAL-000001':'PAY-000001'}:document;
        const kind=req.url.split('/masters/')[1]?.split('/')[0];
        const id=100+commands.length;
        if(kind==='groups')bootstrap.groups.push({id,name:payload.name,kind:payload.kind,parent_id:payload.parent??null});
        if(kind==='accounts')bootstrap.accounts.push({...payload,group_id:payload.group,control:false});
        if(kind==='cost-categories')bootstrap.costCategories.push({id,name:payload.name});
        if(kind==='currencies')bootstrap.currencies.push(payload);
        if(kind==='voucher-types')bootstrap.voucherTypes.push({id,name:payload.name,base_kind:payload.baseKind});
        if(kind==='ledger-update'){const row=(payload.ledgerType==='account'?bootstrap.accounts:bootstrap.parties).find(r=>String(payload.ledgerType==='account'?r.code:r.id)===String(payload.ledger));if(row){row.name=payload.name;row.group_id=payload.group;}}
        if(kind==='ledger-delete'){if(payload.ledgerType==='account')bootstrap.accounts=bootstrap.accounts.filter(r=>r.code!==payload.ledger);else bootstrap.parties=bootstrap.parties.filter(r=>r.id!==payload.ledger);}
        if(kind==='pnl-classification'){const account=bootstrap.accounts.find(a=>a.code===payload.account);if(account)account.pnl_section=payload.section;}
        if(kind==='group-membership'){const ledger=bootstrap.accounts.find(a=>a.code===payload.ledger);if(ledger)ledger.group_id=payload.group;}
        if(kind)data={id};}
      else if(req.url.includes('/detailed-profit-loss/'))data=profitFixture(new URL(req.url,'http://fixture').searchParams.get('customer'));
      else if(req.url.includes('/voucher-entry/'))data={company:book.company,currency:'UGX',startDate:book.startDate,accounts:[...bootstrap.accounts,...[{code:'4100',name:'Sales',kind:'income',cash:false,control:false},{code:'2300',name:'Goods received clearing',kind:'liability',cash:false,control:true},{code:'2200',name:'Output tax',kind:'liability',cash:false,control:true},{code:'1500',name:'Input tax',kind:'asset',cash:false,control:true}].filter(a=>!bootstrap.accounts.some(b=>b.code===a.code))].map(a=>({...a,balance:'0'})),parties:bootstrap.parties.map(p=>({...p,balance:'0'})),products:[{id:1,name:'Fixture mobile',unit:'pcs',quantity:'10',serialised:false,batchRequired:false}],types:[],godowns:[{id:1,name:'Main godown'}],centres:[],openInvoices:[],originals:[],stockReferences:[]};
      else if(req.url.includes('/banking/'))data={profiles:[{id:1,ledger:'1200',name:'Operating bank',kind:'bank',provider:'manual',bankName:'',country:'',accountNumber:'',bookBalance:'1000',chequeLayout:{}}],accounts:[],bank:1,currency:'UGX',transactions:[],journals:[],statements:[],matches:[],chequeBooks:[],cheques:[],deposits:[],payments:[],voucherChoices:[],suggestions:[],livePaymentProcessing:false};
      else if(req.url.includes('/mis/'))data={currency:'UGX',basis:'Synthetic posted records.',documents:[document],reports:{'Day Book':[{document:1,number:'RCPT-001',date:'2026-10-15'}],'Net profit':[{netProfit:'340000',voucherIds:[1]}],'Cash Flow':[{month:'2026-10',inflow:'125000',outflow:'0',net:'125000',voucherIds:[1]}]},currentAccounts:[],metrics:{grossProfit:'400000',netProfit:'340000',cashInflow:'125000',cashOutflow:'0'}};
      else if(req.url.includes('/outstanding/'))data={rows:[],totals:[]};
      else if(req.url.includes('/purchase-workspace/'))data={supplierReport:[],itemReport:[],orders:[]};
      else if(req.url.includes('/stock-workspace/'))data={masters:[{id:1,kind:'unit',name:'kg',parent_id:null,job_worker:''}],movements:[],products:[],summary:[],godownSummary:[],batchSummary:[],ageing:[],orders:[],prices:[],batchProfit:[],negativeStock:[],currency:'UGX',basis:'Synthetic inventory fixtures'};
      else if(req.url.includes('/planning/'))data={centres:[],budgets:[]};
      else if(req.url.includes('/companies/'))data=[{id:1,company:book.company,currency:'UGX',start_date:book.startDate}];
      else if(req.url.includes('/setup/'))data=bootstrap;
      else if(req.url.includes('/valuation-items/'))data=[{id:'finished:fixture-cartons',name:'Fixture cartons',unit:'ctn',valuedUnit:'Ctn',lastDate:'2026-10-30'},{id:'raw:fixture-material',name:'Fixture raw material',unit:'kg',valuedUnit:null,lastDate:null}];
      else if(req.url.includes('/posting-queue/')||req.url.includes('/purchase-bills/'))data=[];
      res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));return;
    }
    if(req.url==='/__finance-check'){
      res.setHeader('Content-Type','text/html');res.end(await vite.transformIndexHtml('/__finance-check',`<html><head><meta name="viewport" content="width=device-width,initial-scale=1"/></head><body style="background:#f5f7f5;margin:0;padding:24px"><div id="root"></div><script type="module" src="/__finance-check-entry.tsx"></script></body></html>`));return;
    }next();
  });}
}]});
let chrome,ws;const profile=await mkdtemp(join(tmpdir(),'finance-browser-'));
try{
 await server.listen();const url=server.resolvedUrls.local[0]+'__finance-check';
 chrome=spawn(process.env.CHROME_PATH||'C:/Users/server/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe',['--headless','--no-sandbox','--disable-gpu','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
 const endpoint=await new Promise((resolve,reject)=>{let logs='';const timer=setTimeout(()=>reject(new Error('Chromium startup timeout')),15000);chrome.stderr.on('data',chunk=>{logs+=chunk;const match=logs.match(/DevTools listening on (ws:\/\/\S+)/);if(match){clearTimeout(timer);resolve(match[1]);}});chrome.on('error',reject);});
 ws=new WebSocket(endpoint);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
 let id=0;const pending=new Map();ws.addEventListener('message',event=>{const data=JSON.parse(String(event.data));if(data.id&&pending.has(data.id)){const {resolve,reject,timer}=pending.get(data.id);clearTimeout(timer);pending.delete(data.id);data.error?reject(new Error(data.error.message)):resolve(data.result);}});
 const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const requestId=++id;const timer=setTimeout(()=>{pending.delete(requestId);reject(new Error('CDP timeout: '+method));},10000);pending.set(requestId,{resolve,reject,timer});ws.send(JSON.stringify({id:requestId,method,params,sessionId}));});
 const {targetId}=await send('Target.createTarget',{url:'about:blank'});const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
 const cdp=(method,params={})=>send(method,params,sessionId);
 const evaluate=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const wait=async expression=>{const deadline=Date.now()+10000;while(Date.now()<deadline){if(await evaluate(expression))return;await new Promise(r=>setTimeout(r,75));}throw new Error('UI wait timed out: '+expression+'; page: '+await evaluate(`document.body?.innerText`));};
 const click=async text=>{await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(text)});if(!b)throw Error('Missing button: '+${JSON.stringify(text)});b.click();})()`);};
 await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});await cdp('Page.navigate',{url});

 await wait(`document.body?.innerText.includes('Gateway of AccountERP')&&!!document.querySelector('.gold-gateway-menu')`);
 assert.equal(await evaluate(`getComputedStyle(document.querySelector('.gold-topbar')).backgroundColor`),'rgb(21, 128, 61)');
 assert.equal(await evaluate(`getComputedStyle(document.querySelector('.finance-navigation button[aria-current="page"]')).backgroundColor`),'rgb(255, 204, 50)');
 assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('.gold-functions button')).backgroundColor`),'rgb(21, 128, 61)');
 await mkdir('output',{recursive:true});
 await writeFile('output/accounting-gold-gateway.png',Buffer.from((await cdp('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
 await click('Balance Sheet');await wait(`!!document.querySelector('.gold-balance-sheet')`);
 await writeFile('output/accounting-gold-balance-sheet.png',Buffer.from((await cdp('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'F5',code:'F5',windowsVirtualKeyCode:116});
 await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'F5',code:'F5',windowsVirtualKeyCode:116});
 await wait(`!!document.querySelector('[aria-label="Payment ledger"]')`);
 assert.equal(await evaluate(`document.body.innerText.includes('Voucher type')`),false);
 await evaluate(`document.querySelector('[aria-label="Payment ledger"]').focus()`);
 await wait(`document.body.innerText.includes('Transport')`);
 assert.ok(await evaluate(`document.body.innerText.includes('Customer Alpha')&&document.body.innerText.includes('Supplier Beta')`));
 await evaluate(`([...document.querySelectorAll('[role=option]')].find(o=>o.textContent.includes('Transport'))).click()`);
 assert.equal(await evaluate(`document.querySelector('[aria-label="Payment ledger"]').value`),'Transport');
 await evaluate(`(()=>{const input=document.querySelector('[aria-label="Amount"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'5000');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await writeFile('output/accounting-payment-voucher.png',Buffer.from((await cdp('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'F8',code:'F8',windowsVirtualKeyCode:119});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'F8',code:'F8',windowsVirtualKeyCode:119});
 await wait(`!!document.querySelector('[aria-label="Party A/c name"]')`);
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'h',code:'KeyH',modifiers:2,windowsVirtualKeyCode:72});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'h',code:'KeyH',modifiers:2,windowsVirtualKeyCode:72});
 await wait(`!!document.querySelector('[aria-label="Service description 1"]')`);
 await evaluate(`document.querySelector('[aria-label="Party A/c name"]').focus()`);
 await wait(`[...document.querySelectorAll('[role=option]')].some(o=>o.textContent.includes('Customer Alpha'))`);
 await evaluate(`([...document.querySelectorAll('[role=option]')].find(o=>o.textContent.includes('Customer Alpha'))).click()`);
 await evaluate(`(()=>{const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;for(const [label,value] of [['Service description 1','Repair service'],['Rate 1','20000'],['Tax rate 1','18']]){const input=document.querySelector('[aria-label="'+label+'"]');setter.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));}})()`);
 await writeFile('output/accounting-sales-voucher.png',Buffer.from((await cdp('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'a',code:'KeyA',modifiers:2,windowsVirtualKeyCode:65});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',modifiers:2,windowsVirtualKeyCode:65});
 await wait(`document.body.innerText.includes('Sales SAL-000001 saved')`);
 assert.equal(commands.at(-1).kind,'invoice');assert.equal(commands.at(-1).mode,'accounting');assert.equal(commands.at(-1).items[0].description,'Repair service');
 for(const [key,modifier,expected] of [['F6',1,'credit-note'],['F5',1,'debit-note'],['F7',1,'stock-journal'],['F7',2,'physical'],['F8',1,'delivery'],['F9',1,'receipt-note'],['F8',2,'sale-order'],['F9',2,'purchase-order']]){
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,modifiers:modifier});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,modifiers:modifier});
  await wait(`document.querySelector('[aria-label="Voucher category"]')?.value===${JSON.stringify(expected)}`);
 }
 await click('Gateway');await click('Banking & cash');await wait(`document.body.innerText.includes('Banking & cash management')`);
 assert.ok(await evaluate(`document.body.innerText.includes('Bank name (can fill later)')`));
 await writeFile('output/accounting-banking.png',Buffer.from((await cdp('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
 await click('Inventory');await wait(`!!document.querySelector('.gold-stock-menu')`);await click('Units');
 await wait(`[...document.querySelectorAll('.gold-stock-workspace th')].some(t=>t.textContent==='Actions')`);
 assert.equal(await evaluate(`document.querySelectorAll('.gold-stock-workspace table').length`),1);
 assert.ok(await evaluate(`(()=>{const row=document.querySelector('.gold-stock-workspace tbody tr');return row?.innerText.includes('kg')&&row.innerText.includes('Edit')&&row.innerText.includes('Delete');})()`));
 await writeFile('output/accounting-inventory-actions.png',Buffer.from((await cdp('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
 await evaluate(`document.querySelector('.gold-stock-workspace tbody tr button').click()`);
 await wait(`document.body.innerText.includes('Update record')`);
 await click('Gateway');
 await click('Reports & MIS');
 await wait(`!!document.querySelector('.gold-report-directory')`);
 assert.equal(await evaluate(`document.querySelectorAll('.gold-report-directory>section').length`),5);
 assert.equal(await evaluate(`document.querySelectorAll('[aria-label="MIS report"] optgroup option').length`),39);
 await writeFile('output/accounting-mis-dashboard.png',Buffer.from((await cdp('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
 await evaluate(`(()=>{const select=document.querySelector('[aria-label="MIS report"]');select.value='Net profit';select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(`!!document.querySelector('table[aria-label="Net profit"] tbody tr')`);
 await evaluate(`document.querySelector('table[aria-label="Net profit"] tbody tr').click()`);
 await wait(`document.body.innerText.includes('Underlying vouchers and transactions')`);
 await evaluate(`([...document.querySelectorAll('.gold-company-choice')].find(b=>b.textContent.includes('RCPT-001'))).click()`);
 await wait(`document.body.innerText.includes('MTN Mobile Money')`);
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 assert.ok(await evaluate(`document.documentElement.scrollWidth<=400`),'Mobile workspace overflows horizontally');
 console.log('PASS: Tally-style gateway, Navapack green header, yellow selection, balance sheet, F5 payment, all ledger types, removed voucher type, all 39 reports in five groups, summary-to-voucher drill-down, Ctrl+A save, Ctrl+H mode switch, all alternate voucher shortcuts, banking settings, mobile width. Synthetic fixtures only.');
} finally {ws?.close();chrome?.kill();await server.close();await new Promise(r=>setTimeout(r,300));assert.equal(resolve(dirname(profile)),resolve(tmpdir()));await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});}
