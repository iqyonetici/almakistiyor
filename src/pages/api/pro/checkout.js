// src/pages/api/pro/checkout.js
import { createClient } from '@supabase/supabase-js'
import iyzipay from '../../../lib/iyzico'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ hata: 'Yöntem izinli değil' })

  try {
    const { kullaniciId, paketKod, periyot } = req.body
    if (!kullaniciId || !paketKod || !['ay', 'yil'].includes(periyot)) {
      return res.status(400).json({ hata: 'Eksik veya hatalı parametre' })
    }

    // Kullanıcıyı doğrula
    const { data: kullanici, error: kErr } = await supabase
      .from('kullanicilar').select('id, email, ad, telefon').eq('id', kullaniciId).single()
    if (kErr || !kullanici) return res.status(404).json({ hata: 'Kullanıcı bulunamadı' })

    // Fiyatı SUNUCUDA veritabanından al — istemciden gelen fiyata güvenme
    const { data: paket, error: pErr } = await supabase
      .from('paketler').select('*').eq('kod', paketKod).eq('aktif', true).single()
    if (pErr || !paket) return res.status(404).json({ hata: 'Paket bulunamadı' })

    const tutar = periyot === 'yil' ? Number(paket.yillik_fiyat) : Number(paket.fiyat)
    if (!tutar || tutar <= 0) return res.status(400).json({ hata: 'Geçersiz fiyat' })

    // conversationId içine kullaniciId + paketKod + periyot gömüyoruz.
    // Bu değeri callback'te iyzico'nun kendi (sunucu-sunucu) retrieve cevabından okuyacağız,
    // istemciden gelen hiçbir veriye güvenmeyeceğiz.
    const conversationId = `${kullaniciId}__${paketKod}__${periyot}__${Date.now()}`
    const basketId = `SEPET_${Date.now()}`

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL // örn: https://almakistiyor.com

    const request = {
      locale: 'tr',
      conversationId,
      price: tutar.toFixed(2),
      paidPrice: tutar.toFixed(2),
      currency: 'TRY',
      basketId,
      paymentGroup: 'SUBSCRIPTION',
      callbackUrl: `${siteUrl}/api/pro/callback`,
      enabledInstallments: [1, 2, 3, 6, 9],
      buyer: {
        id: String(kullanici.id),
        name: (kullanici.ad || 'Üye').split(' ')[0] || 'Üye',
        surname: (kullanici.ad || 'Kullanıcı').split(' ').slice(1).join(' ') || 'Kullanıcı',
        gsmNumber: kullanici.telefon || '+905000000000',
        email: kullanici.email,
        identityNumber: '11111111111',
        registrationAddress: 'Belirtilmedi',
        ip: req.headers['x-forwarded-for']?.split(',')[0] || req.socket?.remoteAddress || '85.34.78.112',
        city: 'Istanbul',
        country: 'Turkey',
      },
      shippingAddress: {
        contactName: kullanici.ad || 'Üye',
        city: 'Istanbul',
        country: 'Turkey',
        address: 'Dijital ürün - kargo yok',
      },
      billingAddress: {
        contactName: kullanici.ad || 'Üye',
        city: 'Istanbul',
        country: 'Turkey',
        address: 'Dijital ürün - kargo yok',
      },
      basketItems: [
        {
          id: paket.kod,
          name: `${paket.ad} (${periyot === 'yil' ? 'Yıllık' : 'Aylık'} Üyelik)`,
          category1: 'Üyelik',
          itemType: 'VIRTUAL',
          price: tutar.toFixed(2),
        },
      ],
    }

    iyzipay.checkoutFormInitialize.create(request, async (err, result) => {
      if (err) {
        console.error('iyzico initialize hatası:', err)
        return res.status(500).json({ hata: 'Ödeme başlatılamadı' })
      }
      if (result.status !== 'success') {
        console.error('iyzico initialize başarısız:', result)
        return res.status(400).json({ hata: result.errorMessage || 'Ödeme başlatılamadı' })
      }

      // Kullanıcı/paket bilgisini token'a bağlı olarak kendi veritabanımızda saklıyoruz.
      // (iyzico sandbox conversationId'yi retrieve cevabında dönmeyebiliyor, bu yüzden ona güvenmiyoruz.)
      const { error: kayitErr } = await supabase.from('odeme_istekleri').insert({
        token: result.token,
        kullanici_id: kullaniciId,
        paket_kod: paketKod,
        periyot,
        durum: 'beklemede',
      })
      if (kayitErr) {
        console.error('odeme_istekleri kayit hatasi:', kayitErr)
        return res.status(500).json({ hata: 'Ödeme kaydı oluşturulamadı' })
      }

      return res.status(200).json({
        basarili: true,
        paymentPageUrl: result.paymentPageUrl,
        token: result.token,
      })
    })
  } catch (err) {
    console.error('Checkout hatası:', err)
    return res.status(500).json({ hata: err.message })
  }
}
