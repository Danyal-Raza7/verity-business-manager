
"use client";

import React, { useMemo, useState, useEffect } from "react";
import { Sale, Expense, Asset, IndentingPayment, Indenting, GST_RATE } from "@/lib/types";
import { formatPKR, formatNumberPK } from "@/lib/calculations";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Trophy, 
  TrendingUp, 
  Users, 
  Package, 
  Gem,
  ArrowRight,
  ChevronDown,
  BarChart3,
  Calendar
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

interface HomeDashboardProps {
  sales: Sale[];
  expenses: Expense[];
  assets?: Asset[];
  indentingPayments?: IndentingPayment[];
  indenting?: Indenting[];
}

type DetailView = {
  type: 'product-profit' | 'product-volume' | 'customer-profit' | 'customer-volume';
  name: string;
  period: 'month' | 'year';
} | null;

export function HomeDashboard({ sales = [], expenses = [], assets = [], indentingPayments = [], indenting = [] }: HomeDashboardProps) {
  const isMobile = useIsMobile();
  const [detailView, setDetailView] = useState<DetailView>(null);
  const [selectedMonths, setSelectedMonths] = useState<{ month: number; year: number }[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [selectedTrendYear, setSelectedTrendYear] = useState<number>(new Date().getFullYear());
  const [viewMode, setViewMode] = useState<'month' | 'year'>('month');
  
  const [isTrendYearMenuOpen, setIsTrendYearMenuOpen] = useState(false);

  useEffect(() => {
    const now = new Date();
    setSelectedMonths([{ month: now.getMonth(), year: now.getFullYear() }]);
    setSelectedYears([now.getFullYear()]);
    setSelectedTrendYear(now.getFullYear());
  }, []);

  const monthNames = useMemo(() => ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], []);

  const availableMonths = useMemo(() => {
    const months = [];
    const now = new Date();
    let iterYear = now.getFullYear();
    let iterMonth = now.getMonth();
    const startYear = 2022;

    while (iterYear > startYear || (iterYear === startYear && iterMonth >= 0)) {
      months.push({ year: iterYear, month: iterMonth, label: `${monthNames[iterMonth]} ${iterYear}` });
      iterMonth--;
      if (iterMonth < 0) { iterMonth = 11; iterYear--; }
    }
    return months;
  }, [monthNames]);

  const availableYears = useMemo(() => {
    const years = [];
    const now = new Date();
    for (let y = now.getFullYear(); y >= 2022; y--) { years.push(y); }
    return years;
  }, []);

  const stats = useMemo(() => {
    if (selectedMonths.length === 0 && selectedYears.length === 0) return null;
    const safeSales = sales || [];
    const safeExpenses = expenses || [];
    const safeAssets = assets || [];

    const calculateMetrics = (selectedSales: Sale[], selectedIndenting: Indenting[]) => {
      const productProfitMap = new Map<string, number>();
      const productVolumeMap = new Map<string, number>();
      const customerProfitMap = new Map<string, number>();
      const customerVolumeMap = new Map<string, number>();
      
      let totalSalesVal = 0;
      let totalProfitVal = 0;

      selectedSales.forEach(s => {
        const qty = Number(s.quantity || 0);
        const spu = Number(s.salePricePerUnit || 0);
        const saleVal = qty * spu;
        
        const pExcl = Number(s.profitExclGST || 0);

        totalSalesVal += saleVal;
        totalProfitVal += pExcl;
        
        productProfitMap.set(s.productName, (productProfitMap.get(s.productName) || 0) + pExcl);
        productVolumeMap.set(s.productName, (productVolumeMap.get(s.productName) || 0) + qty);
        customerProfitMap.set(s.customerName, (customerProfitMap.get(s.customerName) || 0) + pExcl);
        customerVolumeMap.set(s.customerName, (customerVolumeMap.get(s.customerName) || 0) + qty);
      });

      // Add indenting commission as profit
      selectedIndenting.forEach(i => {
        const commission = Number(i.quantity || 0) * Number(i.commissionPerUnit || 0);
        totalProfitVal += commission;
        
        // Also contribute to product and customer profit maps
        productProfitMap.set(i.productName, (productProfitMap.get(i.productName) || 0) + commission);
        customerProfitMap.set(i.customerName, (customerProfitMap.get(i.customerName) || 0) + commission);
        // Note: We DO NOT add to volume maps as per user request
      });

      const getTop = (map: Map<string, number>) => {
        if (map.size === 0) return { name: "N/A", value: 0 };
        const sorted = Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
        return { name: sorted[0][0], value: sorted[0][1] };
      };

      return {
        topProfitProduct: getTop(productProfitMap),
        topVolumeProduct: getTop(productVolumeMap),
        topProfitCustomer: getTop(customerProfitMap),
        topVolumeCustomer: getTop(customerVolumeMap),
        totalSales: totalSalesVal,
        totalProfit: totalProfitVal
      };
    };

    const calculateGlobalMetrics = (selectedSales: Sale[], selectedExpenses: Expense[], selectedAssets: Asset[], selectedIndenting: Indenting[]) => {
      let totalSalesVal = 0;
      let totalProfitVal = 0;
      let totalExp = 0;

      selectedSales.forEach(s => {
        const qty = Number(s.quantity || 0);
        const spu = Number(s.salePricePerUnit || 0);
        totalSalesVal += (qty * spu);
        
        const pExcl = Number(s.profitExclGST || 0);
        totalProfitVal += pExcl;
      });

      // Add indenting commission as profit
      selectedIndenting.forEach(i => {
        const commission = Number(i.quantity || 0) * Number(i.commissionPerUnit || 0);
        totalProfitVal += commission;
      });

      totalExp = selectedExpenses.filter(e => !(e.isLoan || e.description.toLowerCase().includes("loan"))).reduce((sum, e) => sum + Number(e.amount || 0), 0);
      
      return {
        totalSales: totalSalesVal,
        totalProfit: totalProfitVal,
        totalExpenses: totalExp
      };
    };

    const filterByMonths = (list: any[]) => list.filter(item => {
      const d = new Date(item.date || item.redeemedDate);
      if (isNaN(d.getTime())) return false;
      return selectedMonths.some(sm => d.getMonth() === sm.month && d.getFullYear() === sm.year);
    });

    const filterByYears = (list: any[]) => list.filter(item => {
      const d = new Date(item.date || item.redeemedDate);
      if (isNaN(d.getTime())) return false;
      return selectedYears.includes(d.getFullYear());
    });

    const monthSales = filterByMonths(safeSales);
    const yearSales = filterByYears(safeSales);

    return {
      month: calculateMetrics(monthSales, filterByMonths(indenting || [])),
      year: calculateMetrics(yearSales, filterByYears(indenting || [])),
      globalMonth: calculateGlobalMetrics(monthSales, filterByMonths(safeExpenses), safeAssets.filter(a => {
        const d = new Date(a.date);
        const rDate = a.redeemedDate ? new Date(a.redeemedDate) : null;
        const isAcquired = selectedMonths.some(sm => d.getMonth() === sm.month && d.getFullYear() === sm.year);
        const isRedeemed = a.isRedeemed && rDate && selectedMonths.some(sm => rDate.getMonth() === sm.month && rDate.getFullYear() === sm.year);
        return isAcquired || isRedeemed;
      }), filterByMonths(indenting || [])),
      globalYear: calculateGlobalMetrics(yearSales, filterByYears(safeExpenses), safeAssets.filter(a => {
        const d = new Date(a.date);
        const rDate = a.redeemedDate ? new Date(a.redeemedDate) : null;
        const isAcquired = selectedYears.includes(d.getFullYear());
        const isRedeemed = a.isRedeemed && rDate && selectedYears.includes(rDate.getFullYear());
        return isAcquired || isRedeemed;
      }), filterByYears(indenting || [])),
      monthSales,
      yearSales
    };
  }, [sales, expenses, assets, selectedMonths, selectedYears]);

  const trendData = useMemo(() => {
    const data = monthNames.map((name) => ({ name, netProfit: 0 }));
    const safeSales = sales || [];
    const safeExpenses = expenses || [];
    const safeAssets = assets || [];

    safeSales.forEach(s => {
      const d = new Date(s.date);
      if (d.getFullYear() === selectedTrendYear) {
        const pExcl = Number(s.profitExclGST || 0);
        data[d.getMonth()].netProfit += pExcl;
      }
    });

    // Add indenting commission to trend data
    (indenting || []).forEach(i => {
      const d = new Date(i.date);
      if (d.getFullYear() === selectedTrendYear) {
        const commission = Number(i.quantity || 0) * Number(i.commissionPerUnit || 0);
        data[d.getMonth()].netProfit += commission;
      }
    });

    safeExpenses.forEach(e => {
      const d = new Date(e.date);
      const isLoan = e.isLoan || e.description.toLowerCase().includes("loan");
      if (d.getFullYear() === selectedTrendYear && !isLoan) data[d.getMonth()].netProfit -= Number(e.amount || 0);
    });

    return data;
  }, [sales, expenses, assets, selectedTrendYear, monthNames]);

  const barChartTicks = useMemo(() => {
    const profits = trendData.map(d => d.netProfit);
    const maxVal = Math.max(...profits, 0);
    const minVal = Math.min(...profits, 0);
    const step = 500000;
    const ticks = [0];
    let pos = step; while (pos <= maxVal + step) { ticks.push(pos); pos += step; }
    let neg = -step; while (neg >= minVal - step) { ticks.push(neg); neg -= step; }
    return ticks.sort((a, b) => a - b);
  }, [trendData]);

  const detailData = useMemo(() => {
    if (!detailView || !stats) return [];
    const relevantSales = detailView.period === 'month' ? stats.monthSales : stats.yearSales;
    return (relevantSales || []).filter(s => 
      detailView.type.startsWith('product') ? s.productName === detailView.name : s.customerName === detailView.name
    );
  }, [detailView, stats]);

  const toggleMonth = (m: { month: number, year: number }) => {
    setSelectedMonths(prev => {
      const exists = prev.find(p => p.month === m.month && p.year === m.year);
      if (exists) return prev.filter(p => !(p.month === m.month && p.year === m.year));
      return [...prev, m];
    });
  };

  const toggleYear = (y: number) => {
    setSelectedYears(prev => prev.includes(y) ? prev.filter(item => item !== y) : [...prev, y]);
  };

  const getMarginStyle = (val: number) => {
    const rounded = Math.round(val);
    if (rounded > 0) return "text-accent";
    if (rounded < 0) return "text-destructive";
    return "text-slate-300";
  };

  if (!stats) return null;

  const currentMetrics = viewMode === 'month' ? stats.month : stats.year;
  const globalMetrics = viewMode === 'month' ? stats.globalMonth : stats.globalYear;

  const COLORS_PRIMARY = ['#263973', '#47D1AF']; // Primary Blue for Profit, Accent Green for Cost
  const COLORS_EXPENSE = ['#47D1AF', '#ef4444']; // Green for Net Profit, Red for Expenses

  const marginPieData = [
    { name: 'Profit', value: Math.max(0, Math.round(globalMetrics.totalProfit)) }, 
    { name: 'Cost Outflow', value: Math.max(0, Math.round(globalMetrics.totalSales - globalMetrics.totalProfit)) }
  ];

  const netProfitVal = globalMetrics.totalProfit - globalMetrics.totalExpenses;
  const expensePieData = [
    { name: 'Net Profit', value: Math.max(0, Math.round(netProfitVal)) },
    { name: 'Expenses', value: Math.max(0, Math.round(globalMetrics.totalExpenses)) }
  ];

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return percent > 0.05 ? (<text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={isMobile ? 7 : 10} fontWeight="900">{`${(percent * 100).toFixed(0)}%`}</text>) : null;
  };

  const pieRadii = isMobile ? { inner: 0, outer: 32 } : { inner: 0, outer: 80 };

  const StatCard = ({ icon: Icon, title, name, value, onClick, isValuation = false, colorClass = "text-primary" }: any) => (
    <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/10 transition-all active:scale-95 group" onClick={onClick}>
      <CardContent className="p-3 md:p-4 flex items-start gap-3 relative">
        <div className={`p-1.5 md:p-2 rounded-xl bg-slate-50 ${colorClass}`}><Icon className="h-3.5 w-3.5 md:h-4 md:w-4" /></div>
        <div className="flex-1 min-w-0">
          <p className="text-[7px] md:text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</p>
          <h4 className="text-[10px] md:text-[11px] font-black text-slate-800 truncate mb-0.5">{name}</h4>
          <p className="text-[9px] md:text-[10px] font-mono font-bold text-primary">{isValuation ? formatPKR(Number(value || 0)) : `${Math.round(Number(value || 0)).toLocaleString()} units`}</p>
        </div>
        <ArrowRight className="h-3 w-3 absolute right-2 bottom-2 md:right-3 md:bottom-3 text-slate-200 group-hover:text-primary transition-colors" />
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="bg-slate-100 p-1 rounded-xl flex gap-1">
            <Button variant={viewMode === 'month' ? "default" : "ghost"} size="sm" onClick={() => setViewMode('month')} className="h-7 text-[9px] font-black uppercase rounded-lg">Monthly</Button>
            <Button variant={viewMode === 'year' ? "default" : "ghost"} size="sm" onClick={() => setViewMode('year')} className="h-7 text-[9px] font-black uppercase rounded-lg">Yearly</Button>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 text-[9px] font-black bg-white rounded-xl gap-2 border-none shadow-sm">
                <Calendar className="h-3 w-3 text-slate-400" />
                {viewMode === 'month' ? (selectedMonths.length === 1 ? availableMonths.find(m => m.month === selectedMonths[0].month && m.year === selectedMonths[0].year)?.label : `Months (${selectedMonths.length})`) : (selectedYears.length === 1 ? selectedYears[0] : `Years (${selectedYears.length})`)}
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="rounded-2xl max-h-[300px] overflow-y-auto p-1 w-48" align="end">
              {viewMode === 'month' ? availableMonths.map(m => (
                <DropdownMenuCheckboxItem key={m.label} checked={!!selectedMonths.find(p => p.month === m.month && p.year === m.year)} onCheckedChange={() => toggleMonth(m)} onSelect={e => e.preventDefault()}>{m.label}</DropdownMenuCheckboxItem>
              )) : availableYears.map(y => (
                <DropdownMenuCheckboxItem key={y} checked={selectedYears.includes(y)} onCheckedChange={() => toggleYear(y)} onSelect={e => e.preventDefault()}>{y}</DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <StatCard icon={Gem} title={`Top Chemical (Profit) - ${viewMode.toUpperCase()}`} name={currentMetrics.topProfitProduct.name} value={currentMetrics.topProfitProduct.value} isValuation onClick={() => currentMetrics.topProfitProduct.name !== 'N/A' && setDetailView({ type: 'product-profit', name: currentMetrics.topProfitProduct.name, period: viewMode })} />
          <StatCard icon={Package} title={`Top Chemical (Vol) - ${viewMode.toUpperCase()}`} name={currentMetrics.topVolumeProduct.name} value={currentMetrics.topVolumeProduct.value} colorClass="text-accent" onClick={() => currentMetrics.topVolumeProduct.name !== 'N/A' && setDetailView({ type: 'product-volume', name: currentMetrics.topVolumeProduct.name, period: viewMode })} />
          <StatCard icon={Trophy} title={`Top Buyer (Profit) - ${viewMode.toUpperCase()}`} name={currentMetrics.topProfitCustomer.name} value={currentMetrics.topProfitCustomer.value} isValuation onClick={() => currentMetrics.topProfitCustomer.name !== 'N/A' && setDetailView({ type: 'customer-profit', name: currentMetrics.topProfitCustomer.name, period: viewMode })} />
          <StatCard icon={Users} title={`Top Buyer (Vol) - ${viewMode.toUpperCase()}`} name={currentMetrics.topVolumeCustomer.name} value={currentMetrics.topVolumeCustomer.value} colorClass="text-accent" onClick={() => currentMetrics.topVolumeCustomer.name !== 'N/A' && setDetailView({ type: 'customer-volume', name: currentMetrics.topVolumeCustomer.name, period: viewMode })} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardContent className="p-5 flex flex-col items-center text-center">
              <div className="text-[7px] md:text-[10px] font-black uppercase tracking-widest text-primary mb-1">Total Sales</div>
              <TrendingUp className="h-4 w-4 text-primary mb-2 opacity-30" />
              <h4 className="text-xs font-black text-primary leading-none">{formatPKR(globalMetrics.totalSales)}</h4>
            </CardContent>
          </Card>
          <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardContent className="p-5 flex flex-col items-center text-center">
              <div className="text-[7px] md:text-[10px] font-black uppercase tracking-widest text-primary mb-1">Total Profit</div>
              <TrendingUp className="h-4 w-4 text-accent mb-2 opacity-30" />
              <h4 className="text-xs font-black text-primary leading-none">{formatPKR(globalMetrics.totalProfit)}</h4>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
        <CardContent className="p-2 md:p-4 space-y-6">
          <div className="grid grid-cols-2 gap-2 md:gap-6">
            <div className="flex flex-col items-center">
              <div className="text-[7px] md:text-[10px] font-black uppercase tracking-widest text-primary mb-1 text-center leading-tight h-5 flex items-center">
                Profit vs Cost ({viewMode === 'month' ? 'Monthly' : 'Yearly'})
              </div>
              <div className="text-[8px] md:text-[12px] font-black text-primary leading-none mb-0.5">{formatPKR(globalMetrics.totalSales)}</div>
              <div className="text-[6px] md:text-[8px] font-black uppercase text-slate-400 tracking-tighter mb-2">Total Sales</div>
              <div className="w-full h-[100px] md:h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={marginPieData} innerRadius={pieRadii.inner} outerRadius={pieRadii.outer} paddingAngle={0} dataKey="value" labelLine={false} label={renderCustomizedLabel} stroke="none">
                      {marginPieData.map((_, i) => <Cell key={`c-${i}`} fill={COLORS_PRIMARY[i % 2]} />)}
                    </Pie>
                    <RechartsTooltip contentStyle={{ fontSize: '9px', borderRadius: '12px' }} formatter={(val) => formatPKR(Number(val))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-col items-center gap-0.5">
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#263973]" />
                  <span className="text-[6px] md:text-[8px] font-black text-slate-500 uppercase">Profit: {formatPKR(globalMetrics.totalProfit)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#47D1AF]" />
                  <span className="text-[6px] md:text-[8px] font-black text-slate-500 uppercase">Cost: {formatPKR(globalMetrics.totalSales - globalMetrics.totalProfit)}</span>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col items-center">
              <div className="text-[7px] md:text-[10px] font-black uppercase tracking-widest text-primary mb-1 text-center leading-tight h-5 flex items-center">
                Net Profit vs Expenses ({viewMode === 'month' ? 'Monthly' : 'Yearly'})
              </div>
              <div className="text-[8px] md:text-[12px] font-black text-primary leading-none mb-0.5">{formatPKR(globalMetrics.totalProfit)}</div>
              <div className="text-[6px] md:text-[8px] font-black uppercase text-slate-400 tracking-tighter mb-2">Gross Profit</div>
              <div className="w-full h-[100px] md:h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={expensePieData} innerRadius={pieRadii.inner} outerRadius={pieRadii.outer} paddingAngle={0} dataKey="value" labelLine={false} label={renderCustomizedLabel} stroke="none">
                      {expensePieData.map((_, i) => <Cell key={`c-${i}`} fill={COLORS_EXPENSE[i % 2]} />)}
                    </Pie>
                    <RechartsTooltip contentStyle={{ fontSize: '9px', borderRadius: '12px' }} formatter={(val) => formatPKR(Number(val))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-col items-center gap-0.5">
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#47D1AF]" />
                  <span className="text-[6px] md:text-[8px] font-black text-slate-500 uppercase">Net Profit: {formatPKR(globalMetrics.totalProfit - globalMetrics.totalExpenses)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#ef4444]" />
                  <span className="text-[6px] md:text-[8px] font-black text-slate-500 uppercase">Expenses: {formatPKR(globalMetrics.totalExpenses)}</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
        <CardHeader className="py-4 px-4 md:px-6 border-b border-slate-50 flex flex-row items-center justify-between space-y-0"><CardTitle className="text-[9px] md:text-[10px] font-black uppercase tracking-widest flex items-center gap-2 text-primary"><BarChart3 className="h-3.5 w-3.5 md:h-4 md:w-4" /> Trend ({selectedTrendYear})</CardTitle><DropdownMenu open={isTrendYearMenuOpen} onOpenChange={setIsTrendYearMenuOpen}><DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="h-6 md:h-7 text-[7px] md:text-[8px] font-black uppercase tracking-widest bg-slate-100 hover:bg-slate-200 rounded-lg px-2 gap-1">Year: {selectedTrendYear} <ChevronDown className="h-3 w-3 opacity-50" /></Button></DropdownMenuTrigger><DropdownMenuContent className="rounded-2xl max-h-[300px] overflow-y-auto p-1 w-32" align="end">{availableYears.map((year) => <DropdownMenuItem key={year} className="text-[10px] font-bold" onClick={() => setSelectedTrendYear(year)}>{year}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu></CardHeader>
        <CardContent className="px-0 py-6 md:px-6"><div className="h-[250px] md:h-[300px] w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={trendData} margin={{ top: 20, right: 10, left: 45, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 700, fill: '#64748b' }} dy={5} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700, fill: '#64748b' }} tickFormatter={(val) => formatNumberPK(val)} ticks={barChartTicks} width={40} /><RechartsTooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }} formatter={(value: number) => [formatPKR(value), 'Net Profit']} /><Bar dataKey="netProfit" fill="#263973" radius={[4, 4, 0, 0]} barSize={20} /></BarChart></ResponsiveContainer></div></CardContent>
      </Card>

      <Dialog open={!!detailView} onOpenChange={(open) => !open && setDetailView(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[800px] rounded-[2rem] p-6 overflow-hidden border-none max-h-[80vh] flex flex-col">
          <DialogHeader className="mb-4"><DialogTitle className="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2"><Gem className="h-4 w-4" /> {detailView?.name}</DialogTitle></DialogHeader>
          <div className="flex-1 overflow-y-auto scrollbar-hide">
            <div className="rounded-2xl border border-slate-100 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-9">
                    <TableHead className="text-[8px] font-black uppercase px-3">Invoice #</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3">{detailView?.type.startsWith('product') ? 'Buyer' : 'Chemical'}</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center">Qty</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right">Sale (Incl. GST)</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-right">Profit (Incl. GST)</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center text-accent">Margin (Incl.)</TableHead>
                    <TableHead className="text-[8px] font-black uppercase px-3 text-center text-primary">Margin (Excl.)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{detailData.map((sale, idx) => { 
                  const q = Math.round(Number(sale.quantity || 0));
                  const spu = Math.round(Number(sale.salePricePerUnit || 0));
                  const totalSale = q * spu * (1 + GST_RATE);
                  const salesExcl = totalSale / (1 + GST_RATE);
                  
                  const pIncl = Math.round(Number(sale.profitInclGST ?? (sale as any).profitAfterGST ?? 0));
                  const pExcl = Math.round(Number(sale.profitExclGST ?? (sale as any).profitBeforeGST ?? 0));
                  
                  const gm = totalSale > 0 ? (pIncl / totalSale) * 100 : 0;
                  const nm = salesExcl > 0 ? (pExcl / salesExcl) * 100 : 0;
                  
                  return (
                    <TableRow key={sale.id + idx} className="h-12 text-[9px]">
                      <TableCell className="px-3 font-bold text-primary">{sale.invoiceNumber || "-"}</TableCell>
                      <TableCell className="px-3 font-bold text-primary truncate max-w-[120px]">{detailView?.type.startsWith('product') ? sale.customerName : sale.productName}</TableCell>
                      <TableCell className="px-3 text-center font-black text-primary">{q}</TableCell>
                      <TableCell className="px-3 text-right font-mono text-slate-500">{formatPKR(totalSale)}</TableCell>
                      <TableCell className="px-3 text-right font-mono font-black text-accent">{formatPKR(pIncl)}</TableCell>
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
    </div>
  );
}
