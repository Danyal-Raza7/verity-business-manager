"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Asset } from "@/lib/types";
import { parseDateInput } from "@/lib/calculations";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Landmark, PlusCircle, Save, Settings2, Plus, Edit2, Trash2, Briefcase, FileUp } from "lucide-react";
import * as XLSX from 'xlsx';
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  date: z.string().min(1, "Date is required").refine((val) => {
    const today = new Date();
    const todayStr = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0')
    ].join('-');
    return val <= todayStr;
  }, "Date cannot be in the future"),
  type: z.string().min(1, "Asset type is required"),
  bank: z.string().min(1, "Bank is required"),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
});

interface AssetEntryFormProps {
  onSubmit: (data: Omit<Asset, "id" | "isRedeemed">) => void;
  onBulkSubmit: (data: Omit<Asset, "id" | "isRedeemed">[]) => void;
  initialData?: Asset | null;
  onCancelEdit?: () => void;
  typeList: string[];
  bankList: string[];
  onAddTypes: (names: string[]) => void;
  onUpdateType: (old: string, n: string) => void;
  onDeleteType: (n: string) => void;
  onAddBanks: (names: string[]) => void;
  onManageBanks: () => void;
}

export function AssetEntryForm({ 
  onSubmit, 
  onBulkSubmit,
  initialData, 
  onCancelEdit, 
  typeList, 
  bankList, 
  onAddTypes, 
  onUpdateType, 
  onDeleteType,
  onAddBanks,
  onManageBanks
}: AssetEntryFormProps) {
  const { toast } = useToast();
  const [showManageType, setShowManageType] = useState(false);
  const [newValue, setNewValue] = useState("");
  const [editingItem, setEditingItem] = useState<{ oldName: string; newName: string } | null>(null);
  const [today, setToday] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const d = new Date();
    setToday([
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0')
    ].join('-'));
  }, []);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: new Date().toISOString().split("T")[0],
      type: "",
      bank: bankList[0] || "",
      amount: 0,
    },
  });

  useEffect(() => {
    const d = new Date();
    const todayStr = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0')
    ].join('-');

    if (initialData) {
      form.reset({
        date: initialData.date,
        type: initialData.type,
        bank: initialData.bank,
        amount: initialData.amount,
      });
    } else {
      form.reset({
        date: todayStr,
        type: "",
        bank: bankList[0] || "",
        amount: 0,
      });
    }
  }, [initialData, form, bankList]);

  const handleAddNewType = () => {
    if (newValue.trim()) {
      onAddTypes([newValue.trim()]);
      form.setValue("type", newValue.trim());
      setNewValue("");
    }
  };

  const onInternalSubmit = (data: z.infer<typeof formSchema>) => {
    onSubmit(data);
    toast({
      title: initialData ? "Asset Updated" : "Asset Recorded",
      description: initialData 
        ? "The asset record has been successfully updated." 
        : "The new asset entry has been successfully recorded.",
    });
    
    if (!initialData) {
      form.reset({
        date: today,
        type: "",
        bank: bankList[0] || "",
        amount: 0,
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const bstr = event.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);

      const foundTypes = new Set<string>();
      const foundBanks = new Set<string>();

      const parsedAssets: Omit<Asset, "id" | "isRedeemed">[] = data.map((row: any) => {
        const getVal = (keywords: string[]) => {
          const keys = Object.keys(row);
          const key = keys.find(k => {
            const normalizedK = k.toLowerCase().trim();
            return keywords.some(kw => normalizedK === kw.toLowerCase() || normalizedK.includes(kw.toLowerCase()));
          });
          return key ? row[key] : undefined;
        };

        const dateInput = getVal(["date", "timestamp", "time"]);
        const dateStr = parseDateInput(dateInput);
        const type = String(getVal(["type", "asset", "category", "description"]) || "General Asset");
        const bank = String(getVal(["bank", "source", "account"]) || bankList[0] || "");
        const amount = Number(getVal(["amount", "value", "valuation", "cost"]) || 0);

        if (!typeList.includes(type)) foundTypes.add(type);
        if (!bankList.includes(bank)) foundBanks.add(bank);

        return {
          date: dateStr,
          type: type,
          bank: bank,
          amount: amount,
        };
      });

      if (foundTypes.size > 0) onAddTypes(Array.from(foundTypes));
      if (foundBanks.size > 0) onAddBanks(Array.from(foundBanks));

      if (parsedAssets.length > 0) {
        onBulkSubmit(parsedAssets);
        toast({
          title: "Import Successful",
          description: `${parsedAssets.length} asset records have been imported.`,
        });
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsBinaryString(file);
  };

  return (
    <>
      <Card className="shadow-lg border-none bg-white rounded-3xl">
        <CardHeader className="py-4 px-6">
          <CardTitle className="flex items-center justify-between text-[12px] font-black uppercase tracking-widest text-primary">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              {initialData ? "Edit Asset Record" : "New Asset Entry"}
            </div>
            {!initialData && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 text-[9px] gap-1 px-2 border border-slate-100 rounded-xl"
                onClick={() => fileInputRef.current?.click()}
              >
                <FileUp className="h-3 w-3" /> Import
              </Button>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              accept=".xlsx, .xls, .csv" 
              className="hidden" 
            />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onInternalSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Date</FormLabel>
                      <FormControl>
                        <Input type="date" max={today} className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                      </FormControl>
                      <FormMessage className="text-[9px]" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Valuation (PKR)</FormLabel>
                      <FormControl>
                        <Input type="number" step="1" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                      </FormControl>
                      <FormMessage className="text-[9px]" />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Asset Type</FormLabel>
                    <Select 
                      onValueChange={(val) => val === "MANAGE" ? setShowManageType(true) : field.onChange(val)} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                          <SelectValue placeholder="Select Asset Type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-2xl">
                        {typeList.map((t) => (
                          <SelectItem key={t} value={t} className="text-[11px]">{t}</SelectItem>
                        ))}
                        <SelectItem value="MANAGE" className="text-[11px] font-black text-accent border-t border-slate-50">
                          <Settings2 className="h-3 w-3 inline mr-2" /> Manage Types...
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-[9px]" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="bank"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Bank Source</FormLabel>
                    <Select 
                      onValueChange={(val) => val === "MANAGE" ? onManageBanks() : field.onChange(val)} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                          <SelectValue placeholder="Select Bank" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-2xl">
                        {bankList.map((b) => (
                          <SelectItem key={b} value={b} className="text-[11px]">{b}</SelectItem>
                        ))}
                        <SelectItem value="MANAGE" className="text-[11px] font-black text-accent border-t border-slate-50">
                          <Landmark className="h-3 w-3 inline mr-2" /> Manage Banks...
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-[9px]" />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 pt-2">
                {initialData && (
                  <Button type="button" variant="outline" className="flex-1 text-[10px] font-black h-11 rounded-2xl" onClick={onCancelEdit}>Cancel</Button>
                )}
                <Button type="submit" className="flex-1 bg-primary text-white text-[10px] font-black h-11 rounded-2xl uppercase tracking-wider">
                  {initialData ? "Update Asset" : "Record Asset"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Dialog open={showManageType} onOpenChange={setShowManageType}>
        <DialogContent className="max-w-[360px] rounded-3xl max-h-[80vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="text-[14px] font-black text-primary uppercase tracking-widest">Manage Asset Types</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            <div className="flex gap-2 mb-4">
              <Input placeholder="New type..." value={newValue} onChange={(e) => setNewValue(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none px-3 text-[11px]" />
              <Button size="icon" className="shrink-0 h-10 w-10 bg-primary rounded-xl" onClick={handleAddNewType}><Plus className="h-4 w-4" /></Button>
            </div>
            {typeList.map((t) => (
              <div key={t} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                {editingItem?.oldName === t ? (
                  <div className="flex-1 flex gap-2">
                    <Input value={editingItem.newName} onChange={(e) => setEditingItem({ ...editingItem, newName: e.target.value })} className="h-8 rounded-lg bg-white border-slate-200 text-[11px]" />
                    <Button size="sm" className="h-8 bg-accent text-primary font-bold text-[10px]" onClick={() => { onUpdateType(editingItem.oldName, editingItem.newName); setEditingItem(null); }}>Save</Button>
                  </div>
                ) : (
                  <>
                    <span className="text-[11px] font-bold truncate">{t}</span>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => setEditingItem({ oldName: t, newName: t })}><Edit2 className="h-3 w-3" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/50 hover:text-destructive" onClick={() => onDeleteType(t)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" className="w-full text-[10px] font-black h-10 rounded-xl" onClick={() => setShowManageType(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
