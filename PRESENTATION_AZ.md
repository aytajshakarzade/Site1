# Təqdimat ssenarisi (≈5 dəqiqə)

**1. Giriş (30 san.)**
"Salam! Bu, Yurd-dur — Azərbaycanda ev, villa və dağ evlərini kəşf etmək üçün Airbnb-dən ilhamlanmış tədris layihəsi. Elanlar, ev sahibləri və qiymətlər farazidir, real rezervasiya və ödəniş yoxdur — bunu hər səhifənin altında görürsünüz. Sayt üç dildə işləyir: azərbaycan, ingilis və rus."

**2. Dizayn sistemi (30 san.)**
"Əvvəlcə `design.md` faylında rəngləri, şriftləri, kartları, düymələri, boşluqları və mobil görünüşü müəyyənləşdirdim. Inter şrifti ə, ş, ğ hərflərini və kiril əlifbasını dəstəkləyir."

**3. Axtarış və filtr (1 dəq.)**
"Ana səhifədə 'Harada' sahəsindən Qəbələni, '4 qonaq' seçirəm və axtarıram. Sonra Filtrlər pəncərəsində maksimum qiyməti 150 AZN edirəm və Wi-Fi seçirəm — düymədəki say dərhal yenilənir. Nəticədə yalnız şərtlərə uyğun bir ev qalır. Filtrləri sıfırlayanda bütün evlər geri qayıdır; uyğun ev olmayanda xüsusi mesaj göstərilir."

**4. Elanın detalları və seçilmişlər (45 san.)**
"Karta klik edirəm: şəkil qalereyası, imkanlar, farazi ev sahibi və rəylər. Ürək işarəsi ilə elanı seçilmişlərə əlavə edirəm. Səhifəni yeniləyəndə də siyahıda qalır, çünki brauzerdə saxlanılır. Hesaba daxil olanda isə verilənlər bazası ilə sinxronlaşır."

**5. Sınaq rezervasiyası (1 dəq.)**
"Giriş və çıxış tarixlərini, qonaq sayını seçirəm. Qiymət dərhal hesablanır: gecə sayı × qiymət + 10% xidmət haqqı. Çıxış tarixi girişdən əvvəl ola bilməz, qonaq sayı tutumu keçə bilməz. 'Kirayələ' düyməsinə basanda, daxil olmamışamsa, giriş pəncərəsi açılır və seçimlərim yadda qalır. Google ilə və ya e-poçtla daxil olandan sonra 3 addımlı təsdiq səhifəsinə qayıdıram və rezervasiya kodunu alıram. Qiymət serverdə yenidən hesablanır, eyni tarixlərə ikinci rezervasiya isə bazada bloklanır."

**6. İki əlavə funksiya (1 dəq.)**
- "**Evləri müqayisə et** — problem: istifadəçi bir neçə tabı açıb qiymət və imkanları yadda saxlamağa çalışır. Üç elanı seçirəm və yanaşı cədvəldə qiyməti, reytinqi, tutumu və imkanları görürəm. Ən ucuz və ən yüksək reytinqli ev ayrıca işarələnir."
- "**Dostlarla büdcə hesabla** — problem: qrup səfərində hər kəsin nə qədər ödəyəcəyi bəlli olmur. Gecə sayını, nəfər sayını və əlavə xərcləri seçirəm — adambaşı məbləğ dərhal görünür. Bu kalkulyator elan səhifəsində və təsdiq addımında da işləyir."

**6b. Daha üç əlavə (45 san.)**
- "**İşləmək üçün ev tap** — internet sürəti, iş masası və sakitliyə görə filtr; hər evin 'iş balı' var."
- "**Büdcəmə uyğun sürpriz seçim** — bölgə, qonaq sayı və büdcəni seçirəm, 'Sürpriz et' basıram — kataloqdan uyğun ev açılır."
- "**Səfər planım** — evləri səfərlərə görə qruplaşdırıram, tarix seçəndə hər evin ümumi qiyməti və ən sərfəlisi görünür."

**7. Admin paneli və yekun (30 san.)**
"Administrator real verilənlər bazasına bağlı paneldə statistikanı və qrafikləri görür, elanları üç dildə əlavə edir və redaktə edir, rezervasiyaları təsdiqləyir və ya ləğv edir. Sıravi istifadəçi bu panelə daxil ola bilməz — bunu verilənlər bazasının təhlükəsizlik qaydaları (RLS) təmin edir. Təşəkkür edirəm!"
