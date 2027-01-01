import type { Metadata } from 'next';
import Link from 'next/link';
import { Article } from '@/components/article';

export const metadata: Metadata = {
  title: 'Kordon ve Konak gezi rehberi: yarım günlük iki rota · BisiCab',
  description:
    'Alsancak, Kordon, Konak ve Kemeraltı için yarım günlük iki gezi rotası; ne zaman gidilir, ne yenir, nerede fotoğraf çekilir.',
  alternates: { canonical: '/gezi-rehberi' },
};

export default function GuidePage() {
  return (
    <Article
      title="Kordon ve Konak’ta yarım gün"
      intro="İzmir’in merkezini görmek için acele etmenize gerek yok. Biri sabah, biri akşamüstü için iki rota hazırladık; ikisi de sahil hattı üzerinde."
    >
      <h2>Sabah rotası: Kemeraltı’ndan Kordon’a</h2>
      <p>
        Güne Konak Meydanı’nda, Saat Kulesi’nin önünde başlayın. Meydan sabah erken saatte sakindir ve
        fotoğraf çekmek kolaydır. Yalı Camii’nin çinilerine baktıktan sonra Kemeraltı Çarşısı’na
        girin.
      </p>
      <p>
        Kemeraltı, yüzyıllardır alışveriş yapılan, sokakları birbirine dolanan büyük bir çarşıdır.
        Kaybolmak işin bir parçası. Mola için 18. yüzyıldan kalma Kızlarağası Hanı’nın avlusu iyi bir
        seçenektir. Kahvenizi içtikten sonra meydana dönüp sahilden Alsancak’a doğru çıkın.
      </p>
      <h2>Akşamüstü rotası: Alsancak’tan gün batımına</h2>
      <p>
        Alsancak’ın ara sokaklarında, eski cumbalı evlerin arasında dolaşarak başlayın. Kıbrıs
        Şehitleri Caddesi kalabalık ve canlıdır; yan sokaklar daha sakindir. Gün batımından bir saat
        kadar önce Kordon’a inin. İzmir Körfezi batıya baktığı için güneş suyun üzerinde alçalır.
      </p>
      <p>
        Gündoğdu Meydanı’nın çimlerinde oturabilir ya da sahil boyunca Konak’a doğru devam
        edebilirsiniz. Hava karardığında Saat Kulesi aydınlatılır; günü burada bitirmek güzel olur.
      </p>
      <h2>Ne yemeli?</h2>
      <ul>
        <li>
          <strong>Boyoz:</strong> İzmir’e Sefarad mutfağından gelen, mayasız hamurlu bir çörek. Sabah,
          yanında haşlanmış yumurta ve çayla yenir.
        </li>
        <li>
          <strong>Gevrek:</strong> İzmir’de simide gevrek denir. Sahilde çayla birlikte en pratik
          kahvaltı.
        </li>
        <li>
          <strong>Kumru:</strong> Susamlı, nohut mayalı özel ekmeğiyle yapılan sandviç. Sıcak da soğuk
          da yapılır.
        </li>
        <li>
          <strong>Şambali:</strong> İrmikli, şerbetli bir tatlı. Kemeraltı’nda sıkça rastlarsınız.
        </li>
      </ul>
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
