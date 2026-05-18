
"use client";

import { Sale } from "@/lib/types";
import { formatPKR } from "@/lib/calculations";
import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, DollarSign } from "lucide-react";

interface ProfitSummaryProps {
  sales: Sale[];
}

export function ProfitSummary({ sales }: ProfitSummaryProps) {
  const totalBeforeGST = sales.reduce((sum, sale) => sum + sale.profitExclGST, 0);
  const totalAfterGST = sales.reduce((sum, sale) => sum + sale.profitInclGST, 0);

  return (
    <div className="grid grid-cols-2 gap-3">
      <Card className="bg-primary text-white border-none shadow-md overflow-hidden relative">
        <CardContent className="p-3">
          <div className="flex items-center gap-1.5 mb-1 opacity-70">
            <TrendingUp size={10} />
            <span className="text-[8px] font-bold uppercase tracking-wider">Profit (Excl. GST)</span>
          </div>
          <h2 className="text-sm font-black truncate">
            {formatPKR(totalBeforeGST)}
          </h2>
        </CardContent>
      </Card>

      <Card className="bg-accent text-primary border-none shadow-md overflow-hidden relative">
        <CardContent className="p-3">
          <div className="flex items-center gap-1.5 mb-1 opacity-70">
            <DollarSign size={10} />
            <span className="text-[8px] font-bold uppercase tracking-wider">Profit (Incl. GST)</span>
          </div>
          <h2 className="text-sm font-black truncate">
            {formatPKR(totalAfterGST)}
          </h2>
        </CardContent>
      </Card>
    </div>
  );
}
