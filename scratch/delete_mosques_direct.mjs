import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Read .env.local manually
const envContent = fs.readFileSync('.env.local', 'utf-8');
const env = {};
envContent.split('\n').forEach(line => {
  const [key, ...vals] = line.split('=');
  if (key && vals.length) {
    env[key.trim()] = vals.join('=').trim();
  }
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log("Supabase URL:", supabaseUrl);
console.log("Using key:", serviceKey ? serviceKey.substring(0, 15) + '...' : 'NONE');

if (!supabaseUrl || !serviceKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey);

async function run() {
  console.log("\nFetching current mosques from database...");
  const { data: mosques, error } = await supabase.from('mosques').select('id, name, area, created_at');

  if (error) {
    console.error("Error fetching mosques:", error);
    return;
  }

  console.log(`Total mosques currently in DB: ${mosques.length}`);

  // Load target names from import_kareli_mosques.sql
  if (!fs.existsSync('import_kareli_mosques.sql')) {
    console.log("import_kareli_mosques.sql not found.");
    mosques.forEach(m => console.log(`- ${m.name} (${m.area}) [ID: ${m.id}]`));
    return;
  }

  const importSql = fs.readFileSync('import_kareli_mosques.sql', 'utf-8');
  const targetNames = [];
  const regex = /VALUES \('(.+?)', '/g;
  let match;
  while ((match = regex.exec(importSql)) !== null) {
    targetNames.push(match[1].replace(/''/g, "'"));
  }

  console.log(`Target names to delete: ${targetNames.length}`);

  const toDelete = mosques.filter(m => targetNames.includes(m.name));
  console.log(`Found ${toDelete.length} matching mosques in database.`);

  if (toDelete.length === 0) {
    console.log("\nNo matching mosques from the 50 list were found in DB. Here are all mosques currently in DB:");
    mosques.forEach(m => console.log(`- ${m.name} (${m.area}) [ID: ${m.id}]`));
    return;
  }

  const deleteIds = toDelete.map(m => m.id);
  console.log("Deleting matching mosques...");

  const { error: delError } = await supabase
    .from('mosques')
    .delete()
    .in('id', deleteIds);

  if (delError) {
    console.error("Error deleting mosques:", delError);
  } else {
    console.log(`\nSuccessfully deleted ${toDelete.length} mosques from database!`);
    const { data: remaining } = await supabase.from('mosques').select('id, name');
    console.log(`Remaining mosques in DB: ${remaining ? remaining.length : 0}`);
  }
}

run();
