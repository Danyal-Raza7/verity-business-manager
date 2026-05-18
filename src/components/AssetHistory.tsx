"use client";

import React, { useState, useMemo } from "react";
import { Asset } from "@/lib/types";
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
import { Briefcase, Edit2, Trash2, ChevronUp, ChevronDown, CheckCircle2, FileSpreadsheet } from "lucide-react";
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

interface AssetHistoryProps {
  assets: Asset[];
  onEdit: (asset: Asset) => void;
  onDelete: (id: string) => void;
  onDeleteAll?: () => void;
  onExport: () => void;
  showRedeem?: boolean;
  onRedeem?: (asset: Asset) => void;
}

type SortKey = keyof Asset;
type SortDirection = 'asc' | 'desc' | null;

export function AssetHistory({ 
  assets = [], 
  onEdit, 
  onDelete, 
  onDeleteAll, 
  onExport,
  showRedeem = false, 
  onRedeem 
}: AssetHistoryProps) {
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection } | null>({ key: 'date', direction: 'desc' });

  const sortedAssets = useMemo(() => {
    let list = [...assets];
    if (sortConfig && sortConfig.direction) {
      list.sort((a: any, b: any) => {
        let valA = a[sortConfig.key];
        let valB = b[sortConfig.key];
        
        if (sortConfig.key === 'date') {
          const timeA = new Date(valA).getTime();
          const timeB = new Date(valB).getTime();
          return sortConfig.direction === 'asc' ? timeA - timeB : timeB - timeA;
        }

        if (typeof valA === 'number') return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
        return sortConfig.direction === 'asc' ? String(valA).localeCompare(String(valB)) : String(valB).localeCompare(String(valA));
      });
    }
    return list;
  }, [assets, sortConfig]);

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
        <h3 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
          <Briefcase className="h-3 w-3" /> Asset Inventory
        </h3>
        <div className="flex items-center gap-2">
          {assets.length > 0 && onDeleteAll && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black text-destructive/50 hover:text-destructive hover:bg-destructive/5 p-0 px-2 rounded-lg">
                  <Trash2 className="h-3 w-3 mr-1" />
                  Clear All
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-sm font-black text-primary uppercase tracking-widest">Delete All Assets?</AlertDialogTitle>
                  <AlertDialogDescription className="text-[11px] font-medium text-slate-500">
                    This will permanently delete all {assets.length} asset records. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                  <AlertDialogCancel className="rounded-xl h-10 text-[10px] font-black uppercase border-slate-100">Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onDeleteAll} className="bg-destructive text-white hover:bg-destructive/90 rounded-xl h-10 text-[10px] font-black uppercase">
                    Delete All Assets
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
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
        <Table className="min-w-[800px]">
          <TableHeader>
            <TableRow className="bg-slate-50/50 h-10 border-none">
              <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter">
                <SortButton columnKey="date" label="Date" />
              </TableHead>
              <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter">
                <SortButton columnKey="type" label="Asset Type" />
              </TableHead>
              <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter">
                <SortButton columnKey="bank" label="Bank" />
              </TableHead>
              <TableHead className="text-[9px] font-black px-4 uppercase tracking-tighter">
                <SortButton columnKey="amount" label="Value" className="justify-end" />
              </TableHead>
              <TableHead className="text-[9px] font-black px-4 text-right uppercase tracking-tighter">Received</TableHead>
              <TableHead className="text-[9px] font-black px-4 text-center uppercase tracking-tighter">Outcome</TableHead>
              <TableHead className="text-[9px] font-black px-4 text-center uppercase tracking-tighter">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedAssets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-[10px] text-slate-400 font-bold uppercase tracking-widest">No assets recorded.</TableCell>
              </TableRow>
            ) : (
              sortedAssets.map((asset) => {
                const isLoss = asset.isRedeemed && !asset.isProfit;
                const isGain = asset.isRedeemed && asset.isProfit;

                return (
                  <TableRow 
                    key={asset.id} 
                    className={cn(
                      "h-12 hover:bg-slate-50/30 transition-colors border-slate-50", 
                      isLoss && "bg-destructive/10 text-destructive hover:bg-destructive/15",
                      isGain && "bg-accent/5 hover:bg-accent/10"
                    )}
                  >
                    <TableCell className="px-4 text-[10px] font-medium text-slate-500">{formatDateShort(asset.date)}</TableCell>
                    <TableCell className="px-4 font-bold text-[10px] truncate max-w-[120px]">{asset.type}</TableCell>
                    <TableCell className="px-4">
                      <Badge variant="outline" className={cn("text-[8px] font-black uppercase rounded-lg px-1.5 py-0", isLoss ? "border-destructive/30 text-destructive" : "border-slate-200")}>
                        {asset.bank}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 text-right text-[10px] font-mono font-bold">{formatPKR(asset.amount)}</TableCell>
                    <TableCell className="px-4 text-right text-[10px] font-mono font-black">
                      {asset.isRedeemed ? formatPKR(asset.redeemedAmount || 0) : "-"}
                    </TableCell>
                    <TableCell className="px-4 text-center">
                      {asset.isRedeemed ? (
                        <div className="flex flex-col items-center">
                          <span className="text-[8px] font-black uppercase tracking-tighter">
                            {asset.isProfit ? "Profit" : "Loss"}
                          </span>
                          <span className="text-[10px] font-mono font-bold">
                            {formatPKR(Math.abs(asset.gainLoss || 0))}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[8px] text-slate-300 font-bold uppercase">Active</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4">
                      <div className="flex justify-center gap-1">
                        {showRedeem && !asset.isRedeemed && onRedeem && (
                          <Button variant="ghost" size="icon" onClick={() => onRedeem(asset)} className="h-7 w-7 text-accent hover:text-accent/80"><CheckCircle2 className="h-3 w-3" /></Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => onEdit(asset)} className="h-7 w-7 text-slate-300 hover:text-primary"><Edit2 className="h-3 w-3" /></Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-300 hover:text-destructive"><Trash2 className="h-3 w-3" /></Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl max-w-[320px]">
                            <AlertDialogHeader>
                              <AlertDialogTitle className="text-xs font-black uppercase tracking-widest text-primary">Delete Asset?</AlertDialogTitle>
                              <AlertDialogDescription className="text-[10px] font-medium text-slate-500">Remove this asset entry? This action cannot be undone.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter className="grid grid-cols-2 gap-2 mt-2">
                              <AlertDialogCancel className="h-10 rounded-xl text-[9px] font-black uppercase m-0">No, Back</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDelete(asset.id)} className="h-10 rounded-xl bg-destructive text-white text-[9px] font-black uppercase m-0">Yes, Delete</AlertDialogAction>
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
      <p className="text-[8px] text-slate-300 text-center font-bold uppercase tracking-tighter">Click headers to cycle: Asc → Desc → Reset.</p>
    </div>
  );
}
