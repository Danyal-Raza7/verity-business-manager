
import { GST_RATE } from "./types";

/**
 * Calculates profit values based on the specific business formula:
 * 1. totalSaleInclGST = (quantity * salePricePerUnit) * 1.18
 * 2. amountReceivable = totalSaleInclGST
 * 3. totalCostInclGST = (quantity * costPerUnit) * 1.18
 * 4. profitGross (Incl. GST) = amountReceivable - totalCostInclGST
 * 5. profitNet (Excl. GST) = profitGross / 1.18
 * 6. Margins = (Profit / Revenue) * 100
 */
export function calculateProfits(
  quantity: number,
  costPerUnit: number,
  salePricePerUnit: number,
  isNonGst: boolean = false
) {
  const q = Number(quantity || 0);
  const cpu = Number(costPerUnit || 0);
  const spu = Number(salePricePerUnit || 0);

  // 1. Sales Calculation: sale/unit * Qty * 1.18 (if not non-gst) or * 1 (if non-gst)
  const sales = isNonGst ? (spu * q) : (spu * q * 1.18);
  
  // 2. Amount Receivable: Sales
  const amountReceivable = sales;
  
  // 3. Profit Calculation: (sale/unit - cost/unit) * Qty
  const profit = (spu - cpu) * q;
  
  // 4. Margin Calculation: (Profit / Sales) * 100
  const margin = sales !== 0 ? (profit / sales) * 100 : 0;

  return {
    profitInclGST: Math.round(profit),
    profitExclGST: Math.round(profit),
    grossMargin: Math.round(margin),
    netMargin: Math.round(margin),
    amountReceivable: Math.round(amountReceivable),
    sales: Math.round(sales)
  };
}

/**
 * Calculates purchase costs:
 * 1. totalCostExclGST = (qty * cost)
 * 2. totalCostInclGST = (qty * cost) * 1.18
 * 3. netPayable = totalCostInclGST
 */
export function calculatePurchaseCosts(
  quantity: number,
  costPerUnit: number,
  isNonGst: boolean = false
) {
  const q = Number(quantity || 0);
  const cpu = Number(costPerUnit || 0);

  // 1. Total Calculation: cost/unit * Qty * 1.18 (if not non-gst) or * 1 (if non-gst)
  const total = isNonGst ? (q * cpu) : (q * cpu * 1.18);
  
  // 2. Net Payable: Total
  const netPayable = total;

  return {
    totalCostExclGST: Math.round(total),
    totalCostInclGST: Math.round(total),
    netPayable: Math.round(netPayable)
  };
}

/**
 * Formats a number into PKR currency string using Pakistani grouping (Lakh/Crore).
 * Always rounds to the nearest ones digit.
 */
export function formatPKR(amount: number) {
  const val = Math.round(Number(amount || 0));
  const absAmount = Math.abs(val);
  const formatted = new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(absAmount);
  
  return val < 0 ? `-${formatted}` : formatted;
}

/**
 * Formats a number with Pakistani grouping without the currency symbol.
 * Always rounds to the nearest ones digit.
 */
export function formatNumberPK(amount: number) {
  return new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(Number(amount || 0)));
}

/**
 * Formats a YYYY-MM-DD date string into d/MMM/yy format (e.g. 1/Feb/26).
 */
export function formatDateShort(dateStr: string) {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts;
  const shortYear = year.slice(-2);
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthIndex = parseInt(month, 10) - 1;
  const monthLabel = monthNames[monthIndex] || month;
  const dayLabel = parseInt(day, 10).toString();
  return `${dayLabel}/${monthLabel}/${shortYear}`;
}

/**
 * Parses various date formats into YYYY-MM-DD.
 */
export function parseDateInput(input: any): string {
  const getTodayLocal = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  if (input === null || input === undefined || input === '') return getTodayLocal();

  if (typeof input === 'number') {
    const date = new Date(Math.round((input - 25569) * 86400 * 1000));
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  if (input instanceof Date) {
    if (isNaN(input.getTime())) return getTodayLocal();
    return `${input.getUTCFullYear()}-${String(input.getUTCMonth() + 1).padStart(2, '0')}-${String(input.getUTCDate()).padStart(2, '0')}`;
  }

  const str = String(input).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

  const parts = str.split(/[/.-]/);
  if (parts.length === 3) {
    let day = parts[0];
    let month = parts[1];
    let year = parts[2];

    if (day.length === 4) {
      year = day; day = parts[2];
    }

    const monthNames = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    const mIdx = monthNames.indexOf(month.toLowerCase());
    if (mIdx !== -1) {
      month = (mIdx + 1).toString();
    }

    if (year.length === 2) {
      year = '20' + year;
    }

    const yNum = parseInt(year, 10);
    const mNum = parseInt(month, 10);
    const dNum = parseInt(day, 10);

    if (!isNaN(yNum) && !isNaN(mNum) && !isNaN(dNum)) {
      if (mNum >= 1 && mNum <= 12 && dNum >= 1 && dNum <= 31) {
        return `${yNum}-${String(mNum).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
      }
    }
  }

  return getTodayLocal();
}
