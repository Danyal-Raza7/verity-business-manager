
"use client";

import React, { useMemo, useState } from "react";
import { Sale, Purchase, Expense, Asset, SupplierPayment, InventoryItem, Indenting, IndentingPayment, LoanPayment } from "@/lib/types";
import { formatPKR, formatDateShort } from "@/lib/calculations";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { 
  CheckCircle2, 
  CircleDashed, 
  Landmark, 
  Wallet, 
  HandCoins, 
  Briefcase, 
  TrendingUp, 
  TrendingDown, 
  Trash2, 
  Ship,
  HeartHandshake,
  BookOpen,
  Plus,
  FileDown,
  Pencil,
  Save,
  X,
  ChevronUp,
  ChevronDown,
  Boxes
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface FinancesDashboardProps {
  sales: Sale[];
  purchases: Purchase[];
  expenses: Expense[];
  assets: Asset[];
  inventory: InventoryItem[];
  indenting: Indenting[];
  indentingPayments: IndentingPayment[];
  loanPayments: LoanPayment[];
  vendorList: string[];
  customerList: string[];
  supplierPayments: SupplierPayment[];
  customerPayments: CustomerPayment[];
  onRecordSupplierPayment: (data: Omit<SupplierPayment, "id">) => void;
  onUpdateSupplierPayment: (id: string, data: Partial<SupplierPayment>) => void;
  onDeleteSupplierPayment: (id: string) => void;
  onRecordCustomerPayment: (data: Omit<CustomerPayment, "id">) => void;
  onUpdateCustomerPayment: (id: string, data: Partial<CustomerPayment>) => void;
  onDeleteCustomerPayment: (id: string) => void;
  onRecordIndentingPayment: (data: Omit<IndentingPayment, "id">) => void;
  onUpdateIndentingPayment: (id: string, data: Partial<IndentingPayment>) => void;
  onDeleteIndentingPayment: (id: string) => void;
  onAddLoanPayment: (data: Omit<LoanPayment, "id">) => void;
  onDeleteLoanPayment: (id: string) => void;
  onToggleSalePayment: (id: string, paidDate?: string, isLoss?: boolean, amountReceived?: number) => void;
  onTogglePurchasePayment: (id: string) => void;
  onToggleIndentingPayment: (id: string) => void;
  onDeleteExpense: (id: string) => void;
  onRedeemAsset: (id: string, redeemedAmount: number) => void;
}

type ReceivableSortKey = 'date' | 'customer' | 'amount';
type SortDirection = 'asc' | 'desc' | null;

export function FinancesDashboard({ 
  sales = [], 
  purchases = [], 
  expenses = [],
  assets = [], 
  inventory = [],
  indenting = [],
  indentingPayments = [],
  loanPayments = [],
  vendorList = [],
  customerList = [],
  supplierPayments = [],
  customerPayments = [],
  onRecordSupplierPayment,
  onUpdateSupplierPayment,
  onDeleteSupplierPayment,
  onRecordCustomerPayment,
  onUpdateCustomerPayment,
  onDeleteCustomerPayment,
  onRecordIndentingPayment,
  onUpdateIndentingPayment,
  onDeleteIndentingPayment,
  onAddLoanPayment,
  onDeleteLoanPayment,
  onToggleSalePayment, 
  onTogglePurchasePayment,
  onToggleIndentingPayment,
  onDeleteExpense,
  onRedeemAsset
}: FinancesDashboardProps) {
  const [drillDown, setDrillDown] = useState<"payable" | "receivable" | "loans" | "assets" | "charity" | "ledger" | "customerLedger" | "indentingLedger" | "aging" | null>(null);
  const [selectedVendor, setSelectedVendor] = useState<string>("");
  const [selectedIndentingVendor, setSelectedIndentingVendor] = useState<string>("");
  const [selectedCustomer, setSelectedCustomer] = useState<string>("");
  const [receivableCustomerFilter, setReceivableCustomerFilter] = useState<string>("all");
  const [receivableSort, setReceivableSort] = useState<{ key: ReceivableSortKey; direction: SortDirection }>({ key: 'date', direction: 'desc' });
  const [redeemingAsset, setRedeemingAsset] = useState<Asset | null>(null);
  const [redeemVal, setRedeemVal] = useState<number>(0);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showCustomerPaymentForm, setShowCustomerPaymentForm] = useState(false);
  const [showLoanPaymentForm, setShowLoanPaymentForm] = useState(false);
  const [showIndentingPaymentForm, setShowIndentingPaymentForm] = useState(false);
  const [showEditPayments, setShowEditPayments] = useState(false);
  const [showEditLoanPayments, setShowEditLoanPayments] = useState(false);
  const [showEditIndentingPayments, setShowEditIndentingPayments] = useState(false);
  const [showEditCustomerPayments, setShowEditCustomerPayments] = useState(false);
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [editingIsLoss, setEditingIsLoss] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  const [markingPaidId, setMarkingPaidId] = useState<string | null>(null);
  const [receivedDate, setReceivedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [receivedAmount, setReceivedAmount] = useState<number>(0);
  const [isLoss, setIsLoss] = useState(false);

  const [loanPaymentAmount, setLoanPaymentAmount] = useState("");
  const [loanPaymentDate, setLoanPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [loanPaymentDescription, setLoanPaymentDescription] = useState("");

  const unpaidSales = useMemo(() => (sales || []).filter(s => !s.isPaid && !s.isLoss), [sales]);
  
  const filteredUnpaidSales = useMemo(() => {
    let list = receivableCustomerFilter === "all" 
      ? unpaidSales 
      : unpaidSales.filter(s => s.customerName === receivableCustomerFilter);
    return list;
  }, [unpaidSales, receivableCustomerFilter]);

  const sortedUnpaidSales = useMemo(() => {
    const list = [...filteredUnpaidSales];
    if (receivableSort.direction) {
      list.sort((a, b) => {
        let valA: any;
        let valB: any;
        
        const getAmount = (s: Sale) => {
          const q = Number(s.quantity || 0);
          const spu = Number(s.salePricePerUnit || 0);
          const isNonGst = s.isNonGst || false;
          const totalSale = isNonGst ? (q * spu) : (q * spu * 1.18);
          return totalSale;
        };

        if (receivableSort.key === 'date') {
          valA = new Date(a.date).getTime();
          valB = new Date(b.date).getTime();
        } else if (receivableSort.key === 'customer') {
          valA = (a.customerName || "").toLowerCase();
          valB = (b.customerName || "").toLowerCase();
        } else if (receivableSort.key === 'amount') {
          valA = getAmount(a);
          valB = getAmount(b);
        }

        if (valA === valB) return 0;
        return receivableSort.direction === 'asc' ? (valA < valB ? -1 : 1) : (valA > valB ? -1 : 1);
      });
    }
    return list;
  }, [filteredUnpaidSales, receivableSort]);

  const activeAssets = useMemo(() => (assets || []).filter(a => !a.isRedeemed), [assets]);
  const loans = useMemo(() => (expenses || []).filter(e => e.isLoan || e.description.toLowerCase().includes("loan")), [expenses]);

  const totalPayable = useMemo(() => {
    const safePurchases = purchases || [];
    const safePayments = supplierPayments || [];
    const pPurchases = safePurchases.reduce((sum, p) => {
      const exclGst = Number(p.totalCostExclGST || 0);
      const netPayable = exclGst;
      return sum + netPayable;
    }, 0);
    const pPayments = safePayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    return Math.max(0, pPurchases - pPayments);
  }, [purchases, supplierPayments]);

  const totalReceivable = useMemo(() => {
    const salesTotal = (sales || []).reduce((sum, s) => {
      if (s.isLoss) return sum;
      const q = Number(s.quantity || 0);
      const spu = Number(s.salePricePerUnit || 0);
      const isNonGst = s.isNonGst || false;
      const totalSale = isNonGst ? (q * spu) : (q * spu * 1.18);
      return sum + totalSale;
    }, 0);
    const paymentsTotal = (customerPayments || []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const individualPaymentsTotal = (sales || []).reduce((sum, s) => {
      if (s.isPaid && !s.isLoss) {
        const q = Number(s.quantity || 0);
        const spu = Number(s.salePricePerUnit || 0);
        const isNonGst = s.isNonGst || false;
        const totalSale = isNonGst ? (q * spu) : (q * spu * 1.18);
        return sum + (s.amountReceived ?? totalSale) + (s.whtAmount || 0);
      }
      return sum;
    }, 0);
    return Math.max(0, salesTotal - paymentsTotal - individualPaymentsTotal);
  }, [sales, customerPayments]);

  const totalIndentingReceivable = useMemo(() => {
    const unpaidIndenting = (indenting || []).filter(i => !i.isPaid);
    const totalCommission = unpaidIndenting.reduce((sum, i) => sum + (Number(i.quantity || 0) * Number(i.commissionPerUnit || 0)), 0);
    const totalPayments = (indentingPayments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
    
    // Calculate total commission for ALL indenting to find balance
    const allCommission = (indenting || []).reduce((sum, i) => sum + (Number(i.quantity || 0) * Number(i.commissionPerUnit || 0)), 0);
    return Math.max(0, allCommission - totalPayments);
  }, [indenting, indentingPayments]);

  const totalAssets = useMemo(() => activeAssets.reduce((sum, a) => sum + (Number(a.amount) || 0), 0), [activeAssets]);
  const totalLoans = useMemo(() => {
    const totalTaken = loans.reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
    const totalPaid = (loanPayments || []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    return Math.max(0, totalTaken - totalPaid);
  }, [loans, loanPayments]);

  const loanLedgerData = useMemo(() => {
    const items = [
      ...loans.map(l => ({
        id: l.id,
        date: l.date,
        description: l.description,
        debit: Number(l.amount || 0),
        credit: 0,
        type: 'loan'
      })),
      ...(loanPayments || []).map(p => ({
        id: p.id,
        date: p.date,
        description: p.description || "Loan Repayment",
        debit: 0,
        credit: Number(p.amount || 0),
        type: 'payment'
      }))
    ];
    items.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let currentBalance = 0;
    return items.map(item => {
      currentBalance += (item.debit - item.credit);
      return { ...item, balance: currentBalance };
    });
  }, [loans, loanPayments]);

  const loanLedgerTotals = useMemo(() => {
    const debit = loanLedgerData.reduce((sum, i) => sum + i.debit, 0);
    const credit = loanLedgerData.reduce((sum, i) => sum + i.credit, 0);
    return { debit, credit, balance: debit - credit };
  }, [loanLedgerData]);

  const totalStockValuation = useMemo(() => {
    const products = new Set([
      ...inventory.map((i) => i.productName),
      ...sales.map((s) => s.productName),
      ...purchases.map((p) => p.productName),
    ]);

    const stats = Array.from(products).map((name) => {
      const productInventory = inventory.filter((i) => i.productName === name);
      const productPurchases = purchases.filter((p) => p.productName === name);
      const productSales = sales.filter((s) => s.productName === name && s.invoiceNumber !== "NTC Cash");

      const invBought = productInventory.reduce((sum, item) => sum + item.quantity, 0);
      const purBought = productPurchases.reduce((sum, item) => sum + item.quantity, 0);
      const bought = invBought + purBought;
      const sold = productSales.reduce((sum, item) => sum + item.quantity, 0);
      const currentStock = bought - sold;

      let costPerUnit = 0;
      const hasInflow = productPurchases.length > 0 || productInventory.length > 0;
      const hasOutflow = productSales.length > 0;

      if (hasInflow) {
        const allInflows = [
          ...productPurchases.map(p => ({ date: p.date, cost: p.costPerUnit })),
          ...productInventory.map(i => ({ date: i.date, cost: i.costPerUnit }))
        ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        if (allInflows.length > 0) {
          costPerUnit = allInflows[0].cost;
        }
      } else if (hasOutflow) {
        const allOutflows = productSales
          .map(s => ({ date: s.date, cost: s.costPerUnit }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        if (allOutflows.length > 0) {
          costPerUnit = allOutflows[0].cost;
        }
      }

      return currentStock * costPerUnit;
    });

    return stats.reduce((sum, val) => sum + val, 0);
  }, [inventory, sales, purchases]);

  const handleReceivableSort = (key: ReceivableSortKey) => {
    setReceivableSort(prev => {
      if (prev.key !== key || !prev.direction) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return { key, direction: null };
    });
  };

  const SortButton = ({ columnKey, label, className }: { columnKey: ReceivableSortKey, label: string, className?: string }) => (
    <div className={cn("flex items-center gap-1 cursor-pointer group", className)} onClick={() => handleReceivableSort(columnKey)}>
      {label}
      <div className="flex flex-col -space-y-1 opacity-30 group-hover:opacity-100 transition-opacity">
        <ChevronUp className={cn("h-2.5 w-2.5", receivableSort.key === columnKey && receivableSort.direction === 'asc' && "text-primary opacity-100")} />
        <ChevronDown className={cn("h-2.5 w-2.5", receivableSort.key === columnKey && receivableSort.direction === 'desc' && "text-primary opacity-100")} />
      </div>
    </div>
  );

  const ledgerData = useMemo(() => {
    if (!selectedVendor) return [];
    const vendorPurchases = (purchases || []).filter(p => p.vendorName === selectedVendor);
    const vendorPayments = (supplierPayments || []).filter(p => p.vendorName === selectedVendor);
    const items = [
      ...vendorPurchases.map(p => {
        const exclGst = Number(p.totalCostExclGST || 0);
        return { date: p.date, ref: p.dcNumber || "-", product: p.productName, debit: Math.round(exclGst), credit: 0 };
      }),
      ...vendorPayments.map(p => ({ date: p.date, ref: "-", product: "Payment Made", debit: 0, credit: Number(p.amount || 0) }))
    ];
    items.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let currentBalance = 0;
    return items.map(item => {
      currentBalance += (item.debit - item.credit);
      return { ...item, balance: currentBalance };
    });
  }, [selectedVendor, purchases, supplierPayments]);

  const ledgerTotals = useMemo(() => {
    const debit = ledgerData.reduce((sum, i) => sum + i.debit, 0);
    const credit = ledgerData.reduce((sum, i) => sum + i.credit, 0);
    return { debit, credit, balance: debit - credit };
  }, [ledgerData]);

  const customerLedgerData = useMemo(() => {
    if (!selectedCustomer) return [];
    const relevantSales = (sales || []).filter(s => s.customerName === selectedCustomer);
    const relevantPayments = (customerPayments || []).filter(p => p.customerName === selectedCustomer);
    const items: any[] = [];
    
    relevantSales.forEach(s => {
      const q = Number(s.quantity || 0);
      const spu = Number(s.salePricePerUnit || 0);
      const isNonGst = s.isNonGst || false;
      const totalSale = isNonGst ? (q * spu) : (q * spu * 1.18);
      const amount = totalSale;
      
      items.push({ 
        id: s.id,
        date: s.date, 
        ref: s.invoiceNumber || "-", 
        product: s.productName, 
        debit: amount, 
        credit: 0,
        whtAmount: 0,
        type: 'sale'
      });
      if (s.isPaid && s.paidDate) {
        const credit = s.amountReceived ?? amount;
        const wht = s.whtAmount ?? (amount - credit);
        
        items.push({ 
          id: s.id,
          date: s.paidDate, 
          ref: s.invoiceNumber ? `C.P ${s.invoiceNumber}` : "C.P -", 
          product: s.isLoss ? "Loss Recorded" : "Payment Received", 
          debit: 0, 
          credit: s.isLoss ? 0 : credit,
          whtAmount: s.isLoss ? 0 : wht,
          type: 'payment',
          isLoss: s.isLoss
        });
      }
    });

    relevantPayments.forEach(p => {
      items.push({
        id: p.id,
        date: p.date,
        ref: "Bulk Payment",
        product: "Payment Received (Bulk)",
        debit: 0,
        credit: Number(p.amount || 0),
        whtAmount: 0,
        type: 'bulk-payment'
      });
    });

    items.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let currentBalance = 0;
    return items.map(item => {
      currentBalance += (item.debit - item.credit - (item.whtAmount || 0));
      return { ...item, balance: currentBalance };
    });
  }, [selectedCustomer, sales, customerPayments]);

  const customerLedgerTotals = useMemo(() => {
    const debit = customerLedgerData.reduce((sum, i) => sum + i.debit, 0);
    const credit = customerLedgerData.reduce((sum, i) => sum + i.credit, 0);
    const wht = customerLedgerData.reduce((sum, i) => sum + (i.whtAmount || 0), 0);
    return { debit, credit, wht, balance: debit - credit - wht };
  }, [customerLedgerData]);

  const indentingLedgerData = useMemo(() => {
    if (!selectedIndentingVendor) return [];
    const vendorIndenting = (indenting || []).filter(i => i.vendorName === selectedIndentingVendor);
    const vendorPayments = (indentingPayments || []).filter(p => p.vendorName === selectedIndentingVendor);
    const items = [
      ...vendorIndenting.map(i => ({
        id: i.id,
        date: i.date,
        ref: i.invoiceNumber || "-",
        customer: i.customerName,
        product: i.productName,
        debit: Number(i.quantity || 0) * Number(i.commissionPerUnit || 0),
        credit: 0,
        type: 'indent'
      })),
      ...vendorPayments.map(p => ({
        id: p.id,
        date: p.date,
        ref: "-",
        customer: "-",
        product: "Commission Received",
        debit: 0,
        credit: Number(p.amount || 0),
        type: 'payment'
      }))
    ];
    items.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let currentBalance = 0;
    return items.map(item => {
      currentBalance += (item.debit - item.credit);
      return { ...item, balance: currentBalance };
    });
  }, [selectedIndentingVendor, indenting, indentingPayments]);

  const indentingLedgerTotals = useMemo(() => {
    const debit = indentingLedgerData.reduce((sum, i) => sum + i.debit, 0);
    const credit = indentingLedgerData.reduce((sum, i) => sum + i.credit, 0);
    return { debit, credit, balance: debit - credit };
  }, [indentingLedgerData]);

  const charityData = useMemo(() => {
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${now.getMonth()}`;
    const monthlyNetProfit: Record<string, number> = {};
    (sales || []).forEach(s => {
      const d = new Date(s.date);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (key === currentMonthKey) return;
      const rawExcl = Number(s.profitExclGST ?? (s as any).profitBeforeGST ?? 0);
      const rawIncl = Number(s.profitInclGST ?? (s as any).profitAfterGST ?? 0);
      monthlyNetProfit[key] = (monthlyNetProfit[key] || 0) + Math.max(rawExcl, rawIncl);
    });
    (expenses || []).forEach(e => {
      const d = new Date(e.date);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (key === currentMonthKey) return;
      const isLoan = e.isLoan || e.description.toLowerCase().includes("loan");
      if (!isLoan) {
        monthlyNetProfit[key] = (monthlyNetProfit[key] || 0) - Number(e.amount || 0);
      }
    });
    let totalReserved = 0;
    Object.values(monthlyNetProfit).forEach(profit => { if (profit > 0) totalReserved += (profit * 0.1); });
    const charityHistory = (expenses || []).filter(e => e.description.toLowerCase() === "charity").sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const totalSpent = charityHistory.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    return { balance: Math.max(0, Math.round(totalReserved - totalSpent)), history: charityHistory, totalSpent };
  }, [sales, expenses, assets]);

  const agingData = useMemo(() => {
    const customers = Array.from(new Set(sales.map(s => s.customerName)));
    const now = new Date();
    
    return customers.map(customer => {
      const customerSales = sales.filter(s => s.customerName === customer && !s.isPaid && !s.isLoss);
      const buckets = {
        '0-30': 0,
        '31-60': 0,
        '61-90': 0,
        '91-120': 0,
        '121-150': 0,
        '151-180': 0,
        '181+': 0
      };
      
      let totalBalance = 0;
      
      customerSales.forEach(s => {
        const q = Number(s.quantity || 0);
        const spu = Number(s.salePricePerUnit || 0);
        const isNonGst = s.isNonGst || false;
        const totalSale = isNonGst ? (q * spu) : (q * spu * 1.18);
        const amount = totalSale;
        
        totalBalance += amount;
        
        const diffTime = Math.abs(now.getTime() - new Date(s.date).getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 30) buckets['0-30'] += amount;
        else if (diffDays <= 60) buckets['31-60'] += amount;
        else if (diffDays <= 90) buckets['61-90'] += amount;
        else if (diffDays <= 120) buckets['91-120'] += amount;
        else if (diffDays <= 150) buckets['121-150'] += amount;
        else if (diffDays <= 180) buckets['151-180'] += amount;
        else buckets['181+'] += amount;
      });
      
      return {
        customer,
        balance: totalBalance,
        ...buckets
      };
    }).filter(d => d.balance > 0);
  }, [sales]);

  const totalNetProfit = useMemo(() => {
    const salesProfit = (sales || []).reduce((sum, s) => sum + Number(s.profitExclGST || 0), 0);
    const indentingProfit = (indenting || []).reduce((sum, i) => sum + (Number(i.quantity || 0) * Number(i.commissionPerUnit || 0)), 0);
    const totalExpenses = (expenses || []).filter(e => {
      const isLoan = e.isLoan || e.description.toLowerCase().includes("loan");
      return !isLoan;
    }).reduce((sum, e) => sum + Number(e.amount || 0), 0);
    
    return salesProfit + indentingProfit - totalExpenses;
  }, [sales, indenting, expenses]);

  const totalMonthlyWHT = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    return (sales || []).reduce((sum, s) => {
      if (s.isPaid && s.paidDate) {
        const d = new Date(s.paidDate);
        if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
          return sum + (s.whtAmount || 0);
        }
      }
      return sum;
    }, 0);
  }, [sales]);

  const handleStartRedeem = (asset: Asset) => { setRedeemingAsset(asset); setRedeemVal(Math.round(asset.amount)); };
  const handleFinalizeRedeem = () => { if (!redeemingAsset) return; onRedeemAsset(redeemingAsset.id, Math.round(redeemVal)); setRedeemingAsset(null); };
  const handleSavePayment = () => { if (!selectedVendor || paymentAmount <= 0) return; onRecordSupplierPayment({ date: paymentDate, vendorName: selectedVendor, amount: paymentAmount }); setPaymentAmount(0); setShowPaymentForm(false); };
  const handleSaveIndentingPayment = () => { if (!selectedIndentingVendor || paymentAmount <= 0) return; onRecordIndentingPayment({ date: paymentDate, vendorName: selectedIndentingVendor, amount: paymentAmount }); setPaymentAmount(0); setShowIndentingPaymentForm(false); };
  const handleSaveCustomerPayment = () => { if (!selectedCustomer || paymentAmount <= 0) return; onRecordCustomerPayment({ date: paymentDate, customerName: selectedCustomer, amount: paymentAmount }); setPaymentAmount(0); setShowCustomerPaymentForm(false); };
  const handleUpdatePayment = (id: string, newDate: string, newAmount: number) => { onUpdateSupplierPayment(id, { date: newDate, amount: newAmount }); setEditingPaymentId(null); };
  const handleUpdateCustomerBulkPayment = (id: string, newDate: string, newAmount: number) => { onUpdateCustomerPayment(id, { date: newDate, amount: newAmount }); setEditingPaymentId(null); };
  const handleUpdateIndentingPayment = (id: string, newDate: string, newAmount: number) => { onUpdateIndentingPayment(id, { date: newDate, amount: newAmount }); setEditingPaymentId(null); };
  const handleMarkSalePaid = () => { 
    if (!markingPaidId) return; 
    onToggleSalePayment(markingPaidId, receivedDate, isLoss, receivedAmount); 
    setMarkingPaidId(null); 
    setIsLoss(false);
    setReceivedAmount(0);
  };

  const exportSupplierLedgerPDF = () => {
    if (!selectedVendor) return;
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text("SABF Chemicals", 14, 15);
    doc.setFontSize(12); doc.text("General Ledger: Supplier Statement", 14, 22);
    doc.text(`Vendor: ${selectedVendor}`, 14, 30); doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 37);
    const rows = ledgerData.map(item => [formatDateShort(item.date), item.ref, item.product, item.debit > 0 ? formatPKR(item.debit) : "-", item.credit > 0 ? formatPKR(item.credit) : "-", formatPKR(item.balance)]);
    autoTable(doc, { startY: 45, head: [['Date', 'DC Number', 'Product Description', 'Debit', 'Credit', 'Balance']], body: rows, theme: 'grid', headStyles: { fillColor: [38, 57, 115], textColor: 255 }, foot: [['', '', 'Closing Balance Summary', ledgerTotals.debit > 0 ? formatPKR(ledgerTotals.debit) : "-", ledgerTotals.credit > 0 ? formatPKR(ledgerTotals.credit) : "-", formatPKR(ledgerTotals.balance)]], footStyles: { fillColor: [241, 245, 249], textColor: 0, fontStyle: 'bold' }, styles: { fontSize: 8 } });
    doc.save(`Ledger_${selectedVendor}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportCustomerLedgerPDF = () => {
    if (!selectedCustomer) return;
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text("SABF Chemicals", 14, 15);
    doc.setFontSize(12); doc.text("General Ledger: Customer Statement", 14, 22);
    doc.text(`Customer: ${selectedCustomer}`, 14, 30); doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 37);
    const rows = customerLedgerData.map(item => [
      formatDateShort(item.date), 
      item.ref, 
      item.product, 
      item.debit > 0 ? formatPKR(item.debit) : "-", 
      item.isLoss ? "Rs. 0" : (item.credit > 0 ? formatPKR(item.credit) : "-"), 
      item.whtAmount > 0 ? formatPKR(item.whtAmount) : "-",
      formatPKR(item.balance)
    ]);
    autoTable(doc, { 
      startY: 45, 
      head: [['Date', 'Invoice Number', 'Chemical Sold', 'Debit', 'Credit', 'Withholding', 'Balance']], 
      body: rows, 
      theme: 'grid', 
      headStyles: { fillColor: [71, 209, 175], textColor: [38, 57, 115] }, 
      foot: [['', '', 'Closing Balance Summary', customerLedgerTotals.debit > 0 ? formatPKR(customerLedgerTotals.debit) : "-", customerLedgerTotals.credit > 0 ? formatPKR(customerLedgerTotals.credit) : "-", customerLedgerTotals.wht > 0 ? formatPKR(customerLedgerTotals.wht) : "-", formatPKR(customerLedgerTotals.balance)]], 
      footStyles: { fillColor: [241, 245, 249], textColor: 0, fontStyle: 'bold' }, 
      styles: { fontSize: 8 } 
    });
    doc.save(`Ledger_${selectedCustomer}_${new Date().toISOString().split('T')[0]}.pdf`);
  };
  
  const exportLoanLedgerPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text("SABF Chemicals", 14, 15);
    doc.setFontSize(12); doc.text("General Ledger: Loan Statement", 14, 22);
    doc.text(`Account: Company Loan Account`, 14, 30); doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 37);
    const rows = loanLedgerData.map(item => [formatDateShort(item.date), item.description, item.debit > 0 ? formatPKR(item.debit) : "-", item.credit > 0 ? formatPKR(item.credit) : "-", formatPKR(item.balance)]);
    autoTable(doc, { startY: 45, head: [['Date', 'Description', 'Debit (Loan)', 'Credit (Paid)', 'Balance']], body: rows, theme: 'grid', headStyles: { fillColor: [38, 57, 115], textColor: 255 }, foot: [['', 'Closing Balance Summary', loanLedgerTotals.debit > 0 ? formatPKR(loanLedgerTotals.debit) : "-", loanLedgerTotals.credit > 0 ? formatPKR(loanLedgerTotals.credit) : "-", formatPKR(loanLedgerTotals.balance)]], footStyles: { fillColor: [241, 245, 249], textColor: 0, fontStyle: 'bold' }, styles: { fontSize: 8 } });
    doc.save(`Loan_Ledger_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportIndentingLedgerPDF = () => {
    if (!selectedIndentingVendor) return;
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text("SABF Chemicals", 14, 15);
    doc.setFontSize(12); doc.text("General Ledger: Indenting Commission Statement", 14, 22);
    doc.text(`Vendor: ${selectedIndentingVendor}`, 14, 30); doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 37);
    const rows = indentingLedgerData.map(item => [formatDateShort(item.date), item.ref, item.customer, item.product, item.debit > 0 ? formatPKR(item.debit) : "-", item.credit > 0 ? formatPKR(item.credit) : "-", formatPKR(item.balance)]);
    autoTable(doc, { startY: 45, head: [['Date', 'Ref #', 'Customer', 'Product', 'Debit', 'Credit', 'Balance']], body: rows, theme: 'grid', headStyles: { fillColor: [38, 57, 115], textColor: 255 }, foot: [['', '', '', 'Closing Balance Summary', indentingLedgerTotals.debit > 0 ? formatPKR(indentingLedgerTotals.debit) : "-", indentingLedgerTotals.credit > 0 ? formatPKR(indentingLedgerTotals.credit) : "-", formatPKR(indentingLedgerTotals.balance)]], footStyles: { fillColor: [241, 245, 249], textColor: 0, fontStyle: 'bold' }, styles: { fontSize: 8 } });
    doc.save(`Indenting_Ledger_${selectedIndentingVendor}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const currentVendorPayments = useMemo(() => { return supplierPayments.filter(p => p.vendorName === selectedVendor).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()); }, [supplierPayments, selectedVendor]);
  const currentIndentingVendorPayments = useMemo(() => { return indentingPayments.filter(p => p.vendorName === selectedIndentingVendor).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()); }, [indentingPayments, selectedIndentingVendor]);
  const currentCustomerPayments = useMemo(() => { 
    const individual = (sales || []).filter(s => s.customerName === selectedCustomer && s.isPaid).map(s => ({ ...s, type: 'individual' as const }));
    const bulk = (customerPayments || []).filter(p => p.customerName === selectedCustomer).map(p => ({ ...p, type: 'bulk' as const }));
    const combined = [...individual, ...bulk];
    combined.sort((a, b) => {
      const dateA = a.type === 'individual' ? a.paidDate! : a.date;
      const dateB = b.type === 'individual' ? b.paidDate! : b.date;
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    });
    return combined;
  }, [sales, customerPayments, selectedCustomer]);

  return (
    <div className="space-y-6">
      <Card className="border-none shadow-xl bg-slate-900 text-white rounded-[2.5rem] overflow-hidden">
        <CardContent className="p-8 flex flex-col items-center text-center relative">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-primary/20 to-transparent pointer-events-none" />
          <div className="p-4 rounded-[2rem] bg-accent/20 mb-4 relative z-10">
            <TrendingUp className="h-8 w-8 text-accent" />
          </div>
          <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mb-2 relative z-10">Net Profit (All Time)</p>
          <h4 className="text-4xl font-black leading-none text-white tracking-tighter relative z-10">
            {formatPKR(totalNetProfit)}
          </h4>
          <div className="mt-4 flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 relative z-10">
            <div className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
            <p className="text-[8px] font-bold text-white/30 uppercase tracking-widest">Cumulative Business Performance</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <Card className="border-none shadow-lg bg-red-50 text-red-900 rounded-[2rem] overflow-hidden">
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="p-2.5 rounded-2xl bg-red-100 mb-3"><Wallet className="h-5 w-5 text-red-600" /></div>
            <p className="text-[9px] font-black text-red-400 uppercase tracking-widest mb-1">Total Payable</p>
            <h4 className="text-sm font-black leading-none">{formatPKR(totalPayable)}</h4>
            <p className="text-[7px] font-bold text-red-300 uppercase mt-2 tracking-tighter">Supplier Debt</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-blue-50 text-blue-900 rounded-[2rem] overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-200 transition-all active:scale-[0.98]" onClick={() => setDrillDown("ledger")}>
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="p-2.5 rounded-2xl bg-blue-100 mb-3"><BookOpen className="h-5 w-5 text-blue-600" /></div>
            <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest mb-1">Supplier Ledger</p>
            <h4 className="text-sm font-black text-blue-900 leading-none">Statements</h4>
            <p className="text-[7px] font-bold text-blue-300 uppercase mt-2 tracking-tighter">Payments & Debts</p>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="border-none shadow-lg bg-emerald-50 text-emerald-900 rounded-[2rem] overflow-hidden cursor-pointer hover:ring-2 hover:ring-emerald-200 transition-all active:scale-[0.98] flex-1" onClick={() => setDrillDown("receivable")}>
            <CardContent className="p-4 flex flex-col items-center text-center justify-center h-full">
              <div className="p-2 rounded-2xl bg-emerald-100 mb-2"><Plus className="h-4 w-4 text-emerald-600" /></div>
              <p className="text-[8px] font-black text-emerald-400 uppercase tracking-widest mb-1">Add Payment</p>
              <h4 className="text-xs font-black leading-none text-emerald-900">{formatPKR(totalReceivable)}</h4>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg bg-emerald-50 text-emerald-900 rounded-[2rem] overflow-hidden cursor-pointer hover:ring-2 hover:ring-emerald-200 transition-all active:scale-[0.98] flex-1" onClick={() => setDrillDown("aging")}>
            <CardContent className="p-4 flex flex-col items-center text-center justify-center h-full">
              <div className="p-2 rounded-2xl bg-emerald-100 mb-2"><TrendingUp className="h-4 w-4 text-emerald-600" /></div>
              <p className="text-[8px] font-black text-emerald-400 uppercase tracking-widest mb-1">Payable History</p>
              <h4 className="text-xs font-black leading-none text-emerald-900">Aging Report</h4>
            </CardContent>
          </Card>
        </div>

        <Card className="border-none shadow-lg bg-indigo-50 text-indigo-900 rounded-[2rem] overflow-hidden cursor-pointer hover:ring-2 hover:ring-indigo-200 transition-all active:scale-[0.98]" onClick={() => setDrillDown("customerLedger")}>
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="p-2.5 rounded-2xl bg-indigo-100 mb-3"><BookOpen className="h-5 w-5 text-indigo-600" /></div>
            <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">Customer Ledger</p>
            <h4 className="text-sm font-black text-indigo-900 leading-none">Statements</h4>
            <p className="text-[7px] font-bold text-indigo-300 uppercase mt-2 tracking-tighter">Tracking Collections</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-teal-50 text-teal-900 rounded-[2rem] overflow-hidden cursor-pointer hover:ring-2 hover:ring-teal-200 transition-all active:scale-[0.98]" onClick={() => setDrillDown("assets")}>
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="p-2.5 rounded-2xl bg-teal-100 mb-3"><Briefcase className="h-5 w-5 text-teal-600" /></div>
            <p className="text-[9px] font-black text-teal-400 uppercase tracking-widest mb-1">Assets Capital</p>
            <h4 className="text-sm font-black text-teal-900 leading-none">{formatPKR(totalAssets)}</h4>
            <p className="text-[7px] font-bold text-teal-300 uppercase mt-2 tracking-tighter">{activeAssets.length} Active Holdings</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-orange-50 text-orange-900 rounded-[2rem] overflow-hidden cursor-pointer hover:ring-2 hover:ring-orange-200 transition-all active:scale-[0.98]" onClick={() => setDrillDown("loans")}>
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="p-2.5 rounded-2xl bg-orange-100 mb-3"><HandCoins className="h-5 w-5 text-orange-600" /></div>
            <p className="text-[9px] font-black text-orange-400 uppercase tracking-widest mb-1">Loans Payable</p>
            <h4 className="text-sm font-black leading-none text-orange-900">{formatPKR(totalLoans)}</h4>
            <p className="text-[7px] font-bold text-orange-300 uppercase mt-2 tracking-tighter">{loans.length} Recorded Loans</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-cyan-50 text-cyan-900 rounded-[2rem] overflow-hidden cursor-pointer hover:ring-2 hover:ring-cyan-200 transition-all active:scale-[0.98]" onClick={() => setDrillDown("indentingLedger")}>
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="p-2.5 rounded-2xl bg-cyan-100 mb-3"><Ship className="h-5 w-5 text-cyan-600" /></div>
            <p className="text-[9px] font-black text-cyan-400 uppercase tracking-widest mb-1">Indenting Ledger</p>
            <h4 className="text-sm font-black text-cyan-900 leading-none">{formatPKR(totalIndentingReceivable)}</h4>
            <p className="text-[7px] font-bold text-cyan-300 uppercase mt-2 tracking-tighter">Pending Commission</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-violet-50 text-violet-900 rounded-[2rem] overflow-hidden">
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="p-2.5 rounded-2xl bg-violet-100 mb-3"><Boxes className="h-5 w-5 text-violet-600" /></div>
            <p className="text-[9px] font-black text-violet-400 uppercase tracking-widest mb-1">Total Stock Valuation</p>
            <h4 className="text-sm font-black text-violet-900 leading-none">{formatPKR(totalStockValuation)}</h4>
            <p className="text-[7px] font-bold text-violet-300 uppercase mt-2 tracking-tighter">Combined Worth of All Products</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-pink-50 text-pink-900 rounded-[2rem] overflow-hidden cursor-pointer hover:ring-2 hover:ring-pink-200 transition-all active:scale-[0.98]" onClick={() => setDrillDown("charity")}>
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="p-2.5 rounded-2xl bg-pink-100 mb-3"><HeartHandshake className="h-5 w-5 text-pink-600" /></div>
            <p className="text-[9px] font-black text-pink-400 uppercase tracking-widest mb-1">Charity Reserved (10% Profit)</p>
            <h4 className="text-xl font-black leading-none text-pink-900">{formatPKR(charityData.balance)}</h4>
            <p className="text-[7px] font-bold text-pink-300 uppercase mt-2 tracking-tighter">Accumulated Balance</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-slate-100 text-slate-900 rounded-[2rem] overflow-hidden">
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="p-2.5 rounded-2xl bg-slate-200 mb-3"><HandCoins className="h-5 w-5 text-slate-600" /></div>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">With-Holding Amount</p>
            <h4 className="text-xl font-black leading-none text-slate-900">{formatPKR(totalMonthlyWHT)}</h4>
            <p className="text-[7px] font-bold text-slate-300 uppercase mt-2 tracking-tighter">Current Month Total</p>
          </CardContent>
        </Card>
      </div>

      {/* Supplier Ledger Drill-down */}
      <Dialog open={drillDown === "ledger"} onOpenChange={(o) => { if(!o) { setDrillDown(null); setSelectedVendor(""); } }}>
        <DialogContent className="max-w-[95vw] sm:max-w-[1000px] rounded-[2.5rem] p-6 overflow-hidden border-none max-h-[90vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><BookOpen className="h-4 w-4" /> General Ledger: Supplier Statement</div>
              <div className="flex items-center gap-2">
                {selectedVendor && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => setShowEditPayments(true)} className="h-8 rounded-xl text-[10px] font-black gap-1.5 uppercase bg-white border-slate-200"><Pencil className="h-3 w-3" /> Edit Payments</Button>
                    <Button variant="outline" size="sm" onClick={exportSupplierLedgerPDF} className="h-8 rounded-xl text-[10px] font-black gap-1.5 uppercase bg-slate-50 border-none"><FileDown className="h-3 w-3" /> Export PDF</Button>
                  </>
                )}
              </div>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 flex-1 flex flex-col min-h-0">
            <div className="flex flex-col sm:flex-row gap-3 items-center">
              <Select onValueChange={setSelectedVendor} value={selectedVendor}>
                <SelectTrigger className="h-11 flex-1 rounded-2xl bg-slate-50 border-none px-4 text-[11px] font-bold">
                  <SelectValue placeholder="Select Vendor to View Ledger" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">{vendorList.map(v => (<SelectItem key={v} value={v} className="text-[11px]">{v}</SelectItem>))}</SelectContent>
              </Select>
              {selectedVendor && (<Button size="sm" onClick={() => setShowPaymentForm(true)} className="h-11 px-6 rounded-2xl bg-primary text-white text-[10px] font-black gap-1.5 uppercase shrink-0"><Plus className="h-3 w-3" /> Record Payment</Button>)}
            </div>
            {selectedVendor ? (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-auto border border-slate-200 rounded-2xl bg-white scrollbar-hide">
                  <Table className="min-w-[800px] border-collapse">
                    <TableHeader className="bg-slate-100 border-b border-slate-200 sticky top-0 z-10">
                      <TableRow className="h-10">
                        <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Date</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">DC Number</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Product Description</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600 border-r border-slate-200">Debit</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600 border-r border-slate-200">Credit</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600">Balance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ledgerData.map((item, idx) => (
                        <TableRow key={idx} className="h-9 text-[10px] border-b border-slate-100 hover:bg-slate-50/50">
                          <TableCell className="px-4 text-slate-500 border-r border-slate-100">{formatDateShort(item.date)}</TableCell>
                          <TableCell className="px-4 font-bold text-slate-700 border-r border-slate-100">{item.ref}</TableCell>
                          <TableCell className="px-4 truncate max-w-[200px] border-r border-slate-100">{item.product}</TableCell>
                          <TableCell className="px-4 text-right font-mono font-bold text-slate-700 border-r border-slate-100">{item.debit > 0 ? formatPKR(item.debit) : "-"}</TableCell>
                          <TableCell className="px-4 text-right font-mono font-bold text-slate-700 border-r border-slate-100">{item.credit > 0 ? formatPKR(item.credit) : "-"}</TableCell>
                          <TableCell className="px-4 text-right font-mono font-black text-primary bg-slate-50/30">{formatPKR(item.balance)}</TableCell>
                        </TableRow>
                      ))}
                      {ledgerData.length === 0 && (
                        <TableRow><TableCell colSpan={6} className="text-center py-20 text-[10px] text-slate-400 font-bold uppercase">No transactions recorded for this vendor.</TableCell></TableRow>
                      )}
                    </TableBody>
                    <TableFooter className="bg-slate-50 sticky bottom-0 z-10">
                      <TableRow className="border-t-2 border-slate-200">
                        <TableCell colSpan={3} className="text-[10px] font-black uppercase text-slate-500 tracking-widest px-4 py-3">Closing Balance Summary</TableCell>
                        <TableCell className="text-right font-mono text-[11px] font-black text-slate-700 border-r border-slate-200 px-4 whitespace-nowrap">{ledgerTotals.debit > 0 ? formatPKR(ledgerTotals.debit) : "-"}</TableCell>
                        <TableCell className="text-right font-mono text-[11px] font-black text-slate-700 border-r border-slate-200 px-4 whitespace-nowrap">{ledgerTotals.credit > 0 ? formatPKR(ledgerTotals.credit) : "-"}</TableCell>
                        <TableCell className="text-right font-mono text-[12px] font-black text-primary px-4 underline underline-offset-4 decoration-2 whitespace-nowrap">{formatPKR(ledgerTotals.balance)}</TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2 opacity-30 py-20">
                <BookOpen className="h-12 w-12 text-slate-300" />
                <p className="text-[11px] font-black uppercase text-slate-400 tracking-widest">Select a supplier to generate ledger statement</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Customer Ledger Drill-down */}
      <Dialog open={drillDown === "customerLedger"} onOpenChange={(o) => { if(!o) { setDrillDown(null); setSelectedCustomer(""); } }}>
        <DialogContent className="max-w-[95vw] sm:max-w-[1000px] rounded-[2.5rem] p-6 overflow-hidden border-none max-h-[90vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><BookOpen className="h-4 w-4" /> General Ledger: Customer Statement</div>
              <div className="flex items-center gap-2">
                {selectedCustomer && (
                  <>
                    <Button size="sm" onClick={() => setShowCustomerPaymentForm(true)} className="h-8 rounded-xl bg-primary text-white text-[10px] font-black gap-1.5 uppercase shrink-0"><Plus className="h-3 w-3" /> Bulk Payment</Button>
                    <Button variant="outline" size="sm" onClick={() => setShowEditCustomerPayments(true)} className="h-8 rounded-xl text-[10px] font-black gap-1.5 uppercase bg-white border-slate-200"><Pencil className="h-3 w-3" /> Edit Payments</Button>
                    <Button variant="outline" size="sm" onClick={exportCustomerLedgerPDF} className="h-8 rounded-xl text-[10px] font-black gap-1.5 uppercase bg-slate-50 border-none"><FileDown className="h-3 w-3" /> Export PDF</Button>
                  </>
                )}
              </div>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 flex-1 flex flex-col min-h-0">
            <Select onValueChange={setSelectedCustomer} value={selectedCustomer}>
              <SelectTrigger className="h-11 rounded-2xl bg-slate-50 border-none px-4 text-[11px] font-bold">
                <SelectValue placeholder="Select Customer to View Ledger" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl">{customerList.map(c => (<SelectItem key={c} value={c} className="text-[11px]">{c}</SelectItem>))}</SelectContent>
            </Select>
            {selectedCustomer ? (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-auto border border-slate-200 rounded-2xl bg-white scrollbar-hide">
                  <Table className="min-w-[800px] border-collapse">
                    <TableHeader className="bg-slate-100 border-b border-slate-200 sticky top-0 z-10">
                      <TableRow className="h-10">
                        <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Date</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Invoice Number</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Chemical Sold</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600 border-r border-slate-200">Debit</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600 border-r border-slate-200">Credit</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600 border-r border-slate-200">With-holding</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600">Balance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customerLedgerData.map((item, idx) => (
                        <TableRow key={idx} className="h-9 text-[10px] border-b border-slate-100 hover:bg-slate-50/50">
                          <TableCell className="px-4 text-slate-500 border-r border-slate-100">{formatDateShort(item.date)}</TableCell>
                          <TableCell className="px-4 font-bold text-slate-700 border-r border-slate-100">{item.ref}</TableCell>
                          <TableCell className="px-4 truncate max-w-[200px] border-r border-slate-100">{item.product}</TableCell>
                          <TableCell className="px-4 text-right font-mono font-bold text-slate-700 border-r border-slate-100">{item.debit > 0 ? formatPKR(item.debit) : "-"}</TableCell>
                          <TableCell className="px-4 text-right font-mono font-bold text-slate-700 border-r border-slate-100">
                            <div className="flex items-center justify-end gap-2">
                              {item.isLoss ? "Rs. 0" : (item.credit > 0 ? formatPKR(item.credit) : "-")}
                              {item.type === 'payment' && (
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  onClick={() => {
                                    setMarkingPaidId(item.id);
                                    setReceivedAmount(item.credit);
                                    setReceivedDate(item.date);
                                  }}
                                  className="h-6 w-6 text-slate-300 hover:text-primary"
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="px-4 text-right font-mono font-bold text-slate-700 border-r border-slate-100">{item.whtAmount > 0 ? formatPKR(item.whtAmount) : "-"}</TableCell>
                          <TableCell className="px-4 text-right font-mono font-black text-primary bg-slate-50/30">{formatPKR(item.balance)}</TableCell>
                        </TableRow>
                      ))}
                      {customerLedgerData.length === 0 && (
                        <TableRow><TableCell colSpan={6} className="text-center py-20 text-[10px] text-slate-400 font-bold uppercase">No records for this customer.</TableCell></TableRow>
                      )}
                    </TableBody>
                    <TableFooter className="bg-slate-50 sticky bottom-0 z-10">
                      <TableRow className="border-t-2 border-slate-200">
                        <TableCell colSpan={3} className="text-[10px] font-black uppercase text-slate-500 tracking-widest px-4 py-3">Closing Balance Summary</TableCell>
                        <TableCell className="text-right font-mono text-[11px] font-black text-slate-700 border-r border-slate-200 px-4 whitespace-nowrap">{customerLedgerTotals.debit > 0 ? formatPKR(customerLedgerTotals.debit) : "-"}</TableCell>
                        <TableCell className="text-right font-mono text-[11px] font-black text-slate-700 border-r border-slate-200 px-4 whitespace-nowrap">{customerLedgerTotals.credit > 0 ? formatPKR(customerLedgerTotals.credit) : "-"}</TableCell>
                        <TableCell className="text-right font-mono text-[11px] font-black text-slate-700 border-r border-slate-200 px-4 whitespace-nowrap">{customerLedgerTotals.wht > 0 ? formatPKR(customerLedgerTotals.wht) : "-"}</TableCell>
                        <TableCell className="text-right font-mono text-[12px] font-black text-primary px-4 underline underline-offset-4 decoration-2 whitespace-nowrap">{formatPKR(customerLedgerTotals.balance)}</TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2 opacity-30 py-20">
                <BookOpen className="h-12 w-12 text-slate-300" />
                <p className="text-[11px] font-black uppercase text-slate-400 tracking-widest">Select a customer to generate ledger statement</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Indenting Ledger Drill-down */}
      <Dialog open={drillDown === "indentingLedger"} onOpenChange={(o) => { if(!o) { setDrillDown(null); setSelectedIndentingVendor(""); } }}>
        <DialogContent className="max-w-[95vw] sm:max-w-[1000px] rounded-[2.5rem] p-6 overflow-hidden border-none max-h-[90vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><Ship className="h-4 w-4" /> General Ledger: Indenting Commission</div>
              <div className="flex items-center gap-2">
                {selectedIndentingVendor && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => setShowEditIndentingPayments(true)} className="h-8 rounded-xl text-[10px] font-black gap-1.5 uppercase bg-white border-slate-200"><Pencil className="h-3 w-3" /> Edit Payments</Button>
                    <Button variant="outline" size="sm" onClick={exportIndentingLedgerPDF} className="h-8 rounded-xl text-[10px] font-black gap-1.5 uppercase bg-slate-50 border-none"><FileDown className="h-3 w-3" /> Export PDF</Button>
                  </>
                )}
              </div>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 flex-1 flex flex-col min-h-0">
            <div className="flex flex-col sm:flex-row gap-3 items-center">
              <Select onValueChange={setSelectedIndentingVendor} value={selectedIndentingVendor}>
                <SelectTrigger className="h-11 flex-1 rounded-2xl bg-slate-50 border-none px-4 text-[11px] font-bold">
                  <SelectValue placeholder="Select Vendor to View Indenting Ledger" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">{vendorList.map(v => (<SelectItem key={v} value={v} className="text-[11px]">{v}</SelectItem>))}</SelectContent>
              </Select>
              {selectedIndentingVendor && (<Button size="sm" onClick={() => setShowIndentingPaymentForm(true)} className="h-11 px-6 rounded-2xl bg-primary text-white text-[10px] font-black gap-1.5 uppercase shrink-0"><Plus className="h-3 w-3" /> Record Payment</Button>)}
            </div>
            {selectedIndentingVendor ? (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-auto border border-slate-200 rounded-2xl bg-white scrollbar-hide">
                  <Table className="min-w-[900px] border-collapse">
                    <TableHeader className="bg-slate-100 border-b border-slate-200 sticky top-0 z-10">
                      <TableRow className="h-10">
                        <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Date</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Ref #</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Customer</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Product</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600 border-r border-slate-200">Debit</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600 border-r border-slate-200">Credit</TableHead>
                        <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600">Balance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {indentingLedgerData.map((item, idx) => (
                        <TableRow key={idx} className="h-9 text-[10px] border-b border-slate-100 hover:bg-slate-50/50">
                          <TableCell className="px-4 text-slate-500 border-r border-slate-100">{formatDateShort(item.date)}</TableCell>
                          <TableCell className="px-4 font-bold text-slate-700 border-r border-slate-100">{item.ref}</TableCell>
                          <TableCell className="px-4 font-bold text-slate-700 border-r border-slate-100">{item.customer}</TableCell>
                          <TableCell className="px-4 truncate max-w-[150px] border-r border-slate-100">{item.product}</TableCell>
                          <TableCell className="px-4 text-right font-mono font-bold text-slate-700 border-r border-slate-100">{item.debit > 0 ? formatPKR(item.debit) : "-"}</TableCell>
                          <TableCell className="px-4 text-right font-mono font-bold text-slate-700 border-r border-slate-100">
                            <div className="flex items-center justify-end gap-2">
                              {item.credit > 0 ? formatPKR(item.credit) : "-"}
                              {item.type === 'indent' && (
                                <Checkbox 
                                  checked={indenting.find(i => i.id === item.id)?.isPaid}
                                  onCheckedChange={() => onToggleIndentingPayment(item.id)}
                                  className="h-4 w-4"
                                />
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="px-4 text-right font-mono font-black text-primary bg-slate-50/30">{formatPKR(item.balance)}</TableCell>
                        </TableRow>
                      ))}
                      {indentingLedgerData.length === 0 && (
                        <TableRow><TableCell colSpan={7} className="text-center py-20 text-[10px] text-slate-400 font-bold uppercase">No indenting transactions recorded for this vendor.</TableCell></TableRow>
                      )}
                    </TableBody>
                    <TableFooter className="bg-slate-50 sticky bottom-0 z-10">
                      <TableRow className="border-t-2 border-slate-200">
                        <TableCell colSpan={4} className="text-[10px] font-black uppercase text-slate-500 tracking-widest px-4 py-3">Closing Balance Summary</TableCell>
                        <TableCell className="text-right font-mono text-[11px] font-black text-slate-700 border-r border-slate-200 px-4 whitespace-nowrap">{indentingLedgerTotals.debit > 0 ? formatPKR(indentingLedgerTotals.debit) : "-"}</TableCell>
                        <TableCell className="text-right font-mono text-[11px] font-black text-slate-700 border-r border-slate-200 px-4 whitespace-nowrap">{indentingLedgerTotals.credit > 0 ? formatPKR(indentingLedgerTotals.credit) : "-"}</TableCell>
                        <TableCell className="text-right font-mono text-[12px] font-black text-primary px-4 underline underline-offset-4 decoration-2 whitespace-nowrap">{formatPKR(indentingLedgerTotals.balance)}</TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2 opacity-30 py-20">
                <Ship className="h-12 w-12 text-slate-300" />
                <p className="text-[11px] font-black uppercase text-slate-400 tracking-widest">Select a supplier to generate indenting ledger statement</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Recorded Loans Drill-down */}
      <Dialog open={drillDown === "loans"} onOpenChange={(open) => !open && setDrillDown(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[1000px] rounded-[2.5rem] p-6 overflow-hidden border-none max-h-[90vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><BookOpen className="h-4 w-4" /> General Ledger: Loan Statement</div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowEditLoanPayments(true)} className="h-8 rounded-xl text-[10px] font-black gap-1.5 uppercase bg-white border-slate-200"><Pencil className="h-3 w-3" /> Edit Repayments</Button>
                <Button variant="outline" size="sm" onClick={exportLoanLedgerPDF} className="h-8 rounded-xl text-[10px] font-black gap-1.5 uppercase bg-slate-50 border-none"><FileDown className="h-3 w-3" /> Export PDF</Button>
              </div>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 flex-1 flex flex-col min-h-0">
            <div className="flex flex-col sm:flex-row gap-3 items-center">
              <div className="h-11 flex-1 rounded-2xl bg-slate-50 border-none px-4 flex items-center text-[11px] font-bold text-slate-700">
                Company Loan Account
              </div>
              <Button size="sm" onClick={() => setShowLoanPaymentForm(true)} className="h-11 px-6 rounded-2xl bg-primary text-white text-[10px] font-black gap-1.5 uppercase shrink-0"><Plus className="h-3 w-3" /> Record Repayment</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-orange-50/50 p-3 rounded-2xl text-center border border-orange-100/50">
                <p className="text-[8px] font-black text-orange-400 uppercase mb-0.5">Total Loans Taken</p>
                <h3 className="text-sm font-black text-orange-900">{formatPKR(loanLedgerTotals.debit)}</h3>
              </div>
              <div className="bg-emerald-50/50 p-3 rounded-2xl text-center border border-emerald-100/50">
                <p className="text-[8px] font-black text-emerald-400 uppercase mb-0.5">Total Paid Back</p>
                <h3 className="text-sm font-black text-emerald-900">{formatPKR(loanLedgerTotals.credit)}</h3>
              </div>
              <div className="bg-primary/5 p-3 rounded-2xl text-center border border-primary/10">
                <p className="text-[8px] font-black text-primary/60 uppercase mb-0.5">Remaining Balance</p>
                <h3 className="text-sm font-black text-primary">{formatPKR(loanLedgerTotals.balance)}</h3>
              </div>
            </div>

            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-auto border border-slate-200 rounded-2xl bg-white scrollbar-hide">
                <Table className="min-w-[800px] border-collapse">
                  <TableHeader className="bg-slate-100 border-b border-slate-200 sticky top-0 z-10">
                    <TableRow className="h-10">
                      <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Date</TableHead>
                      <TableHead className="text-[9px] font-black uppercase px-4 text-slate-600 border-r border-slate-200">Description</TableHead>
                      <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600 border-r border-slate-200">Debit (Loan)</TableHead>
                      <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600 border-r border-slate-200">Credit (Paid)</TableHead>
                      <TableHead className="text-[9px] font-black uppercase px-4 text-right text-slate-600">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loanLedgerData.map((item, idx) => (
                      <TableRow key={idx} className="h-9 text-[10px] border-b border-slate-100 hover:bg-slate-50/50">
                        <TableCell className="px-4 text-slate-500 border-r border-slate-100">{formatDateShort(item.date)}</TableCell>
                        <TableCell className="px-4 font-bold text-slate-700 border-r border-slate-100">{item.description}</TableCell>
                        <TableCell className="px-4 text-right font-mono font-bold text-orange-600 border-r border-slate-100">{item.debit > 0 ? formatPKR(item.debit) : "-"}</TableCell>
                        <TableCell className="px-4 text-right font-mono font-bold text-emerald-600 border-r border-slate-100">{item.credit > 0 ? formatPKR(item.credit) : "-"}</TableCell>
                        <TableCell className="px-4 text-right font-mono font-black text-primary bg-slate-50/30">{formatPKR(item.balance)}</TableCell>
                      </TableRow>
                    ))}
                    {loanLedgerData.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center py-20 text-[10px] text-slate-400 font-bold uppercase">No loan transactions recorded.</TableCell></TableRow>
                    )}
                  </TableBody>
                  <TableFooter className="bg-slate-50 sticky bottom-0 z-10">
                    <TableRow className="border-t-2 border-slate-200">
                      <TableCell colSpan={2} className="text-[10px] font-black uppercase text-slate-500 tracking-widest px-4 py-3">Closing Balance Summary</TableCell>
                      <TableCell className="text-right font-mono text-[11px] font-black text-orange-600 border-r border-slate-200 px-4 whitespace-nowrap">{loanLedgerTotals.debit > 0 ? formatPKR(loanLedgerTotals.debit) : "-"}</TableCell>
                      <TableCell className="text-right font-mono text-[11px] font-black text-emerald-600 border-r border-slate-200 px-4 whitespace-nowrap">{loanLedgerTotals.credit > 0 ? formatPKR(loanLedgerTotals.credit) : "-"}</TableCell>
                      <TableCell className="text-right font-mono text-[12px] font-black text-primary px-4 underline underline-offset-4 decoration-2 whitespace-nowrap">{formatPKR(loanLedgerTotals.balance)}</TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Assets Drill-down */}
      <Dialog open={drillDown === "assets"} onOpenChange={(open) => !open && setDrillDown(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[700px] rounded-[2.5rem] p-6 overflow-hidden border-none max-h-[80vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2">
              <Briefcase className="h-4 w-4" /> Company Assets
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto scrollbar-hide">
            <div className="rounded-2xl border border-slate-100 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-9">
                    <TableHead className="text-[8px] font-black uppercase px-3">Date</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3">Asset Type</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right">Value</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center">Status</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right">P&L</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assets.map((asset) => (
                    <TableRow key={asset.id} className={cn("h-12 text-[9px]", asset.isRedeemed && "bg-slate-50/50 opacity-70")}>
                      <TableCell className="px-3 text-slate-500">{formatDateShort(asset.date)}</TableCell>
                      <TableCell className="px-3 font-bold text-primary">{asset.type}</TableCell>
                      <TableCell className="px-3 text-right font-mono font-black">{formatPKR(asset.amount)}</TableCell>
                      <TableCell className="px-3 text-center">
                        <Badge variant={asset.isRedeemed ? "secondary" : "outline"} className="text-[7px] font-black uppercase">
                          {asset.isRedeemed ? "Redeemed" : "Active"}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-3 text-right font-mono font-bold">
                        {asset.isRedeemed ? (
                          <span className={asset.isProfit ? "text-accent" : "text-destructive"}>
                            {asset.isProfit ? "+" : "-"}{formatPKR(Math.abs(asset.gainLoss || 0))}
                          </span>
                        ) : "-"}
                      </TableCell>
                      <TableCell className="px-3 text-center">
                        {!asset.isRedeemed && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleStartRedeem(asset)}
                            className="h-7 text-[8px] font-black uppercase text-accent hover:bg-accent/10"
                          >
                            Redeem
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {assets.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10 text-[10px] text-slate-400 font-bold uppercase">No assets found</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={drillDown === "receivable"} onOpenChange={(open) => !open && setDrillDown(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[1000px] rounded-[2.5rem] p-6 overflow-hidden border-none max-h-[90vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2">
              <Landmark className="h-4 w-4" /> Outstanding Receivables
            </DialogTitle>
          </DialogHeader>
          <div className="bg-slate-50 p-4 rounded-3xl mb-4 flex justify-between items-center">
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Total Pending Collection</p>
              <h3 className="text-xl font-black text-primary">{formatPKR(totalReceivable)}</h3>
            </div>
            <Select onValueChange={setReceivableCustomerFilter} value={receivableCustomerFilter}>
              <SelectTrigger className="h-10 w-48 rounded-xl bg-white border-none px-4 text-[10px] font-black uppercase">
                <SelectValue placeholder="Filter by Buyer" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="all" className="text-[10px] font-black uppercase">All Customers</SelectItem>
                {customerList.map(c => (<SelectItem key={c} value={c} className="text-[10px] font-bold">{c}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1 overflow-auto border border-slate-100 rounded-2xl bg-white scrollbar-hide">
            <Table className="min-w-[900px]">
              <TableHeader className="bg-slate-50 sticky top-0 z-10">
                <TableRow className="h-10 border-none">
                  <TableHead className="text-[10px] font-medium px-4 uppercase tracking-tighter"><SortButton columnKey="date" label="Date" /></TableHead>
                  <TableHead className="text-[10px] font-medium px-4 uppercase tracking-tighter">Invoice #</TableHead>
                  <TableHead className="text-[10px] font-medium px-4 uppercase tracking-tighter"><SortButton columnKey="customer" label="Buyer" /></TableHead>
                  <TableHead className="text-[10px] font-medium px-4 uppercase tracking-tighter">Chemical</TableHead>
                  <TableHead className="text-[10px] font-medium px-4 text-center uppercase tracking-tighter">Qty</TableHead>
                  <TableHead className="text-[10px] font-medium px-4 text-right uppercase tracking-tighter">Sale/Unit</TableHead>
                  <TableHead className="text-[10px] font-medium px-4 text-right uppercase tracking-tighter">Sale (Excl.)</TableHead>
                  <TableHead className="text-[10px] font-medium px-4 text-right uppercase tracking-tighter"><SortButton columnKey="amount" label="Receivable (Final)" /></TableHead>
                  <TableHead className="text-[10px] font-medium px-4 text-center uppercase tracking-tighter">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedUnpaidSales.map((sale) => {
                  const q = Number(sale.quantity || 0);
                  const spu = Number(sale.salePricePerUnit || 0);
                  const isNonGst = sale.isNonGst || false;
                  const totalSale = isNonGst ? (q * spu) : (q * spu * 1.18);
                  const receivable = totalSale;
                  
                  return (
                    <TableRow key={sale.id} className="h-11 border-b border-slate-50 hover:bg-slate-50/50">
                      <TableCell className="px-4 text-[10px] font-medium text-slate-500">{formatDateShort(sale.date)}</TableCell>
                      <TableCell className="px-4 text-[10px] font-medium text-primary">{sale.invoiceNumber || "-"}</TableCell>
                      <TableCell className="px-4 text-[10px] font-medium truncate max-w-[120px]">{sale.customerName}</TableCell>
                      <TableCell className="px-4 text-[10px] font-medium truncate max-w-[120px] text-slate-500">{sale.productName}</TableCell>
                      <TableCell className="px-4 text-[10px] font-medium text-center text-primary">{sale.quantity}</TableCell>
                      <TableCell className="px-4 text-[10px] font-medium text-right text-slate-400">{formatPKR(sale.salePricePerUnit)}</TableCell>
                      <TableCell className="px-4 text-[10px] font-medium text-right text-slate-400">{formatPKR(totalSale)}</TableCell>
                      <TableCell className="px-4 text-[10px] font-medium text-right text-primary">{formatPKR(receivable)}</TableCell>
                      <TableCell className="px-4 text-center">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => setMarkingPaidId(sale.id)}
                          className="h-8 w-8 text-slate-300 hover:text-accent"
                        >
                          <CircleDashed className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {sortedUnpaidSales.length === 0 && (
                  <TableRow><TableCell colSpan={10} className="text-center py-20 text-[10px] text-slate-400 font-bold uppercase">No pending receivables found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Aging Report Drill-down */}
      <Dialog open={drillDown === "aging"} onOpenChange={(open) => !open && setDrillDown(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[1200px] rounded-[2.5rem] p-6 overflow-hidden border-none max-h-[90vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2">
              <TrendingUp className="h-4 w-4" /> Receivable Aging Report (Payable History)
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-auto border border-slate-100 rounded-2xl bg-white scrollbar-hide">
            <Table className="min-w-[1100px]">
              <TableHeader className="bg-[#8e4485] sticky top-0 z-10">
                <TableRow className="h-12 border-none">
                  <TableHead className="text-[10px] font-black text-white px-4 uppercase">Customer Name</TableHead>
                  <TableHead className="text-[10px] font-black text-white px-4 uppercase">Credit Type</TableHead>
                  <TableHead className="text-[10px] font-black text-white px-4 text-right uppercase">Balance</TableHead>
                  <TableHead className="text-[10px] font-black text-white px-4 text-right uppercase">0 - 30</TableHead>
                  <TableHead className="text-[10px] font-black text-white px-4 text-right uppercase">31 - 60</TableHead>
                  <TableHead className="text-[10px] font-black text-white px-4 text-right uppercase">61 - 90</TableHead>
                  <TableHead className="text-[10px] font-black text-white px-4 text-right uppercase">91 - 120</TableHead>
                  <TableHead className="text-[10px] font-black text-white px-4 text-right uppercase">121 - 150</TableHead>
                  <TableHead className="text-[10px] font-black text-white px-4 text-right uppercase">151 - 180</TableHead>
                  <TableHead className="text-[10px] font-black text-white px-4 text-right uppercase">181 & Above</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {agingData.map((row, idx) => (
                  <TableRow key={idx} className="h-11 border-b border-slate-50 hover:bg-slate-50/50">
                    <TableCell className="px-4 text-[10px] font-medium text-slate-700">{row.customer}</TableCell>
                    <TableCell className="px-4 text-[10px] font-medium text-slate-400">-</TableCell>
                    <TableCell className="px-4 text-right font-mono text-[10px] font-bold text-slate-700">{formatPKR(row.balance)}</TableCell>
                    <TableCell className="px-4 text-right font-mono text-[10px] text-slate-500">{row['0-30'] > 0 ? formatPKR(row['0-30']) : "0"}</TableCell>
                    <TableCell className="px-4 text-right font-mono text-[10px] text-slate-500">{row['31-60'] > 0 ? formatPKR(row['31-60']) : "0"}</TableCell>
                    <TableCell className="px-4 text-right font-mono text-[10px] text-slate-500">{row['61-90'] > 0 ? formatPKR(row['61-90']) : "0"}</TableCell>
                    <TableCell className="px-4 text-right font-mono text-[10px] text-slate-500">{row['91-120'] > 0 ? formatPKR(row['91-120']) : "0"}</TableCell>
                    <TableCell className="px-4 text-right font-mono text-[10px] text-slate-500">{row['121-150'] > 0 ? formatPKR(row['121-150']) : "0"}</TableCell>
                    <TableCell className="px-4 text-right font-mono text-[10px] text-slate-500">{row['151-180'] > 0 ? formatPKR(row['151-180']) : "0"}</TableCell>
                    <TableCell className="px-4 text-right font-mono text-[10px] text-slate-500">{row['181+'] > 0 ? formatPKR(row['181+']) : "0"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter className="bg-[#8e4485] text-white sticky bottom-0 z-10">
                <TableRow className="h-12 border-none">
                  <TableCell colSpan={2} className="px-4 text-[10px] font-black uppercase">Closing Balance :</TableCell>
                  <TableCell className="px-4 text-right font-mono text-[10px] font-black">{formatPKR(agingData.reduce((sum, r) => sum + r.balance, 0))}</TableCell>
                  <TableCell className="px-4 text-right font-mono text-[10px] font-black">{formatPKR(agingData.reduce((sum, r) => sum + r['0-30'], 0))}</TableCell>
                  <TableCell className="px-4 text-right font-mono text-[10px] font-black">{formatPKR(agingData.reduce((sum, r) => sum + r['31-60'], 0))}</TableCell>
                  <TableCell className="px-4 text-right font-mono text-[10px] font-black">{formatPKR(agingData.reduce((sum, r) => sum + r['61-90'], 0))}</TableCell>
                  <TableCell className="px-4 text-right font-mono text-[10px] font-black">{formatPKR(agingData.reduce((sum, r) => sum + r['91-120'], 0))}</TableCell>
                  <TableCell className="px-4 text-right font-mono text-[10px] font-black">{formatPKR(agingData.reduce((sum, r) => sum + r['121-150'], 0))}</TableCell>
                  <TableCell className="px-4 text-right font-mono text-[10px] font-black">{formatPKR(agingData.reduce((sum, r) => sum + r['151-180'], 0))}</TableCell>
                  <TableCell className="px-4 text-right font-mono text-[10px] font-black">{formatPKR(agingData.reduce((sum, r) => sum + r['181+'], 0))}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Charity Distribution Drill-down */}
      <Dialog open={drillDown === "charity"} onOpenChange={(open) => !open && setDrillDown(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[480px] rounded-[2.5rem] p-6 overflow-hidden border-none max-h-[80vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-pink-600 uppercase tracking-widest flex items-center gap-2">
              <HeartHandshake className="h-4 w-4" /> Charity Distribution
            </DialogTitle>
          </DialogHeader>
          <div className="bg-pink-50/50 p-4 rounded-3xl mb-4 text-center">
            <p className="text-[9px] font-black text-pink-400 uppercase mb-1">Current Balance</p>
            <h3 className="text-xl font-black text-pink-600">{formatPKR(charityData.balance)}</h3>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-hide">
            <div className="rounded-2xl border border-slate-100 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-9">
                    <TableHead className="text-[8px] font-black uppercase px-3">Date</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3">Bank</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right">Amount Paid</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {charityData.history.map((item) => (
                    <TableRow key={item.id} className="h-12 text-[9px]">
                      <TableCell className="px-3 text-slate-500">{formatDateShort(item.date)}</TableCell>
                      <TableCell className="px-3 font-bold text-primary">{item.bank}</TableCell>
                      <TableCell className="px-3 text-right font-mono font-black text-pink-600">{formatPKR(item.amount)}</TableCell>
                    </TableRow>
                  ))}
                  {charityData.history.length === 0 && (<TableRow><TableCell colSpan={3} className="text-center py-10 text-[10px] text-slate-400 font-bold uppercase">No charity payments recorded yet.</TableCell></TableRow>)}
                </TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Indenting Payments Dialog */}
      <Dialog open={showEditIndentingPayments} onOpenChange={setShowEditIndentingPayments}>
        <DialogContent className="max-w-[95vw] sm:max-w-[500px] rounded-[2.5rem] p-6 border-none shadow-2xl flex flex-col max-h-[80vh]">
          <DialogHeader><DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2"><Pencil className="h-4 w-4" /> Manage Indenting Payments: {selectedIndentingVendor}</DialogTitle></DialogHeader>
          <div className="flex-1 overflow-y-auto pr-2 -mr-2 mt-4 space-y-3 scrollbar-hide">
            {currentIndentingVendorPayments.map((p) => {
              const isEditing = editingPaymentId === p.id;
              return (
                <div key={p.id} className={cn("p-4 rounded-2xl border transition-all", isEditing ? "bg-white border-primary shadow-sm" : "bg-slate-50 border-slate-100")}>
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[8px] font-black uppercase text-slate-400">Date</label>
                          <Input type="date" defaultValue={p.date} id={`edit-ind-date-${p.id}`} className="h-9 rounded-xl border-none bg-slate-100 text-[11px]" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] font-black uppercase text-slate-400">Amount</label>
                          <Input type="number" defaultValue={p.amount} id={`edit-ind-amount-${p.id}`} className="h-9 rounded-xl border-none bg-slate-100 text-[11px] font-mono font-bold" />
                        </div>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditingPaymentId(null)} className="flex-1 h-9 rounded-xl text-[10px] font-black uppercase"><X className="h-3 w-3 mr-1" /> Cancel</Button>
                        <Button size="sm" onClick={() => {
                          const dateInput = document.getElementById(`edit-ind-date-${p.id}`) as HTMLInputElement;
                          const amountInput = document.getElementById(`edit-ind-amount-${p.id}`) as HTMLInputElement;
                          handleUpdateIndentingPayment(p.id, dateInput.value, Number(amountInput.value));
                        }} className="flex-1 h-9 rounded-xl bg-primary text-white text-[10px] font-black uppercase"><Save className="h-3 w-3 mr-1" /> Save Change</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <p className="text-[9px] font-black text-slate-400 uppercase">{formatDateShort(p.date)}</p>
                        <p className="text-[12px] font-black text-primary font-mono">{formatPKR(p.amount)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setEditingPaymentId(p.id)} className="h-8 w-8 text-slate-400 hover:text-primary"><Pencil className="h-3.5 w-3.5" /></Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button></AlertDialogTrigger>
                          <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl max-w-[300px]">
                            <AlertDialogHeader><AlertDialogTitle className="text-[10px] font-black uppercase tracking-widest text-primary text-center">Delete Payment Record?</AlertDialogTitle><AlertDialogDescription className="text-[9px] font-medium text-slate-500 text-center">This will increase your pending commission from this vendor. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter className="grid grid-cols-2 gap-2 mt-2">
                              <AlertDialogCancel className="h-8 rounded-lg text-[8px] font-black uppercase m-0">No, Keep</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDeleteIndentingPayment(p.id)} className="h-8 rounded-lg bg-destructive text-white text-[8px] font-black uppercase m-0">Yes, Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {currentIndentingVendorPayments.length === 0 && (
              <div className="py-10 text-center opacity-30">
                <FileDown className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">No payments recorded for this vendor.</p>
              </div>
            )}
          </div>
          <DialogFooter className="mt-6 pt-4 border-t border-slate-50"><Button variant="outline" onClick={() => setShowEditIndentingPayments(false)} className="w-full rounded-xl h-11 text-[10px] font-black uppercase tracking-widest">Close Manager</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Payments Dialog */}
      <Dialog open={showEditPayments} onOpenChange={setShowEditPayments}>
        <DialogContent className="max-w-[95vw] sm:max-w-[500px] rounded-[2.5rem] p-6 border-none shadow-2xl flex flex-col max-h-[80vh]">
          <DialogHeader><DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2"><Pencil className="h-4 w-4" /> Manage Payments: {selectedVendor}</DialogTitle></DialogHeader>
          <div className="flex-1 overflow-y-auto pr-2 -mr-2 mt-4 space-y-3 scrollbar-hide">
            {currentVendorPayments.map((p) => {
              const isEditing = editingPaymentId === p.id;
              return (
                <div key={p.id} className={cn("p-4 rounded-2xl border transition-all", isEditing ? "bg-white border-primary shadow-sm" : "bg-slate-50 border-slate-100")}>
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[8px] font-black uppercase text-slate-400">Date</label>
                          <Input type="date" defaultValue={p.date} id={`edit-date-${p.id}`} className="h-9 rounded-xl border-none bg-slate-100 text-[11px]" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] font-black uppercase text-slate-400">Amount</label>
                          <Input type="number" defaultValue={p.amount} id={`edit-amount-${p.id}`} className="h-9 rounded-xl border-none bg-slate-100 text-[11px] font-mono font-bold" />
                        </div>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditingPaymentId(null)} className="flex-1 h-9 rounded-xl text-[10px] font-black uppercase"><X className="h-3 w-3 mr-1" /> Cancel</Button>
                        <Button size="sm" onClick={() => {
                          const dateInput = document.getElementById(`edit-date-${p.id}`) as HTMLInputElement;
                          const amountInput = document.getElementById(`edit-amount-${p.id}`) as HTMLInputElement;
                          handleUpdatePayment(p.id, dateInput.value, Number(amountInput.value));
                        }} className="flex-1 h-9 rounded-xl bg-primary text-white text-[10px] font-black uppercase"><Save className="h-3 w-3 mr-1" /> Save Change</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <p className="text-[9px] font-black text-slate-400 uppercase">{formatDateShort(p.date)}</p>
                        <p className="text-[12px] font-black text-primary font-mono">{formatPKR(p.amount)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setEditingPaymentId(p.id)} className="h-8 w-8 text-slate-400 hover:text-primary"><Pencil className="h-3.5 w-3.5" /></Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button></AlertDialogTrigger>
                          <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl max-w-[300px]">
                            <AlertDialogHeader><AlertDialogTitle className="text-[10px] font-black uppercase tracking-widest text-primary text-center">Delete Payment Record?</AlertDialogTitle><AlertDialogDescription className="text-[9px] font-medium text-slate-500 text-center">This will increase your payable balance to this vendor. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter className="grid grid-cols-2 gap-2 mt-2">
                              <AlertDialogCancel className="h-8 rounded-lg text-[8px] font-black uppercase m-0">No, Keep</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDeleteSupplierPayment(p.id)} className="h-8 rounded-lg bg-destructive text-white text-[8px] font-black uppercase m-0">Yes, Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {currentVendorPayments.length === 0 && (
              <div className="py-10 text-center opacity-30">
                <FileDown className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">No payments recorded for this vendor.</p>
              </div>
            )}
          </div>
          <DialogFooter className="mt-6 pt-4 border-t border-slate-50"><Button variant="outline" onClick={() => setShowEditPayments(false)} className="w-full rounded-xl h-11 text-[10px] font-black uppercase tracking-widest">Close Manager</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Customer Payments Dialog */}
      <Dialog open={showEditCustomerPayments} onOpenChange={setShowEditCustomerPayments}>
        <DialogContent className="max-w-[95vw] sm:max-w-[500px] rounded-[2.5rem] p-6 border-none shadow-2xl flex flex-col max-h-[80vh]">
          <DialogHeader><DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2"><Pencil className="h-4 w-4" /> Manage Collections: {selectedCustomer}</DialogTitle></DialogHeader>
          <div className="flex-1 overflow-y-auto pr-2 -mr-2 mt-4 space-y-3 scrollbar-hide">
            {currentCustomerPayments.map((item) => {
              const isEditing = editingPaymentId === item.id;
              
              if (item.type === 'bulk') {
                const p = item as any;
                return (
                  <div key={p.id} className={cn("p-4 rounded-2xl border transition-all", isEditing ? "bg-white border-primary shadow-sm" : "bg-slate-50 border-slate-100")}>
                    {isEditing ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[8px] font-black uppercase text-slate-400">Date</label>
                            <Input type="date" defaultValue={p.date} id={`edit-cust-bulk-date-${p.id}`} className="h-9 rounded-xl border-none bg-slate-100 text-[11px]" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[8px] font-black uppercase text-slate-400">Amount</label>
                            <Input type="number" defaultValue={p.amount} id={`edit-cust-bulk-amount-${p.id}`} className="h-9 rounded-xl border-none bg-slate-100 text-[11px] font-mono font-bold" />
                          </div>
                        </div>
                        <div className="flex gap-2 pt-1">
                          <Button variant="ghost" size="sm" onClick={() => setEditingPaymentId(null)} className="flex-1 h-9 rounded-xl text-[10px] font-black uppercase"><X className="h-3 w-3 mr-1" /> Cancel</Button>
                          <Button size="sm" onClick={() => {
                            const dateInput = document.getElementById(`edit-cust-bulk-date-${p.id}`) as HTMLInputElement;
                            const amountInput = document.getElementById(`edit-cust-bulk-amount-${p.id}`) as HTMLInputElement;
                            handleUpdateCustomerBulkPayment(p.id, dateInput.value, Number(amountInput.value));
                          }} className="flex-1 h-9 rounded-xl bg-primary text-white text-[10px] font-black uppercase"><Save className="h-3 w-3 mr-1" /> Save Change</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <p className="text-[9px] font-black text-slate-400 uppercase">{formatDateShort(p.date)} (Bulk)</p>
                          <p className="text-[12px] font-black text-primary font-mono">{formatPKR(p.amount)}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setEditingPaymentId(p.id)} className="h-8 w-8 text-slate-400 hover:text-primary"><Pencil className="h-3.5 w-3.5" /></Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button></AlertDialogTrigger>
                            <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl max-w-[300px]">
                              <AlertDialogHeader><AlertDialogTitle className="text-[10px] font-black uppercase tracking-widest text-primary text-center">Delete Bulk Payment?</AlertDialogTitle><AlertDialogDescription className="text-[9px] font-medium text-slate-500 text-center">This will increase the customer's balance. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                              <AlertDialogFooter className="grid grid-cols-2 gap-2 mt-2">
                                <AlertDialogCancel className="h-8 rounded-lg text-[8px] font-black uppercase m-0">No, Keep</AlertDialogCancel>
                                <AlertDialogAction onClick={() => onDeleteCustomerPayment(p.id)} className="h-8 rounded-lg bg-destructive text-white text-[8px] font-black uppercase m-0">Yes, Delete</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              const s = item as any;
              const q = Number(s.quantity || 0);
              const spu = Number(s.salePricePerUnit || 0);
              const isNonGst = s.isNonGst || false;
              const totalSale = isNonGst ? (q * spu) : (q * spu * 1.18);
              const receivable = totalSale;
              const displayAmount = s.isLoss ? 0 : (s.amountReceived ?? receivable);
              
              return (
                <div key={s.id} className={cn("p-4 rounded-2xl border transition-all", isEditing ? "bg-white border-primary shadow-sm" : "bg-slate-50 border-slate-100")}>
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[8px] font-black uppercase text-slate-400">Received Date</label>
                          <Input type="date" defaultValue={s.paidDate} id={`edit-cust-date-${s.id}`} className="h-9 rounded-xl border-none bg-slate-100 text-[11px]" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] font-black uppercase text-slate-400">Amount Received</label>
                          <Input type="number" defaultValue={s.amountReceived ?? totalSale} id={`edit-cust-amount-${s.id}`} className="h-9 rounded-xl border-none bg-slate-100 text-[11px] font-mono font-bold" />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 py-1">
                        <Checkbox 
                          id={`edit-cust-loss-${s.id}`} 
                          checked={editingIsLoss}
                          onCheckedChange={(checked) => setEditingIsLoss(!!checked)}
                        />
                        <label htmlFor={`edit-cust-loss-${s.id}`} className="text-[10px] font-bold text-slate-600 uppercase">Mark as Loss</label>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditingPaymentId(null)} className="flex-1 h-9 rounded-xl text-[10px] font-black uppercase"><X className="h-3 w-3 mr-1" /> Cancel</Button>
                        <Button size="sm" onClick={() => {
                          const dateInput = document.getElementById(`edit-cust-date-${s.id}`) as HTMLInputElement;
                          const amountInput = document.getElementById(`edit-cust-amount-${s.id}`) as HTMLInputElement;
                          onToggleSalePayment(s.id, dateInput.value, editingIsLoss, Number(amountInput.value));
                          setEditingPaymentId(null);
                        }} className="flex-1 h-9 rounded-xl bg-primary text-white text-[10px] font-black uppercase"><Save className="h-3 w-3 mr-1" /> Save Change</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <p className="text-[9px] font-black text-slate-400 uppercase">{formatDateShort(s.paidDate!)}</p>
                        <p className="text-[12px] font-black text-primary font-mono">{s.isLoss ? "LOSS: Rs 0" : formatPKR(displayAmount)}</p>
                        <p className="text-[8px] text-slate-400 truncate max-w-[200px]">{s.productName} (Inv: {s.invoiceNumber})</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => {
                          setEditingPaymentId(s.id);
                          setEditingIsLoss(s.isLoss || false);
                        }} className="h-8 w-8 text-slate-400 hover:text-primary"><Pencil className="h-3.5 w-3.5" /></Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button></AlertDialogTrigger>
                          <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl max-w-[300px]">
                            <AlertDialogHeader><AlertDialogTitle className="text-[10px] font-black uppercase tracking-widest text-primary text-center">Delete Collection Record?</AlertDialogTitle><AlertDialogDescription className="text-[9px] font-medium text-slate-500 text-center">This will mark the sale as unpaid. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter className="grid grid-cols-2 gap-2 mt-2">
                              <AlertDialogCancel className="h-8 rounded-lg text-[8px] font-black uppercase m-0">No, Keep</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onToggleSalePayment(s.id)} className="h-8 rounded-lg bg-destructive text-white text-[8px] font-black uppercase m-0">Yes, Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {currentCustomerPayments.length === 0 && (
              <div className="py-10 text-center opacity-30">
                <FileDown className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">No collections recorded for this customer.</p>
              </div>
            )}
          </div>
          <DialogFooter className="mt-6 pt-4 border-t border-slate-50"><Button variant="outline" onClick={() => setShowEditCustomerPayments(false)} className="w-full rounded-xl h-11 text-[10px] font-black uppercase tracking-widest">Close Manager</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Record Customer Payment Dialog */}
      <Dialog open={showCustomerPaymentForm} onOpenChange={setShowCustomerPaymentForm}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6">
          <DialogHeader><DialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Record Customer Bulk Payment</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Payment Date</label>
              <Input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className="h-11 rounded-2xl bg-slate-50 border-none px-4 text-[11px]" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Amount Received (PKR)</label>
              <Input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(Number(e.target.value))} className="h-11 rounded-2xl bg-slate-50 border-none font-mono text-[12px] px-4" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="flex-1 rounded-xl text-[10px] font-black" onClick={() => setShowCustomerPaymentForm(false)}>Cancel</Button>
            <Button className="flex-1 rounded-xl bg-primary text-[10px] font-black" onClick={handleSaveCustomerPayment}>Save Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Indenting Payment Dialog */}
      <Dialog open={showIndentingPaymentForm} onOpenChange={setShowIndentingPaymentForm}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6">
          <DialogHeader><DialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Record Indenting Payment</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Payment Date</label>
              <Input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className="h-11 rounded-2xl bg-slate-50 border-none px-4 text-[11px]" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Amount Received (PKR)</label>
              <Input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(Number(e.target.value))} className="h-11 rounded-2xl bg-slate-50 border-none font-mono text-[12px] px-4" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="flex-1 rounded-xl text-[10px] font-black" onClick={() => setShowIndentingPaymentForm(false)}>Cancel</Button>
            <Button className="flex-1 rounded-xl bg-primary text-[10px] font-black" onClick={handleSaveIndentingPayment}>Save Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog open={showPaymentForm} onOpenChange={setShowPaymentForm}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6">
          <DialogHeader><DialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Record Supplier Payment</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Payment Date</label>
              <Input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className="h-11 rounded-2xl bg-slate-50 border-none px-4 text-[11px]" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Amount Paid (PKR)</label>
              <Input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(Number(e.target.value))} className="h-11 rounded-2xl bg-slate-50 border-none font-mono text-[12px] px-4" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="flex-1 rounded-xl text-[10px] font-black" onClick={() => setShowPaymentForm(false)}>Cancel</Button>
            <Button className="flex-1 rounded-xl bg-primary text-[10px] font-black" onClick={handleSavePayment}>Save Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receive Sale Payment Dialog */}
      <Dialog open={!!markingPaidId} onOpenChange={(o) => {
        if (!o) {
          setMarkingPaidId(null);
          setIsLoss(false);
        }
      }}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6">
          <DialogHeader><DialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Mark Sale as Paid</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Payment Received Date</label>
              <Input type="date" value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} className="h-11 rounded-2xl bg-slate-50 border-none px-4 text-[11px]" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Amount Received (PKR)</label>
              <Input 
                type="number" 
                value={receivedAmount || ""} 
                onChange={(e) => setReceivedAmount(Number(e.target.value))} 
                placeholder="Enter actual amount received"
                className="h-11 rounded-2xl bg-slate-50 border-none px-4 text-[11px]" 
              />
              {markingPaidId && (
                <p className="text-[9px] font-medium text-slate-400 px-1">
                  Total Sale: {formatPKR((() => {
                    const s = sales.find(x => x.id === markingPaidId);
                    if (!s) return 0;
                    const q = Number(s.quantity || 0);
                    const spu = Number(s.salePricePerUnit || 0);
                    return s.isNonGst ? (q * spu) : (q * spu * 1.18);
                  })())}
                </p>
              )}
            </div>
            <div className="flex items-center space-x-2 pt-2">
              <Checkbox 
                id="isLoss" 
                checked={isLoss} 
                onCheckedChange={(checked) => setIsLoss(checked as boolean)}
                className="border-destructive data-[state=checked]:bg-destructive data-[state=checked]:text-destructive-foreground rounded-full h-5 w-5"
              />
              <Label htmlFor="isLoss" className="text-[10px] font-bold uppercase text-destructive cursor-pointer">Record as Loss</Label>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="flex-1 rounded-xl text-[10px] font-black" onClick={() => {
              setMarkingPaidId(null);
              setIsLoss(false);
            }}>Cancel</Button>
            <Button className="flex-1 rounded-xl bg-accent text-primary text-[10px] font-black" onClick={handleMarkSalePaid}>Confirm Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Loan Repayment Dialog */}
      <Dialog open={showLoanPaymentForm} onOpenChange={setShowLoanPaymentForm}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6">
          <DialogHeader><DialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Record Loan Repayment</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Payment Date</label>
              <Input type="date" value={loanPaymentDate} onChange={(e) => setLoanPaymentDate(e.target.value)} className="h-11 rounded-2xl bg-slate-50 border-none px-4 text-[11px]" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Amount Paid (PKR)</label>
              <Input type="number" value={loanPaymentAmount} onChange={(e) => setLoanPaymentAmount(e.target.value)} className="h-11 rounded-2xl bg-slate-50 border-none font-mono text-[12px] px-4" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Description (Optional)</label>
              <Input placeholder="e.g. Partial repayment" value={loanPaymentDescription} onChange={(e) => setLoanPaymentDescription(e.target.value)} className="h-11 rounded-2xl bg-slate-50 border-none px-4 text-[11px]" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="flex-1 rounded-xl text-[10px] font-black" onClick={() => setShowLoanPaymentForm(false)}>Cancel</Button>
            <Button className="flex-1 rounded-xl bg-primary text-[10px] font-black" onClick={() => {
                if (!loanPaymentAmount || Number(loanPaymentAmount) <= 0) return;
                onAddLoanPayment({
                  amount: Number(loanPaymentAmount),
                  date: loanPaymentDate,
                  description: loanPaymentDescription || "Loan Repayment"
                });
                setLoanPaymentAmount("");
                setLoanPaymentDescription("");
                setShowLoanPaymentForm(false);
            }}>Save Repayment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage Loan Repayments Dialog */}
      <Dialog open={showEditLoanPayments} onOpenChange={setShowEditLoanPayments}>
        <DialogContent className="max-w-[95vw] sm:max-w-[500px] rounded-[2.5rem] p-6 overflow-hidden border-none max-h-[80vh] flex flex-col">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2">
              <Pencil className="h-4 w-4" /> Manage Repayments
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto scrollbar-hide">
            <div className="space-y-3">
              {loanPayments.length === 0 ? (
                <div className="text-center py-10 text-[10px] text-slate-400 font-bold uppercase tracking-widest">No repayments recorded</div>
              ) : (
                [...loanPayments].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(p => (
                  <div key={p.id} className="p-4 rounded-2xl bg-slate-50 flex items-center justify-between group hover:bg-slate-100 transition-colors">
                    <div>
                      <p className="text-[10px] font-black text-slate-700">{formatPKR(p.amount)}</p>
                      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">{formatDateShort(p.date)} • {p.description}</p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => onDeleteLoanPayment(p.id)}
                      className="h-8 w-8 text-slate-300 hover:text-destructive group-hover:text-slate-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Asset Redemption Confirmation */}
      <Dialog open={!!redeemingAsset} onOpenChange={(o) => !o && setRedeemingAsset(null)}>
        <DialogContent className="max-w-[360px] rounded-3xl p-6">
          <DialogHeader><DialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Redeem Asset</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <div className="p-3 bg-slate-50 rounded-2xl flex justify-between items-center"><span className="text-[10px] font-bold text-slate-400 uppercase">Original Value</span><span className="text-[11px] font-black text-primary">{formatPKR(redeemingAsset?.amount || 0)}</span></div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-400">Final Amount Received</label>
              <Input type="number" value={redeemVal} onChange={(e) => setRedeemVal(Number(e.target.value))} className="h-11 rounded-2xl bg-slate-50 border-none font-mono text-[12px] px-4" />
            </div>
            <div className={cn("p-4 rounded-2xl flex flex-col items-center gap-1", (redeemVal - (redeemingAsset?.amount || 0)) >= 0 ? "bg-accent/10" : "bg-destructive/10")}>
              <span className="text-[8px] font-black uppercase tracking-widest">Calculated Outcome</span>
              <div className="flex items-center gap-2">
                {(redeemVal - (redeemingAsset?.amount || 0)) >= 0 ? <TrendingUp className="h-4 w-4 text-accent" /> : <TrendingDown className="h-4 w-4 text-destructive" />}
                <span className={cn("text-sm font-black", (redeemVal - (redeemingAsset?.amount || 0)) >= 0 ? "text-accent" : "text-destructive")}>{formatPKR(Math.abs(redeemVal - (redeemingAsset?.amount || 0)))}</span>
              </div>
              <span className="text-[7px] font-bold uppercase text-slate-400">{(redeemVal - (redeemingAsset?.amount || 0)) >= 0 ? "Net Profit Realized" : "Net Loss Realized"}</span>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="flex-1 rounded-xl text-[10px] font-black" onClick={() => setRedeemingAsset(null)}>Cancel</Button>
            <Button className="flex-1 rounded-xl bg-primary text-[10px] font-black" onClick={handleFinalizeRedeem}>Finalize Sale</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
