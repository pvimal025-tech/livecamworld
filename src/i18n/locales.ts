/**
 * Translated pages. English stays at the root (/), every other language lives under its own prefix (/ja/, /pt-br/ ...).
 * A language is published only for pages listed here, with fully translated text. Camera pages stay in English and
 * localized pages say so; nothing is machine-filled at build time.
 *
 * To add a language: add an entry to LOCALES with every string, create src/pages/<prefix>/index.astro and
 * src/pages/<prefix>/[country].astro (copy an existing locale folder), and list its home-market countries.
 */
import type { Camera, City, Country } from '../lib/data';

export type LocaleCode = 'ja' | 'es' | 'it' | 'fr' | 'de' | 'pt-br';

export interface Strings {
  /** Name of the language in that language, for the language switcher. */
  name: string;
  /** BCP 47 code for lang and hreflang. */
  hreflang: string;
  /** Open Graph locale (language_TERRITORY). */
  og: string;
  dir: 'ltr' | 'rtl';
  /** Countries that get a translated country page (only with at least COUNTRY_MIN_VERIFIED verified cameras). */
  countries: string[];
  nav: { home: string; cameras: string; countries: string; cities: string; map: string; about: string; skip: string; search: string; menu: string };
  footerAbout: string;
  languages: string;
  englishNote: string;
  inEnglish: string;
  pageIn: string;
  cams: (n: number) => string;
  home: {
    title: string; description: (n: number, c: number) => string; h1: string; intro: (n: number, c: number) => string;
    featured: (country: string) => string; seeAll: (country: string) => string; byCountry: string; byType: string;
    howTitle: string; how: string[]; faqTitle: string; faq: (n: number, c: number) => { q: string; a: string }[];
  };
  country: {
    title: (country: string) => string; description: (country: string, n: number, places: string) => string;
    h1: (country: string) => string; intro: (country: string, n: number, cities: number) => string;
    camerasIn: (country: string) => string; shownNote: (shown: number, total: number) => string;
    citiesIn: (country: string) => string; citiesByRegion: string; faqTitle: (country: string) => string;
    faq: (country: string, n: number, verified: number, cities: string, timeZone: string) => { q: string; a: string }[];
    englishPage: string;
  };
  status: { live: string; offline: string; unknown: string; checked: (date: string) => string };
  categories: Record<string, string>;
  consent: { text: string; accept: string; reject: string; settings: string; policy: string };
}

/** German needs the article with some country names: in der Schweiz, aus der Schweiz. */
const DE_ARTICLE = new Set(['Schweiz', 'Türkei', 'Slowakei']);
const inDe = (c: string) => (DE_ARTICLE.has(c) ? `in der ${c}` : `in ${c}`);
const ausDe = (c: string) => (DE_ARTICLE.has(c) ? `aus der ${c}` : `aus ${c}`);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const list = (lang: string, items: string[]) => new Intl.ListFormat(lang, { style: 'long', type: 'conjunction' }).format(items);

