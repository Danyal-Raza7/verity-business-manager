
"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { 
  Loader2,
  LogOut,
  User as UserIcon
} from "lucide-react";

import { 
  Sale, 
  Expense, 
  InventoryItem,
  Purchase,
  Asset,
  Indenting,
  IndentingPayment,
  CustomerRate,
  SupplierPayment,
  LoanPayment,
  DEFAULT_CUSTOMERS, 
  DEFAULT_PRODUCTS, 
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_VENDORS,
  DEFAULT_BANK_OPTIONS,
  DEFAULT_ASSET_TYPES
} from "@/lib/types";
import { calculateProfits, calculatePurchaseCosts } from "@/lib/calculations";
import { SaleEntryForm } from "@/components/SaleEntryForm";
import { SalesHistory } from "@/components/SalesHistory";
import { ExpenseEntryForm } from "@/components/ExpenseEntryForm";
import { ExpenseHistory } from "@/components/ExpenseHistory";
import { InventoryHistory } from "@/components/InventoryHistory";
import { PurchaseEntryForm } from "@/components/PurchaseEntryForm";
import { PurchaseHistory } from "@/components/PurchaseHistory";
import { AssetEntryForm } from "@/components/AssetEntryForm";
import { AssetHistory } from "@/components/AssetHistory";
import { IndentingEntryForm } from "@/components/IndentingEntryForm";
import { IndentingHistory } from "@/components/IndentingHistory";
import { MonthlySummary } from "@/components/MonthlySummary";
import { FilterDashboard } from "@/components/FilterDashboard";
import { HomeDashboard } from "@/components/HomeDashboard";
import { FinancesDashboard } from "@/components/FinancesDashboard";
import { LoginForm } from "@/components/LoginForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  exportSalesToExcel, 
  exportExpensesToExcel, 
  exportPurchasesToExcel,
  exportAssetsToExcel,
  downloadBackupZip
} from "@/lib/excel-utils";
import { exportInventoryToPDF, exportDeliveryMemoPDF } from "@/lib/pdf-utils";

import { cn } from "@/lib/utils";
import { 
  useFirestore, 
  useCollection,
  useDoc,
  useMemoFirebase,
  addDocumentNonBlocking,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
  setDocumentNonBlocking
} from "@/firebase";
import { collection, doc, getDocFromServer } from "firebase/firestore";

// Static ID for consistent data structure
const STATIC_UID = "sabf-admin-shared";
const STATIC_USER = { uid: STATIC_UID, displayName: "Raza Khemji" };

