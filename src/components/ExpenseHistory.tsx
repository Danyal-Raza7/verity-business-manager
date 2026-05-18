"use client";

import React, { useState, useMemo } from "react";
import { Expense } from "@/lib/types";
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
import { Edit2, Trash2, Receipt, FileSpreadsheet, Calendar, ChevronUp, ChevronDown } from "lucide-react";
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

interface ExpenseHistoryProps {
  expenses: Expense[];
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
  onDeleteAll?: () => void;
  onExport: () => void;
}

type SortKey = keyof Expense;
type SortDirection = 'asc' | 'desc' | null;

export function ExpenseHistory({ expenses = [], onEdit, onDelete, onDeleteAll, onExport }: ExpenseHistoryProps) {
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection } | null>({ key: 'date', direction: 'desc' });

  const safeExpenses = expenses || [];

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    safeExpenses.forEach(e => {
      const d = new Date(e.date);
      if (isNaN(d.getTime())) return;
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.add(monthKey);
    });
    return Array.from(months).sort().reverse();
  }, [safeExpenses]);

  const sortedExpenses = useMemo(() => {
    let filtered = selectedMonths.length === 0 
      ? safeExpenses 
      : safeExpenses.filter(e => selectedMonths.includes(e.date.substring(0, 7)));
    
    if (sortConfig && sortConfig.direction) {
      filtered = [...filtered].sort((a, b) => {
        let valA: any = a[sortConfig.key];
        let valB: any = b[sortConfig.key];

        if (sortConfig.key === 'date') {
          const timeA = new Date(valA).getTime();
          const timeB = new Date(valB).getTime();
          return sortConfig.direction === 'asc' ? timeA - timeB : timeB - timeA;
        }

        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
        }

        const strA = String(valA).toLowerCase();
        const strB = String(valB).toLowerCase();
        if (strA < strB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (strA > strB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    
    return filtered;
  }, [safeExpenses, selectedMonths, sortConfig]);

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

  const SortButton = ({ columnKey, label }: { columnKey: SortKey, label: string }) => (
    <div className="flex items-center gap-1 cursor-pointer group" onClick={() => handleSort(columnKey)}>
      {label}
      <div className="flex flex-col -space-y-1 opacity-30 group-hover:opacity-100 transition-opacity">
        <ChevronUp className={cn("h-2 w-2", sortConfig?.key === columnKey && sortConfig.direction === 'asc' && "text-primary opacity-100")} />
        <ChevronDown className={cn("h-2 w-2", sortConfig?.key === columnKey && sortConfig.direction === 'desc' && "text-primary opacity-100")} />
      </div>
    </div>
  );

  const getMonthLabel = (key: string) => {
    const [year, month] = key.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleString('default', { month: 'short', year: '2-digit' });
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
          <Receipt className="h-3 w-3" /> Expense History
        </h3>
        <div className="flex items-center gap-2">
          {safeExpenses.length > 0 && onDeleteAll && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black text-destructive/50 hover:text-destructive hover:bg-destructive/5 p-0 px-2 rounded-lg">
                  <Trash2 className="h-3 w-3 mr-1" />
                  Clear All
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Delete All Expenses?</AlertDialogTitle>
                  <AlertDialogDescription className="text-[11px] font-medium text-slate-500">
                    This will permanently delete all {safeExpenses.length} expense records. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                  <AlertDialogCancel className="rounded-xl h-10 text-[10px] font-black uppercase border-slate-100">Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onDeleteAll} className="bg-destructive text-white hover:bg-destructive/90 rounded-xl h-10 text-[10px] font-black uppercase">
                    Delete All Records
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => setSelectedMonths([])}
            className="h-7 text-[9px] font-black text-accent p-0 hover:bg-transparent"
          >
            All-Time
          </Button>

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
                  <DropdownMenuCheckboxItem
                    key={m}
                    checked={selectedMonths.includes(m)}
                    onCheckedChange={() => toggleMonth(m)}
                    onSelect={(e) => e.preventDefault()}
                    className="text-[10px] font-bold"
                  >
                    {getMonthLabel(m)}
                  </DropdownMenuCheckboxItem>
                ))}
                {availableMonths.length === 0 && (
                  <div className="p-4 text-center text-[10px] text-slate-400 font-bold uppercase">No data</div>
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button 
            variant="ghost" 
            size="sm"
            onClick={onExport}
            className="h-7 text-[9px] font-black text-accent p-0 hover:bg-transparent"
          >
            <FileSpreadsheet className="h-3 w-3 mr-1" />
            Export
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white overflow-hidden overflow-x-auto scrollbar-hide">
        <Table className="min-w-[500px]">
          <TableHeader>
            <TableRow className="bg-slate-50/50 h-10 hover:bg-slate-50/50 border-none">
              <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter"><SortButton columnKey="date" label="Date" /></TableHead>
              <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter"><SortButton columnKey="description" label="Description" /></TableHead>
              <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter"><SortButton columnKey="bank" label="Bank" /></TableHead>
              <TableHead className="text-[9px] font-black px-4 text-right uppercase tracking-tighter"><SortButton columnKey="amount" label="Amount" /></TableHead>
              <TableHead className="text-[9px] font-black px-4 text-center uppercase tracking-tighter">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {safeExpenses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                  {selectedMonths.length === 0 ? "No expenses recorded." : "No expenses for selected months."}
                </TableCell>
              </TableRow>
            ) : (
              sortedExpenses.map((expense) => (
                <TableRow key={expense.id} className="h-12 hover:bg-slate-50/30 transition-colors border-slate-50">
                  <TableCell className="px-4 text-[10px] font-medium text-slate-500">{formatDateShort(expense.date)}</TableCell>
                  <TableCell className="px-4">
                    <div className="font-bold text-[10px] truncate max-w-[120px]">{expense.description}</div>
                  </TableCell>
                  <TableCell className="px-4">
                    <Badge variant="outline" className="text-[8px] font-black uppercase border-slate-200 text-slate-500 rounded-lg px-1.5 py-0">
                      {expense.bank}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 text-right text-[10px] font-mono font-bold text-destructive">
                    -{formatPKR(expense.amount)}
                  </TableCell>
                  <TableCell className="px-4">
                    <div className="flex justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(expense)}
                        className="h-7 w-7 text-slate-300 hover:text-primary transition-colors"
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-slate-300 hover:text-destructive transition-colors"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl max-w-[320px]">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="text-xs font-black uppercase tracking-widest text-primary">Delete Expense?</AlertDialogTitle>
                            <AlertDialogDescription className="text-[10px] font-medium text-slate-500">Remove this expense record? This action cannot be undone.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter className="grid grid-cols-2 gap-2 mt-2">
                            <AlertDialogCancel className="h-10 rounded-xl text-[9px] font-black uppercase m-0">No, Keep</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onDelete(expense.id)} className="h-10 rounded-xl bg-destructive text-white text-[9px] font-black uppercase m-0">Yes, Delete</AlertDialogAction>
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
      <p className="text-[8px] text-slate-300 text-center font-bold uppercase tracking-tighter">
        Click to cycle: Ascending → Descending → Reset.
      </p>
    </div>
  );
}
