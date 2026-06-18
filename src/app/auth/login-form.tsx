import React, { useState } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator, 
  StyleSheet 
} from "react-native";
import { createClient } from "@/lib/supabase/client"; // Your native client wrapper
import { useSQLiteContext } from "expo-sqlite";
// import { seedLocalDatabase } from "@/lib/sqlite/seed"; // Path to your native database seeder

type Step = "email" | "pin";

interface LoginFormProps {
  onNavigateToSignUp: () => void;
  onNavigateToChoosePath: () => void;
  onNavigateToDashboard: () => void;
  onNavigateToPos: () => void;
  onNavigateToOnboarding: () => void;
}

export function LoginForm({
  onNavigateToSignUp,
  onNavigateToChoosePath,
  onNavigateToDashboard,
  onNavigateToPos,
  onNavigateToOnboarding,
}: LoginFormProps) {
  const db = useSQLiteContext();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function handleEmailContinue() {
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setStep("pin");
  }

  async function handleUnlock() {
    if (pin.length < 6) {
      setError("Enter all 6 digits.");
      return;
    }

    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      // 1. Authenticate via Supabase Auth
      const { data: authData, error: loginError } = await supabase.auth.signInWithPassword({ 
        email, 
        password: pin 
      });
      
      if (loginError) throw loginError;

      const user = authData.user;
      if (!user) throw new Error("Missing session.");

      // 2. Fetch Deep Joined Employee and Tenant Profiles
      const { data: staffData, error: staffError } = await supabase
        .from("staff")
        .select(`
          staff_id,
          staff_shop_id,
          staff_roles ( role_name ),
          staff_profiles ( profile_full_name )
        `)
        .eq("staff_user_id", user.id)
        .maybeSingle();

      if (staffError) throw staffError;

      // 3. Match Onboarding Exceptions
      if (!staffData) {
        const { data: profileCheck, error: profileCheckError } = await supabase
          .from("staff_profiles")
          .select("profile_full_name")
          .eq("profile_user_id", user.id)
          .maybeSingle();

        if (profileCheckError) throw profileCheckError;
        if (!profileCheck) {
          throw new Error("No account found for this email. Please sign up first.");
        }

        // Cache base record to local SQLite profiles table
        await db.runAsync(
          `INSERT INTO profiles (profile_user_id, staff_id, profile_full_name, role_name, shop_id)
           VALUES (?, '', ?, '', '')
           ON CONFLICT(profile_user_id) DO UPDATE SET profile_full_name = excluded.profile_full_name;`,
          user.id,
          profileCheck.profile_full_name
        );

        onNavigateToChoosePath();
        return;
      }

      // 4. Parse Complex Joined JSON payloads cleanly
      const staffId = staffData.staff_id;
      const shopId = staffData.staff_shop_id;
      const roleName = (staffData.staff_roles as any)?.role_name;
      const fullName = (staffData.staff_profiles as any)?.profile_full_name;

      if (!shopId || !roleName) {
        onNavigateToChoosePath();
        return;
      }

      // 5. Update local store state details atomically
      await db.runAsync(
        `INSERT INTO profiles (profile_user_id, staff_id, profile_full_name, role_name, shop_id)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(profile_user_id) DO UPDATE SET
           staff_id = excluded.staff_id,
           profile_full_name = excluded.profile_full_name,
           role_name = excluded.role_name,
           shop_id = excluded.shop_id;`,
        user.id,
        staffId,
        fullName || "Staff Member",
        roleName,
        shopId
      );

      // 6. Seed SQLite Database with cloud changesets
      // await seedLocalDatabase(db, user.id, shopId);

      // 7. Dynamic Role-Based Routing Resolution
      if (roleName === "Owner" || roleName === "Admin") {
        onNavigateToDashboard();
      } else if (roleName.toLowerCase() === "cashier") {
        onNavigateToPos();
      } else {
        onNavigateToOnboarding();
      }
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      {step === "email" ? (
        <View>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Enter your email address to continue.</Text>

          <Text style={styles.label}>Email address</Text>
          <TextInput
            style={[styles.input, error ? styles.inputError : null]}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            placeholder="somebody@example.com"
            value={email}
            onChangeText={(val) => {
              setEmail(val);
              setError(null);
            }}
          />

          {error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity style={styles.button} onPress={handleEmailContinue}>
            <Text style={styles.buttonText}>Continue</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onNavigateToSignUp}>
            <Text style={styles.linkText}>New to Zelshop? Create your shop</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View>
          <Text style={styles.title}>Enter your PIN.</Text>
          
          <View style={styles.subtitleContainer}>
            <Text style={styles.subtitleText}>6-digit pin for </Text>
            <TouchableOpacity onPress={() => { setStep("email"); setPin(""); setError(null); }}>
              <Text style={styles.emailChangeLink}>{email}</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.pinInputHidden}
            keyboardType="numeric"
            maxLength={6}
            secureTextEntry
            placeholder="******"
            value={pin}
            onChangeText={(val) => {
              setPin(val);
              setError(null);
            }}
          />

          {error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity
            style={[styles.button, (isLoading || pin.length < 6) && styles.buttonDisabled]}
            onPress={handleUnlock}
            disabled={isLoading || pin.length < 6}
          >
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.buttonText}>Unlocking your shop…</Text>
              </View>
            ) : (
              <Text style={styles.buttonText}>Head to your Shop</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => { setStep("email"); setPin(""); setError(null); }}>
            <Text style={styles.linkText}>Use a different email</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", color: "#000", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#888", marginBottom: 20 },
  subtitleContainer: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  subtitleText: { fontSize: 13, color: "#888" },
  emailChangeLink: { fontSize: 13, color: "#000", textDecorationLine: "underline", fontWeight: "500" },
  label: { fontSize: 13, color: "#555", marginBottom: 6 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 12, borderRadius: 8, fontSize: 15, backgroundColor: "#f9f9f9" },
  inputError: { borderColor: "red" },
  errorText: { color: "red", fontSize: 13, marginTop: 6, fontWeight: "500" },
  pinInputHidden: { borderWidth: 1, borderColor: "#ccc", padding: 12, borderRadius: 8, textAlign: "center", letterSpacing: 8, fontSize: 18, marginVertical: 15, backgroundColor: "#f9f9f9" },
  button: { backgroundColor: "#000", padding: 14, borderRadius: 8, alignItems: "center", marginTop: 15 },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  loadingContainer: { flexDirection: "row", alignItems: "center" },
  linkText: { color: "#555", textAlign: "center", marginTop: 20, textDecorationLine: "underline", fontSize: 13 }
});