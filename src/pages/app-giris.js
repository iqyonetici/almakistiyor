// Uygulama (APK) icinden acilan WebView'lerde, kullanicinin uygulamada zaten
// yapmis oldugu girisi web tarafina tasiyan kopru sayfasi.
// APK -> https://almakistiyor.com/app-giris?access_token=...&refresh_token=...&next=/pro
// Bu sayfa supabase.auth.setSession() ile oturumu acar, sonra "next" adresine yonlendirir.
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabase'

export default function AppGiris() {
  const router = useRouter()
  const [hata, setHata] = useState(null)

  useEffect(() => {
    if (!router.isReady) return
    const { access_token, refresh_token, next } = router.query
    const hedef = typeof next === 'string' && next.startsWith('/') ? next : '/'

    async function girisYap() {
      if (!supabase || !access_token || !refresh_token) {
        router.replace(hedef)
        return
      }
      const { error } = await supabase.auth.setSession({
        access_token: String(access_token),
        refresh_token: String(refresh_token),
      })
      if (error) {
        // Token gecersizse yine de hedefe git, orada normal giris ekranini gorur
        setHata(error.message)
        setTimeout(() => router.replace(hedef), 800)
        return
      }
      router.replace(hedef)
    }
    girisYap()
  }, [router.isReady, router.query])

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0D7A6B' }}>
      <div style={{ textAlign: 'center', color: 'white' }}>
        <div style={{ fontSize: 28, marginBottom: 10 }}>almakistiyor.com</div>
        <div style={{ fontSize: 14, opacity: 0.85 }}>{hata ? 'Giriş yapılamadı, yönlendiriliyorsunuz...' : 'Giriş yapılıyor...'}</div>
      </div>
    </div>
  )
}
