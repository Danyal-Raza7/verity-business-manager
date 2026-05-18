"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Purchase } from "@/lib/types";
import { calculatePurchaseCosts, formatPKR, parseDateInput } from "@/lib/calculations";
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
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { PlusCircle, Save, Loader2, ShoppingCart, Settings2, FileUp, Plus, Edit2, Trash2 } from "lucide-react";
import * as XLSX from 'xlsx';
import { useToast } from "@/hooks/use-toast";

interface PurchaseEntryFormProps {
  onSubmit: (data: Omit<Purchase, "id" | "totalCostExclGST" | "totalCostInclGST" | "isPaid">) => void;
  onBulkSubmit: (data: Omit<Purchase, "id" | "totalCostExclGST" | "totalCostInclGST" | "isPaid">[]) => void;
  initialData?: Purchase | null;
  onCancelEdit?: () => void;
  isProcessing?: boolean;
  vendorList: string[];
  productList: string[];
  onAddVendors: (names: string[]) => void;
  onUpdateVendor: (oldName: string, newName: string) => void;
  onDeleteVendor: (name: string) => void;
  onAddProducts: (names: string[]) => void;
  onUpdateProduct: (oldName: string, newName: string) => void;
  onDeleteProduct: (name: string) => void;
  existingDCNumbers?: string[];
}

