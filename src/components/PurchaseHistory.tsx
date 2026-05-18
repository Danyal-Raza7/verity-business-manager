"use client";

import React, { useState, useMemo } from "react";
import { Purchase } from "@/lib/types";
import { formatPKR, formatDateShort } from "@/lib/calculations";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit2, Trash2, FileSpreadsheet, Loader2, CheckCircle2, ShoppingBag, Calendar, ChevronUp, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

interface PurchaseHistoryProps {
  purchases: Purchase[];
  onEdit: (purchase: Purchase) => void;
  onDelete: (id: string) => void;
  onDeleteAll?: () => void;
  onTogglePayment: (id: string) => void;
  onExport: () => void;
  isLoading?: boolean;
}

type SortKey = keyof Purchase;
type SortDirection = 'asc' | 'desc' | null;

export function PurchaseHistory({ 
  purchases = [], 
  onEdit, 
  onDelete, 
  onDeleteAll,
  onTogglePayment, 
  onExport, 
  isLoading 
}: PurchaseHistoryProps) {
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection } | null>({ key: 'date', direction: 'desc' });

  const safePurchases = purchases || [];

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    safePurchases.forEach(p => {
      const d = new Date(p.date);
      if (isNaN(d.getTime())) return;
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.add(monthKey);
    });
    return Array.from(months).sort().reverse();
  }, [safePurchases]);

  const sortedPurchases = useMemo(() => {
    let filtered = selectedMonths.length === 0 
      ? safePurchases 
      : safePurchases.filter(p => selectedMonths.includes(p.date.substring(0, 7)));
    
    if (sortConfig && sortConfig.direction) {
      filtered = [...filtered].sort((a, b) => {
        let valA: any = a[sortConfig.key];
        let valB: any = b[sortConfig.key];
        
        if (sortConfig.key === 'date') {
          const timeA = new Date(valA).getTime();
          const timeB = new Date(valB).getTime();
          return sortConfig.direction === 'asc' ? timeA - timeB : timeB - timeA;
        }

        if (typeof valA === 'number') return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
        return sortConfig.direction === 'asc' ? String(valA).localeCompare(String(valB)) : String(valB).localeCompare(String(valA));
      });
    }
    return filtered;
  }, [safePurchases, selectedMonths, sortConfig]);

  const handleSort = (key: SortKey) => {
    setSortConfig(prev => {
      if (!prev || prev.key !== key || !prev.direction) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  const SortButton = ({ columnKey, label, className }: { columnKey: SortKey, label: string, className?: string }) => (
    <div className={cn("flex items-center gap-1 cursor-pointer group", className)} onClick={() => handleSort(columnKey)}>
      {label}
      <div className="flex flex-col -space-y-1 opacity-30 group-hover:opacity-100 transition-opacity">
        <ChevronUp className={cn("h-2 w-2", sortConfig?.key === columnKey && sortConfig.direction === 'asc' && "text-primary opacity-100")} />
        <ChevronDown className={cn("h-2 w-2", sortConfig?.key === columnKey && sortConfig.direction === 'desc' && "text-primary opacity-100")} />
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><ShoppingBag className="h-3 w-3" /> Purchasing History</h3>
        <div className="flex items-center gap-2">
          {safePurchases.length > 0 && onDeleteAll && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black text-destructive/50 hover:text-destructive hover:bg-destructive/5 p-0 px-2 rounded-lg">
                  <Trash2 className="h-3 w-3 mr-1" />
                  Clear All
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Delete All Purchases?</AlertDialogTitle>
                  <AlertDialogDescription className="text-[11px] font-medium text-slate-500">
                    This will permanently delete all {safePurchases.length} purchase records. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                  <AlertDialogCancel className="rounded-xl h-10 text-[10px] font-black uppercase border-slate-100">Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onDeleteAll} className="bg-destructive text-white hover:bg-destructive/90 rounded-xl h-10 text-[10px] font-black uppercase">
                    Clear History
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          <Button variant="ghost" size="sm" onClick={() => setSelectedMonths([])} className="h-7 text-[9px] font-black text-accent p-0 hover:bg-transparent">All-Time</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-7 text-[9px] font-black bg-white border-slate-200 rounded-lg px-2 gap-1.5"><Calendar className="h-3 w-3 text-slate-400" /> Months</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="rounded-xl w-52 p-0 overflow-hidden" align="end">
              <div className="max-h-[250px] overflow-y-auto p-1">
                {availableMonths.map(m => (
                  <DropdownMenuCheckboxItem key={m} checked={selectedMonths.includes(m)} onCheckedChange={(val) => setSelectedMonths(prev => val ? [...prev, m] : prev.filter(x => x !== m))} onSelect={(e) => e.preventDefault()} className="text-[10px] font-bold">{m}</DropdownMenuCheckboxItem>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" size="sm" onClick={onExport} className="h-7 text-[9px] font-black text-accent p-0 hover:bg-transparent"><FileSpreadsheet className="h-3 w-3 mr-1" /> Export</Button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white overflow-hidden overflow-x-auto scrollbar-hide">
        <Table className="min-w-[850px]">
          <TableHeader>
            <TableRow className="bg-slate-50/50 h-10 hover:bg-slate-50/50 border-none">
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="date" label="Date" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="dcNumber" label="DC #" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="vendorName" label="Vendor" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="productName" label="Product" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-center"><SortButton columnKey="quantity" label="Qty" className="justify-center" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-right"><SortButton columnKey="costPerUnit" label="Cost/Unit" className="justify-end" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-right"><SortButton columnKey="totalCostExclGST" label="Total" className="justify-end" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-right">Net Payable</TableHead>
              <TableHead className="text-[9px] font-black px-3 text-center">Payment</TableHead>
              <TableHead className="text-[9px] font-black px-3 text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={9} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-slate-300" /></TableCell></TableRow>
            ) : sortedPurchases.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center py-10 text-[10px] text-slate-400 font-bold uppercase tracking-widest">No records found.</TableCell></TableRow>
            ) : (
              sortedPurchases.map((purchase) => (
                <TableRow key={purchase.id} className={cn("h-12 transition-colors border-slate-50", purchase.isPaid ? "bg-accent/5 hover:bg-accent/10" : "hover:bg-slate-50/50")}>
                  <TableCell className="px-3 text-[10px] font-medium text-slate-500">{formatDateShort(purchase.date)}</TableCell>
                  <TableCell className="px-3 text-[10px] font-bold text-primary">{purchase.dcNumber || "-"}</TableCell>
                  <TableCell className="px-3"><div className="font-bold text-[10px] truncate max-w-[120px]">{purchase.vendorName}</div></TableCell>
                  <TableCell className="px-3"><div className="text-[10px] text-slate-500 truncate max-w-[120px]">{purchase.productName}</div></TableCell>
                  <TableCell className="px-3 text-center text-[10px] font-bold">{purchase.quantity}</TableCell>
                  <TableCell className="px-3 text-right text-[10px] font-mono">{formatPKR(purchase.costPerUnit)}</TableCell>
                  <TableCell className="px-3 text-right text-[10px] font-mono font-bold text-primary">{formatPKR(purchase.totalCostExclGST)}</TableCell>
                  <TableCell className="px-3 text-right text-[10px] font-mono font-black text-accent">
                    {formatPKR(purchase.totalCostExclGST)}
                  </TableCell>
                  <TableCell className="px-3 text-center">
                    <Button variant="ghost" size="icon" onClick={() => onTogglePayment(purchase.id)} className={cn("h-7 w-7 transition-colors", purchase.isPaid ? "text-green-600 hover:text-green-700" : "text-slate-300 hover:text-slate-400")}>
                      <CheckCircle2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                  <TableCell className="px-3 text-center">
                    <div className="flex justify-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => onEdit(purchase)} className="h-7 w-7 text-slate-400 hover:text-primary"><Edit2 className="h-3 w-3" /></Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-destructive transition-colors">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl max-w-[320px]">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="text-xs font-black uppercase tracking-widest text-primary">Delete Purchase?</AlertDialogTitle>
                            <AlertDialogDescription className="text-[10px] font-medium text-slate-500">Remove this purchase record? This action cannot be undone.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter className="grid grid-cols-2 gap-2 mt-2">
                            <AlertDialogCancel className="h-10 rounded-xl text-[9px] font-black uppercase m-0">Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onDelete(purchase.id)} className="h-10 rounded-xl bg-destructive text-white text-[9px] font-black uppercase m-0">Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
