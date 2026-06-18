import { useState, useEffect, useCallback } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { LocalProduct, LocalVariant } from "@/lib/sqlite/db"; 

export interface ProductWithVariants extends LocalProduct {
  variants: LocalVariant[];
}

export function useProducts() {
  const db = useSQLiteContext();
  const [products, setProducts] = useState<ProductWithVariants[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const rows = await db.getAllAsync<{
        product_id: string;
        product_shop_id: string;
        product_name: string;
        product_synced: number;
        variant_id: string | null;
        variant_product_type_id: string | null;
        variant_shop_id: string | null;
        variant_name: string | null;
        variant_sku: string | null;
        variant_buying_price: number | null;
        variant_selling_price: number | null;
        variant_current_stock: number | null;
        variant_unit_measure: string | null;
        variant_synced: number | null;
      }>(`
        SELECT 
          p.product_id,
          p.product_shop_id,
          p.product_name,
          p.synced AS product_synced,
          v.variant_id,
          v.variant_product_type_id,
          v.variant_shop_id,
          v.variant_name,
          v.variant_sku,
          v.variant_buying_price,
          v.variant_selling_price,
          v.variant_current_stock,
          v.variant_unit_measure,
          v.synced AS variant_synced
        FROM products p
        LEFT JOIN variants v ON p.product_id = v.variant_product_type_id
        ORDER BY p.product_name ASC, v.variant_name ASC;
      `);

      const productMap: Record<string, ProductWithVariants> = {};

      for (const row of rows) {
        if (!productMap[row.product_id]) {
          productMap[row.product_id] = {
            product_id: row.product_id,
            product_shop_id: row.product_shop_id,
            product_name: row.product_name,
            synced: row.product_synced,
            variants: [],
          };
        }

        if (row.variant_id) {
          productMap[row.product_id].variants.push({
            variant_id: row.variant_id,
            variant_product_type_id: row.variant_product_type_id!,
            variant_shop_id: row.variant_shop_id!,
            variant_name: row.variant_name!,
            variant_sku: row.variant_sku!,
            variant_buying_price: row.variant_buying_price!,
            variant_selling_price: row.variant_selling_price!,
            variant_current_stock: row.variant_current_stock!,
            variant_unit_measure: row.variant_unit_measure!,
            synced: row.variant_synced!,
          });
        }
      }

      setProducts(Object.values(productMap));
    } catch (err) {
      console.error("❌ Failed to query database products:", err);
      setError(err instanceof Error ? err.message : "Database fetch failure");
    } finally {
      setIsLoading(false);
    }
  } , [db]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return { products, isLoading, error, refresh: fetchProducts };
}