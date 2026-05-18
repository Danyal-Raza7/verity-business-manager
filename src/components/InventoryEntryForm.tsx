"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { InventoryItem } from "@/lib/types";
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
import { PlusCircle, Save, Plus, Package, Settings2, Edit2, Trash2, FileUp } from "lucide-react";
import * as XLSX from 'xlsx';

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
  productName: z.string().min(1, "Product name is required"),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  costPerUnit: z.coerce.number().min(0, "Cost per unit must be 0 or more"),
});

interface InventoryEntryFormProps {
  onSubmit: (data: Omit<InventoryItem, "id">) => void;
  onBulkSubmit: (data: Omit<InventoryItem, "id">[]) => void;
  initialData?: InventoryItem | null;
  onCancelEdit?: () => void;
  productList: string[];
  onAddProducts: (names: string[]) => void;
  onUpdateProduct: (oldName: string, newName: string) => void;
  onDeleteProduct: (name: string) => void;
}

export function InventoryEntryForm({ 
  onSubmit, 
  onBulkSubmit,
  initialData, 
  onCancelEdit, 
  productList,
  onAddProducts,
  onUpdateProduct,
  onDeleteProduct
}: InventoryEntryFormProps) {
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

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: new Date().toISOString().split("T")[0],
      productName: "",
      quantity: 1,
      costPerUnit: 0,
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
        productName: initialData.productName,
        quantity: initialData.quantity,
        costPerUnit: initialData.costPerUnit,
      });
    } else {
      form.reset({
        date: todayStr,
        productName: "",
        quantity: 1,
        costPerUnit: 0,
      });
    }
  }, [initialData, form]);

  const handleAddNewProduct = () => {
    if (newValue.trim()) {
      onAddProducts([newValue.trim()]);
      form.setValue("productName", newValue.trim());
      setNewValue("");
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
      // Removed cellDates: true to receive raw serial dates from Excel, 
      // allowing parseDateInput to handle them accurately in UTC.
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);

      const foundProducts = new Set<string>();

      const parsedInventory: Omit<InventoryItem, "id">[] = data.map((row: any) => {
        const dateInput = getVal(row, ["date", "timestamp", "time"]);
        const dateStr = parseDateInput(dateInput);
        const product = String(getVal(row, ["product", "item", "name"]) || "General Item");

        if (!productList.includes(product)) foundProducts.add(product);

        return {
          date: dateStr,
          productName: product,
          quantity: Number(getVal(row, ["quantity", "qty"]) || 1),
          costPerUnit: Number(getVal(row, ["cost", "unit cost", "purchase"]) || 0),
        };
      });

      if (foundProducts.size > 0) onAddProducts(Array.from(foundProducts));

      if (parsedInventory.length > 0) {
        onBulkSubmit(parsedInventory);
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
              <Package className="h-4 w-4" />
              {initialData ? "Edit Inventory" : "Inventory Entry"}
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
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Entry Date</FormLabel>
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
                name="productName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Product</FormLabel>
                    <Select 
                      onValueChange={(val) => {
                        if (val === "MANAGE") setShowManageProduct(true);
                        else field.onChange(val);
                      }} 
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
                          <div className="flex items-center gap-2">
                            <Settings2 className="h-3 w-3" /> Manage Products...
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-[9px]" />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Quantity</FormLabel>
                      <FormControl>
                        <Input type="number" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="costPerUnit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Cost per Unit</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex gap-2">
                {initialData && (
                  <Button type="button" variant="outline" className="flex-1 text-[10px] font-black h-11 rounded-2xl" onClick={onCancelEdit}>
                    Cancel
                  </Button>
                )}
                <Button type="submit" className="flex-1 bg-primary text-white text-[10px] font-black h-11 rounded-2xl uppercase tracking-wider">
                  {initialData ? <Save className="h-4 w-4 mr-2" /> : <PlusCircle className="h-4 w-4 mr-2" />}
                  {initialData ? "Update Stock" : "Add Stock"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Product Management Dialog */}
      <Dialog open={showManageProduct} onOpenChange={setShowManageProduct}>
        <DialogContent className="max-w-[360px] rounded-3xl max-h-[80vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="text-[14px] font-black text-primary uppercase tracking-widest">Manage Products</DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            <div className="flex gap-2 mb-4">
              <Input 
                placeholder="New product name..." 
                value={newValue} 
                onChange={(e) => setNewValue(e.target.value)}
                className="h-10 rounded-xl bg-slate-50 border-none px-3 text-[11px]"
              />
              <Button size="icon" className="shrink-0 h-10 w-10 bg-primary rounded-xl" onClick={handleAddNewProduct}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {productList.map((name) => (
              <div key={name} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                {editingItem?.oldName === name ? (
                  <div className="flex-1 flex gap-2">
                    <Input 
                      value={editingItem.newName}
                      onChange={(e) => setEditingItem({ ...editingItem, newName: e.target.value })}
                      className="h-8 rounded-lg bg-white border-slate-200 text-[11px]"
                    />
                    <Button size="sm" className="h-8 bg-accent text-primary font-bold text-[10px]" onClick={() => {
                      onUpdateProduct(editingItem.oldName, editingItem.newName);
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
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/50 hover:text-destructive" onClick={() => onDeleteProduct(name)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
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