export function PurchaseEntryForm({ 
  onSubmit, 
  onBulkSubmit,
  initialData, 
  onCancelEdit, 
  isProcessing = false,
  vendorList,
  productList,
  onAddVendors,
  onUpdateVendor,
  onDeleteVendor,
  onAddProducts,
  onUpdateProduct,
  onDeleteProduct,
  existingDCNumbers = []
}: PurchaseEntryFormProps) {
  const { toast } = useToast();
  const [showManageVendor, setShowManageVendor] = useState(false);
  const [showManageProduct, setShowManageProduct] = useState(false);
  const [editingItem, setEditingItem] = useState<{ oldName: string; newName: string } | null>(null);
  const [newValue, setNewValue] = useState("");
  const [isManualDC, setIsManualDC] = useState(false);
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

  const sortedDCs = useMemo(() => {
    const unique = Array.from(new Set(existingDCNumbers));
    return unique.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  }, [existingDCNumbers]);

  const formSchema = useMemo(() => z.object({
    date: z.string().min(1, "Date is required").refine((val) => {
      const todayDate = new Date();
      const todayStr = [
        todayDate.getFullYear(),
        String(todayDate.getMonth() + 1).padStart(2, '0'),
        String(todayDate.getDate()).padStart(2, '0')
      ].join('-');
      return val <= todayStr;
    }, "Date cannot be in the future"),
    vendorName: z.string().min(1, "Vendor name is required"),
    productName: z.string().min(1, "Product name is required"),
    dcNumber: z.string().optional(),
    quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
    costPerUnit: z.coerce.number().min(0, "Cost per unit must be 0 or more"),
    isNonGst: z.boolean().default(false),
  }), []);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { date: new Date().toISOString().split("T")[0], vendorName: "", productName: "", dcNumber: "", quantity: 1, costPerUnit: 0, isNonGst: false },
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
        vendorName: initialData.vendorName, 
        productName: initialData.productName, 
        dcNumber: initialData.dcNumber || "", 
        quantity: initialData.quantity, 
        costPerUnit: initialData.costPerUnit,
        isNonGst: initialData.isNonGst || false
      });
      setIsManualDC(true);
    } else {
      form.reset({ date: todayStr, vendorName: "", productName: "", dcNumber: "", quantity: 1, costPerUnit: 0, isNonGst: false });
      setIsManualDC(false);
    }
  }, [initialData, form]);

  const onInternalSubmit = (data: z.infer<typeof formSchema>) => {
    onSubmit(data);
    toast({
      title: initialData ? "Purchase Updated" : "Purchase Recorded",
      description: initialData 
        ? "The purchase record has been successfully updated." 
        : "The new purchase entry has been successfully recorded.",
    });
    
    if (!initialData) {
      form.reset({
        date: today,
        vendorName: "",
        productName: "",
        dcNumber: "",
        quantity: 1,
        costPerUnit: 0,
        isNonGst: false,
      });
      setIsManualDC(false);
    }
  };

  const watchValues = form.watch(["quantity", "costPerUnit", "isNonGst"]);
  const { totalCostExclGST, totalCostInclGST, netPayable } = calculatePurchaseCosts(
    watchValues[0] || 0, 
    watchValues[1] || 0,
    watchValues[2] as boolean
  );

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

      const foundVendors = new Set<string>();
      const foundProducts = new Set<string>();

      const parsedPurchases: Omit<Purchase, "id" | "totalCostExclGST" | "totalCostInclGST" | "isPaid">[] = data.map((row: any) => {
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
        const vendor = String(getVal(["vendor", "supplier", "seller"]) || "General Vendor");
        const product = String(getVal(["product", "item", "chemical"]) || "General Item");
        const dc = String(getVal(["dc number", "dc", "delivery challan"]) || "");

        if (!vendorList.includes(vendor)) foundVendors.add(vendor);
        if (!productList.includes(product)) foundProducts.add(product);

        return {
          date: dateStr,
          vendorName: vendor,
          productName: product,
          dcNumber: dc,
          quantity: Number(getVal(["quantity", "qty", "units"]) || 1),
          costPerUnit: Number(getVal(["cost", "unit cost", "purchase"]) || 0),
          isNonGst: false,
        };
      });

      if (foundVendors.size > 0) onAddVendors(Array.from(foundVendors));
      if (foundProducts.size > 0) onAddProducts(Array.from(foundProducts));

      if (parsedPurchases.length > 0) {
        onBulkSubmit(parsedPurchases);
        toast({
          title: "Import Successful",
          description: `${parsedPurchases.length} purchase records have been imported.`,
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
              <ShoppingCart className="h-4 w-4" />
              {initialData ? "Edit Purchase Record" : "New Purchase Entry"}
            </div>
            {!initialData && (
              <Button variant="ghost" size="sm" className="h-8 text-[9px] gap-1 px-2 border border-slate-100 rounded-xl" onClick={() => fileInputRef.current?.click()}><FileUp className="h-3 w-3" /> Import</Button>
            )}
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx, .xls, .csv" className="hidden" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onInternalSubmit)} className="space-y-4">
              <FormField control={form.control} name="date" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Date of Purchase</FormLabel>
                  <FormControl>
                    <Input type="date" max={today} className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="vendorName" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Vendor</FormLabel>
                    <Select onValueChange={(val) => val === "MANAGE" ? setShowManageVendor(true) : field.onChange(val)} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                          <SelectValue placeholder="Select Vendor" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-2xl">
                        {vendorList.map((name) => (
                          <SelectItem key={name} value={name} className="text-[11px]">{name}</SelectItem>
                        ))}
                        <SelectItem value="MANAGE" className="text-[11px] font-black text-accent border-t border-slate-50">
                          <Settings2 className="h-3 w-3 inline mr-2" /> Manage Vendors...
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )} />
                
                <FormField control={form.control} name="dcNumber" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">DC Number</FormLabel>
                    {isManualDC ? (
                      <div className="relative">
                        <FormControl>
                          <Input placeholder="Type DC #..." className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                        </FormControl>
                        {!initialData && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="absolute right-2 top-1/2 -translate-y-1/2 h-7 text-[8px] font-black text-slate-400" 
                            onClick={() => { setIsManualDC(false); field.onChange(""); }}
                          >
                            LIST
                          </Button>
                        )}
                      </div>
                    ) : (
                      <Select 
                        onValueChange={(val) => {
                          if (val === "NEW") setIsManualDC(true);
                          else field.onChange(val);
                        }} 
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                            <SelectValue placeholder="Select DC #" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-2xl">
                          <SelectItem value="NEW" className="text-[11px] font-black text-accent border-b border-slate-50">
                            <Plus className="h-3 w-3 inline mr-2" /> Enter New DC Number...
                          </SelectItem>
                          {sortedDCs.map((dc) => (
                            <SelectItem key={dc} value={dc} className="text-[11px]">{dc}</SelectItem>
                          ))}
                          {sortedDCs.length === 0 && (
                            <div className="py-4 text-center text-[9px] font-bold text-slate-400 uppercase">No DC numbers recorded.</div>
                          )}
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage className="text-[9px]" />
                  </FormItem>
                )} />
              </div>

              <FormField control={form.control} name="productName" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Product</FormLabel>
                  <Select onValueChange={(val) => val === "MANAGE" ? setShowManageProduct(true) : field.onChange(val)} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                        <SelectValue placeholder="Select Product" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="rounded-2xl">
                      {productList.map((name) => (
                        <SelectItem key={name} value={name} className="text-[11px]">{name}</SelectItem>
                      ))}
                      <SelectItem value="MANAGE" className="text-[11px] font-black text-accent border-t border-slate-50">
                        <Settings2 className="h-3 w-3 inline mr-2" /> Manage Products...
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="quantity" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Quantity</FormLabel>
                    <FormControl>
                      <Input type="number" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                    </FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="costPerUnit" render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Cost/Unit</FormLabel>
                      <FormField
                        control={form.control}
                        name="isNonGst"
                        render={({ field: checkField }) => (
                          <div className="flex items-center gap-1">
                            <Checkbox 
                              id="isNonGstPurchase" 
                              checked={checkField.value} 
                              onCheckedChange={checkField.onChange}
                              className="h-3 w-3 rounded-sm border-slate-300"
                            />
                            <label htmlFor="isNonGstPurchase" className="text-[7px] font-black uppercase text-slate-400 cursor-pointer">Non-GST</label>
                          </div>
                        )}
                      />
                    </div>
                    <FormControl>
                      <Input type="number" step="0.01" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>

              <div className="bg-slate-50 p-4 rounded-3xl flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total</p>
                  <p className="text-[12px] font-black text-primary font-mono">{formatPKR(totalCostExclGST)}</p>
                </div>
                <div className="pt-2 mt-2 border-t border-slate-200 flex justify-between items-center">
                  <p className="text-[9px] font-black text-primary uppercase tracking-widest">Net Payable</p>
                  <p className="text-[14px] font-black text-accent font-mono">{formatPKR(netPayable)}</p>
                </div>
              </div>

              <div className="flex gap-2">
                {initialData && (
                  <Button type="button" variant="outline" className="flex-1 text-[10px] font-black h-11 rounded-2xl" onClick={onCancelEdit}>
                    Cancel
                  </Button>
                )}
                <Button type="submit" className="flex-1 bg-primary text-white text-[10px] font-black h-11 rounded-2xl uppercase tracking-wider">
                  {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : (initialData ? "Update Record" : "Record Purchase")}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Dialog open={showManageVendor} onOpenChange={setShowManageVendor}>
        <DialogContent className="max-w-[360px] rounded-3xl max-h-[80vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="text-[14px] font-black text-primary uppercase tracking-widest">Manage Vendors</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            <div className="flex gap-2 mb-4">
              <Input placeholder="New vendor..." value={newValue} onChange={(e) => setNewValue(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none px-3 text-[11px]" />
              <Button size="icon" className="shrink-0 h-10 w-10 bg-primary rounded-xl" onClick={() => { if(newValue.trim()) { onAddVendors([newValue.trim()]); setNewValue(""); } }}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {vendorList.map(v => (
              <div key={v} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                {editingItem?.oldName === v ? (
                  <div className="flex-1 flex gap-2">
                    <Input value={editingItem.newName} onChange={(e) => setEditingItem({ ...editingItem, newName: e.target.value })} className="h-8 rounded-lg bg-white border-slate-200 text-[11px]" />
                    <Button size="sm" className="h-8 bg-accent text-primary font-bold text-[10px]" onClick={() => { onUpdateVendor(editingItem.oldName, editingItem.newName); setEditingItem(null); }}>Save</Button>
                  </div>
                ) : (
                  <>
                    <span className="text-[11px] font-bold truncate">{v}</span>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => setEditingItem({ oldName: v, newName: v })}><Edit2 className="h-3 w-3" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/50 hover:text-destructive" onClick={() => onDeleteVendor(v)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" className="w-full text-[10px] font-black h-10 rounded-xl" onClick={() => setShowManageVendor(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showManageProduct} onOpenChange={setShowManageProduct}>
        <DialogContent className="max-w-[360px] rounded-3xl max-h-[80vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="text-[14px] font-black text-primary uppercase tracking-widest">Manage Products</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            <div className="flex gap-2 mb-4">
              <Input placeholder="New product..." value={newValue} onChange={(e) => setNewValue(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none px-3 text-[11px]" />
              <Button size="icon" className="shrink-0 h-10 w-10 bg-primary rounded-xl" onClick={() => { if(newValue.trim()) { onAddProducts([newValue.trim()]); setNewValue(""); } }}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {productList.map(p => (
              <div key={p} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                {editingItem?.oldName === p ? (
                  <div className="flex-1 flex gap-2">
                    <Input value={editingItem.newName} onChange={(e) => setEditingItem({ ...editingItem, newName: e.target.value })} className="h-8 rounded-lg bg-white border-slate-200 text-[11px]" />
                    <Button size="sm" className="h-8 bg-accent text-primary font-bold text-[10px]" onClick={() => { onUpdateProduct(editingItem.oldName, editingItem.newName); setEditingItem(null); }}>Save</Button>
                  </div>
                ) : (
                  <>
                    <span className="text-[11px] font-bold truncate">{p}</span>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => setEditingItem({ oldName: p, newName: p })}><Edit2 className="h-3 w-3" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/50 hover:text-destructive" onClick={() => onDeleteProduct(p)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" className="w-full text-[10px] font-black h-10 rounded-xl" onClick={() => setShowManageProduct(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
