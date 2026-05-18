"use client";

import React, { useMemo, useState, useEffect } from "react";
import { Sale, Expense, Asset, IndentingPayment, Indenting, GST_RATE } from "@/lib/types";
import { formatPKR } from "@/lib/calculations";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { BarChart3, ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface MonthlySummaryProps {
  sales: Sale[];
  expenses: Expense[];
  assets?: Asset[];
  indentingPayments?: IndentingPayment[];
  indenting?: Indenting[];
}

type SortKey = 'month' | 'sales' | 'profit' | 'expenses' | 'netProfit' | 'gm' | 'nm';
type SortDirection = 'asc' | 'desc' | null;

export function MonthlySummary({ sales = [], expenses = [], assets = [], indentingPayments = [], indenting = [] }: MonthlySummaryProps) {
  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'month', direction: 'desc' });

  useEffect(() => {
    setCurrentDate(new Date());
  }, []);

  const summaryData = useMemo(() => {
    if (!currentDate) return [];

    const safeSales = sales || [];
    const safeExpenses = expenses || [];
    const safeAssets = assets || [];

    const getMonthKey = (dateStr: string) => {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return null;
      return `${d.getFullYear()}-${d.getMonth()}`;
    };

    const monthStatsMap: Record<string, { 
      totalSaleIncl: number, 
      profitExcl: number, 
      profitIncl: number, 
      baseExp: number, 
      assetExp: number,
      assetGain: number
    }> = {};

    const getOrInit = (key: string) => {
      if (!monthStatsMap[key]) {
        monthStatsMap[key] = { totalSaleIncl: 0, profitExcl: 0, profitIncl: 0, baseExp: 0, assetExp: 0, assetGain: 0 };
      }
      return monthStatsMap[key];
    };

    safeSales.forEach(sale => {
      const key = getMonthKey(sale.date);
      if (!key) return;
      const stats = getOrInit(key);
      const qty = Number(sale.quantity || 0);
      const spu = Number(sale.salePricePerUnit || 0);
      const isNonGst = sale.isNonGst || false;
      
      const pExcl = Number(sale.profitExclGST || 0);
      const totalSale = isNonGst ? (qty * spu) : (qty * spu * 1.18);

      stats.totalSaleIncl += totalSale;
      stats.profitExcl += pExcl;
      stats.profitIncl += pExcl;
    });

    safeExpenses.forEach(exp => {
      const key = getMonthKey(exp.date);
      const isLoan = exp.isLoan || exp.description.toLowerCase().includes("loan");
      if (!key || isLoan) return;
      getOrInit(key).baseExp += Number(exp.amount || 0);
    });

    // Add indenting commission as profit
    (indenting || []).forEach(i => {
      const key = getMonthKey(i.date);
      if (!key) return;
      const stats = getOrInit(key);
      const commission = Number(i.quantity || 0) * Number(i.commissionPerUnit || 0);
      stats.profitExcl += commission;
      stats.profitIncl += commission;
    });

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const allMonthKeys = Object.keys(monthStatsMap);

    let data = allMonthKeys.map(key => {
      const [year, month] = key.split('-').map(Number);
      const stats = monthStatsMap[key];
      
      const totalSalesExcl = Number(stats.totalSaleIncl || 0);
      const finalProfitExcl = Number(stats.profitExcl || 0);
      const finalExpenses = Number(stats.baseExp || 0);
      
      const netProfitExcl = finalProfitExcl - finalExpenses;

      // Denominator for Margin is always Revenue (Sales)
      const rawGM = totalSalesExcl !== 0 ? (finalProfitExcl / totalSalesExcl) * 100 : 0;
      const rawNM = totalSalesExcl !== 0 ? (netProfitExcl / totalSalesExcl) * 100 : 0;

      return {
        key,
        year,
        monthIndex: month,
        monthLabel: `${monthNames[month]}. ${year.toString().slice(-2)}'`,
        salesExcl: totalSalesExcl,
        profitExcl: finalProfitExcl,
        expenses: finalExpenses,
        netProfit: netProfitExcl,
        avgGrossMargin: rawGM,
        avgNetMargin: rawNM,
      };
    });

    if (sortConfig.direction) {
      data.sort((a, b) => {
        let valA: any;
        let valB: any;
        switch (sortConfig.key) {
          case 'month': valA = a.year * 12 + a.monthIndex; valB = b.year * 12 + b.monthIndex; break;
          case 'sales': valA = a.salesExcl; valB = b.salesExcl; break;
          case 'profit': valA = a.profitExcl; valB = b.profitExcl; break;
          case 'expenses': valA = a.expenses; valB = b.expenses; break;
          case 'netProfit': valA = a.netProfit; valB = b.netProfit; break;
          case 'gm': valA = a.avgGrossMargin; valB = b.avgGrossMargin; break;
          case 'nm': valA = a.avgNetMargin; valB = b.avgNetMargin; break;
          default: return 0;
        }
        if (valA === valB) return 0;
        return sortConfig.direction === 'asc' ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
      });
    }

    return data;
  }, [sales, expenses, assets, currentDate, sortConfig]);

  const totals = useMemo(() => {
    if (summaryData.length === 0) return null;
    const sales = summaryData.reduce((sum, row) => sum + row.salesExcl, 0);
    const profit = summaryData.reduce((sum, row) => sum + row.profitExcl, 0);
    const expenses = summaryData.reduce((sum, row) => sum + row.expenses, 0);
    const netProfit = summaryData.reduce((sum, row) => sum + row.netProfit, 0);
    const avgMargin = summaryData.reduce((sum, row) => sum + row.avgNetMargin, 0) / summaryData.length;
    return { sales, profit, expenses, netProfit, avgMargin };
  }, [summaryData]);

  const handleSort = (key: SortKey) => {
    setSortConfig(prev => {
      // Loop: null -> asc -> desc -> null
      if (prev.key !== key || !prev.direction) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return { key, direction: null };
    });
  };

  const SortButton = ({ columnKey, label, className }: { columnKey: SortKey, label: string, className?: string }) => (
    <div className={cn("flex items-center gap-1 cursor-pointer group", className)} onClick={() => handleSort(columnKey)}>
      {label}
      <div className="flex flex-col -space-y-1 opacity-30 group-hover:opacity-100 transition-opacity">
        <ChevronUp className={cn("h-2 w-2", sortConfig.key === columnKey && sortConfig.direction === 'asc' && "text-primary opacity-100")} />
        <ChevronDown className={cn("h-2 w-2", sortConfig.key === columnKey && sortConfig.direction === 'desc' && "text-primary opacity-100")} />
      </div>
    </div>
  );

  return (
    <Card className="border-none shadow-xl shadow-slate-200/50 bg-white rounded-3xl overflow-hidden">
      <CardHeader className="py-4 px-6 border-b border-slate-50">
        <CardTitle className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2 text-primary">
          <BarChart3 className="h-3.5 w-3.5" /> Monthly Financial Spreadsheet
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table className="min-w-[750px]">
            <TableHeader>
              <TableRow className="bg-slate-50/50 h-10 hover:bg-slate-50/50 border-none">
                <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter">
                  <div className="flex items-center gap-1 cursor-pointer group" onClick={() => handleSort('month')}>
                    Month <div className="flex flex-col -space-y-1 opacity-30 group-hover:opacity-100 transition-opacity"><ChevronUp className={cn("h-2 w-2", sortConfig.key === 'month' && sortConfig.direction === 'asc' && "text-primary opacity-100")} /><ChevronDown className={cn("h-2 w-2", sortConfig.key === 'month' && sortConfig.direction === 'desc' && "text-primary opacity-100")} /></div>
                  </div>
                </TableHead>
                <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter">
                  <SortButton columnKey="sales" label="Sales" className="justify-end" />
                </TableHead>
                <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter">
                  <SortButton columnKey="profit" label="Profit" className="justify-end" />
                </TableHead>
                <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter">
                  <SortButton columnKey="expenses" label="Expenses" className="justify-end" />
                </TableHead>
                <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter">
                  <SortButton columnKey="netProfit" label="Net Profit" className="justify-end" />
                </TableHead>
                <TableHead className="text-[9px] font-black px-4 text-center uppercase tracking-tighter text-primary">
                  <SortButton columnKey="nm" label="Margin" className="justify-center" />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!currentDate || summaryData.length === 0 ? (<TableRow><TableCell colSpan={7} className="text-center py-10 text-[10px] text-slate-400 font-bold uppercase tracking-widest">{!currentDate ? "Loading..." : "No data available."}</TableCell></TableRow>) : (
                summaryData.map((row, idx) => {
                  const nmVal = Math.round(row.avgNetMargin || 0);

                  return (
                    <TableRow key={idx} className="h-11 hover:bg-slate-50/30 transition-colors border-slate-50">
                      <TableCell className="px-4 text-[10px] font-black text-primary whitespace-nowrap">{row.monthLabel}</TableCell>
                      <TableCell className="px-4 text-right text-[10px] font-mono text-slate-500">{formatPKR(row.salesExcl || 0)}</TableCell>
                      <TableCell className="px-4 text-right text-[10px] font-mono text-slate-700 font-bold">{formatPKR(row.profitExcl || 0)}</TableCell>
                      <TableCell className="px-4 text-right text-[10px] font-mono text-destructive">-{formatPKR(row.expenses || 0)}</TableCell>
                      <TableCell className={`px-4 text-right text-[10px] font-mono font-black ${row.netProfit > 0 ? 'text-accent' : row.netProfit < 0 ? 'text-destructive' : 'text-slate-300'}`}>{formatPKR(row.netProfit || 0)}</TableCell>
                      <TableCell className={cn("px-4 text-center text-[10px] font-black", 
                        nmVal > 0 ? "text-accent" : nmVal < 0 ? "text-destructive" : "text-slate-300"
                      )}>
                        {nmVal}%
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
            {totals && (
              <TableFooter className="bg-slate-50/80 border-t-2 border-slate-100">
                <TableRow className="h-12 hover:bg-slate-50/80">
                  <TableCell className="px-4 text-[10px] font-black uppercase text-slate-500 tracking-widest">Closing Summary</TableCell>
                  <TableCell className="px-4 text-right text-[10px] font-mono font-black text-slate-700">{formatPKR(totals.sales)}</TableCell>
                  <TableCell className="px-4 text-right text-[10px] font-mono font-black text-primary">{formatPKR(totals.profit)}</TableCell>
                  <TableCell className="px-4 text-right text-[10px] font-mono font-black text-destructive">-{formatPKR(totals.expenses)}</TableCell>
                  <TableCell className={`px-4 text-right text-[10px] font-mono font-black ${totals.netProfit > 0 ? 'text-accent' : totals.netProfit < 0 ? 'text-destructive' : 'text-slate-300'}`}>{formatPKR(totals.netProfit)}</TableCell>
                  <TableCell className={cn("px-4 text-center text-[10px] font-black", 
                    totals.avgMargin > 0 ? "text-accent" : totals.avgMargin < 0 ? "text-destructive" : "text-slate-300"
                  )}>
                    {Math.round(totals.avgMargin)}%
                  </TableCell>
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
