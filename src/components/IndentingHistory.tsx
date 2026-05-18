
"use client";

import React, { useState, useMemo } from "react";
import { Indenting } from "@/lib/types";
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
import { Edit2, Trash2, FileSpreadsheet, Loader2, Calendar, ChevronUp, ChevronDown } from "lucide-react";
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

interface IndentingHistoryProps {
  indenting: Indenting[];
  onEdit: (item: Indenting) => void;
  onDelete: (id: string) => void;
  onSync: () => void;
  isLoading?: boolean;
}

type SortKey = keyof Indenting | 'totalCommission';
type SortDirection = 'asc' | 'desc' | null;

export function IndentingHistory({ 
  indenting = [], 
  onEdit, 
  onDelete, 
  onSync, 
  isLoading 
}: IndentingHistoryProps) {
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection } | null>({ key: 'date', direction: 'desc' });

  const safeIndenting = indenting || [];

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    safeIndenting.forEach(s => {
      const d = new Date(s.date);
      if (isNaN(d.getTime())) return;
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.add(monthKey);
    });
    return Array.from(months).sort().reverse();
  }, [safeIndenting]);

  const sortedIndenting = useMemo(() => {
    let filtered = selectedMonths.length === 0 
      ? safeIndenting 
      : safeIndenting.filter(s => selectedMonths.includes(s.date.substring(0, 7)));
    
    if (sortConfig && sortConfig.direction) {
      filtered = [...filtered].sort((a, b) => {
        let valA: any;
        let valB: any;

        if (sortConfig.key === 'totalCommission') {
          valA = (a.quantity || 0) * (a.commissionPerUnit || 0);
          valB = (b.quantity || 0) * (b.commissionPerUnit || 0);
        } else {
          valA = a[sortConfig.key as keyof Indenting];
          valB = b[sortConfig.key as keyof Indenting];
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
  }, [safeIndenting, selectedMonths, sortConfig]);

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

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="text-[10px] font-black uppercase text-primary tracking-widest">Indenting History</h3>
        <div className="flex items-center gap-2">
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
        <Table className="min-w-[1000px]">
          <TableHeader>
            <TableRow className="bg-slate-50/50 h-10 hover:bg-slate-50/50 border-none">
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="date" label="Date" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="invoiceNumber" label="L.C/Invoice #" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="piNumber" label="P.O/P.I #" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="vendorName" label="Vendor" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="customerName" label="Customer" /></TableHead>
              <TableHead className="text-[9px] font-black px-3"><SortButton columnKey="productName" label="Product" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-right"><SortButton columnKey="salePricePerUnit" label="Sale/Unit" className="justify-end" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-right"><SortButton columnKey="commissionPerUnit" label="Comm/Unit" className="justify-end" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-right"><SortButton columnKey="totalCommission" label="Total Comm" className="justify-end" /></TableHead>
              <TableHead className="text-[9px] font-black px-3 text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={10} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-slate-300" /></TableCell></TableRow>
            ) : sortedIndenting.length === 0 ? (
              <TableRow><TableCell colSpan={10} className="text-center py-10 text-[10px] text-slate-400 font-bold uppercase tracking-widest">No records found.</TableCell></TableRow>
            ) : (
              sortedIndenting.map((item) => {
                const totalComm = (item.quantity || 0) * (item.commissionPerUnit || 0);
                return (
                  <TableRow key={item.id} className="h-12 transition-colors border-slate-50 hover:bg-slate-50/50">
                    <TableCell className="px-3 text-[10px] font-medium text-slate-500">{formatDateShort(item.date)}</TableCell>
                    <TableCell className="px-3 text-[10px] font-bold text-primary">{item.invoiceNumber}</TableCell>
                    <TableCell className="px-3 text-[10px] font-bold text-slate-500">{item.piNumber}</TableCell>
                    <TableCell className="px-3 text-[10px] font-bold">{item.vendorName}</TableCell>
                    <TableCell className="px-3 text-[10px] font-bold">{item.customerName}</TableCell>
                    <TableCell className="px-3 text-[10px] text-slate-500">{item.productName}</TableCell>
                    <TableCell className="px-3 text-right text-[10px] font-mono">{formatPKR(item.salePricePerUnit)}</TableCell>
                    <TableCell className="px-3 text-right text-[10px] font-mono">{formatPKR(item.commissionPerUnit)}</TableCell>
                    <TableCell className="px-3 text-right text-[10px] font-mono font-black text-primary">{formatPKR(totalComm)}</TableCell>
                    <TableCell className="px-3 text-center">
                      <div className="flex justify-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => onEdit(item)} className="h-7 w-7 text-slate-400 hover:text-primary"><Edit2 className="h-3 w-3" /></Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-destructive transition-colors"><Trash2 className="h-3 w-3" /></Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl max-w-[320px]">
                            <AlertDialogHeader>
                              <AlertDialogTitle className="text-xs font-black uppercase tracking-widest text-primary">Confirm Deletion</AlertDialogTitle>
                              <AlertDialogDescription className="text-[10px] font-medium text-slate-500">Delete this indenting record? This action cannot be undone.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter className="grid grid-cols-2 gap-2 mt-2">
                              <AlertDialogCancel className="h-10 rounded-xl text-[9px] font-black uppercase m-0">No, Back</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDelete(item.id)} className="h-10 rounded-xl bg-destructive text-white text-[9px] font-black uppercase m-0">Yes, Delete</AlertDialogAction>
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
