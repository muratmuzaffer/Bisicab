import { AdminBoardingsClient } from '@/components/admin-boardings-client';

export const metadata = {
  title: 'Panel Admin — Biniş',
  description: 'Günlük biniş kayıtları yönetimi',
};

export default function PanelAdminPage() {
  return <AdminBoardingsClient />;
}
