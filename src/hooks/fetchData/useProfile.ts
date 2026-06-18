import { useState, useEffect, useCallback } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { LocalProfile, LocalShop } from "@/lib/sqlite/db"; 

export interface ActiveProfileState extends LocalProfile {
  shop_name: string | null;
}

export function useProfile() {
  const db = useSQLiteContext();
  const [profile, setProfile] = useState<ActiveProfileState | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await db.getFirstAsync<ActiveProfileState>(`
        SELECT 
          p.profile_user_id,
          p.staff_id,
          p.profile_full_name,
          p.role_name,
          p.shop_id,
          s.shop_name
        FROM profiles p
        LEFT JOIN shops s ON p.shop_id = s.shop_id
        LIMIT 1;
      `);
      
      setProfile(res || null);
    } catch (err) {
      console.error("❌ Profile retrieval exception:", err);
      setError(err instanceof Error ? err.message : "Profile lookup failure");
    } finally {
      setIsLoading(false);
    }
  }, [db]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return { profile, isLoading, error, refresh: fetchProfile };
}