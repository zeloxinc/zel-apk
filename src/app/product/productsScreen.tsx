import React from "react";
import { 
  View, 
  Text, 
  FlatList, 
  ActivityIndicator, 
  StyleSheet, 
  RefreshControl 
} from "react-native";
import { useProducts, ProductWithVariants } from "@/hooks/fetchData/useProducts"; // Adjust relative path

export function ProductsScreen() {
  const { products, isLoading, error, refresh } = useProducts();

  if (isLoading && products.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#000" />
        <Text style={styles.statusText}>Loading inventory listings...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={[styles.statusText, { color: "red" }]}>Error: {error}</Text>
      </View>
    );
  }

  // Row Renderer for individual parent items
  const renderProductItem = ({ item }: { item: ProductWithVariants }) => (
    <View style={styles.productCard}>
      {/* Product Title Head */}
      <Text style={styles.productName}>{item.product_name}</Text>
      <Text style={styles.productIdSub}>ID: {item.product_id}</Text>

      {/* Embedded Variant Map Listings */}
      <View style={styles.variantsContainer}>
        {item.variants.length === 0 ? (
          <Text style={styles.noVariantsText}>No item variations configured</Text>
        ) : (
          item.variants.map((variant) => (
            <View key={variant.variant_id} style={styles.variantRow}>
              <View>
                <Text style={styles.variantName}>{variant.variant_name}</Text>
                <Text style={styles.variantSku}>SKU: {variant.variant_sku}</Text>
              </View>
              <View style={styles.variantMetrics}>
                <Text style={styles.variantPrice}>
                  KES {variant.variant_selling_price.toLocaleString()}
                </Text>
                <Text style={styles.variantStock}>
                  Stock: {variant.variant_current_stock} {variant.variant_unit_measure}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>
    </View>
  );

  return (
    <FlatList
      data={products}
      keyExtractor={(item) => item.product_id}
      renderItem={renderProductItem}
      contentContainerStyle={styles.listContainer}
      ListEmptyComponent={
        <Text style={styles.emptyText}>No products available in this shop workspace.</Text>
      }
      refreshControl={
        <RefreshControl refreshing={isLoading} onRefresh={refresh} colors={["#000"]} />
      }
    />
  );
}

// Clean structure configuration metrics
const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  statusText: { marginTop: 10, fontSize: 14, color: "#666" },
  listContainer: { padding: 16 },
  productCard: { backgroundColor: "#fff", padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: "#eee" },
  productName: { fontSize: 18, fontWeight: "bold", color: "#000" },
  productIdSub: { fontSize: 11, color: "#aaa", marginTop: 2 },
  variantsContainer: { marginTop: 12, borderTopWidth: 1, borderTopColor: "#f5f5f5", paddingTop: 8 },
  noVariantsText: { fontSize: 13, color: "#999", fontStyle: "italic", paddingVertical: 4 },
  variantRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#fafafa" },
  variantName: { fontSize: 14, fontWeight: "500", color: "#333" },
  variantSku: { fontSize: 12, color: "#777" },
  variantMetrics: { alignItems: "flex-end" },
  variantPrice: { fontSize: 14, fontWeight: "600", color: "#000" },
  variantStock: { fontSize: 12, color: "#666", marginTop: 2 },
  emptyText: { textAlign: "center", color: "#999", marginTop: 40, fontSize: 14 }
});