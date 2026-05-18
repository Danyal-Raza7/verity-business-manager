"use client";

import React, { useState, useMemo } from "react";
import { Sale, Expense, Purchase, IndentingPayment, Indenting, GST_RATE } from "@/lib/types";
import { formatPKR } from "@/lib/calculations";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Filter, Users, Boxes, TrendingUp, DollarSign, Wallet, Landmark, Calendar, ChevronDown, ChevronUp, Receipt, Search, ShoppingBag, FileSpreadsheet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { exportGenericToExcel } from "@/lib/excel-utils";

interface FilterDashboardProps {
  sales: Sale[];
  expenses: Expense[];
  purchases: Purchase[];
  indentingPayments?: IndentingPayment[];
  indenting?: Indenting[];
  customers: string[];
  products: string[];
  vendors: string[];
  expenseCategories: string[];
  bankList: string[];
}

type SortKey = 'name' | 'qty' | 'sales' | 'profit' | 'gm' | 'nm' | 'count' | 'amount' | string;
type SortDirection = 'asc' | 'desc' | null;

function MultiSelect({ label, items, selected, onToggle }: { label: string, items: string[], selected: string[], onToggle: (i: string) => void }) {
  const [open, setOpen] = useState(false);
  
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-bold uppercase text-slate-400">{label}</label>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="w-full justify-between h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4 hover:bg-slate-100">
            <span className="truncate">{selected.length === 0 ? `All ${label}s` : `${label}s (${selected.length})`}</span>
            <ChevronDown className="h-4 w-4 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-[220px] rounded-2xl p-0 overflow-hidden" align="start">
          <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border-b border-slate-100">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Select {label}</span>
          </div>
          <div className="max-h-[250px] overflow-y-auto p-1">
            {items.map(item => (
              <DropdownMenuCheckboxItem
                key={item}
                checked={selected.includes(item)}
                onCheckedChange={() => onToggle(item)}
                onSelect={(e) => e.preventDefault()}
                className="text-[11px] font-bold"
              >
                {item}
              </DropdownMenuCheckboxItem>
            ))}
            {items.length === 0 && <div className="p-4 text-center text-[10px] text-slate-400 font-bold uppercase">No options</div>}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function FilterDashboard({ sales = [], expenses = [], purchases = [], indentingPayments = [], indenting = [], customers = [], products = [], vendors = [], expenseCategories = [], bankList = [] }: FilterDashboardProps) {
  const { toast } = useToast();
  const [activeSubTab, setActiveSubTab] = useState("sales");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedCustomers, setSelectedCustomers] = useState<string[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [selectedVendors, setSelectedVendors] = useState<string[]>([]);
  const [selectedExpenseTypes, setSelectedExpenseTypes] = useState<string[]>([]);
  const [selectedBanks, setSelectedBanks] = useState<string[]>([]);
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [dcSearch, setDcSearch] = useState("");
  const [drillDownType, setDrillDownType] = useState<"product" | "customer" | "expType" | "expBank" | "vendor" | "purchaseProduct" | null>(null);

  const [prodSort, setProdSort] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'name', direction: 'asc' });
  const [purchaseProdSort, setPurchaseProdSort] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'name', direction: 'asc' });
  const [custSort, setCustSort] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'name', direction: 'asc' });
  const [expSort, setExpSort] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'amount', direction: 'desc' });
  const [vendSort, setVendSort] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'name', direction: 'asc' });

  const handleAllTime = () => {
    const allDates = [...sales.map(s => s.date), ...expenses.map(e => e.date), ...purchases.map(p => p.date)].filter(Boolean);
    if (allDates.length > 0) {
      const sorted = [...allDates].sort();
      setFromDate(sorted[0]);
    } else {
      setFromDate(new Date().toISOString().split('T')[0]);
    }
    setToDate(new Date().toISOString().split('T')[0]);
  };

  const toggleItem = (list: string[], setList: (l: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter(i => i !== item) : [...list, item]);
  };

  const filteredSales = useMemo(() => {
    if (!fromDate || !toDate) return [];
    return sales.filter(sale => {
      const isInRange = sale.date >= fromDate && sale.date <= toDate;
      const matchesCustomer = selectedCustomers.length === 0 || selectedCustomers.includes(sale.customerName);
      const matchesProduct = selectedProducts.length === 0 || selectedProducts.includes(sale.productName);
      const matchesInvoice = !invoiceSearch || (sale.invoiceNumber || "").toLowerCase().includes(invoiceSearch.toLowerCase());
      return isInRange && matchesCustomer && matchesProduct && matchesInvoice;
    });
  }, [sales, fromDate, toDate, selectedCustomers, selectedProducts, invoiceSearch]);

  const filteredExpenses = useMemo(() => {
    if (!fromDate || !toDate) return [];
    return expenses.filter(exp => {
      const isInRange = exp.date >= fromDate && exp.date <= toDate;
      const matchesType = selectedExpenseTypes.length === 0 || selectedExpenseTypes.includes(exp.description);
      const matchesBank = selectedBanks.length === 0 || selectedBanks.includes(exp.bank);
      return isInRange && matchesType && matchesBank;
    });
  }, [expenses, fromDate, toDate, selectedExpenseTypes, selectedBanks]);

  const filteredPurchases = useMemo(() => {
    if (!fromDate || !toDate) return [];
    return purchases.filter(p => {
      const isInRange = p.date >= fromDate && p.date <= toDate;
      const matchesVendor = selectedVendors.length === 0 || selectedVendors.includes(p.vendorName);
      const matchesProduct = selectedProducts.length === 0 || selectedProducts.includes(p.productName);
      const matchesDC = !dcSearch || (p.dcNumber || "").toLowerCase().includes(dcSearch.toLowerCase());
      return isInRange && matchesVendor && matchesProduct && matchesDC;
    });
  }, [purchases, fromDate, toDate, selectedVendors, selectedProducts, dcSearch]);

  const filteredIndenting = useMemo(() => {
    if (!fromDate || !toDate) return [];
    return (indenting || []).filter(i => {
      const isInRange = i.date >= fromDate && i.date <= toDate;
      const matchesVendor = selectedVendors.length === 0 || selectedVendors.includes(i.vendorName);
      return isInRange && matchesVendor;
    });
  }, [indenting, fromDate, toDate, selectedVendors]);

  const totalSalesVal = useMemo(() => {
    return filteredSales.reduce((sum, s) => {
      const q = Number(s.quantity || 0);
      const spu = Number(s.salePricePerUnit || 0);
      return sum + (q * spu * (1 + GST_RATE));
    }, 0);
  }, [filteredSales]);

  const totalProfitVal = useMemo(() => {
    const salesProfit = filteredSales.reduce((sum, s) => {
      return sum + Number(s.profitInclGST || 0);
    }, 0);
    const indentingProfit = filteredIndenting.reduce((sum, i) => {
      const commission = Number(i.quantity || 0) * Number(i.commissionPerUnit || 0);
      return sum + commission;
    }, 0);
    return salesProfit + indentingProfit;
  }, [filteredSales, filteredIndenting]);

  const totalExpensesVal = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  }, [filteredExpenses]);

  const totalPurchasesVal = useMemo(() => {
    return filteredPurchases.reduce((sum, p) => sum + Number(p.totalCostExclGST || 0), 0);
  }, [filteredPurchases]);

  const activeMonths = useMemo(() => {
    const monthSet = new Set<string>();
    const source = activeSubTab === "sales" ? filteredSales : activeSubTab === "purchases" ? filteredPurchases : filteredExpenses;
    source.forEach(item => {
      const d = new Date(item.date);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthSet.add(key);
    });
    return Array.from(monthSet).sort().reverse();
  }, [filteredSales, filteredExpenses, filteredPurchases, activeSubTab]);

  const getMonthLabel = (key: string) => {
    const [year, month] = key.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleString('default', { month: 'short', year: '2-digit' });
  };

  const sortSummary = (data: any[], config: { key: SortKey; direction: SortDirection }) => {
    if (!config.direction) return data;
    const sorted = [...data].sort((a, b) => {
      let valA: any;
      let valB: any;

      if (config.key.startsWith('month_')) {
        const monthKey = config.key.replace('month_', '');
        valA = Number(a.monthlyValues?.[monthKey] || 0);
        valB = Number(b.monthlyValues?.[monthKey] || 0);
      } else {
        switch (config.key) {
          case 'name': valA = String(a.name || ""); valB = String(b.name || ""); break;
          case 'qty': valA = Number(a.totalQty || 0); valB = Number(b.totalQty || 0); break;
          case 'sales': valA = Number(a.totalSalesVal || 0); valB = Number(b.totalSalesVal || 0); break;
          case 'profit': valA = Number(a.totalProfitIncl || 0); valB = Number(b.totalProfitIncl || 0); break;
          case 'amount': valA = Number(a.totalAmount || 0); valB = Number(b.totalAmount || 0); break;
          case 'count': valA = Number(a.count || 0); valB = Number(b.count || 0); break;
          case 'gm': 
            valA = a.totalSalesVal > 0 ? (a.totalProfitIncl / a.totalSalesVal) : 0;
            valB = b.totalSalesVal > 0 ? (b.totalProfitIncl / b.totalSalesVal) : 0;
            break;
          case 'nm':
            const salesExclA = a.totalSalesVal / (1 + GST_RATE);
            const salesExclB = b.totalSalesVal / (1 + GST_RATE);
            valA = salesExclA > 0 ? (a.totalProfitExcl / salesExclA) : 0;
            valB = salesExclB > 0 ? (b.totalProfitExcl / salesExclB) : 0;
            break;
          default: return 0;
        }
      }

      if (typeof valA === 'string') {
        return config.direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return config.direction === 'asc' ? valA - valB : valB - valA;
    });
    return sorted;
  };

  const productSummary = useMemo(() => {
    const summaryMap = new Map<string, any>();
    filteredSales.forEach(sale => {
      const existing = summaryMap.get(sale.productName) || { 
        name: sale.productName, 
        totalQty: 0, 
        totalSalesVal: 0, 
        totalProfitExcl: 0, 
        totalProfitIncl: 0, 
        monthlyValues: {} as Record<string, number>
      };
      const qty = Number(sale.quantity || 0);
      const spu = Number(sale.salePricePerUnit || 0);

      existing.totalQty += qty;
      existing.totalSalesVal += (qty * spu * (1 + GST_RATE));
      existing.totalProfitIncl += Number(sale.profitInclGST || 0);
      existing.totalProfitExcl += Number(sale.profitExclGST || 0);
      
      const monthKey = sale.date.substring(0, 7);
      existing.monthlyValues[monthKey] = (existing.monthlyValues[monthKey] || 0) + qty;
      summaryMap.set(sale.productName, existing);
    });

    // Add indenting commission to product summary (profit only)
    filteredIndenting.forEach(i => {
      const existing = summaryMap.get(i.productName) || { 
        name: i.productName, 
        totalQty: 0, 
        totalSalesVal: 0, 
        totalProfitExcl: 0, 
        totalProfitIncl: 0, 
        monthlyValues: {} as Record<string, number>
      };
      const commission = Number(i.quantity || 0) * Number(i.commissionPerUnit || 0);
      
      existing.totalProfitIncl += commission;
      existing.totalProfitExcl += commission;
      // Note: We DO NOT add to totalQty or monthlyValues as per user request
      summaryMap.set(i.productName, existing);
    });

    return sortSummary(Array.from(summaryMap.values()), prodSort);
  }, [filteredSales, filteredIndenting, prodSort]);

  const customerSummary = useMemo(() => {
    const summaryMap = new Map<string, any>();
    filteredSales.forEach(sale => {
      const existing = summaryMap.get(sale.customerName) || { 
        name: sale.customerName, 
        totalQty: 0, 
        totalSalesVal: 0, 
        totalProfitExcl: 0, 
        totalProfitIncl: 0, 
        monthlyValues: {} as Record<string, number>
      };
      const qty = Number(sale.quantity || 0);
      const spu = Number(sale.salePricePerUnit || 0);

      existing.totalQty += qty;
      existing.totalSalesVal += (qty * spu * (1 + GST_RATE));
      existing.totalProfitIncl += Number(sale.profitInclGST || 0);
      existing.totalProfitExcl += Number(sale.profitExclGST || 0);

      const monthKey = sale.date.substring(0, 7);
      existing.monthlyValues[monthKey] = (existing.monthlyValues[monthKey] || 0) + qty;
      summaryMap.set(sale.customerName, existing);
    });

    // Add indenting commission to customer summary (profit only)
    filteredIndenting.forEach(i => {
      const existing = summaryMap.get(i.customerName) || { 
        name: i.customerName, 
        totalQty: 0, 
        totalSalesVal: 0, 
        totalProfitExcl: 0, 
        totalProfitIncl: 0, 
        monthlyValues: {} as Record<string, number>
      };
      const commission = Number(i.quantity || 0) * Number(i.commissionPerUnit || 0);
      
      existing.totalProfitIncl += commission;
      existing.totalProfitExcl += commission;
      // Note: We DO NOT add to totalQty or monthlyValues as per user request
      summaryMap.set(i.customerName, existing);
    });

    return sortSummary(Array.from(summaryMap.values()), custSort);
  }, [filteredSales, filteredIndenting, custSort]);

  const vendorSummary = useMemo(() => {
    const summaryMap = new Map<string, any>();
    filteredPurchases.forEach(p => {
      const existing = summaryMap.get(p.vendorName) || { 
        name: p.vendorName, totalQty: 0, totalAmount: 0, count: 0, monthlyValues: {} as Record<string, number>
      };
      const qty = Number(p.quantity || 0);
      const amt = Number(p.totalCostExclGST || 0);
      existing.totalQty += qty;
      existing.totalAmount += amt;
      existing.count += 1;
      const monthKey = p.date.substring(0, 7);
      existing.monthlyValues[monthKey] = (existing.monthlyValues[monthKey] || 0) + qty;
      summaryMap.set(p.vendorName, existing);
    });
    return sortSummary(Array.from(summaryMap.values()), vendSort);
  }, [filteredPurchases, vendSort]);

  const purchaseProductSummary = useMemo(() => {
    const summaryMap = new Map<string, any>();
    filteredPurchases.forEach(p => {
      const existing = summaryMap.get(p.productName) || { 
        name: p.productName, totalQty: 0, totalAmount: 0, count: 0, monthlyValues: {} as Record<string, number>
      };
      const qty = Number(p.quantity || 0);
      const amt = Number(p.totalCostExclGST || 0);
      existing.totalQty += qty;
      existing.totalAmount += amt;
      existing.count += 1;
      const monthKey = p.date.substring(0, 7);
      existing.monthlyValues[monthKey] = (existing.monthlyValues[monthKey] || 0) + qty;
      summaryMap.set(p.productName, existing);
    });
    return sortSummary(Array.from(summaryMap.values()), purchaseProdSort);
  }, [filteredPurchases, purchaseProdSort]);

  const expenseTypeSummary = useMemo(() => {
    const summaryMap = new Map<string, any>();
    filteredExpenses.forEach(exp => {
      const existing = summaryMap.get(exp.description) || { name: exp.description, totalAmount: 0, count: 0, monthlyValues: {} as Record<string, number> };
      const amt = Number(exp.amount || 0);
      existing.totalAmount += amt;
      existing.count += 1;
      const monthKey = exp.date.substring(0, 7);
      existing.monthlyValues[monthKey] = (existing.monthlyValues[monthKey] || 0) + amt;
      summaryMap.set(exp.description, existing);
    });
    return sortSummary(Array.from(summaryMap.values()), expSort);
  }, [filteredExpenses, expSort]);

  const bankSummary = useMemo(() => {
    const summaryMap = new Map<string, any>();
    filteredExpenses.forEach(exp => {
      const existing = summaryMap.get(exp.bank) || { name: exp.bank, totalAmount: 0, count: 0, monthlyValues: {} as Record<string, number> };
      const amt = Number(exp.amount || 0);
      existing.totalAmount += amt;
      existing.count += 1;
      const monthKey = exp.date.substring(0, 7);
      existing.monthlyValues[monthKey] = (existing.monthlyValues[monthKey] || 0) + amt;
      summaryMap.set(exp.bank, existing);
    });
    return sortSummary(Array.from(summaryMap.values()), expSort);
  }, [filteredExpenses, expSort]);

  const handleHeaderSort = (type: 'prod' | 'cust' | 'exp' | 'vend' | 'purchaseProd', key: SortKey) => {
    const setter = type === 'prod' ? setProdSort : type === 'cust' ? setCustSort : type === 'vend' ? setVendSort : type === 'purchaseProd' ? setPurchaseProdSort : setExpSort;
    setter(prev => {
      // Loop: null -> asc -> desc -> null
      if (prev.key !== key || !prev.direction) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return { key, direction: null };
    });
  };

  const showMonthTotal = (monthKey: string) => {
    const label = getMonthLabel(monthKey);
    let total = 0;
    let type = "";

    if (activeSubTab === "sales") {
      total = filteredSales.filter(s => s.date.startsWith(monthKey)).reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);
      type = "Total Quantity";
    } else if (activeSubTab === "purchases") {
      total = filteredPurchases.filter(p => p.date.startsWith(monthKey)).reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);
      type = "Total Quantity";
    } else {
      total = filteredExpenses.filter(e => e.date.startsWith(monthKey)).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      type = "Total Amount";
    }

    toast({
      title: `${label} Summary`,
      description: `${type}: ${activeSubTab === 'expenses' ? formatPKR(total) : Math.round(total).toLocaleString() + ' units'}`,
    });
  };

  const handleExportSummary = (type: 'product' | 'customer' | 'vendor' | 'expType' | 'expBank' | 'purchaseProduct') => {
    let summary = [];
    let filename = "";
    let dataLabel = type === 'expType' || type === 'expBank' ? "Amount (PKR)" : "Quantity (Units)";

    switch (type) {
      case 'product': summary = productSummary; filename = "Chemical_Performance"; break;
      case 'customer': summary = customerSummary; filename = "Buyer_Performance"; break;
      case 'vendor': summary = vendorSummary; filename = "Vendor_Performance"; break;
      case 'purchaseProduct': summary = purchaseProductSummary; filename = "Chemical_Procurement_Performance"; break;
      case 'expType': summary = expenseTypeSummary; filename = "Expense_Type_Analysis"; break;
      case 'expBank': summary = bankSummary; filename = "Bank_Account_Analysis"; break;
    }

    const exportData = summary.map(item => {
      const row: any = {
        'Name': item.name,
      };

      if (type === 'product' || type === 'customer') {
        const gm = item.totalSalesVal > 0 ? (item.totalProfitIncl / item.totalSalesVal) * 100 : 0;
        const salesExcl = item.totalSalesVal / (1 + GST_RATE);
        const nm = salesExcl > 0 ? (item.totalProfitExcl / salesExcl) * 100 : 0;

        row['Total Quantity'] = Math.round(item.totalQty);
        row['Total Sales (Incl. GST)'] = Math.round(item.totalSalesVal);
        row['Total Profit (Incl. GST)'] = Math.round(item.totalProfitIncl);
        row['Margin (Incl.) %'] = Math.round(gm) + '%';
        row['Margin (Excl.) %'] = Math.round(nm) + '%';
      } else if (type === 'vendor' || type === 'purchaseProduct') {
        row['Records Count'] = item.count;
        row['Total Procurement'] = Math.round(item.totalAmount);
        row['Total Quantity'] = Math.round(item.totalQty);
      } else {
        row['Records Count'] = item.count;
        row['Total Amount'] = Math.round(item.totalAmount);
      }

      activeMonths.forEach(m => {
        row[`${getMonthLabel(m)} (${dataLabel})`] = Math.round(item.monthlyValues[m] || 0);
      });

      return row;
    });

    exportGenericToExcel(exportData, filename, "Summary Report");
    toast({ title: "Excel Exported", description: `The ${filename.replace(/_/g, ' ')} report has been generated.` });
  };

  const SortIndicator = ({ active, direction, onClick }: { active: boolean, direction: SortDirection, onClick: (e: React.MouseEvent) => void }) => (
    <div className="flex flex-col -space-y-1 opacity-40 group-hover:opacity-100 transition-opacity cursor-pointer p-1" onClick={onClick}>
      <ChevronUp className={cn("h-3 w-3", active && direction === 'asc' && "text-primary opacity-100 scale-125")} />
      <ChevronDown className={cn("h-3 w-3", active && direction === 'desc' && "text-primary opacity-100 scale-125")} />
    </div>
  );

  const getMarginStyle = (val: number) => {
    const rounded = Math.round(val);
    if (rounded > 0) return "text-accent";
    if (rounded < 0) return "text-destructive";
    return "text-slate-300";
  };

  return (
    <div className="space-y-6 pb-20">
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid grid-cols-3 bg-slate-100 h-10 p-1 rounded-2xl mb-6">
          <TabsTrigger value="sales" className="text-[10px] font-black uppercase rounded-xl">Sales</TabsTrigger>
          <TabsTrigger value="purchases" className="text-[10px] font-black uppercase rounded-xl">Purchases</TabsTrigger>
          <TabsTrigger value="expenses" className="text-[10px] font-black uppercase rounded-xl">Expenses</TabsTrigger>
        </TabsList>

        <Card className="shadow-lg border-none bg-white rounded-3xl mb-6">
          <CardHeader className="py-4 px-6">
            <CardTitle className="flex items-center justify-between text-[12px] font-black uppercase tracking-widest text-primary">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4" /> Filtering
              </div>
              <Button variant="ghost" size="sm" onClick={handleAllTime} className="h-8 text-[9px] font-black uppercase tracking-widest text-accent hover:bg-slate-50 rounded-xl px-3 gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> All-Time
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-6 pb-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><label className="text-[10px] font-bold uppercase text-slate-400">From</label><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" /></div>
              <div className="space-y-1.5"><label className="text-[10px] font-bold uppercase text-slate-400">To</label><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" /></div>
            </div>
            
            {activeSubTab === "sales" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <MultiSelect label="Buyer" items={customers} selected={selectedCustomers} onToggle={(i) => toggleItem(selectedCustomers, setSelectedCustomers, i)} />
                  <MultiSelect label="Chemical" items={products} selected={selectedProducts} onToggle={(i) => toggleItem(selectedProducts, setSelectedProducts, i)} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Invoice Number</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input placeholder="Type to search..." value={invoiceSearch} onChange={(e) => setInvoiceSearch(e.target.value)} className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none pl-9 pr-4" />
                  </div>
                </div>
              </div>
            )}

            {activeSubTab === "purchases" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <MultiSelect label="Vendor" items={vendors} selected={selectedVendors} onToggle={(i) => toggleItem(selectedVendors, setSelectedVendors, i)} />
                  <MultiSelect label="Chemical" items={products} selected={selectedProducts} onToggle={(i) => toggleItem(selectedProducts, setSelectedProducts, i)} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">DC Number</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input placeholder="Type to search..." value={dcSearch} onChange={(e) => setDcSearch(e.target.value)} className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none pl-9 pr-4" />
                  </div>
                </div>
              </div>
            )}

            {activeSubTab === "expenses" && (
              <div className="grid grid-cols-2 gap-4">
                <MultiSelect label="Type" items={expenseCategories} selected={selectedExpenseTypes} onToggle={(i) => toggleItem(selectedExpenseTypes, setSelectedExpenseTypes, i)} />
                <MultiSelect label="Bank" items={bankList} selected={selectedBanks} onToggle={(i) => toggleItem(selectedBanks, setSelectedBanks, i)} />
              </div>
            )}
          </CardContent>
        </Card>

        <TabsContent value="sales" className="space-y-6 m-0 outline-none">
          {(!fromDate || !toDate) ? (
            <div className="py-20 text-center space-y-2 opacity-50"><Filter className="h-8 w-8 mx-auto text-slate-300" /><p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Select dates to view analysis</p></div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/10 transition-all active:scale-95" onClick={() => setDrillDownType("product")}>
                  <CardContent className="p-5 flex flex-col items-center text-center">
                    <Boxes className="h-4 w-4 text-primary mb-2 opacity-30" />
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Chemicals Sold</p>
                    <h4 className="text-xl font-black text-primary leading-none">{new Set(filteredSales.map(s => s.productName)).size}</h4>
                  </CardContent>
                </Card>
                <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-accent/10 transition-all active:scale-95" onClick={() => setDrillDownType("customer")}>
                  <CardContent className="p-5 flex flex-col items-center text-center">
                    <Users className="h-4 w-4 text-accent mb-2 opacity-30" />
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Unique Buyers</p>
                    <h4 className="text-xl font-black text-primary leading-none">{new Set(filteredSales.map(s => s.customerName)).size}</h4>
                  </CardContent>
                </Card>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden opacity-80"><CardContent className="p-5 flex flex-col items-center text-center"><TrendingUp className="h-4 w-4 text-primary mb-2 opacity-30" /><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Sales (Incl. GST)</p><h4 className="text-xs font-black text-primary leading-none">{formatPKR(totalSalesVal)}</h4></CardContent></Card>
                <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden opacity-80"><CardContent className="p-5 flex flex-col items-center text-center"><DollarSign className="h-4 w-4 text-accent mb-2 opacity-30" /><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Profit (Incl. GST)</p><h4 className="text-xs font-black text-primary leading-none">{formatPKR(totalProfitVal)}</h4></CardContent></Card>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="purchases" className="space-y-6 m-0 outline-none">
          {(!fromDate || !toDate) ? (
            <div className="py-20 text-center space-y-2 opacity-50"><Filter className="h-8 w-8 mx-auto text-slate-300" /><p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Select dates to view analysis</p></div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/10 transition-all active:scale-95" onClick={() => setDrillDownType("vendor")}>
                  <CardContent className="p-5 flex flex-col items-center text-center">
                    <ShoppingBag className="h-4 w-4 text-primary mb-2 opacity-30" />
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Vendors Active</p>
                    <h4 className="text-xl font-black text-primary leading-none">{new Set(filteredPurchases.map(p => p.vendorName)).size}</h4>
                  </CardContent>
                </Card>
                <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-accent/10 transition-all active:scale-95" onClick={() => setDrillDownType("purchaseProduct")}>
                  <CardContent className="p-5 flex flex-col items-center text-center">
                    <Boxes className="h-4 w-4 text-accent mb-2 opacity-30" />
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Chemicals Performance</p>
                    <h4 className="text-xl font-black text-primary leading-none">{new Set(filteredPurchases.map(p => p.productName)).size}</h4>
                  </CardContent>
                </Card>
              </div>
              <div className="grid grid-cols-1">
                <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden opacity-80">
                  <CardContent className="p-5 flex flex-col items-center text-center">
                    <Wallet className="h-4 w-4 text-accent mb-2 opacity-30" />
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Procurement</p>
                    <h4 className="text-xs font-black text-primary leading-none">{formatPKR(totalPurchasesVal)}</h4>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="expenses" className="space-y-6 m-0 outline-none">
          {(!fromDate || !toDate) ? (
            <div className="py-20 text-center space-y-2 opacity-50"><Filter className="h-8 w-8 mx-auto text-slate-300" /><p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Select dates to view analysis</p></div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/10 transition-all active:scale-95" onClick={() => setDrillDownType("expBank")}><CardContent className="p-5 flex flex-col items-center text-center"><Landmark className="h-4 w-4 text-primary mb-2 opacity-30" /><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Bank Accounts</p><h4 className="text-xl font-black text-primary leading-none">{new Set(filteredExpenses.map(e => e.bank)).size}</h4></CardContent></Card>
                <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-accent/10 transition-all active:scale-95" onClick={() => setDrillDownType("expType")}><CardContent className="p-5 flex flex-col items-center text-center"><Receipt className="h-4 w-4 text-accent mb-2 opacity-30" /><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Type of Expense</p><h4 className="text-xl font-black text-primary leading-none">{new Set(filteredExpenses.map(e => e.description)).size}</h4></CardContent></Card>
              </div>
              <div className="grid grid-cols-1"><Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden opacity-80"><CardContent className="p-5 flex flex-col items-center text-center"><Wallet className="h-4 w-4 text-primary mb-2 opacity-30" /><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Expense</p><h4 className="text-xs font-black text-primary leading-none">{formatPKR(totalExpensesVal)}</h4></CardContent></Card></div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Drill-down Dialogs */}
      <Dialog open={drillDownType === "product"} onOpenChange={(open) => !open && setDrillDownType(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[1000px] rounded-3xl p-6 overflow-hidden border-none max-h-[85vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><Boxes className="h-4 w-4" /> Chemical Performance</div>
              <Button variant="outline" size="sm" onClick={() => handleExportSummary('product')} className="h-8 rounded-xl text-[9px] font-black bg-slate-50 border-none gap-1.5 uppercase">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-x-auto overflow-y-auto scrollbar-hide">
            <div className="rounded-2xl border border-slate-100 min-w-[900px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-10">
                    <TableHead className="text-[8px] font-black uppercase px-3 cursor-pointer group" onClick={() => handleHeaderSort('prod', 'name')}><div className="flex items-center gap-1">Chemical <SortIndicator active={prodSort.key === 'name'} direction={prodSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('prod', 'name'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => handleHeaderSort('prod', 'qty')}><div className="flex items-center justify-center gap-1">Qty (Total) <SortIndicator active={prodSort.key === 'qty'} direction={prodSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('prod', 'qty'); }} /></div></TableHead>
                    {activeMonths.map(month => (
                      <TableHead key={month} className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => showMonthTotal(month)}>
                        <div className="flex items-center justify-center gap-1">
                          {getMonthLabel(month)}
                          <SortIndicator 
                            active={prodSort.key === `month_${month}`} 
                            direction={prodSort.direction} 
                            onClick={(e) => { e.stopPropagation(); handleHeaderSort('prod', `month_${month}`); }} 
                          />
                        </div>
                      </TableHead>
                    ))}
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right cursor-pointer group" onClick={() => handleHeaderSort('prod', 'sales')}><div className="flex items-center justify-end gap-1">Sales (Incl. GST) <SortIndicator active={prodSort.key === 'sales'} direction={prodSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('prod', 'sales'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right cursor-pointer group" onClick={() => handleHeaderSort('prod', 'profit')}><div className="flex items-center justify-end gap-1">Profit (Incl. GST) <SortIndicator active={prodSort.key === 'profit'} direction={prodSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('prod', 'profit'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center text-accent cursor-pointer group" onClick={() => handleHeaderSort('prod', 'gm')}><div className="flex items-center justify-center gap-1">Margin(Incl.) <SortIndicator active={prodSort.key === 'gm'} direction={prodSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('prod', 'gm'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center text-primary cursor-pointer group" onClick={() => handleHeaderSort('prod', 'nm')}><div className="flex items-center justify-center gap-1">Margin(Excl.) <SortIndicator active={prodSort.key === 'nm'} direction={prodSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('prod', 'nm'); }} /></div></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{productSummary.map((p, idx) => {
                  const gm = p.totalSalesVal > 0 ? (p.totalProfitIncl / p.totalSalesVal) * 100 : 0;
                  const salesExcl = p.totalSalesVal / (1 + GST_RATE);
                  const nm = salesExcl > 0 ? (p.totalProfitExcl / salesExcl) * 100 : 0;

                  return (
                    <TableRow key={idx} className="h-12 text-[9px]">
                      <TableCell className="px-3 font-bold text-primary truncate max-w-[120px]">{p.name}</TableCell>
                      <TableCell className="px-3 text-center font-black text-primary bg-slate-50/30">{Math.round(p.totalQty).toLocaleString()}</TableCell>
                      {activeMonths.map(month => (<TableCell key={month} className="px-3 text-center font-bold text-slate-500">{Math.round(p.monthlyValues[month] || 0).toLocaleString()}</TableCell>))}
                      <TableCell className="px-3 text-right font-mono text-slate-500">{formatPKR(p.totalSalesVal)}</TableCell>
                      <TableCell className={cn("px-3 text-right font-mono font-black", p.totalProfitIncl < 0 ? "text-destructive" : "text-accent")}>{formatPKR(p.totalProfitIncl)}</TableCell>
                      <TableCell className={cn("px-3 text-center font-black", getMarginStyle(gm))}>{Math.round(gm)}%</TableCell>
                      <TableCell className={cn("px-3 text-center font-black", getMarginStyle(nm))}>{Math.round(nm)}%</TableCell>
                    </TableRow>
                  );
                })}</TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={drillDownType === "customer"} onOpenChange={(open) => !open && setDrillDownType(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[1000px] rounded-3xl p-6 overflow-hidden border-none max-h-[85vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><Users className="h-4 w-4" /> Buyer Insights</div>
              <Button variant="outline" size="sm" onClick={() => handleExportSummary('customer')} className="h-8 rounded-xl text-[9px] font-black bg-slate-50 border-none gap-1.5 uppercase">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-x-auto overflow-y-auto scrollbar-hide">
            <div className="rounded-2xl border border-slate-100 min-w-[900px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-10">
                    <TableHead className="text-[8px] font-black uppercase px-3 cursor-pointer group" onClick={() => handleHeaderSort('cust', 'name')}><div className="flex items-center gap-1">Buyer <SortIndicator active={custSort.key === 'name'} direction={custSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('cust', 'name'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => handleHeaderSort('cust', 'qty')}><div className="flex items-center justify-center gap-1">Qty (Total) <SortIndicator active={custSort.key === 'qty'} direction={custSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('cust', 'qty'); }} /></div></TableHead>
                    {activeMonths.map(month => (
                      <TableHead key={month} className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => showMonthTotal(month)}>
                        <div className="flex items-center justify-center gap-1">
                          {getMonthLabel(month)}
                          <SortIndicator 
                            active={custSort.key === `month_${month}`} 
                            direction={custSort.direction} 
                            onClick={(e) => { e.stopPropagation(); handleHeaderSort('cust', `month_${month}`); }} 
                          />
                        </div>
                      </TableHead>
                    ))}
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right cursor-pointer group" onClick={() => handleHeaderSort('cust', 'sales')}><div className="flex items-center justify-end gap-1">Sales (Incl. GST) <SortIndicator active={custSort.key === 'sales'} direction={custSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('cust', 'sales'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right cursor-pointer group" onClick={() => handleHeaderSort('cust', 'profit')}><div className="flex items-center justify-end gap-1">Profit (Incl. GST) <SortIndicator active={custSort.key === 'profit'} direction={custSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('cust', 'profit'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center text-accent cursor-pointer group" onClick={() => handleHeaderSort('cust', 'gm')}><div className="flex items-center justify-center gap-1">Margin(Incl.) <SortIndicator active={custSort.key === 'gm'} direction={custSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('cust', 'gm'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center text-primary cursor-pointer group" onClick={() => handleHeaderSort('cust', 'nm')}><div className="flex items-center justify-center gap-1">Margin(Excl.) <SortIndicator active={custSort.key === 'nm'} direction={custSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('cust', 'nm'); }} /></div></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{customerSummary.map((c, idx) => {
                  const gm = c.totalSalesVal > 0 ? (c.totalProfitIncl / c.totalSalesVal) * 100 : 0;
                  const salesExcl = c.totalSalesVal / (1 + GST_RATE);
                  const nm = salesExcl > 0 ? (c.totalProfitExcl / salesExcl) * 100 : 0;

                  return (
                    <TableRow key={idx} className="h-12 text-[9px]">
                      <TableCell className="px-3 font-bold text-primary truncate max-w-[150px]">{c.name}</TableCell>
                      <TableCell className="px-3 text-center font-black text-primary bg-slate-50/30">{Math.round(c.totalQty).toLocaleString()}</TableCell>
                      {activeMonths.map(month => (<TableCell key={month} className="px-3 text-center font-bold text-slate-500">{Math.round(c.monthlyValues[month] || 0).toLocaleString()}</TableCell>))}
                      <TableCell className="px-3 text-right font-mono text-slate-500">{formatPKR(c.totalSalesVal)}</TableCell>
                      <TableCell className={cn("px-3 text-right font-mono font-black", c.totalProfitIncl < 0 ? "text-destructive" : "text-accent")}>{formatPKR(c.totalProfitIncl)}</TableCell>
                      <TableCell className={cn("px-3 text-center font-black", getMarginStyle(gm))}>{Math.round(gm)}%</TableCell>
                      <TableCell className={cn("px-3 text-center font-black", getMarginStyle(nm))}>{Math.round(nm)}%</TableCell>
                    </TableRow>
                  );
                })}</TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={drillDownType === "vendor"} onOpenChange={(open) => !open && setDrillDownType(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[800px] rounded-3xl p-6 overflow-hidden border-none max-h-[85vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><ShoppingBag className="h-4 w-4" /> Vendor Performance</div>
              <Button variant="outline" size="sm" onClick={() => handleExportSummary('vendor')} className="h-8 rounded-xl text-[9px] font-black bg-slate-50 border-none gap-1.5 uppercase">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-x-auto overflow-y-auto scrollbar-hide">
            <div className="rounded-2xl border border-slate-100 min-w-[700px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-10">
                    <TableHead className="text-[8px] font-black uppercase px-3 cursor-pointer group" onClick={() => handleHeaderSort('vend', 'name')}><div className="flex items-center gap-1">Vendor <SortIndicator active={vendSort.key === 'name'} direction={vendSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('vend', 'name'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => handleHeaderSort('vend', 'count')}><div className="flex items-center justify-center gap-1">Records <SortIndicator active={vendSort.key === 'count'} direction={vendSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('vend', 'count'); }} /></div></TableHead>
                    {activeMonths.map(month => (
                      <TableHead key={month} className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => showMonthTotal(month)}>
                        <div className="flex items-center justify-center gap-1">
                          {getMonthLabel(month)}
                          <SortIndicator 
                            active={vendSort.key === `month_${month}`} 
                            direction={vendSort.direction} 
                            onClick={(e) => { e.stopPropagation(); handleHeaderSort('vend', `month_${month}`); }} 
                          />
                        </div>
                      </TableHead>
                    ))}
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right cursor-pointer group" onClick={() => handleHeaderSort('vend', 'amount')}><div className="flex items-center justify-end gap-1">Total Procurement <SortIndicator active={vendSort.key === 'amount'} direction={vendSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('vend', 'amount'); }} /></div></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{vendorSummary.map((v, idx) => (
                  <TableRow key={idx} className="h-12 text-[9px]"><TableCell className="px-3 font-bold text-primary truncate max-w-[150px]">{v.name}</TableCell><TableCell className="px-3 text-center font-black text-slate-400">{v.count}</TableCell>{activeMonths.map(month => (<TableCell key={month} className="px-3 text-center font-bold text-slate-500">{Math.round(v.monthlyValues[month] || 0).toLocaleString()}</TableCell>))}<TableCell className="px-3 text-right font-mono font-black text-primary">{formatPKR(v.totalAmount)}</TableCell></TableRow>
                ))}</TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={drillDownType === "purchaseProduct"} onOpenChange={(open) => !open && setDrillDownType(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[800px] rounded-3xl p-6 overflow-hidden border-none max-h-[85vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><Boxes className="h-4 w-4" /> Chemicals Performance (Purchases)</div>
              <Button variant="outline" size="sm" onClick={() => handleExportSummary('purchaseProduct')} className="h-8 rounded-xl text-[9px] font-black bg-slate-50 border-none gap-1.5 uppercase">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-x-auto overflow-y-auto scrollbar-hide">
            <div className="rounded-2xl border border-slate-100 min-w-[700px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-10">
                    <TableHead className="text-[8px] font-black uppercase px-3 cursor-pointer group" onClick={() => handleHeaderSort('purchaseProd', 'name')}><div className="flex items-center gap-1">Chemical <SortIndicator active={purchaseProdSort.key === 'name'} direction={purchaseProdSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('purchaseProd', 'name'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => handleHeaderSort('purchaseProd', 'count')}><div className="flex items-center justify-center gap-1">Records <SortIndicator active={purchaseProdSort.key === 'count'} direction={purchaseProdSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('purchaseProd', 'count'); }} /></div></TableHead>
                    {activeMonths.map(month => (
                      <TableHead key={month} className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => showMonthTotal(month)}>
                        <div className="flex items-center justify-center gap-1">
                          {getMonthLabel(month)}
                          <SortIndicator 
                            active={purchaseProdSort.key === `month_${month}`} 
                            direction={purchaseProdSort.direction} 
                            onClick={(e) => { e.stopPropagation(); handleHeaderSort('purchaseProd', `month_${month}`); }} 
                          />
                        </div>
                      </TableHead>
                    ))}
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right cursor-pointer group" onClick={() => handleHeaderSort('purchaseProd', 'amount')}><div className="flex items-center justify-end gap-1">Total Procurement <SortIndicator active={purchaseProdSort.key === 'amount'} direction={purchaseProdSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('purchaseProd', 'amount'); }} /></div></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{purchaseProductSummary.map((p, idx) => (
                  <TableRow key={idx} className="h-12 text-[9px]"><TableCell className="px-3 font-bold text-primary truncate max-w-[150px]">{p.name}</TableCell><TableCell className="px-3 text-center font-black text-slate-400">{p.count}</TableCell>{activeMonths.map(month => (<TableCell key={month} className="px-3 text-center font-bold text-slate-500">{Math.round(p.monthlyValues[month] || 0).toLocaleString()}</TableCell>))}<TableCell className="px-3 text-right font-mono font-black text-primary">{formatPKR(p.totalAmount)}</TableCell></TableRow>
                ))}</TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={drillDownType === "expType"} onOpenChange={(open) => !open && setDrillDownType(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[800px] rounded-3xl p-6 overflow-hidden border-none max-h-[85vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><Receipt className="h-4 w-4" /> Expense Type Insights</div>
              <Button variant="outline" size="sm" onClick={() => handleExportSummary('expType')} className="h-8 rounded-xl text-[9px] font-black bg-slate-50 border-none gap-1.5 uppercase">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-x-auto overflow-y-auto scrollbar-hide">
            <div className="rounded-2xl border border-slate-100 min-w-[700px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-10">
                    <TableHead className="text-[8px] font-black uppercase px-3 cursor-pointer group" onClick={() => handleHeaderSort('exp', 'name')}><div className="flex items-center gap-1">Expense Type <SortIndicator active={expSort.key === 'name'} direction={expSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('exp', 'name'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => handleHeaderSort('exp', 'count')}><div className="flex items-center justify-center gap-1">Records <SortIndicator active={expSort.key === 'count'} direction={expSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('exp', 'count'); }} /></div></TableHead>
                    {activeMonths.map(month => (
                      <TableHead key={month} className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => showMonthTotal(month)}>
                        <div className="flex items-center justify-center gap-1">
                          {getMonthLabel(month)}
                          <SortIndicator 
                            active={expSort.key === `month_${month}`} 
                            direction={expSort.direction} 
                            onClick={(e) => { e.stopPropagation(); handleHeaderSort('exp', `month_${month}`); }} 
                          />
                        </div>
                      </TableHead>
                    ))}
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right cursor-pointer group" onClick={() => handleHeaderSort('exp', 'amount')}><div className="flex items-center justify-end gap-1">Total Amount <SortIndicator active={expSort.key === 'amount'} direction={expSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('exp', 'amount'); }} /></div></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{expenseTypeSummary.map((e, idx) => (
                  <TableRow key={idx} className="h-12 text-[9px]"><TableCell className="px-3 font-bold text-primary truncate max-w-[150px]">{e.name}</TableCell><TableCell className="px-3 text-center font-black text-slate-400">{e.count}</TableCell>{activeMonths.map(month => (<TableCell key={month} className="px-3 text-center font-bold text-slate-500">{formatPKR(e.monthlyValues[month] || 0)}</TableCell>))}<TableCell className="px-3 text-right font-mono font-black text-destructive">{formatPKR(e.totalAmount)}</TableCell></TableRow>
                ))}</TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={drillDownType === "expBank"} onOpenChange={(open) => !open && setDrillDownType(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[800px] rounded-3xl p-6 overflow-hidden border-none max-h-[85vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><Landmark className="h-4 w-4" /> Bank Account Insights</div>
              <Button variant="outline" size="sm" onClick={() => handleExportSummary('expBank')} className="h-8 rounded-xl text-[9px] font-black bg-slate-50 border-none gap-1.5 uppercase">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-x-auto overflow-y-auto scrollbar-hide">
            <div className="rounded-2xl border border-slate-100 min-w-[700px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-10">
                    <TableHead className="text-[8px] font-black uppercase px-3 cursor-pointer group" onClick={() => handleHeaderSort('exp', 'name')}><div className="flex items-center gap-1">Bank Name <SortIndicator active={expSort.key === 'name'} direction={expSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('exp', 'name'); }} /></div></TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => handleHeaderSort('exp', 'count')}><div className="flex items-center justify-center gap-1">Records <SortIndicator active={expSort.key === 'count'} direction={expSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('exp', 'count'); }} /></div></TableHead>
                    {activeMonths.map(month => (
                      <TableHead key={month} className="text-[8px] font-black uppercase px-3 text-center cursor-pointer group" onClick={() => showMonthTotal(month)}>
                        <div className="flex items-center justify-center gap-1">
                          {getMonthLabel(month)}
                          <SortIndicator 
                            active={expSort.key === `month_${month}`} 
                            direction={expSort.direction} 
                            onClick={(e) => { e.stopPropagation(); handleHeaderSort('exp', `month_${month}`); }} 
                          />
                        </div>
                      </TableHead>
                    ))}
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right cursor-pointer group" onClick={() => handleHeaderSort('exp', 'amount')}><div className="flex items-center justify-end gap-1">Total Amount <SortIndicator active={expSort.key === 'amount'} direction={expSort.direction} onClick={(e) => { e.stopPropagation(); handleHeaderSort('exp', 'amount'); }} /></div></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{bankSummary.map((b, idx) => (
                  <TableRow key={idx} className="h-12 text-[9px]"><TableCell className="px-3 font-bold text-primary truncate max-w-[150px]">{b.name}</TableCell><TableCell className="px-3 text-center font-black text-slate-400">{b.count}</TableCell>{activeMonths.map(month => (<TableCell key={month} className="px-3 text-center font-bold text-slate-500">{formatPKR(b.monthlyValues[month] || 0)}</TableCell>))}<TableCell className="px-3 text-right font-mono font-black text-destructive">{formatPKR(b.totalAmount)}</TableCell></TableRow>
                ))}</TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
