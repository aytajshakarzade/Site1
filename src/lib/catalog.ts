/**
 * Fictional catalogue — the single source of truth for the seed script and for
 * "demo mode" (when Supabase env vars are not configured).
 * All listings, hosts, reviews and prices are invented. Photos are illustrative
 * Unsplash stock photos (https://unsplash.com/license).
 */
import type { Amenity, L10n, Listing, ListingTag, ListingType, Region, Review } from "./types";

const u = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=75`;

// Illustrative photo pools by kind.
const EXTERIOR: Record<ListingType, string[]> = {
  villa: ["1613490493576-7fde63acd811", "1512917774080-9991f1c4c750", "1580587771525-78b9dba3b914", "1600596542815-ffad4c1539a9", "1564013799919-ab600027ffc6", "1600585154340-be6161a56a0c"],
  apartment: ["1502672260266-1c1ef2d93688", "1522708323590-d24dbb6b0267", "1560448204-e02f11c3d0e2", "1493809842364-78817add7ffb", "1502005229762-cf1b2da7c5d6", "1554995207-c18c203602cb"],
  chalet: ["1449158743715-0a90ebb6d2d8", "1510798831971-661eb04b3739", "1587061949409-02df41d5e562", "1482192505345-5655af888cc4"],
  aframe: ["1542718610-a1d656d1884c", "1598928506311-c55ded91a20c", "1478131143081-80f7f84ca84d", "1520608421741-68228b76b6df"],
  garden: ["1570129477492-45c003edd2be", "1568605114967-8130f3a36994", "1576941089067-2de3c901e126", "1518780664697-55e3ad937233"],
  tiny: ["1533779283484-8ad4940aa3a8", "1521401830884-6c03c1c87ebb", "1475855581690-80accde3ae2b"],
  forest: ["1441974231531-c6227db76b6e", "1448375240586-882707db888b", "1447752875215-b2761acb3c5d"],
};
const LIVING = ["1616594039964-ae9021a400a0", "1618221195710-dd6b41faaea6", "1600210492486-724fe5c67fb0", "1600607687939-ce8a6c25118c", "1600566753190-17f0baa2a6c3", "1513694203232-719a280e022f", "1524758631624-e2822e304c36", "1486304873000-235643847519", "1600585154526-990dced4db0d", "1600607687644-c7171b42498f", "1567767292278-a4f21aa2d36e", "1507089947368-19c1da9775ae"];
const BEDROOM = ["1505691938895-1758d7feb511", "1631049307264-da0ec9d70304", "1540518614846-7eded433c457", "1595526114035-0d45ed16cfbf", "1505693416388-ac5ce068fe85", "1615874959474-d609969a20ed", "1616486338812-3dadae4b4ace", "1617806118233-18e1de247200", "1582719478250-c89cae4dc85b", "1560185007-cde436f6a4d0"];
const EXTRA = ["1484154218962-a197022b5858", "1556909114-f6e7ad7d3136", "1560184897-ae75f418493e", "1584622650111-993a426fbf0a", "1552321554-5fefe8c9ef14", "1520250497591-112f2f40a3f4", "1566073771259-6a8506099945", "1506905925346-21bda4d32df4", "1464822759023-fed622ff2c3b", "1501785888041-af3ef285b470", "1470071459604-3b5ec3a7fe05", "1500530855697-b586d89ba3ee"];

const TYPE_ALT: Record<ListingType, L10n> = {
  villa: { az: "Villanın xarici görünüşü", en: "Villa exterior", ru: "Вид виллы снаружи" },
  apartment: { az: "Mənzilin qonaq otağı", en: "Apartment living area", ru: "Гостиная апартаментов" },
  chalet: { az: "Dağ şalesi", en: "Mountain chalet", ru: "Горное шале" },
  aframe: { az: "A-çərçivəli ev", en: "A-frame cabin", ru: "Домик A-frame" },
  garden: { az: "Bağ evi və həyət", en: "Garden house and yard", ru: "Садовый дом и двор" },
  tiny: { az: "Kiçik ev", en: "Tiny home", ru: "Мини-дом" },
  forest: { az: "Meşədə istirahət evi", en: "Forest retreat", ru: "Дом в лесу" },
};
const ALT_LIVING: L10n = { az: "Qonaq otağı", en: "Living room", ru: "Гостиная" };
const ALT_BED: L10n = { az: "Yataq otağı", en: "Bedroom", ru: "Спальня" };
const ALT_EXTRA: L10n = { az: "Əlavə görüntü", en: "Additional view", ru: "Дополнительный вид" };

const TYPE_SENTENCE: Record<ListingType, L10n> = {
  villa: {
    az: "Geniş otaqlar, rahat istirahət zonası və ailə ilə keçirmək üçün ideal məkan.",
    en: "Spacious rooms, a relaxed lounge area and plenty of space for a family stay.",
    ru: "Просторные комнаты, зона отдыха и много места для семейного отдыха.",
  },
  apartment: {
    az: "Şəhərin əsas yerlərinə yaxın, işgüzar və qısa səfərlər üçün rahat mənzil.",
    en: "Close to the city's highlights and comfortable for business or short trips.",
    ru: "Рядом с главными местами города — удобно для деловых и коротких поездок.",
  },
  chalet: {
    az: "Taxta interyer, isti atmosfer və hər səhər dağ mənzərəsi.",
    en: "Timber interiors, a warm atmosphere and mountain views every morning.",
    ru: "Деревянный интерьер, уютная атмосфера и вид на горы каждое утро.",
  },
  aframe: {
    az: "Üçbucaq formalı memarlıq, böyük pəncərələr və təbiətlə iç-içə gecələr.",
    en: "Triangular architecture, tall windows and nights surrounded by nature.",
    ru: "Треугольная архитектура, высокие окна и ночи наедине с природой.",
  },
  garden: {
    az: "Meyvə bağı, sakit həyət və açıq havada yemək üçün rahat guşə.",
    en: "A fruit garden, a quiet yard and a cosy corner for meals outdoors.",
    ru: "Фруктовый сад, тихий двор и уютный уголок для обедов на свежем воздухе.",
  },
  tiny: {
    az: "Kompakt, ağıllı planlaşdırılmış və cütlüklər üçün ideal kiçik ev.",
    en: "Compact, cleverly planned and ideal for couples.",
    ru: "Компактный, продуманный дом — идеально для пары.",
  },
  forest: {
    az: "Ağacların arasında sakitlik, təmiz hava və yürüş cığırlarına yaxınlıq.",
    en: "Quiet among the trees, fresh air and close to hiking trails.",
    ru: "Тишина среди деревьев, свежий воздух и тропы для походов рядом.",
  },
};

const REVIEWERS = [
  ["Aysel", "47"], ["Murad", "12"], ["Leyla", "45"], ["Elvin", "33"], ["Nigar", "44"], ["Kamran", "59"],
  ["Sabina", "41"], ["Tural", "15"], ["Günel", "48"], ["Rashad", "53"], ["Anna", "26"], ["David", "68"],
] as const;

const REVIEW_TEXTS: L10n[] = [
  { az: "Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!", en: "Just as clean and cosy as the photos. We'll be back!", ru: "Чисто и уютно, как на фото. Обязательно вернёмся!" },
  { az: "Ev sahibi çox qayğıkeş idi, hər sualımıza tez cavab verdi.", en: "The host was very caring and answered every question quickly.", ru: "Хозяин очень внимательный, быстро отвечал на все вопросы." },
  { az: "Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.", en: "The view was stunning — morning coffee felt special.", ru: "Потрясающий вид, утренний кофе был особенным." },
  { az: "Ailəmizlə çox rahat qaldıq, uşaqlar üçün də uyğun idi.", en: "Very comfortable for our family, and great for the kids.", ru: "Очень комфортно всей семьёй, детям тоже понравилось." },
  { az: "Sakit yer, yaxşı internet — iş üçün də əla seçimdir.", en: "Quiet place with good Wi-Fi — great for remote work too.", ru: "Тихо и хороший Wi-Fi — отлично и для удалённой работы." },
  { az: "Yer bir az uzaqda idi, amma təbiət buna dəyər.", en: "A bit remote, but the nature makes it worth it.", ru: "Немного далеко, но природа того стоит." },
  { az: "Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.", en: "The kitchen was fully equipped, so we cooked ourselves.", ru: "Кухня полностью оборудована, готовили сами." },
  { az: "Qiymətinə görə çox dəyərli məkandır.", en: "Excellent value for the price.", ru: "Отличное соотношение цены и качества." },
];

type Seed = {
  slug: string;
  region: Region;
  type: ListingType;
  title: L10n;
  intro: L10n;
  price: number;
  guests: number;
  bedrooms: number;
  beds: number;
  baths: number;
  amenities: Amenity[];
  tags: ListingTag[];
  host: [string, string];
  rating: number;
  featured?: boolean;
};

const S: Seed[] = [
  // ── Bakı ──
  { slug: "caspian-panorama-residence", region: "baku", type: "apartment", price: 165, guests: 4, bedrooms: 2, beds: 2, baths: 2, rating: 4.92, featured: true, host: ["Rauf", "11"], tags: ["views", "weekend"],
    amenities: ["wifi", "ac", "kitchen", "balcony", "workspace", "parking"],
    title: { az: "Xəzər Panorama Rezidensiyası", en: "Caspian Panorama Residence", ru: "Резиденция «Каспийская панорама»" },
    intro: { az: "Dənizkənarı bulvara baxan 18-ci mərtəbədə panoram pəncərəli mənzil.", en: "An 18th-floor apartment with panoramic windows over the seaside boulevard.", ru: "Апартаменты на 18-м этаже с панорамными окнами на Приморский бульвар." } },
  { slug: "icherisheher-stone-loft", region: "baku", type: "apartment", price: 120, guests: 2, bedrooms: 1, beds: 1, baths: 1, rating: 4.88, host: ["Sevinc", "32"], tags: ["weekend"],
    amenities: ["wifi", "ac", "kitchen", "workspace"],
    title: { az: "İçərişəhər Daş Loftu", en: "Old City Stone Loft", ru: "Каменный лофт в Ичеришехер" },
    intro: { az: "Qədim şəhər divarlarının yanında, daş tağlı bərpa olunmuş loft.", en: "A restored loft with stone arches beside the old city walls.", ru: "Отреставрированный лофт с каменными арками у стен старого города." } },
  { slug: "mardakan-pool-villa", region: "baku", type: "villa", price: 390, guests: 10, bedrooms: 5, beds: 6, baths: 4, rating: 4.95, featured: true, host: ["Farid", "52"], tags: ["family", "weekend"],
    amenities: ["wifi", "pool", "parking", "kitchen", "ac", "garden", "bbq"],
    title: { az: "Mərdəkan Hovuzlu Villa", en: "Mardakan Pool Villa", ru: "Вилла с бассейном в Мардакяне" },
    intro: { az: "Abşeronun bağlar zonasında, böyük hovuzlu və manqal sahəli villa.", en: "A villa with a large pool and barbecue terrace in Absheron's dacha belt.", ru: "Вилла с большим бассейном и зоной барбекю в дачном поясе Абшерона." } },
  { slug: "white-city-studio", region: "baku", type: "apartment", price: 85, guests: 2, bedrooms: 1, beds: 1, baths: 1, rating: 4.71, host: ["Lala", "36"], tags: [],
    amenities: ["wifi", "ac", "kitchen", "balcony", "workspace"],
    title: { az: "Ağ Şəhər Studiyası", en: "White City Studio", ru: "Студия в Белом городе" },
    intro: { az: "Yeni bulvar yaxınlığında işıqlı, minimalist studiya.", en: "A bright, minimalist studio near the new boulevard.", ru: "Светлая минималистичная студия рядом с новым бульваром." } },
  // ── Quba ──
  { slug: "quba-mountain-retreat", region: "quba", type: "chalet", price: 140, guests: 6, bedrooms: 3, beds: 4, baths: 2, rating: 4.9, featured: true, host: ["Elnur", "14"], tags: ["views", "family"],
    amenities: ["wifi", "parking", "kitchen", "mountain_view", "fireplace", "bbq"],
    title: { az: "Quba Dağ İstirahət Evi", en: "Quba Mountain Retreat", ru: "Горный приют в Губе" },
    intro: { az: "Qudyalçay dərəsinə baxan, buxarılı taxta şale.", en: "A timber chalet with a fireplace overlooking the Gudyalchay valley.", ru: "Деревянное шале с камином над долиной Гудьялчай." } },
  { slug: "quba-apple-orchard-house", region: "quba", type: "garden", price: 95, guests: 5, bedrooms: 2, beds: 3, baths: 1, rating: 4.83, host: ["Zərifə", "49"], tags: ["countryside", "family"],
    amenities: ["wifi", "parking", "kitchen", "garden", "bbq"],
    title: { az: "Quba Alma Bağı Evi", en: "Quba Apple Orchard House", ru: "Дом в яблоневом саду Губы" },
    intro: { az: "Alma bağının ortasında, payızda meyvəni özünüz dərə biləcəyiniz ev.", en: "A house in the middle of an apple orchard — pick your own fruit in autumn.", ru: "Дом посреди яблоневого сада — осенью можно собирать урожай." } },
  { slug: "khinalig-sky-tiny-home", region: "quba", type: "tiny", price: 70, guests: 2, bedrooms: 1, beds: 1, baths: 1, rating: 4.76, host: ["Nicat", "18"], tags: ["views", "countryside"],
    amenities: ["parking", "mountain_view", "fireplace"],
    title: { az: "Xınalıq Səma Kiçik Evi", en: "Khinalug Sky Tiny Home", ru: "Мини-дом «Небо Хыналыга»" },
    intro: { az: "Buludlardan yuxarıda, ulduzlara baxmaq üçün şüşə tavanlı kiçik ev.", en: "A tiny home above the clouds with a glass ceiling for stargazing.", ru: "Мини-дом над облаками со стеклянной крышей для наблюдения за звёздами." } },
  { slug: "tenghi-canyon-aframe", region: "quba", type: "aframe", price: 115, guests: 4, bedrooms: 2, beds: 2, baths: 1, rating: 4.86, host: ["Aynur", "23"], tags: ["views", "weekend"],
    amenities: ["wifi", "parking", "kitchen", "mountain_view", "balcony"],
    title: { az: "Təngi Kanyonu A-Frame", en: "Tangi Canyon A-Frame", ru: "A-frame у каньона Тенги" },
    intro: { az: "Kanyon girişinə 10 dəqiqəlik məsafədə, terraslı A-frame ev.", en: "An A-frame with a deck, ten minutes from the canyon trail.", ru: "A-frame с террасой в десяти минутах от тропы каньона." } },
  // ── Qəbələ ──
  { slug: "gabala-forest-villa", region: "qabala", type: "villa", price: 280, guests: 8, bedrooms: 4, beds: 5, baths: 3, rating: 4.93, featured: true, host: ["Orxan", "60"], tags: ["family", "views"],
    amenities: ["wifi", "pool", "parking", "kitchen", "mountain_view", "garden", "bbq", "fireplace"],
    title: { az: "Qəbələ Meşə Villası", en: "Gabala Forest Villa", ru: "Лесная вилла в Габале" },
    intro: { az: "Qoz meşəsinin kənarında, isidilən hovuzlu müasir villa.", en: "A modern villa with a heated pool at the edge of a walnut forest.", ru: "Современная вилла с подогреваемым бассейном на опушке орехового леса." } },
  { slug: "tufandag-ski-chalet", region: "qabala", type: "chalet", price: 175, guests: 6, bedrooms: 3, beds: 3, baths: 2, rating: 4.8, host: ["Ilkin", "8"], tags: ["views", "weekend"],
    amenities: ["wifi", "parking", "kitchen", "mountain_view", "fireplace", "workspace"],
    title: { az: "Tufandağ Xizək Şalesi", en: "Tufandag Ski Chalet", ru: "Лыжное шале у Туфандага" },
    intro: { az: "Kanat yoluna 5 dəqiqəlik, xizək anbarı olan şale.", en: "A chalet with ski storage, five minutes from the cable car.", ru: "Шале с лыжной комнатой в пяти минутах от канатной дороги." } },
  { slug: "nohur-lake-cabin", region: "qabala", type: "aframe", price: 130, guests: 4, bedrooms: 2, beds: 2, baths: 1, rating: 4.89, host: ["Səbinə", "38"], tags: ["views", "countryside"],
    amenities: ["wifi", "parking", "kitchen", "mountain_view", "balcony", "bbq"],
    title: { az: "Nohur Gölü Kabinəsi", en: "Nohur Lake Cabin", ru: "Домик у озера Нохур" },
    intro: { az: "Nohur gölünə gedən yolun üstündə, göl mənzərəli A-frame.", en: "An A-frame with lake views on the road to Nohur Lake.", ru: "A-frame с видом на озеро по дороге к Нохуру." } },
  { slug: "gabala-green-tiny-house", region: "qabala", type: "tiny", price: 65, guests: 2, bedrooms: 1, beds: 1, baths: 1, rating: 4.68, host: ["Ramil", "57"], tags: ["countryside"],
    amenities: ["wifi", "parking", "garden", "bbq"],
    title: { az: "Qəbələ Yaşıl Kiçik Ev", en: "Gabala Green Tiny House", ru: "Зелёный мини-дом в Габале" },
    intro: { az: "Çəmənlik ortasında, öz kiçik terrasında səhər yeməyi.", en: "Breakfast on your own little deck in the middle of a meadow.", ru: "Завтрак на собственной террасе посреди луга." } },
  // ── Şəki ──
  { slug: "sheki-heritage-house", region: "sheki", type: "garden", price: 110, guests: 6, bedrooms: 3, beds: 4, baths: 2, rating: 4.94, featured: true, host: ["Mehriban", "29"], tags: ["family", "countryside"],
    amenities: ["wifi", "parking", "kitchen", "garden", "balcony"],
    title: { az: "Şəki İrs Evi", en: "Sheki Heritage House", ru: "Исторический дом в Шеки" },
    intro: { az: "Şəbəkə pəncərəli, 19-cu əsr üslubunda bərpa olunmuş ev.", en: "A restored 19th-century-style home with shebeke stained-glass windows.", ru: "Отреставрированный дом в стиле XIX века с витражами шебеке." } },
  { slug: "kish-forest-retreat", region: "sheki", type: "forest", price: 125, guests: 4, bedrooms: 2, beds: 2, baths: 1, rating: 4.85, host: ["Vüsal", "13"], tags: ["views", "countryside"],
    amenities: ["wifi", "parking", "kitchen", "mountain_view", "fireplace", "bbq"],
    title: { az: "Kiş Meşə Evi", en: "Kish Forest Retreat", ru: "Лесной дом в Кише" },
    intro: { az: "Kiş kəndinin üstündə, şabalıd meşəsinin içində ev.", en: "A home inside a chestnut forest above Kish village.", ru: "Дом в каштановом лесу над селом Киш." } },
  { slug: "sheki-caravanserai-apartment", region: "sheki", type: "apartment", price: 75, guests: 3, bedrooms: 1, beds: 2, baths: 1, rating: 4.74, host: ["Kənan", "7"], tags: ["weekend"],
    amenities: ["wifi", "ac", "kitchen", "workspace"],
    title: { az: "Karvansaray Yanında Mənzil", en: "Caravanserai Apartment", ru: "Апартаменты у караван-сарая" },
    intro: { az: "Tarixi karvansaraya iki dəqiqəlik piyada məsafədə mənzil.", en: "An apartment a two-minute walk from the historic caravanserai.", ru: "Апартаменты в двух минутах ходьбы от исторического караван-сарая." } },
  { slug: "sheki-walnut-villa", region: "sheki", type: "villa", price: 240, guests: 8, bedrooms: 4, beds: 5, baths: 3, rating: 4.87, host: ["Tamilla", "20"], tags: ["family", "views"],
    amenities: ["wifi", "pool", "parking", "kitchen", "mountain_view", "garden", "bbq", "ac"],
    title: { az: "Şəki Qoz Villası", en: "Sheki Walnut Villa", ru: "Ореховая вилла в Шеки" },
    intro: { az: "Qoz ağacları arasında, Qafqaz dağlarına baxan hovuzlu villa.", en: "A pool villa among walnut trees, facing the Caucasus.", ru: "Вилла с бассейном среди ореховых деревьев с видом на Кавказ." } },
  // ── Şamaxı ──
  { slug: "shamakhi-sky-chalet", region: "shamakhi", type: "chalet", price: 155, guests: 5, bedrooms: 2, beds: 3, baths: 2, rating: 4.91, featured: true, host: ["Ruslan", "65"], tags: ["views", "weekend"],
    amenities: ["wifi", "parking", "kitchen", "mountain_view", "fireplace", "balcony"],
    title: { az: "Şamaxı Səma Şalesi", en: "Shamakhi Sky Chalet", ru: "Небесное шале в Шамахы" },
    intro: { az: "Pirqulu rəsədxanası yolunda, gecə səmasını izləmək üçün şale.", en: "A chalet on the Pirgulu observatory road, made for night skies.", ru: "Шале на дороге к обсерватории Пиркули — для ночного неба." } },
  { slug: "shamakhi-vineyard-garden-house", region: "shamakhi", type: "garden", price: 105, guests: 6, bedrooms: 3, beds: 3, baths: 2, rating: 4.82, host: ["Gülnar", "43"], tags: ["countryside", "family"],
    amenities: ["wifi", "parking", "kitchen", "garden", "bbq", "balcony"],
    title: { az: "Şamaxı Üzüm Bağı Evi", en: "Shamakhi Vineyard Garden House", ru: "Дом среди виноградников Шамахы" },
    intro: { az: "Üzüm bağlarının arasında, kölgəli eyvanı olan ev.", en: "A house among vineyards with a shaded veranda.", ru: "Дом среди виноградников с тенистой верандой." } },
  { slug: "pirgulu-forest-aframe", region: "shamakhi", type: "aframe", price: 120, guests: 4, bedrooms: 1, beds: 2, baths: 1, rating: 4.79, host: ["Samir", "3"], tags: ["views", "countryside"],
    amenities: ["wifi", "parking", "kitchen", "mountain_view", "fireplace"],
    title: { az: "Pirqulu Meşə A-Frame", en: "Pirgulu Forest A-Frame", ru: "Лесной A-frame в Пиркули" },
    intro: { az: "Pirqulu meşəsində, böyük şüşə fasadlı A-frame.", en: "An A-frame with a full glass façade in the Pirgulu forest.", ru: "A-frame со стеклянным фасадом в лесу Пиркули." } },
  { slug: "shamakhi-hilltop-villa", region: "shamakhi", type: "villa", price: 320, guests: 10, bedrooms: 5, beds: 6, baths: 4, rating: 4.9, host: ["Nərmin", "31"], tags: ["family", "views", "weekend"],
    amenities: ["wifi", "pool", "parking", "kitchen", "mountain_view", "garden", "bbq", "ac", "workspace"],
    title: { az: "Şamaxı Təpə Villası", en: "Shamakhi Hilltop Villa", ru: "Вилла на холме в Шамахы" },
    intro: { az: "Təpənin zirvəsində, sonsuzluq hovuzlu böyük ailə villası.", en: "A large family villa with an infinity pool on top of a hill.", ru: "Большая семейная вилла с инфинити-бассейном на вершине холма." } },
  // ── Lənkəran ──
  { slug: "lankaran-green-escape", region: "lankaran", type: "forest", price: 100, guests: 4, bedrooms: 2, beds: 2, baths: 1, rating: 4.84, featured: true, host: ["Elşən", "51"], tags: ["countryside", "family"],
    amenities: ["wifi", "parking", "kitchen", "garden", "bbq", "ac"],
    title: { az: "Lənkəran Yaşıl Guşə", en: "Lankaran Green Escape", ru: "Зелёный уголок Ленкорани" },
    intro: { az: "Hirkan meşəsinin yaxınlığında, çay plantasiyasına baxan ev.", en: "A home near the Hyrcanian forest overlooking a tea plantation.", ru: "Дом у Гирканского леса с видом на чайную плантацию." } },
  { slug: "caspian-shore-villa-lankaran", region: "lankaran", type: "villa", price: 260, guests: 8, bedrooms: 4, beds: 4, baths: 3, rating: 4.88, host: ["Fəxri", "54"], tags: ["family", "weekend"],
    amenities: ["wifi", "pool", "parking", "kitchen", "ac", "garden", "bbq", "balcony"],
    title: { az: "Xəzər Sahili Villası", en: "Caspian Shore Villa", ru: "Вилла на берегу Каспия" },
    intro: { az: "Dənizə 200 metr məsafədə, sitrus bağlı villa.", en: "A villa with a citrus garden, 200 metres from the sea.", ru: "Вилла с цитрусовым садом в 200 метрах от моря." } },
  { slug: "lankaran-tea-garden-tiny-home", region: "lankaran", type: "tiny", price: 60, guests: 2, bedrooms: 1, beds: 1, baths: 1, rating: 4.72, host: ["Aytən", "39"], tags: ["countryside"],
    amenities: ["wifi", "parking", "garden", "ac"],
    title: { az: "Çay Bağında Kiçik Ev", en: "Tea Garden Tiny Home", ru: "Мини-дом в чайном саду" },
    intro: { az: "Çay kollarının arasında, cütlüklər üçün sakit kiçik ev.", en: "A quiet tiny home for couples between rows of tea bushes.", ru: "Тихий мини-дом для пары среди чайных кустов." } },
  { slug: "lankaran-city-apartment", region: "lankaran", type: "apartment", price: 70, guests: 4, bedrooms: 2, beds: 2, baths: 1, rating: 4.66, host: ["Cavid", "6"], tags: ["weekend"],
    amenities: ["wifi", "ac", "kitchen", "balcony", "parking"],
    title: { az: "Lənkəran Mərkəz Mənzili", en: "Lankaran City Apartment", ru: "Апартаменты в центре Ленкорани" },
    intro: { az: "Şəhər mərkəzində, mayak və bazara yaxın mənzil.", en: "A central apartment near the lighthouse and the bazaar.", ru: "Апартаменты в центре рядом с маяком и базаром." } },
];

const HOST_BIO: L10n = {
  az: "Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.",
  en: "A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.",
  ru: "Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом.",
};

const uuidFromIndex = (prefix: string, n: number) =>
  `${prefix}-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;

