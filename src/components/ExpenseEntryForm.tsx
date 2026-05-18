"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Expense } from "@/lib/types";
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
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from "@/components/ui/dialog";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Save, PlusCircle, Plus, FileUp, Settings2, Edit2, Trash2, Landmark } from "lucide-react";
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
  category: z.string().min(1, "Please select an expense category"),
  customDescription: z.string().optional(),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  bank: z.string().min(1, "Please select a bank"),
}).refine((data) => {
  if (data.category === "Others" && !data.customDescription) {
    return false;
  }
  return true;
}, {
  message: "Please specify the expense",
  path: ["customDescription"],
});

interface ExpenseEntryFormProps {
  onSubmit: (data: Omit<Expense, "id">) => void;
  onBulkSubmit: (data: Omit<Expense, "id">[]) => void;
  initialData?: Expense | null;
  onCancelEdit?: () => void;
  categoryList: string[];
  onAddCategories: (names: string[]) => void;
  onUpdateCategory: (oldName: string, newName: string) => void;
  onDeleteCategory: (name: string) => void;
  bankList: string[];
  onAddBanks: (names: string[]) => void;
  onUpdateBank: (oldName: string, newName: string) => void;
  onDeleteBank: (name: string) => void;
}

export function ExpenseEntryForm({ 
  onSubmit, 
  onBulkSubmit,
  initialData, 
  onCancelEdit,
  categoryList,
  onAddCategories,
  onUpdateCategory,
  onDeleteCategory,
  bankList,
  onAddBanks,
  onUpdateBank,
  onDeleteBank
}: ExpenseEntryFormProps) {
  const { toast } = useToast();
  const [showManageCategory, setShowManageCategory] = useState(false);
  const [showManageBank, setShowManageBank] = useState(false);
  const [editingItem, setEditingItem] = useState<{ oldName: string; newName: string } | null>(null);
  const [editingBankItem, setEditingBankItem] = useState<{ oldName: string; newName: string } | null>(null);
  const [newValue, setNewValue] = useState("");
  const [newBankValue, setNewBankValue] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [today, setToday] = useState("");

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
      category: "",
      customDescription: "",
      amount: 0,
      bank: bankList[0] || "",
    },
  });

  const selectedCategory = form.watch("category");

  useEffect(() => {
    if (initialData) {
      const isPredefined = categoryList.includes(initialData.description);
      form.reset({
        date: initialData.date,
        category: isPredefined ? initialData.description : "Others",
        customDescription: isPredefined ? "" : initialData.description,
        amount: initialData.amount,
        bank: initialData.bank,
      });
    } else {
      const d = new Date();
      const todayStr = [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0')
      ].join('-');
      form.reset({
        date: todayStr,
        category: "",
        customDescription: "",
        amount: 0,
        bank: bankList[0] || "",
      });
    }
  }, [initialData, form, categoryList, bankList]);

  const handleFormSubmit = (values: z.infer<typeof formSchema>) => {
    const finalDescription = values.category === "Others" ? values.customDescription! : values.category;
    const isLoan = finalDescription.toLowerCase().includes("loan") || values.category === "Loan";
    
    onSubmit({
      date: values.date,
      description: finalDescription,
      amount: values.amount,
      bank: values.bank,
      isLoan: isLoan
    });

    toast({
      title: initialData ? "Expense Updated" : "Expense Recorded",
      description: initialData 
        ? "The expense record has been successfully updated." 
        : "The new expense entry has been successfully recorded.",
    });

    if (!initialData) {
      form.reset({
        date: today,
        category: "",
        customDescription: "",
        amount: 0,
        bank: bankList[0] || "",
      });
    }
  };

  const handleAddNewCategory = () => {
    if (newValue.trim()) {
      onAddCategories([newValue.trim()]);
      form.setValue("category", newValue.trim());
      setNewValue("");
    }
  };

  const handleAddNewBank = () => {
    if (newBankValue.trim()) {
      onAddBanks([newBankValue.trim()]);
      form.setValue("bank", newBankValue.trim());
      setNewBankValue("");
    }
  };

  const getVal = (row: any, keywords: string[]) => {
    const keys = Object.keys(row);
    const key = keys.find(k => {
      const normalizedK = k.toLowerCase().trim();
      return keywords.some(kw => normalizedK === kw.toLowerCase() || normalizedK.includes(kw.toLowerCase()));
    });
    return key ? row[key] : undefined;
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

      const foundCategories = new Set<string>();
      const foundBanks = new Set<string>();

      const parsedExpenses: Omit<Expense, "id">[] = data.map((row: any) => {
        const dateInput = getVal(row, ["date", "timestamp", "time"]);
        const dateStr = parseDateInput(dateInput);
        const description = String(getVal(row, ["expense", "description", "category"]) || "General");
        const bank = String(getVal(row, ["bank", "account"]) || bankList[0] || "");

        if (!categoryList.includes(description) && description !== "Others") foundCategories.add(description);
        if (!bankList.includes(bank)) foundBanks.add(bank);

        return {
          date: dateStr,
          description: description,
          amount: Number(getVal(row, ["amount", "cost", "total"]) || 0),
          bank: bank,
        };
      });

      if (foundCategories.size > 0) onAddCategories(Array.from(foundCategories));
      if (foundBanks.size > 0) onAddBanks(Array.from(foundBanks));

      if (parsedExpenses.length > 0) {
        onBulkSubmit(parsedExpenses);
        toast({
          title: "Import Successful",
          description: `${parsedExpenses.length} expense records have been imported.`,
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
              {initialData ? <Save className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
              {initialData ? "Edit Expense" : "New Expense Entry"}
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
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Date</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          max={today}
                          className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" 
                          {...field} 
                        />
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
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Amount (PKR)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none font-mono px-4" {...field} />
                      </FormControl>
                      <FormMessage className="text-[9px]" />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Expense</FormLabel>
                    <Select 
                      onValueChange={(val) => {
                        if (val === "MANAGE") setShowManageCategory(true);
                        else field.onChange(val);
                      }} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                          <SelectValue placeholder="Select Expense Type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-2xl">
                        {categoryList.map((cat) => (
                          <SelectItem key={cat} value={cat} className="text-[11px]">{cat}</SelectItem>
                        ))}
                        <SelectItem value="Others" className="text-[11px]">Others</SelectItem>
                        <SelectItem value="MANAGE" className="text-[11px] font-black text-accent border-t border-slate-50">
                          <div className="flex items-center gap-2">
                            <Settings2 className="h-3 w-3" /> Manage Categories...
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-[9px]" />
                  </FormItem>
                )}
              />

              {selectedCategory === "Others" && (
                <FormField
                  control={form.control}
                  name="customDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Specify Expense</FormLabel>
                      <FormControl>
                        <Input placeholder="Type custom expense..." className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                      </FormControl>
                      <FormMessage className="text-[9px]" />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="bank"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Bank Account</FormLabel>
                    <Select 
                      onValueChange={(val) => {
                        if (val === "MANAGE") setShowManageBank(true);
                        else field.onChange(val);
                      }} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                          <SelectValue placeholder="Select Bank" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-2xl">
                        {bankList.map((bank) => (
                          <SelectItem key={bank} value={bank} className="text-[11px]">
                            {bank}
                          </SelectItem>
                        ))}
                        <SelectItem value="MANAGE" className="text-[11px] font-black text-accent border-t border-slate-50">
                          <div className="flex items-center gap-2">
                            <Settings2 className="h-3 w-3" /> Manage Banks...
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-[9px]" />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 pt-2">
                {initialData && (
                  <Button type="button" variant="outline" className="flex-1 text-[10px] font-black h-11 rounded-2xl" onClick={onCancelEdit}>
                    Cancel
                  </Button>
                )}
                <Button type="submit" className="flex-1 bg-primary text-white text-[10px] font-black h-11 rounded-2xl uppercase tracking-wider">
                  {initialData ? "Update Expense" : "Record Expense"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Category Management Dialog */}
      <Dialog open={showManageCategory} onOpenChange={setShowManageCategory}>
        <DialogContent className="max-w-[360px] rounded-3xl max-h-[80vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="text-[14px] font-black text-primary uppercase tracking-widest">Manage Categories</DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            <div className="flex gap-2 mb-4">
              <Input 
                placeholder="New category name..." 
                value={newValue} 
                onChange={(e) => setNewValue(e.target.value)}
                className="h-10 rounded-xl bg-slate-50 border-none px-3 text-[11px]"
              />
              <Button size="icon" className="shrink-0 h-10 w-10 bg-primary rounded-xl" onClick={handleAddNewCategory}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {categoryList.map((name) => (
              <div key={name} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                {editingItem?.oldName === name ? (
                  <div className="flex-1 flex gap-2">
                    <Input 
                      value={editingItem.newName}
                      onChange={(e) => setEditingItem({ ...editingItem, newName: e.target.value })}
                      className="h-8 rounded-lg bg-white border-slate-200 text-[11px]"
                    />
                    <Button size="sm" className="h-8 bg-accent text-primary font-bold text-[10px]" onClick={() => {
                      onUpdateCategory(editingItem.oldName, editingItem.newName);
                      setEditingItem(null);
                    }}>Save</Button>
                  </div>
                ) : (
                  <>
                    <span className="text-[11px] font-bold truncate max-w-[180px]">{name}</span>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => setEditingItem({ oldName: name, newName: name })}>
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/50 hover:text-destructive" onClick={() => onDeleteCategory(name)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" className="w-full text-[10px] font-black h-10 rounded-xl" onClick={() => setShowManageCategory(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bank Management Dialog */}
      <Dialog open={showManageBank} onOpenChange={setShowManageBank}>
        <DialogContent className="max-w-[360px] rounded-3xl max-h-[80vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="text-[14px] font-black text-primary uppercase tracking-widest flex items-center gap-2">
              <Landmark className="h-4 w-4" /> Manage Banks
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            <div className="flex gap-2 mb-4">
              <Input 
                placeholder="New bank name..." 
                value={newBankValue} 
                onChange={(e) => setNewBankValue(e.target.value)}
                className="h-10 rounded-xl bg-slate-50 border-none px-3 text-[11px]"
              />
              <Button size="icon" className="shrink-0 h-10 w-10 bg-primary rounded-xl" onClick={handleAddNewBank}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {bankList.map((name) => (
              <div key={name} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                {editingBankItem?.oldName === name ? (
                  <div className="flex-1 flex gap-2">
                    <Input 
                      value={editingBankItem.newName}
                      onChange={(e) => setEditingBankItem({ ...editingBankItem, newName: e.target.value })}
                      className="h-8 rounded-lg bg-white border-slate-200 text-[11px]"
                    />
                    <Button size="sm" className="h-8 bg-accent text-primary font-bold text-[10px]" onClick={() => {
                      onUpdateBank(editingBankItem.oldName, editingBankItem.newName);
                      setEditingBankItem(null);
                    }}>Save</Button>
                  </div>
                ) : (
                  <>
                    <span className="text-[11px] font-bold truncate max-w-[180px]">{name}</span>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => setEditingBankItem({ oldName: name, newName: name })}>
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/50 hover:text-destructive" onClick={() => onDeleteBank(name)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" className="w-full text-[10px] font-black h-10 rounded-xl" onClick={() => setShowManageBank(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
