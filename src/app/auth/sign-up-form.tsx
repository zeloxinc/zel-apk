import React, { useState } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator, 
  StyleSheet 
} from "react-native";
import { createClient } from "@/lib/supabase/client"; 
import { useSQLiteContext } from "expo-sqlite";

type Step = "info" | "pin";

type FormErrors = {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
};

interface SignUpFormProps {
  onSuccess: () => void;
  onNavigateToLogin: () => void;
}

export function SignUpForm({ onSuccess, onNavigateToLogin }: SignUpFormProps) {
  const db = useSQLiteContext();

  const [step, setStep] = useState<Step>("info");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);

  function validatePhone(value: string) {
    if (value.length !== 9) return "Phone number must be exactly 9 digits.";
    if (!/^[71]/.test(value)) return "Phone number must start with 7 or 1.";
    return null;
  }

  function handlePhoneChange(value: string) {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length > 9) return;
    setPhone(cleaned);
    setFieldErrors(prev => ({ ...prev, phone: undefined }));
    setError(null);
  }

  function handleInfoNext() {
    const errors: FormErrors = {};

    if (!firstName.trim()) errors.firstName = "First name is required.";
    if (!lastName.trim()) errors.lastName = "Last name is required.";

    const phoneError = validatePhone(phone);
    if (!phone.trim()) {
      errors.phone = "Phone number is required.";
    } else if (phoneError) {
      errors.phone = phoneError;
    }

    if (!email.trim()) {
      errors.email = "Email address is required.";
    } else if (!/^\S+@\S+\.\S+$/.test(email)) {
      errors.email = "Enter a valid email address.";
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) return;

    setError(null);
    setStep("pin");
  }

  async function handleCreateAccount() {
    if (pin.length < 6) {
      setError("Enter all 6 PIN digits.");
      return;
    }
    if (pin !== confirmPin) {
      setError("PINs don't match. Try again.");
      return;
    }

    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password: pin, 
      });

      if (authError) throw authError;
      const user = data.user;
      if (!user) throw new Error("Authentication failed.");

      if (user.identities && user.identities.length === 0) {
        throw new Error("An account already exists for this email. Please log in.");
      }

      const fullName = `${firstName} ${lastName}`;
      const formattedPhone = `+254${phone}`;

      const { error: profileError } = await supabase
        .from("staff_profiles")
        .insert([
          {
            profile_user_id: user.id,
            profile_full_name: fullName,
            profile_phone_number: formattedPhone,
          },
        ]);

      if (profileError) throw profileError;

      // 3. Initialize native offline profile identity via SQLite
      await db.runAsync(
        `INSERT INTO profiles (profile_user_id, staff_id, profile_full_name, role_name, shop_id) 
         VALUES (?, '', ?, '', '')
         ON CONFLICT(profile_user_id) DO UPDATE SET
           profile_full_name = excluded.profile_full_name;`,
        user.id,
        fullName
      );

      onSuccess();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      {step === "info" ? (
        <View>
          <Text style={styles.headerTitle}>Let's create your account</Text>
          
          {/* First Name Input */}
          <Text style={styles.label}>First Name</Text>
          <TextInput
            style={[styles.input, fieldErrors.firstName ? styles.inputError : null]}
            placeholder="Jane"
            value={firstName}
            onChangeText={(val) => {
              setFirstName(val);
              setFieldErrors(prev => ({ ...prev, firstName: undefined }));
            }}
          />
          {fieldErrors.firstName && <Text style={styles.errorText}>{fieldErrors.firstName}</Text>}

          {/* Last Name Input */}
          <Text style={styles.label}>Last Name</Text>
          <TextInput
            style={[styles.input, fieldErrors.lastName ? styles.inputError : null]}
            placeholder="Paul"
            value={lastName}
            onChangeText={(val) => {
              setLastName(val);
              setFieldErrors(prev => ({ ...prev, lastName: undefined }));
            }}
          />
          {fieldErrors.lastName && <Text style={styles.errorText}>{fieldErrors.lastName}</Text>}

          {/* Phone Input */}
          <Text style={styles.label}>Phone Number</Text>
          <View style={[styles.phoneRow, fieldErrors.phone ? styles.inputError : null]}>
            <Text style={styles.prefix}>+254</Text>
            <TextInput
              style={styles.phoneInput}
              keyboardType="numeric"
              maxLength={9}
              placeholder="712345678"
              value={phone}
              onChangeText={handlePhoneChange}
            />
          </View>
          {fieldErrors.phone && <Text style={styles.errorText}>{fieldErrors.phone}</Text>}

          {/* Email Input */}
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={[styles.input, fieldErrors.email ? styles.inputError : null]}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="jane@example.com"
            value={email}
            onChangeText={(val) => {
              setEmail(val);
              setFieldErrors(prev => ({ ...prev, email: undefined }));
            }}
          />
          {fieldErrors.email && <Text style={styles.errorText}>{fieldErrors.email}</Text>}

          {error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity style={styles.button} onPress={handleInfoNext}>
            <Text style={styles.buttonText}>Continue</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onNavigateToLogin}>
            <Text style={styles.linkText}>Already have an account? Login</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View>
          <Text style={styles.headerTitle}>Set your PIN</Text>
          <Text style={styles.subtitle}>6 digits. You'll use this to log in every time.</Text>

          {/* Base Secure Code Inputs */}
          <Text style={styles.labelTitle}>Create PIN</Text>
          <TextInput
            style={styles.pinInputHidden}
            keyboardType="numeric"
            maxLength={6}
            secureTextEntry
            placeholder="******"
            value={pin}
            onChangeText={setPin}
          />

          <Text style={styles.labelTitle}>Confirm PIN</Text>
          <TextInput
            style={styles.pinInputHidden}
            keyboardType="numeric"
            maxLength={6}
            secureTextEntry
            placeholder="******"
            value={confirmPin}
            onChangeText={setConfirmPin}
          />

          {error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity 
            style={[styles.button, (isLoading || pin.length < 6 || confirmPin.length < 6) && styles.buttonDisabled]} 
            onPress={handleCreateAccount}
            disabled={isLoading || pin.length < 6 || confirmPin.length < 6}
          >
            {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create Account</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => { setStep("info"); setPin(""); setConfirmPin(""); setError(null); }}>
            <Text style={styles.linkText}>Back</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// Bare structural properties for layout orchestration
const styles = StyleSheet.create({
  container: { padding: 20 },
  headerTitle: { fontSize: 22, fontWeight: "bold", marginBottom: 15 },
  subtitle: { fontSize: 13, color: "#888", marginBottom: 20 },
  label: { fontSize: 12, marginTop: 10, marginBottom: 4, color: "#555" },
  labelTitle: { fontSize: 11, textAlign: "center", color: "#666", marginTop: 15 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 10, borderRadius: 8, fontSize: 15 },
  inputError: { borderColor: "red" },
  errorText: { color: "red", fontSize: 12, marginTop: 3 },
  phoneRow: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#ccc", borderRadius: 8 },
  prefix: { paddingHorizontal: 10, fontSize: 15, color: "#555" },
  phoneInput: { flex: 1, padding: 10, fontSize: 15 },
  pinInputHidden: { borderWidth: 1, borderColor: "#ccc", padding: 12, borderRadius: 8, textAlign: "center", letterSpacing: 8, fontSize: 18, marginVertical: 8 },
  button: { backgroundColor: "#000", padding: 14, borderRadius: 8, alignItems: "center", marginTop: 20 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  linkText: { color: "#000", textAlign: "center", marginTop: 15, textDecorationLine: "underline" }
});