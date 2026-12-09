# 3bnb — Supabase qoşulması (layihə: ykxxxtykctobskjhrrlk)

Layihənizin ünvanı koda artıq yazılıb: `https://ykxxxtykctobskjhrrlk.supabase.co`.
Qalan addımlar (≈7 dəqiqə, hamısı brauzerdə):

## 1. Verilənlər bazasını yaradın
1. Açın: https://supabase.com/dashboard/project/ykxxxtykctobskjhrrlk/sql/new
2. GitHub repo-da `supabase/setup.sql` → **Raw** → hamısını kopyalayın → SQL Editor-a yapışdırın → **Run**.
3. "Success" görünməlidir — 24 elan, cədvəllər və təhlükəsizlik qaydaları yaranır.

## 2. E-poçt təsdiqini söndürün (real sayt kimi dərhal giriş üçün)
1. Açın: https://supabase.com/dashboard/project/ykxxxtykctobskjhrrlk/auth/providers
2. **Email** → **Confirm email** söndürün → **Save**.
   Bundan sonra e-poçtla qeydiyyatdan keçən istifadəçi dərhal daxil olur, heç bir təsdiq məktubu istənmir.

## 3. Sayt ünvanını əlavə edin
1. Açın: https://supabase.com/dashboard/project/ykxxxtykctobskjhrrlk/auth/url-configuration
2. **Site URL**: Vercel linkiniz (məs. `https://site1-xxxx.vercel.app`)
3. **Redirect URLs → Add URL**: `https://site1-xxxx.vercel.app/auth/callback`

## 4. Açarı Vercel-ə əlavə edin
1. Açın: https://supabase.com/dashboard/project/ykxxxtykctobskjhrrlk/settings/api-keys
   **anon / publishable** açarını kopyalayın (`service_role` / `secret` açarını YOX).
2. Vercel → Site1 → **Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = kopyaladığınız açar
   - `NEXT_PUBLIC_SITE_URL` = `https://site1-xxxx.vercel.app`
3. **Deployments → ⋯ → Redeploy**.

## 5. Özünüzü admin edin
Saytda qeydiyyatdan keçin, sonra SQL Editor-da:
```sql
update public.profiles set role = 'admin' where email = 'sizin@email.com';
```

## 6. (İstəyə bağlı) Google ilə giriş
1. https://console.cloud.google.com → **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**
   - Authorized JavaScript origins: `https://site1-xxxx.vercel.app`
   - Authorized redirect URIs: `https://ykxxxtykctobskjhrrlk.supabase.co/auth/v1/callback`
2. Client ID + Secret → https://supabase.com/dashboard/project/ykxxxtykctobskjhrrlk/auth/providers → **Google** → yapışdırın → **Save**.

## Giriş necə işləyir (real sayt kimi)
1. İstifadəçi e-poçtunu yazır → **Davam et**.
2. Hesab varsa → yalnız şifrə soruşulur.
3. Hesab yoxdursa → ad və şifrə → **Razıyam və davam et** → dərhal daxil olur (təsdiq məktubu yoxdur).
4. E-poçt Google hesabına bağlıdırsa → "Google ilə davam et" təklif olunur.
