// src/app/index.tsx
import { StyleSheet, View } from "react-native";
import Auth from "@/components/auth/auth";

export default function IndexPage() {
  return (
    <View style={styles.appViewContainer}>
      <Auth />
    </View>
  );
}

const styles = StyleSheet.create({
  appViewContainer: {
    flex: 1,
    backgroundColor: "#f5f5f7",
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
});