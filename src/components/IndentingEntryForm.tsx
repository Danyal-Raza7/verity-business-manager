
"use client";

import { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Indenting, CustomerRate } from "@/lib/types";
import { formatPKR } from "@/lib/calculations";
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
import { PlusCircle, Save, Loader2, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface IndentingEntryFormProps {
  onSubmit: (data: Omit<Indenting, "id" | "isPaid">) => void;
  initialData?: Indenting | null;
  onCancelEdit?: () => void;
  isProcessing?: boolean;
  customerList: CustomerRate[];
  productList: string[];
  vendorList: string[];
}

export function IndentingEntryForm({ 
  onSubmit, 
  initialData, 
  onCancelEdit, 
  isProcessing = false,
  customerList,
  productList,
  vendorList
}: IndentingEntryFormProps) {
  const { toast } = useToast();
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
    date: z.string().min(1, "Date is required"),
    invoiceNumber: z.string().min(1, "L.C/Invoice N.O is required"),
    piNumber: z.string().min(1, "P.O/P.I N.O is required"),
    vendorName: z.string().min(1, "Vendor name is required"),
    customerName: z.string().min(1, "Customer name is required"),
    productName: z.string().min(1, "Product name is required"),
    quantity: z.coerce.number().min(0.0001, "Quantity must be more than 0"),
    costPerUnit: z.coerce.number().min(0, "Cost per unit must be 0 or more"),
    salePricePerUnit: z.coerce.number().min(0, "Sale price per unit must be 0 or more"),
    commissionPerUnit: z.coerce.number().min(0, "Commission per unit must be 0 or more"),
  }), []);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: new Date().toISOString().split("T")[0],
      invoiceNumber: "",
      piNumber: "",
      vendorName: "",
      customerName: "",
      productName: "",
      quantity: 0,
      costPerUnit: 0,
      salePricePerUnit: 0,
      commissionPerUnit: 0,
    },
  });

  useEffect(() => {
    if (initialData) {
      form.reset({
        date: initialData.date,
        invoiceNumber: initialData.invoiceNumber,
        piNumber: initialData.piNumber,
        vendorName: initialData.vendorName,
        customerName: initialData.customerName,
        productName: initialData.productName,
        quantity: initialData.quantity,
        costPerUnit: initialData.costPerUnit,
        salePricePerUnit: initialData.salePricePerUnit,
        commissionPerUnit: initialData.commissionPerUnit,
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
        invoiceNumber: "",
        piNumber: "",
        vendorName: "",
        customerName: "",
        productName: "",
        quantity: 0,
        costPerUnit: 0,
        salePricePerUnit: 0,
        commissionPerUnit: 0,
      });
    }
  }, [initialData, form]);

  const onInternalSubmit = (data: z.infer<typeof formSchema>) => {
    onSubmit(data);
    toast({
      title: initialData ? "Indenting Updated" : "Indenting Recorded",
      description: initialData 
        ? "The indenting record has been successfully updated." 
        : "The new indenting transaction has been successfully recorded.",
    });
    
    if (!initialData) {
      form.reset({
        date: today,
        invoiceNumber: "",
        piNumber: "",
        vendorName: "",
        customerName: "",
        productName: "",
        quantity: 0,
        costPerUnit: 0,
        salePricePerUnit: 0,
        commissionPerUnit: 0,
      });
    }
  };

  const watchValues = form.watch(["quantity", "commissionPerUnit"]);
  const totalCommission = (watchValues[0] || 0) * (watchValues[1] || 0);

  return (
    <Card className="shadow-lg border-none bg-white rounded-3xl">
      <CardHeader className="py-4 px-6">
        <CardTitle className="flex items-center justify-between text-[12px] font-black uppercase tracking-widest text-primary">
          <div className="flex items-center gap-2">
            {initialData ? <Save className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
            {initialData ? "Edit Indenting Record" : "New Indenting Entry"}
          </div>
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
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Date</FormLabel>
                    <FormControl>
                      <Input type="date" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="invoiceNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">L.C/Invoice N.O</FormLabel>
                      <FormControl>
                        <Input placeholder="Invoice #..." className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="piNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">P.O/P.I N.O</FormLabel>
                      <FormControl>
                        <Input placeholder="P.O/P.I #..." className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="vendorName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Vendor</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                            <SelectValue placeholder="Select Vendor" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-2xl">
                          {vendorList.map((v) => (
                            <SelectItem key={v} value={v} className="text-[11px]">{v}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Customer</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                            <SelectValue placeholder="Select Customer" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-2xl">
                          {customerList.map((c) => (
                            <SelectItem key={c.name} value={c.name} className="text-[11px]">{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="productName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-bold uppercase text-slate-400">Product</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4">
                          <SelectValue placeholder="Select Product" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-2xl">
                        {productList.map((p) => (
                          <SelectItem key={p} value={p} className="text-[11px]">{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="quantity" render={({ field }) => (
                <FormItem><FormLabel className="text-[8px] font-bold uppercase text-slate-400">Quantity</FormLabel><FormControl><Input type="number" step="0.0001" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="costPerUnit" render={({ field }) => (
                <FormItem><FormLabel className="text-[8px] font-bold uppercase text-slate-400">Cost/Unit</FormLabel><FormControl><Input type="number" step="0.01" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} /></FormControl></FormItem>
              )} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="salePricePerUnit" render={({ field }) => (
                <FormItem><FormLabel className="text-[8px] font-bold uppercase text-slate-400">Sale/Unit</FormLabel><FormControl><Input type="number" step="0.01" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="commissionPerUnit" render={({ field }) => (
                <FormItem><FormLabel className="text-[8px] font-bold uppercase text-slate-400">Commission/Unit</FormLabel><FormControl><Input type="number" step="0.01" className="h-11 text-[11px] rounded-2xl bg-slate-50 border-none px-4" {...field} /></FormControl></FormItem>
              )} />
            </div>

            <div className="bg-slate-50 p-4 rounded-3xl space-y-3">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Commission</p>
                  <Info className="h-2.5 w-2.5 text-slate-300" />
                </div>
                <p className="text-[14px] font-black text-primary font-mono">{formatPKR(totalCommission)}</p>
              </div>
            </div>

            <div className="flex gap-2">
              {initialData && <Button type="button" variant="outline" className="flex-1 text-[10px] font-black h-11 rounded-2xl" onClick={onCancelEdit} disabled={isProcessing}>Cancel</Button>}
              <Button type="submit" className="flex-1 bg-primary text-white text-[10px] font-black h-11 rounded-2xl uppercase tracking-wider" disabled={isProcessing}>{isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : (initialData ? "Update Record" : "Record Indenting")}</Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
