"use client";

import React, { useState, useMemo } from "react";
import { InventoryItem, Sale, Purchase } from "@/lib/types";
import { formatPKR, formatDateShort } from "@/lib/calculations";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Boxes, ArrowDownCircle, ArrowUpCircle, FileText, ChevronUp, ChevronDown, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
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

interface InventoryHistoryProps {
  inventory: InventoryItem[];
  sales: Sale[];
  purchases: Purchase[];
  onEdit: (item: InventoryItem) => void;
  onDelete: (id: string) => void;
  onDeleteAll?: () => void;
  onExport: (stats: any[]) => void;
}

type MainSortKey = 'name' | 'currentStock' | 'totalBought' | 'totalSold';
type SubSortKey = 'date' | 'quantity' | 'costPerUnit' | 'salePricePerUnit';
type SortDirection = 'asc' | 'desc' | null;

export function InventoryHistory({ inventory = [], sales = [], purchases = [], onDelete, onDeleteAll, onExport }: InventoryHistoryProps) {
  const { toast } = useToast();
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [mainSort, setMainSort] = useState<{ key: MainSortKey; direction: SortDirection } | null>({ key: 'name', direction: 'asc' });
  const [subSort, setSubSort] = useState<{ key: SubSortKey; direction: SortDirection } | null>({ key: 'date', direction: 'desc' });

  const safeInventory = inventory || [];
  const safeSales = sales || [];
  const safePurchases = purchases || [];

  const productStats = useMemo(() => {
    const products = new Set([
      ...safeInventory.map((i) => i.productName),
      ...safeSales.map((s) => s.productName),
      ...safePurchases.map((p) => p.productName),
    ]);

    let stats = Array.from(products).map((name) => {
      const productInventory = safeInventory.filter((i) => i.productName === name);
      const productPurchases = safePurchases.filter((p) => p.productName === name);
      const productSales = safeSales.filter((s) => s.productName === name && s.invoiceNumber !== "NTC Cash");

      const invBought = productInventory.reduce((sum, item) => sum + item.quantity, 0);
      const purBought = productPurchases.reduce((sum, item) => sum + item.quantity, 0);
      const bought = invBought + purBought;
      const sold = productSales.reduce((sum, item) => sum + item.quantity, 0);
      const currentStock = bought - sold;

      // Valuation Logic
      let costPerUnit = 0;
      const hasInflow = productPurchases.length > 0 || productInventory.length > 0;
      const hasOutflow = productSales.length > 0;

      if (hasInflow) {
        // Take latest from purchases or manual inventory
        const allInflows = [
          ...productPurchases.map(p => ({ date: p.date, cost: p.costPerUnit })),
          ...productInventory.map(i => ({ date: i.date, cost: i.costPerUnit }))
        ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        if (allInflows.length > 0) {
          costPerUnit = allInflows[0].cost;
        }
      } else if (hasOutflow) {
        // Take latest from sales
        const allOutflows = productSales
          .map(s => ({ date: s.date, cost: s.costPerUnit }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        if (allOutflows.length > 0) {
          costPerUnit = allOutflows[0].cost;
        }
      }

      return {
        name,
        currentStock,
        totalBought: bought,
        totalSold: sold,
        valuation: currentStock * costPerUnit,
      };
    });

    if (mainSort && mainSort.direction) {
      stats.sort((a: any, b: any) => {
        let valA = a[mainSort.key];
        let valB = b[mainSort.key];

        if (typeof valA === 'number' && typeof valB === 'number') {
          return mainSort.direction === 'asc' ? valA - valB : valB - valA;
        }

        const strA = String(valA).toLowerCase();
        const strB = String(valB).toLowerCase();
        if (strA < strB) return mainSort.direction === 'asc' ? -1 : 1;
        if (strA > strB) return mainSort.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return stats;
  }, [safeInventory, safeSales, safePurchases, mainSort]);

  const filteredSales = useMemo(() => {
    let list = safeSales.filter(s => s.productName === selectedProduct && s.invoiceNumber !== "NTC Cash");
    if (subSort && subSort.direction) {
      list.sort((a: any, b: any) => {
        let valA: any;
        let valB: any;
        
        switch (subSort.key) {
          case 'date': valA = a.date; valB = b.date; break;
          case 'quantity': valA = a.quantity; valB = b.quantity; break;
          default: valA = a.salePricePerUnit; valB = b.salePricePerUnit; break;
        }
        
        if (subSort.key === 'date') {
          const timeA = new Date(valA).getTime();
          const timeB = new Date(valB).getTime();
          return subSort.direction === 'asc' ? timeA - timeB : timeB - timeA;
        }
        
        return subSort.direction === 'asc' ? valA - valB : valB - valA;
      });
    }
    return list;
  }, [safeSales, selectedProduct, subSort]);

  const combinedBought = useMemo(() => {
    const inv = safeInventory.filter(i => i.productName === selectedProduct).map(item => ({ ...item, entryType: 'Manual' as const }));
    const pur = safePurchases.filter(p => p.productName === selectedProduct).map(item => ({ 
      id: item.id, 
      date: item.date, 
      quantity: item.quantity, 
      costPerUnit: item.costPerUnit, 
      entryType: 'Purchase' as const 
    }));
    let list = [...inv, ...pur];

    if (subSort && subSort.direction) {
      list.sort((a: any, b: any) => {
        let valA: any;
        let valB: any;
        
        switch (subSort.key) {
          case 'date': valA = a.date; valB = b.date; break;
          case 'quantity': valA = a.quantity; valB = b.quantity; break;
          default: valA = a.costPerUnit; valB = b.costPerUnit; break;
        }
        
        if (subSort.key === 'date') {
          const timeA = new Date(valA).getTime();
          const timeB = new Date(valB).getTime();
          return subSort.direction === 'asc' ? timeA - timeB : timeB - timeA;
        }
        
        return subSort.direction === 'asc' ? valA - valB : valB - valA;
      });
    }

    return list;
  }, [safeInventory, safePurchases, selectedProduct, subSort]);

  const handleMainSort = (key: MainSortKey) => {
    setMainSort(prev => {
      if (!prev || prev.key !== key || !prev.direction) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  const handleSubSort = (key: SubSortKey) => {
    setSubSort(prev => {
      if (!prev || prev.key !== key || !prev.direction) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  const totalInventoryValuation = useMemo(() => {
    return productStats.reduce((sum, p) => sum + (p.valuation || 0), 0);
  }, [productStats]);

  const MainSortButton = ({ columnKey, label }: { columnKey: MainSortKey, label: string }) => (
    <div className="flex items-center gap-1 cursor-pointer group px-2 py-1 rounded-lg hover:bg-slate-50 transition-colors" onClick={() => handleMainSort(columnKey)}>
      <span className="text-[8px] font-black uppercase text-slate-400 tracking-widest">{label}</span>
      <div className="flex flex-col -space-y-1 opacity-20 group-hover:opacity-100 transition-opacity">
        <ChevronUp className={cn("h-2 w-2", mainSort?.key === columnKey && mainSort.direction === 'asc' && "text-primary opacity-100")} />
        <ChevronDown className={cn("h-2 w-2", mainSort?.key === columnKey && mainSort.direction === 'desc' && "text-primary opacity-100")} />
      </div>
    </div>
  );

  const SubSortButton = ({ columnKey, label, className }: { columnKey: SubSortKey, label: string, className?: string }) => (
    <div className={cn("flex items-center gap-1 cursor-pointer group", className)} onClick={() => handleSubSort(columnKey)}>
      {label}
      <div className="flex flex-col -space-y-1 opacity-30 group-hover:opacity-100 transition-opacity">
        <ChevronUp className={cn("h-2 w-2", subSort?.key === columnKey && subSort.direction === 'asc' && "text-primary opacity-100")} />
        <ChevronDown className={cn("h-2 w-2", subSort?.key === columnKey && subSort.direction === 'desc' && "text-primary opacity-100")} />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
          <Boxes className="h-3.5 w-3.5" /> Stock Inventory
        </h3>
        <div className="flex items-center gap-2">
          {safeInventory.length > 0 && onDeleteAll && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black text-destructive/50 hover:text-destructive hover:bg-destructive/5 p-0 px-2 rounded-lg">
                  <Trash2 className="h-3 w-3 mr-1" />
                  Clear Manual Stock
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Delete Manual Stock?</AlertDialogTitle>
                  <AlertDialogDescription className="text-[11px] font-medium text-slate-500">
                    This will permanently delete all {safeInventory.length} manual stock records. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                  <AlertDialogCancel className="rounded-xl h-10 text-[10px] font-black uppercase border-slate-100">Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onDeleteAll} className="bg-destructive text-white hover:bg-destructive/90 rounded-xl h-10 text-[10px] font-black uppercase">
                    Delete Records
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <Button variant="ghost" size="sm" onClick={() => onExport(productStats)} className="h-7 text-[9px] font-black text-[#cb0000] p-0 hover:bg-transparent"><FileText className="h-3 w-3 mr-1" /> Export PDF</Button>
        </div>
      </div>

      <Card className="border-none shadow-lg bg-primary text-white rounded-[2rem] overflow-hidden">
        <CardContent className="p-6 flex flex-col items-center text-center">
          <div className="p-2.5 rounded-2xl bg-white/20 mb-3"><Boxes className="h-5 w-5 text-white" /></div>
          <p className="text-[9px] font-black text-white/50 uppercase tracking-widest mb-1">Total Stock Valuation</p>
          <h4 className="text-2xl font-black leading-none">{formatPKR(totalInventoryValuation)}</h4>
          <p className="text-[7px] font-bold text-white/30 uppercase mt-2 tracking-tighter">Combined Worth of All Products</p>
        </CardContent>
      </Card>

      <div className="flex gap-2 pb-2 overflow-x-auto scrollbar-hide border-b border-slate-100">
        <MainSortButton columnKey="name" label="Sort: Name" />
        <MainSortButton columnKey="currentStock" label="Stock" />
        <MainSortButton columnKey="totalBought" label="Bought" />
        <MainSortButton columnKey="totalSold" label="Sold" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {productStats.map((product) => (
          <Card key={product.name} className="border-none shadow-sm bg-white rounded-3xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-accent/20 transition-all active:scale-95" onClick={() => setSelectedProduct(product.name)}>
            <CardContent className="p-5 flex flex-col items-center text-center">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 truncate w-full">{product.name}</p>
              <h4 className="text-xl font-black text-primary leading-none">{Math.round(product.currentStock).toLocaleString()}</h4>
              <p className="text-[7px] font-bold text-slate-300 uppercase tracking-tighter mt-1">Units in Stock</p>
              <div className="mt-3 pt-3 border-t border-slate-50 w-full">
                <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Stock Valuation</p>
                <p className="text-[10px] font-black text-accent">{formatPKR(product.valuation)}</p>
              </div>
            </CardContent>
          </Card>
        ))}
        {productStats.length === 0 && <div className="col-span-2 py-10 text-center"><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No products in inventory.</p></div>}
      </div>

      <Dialog open={!!selectedProduct} onOpenChange={(open) => !open && setSelectedProduct(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[640px] rounded-3xl p-0 overflow-hidden border-none max-h-[80vh] flex flex-col">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2">
              <Badge className="bg-accent text-primary text-[8px] px-2 py-0 font-black rounded-lg">LIVE</Badge>
              {selectedProduct}
            </DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="bought" className="flex-1 flex flex-col min-h-0">
            <div className="px-6">
              <TabsList className="grid grid-cols-2 bg-slate-100 h-9 p-1 rounded-xl">
                <TabsTrigger value="bought" className="text-[8px] font-black uppercase rounded-lg gap-1.5"><ArrowDownCircle className="h-3 w-3 text-accent" /> Total Inflow</TabsTrigger>
                <TabsTrigger value="sold" className="text-[8px] font-black uppercase rounded-lg gap-1.5"><ArrowUpCircle className="h-3 w-3 text-primary" /> Product Sold</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="bought" className="flex-1 overflow-y-auto mt-4 px-6 pb-6 scrollbar-hide">
              <div className="rounded-2xl border border-slate-100 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 h-9">
                      <TableHead className="text-[8px] font-black uppercase px-3"><SubSortButton columnKey="date" label="Date" /></TableHead>
                      <TableHead className="text-[8px] font-black uppercase px-3 text-center"><SubSortButton columnKey="quantity" label="Qty" className="justify-center" /></TableHead>
                      <TableHead className="text-[8px] font-black uppercase px-3 text-right"><SubSortButton columnKey="costPerUnit" label="Cost/Unit" className="justify-end" /></TableHead>
                      <TableHead className="text-[8px] font-black uppercase px-3 text-center">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {combinedBought.length === 0 ? <TableRow><TableCell colSpan={4} className="text-center py-8 text-[9px] text-slate-400 font-bold uppercase">No inflow history</TableCell></TableRow> : combinedBought.map((item, idx) => (
                      <TableRow key={item.id + idx} className="h-10 text-[9px]">
                        <TableCell className="px-3 text-slate-500 font-medium">{formatDateShort(item.date)}</TableCell>
                        <TableCell className="px-3 text-center font-black text-primary">+{Math.round(item.quantity)}</TableCell>
                        <TableCell className="px-3 text-right font-mono text-slate-400">{formatPKR(item.costPerUnit)}</TableCell>
                        <TableCell className="px-3 text-center">
                          {item.entryType === 'Manual' ? (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-300 hover:text-destructive"><Trash2 className="h-3 w-3" /></Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl max-w-[300px]">
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Confirm Delete?</AlertDialogTitle>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="grid grid-cols-2 gap-2 mt-2">
                                  <AlertDialogCancel className="h-8 rounded-lg text-[8px] font-black uppercase m-0">No</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => onDelete(item.id)} className="h-8 rounded-lg bg-destructive text-white text-[8px] font-black uppercase m-0">Yes</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          ) : (
                            <span className="text-[7px] text-slate-200 font-black uppercase">Procured</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
            <TabsContent value="sold" className="flex-1 overflow-y-auto mt-4 px-6 pb-6 scrollbar-hide">
              <div className="rounded-2xl border border-slate-100 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 h-9">
                      <TableHead className="text-[8px] font-black uppercase px-3"><SubSortButton columnKey="date" label="Date" /></TableHead>
                      <TableHead className="text-[8px] font-black uppercase px-3">Customer</TableHead>
                      <TableHead className="text-[8px] font-black uppercase px-3 text-center"><SubSortButton columnKey="quantity" label="Qty" className="justify-center" /></TableHead>
                      <TableHead className="text-[8px] font-black uppercase px-3 text-right"><SubSortButton columnKey="salePricePerUnit" label="Sale/Unit" className="justify-end" /></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSales.length === 0 ? <TableRow><TableCell colSpan={4} className="text-center py-8 text-[9px] text-slate-400 font-bold uppercase">No sales recorded</TableCell></TableRow> : filteredSales.map((sale) => (
                      <TableRow key={sale.id} className="h-10 text-[9px]">
                        <TableCell className="px-3 text-slate-500 font-medium">{formatDateShort(sale.date)}</TableCell>
                        <TableCell className="px-3 font-bold text-primary truncate max-w-[120px]">{sale.customerName}</TableCell>
                        <TableCell className="px-3 text-center font-black text-destructive">-{Math.round(sale.quantity)}</TableCell>
                        <TableCell className="px-3 text-right font-mono text-slate-400">{formatPKR(sale.salePricePerUnit)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
