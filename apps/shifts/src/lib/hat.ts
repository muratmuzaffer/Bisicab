/** Alsancak Limanı – Konak Saat Kulesi hattının durakları, kuzeyden güneye. */
export interface HatDuragi {
  id: string;
  ad: string;
  /** Simgenin /gorsel/serit.webp içindeki yatay yeri (0–1). */
  x: number;
  lat: number;
  lng: number;
  ozet: string;
  metin: string;
}

const DURAKLAR: HatDuragi[] = [
  {
    id: 'liman',
    ad: 'Alsancak Limanı',
    x: 0.076,
    lat: 38.4374,
    lng: 27.1433,
    ozet: 'Hattın kuzey ucu. Alsancak Garı ve Kıbrıs Şehitleri Caddesi yürüme mesafesinde.',
    metin:
      'Liman, kentin ticaret tarihinin önemli bir parçasıdır. Hemen yakınındaki Alsancak Garı, 1850’lerin sonunda İzmir–Aydın demiryolu için yapıldı; bu hat Anadolu’nun ilk demiryoludur. Kafe ve dükkânlarıyla bilinen Kıbrıs Şehitleri Caddesi de buradan yürüyerek ulaşılacak mesafededir.',
  },
  {
    id: 'alsancak-iskelesi',
    ad: 'Alsancak İskelesi',
    x: 0.201,
    lat: 38.43894,
    lng: 27.14081,
    ozet: 'Körfez vapurlarının yanaştığı iskele; Kordon’un başladığı yer.',
    metin:
      'Körfezde çalışan vapurlar buraya yanaşır. Limandan güneye inince Kordon da burada başlar: bir yanda körfez, diğer yanda apartmanlar ve kafeler uzanır.',
  },
  {
    id: 'gundogdu',
    ad: 'Gündoğdu Meydanı',
    x: 0.35,
    lat: 38.43561,
    lng: 27.13956,
    ozet: 'Kordon’un en geniş çim alanı; gün batımını izlemek için sevilen bir nokta.',
    metin:
      'Çim alan, özellikle akşamüstü İzmirlilerin oturup denizi izlediği yerdir. Meydanda mermer sütunu ve bronz atlılarıyla Cumhuriyet Ağacı yükselir. Atatürk’ün İzmir’de kaldığı ve bugün müze olan ev de Kordon üzerindedir.',
  },
  {
    id: 'cumhuriyet',
    ad: 'Cumhuriyet Meydanı',
    x: 0.485,
    lat: 38.42886,
    lng: 27.13439,
    ozet: 'Ortasında 1932’de açılan atlı Atatürk Anıtı bulunur.',
    metin:
      'Atlı Atatürk Anıtı, İtalyan heykeltıraş Pietro Canonica’nın eseridir ve 1932’de açıldı. Atatürk burada eliyle denizi işaret eder; kaide üzerinde “Ordular! İlk hedefiniz Akdeniz’dir. İleri!” sözü yer alır.',
  },
  {
    id: 'pasaport',
    ad: 'Pasaport',
    x: 0.615,
    lat: 38.42881,
    lng: 27.13242,
    ozet: 'Tarihi iskelesi ve deniz kenarındaki çay bahçeleriyle bilinir.',
    metin:
      'Küçük tarihi iskelesi bugün de vapurlara hizmet verir. Çevresindeki çay bahçeleri, yolculuğa ara vermek isteyenler için iyi bir duraktır.',
  },
  {
    id: 'konak-pier',
    ad: 'Konak Pier',
    x: 0.745,
    lat: 38.42278,
    lng: 27.12972,
    ozet: 'Eski gümrük binası, bugün deniz üstünde alışveriş ve yeme içme merkezi.',
    metin:
      '19. yüzyıl sonunda gümrük binası olarak yapılan demir konstrüksiyonlu yapı, bugün alışveriş ve yeme içme merkezi olarak kullanılıyor. Tasarımı sık sık Gustave Eiffel’e atfedilir.',
  },
  {
    id: 'saat-kulesi',
    ad: 'Konak Saat Kulesi',
    x: 0.9,
    lat: 38.41886,
    lng: 27.12867,
    ozet: 'Hattın güney ucu. Kemeraltı Çarşısı’nın girişi meydanın hemen arkasında.',
    metin:
      'İzmir’in simgesi. Kule 1901’de, II. Abdülhamid’in tahta çıkışının 25. yılı için yapıldı; mimarı Raymond Charles Péré’dir. Hemen yanında çinileriyle dikkat çeken küçük Yalı Camii, arkasında Kemeraltı Çarşısı vardır.',
  },
];

function kmArasi(a: HatDuragi, b: HatDuragi): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  return 6371 * Math.hypot(dLat, dLng);
}

let toplam = 0;
/** `km`: limandan itibaren, duraklar arası düz çizgiyle yaklaşık mesafe. */
export const HAT = DURAKLAR.map((d, i) => {
  if (i > 0) toplam += kmArasi(DURAKLAR[i - 1], d);
  return { ...d, km: Math.round(toplam * 100) / 100, gorsel: `/gorsel/durak-${d.id}.webp` };
});

export const HAT_KM = HAT[HAT.length - 1].km;

/** Hat üzerindeki kilometreyi şerit görselindeki yatay yere çevirir. */
export function kmToX(km: number): number {
  for (let i = 1; i < HAT.length; i++) {
    const a = HAT[i - 1];
    const b = HAT[i];
    if (km <= b.km) return a.x + ((Math.max(km, a.km) - a.km) / (b.km - a.km)) * (b.x - a.x);
  }
  return HAT[HAT.length - 1].x;
}

export const kmYaz = (n: number, hane = 2) =>
  n.toLocaleString('tr-TR', { minimumFractionDigits: hane, maximumFractionDigits: hane });
export const tlYaz = (n: number) => kmYaz(n, 2);