export const LOCALES: Record<LocaleCode, Strings> = {
  ja: {
    consent: { text: 'このサイトはアクセス解析にクッキーを使用し、カメラ映像は YouTube から読み込みます（YouTube もクッキーを使用する場合があります）。同意すると、カメラが自動で再生されます。', accept: '同意する', reject: '拒否する', settings: 'クッキー設定', policy: 'プライバシーポリシー（英語）' },
    name: '日本語', hreflang: 'ja', og: 'ja_JP', dir: 'ltr', countries: ['JP'],
    nav: { home: 'ホーム', cameras: 'カメラ一覧', countries: '国一覧', cities: '都市一覧', map: '世界地図', about: '運営者情報', skip: '本文へスキップ', search: '検索', menu: 'メニュー' },
    footerAbout: 'GlobeLiveCams は、公開されているライブ配信へのリンクと埋め込みをまとめた独立したディレクトリです。掲載しているカメラの所有、録画、再配信は行っていません。',
    languages: '言語',
    englishNote: '各カメラの詳細ページは現在英語のみです。カメラ名は配信者による名称をそのまま掲載しています。',
    inEnglish: '英語',
    pageIn: 'このページの他の言語:',
    cams: (n) => `${n}台`,
    home: {
      title: '世界のライブカメラ：無料で見られるライブ映像',
      description: (n, c) => `世界${c}か国の公開ライブカメラ${n}台を無料で。富士山、渋谷、ビーチ、山、空港など、国・都市・ジャンル別に探せます。`,
      h1: '世界のライブカメラ',
      intro: (n, c) => `GlobeLiveCams では、世界${c}か国にある公開ライブカメラ${n}台を、国・都市・ジャンル別に掲載しています。どの映像も YouTube で公開されている無料の配信で、配信者の名前とリンクを明記しています。`,
      featured: (country) => `${country}のライブカメラ`,
      seeAll: (country) => `${country}のライブカメラをすべて見る`,
      byCountry: '国から探す',
      byType: 'ジャンルから探す',
      howTitle: 'GlobeLiveCams について',
      how: [
        '掲載するのは、YouTube で一般公開され、埋め込みが許可されているライブ配信だけです。配信者、場所、埋め込みの可否を確認してから掲載し、定期的に配信状況を再確認しています。',
        '各ページには最終確認日を表示しています。配信はいつでも止まることがあるため、表示は目安としてご覧ください。',
      ],
      faqTitle: 'よくある質問',
      faq: (n, c) => [
        { q: 'GlobeLiveCams は無料ですか？', a: `はい。掲載している${n}台のカメラはすべて YouTube で無料公開されている配信で、登録やログインは不要です。` },
        { q: 'どの国のライブカメラが見られますか？', a: `現在、${c}か国のカメラを掲載しています。下の「国から探す」から国を選ぶと、その国のカメラ一覧が表示されます。` },
        { q: 'カメラの映像は誰のものですか？', a: '映像の権利はそれぞれの配信者にあります。GlobeLiveCams は公式の YouTube プレーヤーで埋め込み、配信者名と元の配信へのリンクを表示しています。' },
      ],
    },
    country: {
      title: (c) => `${c}のライブカメラ：無料で見られるライブ映像`,
      description: (c, n, places) => `${c}の公開ライブカメラ${n}台を無料で配信中。${places}など、富士山や街並み、海、スキー場のライブ映像を都道府県・都市別に探せます。`,
      h1: (c) => `${c}のライブカメラ`,
      intro: (c, n, cities) => `${c}にある公開ライブカメラ${n}台を、${cities}の市町村から掲載しています。富士山や都市の景色、海辺、スキー場、空港、鉄道などのライブ映像を、都道府県別に探せます。`,
      camerasIn: (c) => `${c}のカメラ`,
      shownNote: (shown, total) => `全${total}台のうち、さまざまな場所から${shown}台を表示しています。すべてのカメラは下の都道府県別一覧から探せます。`,
      citiesIn: (c) => `${c}の都市`,
      citiesByRegion: '都道府県別の都市一覧',
      faqTitle: (c) => `${c}のライブカメラに関する質問`,
      faq: (c, n, v, cities, tz) => [
        { q: `${c}ではどんなライブカメラが見られますか？`, a: `GlobeLiveCams では${c}のライブカメラを${n}台掲載しています（${cities}など）。どれも配信者名を明記した無料の YouTube 配信です。` },
        { q: `${c}のカメラは何台掲載されていますか？`, a: `現在${n}台を掲載しており、そのうち${v}台は配信者・場所・埋め込み許可を確認済みです。` },
        { q: `${c}の時刻は？`, a: `${c}のタイムゾーンは ${tz} です。夜間は暗い映像になるカメラが多いので、時差に注意してご覧ください。` },
      ],
      englishPage: 'English',
    },
    status: { live: 'ライブ', offline: 'オフライン', unknown: '状況不明', checked: (d) => `最終確認 ${d}` },
    categories: {
      'city-views': '街並み', beaches: 'ビーチ', mountains: '山', nature: '自然', wildlife: '野生動物', traffic: '道路・交通',
      airports: '空港', harbors: '港', 'tourist-attractions': '観光名所', 'weather-views': '空・天気', 'ski-resorts': 'スキー場',
      railways: '鉄道', volcanoes: '火山', 'sacred-sites': '寺社・聖地',
    },
  },

  es: {
    consent: { text: 'Usamos cookies para estadísticas de visitas y las cámaras se cargan desde YouTube, que también puede usar cookies. Si aceptas, las cámaras se inician solas.', accept: 'Aceptar', reject: 'Rechazar', settings: 'Configuración de cookies', policy: 'Política de privacidad (en inglés)' },
    name: 'Español', hreflang: 'es', og: 'es_ES', dir: 'ltr', countries: ['ES'],
    nav: { home: 'Inicio', cameras: 'Cámaras', countries: 'Países', cities: 'Ciudades', map: 'Mapa mundial', about: 'Quiénes somos', skip: 'Ir al contenido', search: 'Buscar', menu: 'Menú' },
    footerAbout: 'GlobeLiveCams es un directorio independiente que enlaza e inserta emisiones públicas. No somos propietarios de las cámaras que listamos ni grabamos ni retransmitimos su señal.',
    languages: 'Idiomas',
    englishNote: 'Las fichas de cada cámara están, por ahora, solo en inglés. Los nombres de las cámaras son los que usa su propietario.',
    inEnglish: 'inglés',
    pageIn: 'Esta página en otros idiomas:',
    cams: (n) => `${n} ${n === 1 ? 'cámara' : 'cámaras'}`,
    home: {
      title: 'Webcams en directo de todo el mundo: cámaras gratis',
      description: (n, c) => `Mira gratis ${n} webcams públicas en directo de ${c} países: ciudades, playas, montañas, volcanes y aeropuertos, por país, ciudad o tipo.`,
      h1: 'Webcams en directo de todo el mundo',
      intro: (n, c) => `GlobeLiveCams reúne ${n} webcams públicas en directo de ${c} países, ordenadas por país, ciudad y tipo de vista. Todas son emisiones gratuitas de YouTube, con el nombre de su propietario y un enlace a la fuente.`,
      featured: (country) => `Webcams en directo en ${country}`,
      seeAll: (country) => `Ver todas las webcams de ${country}`,
      byCountry: 'Buscar por país',
      byType: 'Buscar por tipo de vista',
      howTitle: 'Cómo funciona GlobeLiveCams',
      how: [
        'Solo listamos emisiones en directo que son públicas en YouTube y cuyo propietario permite insertarlas en otras webs. Antes de publicar una cámara comprobamos quién la emite, dónde está y si se puede insertar, y volvemos a revisar su estado con regularidad.',
        'Cada página indica la fecha de la última comprobación. Una emisión puede detenerse en cualquier momento, así que tómalo como una guía.',
      ],
      faqTitle: 'Preguntas frecuentes',
      faq: (n, c) => [
        { q: '¿GlobeLiveCams es gratis?', a: `Sí. Las ${n} cámaras son emisiones gratuitas y públicas de YouTube. No hace falta registrarse ni iniciar sesión.` },
        { q: '¿De qué países hay webcams?', a: `Ahora mismo listamos cámaras de ${c} países. Elige un país en «Buscar por país» para ver sus cámaras.` },
        { q: '¿De quién son las imágenes?', a: 'Cada emisión pertenece a su propietario. GlobeLiveCams la inserta con el reproductor oficial de YouTube y muestra el nombre del propietario y un enlace a la emisión original.' },
      ],
    },
    country: {
      title: (c) => `Webcams en directo de ${c}: cámaras gratis`,
      description: (c, n, places) => `Mira gratis ${n} webcams en directo de ${c}, en ${places}. Playas, puertos, aeropuertos y ciudades, hora local.`,
      h1: (c) => `Webcams en directo de ${c}`,
      intro: (c, n, cities) => `GlobeLiveCams lista ${n} webcams públicas en directo de ${c}, repartidas en ${cities} localidades. Encontrarás playas, puertos, aeropuertos y ciudades de la península, Baleares y Canarias, cada una con el nombre de quien la emite.`,
      camerasIn: (c) => `Cámaras en ${c}`,
      shownNote: (shown, total) => `Se muestran ${shown} de las ${total} cámaras, de lugares distintos. Todas están en la lista de ciudades de abajo.`,
      citiesIn: (c) => `Ciudades de ${c}`,
      citiesByRegion: 'Ciudades por región',
      faqTitle: (c) => `Preguntas sobre las webcams de ${c}`,
      faq: (c, n, v, cities, tz) => [
        { q: `¿Qué webcams en directo puedo ver en ${c}?`, a: `GlobeLiveCams lista ${n} webcams en directo en ${c}, en ${cities}. Todas son emisiones públicas y gratuitas de YouTube, con su propietario indicado.` },
        { q: `¿Cuántas cámaras de ${c} hay en GlobeLiveCams?`, a: `Ahora mismo hay ${n}, de las que ${v} están verificadas: comprobamos el propietario, la ubicación y el permiso para insertarlas.` },
        { q: `¿Qué hora es en ${c}?`, a: `La España peninsular usa la zona horaria ${tz}; las islas Canarias tienen una hora menos. Ten en cuenta la diferencia horaria: de noche muchas cámaras se ven oscuras.` },
      ],
      englishPage: 'English',
    },
    status: { live: 'En directo', offline: 'Sin señal', unknown: 'Estado desconocido', checked: (d) => `comprobada el ${d}` },
    categories: {
      'city-views': 'Ciudades', beaches: 'Playas', mountains: 'Montañas', nature: 'Naturaleza', wildlife: 'Fauna', traffic: 'Tráfico',
      airports: 'Aeropuertos', harbors: 'Puertos', 'tourist-attractions': 'Lugares turísticos', 'weather-views': 'Tiempo y cielo',
      'ski-resorts': 'Estaciones de esquí', railways: 'Trenes', volcanoes: 'Volcanes', 'sacred-sites': 'Templos y lugares sagrados',
    },
  },

  it: {
    consent: { text: 'Usiamo cookie per le statistiche di visita e le webcam vengono caricate da YouTube, che può usare cookie. Se accetti, le webcam partono da sole.', accept: 'Accetta', reject: 'Rifiuta', settings: 'Impostazioni cookie', policy: 'Informativa privacy (in inglese)' },
    name: 'Italiano', hreflang: 'it', og: 'it_IT', dir: 'ltr', countries: ['IT'],
    nav: { home: 'Home', cameras: 'Webcam', countries: 'Paesi', cities: 'Città', map: 'Mappa del mondo', about: 'Chi siamo', skip: 'Vai al contenuto', search: 'Cerca', menu: 'Menu' },
    footerAbout: 'GlobeLiveCams è una directory indipendente che collega e incorpora dirette pubbliche. Non possediamo, registriamo né ritrasmettiamo le webcam elencate.',
    languages: 'Lingue',
    englishNote: 'Le schede delle singole webcam sono, per ora, solo in inglese. I nomi delle webcam sono quelli usati dai loro proprietari.',
    inEnglish: 'inglese',
    pageIn: 'Questa pagina in altre lingue:',
    cams: (n) => `${n} webcam`,
    home: {
      title: 'Webcam in diretta da tutto il mondo: webcam gratuite',
      description: (n, c) => `Guarda gratis ${n} webcam pubbliche in diretta da ${c} paesi: città, spiagge, montagne, vulcani e aeroporti, per paese, città o tipo.`,
      h1: 'Webcam in diretta da tutto il mondo',
      intro: (n, c) => `GlobeLiveCams raccoglie ${n} webcam pubbliche in diretta da ${c} paesi, ordinate per paese, città e tipo di inquadratura. Sono tutte dirette gratuite su YouTube, con il nome del proprietario e il link alla fonte.`,
      featured: (country) => `Webcam in diretta in ${country}`,
      seeAll: (country) => `Tutte le webcam in ${country}`,
      byCountry: 'Cerca per paese',
      byType: 'Cerca per tipo',
      howTitle: 'Come funziona GlobeLiveCams',
      how: [
        'Elenchiamo solo dirette pubbliche su YouTube che il proprietario permette di incorporare in altri siti. Prima di pubblicare una webcam verifichiamo chi la trasmette, dove si trova e se può essere incorporata, e ricontrolliamo regolarmente se è in onda.',
        'Ogni pagina indica la data dell’ultimo controllo. Una diretta può fermarsi in qualsiasi momento: consideralo un’indicazione, non una garanzia.',
      ],
      faqTitle: 'Domande frequenti',
      faq: (n, c) => [
        { q: 'GlobeLiveCams è gratuito?', a: `Sì. Tutte le ${n} webcam sono dirette pubbliche e gratuite su YouTube. Non serve registrarsi né accedere.` },
        { q: 'Di quali paesi ci sono webcam?', a: `Al momento elenchiamo webcam in ${c} paesi. Scegli un paese in «Cerca per paese» per vedere le sue webcam.` },
        { q: 'Di chi sono le immagini?', a: 'Ogni diretta appartiene al suo proprietario. GlobeLiveCams la incorpora con il player ufficiale di YouTube e mostra il nome del proprietario e il link alla diretta originale.' },
      ],
    },
    country: {
      title: (c) => `Webcam ${c} in diretta: webcam gratuite`,
      description: (c, n, places) => `Guarda gratis ${n} webcam in diretta in ${c}: ${places}. Città, mare, montagne e vulcani, regione per regione.`,
      h1: (c) => `Webcam in diretta in ${c}`,
      intro: (c, n, cities) => `GlobeLiveCams elenca ${n} webcam pubbliche in diretta in ${c}, in ${cities} città e paesi. Venezia e la laguna, le piazze dell’Umbria, l’Etna, la Riviera ligure e le Alpi, ognuna con il nome di chi la trasmette.`,
      camerasIn: (c) => `Webcam in ${c}`,
      shownNote: (shown, total) => `Qui ne vedi ${shown} delle ${total}, da luoghi diversi. Tutte le webcam sono nelle pagine delle città, elencate per regione qui sotto.`,
      citiesIn: (c) => `Città in ${c}`,
      citiesByRegion: 'Tutte le città per regione',
      faqTitle: (c) => `Domande sulle webcam in ${c}`,
      faq: (c, n, v, cities, tz) => [
        { q: `Quali webcam in diretta posso guardare in ${c}?`, a: `GlobeLiveCams elenca ${n} webcam in diretta in ${c}, tra cui ${cities}. Sono tutte dirette pubbliche e gratuite su YouTube, con il proprietario indicato.` },
        { q: `Quante webcam in ${c} ci sono su GlobeLiveCams?`, a: `Al momento ${n}, di cui ${v} verificate: controlliamo proprietario, posizione e permesso di incorporamento.` },
        { q: `Che ora è in ${c}?`, a: `L’${c} usa il fuso orario ${tz}, con l’ora legale in estate. Di notte molte webcam mostrano immagini scure.` },
      ],
      englishPage: 'English',
    },
    status: { live: 'In diretta', offline: 'Offline', unknown: 'Stato sconosciuto', checked: (d) => `controllata il ${d}` },
    categories: {
      'city-views': 'Città', beaches: 'Spiagge', mountains: 'Montagne', nature: 'Natura', wildlife: 'Animali', traffic: 'Traffico',
      airports: 'Aeroporti', harbors: 'Porti', 'tourist-attractions': 'Luoghi turistici', 'weather-views': 'Meteo e panorami',
      'ski-resorts': 'Piste da sci', railways: 'Treni', volcanoes: 'Vulcani', 'sacred-sites': 'Luoghi sacri',
    },
  },

  fr: {
    consent: { text: 'Nous utilisons des cookies de mesure d’audience et les caméras sont chargées depuis YouTube, qui peut aussi déposer des cookies. Si vous acceptez, les caméras démarrent automatiquement.', accept: 'Accepter', reject: 'Refuser', settings: 'Paramètres des cookies', policy: 'Politique de confidentialité (en anglais)' },
    name: 'Français', hreflang: 'fr', og: 'fr_FR', dir: 'ltr', countries: ['FR'],
    nav: { home: 'Accueil', cameras: 'Webcams', countries: 'Pays', cities: 'Villes', map: 'Carte du monde', about: 'À propos', skip: 'Aller au contenu', search: 'Rechercher', menu: 'Menu' },
    footerAbout: 'GlobeLiveCams est un annuaire indépendant qui référence et intègre des flux publics. Nous ne possédons, n’enregistrons ni ne rediffusons les caméras listées.',
    languages: 'Langues',
    englishNote: 'Les fiches détaillées des caméras sont, pour l’instant, uniquement en anglais. Les noms des caméras sont ceux choisis par leurs propriétaires.',
    inEnglish: 'anglais',
    pageIn: 'Cette page dans d’autres langues :',
    cams: (n) => `${n} ${n > 1 ? 'webcams' : 'webcam'}`,
    home: {
      title: 'Webcams en direct du monde entier : caméras gratuites',
      description: (n, c) => `Regardez gratuitement ${n} webcams publiques en direct dans ${c} pays : villes, plages, montagnes, volcans et aéroports, par pays, ville ou type.`,
      h1: 'Webcams en direct du monde entier',
      intro: (n, c) => `GlobeLiveCams réunit ${n} webcams publiques en direct dans ${c} pays, classées par pays, ville et type de vue. Ce sont toutes des diffusions gratuites sur YouTube, avec le nom de leur propriétaire et un lien vers la source.`,
      featured: (country) => `Webcams en direct en ${country}`,
      seeAll: (country) => `Toutes les webcams en ${country}`,
      byCountry: 'Parcourir par pays',
      byType: 'Parcourir par type de vue',
      howTitle: 'Comment fonctionne GlobeLiveCams',
      how: [
        'Nous ne listons que des directs publics sur YouTube que leur propriétaire autorise à intégrer sur d’autres sites. Avant de publier une caméra, nous vérifions qui la diffuse, où elle se trouve et si elle peut être intégrée, puis nous revérifions régulièrement qu’elle est en ligne.',
        'Chaque page indique la date de la dernière vérification. Un direct peut s’arrêter à tout moment : c’est une indication, pas une garantie.',
      ],
      faqTitle: 'Questions fréquentes',
      faq: (n, c) => [
        { q: 'GlobeLiveCams est-il gratuit ?', a: `Oui. Les ${n} caméras sont des directs publics et gratuits sur YouTube. Aucune inscription ni connexion n’est nécessaire.` },
        { q: 'Dans quels pays y a-t-il des webcams ?', a: `Nous listons actuellement des caméras dans ${c} pays. Choisissez un pays dans « Parcourir par pays » pour voir ses caméras.` },
        { q: 'À qui appartiennent les images ?', a: 'Chaque direct appartient à son propriétaire. GlobeLiveCams l’intègre avec le lecteur officiel de YouTube et affiche le nom du propriétaire et un lien vers le direct d’origine.' },
      ],
    },
    country: {
      title: (c) => `Webcams en direct en ${c} : caméras gratuites`,
      description: (c, n, places) => `Regardez gratuitement ${n} webcams en direct en ${c} : ${places}. Côtes, villes et montagnes, avec l’heure locale.`,
      h1: (c) => `Webcams en direct en ${c}`,
      intro: (c, n, cities) => `GlobeLiveCams liste ${n} webcams publiques en direct en ${c}, dans ${cities} villes et villages : Paris, les côtes de Bretagne et de Normandie, les Alpes, les Pyrénées et l’outre-mer, chacune avec le nom de son diffuseur.`,
      camerasIn: (c) => `Webcams en ${c}`,
      shownNote: (shown, total) => `Voici ${shown} des ${total} webcams, de lieux différents. Toutes figurent dans la liste des villes ci-dessous.`,
      citiesIn: (c) => `Villes en ${c}`,
      citiesByRegion: 'Villes par région',
      faqTitle: (c) => `Questions sur les webcams en ${c}`,
      faq: (c, n, v, cities, tz) => [
        { q: `Quelles webcams en direct puis-je regarder en ${c} ?`, a: `GlobeLiveCams liste ${n} webcams en direct en ${c}, notamment à ${cities}. Ce sont des directs publics et gratuits sur YouTube, avec leur propriétaire indiqué.` },
        { q: `Combien de webcams en ${c} y a-t-il sur GlobeLiveCams ?`, a: `Actuellement ${n}, dont ${v} vérifiées : nous contrôlons le propriétaire, l’emplacement et l’autorisation d’intégration.` },
        { q: `Quelle heure est-il en ${c} ?`, a: `La France métropolitaine utilise le fuseau ${tz}. Les caméras d’outre-mer suivent leur propre heure locale. La nuit, beaucoup de caméras sont sombres.` },
      ],
      englishPage: 'English',
    },
    status: { live: 'En direct', offline: 'Hors ligne', unknown: 'État inconnu', checked: (d) => `vérifiée le ${d}` },
    categories: {
      'city-views': 'Villes', beaches: 'Plages', mountains: 'Montagnes', nature: 'Nature', wildlife: 'Animaux', traffic: 'Circulation',
      airports: 'Aéroports', harbors: 'Ports', 'tourist-attractions': 'Sites touristiques', 'weather-views': 'Météo et panoramas',
      'ski-resorts': 'Stations de ski', railways: 'Trains', volcanoes: 'Volcans', 'sacred-sites': 'Lieux sacrés',
    },
  },

  de: {
    consent: { text: 'Wir nutzen Cookies für die Besucherstatistik, und die Kameras werden von YouTube geladen, das ebenfalls Cookies setzen kann. Wenn Sie zustimmen, starten die Kameras automatisch.', accept: 'Akzeptieren', reject: 'Ablehnen', settings: 'Cookie-Einstellungen', policy: 'Datenschutzerklärung (Englisch)' },
    name: 'Deutsch', hreflang: 'de', og: 'de_DE', dir: 'ltr', countries: ['DE', 'CH'],
    nav: { home: 'Start', cameras: 'Webcams', countries: 'Länder', cities: 'Städte', map: 'Weltkarte', about: 'Über uns', skip: 'Zum Inhalt springen', search: 'Suchen', menu: 'Menü' },
    footerAbout: 'GlobeLiveCams ist ein unabhängiges Verzeichnis, das öffentliche Livestreams verlinkt und einbettet. Wir besitzen die gelisteten Kameras nicht und zeichnen ihre Bilder weder auf noch senden wir sie weiter.',
    languages: 'Sprachen',
    englishNote: 'Die Detailseiten der einzelnen Kameras gibt es vorerst nur auf Englisch. Die Kameranamen sind die Namen, die ihre Betreiber verwenden.',
    inEnglish: 'Englisch',
    pageIn: 'Diese Seite in anderen Sprachen:',
    cams: (n) => `${n} ${n === 1 ? 'Webcam' : 'Webcams'}`,
    home: {
      title: 'Live-Webcams aus aller Welt: kostenlose Livecams',
      description: (n, c) => `${n} öffentliche Live-Webcams aus ${c} Ländern kostenlos ansehen: Städte, Strände, Berge, Vulkane und Flughäfen, nach Land, Stadt oder Art.`,
      h1: 'Live-Webcams aus aller Welt',
      intro: (n, c) => `GlobeLiveCams sammelt ${n} öffentliche Live-Webcams aus ${c} Ländern, sortiert nach Land, Stadt und Art der Aussicht. Alle sind kostenlose YouTube-Livestreams, mit dem Namen des Betreibers und einem Link zur Quelle.`,
      featured: (country) => `Live-Webcams: ${country}`,
      seeAll: (country) => `Alle Webcams: ${country}`,
      byCountry: 'Nach Land suchen',
      byType: 'Nach Art suchen',
      howTitle: 'So funktioniert GlobeLiveCams',
      how: [
        'Wir listen nur Livestreams, die auf YouTube öffentlich sind und deren Betreiber das Einbetten auf anderen Websites erlaubt. Vor der Aufnahme prüfen wir, wer die Kamera betreibt, wo sie steht und ob sie eingebettet werden darf, und wir prüfen regelmäßig, ob sie noch sendet.',
        'Jede Seite nennt das Datum der letzten Prüfung. Ein Stream kann jederzeit enden, verstehen Sie die Angabe daher als Orientierung.',
      ],
      faqTitle: 'Häufige Fragen',
      faq: (n, c) => [
        { q: 'Ist GlobeLiveCams kostenlos?', a: `Ja. Alle ${n} Kameras sind öffentliche, kostenlose YouTube-Livestreams. Eine Anmeldung ist nicht nötig.` },
        { q: 'Aus welchen Ländern gibt es Webcams?', a: `Derzeit listen wir Kameras aus ${c} Ländern. Wählen Sie unter „Nach Land suchen“ ein Land, um seine Kameras zu sehen.` },
        { q: 'Wem gehören die Bilder?', a: 'Jeder Stream gehört seinem Betreiber. GlobeLiveCams bettet ihn mit dem offiziellen YouTube-Player ein und nennt den Betreiber mit einem Link zum Original.' },
      ],
    },
    country: {
      title: (c) => `Webcams ${c} live: kostenlose Livecams`,
      description: (c, n, places) => `${n} Live-Webcams ${ausDe(c)} kostenlos ansehen: ${places}. Live-Bilder aus Städten und Landschaften, mit Ortszeit.`,
      h1: (c) => `Live-Webcams: ${c}`,
      intro: (c, n, cities) => `GlobeLiveCams listet ${n} öffentliche Live-Webcams ${inDe(c)}, verteilt auf ${cities} Orte. Zu jeder Kamera nennen wir den Betreiber und verlinken den Original-Stream.`,
      camerasIn: (c) => `Webcams: ${c}`,
      shownNote: (shown, total) => `Hier sehen Sie ${shown} von ${total} Webcams aus verschiedenen Orten. Alle stehen in der Städteliste unten.`,
      citiesIn: (c) => `Städte: ${c}`,
      citiesByRegion: 'Städte nach Region',
      faqTitle: (c) => `Fragen zu Webcams: ${c}`,
      faq: (c, n, v, cities, tz) => [
        { q: `Welche Live-Webcams gibt es ${inDe(c)}?`, a: `GlobeLiveCams listet ${n} Live-Webcams ${inDe(c)}, unter anderem in ${cities}. Alle sind öffentliche, kostenlose YouTube-Livestreams mit Angabe des Betreibers.` },
        { q: `Wie viele Webcams ${ausDe(c)} gibt es auf GlobeLiveCams?`, a: `Derzeit ${n}, davon ${v} geprüft: Wir kontrollieren Betreiber, Standort und Einbettungserlaubnis.` },
        { q: `Wie spät ist es ${inDe(c)}?`, a: `${cap(inDe(c))} gilt die Zeitzone ${tz} mit Sommerzeit. Nachts zeigen viele Kameras dunkle Bilder.` },
      ],
      englishPage: 'English',
    },
    status: { live: 'Live', offline: 'Offline', unknown: 'Status unbekannt', checked: (d) => `geprüft am ${d}` },
    categories: {
      'city-views': 'Städte', beaches: 'Strände', mountains: 'Berge', nature: 'Natur', wildlife: 'Tiere', traffic: 'Verkehr',
      airports: 'Flughäfen', harbors: 'Häfen', 'tourist-attractions': 'Sehenswürdigkeiten', 'weather-views': 'Wetter und Panorama',
      'ski-resorts': 'Skigebiete', railways: 'Bahn', volcanoes: 'Vulkane', 'sacred-sites': 'Tempel und heilige Orte',
    },
  },

  'pt-br': {
    consent: { text: 'Usamos cookies para estatísticas de visitas e as câmeras são carregadas do YouTube, que também pode usar cookies. Se você aceitar, as câmeras começam sozinhas.', accept: 'Aceitar', reject: 'Recusar', settings: 'Configurações de cookies', policy: 'Política de privacidade (em inglês)' },
    name: 'Português (Brasil)', hreflang: 'pt-BR', og: 'pt_BR', dir: 'ltr', countries: [],
    nav: { home: 'Início', cameras: 'Câmeras', countries: 'Países', cities: 'Cidades', map: 'Mapa-múndi', about: 'Quem somos', skip: 'Ir para o conteúdo', search: 'Buscar', menu: 'Menu' },
    footerAbout: 'O GlobeLiveCams é um diretório independente que reúne e incorpora transmissões públicas. Não somos donos das câmeras listadas e não gravamos nem retransmitimos as imagens.',
    languages: 'Idiomas',
    englishNote: 'As páginas de cada câmera estão, por enquanto, apenas em inglês. Os nomes das câmeras são os usados pelos seus donos.',
    inEnglish: 'inglês',
    pageIn: 'Esta página em outros idiomas:',
    cams: (n) => `${n} ${n === 1 ? 'câmera' : 'câmeras'}`,
    home: {
      title: 'Câmeras ao vivo do mundo todo: webcams grátis',
      description: (n, c) => `Assista grátis a ${n} câmeras públicas ao vivo em ${c} países: cidades, praias, montanhas, vulcões e aeroportos, por país, cidade ou tipo.`,
      h1: 'Câmeras ao vivo do mundo todo',
      intro: (n, c) => `O GlobeLiveCams reúne ${n} câmeras públicas ao vivo em ${c} países, organizadas por país, cidade e tipo de vista. Todas são transmissões gratuitas do YouTube, com o nome do dono e um link para a fonte.`,
      featured: (country) => `Câmeras ao vivo: ${country}`,
      seeAll: (country) => `Ver todas as câmeras: ${country}`,
      byCountry: 'Buscar por país',
      byType: 'Buscar por tipo de vista',
      howTitle: 'Como o GlobeLiveCams funciona',
      how: [
        'Listamos apenas transmissões ao vivo públicas no YouTube que o dono permite incorporar em outros sites. Antes de publicar uma câmera, conferimos quem transmite, onde ela fica e se pode ser incorporada, e voltamos a verificar regularmente se ela está no ar.',
        'Cada página mostra a data da última verificação. Uma transmissão pode parar a qualquer momento, então use a informação como referência.',
      ],
      faqTitle: 'Perguntas frequentes',
      faq: (n, c) => [
        { q: 'O GlobeLiveCams é grátis?', a: `Sim. As ${n} câmeras são transmissões públicas e gratuitas do YouTube. Não é preciso criar conta nem fazer login.` },
        { q: 'De quais países há câmeras?', a: `No momento listamos câmeras em ${c} países. Escolha um país em “Buscar por país” para ver as câmeras dele.` },
        { q: 'De quem são as imagens?', a: 'Cada transmissão pertence ao seu dono. O GlobeLiveCams a incorpora com o player oficial do YouTube e mostra o nome do dono e um link para a transmissão original.' },
      ],
    },
    country: {
      title: (c) => `Câmeras ao vivo: ${c}`,
      description: (c, n, places) => `Assista grátis a ${n} câmeras ao vivo: ${c}, ${places}.`,
      h1: (c) => `Câmeras ao vivo: ${c}`,
      intro: (c, n, cities) => `O GlobeLiveCams lista ${n} câmeras públicas ao vivo em ${c}, em ${cities} cidades.`,
      camerasIn: (c) => `Câmeras: ${c}`,
      shownNote: (shown, total) => `Mostrando ${shown} de ${total} câmeras.`,
      citiesIn: (c) => `Cidades: ${c}`,
      citiesByRegion: 'Cidades por região',
      faqTitle: (c) => `Perguntas sobre câmeras: ${c}`,
      faq: (c, n, v, cities, tz) => [
        { q: `Quais câmeras ao vivo há em ${c}?`, a: `O GlobeLiveCams lista ${n} câmeras em ${c}, em ${cities}.` },
        { q: `Quantas câmeras de ${c} estão no GlobeLiveCams?`, a: `${n}, das quais ${v} verificadas.` },
        { q: `Que horas são em ${c}?`, a: `${c} usa o fuso ${tz}.` },
      ],
      englishPage: 'English',
    },
    status: { live: 'Ao vivo', offline: 'Fora do ar', unknown: 'Status desconhecido', checked: (d) => `verificada em ${d}` },
    categories: {
      'city-views': 'Cidades', beaches: 'Praias', mountains: 'Montanhas', nature: 'Natureza', wildlife: 'Animais', traffic: 'Trânsito',
      airports: 'Aeroportos', harbors: 'Portos', 'tourist-attractions': 'Pontos turísticos', 'weather-views': 'Tempo e paisagens',
      'ski-resorts': 'Estações de esqui', railways: 'Trens', volcanoes: 'Vulcões', 'sacred-sites': 'Templos e lugares sagrados',
    },
  },
};

