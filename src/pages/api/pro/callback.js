// src/pages/api/pro/callback.js
import { createClient } from '@supabase/supabase-js'
import iyzipay from '../../../lib/iyzico'
import { adminProUyelikMaili } from '../../../lib/mail'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export const config = {
  api: { bodyParser: true },
}

export default async function handler(req, res) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  const token = req.body?.token || req.query?.token

  if (!token) {
    return res.redirect(302, `${siteUrl}/pro?odeme=hata`)
  }

  try {
    // Token'ı SUNUCU-SUNUCU (secretKey ile) doğruluyoruz — istemciden gelen hiçbir şeye güvenmiyoruz.
    const sonuc = await new Promise((resolve, reject) => {
      iyzipay.checkoutForm.retrieve({ locale: 'tr', token }, (err, result) => {
        if (err) return reject(err)
        resolve(result)
      })
    })

    if (sonuc.status !== 'success' || sonuc.paymentStatus !== 'SUCCESS') {
      console.error('Ödeme başarısız:', sonuc)
      return res.redirect(302, `${siteUrl}/pro?odeme=basarisiz`)
    }

    // Kullanıcı/paket bilgisini token'a göre kendi veritabanımızdan buluyoruz
    const { data: istek, error: istekErr } = await supabase
      .from('odeme_istekleri').select('*').eq('token', token).single()
    if (istekErr || !istek) {
      console.error('odeme_istekleri bulunamadi, token:', token, istekErr)
      return res.redirect(302, `${siteUrl}/pro?odeme=hata`)
    }
    if (istek.durum === 'basarili') {
      // Bu token zaten işlenmiş (örn. sayfa yenilendi) — tekrar işlem yapma
      return res.redirect(302, `${siteUrl}/pro?odeme=basarili`)
    }
    const { kullanici_id: kullaniciId, paket_kod: paketKod, periyot } = istek

    const { data: paket } = await supabase
      .from('paketler').select('*').eq('kod', paketKod).single()
    if (!paket) {
      return res.redirect(302, `${siteUrl}/pro?odeme=hata`)
    }

    const gunSayisi = periyot === 'yil' ? 365 : 30
    const yeniBitis = new Date(Date.now() + gunSayisi * 24 * 60 * 60 * 1000).toISOString()

    await supabase.from('kullanicilar').update({
      paket: paketKod,
      paket_bitis: yeniBitis,
      gunluk_ilan_hakki: paket.gunluk_ilan ?? null,
      gunluk_mesaj_hakki: paket.gunluk_mesaj ?? null,
    }).eq('id', kullaniciId)

    await supabase.from('odeme_istekleri').update({ durum: 'basarili' }).eq('token', token)

    // Admin'e Pro uyelik bildirim maili (hata olursa akisi durdurmasin)
    try {
      const { data: kullaniciBilgi } = await supabase
        .from('kullanicilar').select('ad, soyad, email').eq('id', kullaniciId).single()
      const adSoyad = kullaniciBilgi ? `${kullaniciBilgi.ad || ''} ${kullaniciBilgi.soyad || ''}`.trim() : 'Bilinmiyor'
      await adminProUyelikMaili(adSoyad, kullaniciBilgi?.email || '-', paket.ad || paketKod, periyot, sonuc.paidPrice)
    } catch (mailErr) {
      console.error('Admin Pro uyelik maili hatasi:', mailErr)
    }

    // Ödeme kaydını logla (tablo yoksa bu adım sessizce atlanır, akışı bozmaz)
    try {
      await supabase.from('odemeler').insert({
        kullanici_id: kullaniciId,
        paket_kod: paketKod,
        periyot,
        tutar: sonuc.paidPrice,
        iyzico_payment_id: sonuc.paymentId,
        conversation_id: sonuc.conversationId,
        durum: 'basarili',
      })
    } catch (logErr) {
      console.warn('odemeler tablosuna log atılamadı (tablo yoksa normaldir):', logErr.message)
    }

    return res.redirect(302, `${siteUrl}/pro?odeme=basarili`)
  } catch (err) {
    console.error('Callback hatası:', err)
    return res.redirect(302, `${siteUrl}/pro?odeme=hata`)
  }
}
