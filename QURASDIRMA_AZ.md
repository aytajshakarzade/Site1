# Giriş, qeydiyyat və rezervasiyanı işə salmaq (≈10 dəqiqə)

Sayt Supabase qoşulmadan da açılır: axtarış, filtrlər, seçilmişlər, müqayisə, büdcə, iş üçün ev, sürpriz seçim və səfər planları işləyir.
**Giriş, qeydiyyat, rezervasiya və admin paneli** üçün pulsuz Supabase layihəsi lazımdır. Hamısı brauzerdə edilir.

## 1. Supabase layihəsi
1. https://supabase.com → **Start your project** → GitHub ilə daxil olun.
2. **New project** → ad: `yurd`, şifrə yazın, region: **Frankfurt (eu-central-1)** → **Create**.

## 2. Verilənlər bazası (bir kliklə)
1. Solda **SQL Editor** → **New query**.
2. GitHub repo-nuzda `supabase/setup.sql` faylını açın → **Raw** → hamısını kopyalayın (Ctrl+A, Ctrl+C).
3. SQL Editor-a yapışdırın → **Run**. "Success" görünməlidir (24 elan əlavə olunur).

## 3. Giriş ayarları
1. **Authentication → Sign In / Providers → Email**: aktiv olsun.
   Nümayiş üçün asan olsun deyə **"Confirm email"** söndürün (qeydiyyatdan dərhal sonra giriş olur).
2. **Authentication → URL Configuration**:
   - Site URL: `https://SIZIN-SAYT.vercel.app`
   - Redirect URLs → **Add URL**: `https://SIZIN-SAYT.vercel.app/auth/callback`

## 4. Açarları Vercel-ə əlavə edin
1. Supabase → **Project Settings → API** (və ya **Data API**): `Project URL` və `anon public` açarını kopyalayın.
2. Vercel → layihəniz → **Settings → Environment Variables** → bunları əlavə edin:
   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public açar |
   | `NEXT_PUBLIC_SITE_URL` | `https://SIZIN-SAYT.vercel.app` |
3. **Deployments** → sonuncunun yanında **⋯ → Redeploy**.

`service_role` açarını Vercel-ə **əlavə etməyin** — o gizlidir.

## 5. Özünüzü admin edin
1. Saytda qeydiyyatdan keçin.
2. Supabase → SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'sizin@email.com';
   ```
3. Saytda səhifəni yeniləyin → hesab menyusunda **Admin paneli** görünəcək.

## 6. (İstəyə bağlı) Google ilə giriş
1. https://console.cloud.google.com → yeni layihə → **APIs & Services → OAuth consent screen** → External → ad və e-poçt → yadda saxla.
2. **Credentials → Create credentials → OAuth client ID → Web application**
   - Authorized JavaScript origins: `https://SIZIN-SAYT.vercel.app`
   - Authorized redirect URIs: `https://SIZIN-LAYIHE.supabase.co/auth/v1/callback` (Supabase-dəki Google səhifəsində göstərilir)
3. Client ID və Client Secret-i Supabase → **Authentication → Providers → Google**-a yapışdırın → **Save**.

## Yoxlama siyahısı (nümayişdən əvvəl)
- [ ] Qeydiyyat → giriş → adınız menyuda görünür
- [ ] Bir ev seçin → tarix + qonaq → **Kirayələ** → təsdiq → rezervasiya kodu
- [ ] **Rezervasiyalarım**-da görünür, admin panelində də görünür
- [ ] Çıxış → yenidən **Kirayələ** → giriş pəncərəsi açılır, seçimləriniz itmir
