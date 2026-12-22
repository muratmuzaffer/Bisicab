import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Gizlilik ve Çerez Politikası · BisiCab Vardiya',
  description: 'BisiCab Vardiya sitesinin kişisel veri, çerez ve reklam politikası (KVKK).',
};

const UPDATED = '22 Aralık 2026';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/" className="text-sm font-semibold text-muted-foreground hover:text-foreground">
        ← Ana sayfaya dön
      </Link>

      <div className="card mt-4 space-y-6 p-6 sm:p-8">
        <header className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Gizlilik ve Çerez Politikası
          </h1>
          <p className="text-xs text-muted-foreground">Son güncelleme: {UPDATED}</p>
        </header>

        <Section title="1. Veri sorumlusu">
          <p>
            Bu site (bisicab-shifts.vercel.app), İzmir Alsancak Limanı – Konak Saat Kulesi hattında
            hizmet veren BisiCab sürücülerinin vardiya çizelgesini, vardiya değişimlerini ve
            duyurularını paylaşmak için işletilmektedir. 6698 sayılı Kişisel Verilerin Korunması
            Kanunu (KVKK) kapsamında veri sorumlusu BisiCab yönetimidir.
          </p>
        </Section>

        <Section title="2. Hangi verileri işliyoruz?">
          <ul className="list-disc space-y-1 pl-5">
            <li>Sürücüler için ad soyad, sicil numarası ve telefon numarası</li>
            <li>Vardiya çizelgesi, vardiya değişimi ve pazar ilanı kayıtları</li>
            <li>Telefon doğrulaması için gönderilen tek kullanımlık SMS kodları</li>
            <li>
              Teknik veriler: IP adresi, tarayıcı ve cihaz bilgisi, ziyaret edilen sayfalar
              (barındırma ve reklam hizmetleri tarafından otomatik olarak)
            </li>
          </ul>
        </Section>

        <Section title="3. Verileri hangi amaçla kullanıyoruz?">
          <ul className="list-disc space-y-1 pl-5">
            <li>Sürücülerin kendi vardiyalarını görmesi ve vardiya değişimi yapabilmesi</li>
            <li>Giriş yapan kişinin gerçekten ilgili sürücü olduğunun doğrulanması</li>
            <li>Sitenin güvenliğinin ve çalışmasının sağlanması</li>
            <li>Sitenin giderlerini karşılamak için reklam gösterilmesi</li>
          </ul>
          <p>
            Hukuki sebep: KVKK m.5/2 (c) iş ilişkisinin ifası, (f) meşru menfaat ve kişiselleştirilmiş
            reklam çerezleri için m.5/1 açık rıza.
          </p>
        </Section>

        <Section title="4. Çerezler ve tarayıcı depolaması">
          <p>
            <strong className="text-foreground">Zorunlu:</strong> Oturumunuzu açık tutmak için bir
            oturum çerezi ve adınızı, telefonunuzu ve &quot;beni hatırla&quot; tercihinizi
            hatırlamak için tarayıcınızın yerel depolaması (localStorage) kullanılır. Bunlar olmadan
            site çalışmaz.
          </p>
          <p>
            <strong className="text-foreground">Reklam:</strong> Bu sitede Google AdSense reklamları
            gösterilir. Google ve iş ortakları, bu ve diğer sitelere yaptığınız ziyaretlere göre
            reklam sunmak için çerez kullanabilir. Çerez bildiriminde &quot;Reddet&quot;i seçerseniz
            yalnızca kişiselleştirilmemiş reklamlar gösterilir. Google&apos;ın reklam çerezlerini
            nasıl kullandığını{' '}
            <a
              href="https://policies.google.com/technologies/ads?hl=tr"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-foreground underline"
            >
              Google Reklam Politikası
            </a>{' '}
            sayfasında okuyabilir, kişiselleştirilmiş reklamları{' '}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-foreground underline"
            >
              Google Reklam Ayarları
            </a>{' '}
            üzerinden kapatabilirsiniz.
          </p>
          <p>
            Tercihinizi değiştirmek için tarayıcınızda bu sitenin verilerini silmeniz yeterlidir;
            çerez bildirimi bir sonraki ziyaretinizde yeniden gösterilir.
          </p>
        </Section>

        <Section title="5. Veriler kimlerle paylaşılıyor?">
          <p>
            Veriler satılmaz. Hizmetin çalışması için şu hizmet sağlayıcılarla, yalnızca gerekli
            ölçüde paylaşılır: Vercel (barındırma), Supabase (veritabanı), Netgsm (SMS doğrulama) ve
            Google (reklam). Vercel, Supabase ve Google&apos;ın sunucuları yurt dışında
            bulunabileceğinden, bu hizmetlerin kullanımı kişisel verilerin yurt dışına aktarılmasını
            içerebilir.
          </p>
        </Section>

        <Section title="6. Saklama süresi">
          <p>
            Vardiya ve hesap verileri, sürücünün BisiCab ile çalışması süresince ve yasal
            yükümlülüklerin gerektirdiği süre boyunca saklanır; sonrasında silinir veya anonim hâle
            getirilir.
          </p>
        </Section>

        <Section title="7. Haklarınız">
          <p>
            KVKK m.11 uyarınca verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme,
            düzeltilmesini veya silinmesini isteme, aktarıldığı kişileri öğrenme, itiraz etme ve
            zararın giderilmesini talep etme haklarına sahipsiniz. Başvurularınızı BisiCab yönetimine
            iletebilirsiniz.
          </p>
        </Section>
      </div>
    </main>
  );
}
