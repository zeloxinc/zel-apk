import * as SQLite from "expo-sqlite";
import { executeTwoWaySync } from "../sqlite/sync"; 
import { createClient } from "@/lib/supabase/client"; 

interface SignOutOptions {
  force?: boolean;
}

export async function completeUserSignOut(
  db: SQLite.SQLiteDatabase,
  options: SignOutOptions = { force: false }
) {
  const supabase = createClient();
  let syncResult = { success: true, uploaded: 0, downloaded: 0 };

  if (!options.force) {
    try {
      syncResult = await executeTwoWaySync(db);
      if (!syncResult.success) {
        throw new Error("SYNC_VALIDATION_FAILED");
      }
    } catch (syncError) {
      console.error("⚠️ [SignOut Pre-flight Sync Failed]:", syncError);
      throw new Error("SYNC_PHASE_FAILED");
    }
  }

  try {
    const { error: authError } = await supabase.auth.signOut();
    if (authError) {
      console.error("Supabase cloud engine rejected native sign-out token:", authError);
    }
  } catch (authErr) {
    console.error("Failed executing remote cloud auth sign out:", authErr);
  }

  try {
    await db.execAsync(`
      DELETE FROM shops;
      DELETE FROM profiles;
      DELETE FROM settings;
      DELETE FROM products;
      DELETE FROM variants;
      DELETE FROM sale_receipts;
      DELETE FROM sale_items;
      DELETE FROM deletions_outbox;
      VACUUM; -- Reclaims unused storage space on the native disk drive immediately
    `);
  } catch (dbError) {
    console.error("SQLite database cache purge failed due to active engine locks:", dbError);
    throw new Error("DB_PURGE_PHASE_FAILED");
  }

  return {
    uploaded: syncResult.uploaded,
    downloaded: syncResult.downloaded,
  };
}