export default function GrossSense() {
  const db = useFirestore();
  const { toast } = useToast();
  const mainRef = useRef<HTMLDivElement>(null);
  
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState("home");
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [editingIndenting, setEditingIndenting] = useState<Indenting | null>(null);

  useEffect(() => {
    const session = localStorage.getItem("sabf_auth_session");
    setIsAuthenticated(session === "true");
    const timer = setTimeout(() => setIsInitialLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  const scrollToTop = () => {
    // Scroll to top of the specific scrollable container
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      mainRef.current.scrollTop = 0;
    }
    // Universal fallbacks
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
    document.body.scrollTo({ top: 0, behavior: 'smooth' });
    
    // Immediate fallback
    setTimeout(() => {
      if (mainRef.current) mainRef.current.scrollTop = 0;
      window.scrollTo(0, 0);
    }, 50);
  };

  const handleLogout = () => {
    localStorage.removeItem("sabf_auth_session");
    setIsAuthenticated(false);
    toast({
      title: "Logged Out",
      description: "You have been securely logged out.",
    });
  };

  const user = STATIC_USER;

  const salesQuery = useMemoFirebase(() => !db ? null : collection(db, "users", user.uid, "sales"), [db]);
  const { data: sales, isLoading: isSalesLoading } = useCollection<Sale>(salesQuery);

  const expensesQuery = useMemoFirebase(() => !db ? null : collection(db, "users", user.uid, "expenses"), [db]);
  const { data: expenses, isLoading: isExpensesLoading } = useCollection<Expense>(expensesQuery);

  const purchasesQuery = useMemoFirebase(() => !db ? null : collection(db, "users", user.uid, "purchases"), [db]);
  const { data: purchases, isLoading: isPurchasesLoading } = useCollection<Purchase>(purchasesQuery);

  const paymentsQuery = useMemoFirebase(() => !db ? null : collection(db, "users", user.uid, "supplierPayments"), [db]);
  const { data: supplierPayments = [] } = useCollection<SupplierPayment>(paymentsQuery);

  const customerPaymentsQuery = useMemoFirebase(() => !db ? null : collection(db, "users", user.uid, "customerPayments"), [db]);
  const { data: customerPayments = [] } = useCollection<CustomerPayment>(customerPaymentsQuery);

  const assetsQuery = useMemoFirebase(() => !db ? null : collection(db, "users", user.uid, "assets"), [db]);
  const { data: assets, isLoading: isAssetsLoading } = useCollection<Asset>(assetsQuery);

  const indentingQuery = useMemoFirebase(() => !db ? null : collection(db, "users", user.uid, "indenting"), [db]);
  const { data: indenting, isLoading: isIndentingLoading } = useCollection<Indenting>(indentingQuery);

  const indentingPaymentsQuery = useMemoFirebase(() => !db ? null : collection(db, "users", user.uid, "indentingPayments"), [db]);
  const { data: indentingPayments = [] } = useCollection<IndentingPayment>(indentingPaymentsQuery);

  const loanPaymentsQuery = useMemoFirebase(() => !db ? null : collection(db, "users", user.uid, "loanPayments"), [db]);
  const { data: loanPayments = [] } = useCollection<LoanPayment>(loanPaymentsQuery);

  const inventoryQuery = useMemoFirebase(() => !db ? null : collection(db, "users", user.uid, "inventory"), [db]);
  const { data: inventory = [] } = useCollection<InventoryItem>(inventoryQuery);

  const settingsRef = useMemoFirebase(() => !db ? null : doc(db, "users", user.uid, "settings", "masterLists"), [db]);
  const { data: masterLists } = useDoc<any>(settingsRef);

  useEffect(() => {
    if (!db) return;
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. The client is offline.");
          toast({
            title: "Connection Error",
            description: "Could not reach Firestore. Please check your internet or Firebase setup.",
            variant: "destructive"
          });
        }
      }
    }
    testConnection();
  }, [db, toast]);

  const customers = useMemo((): CustomerRate[] => {
    const raw = masterLists?.customers;
    if (!raw) return DEFAULT_CUSTOMERS;
    return raw.map((item: any) => typeof item === 'string' ? { name: item } : item)
      .sort((a: CustomerRate, b: CustomerRate) => a.name.localeCompare(b.name));
  }, [masterLists]);

  const products = useMemo(() => [...(masterLists?.products || DEFAULT_PRODUCTS)].sort((a, b) => a.localeCompare(b)), [masterLists]);
  const categories = useMemo(() => [...(masterLists?.categories || DEFAULT_EXPENSE_CATEGORIES)].sort((a, b) => a.localeCompare(b)), [masterLists]);
  const vendors = useMemo(() => [...(masterLists?.vendors || DEFAULT_VENDORS)].sort((a, b) => a.localeCompare(b)), [masterLists]);
  const banks = useMemo(() => [...(masterLists?.banks || DEFAULT_BANK_OPTIONS)].sort((a, b) => a.localeCompare(b)), [masterLists]);
  const assetTypes = useMemo(() => [...(masterLists?.assetTypes || DEFAULT_ASSET_TYPES)].sort((a, b) => a.localeCompare(b)), [masterLists]);

  const existingInvoices = useMemo(() => (sales || []).map(s => s.invoiceNumber).filter(Boolean) as string[], [sales]);
  const existingDCs = useMemo(() => (purchases || []).map(p => p.dcNumber).filter(Boolean) as string[], [purchases]);

  useEffect(() => {
    if (!isAuthenticated || sales === null || purchases === null || expenses === null || assets === null) return;
    if (masterLists?.isAutoBackupEnabled === false) return;
    if (sales.length === 0 && purchases.length === 0 && expenses.length === 0 && assets.length === 0) return;

    const lastBackupKey = `sabf_last_backup_global`;
    const lastBackupTime = localStorage.getItem(lastBackupKey);
    const now = Date.now();
    const twentyFourHours = 24 * 60 * 60 * 1000;

    if (!lastBackupTime || (now - parseInt(lastBackupTime)) > twentyFourHours) {
      const performBackup = async () => {
        try {
          await downloadBackupZip(sales, purchases, expenses, assets);
          localStorage.setItem(lastBackupKey, now.toString());
          toast({ title: "Auto-Backup Complete", description: "Daily records exported as ZIP." });
        } catch (error) {
          console.error("Backup failed", error);
        }
      };
      const timer = setTimeout(performBackup, 3000);
      return () => clearTimeout(timer);
    }
  }, [sales, purchases, expenses, assets, toast, masterLists, isAuthenticated]);

  const updateMasterList = (key: string, newList: any[]) => {
    if (!settingsRef) return;
    setDocumentNonBlocking(settingsRef, { [key]: newList }, { merge: true });
  };

  const handleDeleteAll = (collectionName: string, items: any[]) => {
    if (!db || !items || items.length === 0) return;
    items.forEach(item => {
      deleteDocumentNonBlocking(doc(db, "users", user.uid, collectionName, item.id));
    });
    toast({ title: "Records Cleared", description: `Deleted all from ${collectionName}.` });
  };

  const handleAddSale = (data: any) => {
    if (!db) return;
    const { profitExclGST, profitInclGST, grossMargin, netMargin } = calculateProfits(data.quantity, data.costPerUnit, data.salePricePerUnit, data.isNonGst);
    if (editingSale) {
      updateDocumentNonBlocking(doc(db, "users", user.uid, "sales", editingSale.id), { ...data, profitExclGST, profitInclGST, grossMargin, netMargin });
      setEditingSale(null);
    } else {
      addDocumentNonBlocking(collection(db, "users", user.uid, "sales"), { ...data, profitExclGST, profitInclGST, grossMargin, netMargin, isPaid: false, userId: user.uid });
    }
  };

  const handleAddPurchase = (data: any) => {
    if (!db) return;
    const { totalCostExclGST, totalCostInclGST } = calculatePurchaseCosts(data.quantity, data.costPerUnit, data.isNonGst);
    if (editingPurchase) {
      updateDocumentNonBlocking(doc(db, "users", user.uid, "purchases", editingPurchase.id), { ...data, totalCostExclGST, totalCostInclGST });
      setEditingPurchase(null);
    } else {
      addDocumentNonBlocking(collection(db, "users", user.uid, "purchases"), { ...data, totalCostExclGST, totalCostInclGST, isPaid: false, userId: user.uid });
    }
  };

  const handleAddSupplierPayment = (data: any) => {
    if (!db) return;
    addDocumentNonBlocking(collection(db, "users", user.uid, "supplierPayments"), { ...data, userId: user.uid });
  };

  const handleUpdateSupplierPayment = (id: string, data: any) => {
    if (!db) return;
    updateDocumentNonBlocking(doc(db, "users", user.uid, "supplierPayments", id), data);
  };

  const handleDeleteSupplierPayment = (id: string) => {
    if (!db) return;
    deleteDocumentNonBlocking(doc(db, "users", user.uid, "supplierPayments", id));
  };

  const handleAddCustomerPayment = (data: any) => {
    if (!db) return;
    addDocumentNonBlocking(collection(db, "users", user.uid, "customerPayments"), { ...data, userId: user.uid });
  };

  const handleUpdateCustomerPayment = (id: string, data: any) => {
    if (!db) return;
    updateDocumentNonBlocking(doc(db, "users", user.uid, "customerPayments", id), data);
  };

  const handleDeleteCustomerPayment = (id: string) => {
    if (!db) return;
    deleteDocumentNonBlocking(doc(db, "users", user.uid, "customerPayments", id));
  };

  const handleAddAsset = (data: any) => {
    if (!db) return;
    if (editingAsset) {
      updateDocumentNonBlocking(doc(db, "users", user.uid, "assets", editingAsset.id), data);
      setEditingAsset(null);
    } else {
      addDocumentNonBlocking(collection(db, "users", user.uid, "assets"), { ...data, isRedeemed: false, userId: user.uid });
    }
  };

  const handleAddIndenting = (data: any) => {
    if (!db) return;
    if (editingIndenting) {
      updateDocumentNonBlocking(doc(db, "users", user.uid, "indenting", editingIndenting.id), data);
      setEditingIndenting(null);
    } else {
      addDocumentNonBlocking(collection(db, "users", user.uid, "indenting"), { ...data, isPaid: false, userId: user.uid });
    }
  };

  const handleAddIndentingPayment = (data: any) => {
    if (!db) return;
    addDocumentNonBlocking(collection(db, "users", user.uid, "indentingPayments"), { ...data, userId: user.uid });
  };

  const handleUpdateIndentingPayment = (id: string, data: any) => {
    if (!db) return;
    updateDocumentNonBlocking(doc(db, "users", user.uid, "indentingPayments", id), data);
  };

  const handleDeleteIndentingPayment = (id: string) => {
    if (!db) return;
    deleteDocumentNonBlocking(doc(db, "users", user.uid, "indentingPayments", id));
  };

  const handleUpdateProduct = (oldName: string, newName: string) => {
    if (!db) return;
    updateMasterList("products", products.map(p => p === oldName ? newName : p));
    
    // Propagate changes to all records
    (sales || []).forEach(sale => {
      if (sale.productName === oldName) {
        updateDocumentNonBlocking(doc(db, "users", user.uid, "sales", sale.id), { productName: newName });
      }
    });
    (purchases || []).forEach(purchase => {
      if (purchase.productName === oldName) {
        updateDocumentNonBlocking(doc(db, "users", user.uid, "purchases", purchase.id), { productName: newName });
      }
    });
    (inventory || []).forEach(item => {
      if (item.productName === oldName) {
        updateDocumentNonBlocking(doc(db, "users", user.uid, "inventory", item.id), { productName: newName });
      }
    });

    toast({
      title: "Product Updated",
      description: `"${oldName}" renamed to "${newName}" across all records.`,
    });
  };

  const handleUpdateCustomer = (oldName: string, newName: string) => {
    if (!db) return;
    updateMasterList("customers", customers.map(c => c.name === oldName ? { name: newName } : c));
    
    (sales || []).forEach(sale => {
      if (sale.customerName === oldName) {
        updateDocumentNonBlocking(doc(db, "users", user.uid, "sales", sale.id), { customerName: newName });
      }
    });

    toast({
      title: "Customer Updated",
      description: `"${oldName}" renamed to "${newName}" across all sales records.`,
    });
  };

  const handleUpdateVendor = (oldName: string, newName: string) => {
    if (!db) return;
    updateMasterList("vendors", vendors.map(v => v === oldName ? newName : v));
    
    (purchases || []).forEach(purchase => {
      if (purchase.vendorName === oldName) {
        updateDocumentNonBlocking(doc(db, "users", user.uid, "purchases", purchase.id), { vendorName: newName });
      }
    });

    toast({
      title: "Vendor Updated",
      description: `"${oldName}" renamed to "${newName}" across all purchase records.`,
    });
  };

  const handleRedeemAsset = (id: string, redeemedVal: number) => {
    if (!db || !assets) return;
    const asset = assets.find(a => a.id === id);
    if (!asset) return;
    const gainLoss = Math.round(redeemedVal - asset.amount);
    updateDocumentNonBlocking(doc(db, "users", user.uid, "assets", id), {
      isRedeemed: true,
      redeemedAmount: Math.round(redeemedVal),
      redeemedDate: new Date().toISOString().split("T")[0],
      gainLoss,
      isProfit: gainLoss >= 0
    });
  };

  const handleDownloadSalePDF = async (sale: Sale) => {
    let currentSale = { ...sale };
    if (!currentSale.dmNumber) {
      const maxDM = (sales || []).reduce((max, s) => Math.max(max, s.dmNumber || 0), 0);
      const nextDM = maxDM + 1;
      currentSale.dmNumber = nextDM;
      updateDocumentNonBlocking(doc(db, "users", user.uid, "sales", sale.id), { dmNumber: nextDM });
    }
    exportDeliveryMemoPDF(currentSale);
  };

  if (isInitialLoading) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  if (!isAuthenticated) {
    return (
      <>
        <LoginForm onLogin={setIsAuthenticated} />
        <Toaster />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-body">
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shrink-0">
        <div className="px-6 py-4 flex justify-between items-center">
          <h1 className="text-sm font-black text-primary tracking-tighter uppercase">SABF Chemicals</h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-slate-100 rounded-full flex items-center justify-center">
                <UserIcon className="h-3 w-3 text-slate-400" />
              </div>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{user.displayName}</span>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleLogout}
              className="h-8 w-8 text-slate-300 hover:text-destructive hover:bg-destructive/5"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="px-2 pb-3 max-w-7xl mx-auto w-full">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-10 bg-slate-100 h-9 p-0.5 rounded-xl">
              {["home", "finances", "filters", "stats", "assets", "indenting", "sales", "purchases", "expenses", "inventory"].map(t => (
                <TabsTrigger 
                  key={t} 
                  value={t} 
                  id={t === "inventory" ? "inventory-tab-trigger" : undefined}
                  className={cn(
                    "text-[7px] font-black uppercase rounded-lg px-0 transition-all",
                    t === "inventory" && "data-[state=active]:bg-accent data-[state=active]:text-primary data-[state=active]:shadow-[0_0_10px_rgba(71,209,175,0.3)]"
                  )}
                >
                  {t === "purchases" ? "Purch." : t === "inventory" ? "Stock" : t === "expenses" ? "Exp." : t}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </header>

      <main ref={mainRef} className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 max-w-7xl mx-auto w-full scroll-smooth">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsContent value="home" className="space-y-6 m-0 outline-none"><HomeDashboard sales={sales || []} expenses={expenses || []} assets={assets || []} indentingPayments={indentingPayments || []} indenting={indenting || []} /></TabsContent>
          <TabsContent value="finances" className="space-y-6 m-0 outline-none">
            <FinancesDashboard 
              sales={sales || []} 
              purchases={purchases || []} 
              expenses={expenses || []} 
              assets={assets || []}
              inventory={inventory || []}
              indenting={indenting || []}
              indentingPayments={indentingPayments || []}
              loanPayments={loanPayments || []}
              vendorList={vendors}
              customerList={customers.map(c => c.name)}
              supplierPayments={supplierPayments || []}
              customerPayments={customerPayments || []}
              onRecordSupplierPayment={handleAddSupplierPayment}
              onUpdateSupplierPayment={handleUpdateSupplierPayment}
              onDeleteSupplierPayment={handleDeleteSupplierPayment}
              onRecordCustomerPayment={handleAddCustomerPayment}
              onUpdateCustomerPayment={handleUpdateCustomerPayment}
              onDeleteCustomerPayment={handleDeleteCustomerPayment}
              onRecordIndentingPayment={handleAddIndentingPayment}
              onUpdateIndentingPayment={handleUpdateIndentingPayment}
              onDeleteIndentingPayment={handleDeleteIndentingPayment}
              onToggleSalePayment={(id, paidDate, isLoss, amountReceived) => {
                const s = sales?.find(x => x.id === id);
                if (!s) return;
                
                const q = Number(s.quantity || 0);
                const spu = Number(s.salePricePerUnit || 0);
                const totalSale = s.isNonGst ? (q * spu) : (q * spu * 1.18);

                if (s.isPaid && paidDate) {
                  const newReceived = amountReceived ?? s.amountReceived ?? totalSale;
                  updateDocumentNonBlocking(doc(db, "users", user.uid, "sales", id), { 
                    paidDate, 
                    isLoss: isLoss ?? s.isLoss,
                    amountReceived: newReceived,
                    whtAmount: totalSale - newReceived
                  });
                } else {
                  const updates: any = { 
                    isPaid: !s.isPaid, 
                    paidDate: !s.isPaid ? paidDate : null,
                    isLoss: !s.isPaid ? (isLoss ?? false) : false,
                    amountReceived: !s.isPaid ? (amountReceived ?? totalSale) : null,
                    whtAmount: !s.isPaid ? (totalSale - (amountReceived ?? totalSale)) : null
                  };
                  
                  if (updates.isLoss) {
                    const cost = s.quantity * s.costPerUnit;
                    updates.profitExclGST = -cost;
                    updates.profitInclGST = -cost;
                    updates.grossMargin = -100;
                    updates.netMargin = -100;
                    updates.amountReceived = 0;
                    updates.whtAmount = 0;
                  } else if (s.isLoss && !updates.isLoss) {
                    const { profitExclGST, profitInclGST, grossMargin, netMargin } = calculateProfits(s.quantity, s.costPerUnit, s.salePricePerUnit, s.isNonGst);
                    updates.profitExclGST = profitExclGST;
                    updates.profitInclGST = profitInclGST;
                    updates.grossMargin = grossMargin;
                    updates.netMargin = netMargin;
                  }

                  updateDocumentNonBlocking(doc(db, "users", user.uid, "sales", id), updates);
                }
              }}
              onTogglePurchasePayment={(id) => updateDocumentNonBlocking(doc(db, "users", user.uid, "purchases", id), { isPaid: !purchases?.find(p => p.id === id)?.isPaid })}
              onToggleIndentingPayment={(id) => updateDocumentNonBlocking(doc(db, "users", user.uid, "indenting", id), { isPaid: !indenting?.find(i => i.id === id)?.isPaid })}
              onDeleteExpense={(id) => deleteDocumentNonBlocking(doc(db, "users", user.uid, "expenses", id))}
              onRedeemAsset={handleRedeemAsset}
              onAddLoanPayment={(p) => addDocumentNonBlocking(collection(db, "users", user.uid, "loanPayments"), { ...p, userId: user.uid })}
              onDeleteLoanPayment={(id) => deleteDocumentNonBlocking(doc(db, "users", user.uid, "loanPayments", id))}
            />
          </TabsContent>
          <TabsContent value="filters" className="space-y-6 m-0 outline-none">
            <FilterDashboard 
              sales={sales || []} 
              expenses={expenses || []} 
              purchases={purchases || []} 
              indentingPayments={indentingPayments || []}
              indenting={indenting || []}
              customers={customers.map(c => c.name)} 
              products={products} 
              vendors={vendors} 
              expenseCategories={categories} 
              bankList={banks || []} 
            />
          </TabsContent>
          <TabsContent value="stats" className="space-y-6 m-0 outline-none">
            <MonthlySummary sales={sales || []} expenses={expenses || []} assets={assets || []} indentingPayments={indentingPayments || []} indenting={indenting || []} />
            <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
              <CardContent className="p-6 space-y-6">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="space-y-0.5">
                    <Label className="text-[11px] font-black uppercase text-primary tracking-tight">Auto-Backup (24h)</Label>
                    <p className="text-[9px] text-slate-400 font-medium">Automatically export all records as ZIP daily.</p>
                  </div>
                  <Switch 
                    checked={masterLists?.isAutoBackupEnabled !== false} 
                    onCheckedChange={(checked) => {
                      if (settingsRef) {
                        setDocumentNonBlocking(settingsRef, { isAutoBackupEnabled: checked }, { merge: true });
                      }
                    }} 
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button className="text-[10px] font-black h-11 rounded-xl bg-primary" onClick={() => exportSalesToExcel(sales || [])}>Export Sales</Button>
                  <Button variant="outline" className="text-[10px] font-black h-11 rounded-xl" onClick={() => exportExpensesToExcel(expenses || [])}>Export Expenses</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="assets" className="space-y-6 m-0 outline-none">
            <AssetEntryForm onSubmit={handleAddAsset} onBulkSubmit={(l) => l.forEach(handleAddAsset)} initialData={editingAsset} onCancelEdit={() => setEditingAsset(null)} typeList={assetTypes} bankList={banks}
              onAddTypes={(ns) => updateMasterList("assetTypes", [...new Set([...assetTypes, ...ns])])}
              onUpdateType={(o, n) => updateMasterList("assetTypes", assetTypes.map(t => t === o ? n : t))}
              onDeleteType={(n) => updateMasterList("assetTypes", assetTypes.filter(t => t !== n))}
              onAddBanks={(ns) => updateMasterList("banks", [...new Set([...banks, ...ns])])}
              onManageBanks={() => setActiveTab("expenses")} />
            <AssetHistory assets={assets || []} onEdit={(item) => { setEditingAsset(item); scrollToTop(); }} onDelete={(id) => deleteDocumentNonBlocking(doc(db, "users", user.uid, "assets", id))} onDeleteAll={() => handleDeleteAll("assets", assets || [])} onExport={() => exportAssetsToExcel(assets || [])} />
          </TabsContent>
          <TabsContent value="indenting" className="space-y-6 m-0 outline-none">
            <IndentingEntryForm 
              onSubmit={handleAddIndenting} 
              initialData={editingIndenting} 
              onCancelEdit={() => setEditingIndenting(null)} 
              customerList={customers} 
              productList={products} 
              vendorList={vendors} 
            />
            <IndentingHistory 
              indenting={indenting || []} 
              onEdit={(item) => { setEditingIndenting(item); scrollToTop(); }} 
              onDelete={(id) => deleteDocumentNonBlocking(doc(db, "users", user.uid, "indenting", id))} 
              onSync={() => {}} 
              isLoading={isIndentingLoading} 
            />
          </TabsContent>
          <TabsContent value="sales" className="space-y-6 m-0 outline-none">
            <SaleEntryForm 
              onSubmit={handleAddSale} 
              onBulkSubmit={(l) => l.forEach(handleAddSale)} 
              initialData={editingSale} 
              onCancelEdit={() => setEditingSale(null)} 
              customerList={customers} 
              productList={products}
              existingInvoices={existingInvoices}
              onAddCustomers={(ns) => updateMasterList("customers", [...customers, ...ns.map(n => ({ name: n }))])}
              onUpdateCustomer={handleUpdateCustomer}
              onDeleteCustomer={(name) => updateMasterList("customers", customers.filter(c => c.name !== name))}
              onAddProducts={(ns) => updateMasterList("products", [...new Set([...products, ...ns])])}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={(n) => updateMasterList("products", products.filter(p => p !== n))} />
            <SalesHistory 
              sales={sales || []} 
              onEdit={(item) => { setEditingSale(item); scrollToTop(); }} 
              onDelete={(id) => deleteDocumentNonBlocking(doc(db, "users", user.uid, "sales", id))} 
              onDeleteAll={() => handleDeleteAll("sales", sales || [])} 
              onDownloadPDF={handleDownloadSalePDF}
              onSync={() => exportSalesToExcel(sales || [])} 
              isLoading={isSalesLoading} 
            />
          </TabsContent>
          <TabsContent value="purchases" className="space-y-6 m-0 outline-none">
            <PurchaseEntryForm 
              onSubmit={handleAddPurchase} 
              onBulkSubmit={(l) => l.forEach(handleAddPurchase)} 
              initialData={editingPurchase} 
              onCancelEdit={() => setEditingPurchase(null)} 
              vendorList={vendors} 
              productList={products}
              existingDCNumbers={existingDCs}
              onAddVendors={(ns) => updateMasterList("vendors", [...new Set([...vendors, ...ns])])}
              onUpdateVendor={handleUpdateVendor}
              onDeleteVendor={(n) => updateMasterList("vendors", vendors.filter(v => v !== n))}
              onAddProducts={(ns) => updateMasterList("products", [...new Set([...products, ...ns])])}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={(n) => updateMasterList("products", products.filter(p => p !== n))} />
            <PurchaseHistory purchases={purchases || []} onEdit={(item) => { setEditingPurchase(item); scrollToTop(); }} onDelete={(id) => deleteDocumentNonBlocking(doc(db, "users", user.uid, "purchases", id))} onDeleteAll={() => handleDeleteAll("purchases", purchases || [])} onTogglePayment={(id) => updateDocumentNonBlocking(doc(db, "users", user.uid, "purchases", id), { isPaid: !purchases?.find(p => p.id === id)?.isPaid })} onExport={() => exportPurchasesToExcel(purchases || [])} isLoading={isPurchasesLoading} />
          </TabsContent>
          <TabsContent value="expenses" className="space-y-6 m-0 outline-none">
            <ExpenseEntryForm onSubmit={(d) => editingExpense ? (updateDocumentNonBlocking(doc(db, "users", user.uid, "expenses", editingExpense.id), d), setEditingExpense(null)) : addDocumentNonBlocking(collection(db, "users", user.uid, "expenses"), { ...d, userId: user.uid })} onBulkSubmit={(l) => l.forEach(d => addDocumentNonBlocking(collection(db, "users", user.uid, "expenses"), { ...d, userId: user.uid }))} initialData={editingExpense} onCancelEdit={() => setEditingExpense(null)} categoryList={categories}
              onAddCategories={(ns) => updateMasterList("categories", [...new Set([...categories, ...ns])])}
              onUpdateCategory={(o, n) => updateMasterList("categories", categories.map(c => c === o ? n : c))}
              onDeleteCategory={(n) => updateMasterList("categories", categories.filter(c => c !== n))}
              bankList={banks}
              onAddBanks={(ns) => updateMasterList("banks", [...new Set([...banks, ...ns])])}
              onUpdateBank={(o, n) => updateMasterList("banks", banks.map(b => b === o ? n : b))}
              onDeleteBank={(n) => updateMasterList("banks", banks.filter(b => b !== n))} />
            <ExpenseHistory expenses={expenses || []} onEdit={(item) => { setEditingExpense(item); scrollToTop(); }} onDelete={(id) => deleteDocumentNonBlocking(doc(db, "users", user.uid, "expenses", id))} onDeleteAll={() => handleDeleteAll("expenses", expenses || [])} onExport={() => exportExpensesToExcel(expenses || [])} />
          </TabsContent>
          <TabsContent value="inventory" className="space-y-6 m-0 outline-none">
            <InventoryHistory inventory={inventory} sales={sales || []} purchases={purchases || []} onEdit={() => {}} onDelete={(id) => deleteDocumentNonBlocking(doc(db, "users", user.uid, "inventory", id))} onDeleteAll={() => handleDeleteAll("inventory", inventory)} onExport={(stats) => exportInventoryToPDF(stats)} />
          </TabsContent>
        </Tabs>
      </main>
      <Toaster />
    </div>
  );
}
