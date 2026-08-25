import { redirect } from 'next/navigation';

/** Eski adres — /panel/admin */
export default function LegacyBinisAdminPage() {
  redirect('/panel/admin');
}