function buildReviews(i: number): Review[] {
  return [0, 1, 2].map((k) => {
    const r = REVIEWERS[(i * 3 + k) % REVIEWERS.length];
    const text = REVIEW_TEXTS[(i * 2 + k * 3) % REVIEW_TEXTS.length];
    const month = ((i + k * 4) % 12) + 1;
    return {
      id: uuidFromIndex("00000000", i * 10 + k + 1),
      author: r[0],
      avatar: `https://i.pravatar.cc/120?img=${r[1]}`,
      rating: k === 2 && i % 3 === 0 ? 4 : 5,
      date: `2026-${String(month).padStart(2, "0")}-${String(((i + k) % 27) + 1).padStart(2, "0")}`,
      comment: text,
    };
  });
}

export const CATALOG: Listing[] = S.map((s, i) => {
  const ext = EXTERIOR[s.type];
  const images = [
    { url: u(ext[i % ext.length]), alt: TYPE_ALT[s.type] },
    { url: u(LIVING[i % LIVING.length]), alt: ALT_LIVING },
    { url: u(BEDROOM[i % BEDROOM.length]), alt: ALT_BED },
    { url: u(EXTRA[i % EXTRA.length]), alt: ALT_EXTRA },
  ];
  if (i % 2 === 0) images.push({ url: u(ext[(i + 1) % ext.length]), alt: TYPE_ALT[s.type] });
  return {
    id: uuidFromIndex("11111111", i + 1),
    slug: s.slug,
    title: s.title,
    description: {
      az: `${s.intro.az} ${TYPE_SENTENCE[s.type].az}`,
      en: `${s.intro.en} ${TYPE_SENTENCE[s.type].en}`,
      ru: `${s.intro.ru} ${TYPE_SENTENCE[s.type].ru}`,
    },
    region: s.region,
    type: s.type,
    price: s.price,
    maxGuests: s.guests,
    bedrooms: s.bedrooms,
    beds: s.beds,
    bathrooms: s.baths,
    amenities: s.amenities,
    tags: s.tags,
    images,
    hostName: s.host[0],
    hostAvatar: `https://i.pravatar.cc/160?img=${s.host[1]}`,
    hostBio: HOST_BIO,
    hostSince: 2016 + (i % 9),
    rating: s.rating,
    reviews: buildReviews(i),
    isFeatured: !!s.featured,
    isActive: true,
    wifiMbps: s.amenities.includes("wifi") ? [25, 40, 60, 80, 100, 150][(i * 5) % 6] + (s.region === "baku" ? 100 : 0) : 0,
    hasDesk: s.amenities.includes("workspace"),
    quietScore: { forest: 5, tiny: 5, aframe: 5, chalet: 4, garden: 4, villa: 3, apartment: 2 }[s.type] - (s.region === "baku" && s.type !== "villa" ? 0 : 0),
  };
});

export const REGION_IMAGES: Record<string, string> = {
  baku: u("1600596542815-ffad4c1539a9"),
  quba: u("1464822759023-fed622ff2c3b"),
  qabala: u("1506905925346-21bda4d32df4"),
  sheki: u("1470071459604-3b5ec3a7fe05"),
  shamakhi: u("1500530855697-b586d89ba3ee"),
  lankaran: u("1441974231531-c6227db76b6e"),
};
export const HERO_IMAGE = u("1449158743715-0a90ebb6d2d8").replace("w=1200", "w=2000");
