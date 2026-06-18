import { useState, useEffect, useCallback } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { LocalSaleReceipt } from "@/lib/sqlite/db";

export interface HydratedSaleItem {
  sale_item_id: string;
  sale_item_quantity: number;
  sale_item_unit_price: number;
  variant_name: string;
  product_name: string;
}

export interface HydratedSaleReceipt extends LocalSaleReceipt {
  items: HydratedSaleItem[];
}

export function useSales() {
  const db = useSQLiteContext();
  const [receipts, setReceipts] = useState<HydratedSaleReceipt[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSales = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const dataRows = await db.getAllAsync<{
        receipt_id: string;
        receipt_shop_id: string;
        receipt_staff_id: string;
        receipt_total_amount: number;
        receipt_payment_method_id: number;
        receipt_created_at: string;
        receipt_synced: number;
        sale_item_id: string | null;
        sale_item_quantity: number | null;
        sale_item_unit_price: number | null;
        variant_name: string | null;
        product_name: string | null;
      }>(`
        SELECT 
          r.receipt_id,
          r.receipt_shop_id,
          r.receipt_staff_id,
          r.receipt_total_amount,
          r.receipt_payment_method_id,
          r.receipt_created_at,
          r.synced AS receipt_synced,
          i.sale_item_id,
          i.sale_item_quantity,
          i.sale_item_unit_price,
          v.variant_name,
          p.product_name
        FROM sale_receipts r
        LEFT JOIN sale_items i ON r.receipt_id = i.sale_item_receipt_id
        LEFT JOIN variants v ON i.sale_item_variant_id = v.variant_id
        LEFT JOIN products p ON v.variant_product_type_id = p.product_id
        ORDER BY r.receipt_created_at DESC;
      `);

      const receiptsMap: Record<string, HydratedSaleReceipt> = {};

      for (const row of dataRows) {
        if (!receiptsMap[row.receipt_id]) {
          receiptsMap[row.receipt_id] = {
            receipt_id: row.receipt_id,
            receipt_shop_id: row.receipt_shop_id,
            receipt_staff_id: row.receipt_staff_id,
            receipt_total_amount: row.receipt_total_amount,
            receipt_payment_method_id: row.receipt_payment_method_id,
            receipt_created_at: row.receipt_created_at,
            synced: row.receipt_synced,
            items: []
          };
        }

        if (row.sale_item_id) {
          receiptsMap[row.receipt_id].items.push({
            sale_item_id: row.sale_item_id,
            sale_item_quantity: row.sale_item_quantity!,
            sale_item_unit_price: row.sale_item_unit_price!,
            variant_name: row.variant_name || "Unknown Variant",
            product_name: row.product_name || "Deleted Product"
          });
        }
      }

      setReceipts(Object.values(receiptsMap));
    } catch (err) {
      console.error("❌ Exception during order ledger initialization:", err);
      setError(err instanceof Error ? err.message : "Sales ledger extraction failure");
    } finally {
      setIsLoading(false);
    }
  }, [db]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  return { receipts, isLoading, error, refresh: fetchSales };
}