export const FINANCE_REPORT_GROUPS = [
  { name: 'Financial reports', reports: ['Balance Sheet', 'Profit and Loss Account', 'Trial Balance', 'Cash Flow', 'Fund Flow', 'Day Book', 'Cash Book', 'Bank Book', 'General Ledger', 'Group Summary', 'Ratio Analysis'] },
  { name: 'Sales reports', reports: ['Sales Register', 'Sales Order Book', 'Customer-wise sales', 'Product-wise sales', 'Salesperson-wise sales', 'Sales returns', 'Outstanding receivables'] },
  { name: 'Purchase reports', reports: ['Purchase Register', 'Supplier-wise purchases', 'Item-wise purchases', 'Purchase order status', 'Outstanding payables'] },
  { name: 'Inventory reports', reports: ['Stock Summary', 'Stock Movement Analysis', 'Godown Summary', 'Batch Summary', 'Stock Ageing', 'Reorder Status', 'Inventory Valuation'] },
  { name: 'Business analysis', reports: ['Gross profit', 'Net profit', 'Expense analysis', 'Cash flow analysis', 'Receivables ageing', 'Payables ageing', 'Budget versus actual', 'Cost centre performance', 'Period-wise comparisons'] },
] as const;
export const FINANCE_REPORT_NAMES = FINANCE_REPORT_GROUPS.flatMap(group => [...group.reports]);
