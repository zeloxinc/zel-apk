import React from "react";
import { View, Text, FlatList, StyleSheet, RefreshControl, ActivityIndicator } from "react-native";
import { useSales, HydratedSaleReceipt } from "@/hooks/fetchData/useSale";

export function SalesScreen() {
  const { receipts, isLoading, error, refresh } = useSales();

  if (isLoading && receipts.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    );
  }

  const renderReceiptRow = ({ item }: { item: HydratedSaleReceipt }) => (
    <View style={styles.receiptCard}>
      {/* Header Summary Row */}
      <View style={styles.receiptHeader}>
        <View>
          <Text style={styles.receiptId}>Receipt: {item.receipt_id.substring(0, 8).toUpperCase()}</Text>
          <Text style={styles.dateSub}>{item.receipt_created_at}</Text>
        </View>
        <View style={styles.amountBadge}>
          <Text style={styles.amountText}>KES {item.receipt_total_amount.toLocaleString()}</Text>
          <Text style={styles.syncState}>{item.synced ? "Synced ✓" : "Local Cloud Pending ⏳"}</Text>
        </View>
      </View>

      {/* Embedded Line Sub-Items Map */}
      <View style={styles.itemsWrapper}>
        {item.items.map((subItem) => (
          <View key={subItem.sale_item_id} style={styles.itemLine}>
            <Text style={styles.productLabel}>
              {subItem.product_name} ({subItem.variant_name}) x {subItem.sale_item_quantity}
            </Text>
            <Text style={styles.lineTotal}>
              KES {(subItem.sale_item_quantity * subItem.sale_item_unit_price).toLocaleString()}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <FlatList
      data={receipts}
      keyExtractor={(item) => item.receipt_id}
      renderItem={renderReceiptRow}
      contentContainerStyle={styles.listPadding}
      ListEmptyComponent={<Text style={styles.empty}>No transaction records saved locally.</Text>}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} colors={["#000"]} />}
    />
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  listPadding: { padding: 16 },
  receiptCard: { backgroundColor: "#fff", padding: 14, borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: "#eee" },
  receiptHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: "#f5f5f5" },
  receiptId: { fontSize: 14, fontWeight: "bold", color: "#111" },
  dateSub: { fontSize: 11, color: "#888", marginTop: 2 },
  amountBadge: { alignItems: "flex-end" },
  amountText: { fontSize: 15, fontWeight: "700", color: "#000" },
  syncState: { fontSize: 10, color: "#777", marginTop: 2 },
  itemsWrapper: { marginTop: 8 },
  itemLine: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  productLabel: { fontSize: 13, color: "#444", flex: 0.8 },
  lineTotal: { fontSize: 13, fontWeight: "500", color: "#111" },
  empty: { textAlign: "center", color: "#999", marginTop: 30 }
});