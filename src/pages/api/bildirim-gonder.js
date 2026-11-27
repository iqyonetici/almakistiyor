// Uygulama (APK) icin push bildirim gonderme API'si.
// Bu dosya YENI ve BAGIMSIZDIR - mevcut hicbir dosyayi degistirmez.
// Kullanim: diger sayfalar (panel.js, index.js, admin.js vb.) bir olay
// oldugunda (yeni mesaj, ilan onayi vb.) bu endpoint'e POST atar, bu da
// Firebase uzerinden ilgili kullanicinin telefonuna bildirim gonderir.
import { initializeApp, getApps, cert } from 'firebase-admin/app'
import { getMessaging } from 'firebase-admin/messaging'
import { createClient } from '@supabase/supabase-js'

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    }),
  })
}

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ basarili: false, hata: 'Method not allowed' })
  }

  try {
    const { email, baslik, govde, tur, ekstraData } = req.body || {}
    if (!email || !baslik) {
      return res.status(400).json({ basarili: false, hata: 'email ve baslik zorunlu' })
    }

    const { data: kullanici, error } = await supabaseAdmin
      .from('kullanicilar')
      .select('fcm_token')
      .eq('email', email)
      .limit(1)
      .maybeSingle()

    if (error) {
      console.error('Bildirim: kullanıcı sorgu hatası', error)
      return res.status(200).json({ basarili: false, hata: 'Kullanıcı bulunamadı' })
    }
    if (!kullanici?.fcm_token) {
      // Kullanıcının cihazı bildirim için kayıtlı değil (APK yüklü değil / izin vermemiş) — hata değil, sessizce geç
      return res.status(200).json({ basarili: false, hata: 'fcm_token yok' })
    }

    await getMessaging().send({
      token: kullanici.fcm_token,
      notification: {
        title: baslik,
        body: govde || '',
      },
      data: {
        tur: String(tur || ''),
        ...(ekstraData && typeof ekstraData === 'object'
          ? Object.fromEntries(Object.entries(ekstraData).map(([k, v]) => [k, String(v)]))
          : {}),
      },
      android: { priority: 'high' },
    })

    return res.status(200).json({ basarili: true })
  } catch (err) {
    console.error('Bildirim gönderme hatası:', err)
    return res.status(500).json({ basarili: false, hata: err.message })
  }
}
