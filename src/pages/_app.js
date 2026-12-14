import '../styles/globals.css'
import Head from 'next/head'
import { AuthProvider } from '../context/AuthContext'
import { Analytics } from '@vercel/analytics/react'
import { useState, useEffect } from 'react'

function AppBanner() {
  const [goster, setGoster] = useState(false)

  useEffect(() => {
    const ua = navigator.userAgent || ''
    const android = /Android/i.test(ua)
    const kapatildi = localStorage.getItem('app_banner_kapatildi')
    if (android && !kapatildi) setGoster(true)
  }, [])

  if (!goster) return null

  return (
    <div style={{
      position: 'sticky', top: 0, zIndex: 9999,
      background: '#0D5C46', color: '#fff',
      padding: '10px 14px', display: 'flex',
      alignItems: 'center', justifyContent: 'space-between', gap: 10,
      fontSize: 14, fontWeight: 600
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 22 }}>📲</span>
        <span>Uygulamamızı indir, teklifleri anında al!</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <a
          href="https://play.google.com/store/apps/details?id=com.almakistiyor.app"
          style={{
            background: '#F5A623', color: '#7a4d00', fontWeight: 800,
            padding: '7px 14px', borderRadius: 8, textDecoration: 'none', fontSize: 13
          }}
        >
          İndir
        </a>
        <button
          onClick={() => {
            localStorage.setItem('app_banner_kapatildi', '1')
            setGoster(false)
          }}
          style={{
            background: 'transparent', border: 'none', color: '#fff',
            fontSize: 20, cursor: 'pointer', padding: '0 4px', lineHeight: 1
          }}
        >
          ×
        </button>
      </div>
    </div>
  )
}

// Davet linki (?davet=KOD) ile gelen ziyaretcinin kodunu 30 gun sakla
function DavetYakala() {
  useEffect(() => {
    try {
      const kod = new URLSearchParams(window.location.search).get('davet')
      if (kod && /^[a-z0-9]{4,16}$/i.test(kod)) {
        localStorage.setItem('davet_kodu', JSON.stringify({ kod: kod.toLowerCase(), ts: Date.now() }))
      }
    } catch (e) {}
  }, [])
  return null
}

export default function App({ Component, pageProps }) {
  return (
    <AuthProvider>
      <Head>
        <link rel="icon" href="/favicon.ico?v=3" sizes="any" />
        <link rel="icon" type="image/png" href="/icon-32.png?v=3" sizes="32x32" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#085549" />
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-43STCFHJ7W"></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-43STCFHJ7W');
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '1895453417775628');
              fbq('track', 'PageView');
            `,
          }}
        />
      </Head>
      <AppBanner />
      <DavetYakala />
      <Component {...pageProps} />
      <Analytics />
    </AuthProvider>
  )
}
