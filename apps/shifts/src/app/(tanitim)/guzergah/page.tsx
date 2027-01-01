import type { Metadata } from 'next';
import Link from 'next/link';
import { Article } from '@/components/article';

export const metadata: Metadata = {
  title: 'Güzergâh: Alsancak Limanı – Konak Saat Kulesi · BisiCab',
  description:
    'BisiCab hattının geçtiği yerler: Alsancak Limanı, Gündoğdu Meydanı, Cumhuriyet Meydanı, Pasaport ve Konak Saat Kulesi.',
  alternates: { canonical: '/guzergah' },
};

export default function RoutePage() {
  return (
    <Article
      title="Alsancak Limanı – Konak Saat Kulesi hattı"
      intro="Hat, İzmir’in iki eski merkezini sahilden birbirine bağlar. Kuzeyden güneye doğru, yolda karşınıza çıkacak yerler şunlar."
    >
      <h2>Alsancak Limanı</h2>
      <p>
        Hattın kuzey ucu. Liman, kentin ticaret tarihinin önemli bir parçasıdır. Hemen yakınındaki
        Alsancak Garı, 1850’lerin sonunda İzmir–Aydın demiryolu için yapıldı; bu hat Anadolu’nun
        ilk demiryoludur. Kafe ve dükkânlarıyla bilinen Kıbrıs Şehitleri Caddesi de buradan yürüyerek
        ulaşılacak mesafededir.
      </p>
      <h2>Kordon ve Gündoğdu Meydanı</h2>
      <p>
        Limandan güneye inince Kordon başlar. Bir yanda körfez, diğer yanda apartmanlar ve kafeler
        uzanır. Gündoğdu Meydanı’ndaki çim alan, özellikle akşamüstü İzmirlilerin oturup denizi
        izlediği yerdir. Atatürk’ün İzmir’de kaldığı ve bugün müze olan ev de Kordon üzerindedir.
      </p>
      <h2>Cumhuriyet Meydanı</h2>
      <p>
        Meydanın ortasındaki atlı Atatürk Anıtı, İtalyan heykeltıraş Pietro Canonica’nın eseridir ve
        1932’de açıldı. Atatürk burada eliyle denizi işaret eder; kaide üzerinde “Ordular! İlk
        hedefiniz Akdeniz’dir. İleri!” sözü yer alır.
      </p>
      <h2>Pasaport</h2>
      <p>
        Küçük tarihi iskelesi bugün de vapurlara hizmet verir. Çevresindeki çay bahçeleri, yolculuğa
        ara vermek isteyenler için iyi bir duraktır.
      </p>
      <h2>Konak Pier</h2>
      <p>
        19. yüzyıl sonunda gümrük binası olarak yapılan demir konstrüksiyonlu yapı, bugün alışveriş ve
        yeme içme merkezi olarak kullanılıyor. Tasarımı sık sık Gustave Eiffel’e atfedilir.
      </p>
      <h2>Konak Saat Kulesi</h2>
      <p>
        Hattın güney ucu ve İzmir’in simgesi. Kule 1901’de, II. Abdülhamid’in tahta çıkışının 25. yılı
        için yapıldı; mimarı Raymond Charles Péré’dir. Hemen yanında çinileriyle dikkat çeken küçük
        Yalı Camii, arkasında Kemeraltı Çarşısı vardır.
      </p>
      <h2>Yolculuktan önce</h2>
      <p>
        Hattın tamamını gitmek zorunda değilsiniz; ineceğiniz yeri sürücüyle konuşun. Ücretin
        mesafeye göre nasıl değiştiğini <Link href="/ucretler">ücretler sayfasında</Link> örneklerle
        anlattık.
      </p>
    </Article>
  );
}
