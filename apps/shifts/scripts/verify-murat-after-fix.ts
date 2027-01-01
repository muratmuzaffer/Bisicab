import fs from 'node:fs';
import {
  applySwapsToEntries,
  swapsForMonth,
} from '../src/lib/swap-utils';
import { applyMarketSalesToEntries, marketSalesForMonth } from '../src/lib/market-utils';

async function main() {
  const data = JSON.parse(fs.readFileSync('data/schedules/2026-08.json', 'utf8'));
  const muratRaw = data.entries.filter((e: { driverName: string }) => e.driverName === 'Murat MUZAFFER');
  const rawHours = muratRaw.reduce(
    (s: number, e: { durationHours: number }) => s + e.durationHours,
    0
  );
  console.log('saved Murat raw', muratRaw.length, `${rawHours}h`);
  console.log(
    'Aug2',
    muratRaw.find((e: { shiftDate: string }) => e.shiftDate === '2026-08-02')
  );

  const swaps = (await (await fetch('https://bisicab-shifts.vercel.app/api/swaps')).json()).swaps;
  const listings = (await (await fetch('https://bisicab-shifts.vercel.app/api/market')).json())
    .listings;
  let entries = applySwapsToEntries(data.entries, swapsForMonth(swaps, 2026, 8));
  entries = applyMarketSalesToEntries(entries, marketSalesForMonth(listings, 2026, 8));

  const hours = (name: string) =>
    entries
      .filter((e) => e.driverName === name)
      .reduce((s, e) => s + e.durationHours, 0);

  for (const name of [
    'Murat MUZAFFER',
    'Omer GULAYLAR',
    'Emre ERKILETLIOGLU',
    'Yigit Firat ERKAYA',
    'Alperen KARAKUS',
  ]) {
    console.log('current', name, `${hours(name)}h`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
