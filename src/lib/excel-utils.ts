
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { Sale, Expense, Purchase, Asset } from './types';
import { formatDateShort } from './calculations';

function getSalesData(sales: Sale[]) {
  return sales.map(s => {
    const totalSale = s.isNonGst ? (s.quantity * s.salePricePerUnit) : (s.quantity * s.salePricePerUnit * 1.18);
    const receivable = totalSale;
    const pIncl = Number(s.profitInclGST || 0);
    const pExcl = Number(s.profitExclGST || 0);
    
    const costIncl = receivable - pIncl;
    const rawGM = costIncl !== 0 ? (pIncl / costIncl) * 100 : 0;
    const rawNM = (costIncl/1.18) !== 0 ? (pExcl / (costIncl/1.18)) * 100 : 0;
    
    return {
      Date: formatDateShort(s.date),
      'Invoice #': s.invoiceNumber || "",
      Customer: s.customerName,
      Product: s.productName,
      Quantity: Math.round(s.quantity),
      'Cost/Unit': Math.round(s.costPerUnit),
      'Sale/Unit': Math.round(s.salePricePerUnit),
      'Total Sale (Incl. GST)': Math.round(totalSale),
      'Amount Receivable': Math.round(receivable),
      'Profit (Incl. GST)': Math.round(pIncl),
      'Profit (Excl. GST)': Math.round(pExcl),
      'Margin (Incl.) %': Math.round(rawGM) + '%',
      'Margin (Excl.) %': Math.round(rawNM) + '%',
      Status: s.isPaid ? 'Paid' : 'Unpaid'
    };
  });
}

function getPurchasesData(purchases: Purchase[]) {
  return purchases.map(p => {
    const netPayable = (p.totalCostInclGST || 0);
    
    return {
      Date: formatDateShort(p.date),
      'DC #': p.dcNumber || "",
      Vendor: p.vendorName,
      Product: p.productName,
      Quantity: Math.round(p.quantity),
      'Cost/Unit': Math.round(p.costPerUnit),
      'Total (Excl. GST)': Math.round(p.totalCostExclGST),
      'Total (Incl. GST)': Math.round(p.totalCostInclGST),
      'Net Payable': Math.round(netPayable),
      Status: p.isPaid ? 'Paid' : 'Unpaid'
    };
  });
}

function getExpensesData(expenses: Expense[]) {
  return expenses.map(e => ({
    Date: formatDateShort(e.date),
    Expense: e.description,
    Amount: Math.round(e.amount),
    Bank: e.bank
  }));
}

function getAssetsData(assets: Asset[]) {
  return assets.map(a => ({
    Date: formatDateShort(a.date),
    Type: a.type,
    Bank: a.bank,
    Valuation: Math.round(a.amount),
    'Status': a.isRedeemed ? 'Redeemed' : 'Active',
    'Redeemed Date': a.redeemedDate ? formatDateShort(a.redeemedDate) : '-',
    'Redeemed Amount': a.redeemedAmount ? Math.round(a.redeemedAmount) : '-',
    'Gain/Loss': a.gainLoss ? Math.round(a.gainLoss) : '-',
    'Outcome': a.isRedeemed ? (a.isProfit ? 'Profit' : 'Loss') : '-'
  }));
}

export function exportSalesToExcel(sales: Sale[]) {
  const worksheet = XLSX.utils.json_to_sheet(getSalesData(sales));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Sales History");
  XLSX.writeFile(workbook, `SABF_Sales_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportPurchasesToExcel(purchases: Purchase[]) {
  const worksheet = XLSX.utils.json_to_sheet(getPurchasesData(purchases));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Purchases History");
  XLSX.writeFile(workbook, `SABF_Purchases_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportExpensesToExcel(expenses: Expense[]) {
  const worksheet = XLSX.utils.json_to_sheet(getExpensesData(expenses));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Expenses History");
  XLSX.writeFile(workbook, `SABF_Expenses_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportAssetsToExcel(assets: Asset[]) {
  const worksheet = XLSX.utils.json_to_sheet(getAssetsData(assets));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Assets Inventory");
  XLSX.writeFile(workbook, `SABF_Assets_${new Date().toISOString().split('T')[0]}.xlsx`);
}

/**
 * Exports any JSON data to Excel.
 */
export function exportGenericToExcel(data: any[], filename: string, sheetName: string = "Data") {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
}

/**
 * Generates a ZIP file containing all major business reports as Excel sheets.
 */
export async function downloadBackupZip(sales: Sale[], purchases: Purchase[], expenses: Expense[], assets: Asset[]) {
  const zip = new JSZip();

  const createWB = (data: any[], name: string) => {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, name);
    return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  };

  zip.file("Sales_Report.xlsx", createWB(getSalesData(sales), "Sales"));
  zip.file("Purchases_Report.xlsx", createWB(getPurchasesData(purchases), "Purchases"));
  zip.file("Expenses_Report.xlsx", createWB(getExpensesData(expenses), "Expenses"));
  zip.file("Assets_Report.xlsx", createWB(getAssetsData(assets), "Assets"));

  const content = await zip.generateAsync({ type: 'blob' });
  const url = window.URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = `SABF_Chemicals_Backup.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