export const LOCALE_CODES = Object.keys(LOCALES) as LocaleCode[];
/** A translated country page needs this many verified cameras, so no thin translated pages are published. */
export const COUNTRY_MIN_VERIFIED = 10;

/** Country name in the page language, from the browser-standard CLDR data (no hand-made list). */
export const countryName = (loc: LocaleCode, c: Country) =>
  new Intl.DisplayNames([LOCALES[loc].hreflang], { type: 'region' }).of(c.code) ?? c.name;
/** Local spelling of a city or region where it differs from the English name; otherwise the English name. */
export const cityName = (loc: LocaleCode, city: City) => PLACE_NAMES[loc]?.[`${city.countryCode}:${city.slug}`] ?? city.name;
export const regionName = (loc: LocaleCode, countryCode: string, region: string) => PLACE_NAMES[loc]?.[`${countryCode}@${region}`] ?? region;
export const formatDateIn = (loc: LocaleCode, iso: string) =>
  new Date(iso + (iso.length === 10 ? 'T00:00:00Z' : '')).toLocaleDateString(LOCALES[loc].hreflang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const joinList = (loc: LocaleCode, items: string[]) => list(LOCALES[loc].hreflang, items);
export const statusText = (loc: LocaleCode, c: Camera, shown: Camera['availabilityStatus']) => {
  const s = LOCALES[loc].status;
  const label = shown === 'live' ? s.live : shown === 'offline' ? s.offline : s.unknown;
  return c.lastChecked ? `${label} · ${s.checked(formatDateIn(loc, c.lastChecked))}` : label;
};

/** Native spellings. Keys: "CC:city-slug" for cities, "CC@Region" for regions. Only names that differ from English. */
const PLACE_NAMES: Partial<Record<LocaleCode, Record<string, string>>> = {
  ja: {
    'JP:tokyo': '東京', 'JP:sapporo': '札幌', 'JP:chitose': '千歳', 'JP:hakodate': '函館', 'JP:otofuke': '音更', 'JP:obihiro': '帯広',
    'JP:shihoro': '士幌', 'JP:sendai': '仙台', 'JP:nikko': '日光', 'JP:katashina': '片品', 'JP:minakami': 'みなかみ', 'JP:kusatsu': '草津',
    'JP:kamakura': '鎌倉', 'JP:yokosuka': '横須賀', 'JP:hakone': '箱根', 'JP:fujikawaguchiko': '富士河口湖', 'JP:fujiyoshida': '富士吉田',
    'JP:yamanakako': '山中湖', 'JP:shimoda': '下田', 'JP:nagano': '長野', 'JP:matsumoto': '松本', 'JP:kanazawa': '金沢', 'JP:nagoya': '名古屋',
    'JP:kyoto': '京都', 'JP:osaka': '大阪', 'JP:kobe': '神戸', 'JP:shirahama': '白浜', 'JP:yasugi': '安来', 'JP:hiroshima': '広島',
    'JP:miyajima': '宮島', 'JP:fukuoka': '福岡', 'JP:nagasaki': '長崎', 'JP:kagoshima': '鹿児島', 'JP:tarumizu': '垂水', 'JP:naha': '那覇',
    'JP:nago': '名護', 'JP:ishigaki': '石垣', 'JP:oarai': '大洗', 'JP:fujisawa': '藤沢', 'JP:zushi': '逗子', 'JP:hayama': '葉山',
    'JP:fuji-shizuoka': '富士', 'JP:fujinomiya': '富士宮', 'JP:oshino': '忍野', 'JP:uenohara': '上野原', 'JP:kofu': '甲府', 'JP:susono': '裾野',
    'JP:atami': '熱海', 'JP:miyazaki': '宮崎', 'JP:narita': '成田', 'JP:suzu': '珠洲', 'JP:wajima': '輪島', 'JP:hakui': '羽咋',
    'JP:tokoname': '常滑', 'JP:hashima': '羽島', 'JP:shobara': '庄原', 'JP:mihara': '三原', 'JP:asahi-chiba': '旭',
    'JP@Tokyo': '東京都', 'JP@Hokkaido': '北海道', 'JP@Miyagi': '宮城県', 'JP@Tochigi': '栃木県', 'JP@Gunma': '群馬県', 'JP@Kanagawa': '神奈川県',
    'JP@Yamanashi': '山梨県', 'JP@Shizuoka': '静岡県', 'JP@Nagano': '長野県', 'JP@Ishikawa': '石川県', 'JP@Aichi': '愛知県', 'JP@Kyoto': '京都府',
    'JP@Osaka': '大阪府', 'JP@Hyogo': '兵庫県', 'JP@Wakayama': '和歌山県', 'JP@Shimane': '島根県', 'JP@Hiroshima': '広島県', 'JP@Fukuoka': '福岡県',
    'JP@Nagasaki': '長崎県', 'JP@Kagoshima': '鹿児島県', 'JP@Okinawa': '沖縄県', 'JP@Ibaraki': '茨城県', 'JP@Miyazaki': '宮崎県', 'JP@Chiba': '千葉県',
    'JP@Gifu': '岐阜県',
  },
  it: {
    'IT:venice': 'Venezia', 'IT:rome': 'Roma', 'IT:genoa': 'Genova',
    'IT@Sicily': 'Sicilia', 'IT@Apulia': 'Puglia', 'IT@Tuscany': 'Toscana', 'IT@Piedmont': 'Piemonte', 'IT@Lombardy': 'Lombardia',
  },
  de: {
    'DE:munich': 'München', 'CH:lucerne': 'Luzern', 'CH:geneva': 'Genf',
  },
  fr: {
    'CH:lucerne': 'Lucerne', 'CH:geneva': 'Genève',
  },
};
