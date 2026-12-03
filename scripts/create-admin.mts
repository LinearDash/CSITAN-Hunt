// Creates an admin account. Run: npm run create-admin  (.mts so top-level await works)
// Reads Supabase URL and service-role key from .env.local. Safe to run repeatedly.
import { input, password } from "@inquirer/prompts";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const email = (await input({ message: "Admin email:" })).trim().toLowerCase();
const pw = await password({ message: "Password (min 8 chars):", mask: "*" });
if (pw !== (await password({ message: "Repeat password:", mask: "*" }))) {
  console.error("Passwords do not match.");
  process.exit(1);
}
if (pw.length < 8) {
  console.error("Password too short.");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password: pw,
  email_confirm: true,
});
if (error || !data.user) {
  console.error("Could not create user:", error?.message);
  process.exit(1);
}

// The signup trigger already created the profile row; promote it.
const { error: promoteError } = await supabase
  .from("profiles")
  .update({ is_admin: true })
  .eq("id", data.user.id);
if (promoteError) {
  console.error("User created but could not set is_admin:", promoteError.message);
  process.exit(1);
}

console.log(`Admin created: ${email}`);
