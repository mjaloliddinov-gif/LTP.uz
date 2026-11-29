# Zukko

O‘zbek tilidagi sinf bilim o‘yini. O‘qituvchi savollar to‘plamini tuzadi, jonli o‘yin ochadi, o‘quvchilar 6 xonali kod bilan telefon yoki kompyuterdan qo‘shilib, o‘yin rejimlaridan birida bellashadi.

## Imkoniyatlar (1-versiya)

- **O‘qituvchi hisobi**: email va parol orqali (Supabase Auth).
- **Savollar to‘plami**: 2–4 javobli savollar, rasm havolasi, vaqt chegarasi.
- **Jonli o‘yin**: 6 xonali kod, o‘quvchilar ro‘yxatdan o‘tmaydi, o‘z “Zukko”sini tanlaydi.
- **O‘yin rejimlari**:
  - 🐫 **Karvon**: to‘g‘ri javob tuyani Ipak yo‘li bo‘ylab yuritadi. Birinchi bo‘lib manzilga yetgan g‘olib.
  - 🪙 **Bozor**: to‘g‘ri javob uchun tanga, tangaga do‘kon ochib daromadni oshirish. Vaqt tugaganda eng boy g‘olib.
  - 🏰 **Qal’a**: ikki jamoa, to‘g‘ri javoblar bilan qal’a qurish. Birinchi qurgan jamoa g‘olib.
- **Reyting jadvali**: Supabase Realtime orqali jonli yangilanadi.
- **Tillar**: o‘zbek (lotin va kirill), rus, ingliz.
- **Telefon**: PWA sifatida bosh ekranga o‘rnatsa bo‘ladi.

To‘g‘ri javoblar o‘quvchi brauzeriga hech qachon yuborilmaydi: javob serverda (`submit_answer` funksiyasida) tekshiriladi.

## Ishga tushirish

1. [Supabase](https://supabase.com)da loyiha yarating.
2. `supabase/migrations/20261129000000_init.sql` faylini SQL Editor’da ishga tushiring (yoki `supabase db push`).
3. `.env.example` faylini `.env.local` deb nusxalang va Supabase URL hamda anon kalitini yozing.
4. Ishga tushiring:

```bash
npm install
npm run dev
```

Vercel’ga joylashtirishda xuddi shu ikkita `NEXT_PUBLIC_SUPABASE_*` o‘zgaruvchini qo‘shing.

## Tuzilishi

- `src/app/page.tsx`: o‘quvchi kod bilan qo‘shiladigan bosh sahifa
- `src/app/dashboard`: o‘qituvchining to‘plamlari
- `src/app/sets/[id]`: savollarni tahrirlash va o‘yin rejimini tanlash
- `src/app/host`: o‘qituvchi ekrani (kod, o‘yinchilar, jonli reyting)
- `src/app/play`: o‘quvchi ekrani
- `src/lib/i18n.tsx`: tarjimalar
- `supabase/migrations`: ma’lumotlar bazasi, RLS qoidalari va o‘yin funksiyalari
