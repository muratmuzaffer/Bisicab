import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const envPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../.env.local');
const env = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#'))
    .map((line) => {
      const i = line.indexOf('=');
      return [line.slice(0, i), line.slice(i + 1).trim()];
    })
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(url, key);

const payload = {
  requester_name: 'Test User',
  partner_name: 'Test Partner',
  requester_date: '2026-08-06',
  partner_date: '2026-08-17',
  requester_slot: 'B1',
  partner_slot: 'F1',
  note: null,
};

const { data, error } = await supabase.from('shift_swaps').insert(payload).select('*').single();
console.log('legacy error:', error);
console.log('legacy data id:', data?.id);
if (data?.id) {
  await supabase.from('shift_swaps').delete().eq('id', data.id);
  console.log('cleaned up test row');
}
