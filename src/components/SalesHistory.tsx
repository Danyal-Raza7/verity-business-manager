"use client";

import React, { useState, useMemo } from "react";
import { Sale } from "@/lib/types";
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
import { Edit2, Trash2, FileSpreadsheet, Loader2, Calendar, ChevronUp, ChevronDown, FileDown } from "lucide-react";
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

interface SalesHistoryProps {
  sales: Sale[];
  onEdit: (sale: Sale) => void;
  onDelete: (id: string) => void;
  onDeleteAll?: () => void;
  onDownloadPDF?: (sale: Sale) => void;
  onSync: () => void;
  isLoading?: boolean;
}

type SortKey = keyof Sale | 'totalSale' | 'receivable';
type SortDirection = 'asc' | 'desc' | null;

export function SalesHistory({ 
  sales = [], 
  onEdit, 
  onDelete, 
  onDeleteAll,
  onDownloadPDF,
  onSync, 
  isLoading 
}: SalesHistoryProps) {
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection } | null>({ key: 'date', direction: 'desc' });

  const safeSales = sales || [];

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    safeSales.forEach(s => {
      const d = new Date(s.date);
      if (isNaN(d.getTime())) return;
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.add(monthKey);
    });
    return Array.from(months).sort().reverse();
  }, [safeSales]);

  const sortedSales = useMemo(() => {
    let filtered = selectedMonths.length === 0 
      ? safeSales 
      : safeSales.filter(s => selectedMonths.includes(s.date.substring(0, 7)));
    
    if (sortConfig && sortConfig.direction) {
      filtered = [...filtered].sort((a, b) => {
        let valA: any;
        let valB: any;

        const getSales = (s: Sale) => s.isNonGst ? (Number(s.quantity || 0) * Number(s.salePricePerUnit || 0)) : (Number(s.quantity || 0) * Number(s.salePricePerUnit || 0) * 1.18);
        const getReceivable = (s: Sale) => {
          return getSales(s);
        };

        if (sortConfig.key === 'totalSale') {
          valA = getSales(a);
          valB = getSales(b);
        } else if (sortConfig.key === 'receivable') {
          valA = getReceivable(a);
          valB = getReceivable(b);
        } else {
          valA = a[sortConfig.key as keyof Sale];
          valB = b[sortConfig.key as keyof Sale];
        }

        if (sortConfig.key === 'date') {
          const timeA = new Date(valA).getTime();
          const timeB = new Date(valB).getTime();
          return sortConfig.direction === 'asc' ? timeA - timeB : timeB - timeA;
        }

        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
        }

        const strA = String(valA || "").toLowerCase();
        const strB = String(valB || "").toLowerCase();
        if (strA < strB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (strA > strB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    
    return filtered;
  }, [safeSales, selectedMonths, sortConfig]);

  const handleSort = (key: SortKey) => {
    setSortConfig(prev => {
      if (!prev || prev.key !== key || !prev.direction) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  const toggleMonth = (month: string) => {
    setSelectedMonths(prev => 
      prev.includes(month) ? prev.filter(m => m !== month) : [...prev, month]
    );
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

  const getMarginStyle = (val: number) => {
    const rounded = Math.round(val);
    if (rounded > 0) return "text-accent";
    if (rounded < 0) return "text-destructive";
    return "text-slate-300";
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="text-[10px] font-black uppercase text-primary tracking-widest">Sales History</h3>
        <div className="flex items-center gap-2">
          {safeSales.length > 0 && onDeleteAll && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black text-destructive/50 hover:text-destructive hover:bg-destructive/5 p-0 px-2 rounded-lg">
                  <Trash2 className="h-3 w-3 mr-1" />
                  Clear All
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Wipe Sales History?</AlertDialogTitle>
                  <AlertDialogDescription className="text-[11px] font-medium text-slate-500">
                    This will permanently delete all {safeSales.length} sale records. This action cannot be reversed.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                  <AlertDialogCancel className="rounded-xl h-10 text-[10px] font-black uppercase border-slate-100">Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onDeleteAll} className="bg-destructive text-white hover:bg-destructive/90 rounded-xl h-10 text-[10px] font-black uppercase">
                    Delete Everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          <Button variant="ghost" size="sm" onClick={() => setSelectedMonths([])} className="h-7 text-[9px] font-black text-accent p-0 hover:bg-transparent">All-Time</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-7 text-[9px] font-black bg-white border-slate-200 rounded-lg px-2 gap-1.5">
                <Calendar className="h-3 w-3 text-slate-400" />
                {selectedMonths.length === 0 ? "All Months" : `Months (${selectedMonths.length})`}
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="rounded-xl w-52 p-0 overflow-hidden" align="end">
              <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border-b border-slate-100">
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Select Months</span>
              </div>
              <div className="max-h-[250px] overflow-y-auto p-1">
                {availableMonths.map(m => (
                  <DropdownMenuCheckboxItem key={m} checked={selectedMonths.includes(m)} onCheckedChange={() => toggleMonth(m)} onSelect={(e) => e.preventDefault()} className="text-[10px] font-bold">
                    {m}
                  </DropdownMenuCheckboxItem>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" size="sm" onClick={onSync} className="h-7 text-[9px] font-black text-accent p-0 hover:bg-transparent"><FileSpreadsheet className="h-3 w-3 mr-1" /> Export</Button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white overflow-hidden overflow-x-auto scrollbar-hide">
        <Table className="min-w-[1350px]">
          <TableHeader>
            <TableRow className="bg-slate-50/50 h-10 hover:bg-slate-50/50 border-none">
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="date" label="Date" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="invoiceNumber" label="Invoice #" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="poNumber" label="P.O #" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="customerName" label="Buyer" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="productName" label="Chemical" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-center"><SortButton columnKey="quantity" label="Qty" className="justify-center" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-right"><SortButton columnKey="salePricePerUnit" label="Sale/Unit" className="justify-end" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-right"><SortButton columnKey="totalSale" label="Sales" className="justify-end" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-right"><SortButton columnKey="receivable" label="Amount Receivable" className="justify-end" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-right"><SortButton columnKey="profitInclGST" label="Profit" className="justify-end" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-center text-primary"><SortButton columnKey="netMargin" label="Margin" className="justify-center" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={13} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-slate-300" /></TableCell></TableRow>
            ) : sortedSales.length === 0 ? (
              <TableRow><TableCell colSpan={13} className="text-center py-10 text-[10px] text-slate-400 font-bold uppercase tracking-widest">No records found.</TableCell></TableRow>
            ) : (
              sortedSales.map((sale) => {
                const q = Number(sale.quantity || 0);
                const spu = Number(sale.salePricePerUnit || 0);
                const isNonGst = sale.isNonGst || false;
                const totalSale = isNonGst ? (q * spu) : (q * spu * 1.18);
                const receivable = totalSale;
                
                const profit = Number(sale.profitExclGST || 0);
                const margin = totalSale !== 0 ? (profit / totalSale) * 100 : 0;
                
                const isLoss = profit < 0;

                return (
                  <TableRow 
                    key={sale.id} 
                    className={cn(
                      "h-12 transition-colors border-slate-50", 
                      profit > 0 && "bg-accent/5 hover:bg-accent/10",
                      isLoss && "bg-destructive/10 text-destructive hover:bg-destructive/15",
                      sale.isPaid && "border-l-4 border-l-accent"
                    )}
                  >
                    <TableCell className="px-3 text-[10px] font-medium text-slate-500">{formatDateShort(sale.date)}</TableCell>
                    <TableCell className="px-3 text-[10px] font-bold text-primary">{sale.invoiceNumber || "-"}</TableCell>
                    <TableCell className="px-3 text-[10px] font-bold text-slate-500">{sale.poNumber || "-"}</TableCell>
                    <TableCell className="px-3"><div className="font-bold text-[10px] truncate max-w-[120px]">{sale.customerName}</div></TableCell>
                    <TableCell className="px-3"><div className="text-[10px] text-slate-500 truncate max-w-[120px]">{sale.productName}</div></TableCell>
                    <TableCell className="px-3 text-center text-[10px] font-bold">{Math.round(q)}</TableCell>
                    <TableCell className="px-3 text-right text-[10px] font-mono">{formatPKR(spu)}</TableCell>
                    <TableCell className="px-3 text-right text-[10px] font-mono text-slate-400">{formatPKR(totalSale)}</TableCell>
                    <TableCell className="px-3 text-right text-[10px] font-mono font-black text-primary">{formatPKR(receivable)}</TableCell>
                    <TableCell className="px-3 text-right">
                      <Badge variant="secondary" className={cn("border-none font-black text-[10px] px-2 py-0", isLoss ? "bg-destructive/10 text-destructive" : "bg-accent/10 text-accent")}>
                        {formatPKR(profit)}
                      </Badge>
                    </TableCell>
                    <TableCell className={cn("px-3 text-center text-[10px] font-black", getMarginStyle(margin))}>
                      {Math.round(margin)}%
                    </TableCell>
                    <TableCell className="px-3 text-center">
                      <div className="flex justify-center gap-1">
                        {onDownloadPDF && (
                          <Button variant="ghost" size="icon" onClick={() => onDownloadPDF(sale)} className="h-7 w-7 text-slate-400 hover:text-accent"><FileDown className="h-3 w-3" /></Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => onEdit(sale)} className="h-7 w-7 text-slate-400 hover:text-primary"><Edit2 className="h-3 w-3" /></Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-destructive transition-colors"><Trash2 className="h-3 w-3" /></Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl max-w-[320px]">
                            <AlertDialogHeader>
                              <AlertDialogTitle className="text-xs font-black uppercase tracking-widest text-primary">Confirm Deletion</AlertDialogTitle>
                              <AlertDialogDescription className="text-[10px] font-medium text-slate-500">Delete this sale record? This action cannot be undone.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter className="grid grid-cols-2 gap-2 mt-2">
                              <AlertDialogCancel className="h-10 rounded-xl text-[9px] font-black uppercase m-0">No, Back</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDelete(sale.id)} className="h-10 rounded-xl bg-destructive text-white text-[9px] font-black uppercase m-0">Yes, Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
