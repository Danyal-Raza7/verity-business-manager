
"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Sale, CustomerRate } from "@/lib/types";
import { calculateProfits, formatPKR, parseDateInput } from "@/lib/calculations";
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
import { PlusCircle, Save, Loader2, Plus, FileUp, Settings2, Trash2, Edit2, Info } from "lucide-react";
import * as XLSX from 'xlsx';
import { useToast } from "@/hooks/use-toast";

interface SaleEntryFormProps {
  onSubmit: (data: Omit<Sale, "id" | "profitExclGST" | "profitInclGST" | "isPaid">) => void;
  onBulkSubmit: (data: Omit<Sale, "id" | "profitExclGST" | "profitInclGST" | "isPaid">[]) => void;
  initialData?: Sale | null;
  onCancelEdit?: () => void;
  isProcessing?: boolean;
  customerList: CustomerRate[];
  productList: string[];
  onAddCustomers: (names: string[]) => void;
  onUpdateCustomer: (oldName: string, newName: string) => void;
  onDeleteCustomer: (name: string) => void;
  onAddProducts: (names: string[]) => void;
  onUpdateProduct: (oldName: string, newName: string) => void;
  onDeleteProduct: (name: string) => void;
  existingInvoices?: string[];
}

export function SaleEntryForm({ 
  onSubmit, 
  onBulkSubmit,
  initialData, 
  onCancelEdit, 
  isProcessing = false,
  customerList,
  productList,
  onAddCustomers,
  onUpdateCustomer,
  onDeleteCustomer,
  onAddProducts,
  onUpdateProduct,
  onDeleteProduct,
  existingInvoices = []
}: SaleEntryFormProps) {
  const { toast } = useToast();
  const [showManageCustomer, setShowManageCustomer] = useState(false);
  const [showManageProduct, setShowManageProduct] = useState(false);
  const [editingItem, setEditingItem] = useState<{ oldName: string; newName: string } | null>(null);
  const [newValue, setNewValue] = useState("");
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
    customerName: z.string().min(1, "Customer name is required"),
    productName: z.string().min(1, "Product name is required"),
    invoiceNumber: z.string().optional(),
    poNumber: z.string().optional(),
    quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
    costPerUnit: z.coerce.number().min(0, "Cost per unit must be 0 or more"),
    salePricePerUnit: z.coerce.number().min(0, "Sale price per unit must be 0 or more"),
    isNonGst: z.boolean().default(false),
  }), []);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: new Date().toISOString().split("T")[0],
      customerName: "",
      productName: "",
      invoiceNumber: "",
      poNumber: "",
      quantity: 1,
      costPerUnit: 0,
      salePricePerUnit: 0,
      isNonGst: false,
    },
  });

  const selectedCustomerName = form.watch("customerName");

  useEffect(() => {
    if (selectedCustomerName) {
      const customer = customerList.find(c => c.name === selectedCustomerName);
      if (customer) {
        if (!initialData || selectedCustomerName !== initialData.customerName) {
          // WHT removed
        }
      }
    }
  }, [selectedCustomerName, customerList, form, initialData]);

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
        customerName: initialData.customerName,
        productName: initialData.productName,
        invoiceNumber: initialData.invoiceNumber || "",
        poNumber: initialData.poNumber || "",
        quantity: initialData.quantity,
        costPerUnit: initialData.costPerUnit,
        salePricePerUnit: initialData.salePricePerUnit,
        isNonGst: initialData.isNonGst || false,
      });
    } else {
      form.reset({
        date: todayStr,
        customerName: "",
        productName: "",
        invoiceNumber: "",
        poNumber: "",
        quantity: 1,
        costPerUnit: 0,
        salePricePerUnit: 0,
        isNonGst: false,
      });
    }
  }, [initialData, form]);

  const onInternalSubmit = (data: z.infer<typeof formSchema>) => {
    onSubmit(data);
    toast({
      title: initialData ? "Sale Updated" : "Sale Recorded",
      description: initialData 
        ? "The sales record has been successfully updated." 
        : "The new sales transaction has been successfully recorded.",
    });
    
    if (!initialData) {
      form.reset({
        date: today,
        customerName: "",
        productName: "",
        invoiceNumber: "",
        poNumber: "",
        quantity: 1,
        costPerUnit: 0,
        salePricePerUnit: 0,
        isNonGst: false,
      });
    }
  };

  const watchValues = form.watch(["quantity", "costPerUnit", "salePricePerUnit", "isNonGst"]);
  const { profitExclGST, profitInclGST, amountReceivable } = calculateProfits(
    watchValues[0] || 0,
    watchValues[1] || 0,
    watchValues[2] || 0,
    watchValues[3] as boolean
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

      const foundCustomers = new Set<string>();
      const foundProducts = new Set<string>();

      const parsedSales: Omit<Sale, "id" | "profitExclGST" | "profitInclGST" | "isPaid">[] = data.map((row: any) => {
        const getVal = (keywords: string[]) => {
          const keys = Object.keys(row);
          let key = keys.find(k => {
            const normalizedK = k.toLowerCase().trim();
            return keywords.some(kw => normalizedK === kw.toLowerCase());
          });
          if (!key) {
            key = keys.find(k => {
              const normalizedK = k.toLowerCase().trim();
              return keywords.some(kw => normalizedK.includes(kw.toLowerCase()));
            });
          }
          return key ? row[key] : undefined;
        };

        const dateInput = getVal(["date", "timestamp", "time"]);
        const dateStr = parseDateInput(dateInput);
        const customerName = String(getVal(["customer", "client", "buyer"]) || "Cash Customer");
        const product = String(getVal(["product", "item", "chemical"]) || "General Item");
        const invoice = String(getVal(["invoice", "inv", "bill number", "bill #", "inv #"]) || "");
        const poNumber = String(getVal(["po number", "po #", "purchase order"]) || "");
        
        const customer = customerList.find(c => c.name === customerName);

        if (!customerList.some(c => c.name === customerName)) foundCustomers.add(customerName);
        if (!productList.includes(product)) foundProducts.add(product);

        return {
          date: dateStr,
          customerName: customerName,
          productName: product,
          invoiceNumber: invoice,
          poNumber: poNumber,
          quantity: Number(getVal(["quantity", "qty", "units"]) || 1),
          costPerUnit: Number(getVal(["cost", "unit cost", "purchase"]) || 0),
          salePricePerUnit: Number(getVal(["sale", "unit sale", "price"]) || 0),
          isNonGst: false,
        };
      });

      if (foundCustomers.size > 0) onAddCustomers(Array.from(foundCustomers));
      if (foundProducts.size > 0) onAddProducts(Array.from(foundProducts));

      if (parsedSales.length > 0) {
        onBulkSubmit(parsedSales);
        toast({
          title: "Import Successful",
          description: `${parsedSales.length} sales transactions have been imported.`,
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
              {initialData ? "Edit Sale Record" : "New Sale Entry"}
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
              <div className="grid grid-cols-1 gap-4">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Date of Sale</FormLabel>
                      <FormControl>
                        <Input type="date" max={today} className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="customerName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Customer Name</FormLabel>
                        <Select 
                          onValueChange={(val) => val === "MANAGE" ? setShowManageCustomer(true) : field.onChange(val)} 
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                              <SelectValue placeholder="Select Customer" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="rounded-2xl">
                            {customerList.map((c) => (
                              <SelectItem key={c.name} value={c.name} className="text-[11px]">{c.name}</SelectItem>
                            ))}
                            <SelectItem value="MANAGE" className="text-[11px] font-black text-accent border-t border-slate-50">
                              <Settings2 className="h-3 w-3 inline mr-2" /> Manage Customers...
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="invoiceNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Invoice Number</FormLabel>
                        <FormControl>
                          <Input placeholder="Manual entry..." className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                        </FormControl>
                        <FormMessage className="text-[9px]" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="poNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-bold uppercase text-slate-400">P.O Number</FormLabel>
                        <FormControl>
                          <Input placeholder="P.O #..." className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                        </FormControl>
                        <FormMessage className="text-[9px]" />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="productName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Product Name</FormLabel>
                      <Select 
                        onValueChange={(val) => val === "MANAGE" ? setShowManageProduct(true) : field.onChange(val)} 
                        value={field.value}
                      >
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
                  )}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <FormField control={form.control} name="quantity" render={({ field }) => (
                  <FormItem><FormLabel className="text-[8px] font-bold uppercase text-slate-400">Qty</FormLabel><FormControl><Input type="number" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} /></FormControl></FormItem>
                )} />
                <FormField control={form.control} name="costPerUnit" render={({ field }) => (
                  <FormItem><FormLabel className="text-[8px] font-bold uppercase text-slate-400">Cost/Unit</FormLabel><FormControl><Input type="number" step="0.01" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} /></FormControl></FormItem>
                )} />
                <FormField control={form.control} name="salePricePerUnit" render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-[8px] font-bold uppercase text-slate-400">Sale/Unit</FormLabel>
                      <FormField
                        control={form.control}
                        name="isNonGst"
                        render={({ field: checkField }) => (
                          <div className="flex items-center gap-1">
                            <Checkbox 
                              id="isNonGstSale" 
                              checked={checkField.value} 
                              onCheckedChange={checkField.onChange}
                              className="h-3 w-3 rounded-sm border-slate-300"
                            />
                            <label htmlFor="isNonGstSale" className="text-[7px] font-black uppercase text-slate-400 cursor-pointer">Non-GST</label>
                          </div>
                        )}
                      />
                    </div>
                    <FormControl><Input type="number" step="0.01" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} /></FormControl>
                  </FormItem>
                )} />
              </div>

              <div className="bg-slate-50 p-4 rounded-3xl space-y-3">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Sales</p><p className="text-[10px] font-bold text-primary font-mono">{formatPKR(calculateProfits(watchValues[0] || 0, watchValues[1] || 0, watchValues[2] || 0, watchValues[3] as boolean).sales)}</p></div>
                  <div className="flex justify-between items-center"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Amount Receivable</p><p className="text-[12px] font-black text-primary font-mono">{formatPKR(amountReceivable)}</p></div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="flex justify-between items-center"><p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Profit</p><p className="text-[11px] font-black text-primary font-mono">{formatPKR(profitExclGST)}</p></div>
                </div>
              </div>

              <div className="flex gap-2">
                {initialData && <Button type="button" variant="outline" className="flex-1 text-[10px] font-black h-11 rounded-2xl" onClick={onCancelEdit} disabled={isProcessing}>Cancel</Button>}
                <Button type="submit" className="flex-1 bg-primary text-white text-[10px] font-black h-11 rounded-2xl uppercase tracking-wider" disabled={isProcessing}>{isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : (initialData ? "Update Record" : "Record Sale")}</Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      <Dialog open={showManageCustomer} onOpenChange={setShowManageCustomer}>
        <DialogContent className="max-w-[400px] rounded-3xl max-h-[80vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0"><DialogTitle className="text-[14px] font-black text-primary uppercase tracking-widest">Manage Customers</DialogTitle></DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            <div className="flex gap-2 mb-4">
              <Input placeholder="New customer..." value={newValue} onChange={(e) => setNewValue(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none px-3 text-[11px]" />
              <Button size="icon" className="shrink-0 h-10 w-10 bg-primary rounded-xl" onClick={() => { if(newValue.trim()) { onAddCustomers([newValue.trim()]); setNewValue(""); } }}><Plus className="h-4 w-4" /></Button>
            </div>
            
            <div className="flex items-center px-3 text-[8px] font-black text-slate-400 uppercase tracking-widest">
              <span className="flex-1">Buyer Name</span>
              <span className="w-16"></span>
            </div>

            {customerList.map(c => (
              <div key={c.name} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl gap-2">
                {editingItem?.oldName === c.name ? (
                  <div className="flex-1 flex gap-2">
                    <Input value={editingItem.newName} onChange={(e) => setEditingItem({ ...editingItem, newName: e.target.value })} className="h-8 flex-1 rounded-lg bg-white border-slate-200 text-[11px]" />
                    <Button size="sm" className="h-8 bg-accent text-primary font-bold text-[10px]" onClick={() => { onUpdateCustomer(editingItem.oldName, editingItem.newName); setEditingItem(null); }}>Save</Button>
                  </div>
                ) : (
                  <><span className="text-[11px] font-bold truncate flex-1">{c.name}</span><div className="flex gap-1"><Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => setEditingItem({ oldName: c.name, newName: c.name })}><Edit2 className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/50 hover:text-destructive" onClick={() => onDeleteCustomer(c.name)}><Trash2 className="h-3 w-3" /></Button></div></>
                )}
              </div>
            ))}
          </div>
          <DialogFooter className="p-6 pt-2"><Button variant="outline" className="w-full text-[10px] font-black h-10 rounded-xl" onClick={() => setShowManageCustomer(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showManageProduct} onOpenChange={setShowManageProduct}>
        <DialogContent className="max-w-[360px] rounded-3xl max-h-[80vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0"><DialogTitle className="text-[14px] font-black text-primary uppercase tracking-widest">Manage Products</DialogTitle></DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            <div className="flex gap-2 mb-4">
              <Input placeholder="New product..." value={newValue} onChange={(e) => setNewValue(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none px-3 text-[11px]" />
              <Button size="icon" className="shrink-0 h-10 w-10 bg-primary rounded-xl" onClick={() => { if(newValue.trim()) { onAddProducts([newValue.trim()]); setNewValue(""); } }}><Plus className="h-4 w-4" /></Button>
            </div>
            {productList.map(p => (
              <div key={p} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                {editingItem?.oldName === p ? (
                  <div className="flex-1 flex gap-2">
                    <Input value={editingItem.newName} onChange={(e) => setEditingItem({ ...editingItem, newName: e.target.value })} className="h-8 rounded-lg bg-white border-slate-200 text-[11px]" />
                    <Button size="sm" className="h-8 bg-accent text-primary font-bold text-[10px]" onClick={() => { onUpdateProduct(editingItem.oldName, editingItem.newName); setEditingItem(null); }}>Save</Button>
                  </div>
                ) : (
                  <><span className="text-[11px] font-bold truncate">{p}</span><div className="flex gap-1"><Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => setEditingItem({ oldName: p, newName: p })}><Edit2 className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/50 hover:text-destructive" onClick={() => onDeleteProduct(p)}><Trash2 className="h-3 w-3" /></Button></div></>
                )}
              </div>
            ))}
          </div>
          <DialogFooter className="p-6 pt-2"><Button variant="outline" className="w-full text-[10px] font-black h-10 rounded-xl" onClick={() => setShowManageProduct(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
