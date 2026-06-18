import React from "react";
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from "react-native";
import { useProfile } from "@/hooks/fetchData/useProfile";

export function ProfileScreen() {
  const { profile, isLoading, error, refresh } = useProfile();

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="small" color="#000" />
      </View>
    );
  }

  if (error || !profile) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error || "No active session profile found."}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.titleTitle}>Staff Profile</Text>

      <View style={styles.card}>
        <Text style={styles.metaLabel}>Full Name</Text>
        <Text style={styles.metaValue}>{profile.profile_full_name}</Text>

        <Text style={styles.metaLabel}>Assigned Role</Text>
        <Text style={styles.metaValue}>{profile.role_name || "Unassigned"}</Text>

        <Text style={styles.metaLabel}>Workspace Tenant</Text>
        <Text style={styles.metaValue}>{profile.shop_name || "No Associated Shop Location"}</Text>

        <Text style={styles.metaLabel}>Staff Serial Identity</Text>
        <Text style={styles.metaValue}>{profile.staff_id || "Pending System ID Mapping"}</Text>
      </View>

      <TouchableOpacity style={styles.button} onPress={refresh}>
        <Text style={styles.buttonText}>Reload Session</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, flex: 1, backgroundColor: "#fafafa" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  titleTitle: { fontSize: 22, fontWeight: "bold", color: "#000", marginBottom: 15 },
  card: { backgroundColor: "#fff", padding: 16, borderRadius: 12, borderWidth: 1, borderColor: "#eee" },
  metaLabel: { fontSize: 11, color: "#aaa", textTransform: "uppercase", marginTop: 10 },
  metaValue: { fontSize: 16, color: "#222", fontWeight: "500", marginTop: 2 },
  errorText: { color: "red", fontSize: 14 },
  button: { backgroundColor: "#000", padding: 12, borderRadius: 8, alignItems: "center", marginTop: 20 },
  buttonText: { color: "#fff", fontWeight: "600" }
});