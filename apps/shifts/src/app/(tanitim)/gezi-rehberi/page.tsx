import type { Metadata } from 'next';
import Link from 'next/link';
import { Article } from '@/components/article';
import { LezzetListesi } from '@/components/lezzet-listesi';
import { RehberRotalari, type Rota } from '@/components/rehber-rotalari';

export const metadata: Metadata = {
  title: 'Kordon ve Konak gezi rehberi: yarım günlük iki rota · BisiCab',
  description:
    'Alsancak, Kordon, Konak ve Kemeraltı için yarım günlük iki gezi rotası; ne zaman gidilir, ne yenir, nerede fotoğraf çekilir.',
  alternates: { canonical: '/gezi-rehberi' },
};

const ROTALAR: readonly Rota[] = [
  {
    id: 'sabah',
    ad: 'Sabah',
    baslik: 'Kemeraltı’ndan Kordon’a',
    adimlar: [
      ['Konak Meydanı', 'Güne Saat Kulesi’nin önünde başlayın. Meydan sabah erken saatte sakindir ve fotoğraf çekmek kolaydır. Yalı Camii’nin çinilerine de bakın.'],
      ['Kemeraltı Çarşısı', 'Yüzyıllardır alışveriş yapılan, sokakları birbirine dolanan büyük bir çarşı. Kaybolmak işin bir parçası.'],
      ['Kızlarağası Hanı', 'Mola için 18. yüzyıldan kalma hanın avlusu iyi bir seçenektir. Kahvenizi burada için.'],
      ['Kordon', 'Meydana dönüp sahilden Alsancak’a doğru çıkın.'],
    ],
  },
  {
    id: 'aksam',
    ad: 'Akşamüstü',
    baslik: 'Alsancak’tan gün batımına',
    adimlar: [
      ['Alsancak sokakları', 'Eski cumbalı evlerin arasında dolaşarak başlayın. Kıbrıs Şehitleri Caddesi kalabalık ve canlıdır; yan sokaklar daha sakindir.'],
      ['Kordon', 'Gün batımından bir saat kadar önce sahile inin. İzmir Körfezi batıya baktığı için güneş suyun üzerinde alçalır.'],
      ['Gündoğdu Meydanı', 'Çimlerde oturabilir ya da sahil boyunca Konak’a doğru devam edebilirsiniz.'],
      ['Saat Kulesi', 'Hava karardığında kule aydınlatılır; günü burada bitirmek güzel olur.'],
    ],
  },
];

const LEZZETLER = [
  ['Boyoz', 'İzmir’e Sefarad mutfağından gelen, mayasız hamurlu bir çörek. Sabah, yanında haşlanmış yumurta ve çayla yenir.'],
  ['Gevrek', 'İzmir’de simide gevrek denir. Sahilde çayla birlikte en pratik kahvaltı.'],
  ['Kumru', 'Susamlı, nohut mayalı özel ekmeğiyle yapılan sandviç. Sıcak da soğuk da yapılır.'],
  ['Şambali', 'İrmikli, şerbetli bir tatlı. Kemeraltı’nda sıkça rastlarsınız.'],
] as const;

export default function GuidePage() {
  return (
    <Article
      title="Kordon ve Konak’ta yarım gün"
      intro="İzmir’in merkezini görmek için acele etmenize gerek yok. Biri sabah, biri akşamüstü için iki rota hazırladık; ikisi de sahil hattı üzerinde."
    >
      <RehberRotalari rotalar={ROTALAR} />
      <h2>Ne yemeli?</h2>
      <LezzetListesi lezzetler={LEZZETLER} />
      <h2>Ne zaman gitmeli?</h2>
      <p>
        İlkbahar ve sonbahar sahil için en rahat dönemlerdir. Yazın öğle saatleri çok sıcak olur; sabahı
        ya da akşamüstünü seçin, yanınıza şapka ve su alın. Kışın hava çoğunlukla ılımandır ama sahil
        rüzgârlı olabilir, ince bir mont işe yarar.
      </p>
      <h2>Fotoğraf için</h2>
      <ul>
        <li>Saat Kulesi: kalabalık başlamadan, sabah erken.</li>
        <li>Pasaport İskelesi: vapurlar yanaşırken.</li>
        <li>Gündoğdu Meydanı: gün batımında, körfeze doğru.</li>
      </ul>
      <p>
        Yol üzerindeki yerlerin kısa hikâyeleri için <Link href="/guzergah">güzergâh sayfasına</Link>{' '}
        bakın.
      </p>
    </Article>
  );
}
