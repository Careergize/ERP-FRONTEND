import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { FinanceTable } from './FinanceInsights';
import { financeErrorMessage } from '@/lib/financeApiErrors';
import { FINANCE_REPORT_GROUPS, FINANCE_REPORT_NAMES } from '@/lib/financeReportCatalog';

type Row = Record<string, unknown>;
type Doc = Row & { id: number; number: string; partyName: string; journal: (Row & { account: string })[]; items: Row[] };
type Data = {
  reports: Record<string, Row[]>; documents: Doc[]; currency: string; basis: string;
  stockMovements: Row[]; outstandingTotals: Row[]; previousStart?: string; previousEnd?: string;
  metrics?: Record<string, string>; currentAccounts: { code: string; name: string; is_current: boolean }[];
};
const STOCK_REPORTS = ['Stock Summary', 'Stock Movement Analysis', 'Godown Summary', 'Batch Summary', 'Stock Ageing', 'Reorder Status', 'Inventory Valuation'];
const META = new Set(['voucherIds', 'customerId', 'supplierId', 'productId', 'orderId', 'accountingDocument']);
const title = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
const money = (value: unknown) => Number(value ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function FinanceMIS({ company, start, end, canConfigure, onOpen }: { company: number; start: string; end: string; canConfigure: boolean; onOpen: (tab: string) => void }) {
  const [data, setData] = useState<Data | null>(null), [error, setError] = useState('');
  const [report, setReport] = useState(''), [filter, setFilter] = useState('');
  const [detail, setDetail] = useState<Doc | null>(null), [support, setSupport] = useState<Doc[] | null>(null), [drilling, setDrilling] = useState(false);
  const loadSequence = useRef(0), drillSequence = useRef(0);
  const load = async () => {
    const seq = ++loadSequence.current;
    try {
      const [m, o, p, s, b] = await Promise.all([
        api.get<Data>('/accounting/mis/', { params: { start, end } }),
        api.get('/accounting/outstanding/', { params: { asOf: end } }),
        api.get('/accounting/purchase-workspace/', { params: { start, end } }),
        api.get('/accounting/stock-workspace/', { params: { asOf: end } }),
        api.get('/accounting/planning/', { params: { start, end } }),
      ]);
      if (seq !== loadSequence.current) return;
      const stock = s.data, purchase = p.data, plan = b.data;
      const reports: Record<string, Row[]> = {
        ...m.data.reports,
        'Supplier-wise purchases': purchase.supplierReport, 'Item-wise purchases': purchase.itemReport,
        'Purchase order status': [...(m.data.reports['Purchase order status'] ?? []), ...purchase.orders.map((r: Row) => ({ ...r, source: 'Tracked inventory' }))],
        'Outstanding payables': o.data.rows.filter((r: Row) => r.kind === 'bill'),
        'Outstanding receivables': o.data.rows.filter((r: Row) => r.kind === 'invoice'),
        'Receivables ageing': o.data.rows.filter((r: Row) => r.kind === 'invoice'),
        'Payables ageing': o.data.rows.filter((r: Row) => r.kind === 'bill'),
        'Stock Summary': stock.products.map((r: Row) => ({ id: r.id, item: r.name, unit: r.unit, quantity: r.quantity, value: r.value })),
        'Stock Movement Analysis': stock.movements, 'Godown Summary': stock.godownSummary,
        'Batch Summary': stock.batchSummary, 'Stock Ageing': stock.ageing,
        'Reorder Status': stock.products.filter((r: Row) => r.reorderNeeded), 'Inventory Valuation': stock.products,
        'Sales Order Book': [...(m.data.reports['Sales Order Book'] ?? []), ...stock.orders.filter((r: Row) => r.kind === 'sale').map((r: Row) => ({ ...r, source: 'Tracked inventory' }))],
        'Budget versus actual': plan.budgets, 'Cost centre performance': plan.centres,
      };
      for (const name of FINANCE_REPORT_NAMES) reports[name] ??= [];
      setError('');
      setData({ ...m.data, reports, stockMovements: stock.movements, outstandingTotals: o.data.totals ?? [] });
    } catch (cause) { if (seq === loadSequence.current) setError(financeErrorMessage(cause)); }
  };
  useEffect(() => {
    setData(null); setError(''); setDetail(null); setSupport(null); drillSequence.current++; void load();
    return () => { loadSequence.current++; drillSequence.current++; };
  }, [company, start, end]);
  const openReport = (name: string) => { drillSequence.current++; setDrilling(false); setReport(name); setDetail(null); setSupport(null); setFilter(''); setError(''); };
  const stockDocument = (m: Row): Doc => ({
    id: Number(m.id), number: String(m.number), date: m.date, kind: m.kind, partyName: String(m.godown ?? ''),
    currency: data!.currency, total: m.value, accountingDocument: m.accountingDocument,
    notes: String(m.notes ?? '') + ' Destination: ' + String(m.destination ?? ''), journal: [],
    items: [{ description: m.item, quantity: m.quantity, unit: m.unit, net: m.value, batch: m.batch, serial: m.serial }],
  });
  const fetchVoucher = async (id: number) => data!.documents.find(d => d.id === id) ?? (await api.get<Doc>(`/accounting/vouchers/${id}/`)).data;
  const show = async (row: Row) => {
    if (!data) return;
    const seq = ++drillSequence.current; setError(''); setDrilling(true); setDetail(null); setSupport(null);
    try {
      const id = row.document ?? row.accountingDocument;
      if (typeof id === 'number') {
        const doc = await fetchVoucher(id); if (seq === drillSequence.current) setDetail(doc); return;
      }
      if (STOCK_REPORTS.includes(report)) {
        const entries = data.stockMovements.filter(m =>
          (!row.item || m.item === row.item) && (!row.name || m.item === row.name) &&
          (!row.godown || m.godown === row.godown) && (!row.batch || m.batch === row.batch) &&
          (!row.serial || m.serial === row.serial) && (!row.productId || m.productId === row.productId));
        if (seq === drillSequence.current) setSupport(entries.map(stockDocument)); return;
      }
      if (['Sales Order Book', 'Purchase order status'].includes(report)) {
        const order: Doc = { id: Number(row.id ?? row.orderId), number: String(row.number), date: row.date,
          kind: 'Order', partyName: String(row.party ?? row.supplier ?? ''), currency: row.currency,
          notes: 'Status: ' + String(row.status ?? (row.cancelled ? 'Cancelled' : 'Active')),
          journal: [], items: [{ description: row.item, quantity: row.quantity ?? row.ordered, unit: row.unit, price: row.unitPrice }] };
        const entries = row.source === 'Tracked inventory' ? data.stockMovements.filter(m => m.orderId === row.id) : [];
        if (seq === drillSequence.current) { setDetail(order); setSupport(entries.map(stockDocument)); } return;
      }
      // Owning services provide the exact evidence, including opening or earlier-period vouchers.
      const ids = Array.isArray(row.voucherIds) ? [...new Set(row.voucherIds.filter((id): id is number => typeof id === 'number'))] : [];
      const documents = await Promise.all(ids.map(fetchVoucher));
      if (seq === drillSequence.current) setSupport(documents);
    } catch (cause) { if (seq === drillSequence.current) setError(financeErrorMessage(cause)); }
    finally { if (seq === drillSequence.current) setDrilling(false); }
  };
  const rows = (data?.reports[report] ?? []).filter(r => Object.entries(r).some(([k, v]) => !META.has(k) && String(v ?? '').toLowerCase().includes(filter.toLowerCase())));
  const columns = [...new Set(rows.flatMap(r => Object.keys(r)))].filter(k => !META.has(k));
  const exportRows = () => {
    const cell = (v: unknown) => '"' + String(v ?? '').replaceAll('"', '""') + '"';
    const csv = [columns.map(cell).join(','), ...rows.map(r => columns.map(k => cell(r[k])).join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); const a = document.createElement('a');
    a.href = url; a.download = report.replace(/[^a-zA-Z0-9]/g, '-') + '.csv'; a.click(); URL.revokeObjectURL(url);
  };
  if (!data) return <Card>{error ? <p role="alert">{error} <button onClick={() => void load()}>Retry reports</button></p> : <p role="status">Loading financial reports...</p>}</Card>;
  const chart = report === 'Cash Flow' ? data.reports['Cash Flow'] : [];
  const max = Math.max(1, ...chart.flatMap(r => [Number(r.inflow), Number(r.outflow)]));
  return <div className="space-y-3" aria-label="Financial reports and MIS dashboard">
    <Card><div className="flex gap-3 flex-wrap gold-report-toolbar">
      <label>Report<select aria-label="MIS report" value={report} onChange={e => openReport(e.target.value)}><option value="">MIS dashboard</option>{FINANCE_REPORT_GROUPS.map(group => <optgroup key={group.name} label={group.name}>{group.reports.map(name => <option key={name}>{name}</option>)}</optgroup>)}</select></label>
      {report && <><label>Filter<input aria-label="Filter report rows" value={filter} onChange={e => setFilter(e.target.value)} /></label><button disabled={!rows.length} onClick={exportRows}>Export CSV</button></>}
      <button onClick={() => window.print()}>Print</button><button onClick={() => onOpen('Reports')}>Financial statements</button>
    </div>{error && <p role="alert">{error}</p>}
    {!report ? <><header className="gold-report-heading"><strong>Financial reports &amp; MIS dashboard</strong><div>{start} to {end} · {data.currency}</div></header>
      <div className="gold-mis-metrics">{[['Gross profit', 'grossProfit'], ['Net profit', 'netProfit'], ['Cash inflow', 'cashInflow'], ['Cash outflow', 'cashOutflow']].map(([name, key]) => <button key={key} onClick={() => openReport(name.startsWith('Cash') ? 'Cash Flow' : name)}><span>{name}</span><strong>{data.currency} {money(data.metrics?.[key])}</strong></button>)}</div>
      {!!data.outstandingTotals.length && <section className="my-3"><h3>Outstanding balances by currency</h3><FinanceTable rows={data.outstandingTotals} columns={[["kind", "Receivable / payable"], ["currency", "Currency"], ["outstanding", "Outstanding"], ["interest", "Calculated interest"]]} /></section>}
      <div className="gold-report-directory">{FINANCE_REPORT_GROUPS.map(group => <section key={group.name}><h3>{group.name}</h3>{group.reports.map(name => <button key={name} onClick={() => openReport(name)}>{name}<span aria-hidden="true">›</span></button>)}</section>)}</div>
    </> : <><header className="gold-report-heading"><strong>{report}</strong><div>{start} to {end} · Base currency {data.currency}</div>{report === 'Period-wise comparisons' && <small>Previous period: {data.previousStart} to {data.previousEnd}</small>}</header>
      <p className="text-xs my-2">{data.basis} Select a row or press Enter to inspect its evidence.</p>
      <div className="overflow-auto"><table aria-label={report}><thead><tr>{columns.map(k => <th key={k}>{title(k)}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr tabIndex={0} key={i} onClick={() => void show(r)} onKeyDown={e => {
        if (e.key === 'Enter') { e.preventDefault(); void show(r); }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const siblings = e.currentTarget.parentElement!.children; (siblings[i + (e.key === 'ArrowDown' ? 1 : -1)] as HTMLElement | undefined)?.focus(); }
      }}>{columns.map(k => <td key={k} className={typeof r[k] === 'number' || /^[-]?[\d,.]+$/.test(String(r[k])) ? 'text-right' : ''}>{typeof r[k] === 'object' && r[k] !== null ? JSON.stringify(r[k]) : String(r[k] ?? '—')}</td>)}</tr>)}</tbody></table></div>
      {!rows.length && <p>No records for this report in the selected company and period.</p>}
      {!!chart.length && <figure className="gold-cash-chart"><figcaption>Cash inflow <span style={{ color: '#1a42ff' }}>■</span> / Outflow <span style={{ color: '#ea1616' }}>■</span></figcaption><div>{chart.map(r => <section key={String(r.month)}><button className="gold-chart-bars" aria-label={'Open cash flow vouchers for ' + r.month} onClick={() => void show(r)}><span title={'Inflow ' + r.inflow} style={{ height: (Number(r.inflow) / max * 120) + 'px', background: '#1a42ff' }} /><span title={'Outflow ' + r.outflow} style={{ height: (Number(r.outflow) / max * 120) + 'px', background: '#ea1616' }} /></button><small>{String(r.month)}</small></section>)}</div></figure>}
      {report === 'Ratio Analysis' && canConfigure && <details className="mt-4"><summary>Classify current assets and liabilities</summary>{data.currentAccounts.map(a => <label className="block" key={a.code}><input type="checkbox" checked={a.is_current} onChange={e => void api.post('/accounting/mis/', { account: a.code, isCurrent: e.target.checked }).then(load).catch(e => setError(financeErrorMessage(e)))} /> {a.name}</label>)}</details>}
    </>}</Card>
    {drilling && <p role="status">Loading underlying records...</p>}
    {support && <Card><h3>Underlying vouchers and transactions</h3>{support.map(d => <button className="gold-company-choice" key={String(d.kind) + d.id} onClick={() => setDetail(d)}>{d.number} · {String(d.date ?? '')} · {d.partyName} · {String(d.currency ?? '')} {String(d.total ?? '')}</button>)}{!support.length && <p>No linked vouchers or transactions for this row.</p>}</Card>}
    {detail && <Card><h3>{detail.number} · {String(detail.kind)}</h3><p>{String(detail.date ?? '')} · {detail.partyName} · {String(detail.currency ?? '')} {String(detail.total ?? '')}</p><p>{String(detail.notes ?? '')}</p><FinanceTable rows={detail.journal} columns={[["account", "Ledger"], ["accountName", "Name"], ["debit", "Debit"], ["credit", "Credit"]]} /><FinanceTable rows={detail.items} columns={[["description", "Item"], ["quantity", "Quantity"], ["unit", "Unit"], ["price", "Price"], ["net", "Net"], ["tax", "Tax"]]} />{typeof detail.accountingDocument === 'number' && <button onClick={() => void fetchVoucher(detail.accountingDocument as number).then(setDetail).catch(e => setError(financeErrorMessage(e)))}>Open accounting voucher</button>}<button onClick={() => setDetail(null)}>Close record</button></Card>}
  </div>;
}
