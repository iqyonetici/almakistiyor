import { useState, useEffect } from 'react'
import Head from 'next/head'
import SeoMeta from '../../components/SeoMeta'
import { useRouter } from 'next/router'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import IlanForm from '../../components/IlanForm'
import TelefonGosterButon from '../../components/TelefonGosterButon'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { sehirIsimdenSlugBul } from '../../lib/sehirler'
import styles from './[id].module.css'

const KAT_CONFIG = {
  'emlak-daire':       { ikon:'🏢', renk:'#2563EB', bg:'#EFF6FF', etiket:'Daire Arıyor' },
  'emlak-villa':       { ikon:'🏡', renk:'#16A34A', bg:'#F0FDF4', etiket:'Villa Arıyor' },
  'emlak-arsa':        { ikon:'🌿', renk:'#D97706', bg:'#FFFBEB', etiket:'Arsa Arıyor' },
  'emlak-isyeri':      { ikon:'🏬', renk:'#7C3AED', bg:'#FDF4FF', etiket:'İşyeri Arıyor' },
  'emlak-mustakil ev': { ikon:'🏠', renk:'#E11D48', bg:'#FFF1F2', etiket:'Müstakil Arıyor' },
  'emlak-müstakil ev': { ikon:'🏠', renk:'#E11D48', bg:'#FFF1F2', etiket:'Müstakil Arıyor' },
  'emlak-depo':        { ikon:'🏭', renk:'#475569', bg:'#F8FAFC', etiket:'Depo Arıyor' },
  'emlak-tarla':       { ikon:'🌾', renk:'#15803D', bg:'#F0FDF4', etiket:'Tarla Arıyor' },
  'emlak':             { ikon:'🏠', renk:'#1D4ED8', bg:'#EFF6FF', etiket:'Emlak Arıyor' },
  'vasita':            { ikon:'🚗', renk:'#EA580C', bg:'#FFF7ED', etiket:'Araç Arıyor' },
  'ikinci-el':         { ikon:'♻️', renk:'#15803D', bg:'#F0FDF4', etiket:'İkinci El' },
  'mobilya':           { ikon:'🛋️', renk:'#9333EA', bg:'#FDF4FF', etiket:'Mobilya Arıyor' },
  'elektronik':        { ikon:'💻', renk:'#1D4ED8', bg:'#EFF6FF', etiket:'Elektronik Arıyor' },
  'sanayi':            { ikon:'⚙️', renk:'#475569', bg:'#F8FAFC', etiket:'Sanayi' },
  'alisveris':         { ikon:'🛍️', renk:'#9333EA', bg:'#FDF4FF', etiket:'Alışveriş' },
  'hizmetler':         { ikon:'🔧', renk:'#1D4ED8', bg:'#EFF6FF', etiket:'Hizmet Arıyor' },
  'is-ilanlari':       { ikon:'💼', renk:'#059669', bg:'#ECFDF5', etiket:'İş İlanı' },
  'hayvanlar':         { ikon:'🐾', renk:'#EA580C', bg:'#FFF7ED', etiket:'Hayvan Arıyor' },
  'ozel-ders':         { ikon:'📚', renk:'#7C3AED', bg:'#FDF4FF', etiket:'Özel Ders Arıyor' },
  'yedek-parca':       { ikon:'🔩', renk:'#334155', bg:'#F8FAFC', etiket:'Yedek Parça' },
  'is-makineleri':     { ikon:'🚜', renk:'#92400E', bg:'#FFFBEB', etiket:'İş Makinesi Arıyor' },
}

function getKatConfig(kategori, emlakTip) {
  if (kategori === 'emlak' && emlakTip) {
    const key = `emlak-${emlakTip.toLowerCase()}`
    return KAT_CONFIG[key] || KAT_CONFIG['emlak']
  }
  return KAT_CONFIG[kategori] || { ikon:'📋', renk:'#475569', bg:'#F8FAFC', etiket:'İlan' }
}

function maskedPhone(tel) {
  if (!tel) return '*** *** ** **'
  const d = String(tel).replace(/\D/g,'')
  if (d.length < 10) return tel
  return d.slice(0,3) + ' ' + d.slice(3,6) + ' ** **'
}
function maskedName(ad, soyad) {
  if (!ad) return 'Kullanıcı'
  return ad + (soyad ? ' ' + soyad[0] + '.' : '')
}

export async function getServerSideProps({ params }) {
  const { id } = params
  const { data, error } = await supabase.from('ilanlar').select('*').eq('id', id).single()
  // Veritabani gecici olarak ulasilamazsa 500 don: Google bos sayfayi kaydetmez, sonra tekrar dener
  if (error && error.code !== 'PGRST116') {
    throw new Error('Ilan yuklenemedi: ' + (error.message || 'bilinmeyen hata'))
  }
  // Ilan yoksa (silinmis / hic olmamis) gercek 404 don
  if (!data) {
    return { notFound: true }
  }
  return {
    props: {
      ilkIlan: data,
    },
  }
}

export default function IlanDetay({ ilkIlan }) {
  const router = useRouter()
  const { id } = router.query
  const { user } = useAuth()
  const [ilan, setIlan] = useState(ilkIlan)
  const [yukleniyor, setYukleniyor] = useState(!ilkIlan)
  const [formOpen, setFormOpen] = useState(false)
  const [mesajAcik, setMesajAcik] = useState(false)
  const [mesajMetni, setMesajMetni] = useState('')
  const [mesajGonderildi, setMesajGonderildi] = useState(false)

  useEffect(() => {
    // Sunucudan zaten veri geldiyse tekrar çekmeye gerek yok
    if (ilkIlan) return
    if (!id) return
    async function getIlan() {
      const { data } = await supabase.from('ilanlar').select('*').eq('id', id).single()
      if (data) { setIlan(data); setYukleniyor(false); return }
      setYukleniyor(false)
    }
    getIlan()
  }, [id, ilkIlan])

  // Görüntüleme sayacı — her ziyarette +1
  useEffect(() => {
    if (!id) return
    async function goruntulemeArttir() {
      try {
        await supabase.rpc('goruntuleme_arttir', { ilan_id: id })
      } catch (_) {}
    }
    goruntulemeArttir()
  }, [id])

  if (yukleniyor) return (
    <>
      <Navbar onIlanVer={() => setFormOpen(true)} />
      <div style={{minHeight:'60vh',display:'flex',alignItems:'center',justifyContent:'center'}}>
        <div style={{color:'var(--text-3)',fontSize:15}}>İlan yükleniyor...</div>
      </div>
    </>
  )

  if (!ilan) return (
    <>
      <Navbar onIlanVer={() => setFormOpen(true)} />
      <div style={{minHeight:'60vh',display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:16}}>
        <div style={{fontSize:48}}>🔍</div>
        <h2 style={{fontFamily:'Sora,sans-serif',fontSize:20,color:'var(--text)'}}>İlan bulunamadı</h2>
        <a href="/" className="btn-primary">Ana Sayfaya Dön</a>
      </div>
    </>
  )

  const katLabels = {emlak:'Emlak',vasita:'Vasıta','ikinci-el':'İkinci El',mobilya:'Mobilya',elektronik:'Elektronik','sanayi':'Sanayi'}
  const kat = katLabels[ilan.kategori] || ilan.kategori || 'İlan'
  function lokEk(k) {
    if (!k) return 'da'
    const unlu = ['a','e','ı','i','o','ö','u','ü']
    const kalin = ['a','ı','o','u']
    const sert = ['ç','f','h','k','p','s','ş','t']
    let u = ''
    for (let i = k.length - 1; i >= 0; i--) { const h = k[i].toLowerCase(); if (unlu.includes(h)) { u = h; break } }
    const son = k.slice(-1).toLowerCase()
    return (kalin.includes(u) ? (sert.includes(son) ? 'ta' : 'da') : (sert.includes(son) ? 'te' : 'de'))
  }
  const katConf = getKatConfig(ilan.kategori, ilan.emlak_tip)
  const sehirIlce = [ilan.sehir, ilan.ilce].filter(Boolean).join(' / ')
  const baslik = (() => {
    const ilkKonum = (ilan.konumlar && ilan.konumlar.length > 0) ? ilan.konumlar[0] : null
    const bsehir = ilkKonum ? ilkKonum.sehir : ilan.sehir
    const bilce = ilkKonum ? ilkKonum.ilce : ilan.ilce
    const yer = bilce || bsehir || ''
    const yerOnek = yer ? `${yer}'${lokEk(yer)} ` : ''
    const yol = Array.isArray(ilan.kategori_yol) ? ilan.kategori_yol : []
    if (ilan.kategori === 'vasita') {
      let aracAdi = ''
      if (yol.length >= 4) {
        aracAdi = yol.slice(2).map(k => k?.label).filter(Boolean).join(' ')
      } else if (yol.length === 3) {
        aracAdi = yol[2]?.label || ''
      } else {
        aracAdi = ilan.markalar || (yol[yol.length-1]?.label) || 'Araç'
      }
      return `${aracAdi || 'Araç'} arıyorum`
    }
    const islemOnek = ilan.kategori === 'emlak'
      ? (ilan.islem_turu === 'kirala' ? 'Kiralık ' : ilan.islem_turu === 'satin-al' ? 'Satılık ' : '')
      : ''
    let neAraniyor = ''
    if (ilan.kategori === 'emlak') {
      const islemKelimeleri = ['satılık','kiralık','devren','turistik']
      const sonYolLabel = yol[yol.length - 1]?.label || ''
      const sonYolIslemMi = islemKelimeleri.some(k => sonYolLabel.toLowerCase().includes(k))
      neAraniyor = ilan.emlak_tip || (!sonYolIslemMi ? sonYolLabel : '') || 'Emlak'
    } else if (yol.length > 0) {
      neAraniyor = yol[yol.length - 1]?.label || ''
    }
    if (ilan.kategori === 'is-makineleri' && neAraniyor) {
      const onek = ilan.islem_turu === 'kirala' ? 'Kiralık ' : ilan.islem_turu === 'satin-al' ? 'Satılık ' : ''
      return `${onek}${neAraniyor} arıyorum`
    }
    if (ilan.kategori === 'is-ilanlari' && neAraniyor) {
      return `${neAraniyor} işi arıyorum`
    }
    if (ilan.kategori === 'hizmetler' && neAraniyor) {
      return `${neAraniyor} hizmeti arıyorum`
    }
    if (ilan.kategori === 'yedek-parca-aksesuar-donanim-tuning' && neAraniyor) {
      return `${neAraniyor} arıyorum`
    }
    if (neAraniyor) {
      return `${yerOnek}${islemOnek}${neAraniyor} arıyorum`
    }
    const s = [bsehir, bilce].filter(Boolean).join(' ')
    return (s ? s + ' — ' : '') + (ilan.aciklama?.slice(0, 50) || 'İlan')
  })()
  const sehirSlug = sehirIsimdenSlugBul(ilan.sehir)
  const benzerLink = sehirSlug ? `/kategori/${ilan.kategori}/${sehirSlug}` : `/kategori/${ilan.kategori}`
  const fiyat = ilan.fiyat_min && ilan.fiyat_max
    ? `₺${Number(ilan.fiyat_min).toLocaleString('tr-TR')} – ₺${Number(ilan.fiyat_max).toLocaleString('tr-TR')}`
    : null

  const telefonGoster = ilan.iletisim_tercihi === 'telefon' || ilan.iletisim_tercihi === 'her_ikisi'

  const metaTitle = `${baslik} | AlmakIstiyor.com`
  const metaDesc = [fiyat, ilan.aciklama].filter(Boolean).join(' • ').slice(0,160)

  async function mesajGonder() {
    if (!mesajMetni.trim()) return
    if (!user) { router.push('/giris'); return }
    const { konusmaBaslatVeyaGetir, konusmaMesajGonder } = await import('../../lib/db')
    const { data: konusma } = await konusmaBaslatVeyaGetir({
      ilanId: ilan.id, ilanBaslik: baslik, ilanKategori: kat,
      aliciEmail: ilan.kullanici_email || '', aliciAd: ilan.kullanici_ad || '',
      saticiEmail: user.email,
      saticiAd: `${user.ad||''} ${user.soyad||''}`.trim(),
      saticiIfirma: user.firma || null,
    })
    if (konusma) {
      await konusmaMesajGonder({
        konusmaId: konusma.id, gonderenEmail: user.email,
        gonderenAd: `${user.ad||''} ${user.soyad||''}`.trim(),
        metin: mesajMetni, gonderenAliciMi: false,
      })
    }
    setMesajGonderildi(true); setMesajMetni('')
  }

  const tags = [
    fiyat,
    ilan.m2_min && ilan.m2_max ? `${ilan.m2_min}–${ilan.m2_max} m²` : null,
    ilan.oda, ilan.emlak_tip, ilan.markalar,
    ilan.yil_min && ilan.yil_max ? `${ilan.yil_min}–${ilan.yil_max}` : null,
    ilan.km_min !== null && ilan.km_max !== null ? `${Number(ilan.km_min||0).toLocaleString('tr-TR')}–${Number(ilan.km_max||0).toLocaleString('tr-TR')} km` : null,
    ilan.yakit, ilan.vites, ilan.tercihler,
  ].filter(Boolean)

  return (
    <>
      <SeoMeta
        title={baslik}
        description={metaDesc}
        canonical={`/ilan/${ilan.id}`}
        ogType="product"
      />

      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: 'https://almakistiyor.com/' },
                { '@type': 'ListItem', position: 2, name: kat, item: `https://almakistiyor.com/kategori/${ilan.kategori}` },
                { '@type': 'ListItem', position: 3, name: baslik, item: `https://almakistiyor.com/ilan/${ilan.id}` },
              ],
            }),
          }}
        />
      </Head>

      <Navbar onIlanVer={() => setFormOpen(true)} />

      <div className={styles.wrap}>
        <div className={styles.inner}>
          <div className={styles.breadcrumb}>
            <a href="/">Ana Sayfa</a><span>›</span>
            <a href={`/kategori/${ilan.kategori}`}>{kat}</a><span>›</span>
            <span>{sehirIlce || 'Türkiye'}</span>
          </div>

          <div className={styles.grid}>
            {/* SOL */}
            <div className={styles.detay}>
              <div className={styles.detayKart}>

                {/* Kategori Header */}
                <div className={styles.katHeader} style={{background: katConf.bg}}>
                  <div className={styles.katHeaderSol} style={{background: katConf.renk}} />
                  <div className={styles.katIkonBuyuk} style={{background:`${katConf.renk}18`}}>
                    <span style={{fontSize:26}}>{katConf.ikon}</span>
                  </div>
                  <div className={styles.katBilgi}>
                    <div className={styles.katAd} style={{color: katConf.renk}}>{katConf.etiket}</div>
                    <div className={styles.katAlt}>{sehirIlce || 'Türkiye'}</div>
                  </div>
                  <div className={styles.islemPil}>
                    {ilan.islem_turu === 'kirala' ? '🔑 Kiralamak' : '💰 Satın Almak'}
                  </div>
                </div>

                {/* İçerik */}
                <div className={styles.detayIcerik}>
                  <h1 className={styles.baslik}>{baslik}</h1>

                  {fiyat && <div className={styles.fiyat}>{fiyat}</div>}

                  <div className={styles.taglar}>
                    {tags.map((t,i) => <span key={i} className={styles.tag}>{t}</span>)}
                  </div>

                  {ilan.aciklama && (
                    <div className={styles.bolum}>
                      <div className={styles.bolumBaslik}>📝 Açıklama</div>
                      <p className={styles.aciklamaMetin}>{ilan.aciklama}</p>
                    </div>
                  )}

                  <div className={styles.bolum}>
                    <div className={styles.bolumBaslik}>📋 Detaylar</div>
                    <div className={styles.detayGrid}>
                      {ilan.sehir && <div className={styles.detayItem}><span>📍 Konum</span><span>{sehirIlce}</span></div>}
                      {ilan.kategori && <div className={styles.detayItem}><span>🏷️ Kategori</span><span>{kat}</span></div>}
                      {ilan.islem_turu && <div className={styles.detayItem}><span>🔑 İşlem</span><span>{ilan.islem_turu === 'kirala' ? 'Kiralamak' : 'Satın Almak'}</span></div>}
                      {ilan.emlak_tip && <div className={styles.detayItem}><span>🏠 Tür</span><span>{ilan.emlak_tip}</span></div>}
                      {ilan.oda && <div className={styles.detayItem}><span>🛏️ Oda</span><span>{ilan.oda}</span></div>}
                      {ilan.m2_min && <div className={styles.detayItem}><span>📐 m²</span><span>{ilan.m2_min}–{ilan.m2_max} m²</span></div>}
                      {ilan.markalar && <div className={styles.detayItem}><span>🚗 Marka</span><span>{ilan.markalar}</span></div>}
                      {ilan.yil_min && <div className={styles.detayItem}><span>📅 Yıl</span><span>{ilan.yil_min}–{ilan.yil_max}</span></div>}
                      {ilan.km_max != null && <div className={styles.detayItem}><span>🛣️ KM</span><span>Max {Number(ilan.km_max).toLocaleString('tr-TR')} km</span></div>}
                      {ilan.yakit && <div className={styles.detayItem}><span>⛽ Yakıt</span><span>{ilan.yakit}</span></div>}
                      {ilan.vites && <div className={styles.detayItem}><span>⚙️ Vites</span><span>{ilan.vites}</span></div>}
                    </div>
                  </div>

                  <div className={styles.ilanTarih}>
                    📅 {new Date(ilan.created_at).toLocaleDateString('tr-TR', {day:'numeric',month:'long',year:'numeric'})} tarihinde yayınlandı
                  </div>
                </div>
              </div>
            </div>

            {/* SAĞ — sidebar */}
            <div className={styles.sidebar}>
              <div className={styles.aliciKart}>
                <div className={styles.aliciKartHeader} style={{background: katConf.bg}}>
                  <div className={styles.aliciBaslik}>İlan Sahibi</div>
                </div>
                <div className={styles.aliciKartGovde}>
                  <div className={styles.aliciInfo}>
                    <div className={styles.aliciAvatar} style={{background: katConf.renk}}>
                      {(ilan.kullanici_ad||'K')[0].toUpperCase()}
                    </div>
                    <div>
                      <div className={styles.aliciAd}>{maskedName(ilan.kullanici_ad, ilan.kullanici_soyad)}</div>
                      <div className={styles.aliciGizli}>🔒 {maskedPhone(ilan.kullanici_telefon)}</div>
                    </div>
                  </div>

                  {/* Telefon butonu */}
                  {telefonGoster && (
                    <div style={{marginBottom:10}}>
                      <TelefonGosterButon ilanId={ilan.id} kullaniciEmail={user?.email} />
                    </div>
                  )}

                  {/* Mesaj */}
                  {mesajGonderildi ? (
                    <div className={styles.mesajBasarili}>
                      ✅ Mesajınız gönderildi! <a href="/panel?tab=mesajlar">Mesajlarımda gör</a>
                    </div>
                  ) : mesajAcik ? (
                    <div className={styles.mesajKutu}>
                      <label className="form-label">Mesajınız</label>
                      <textarea className="form-input" rows={4}
                        placeholder="Merhaba, ilanınızla ilgileniyorum..."
                        style={{resize:'vertical',lineHeight:1.6,marginBottom:10}}
                        value={mesajMetni} onChange={e=>setMesajMetni(e.target.value)} autoFocus />
                      <div style={{display:'flex',gap:8}}>
                        <button className="btn-ghost" style={{padding:'10px 14px'}} onClick={()=>setMesajAcik(false)}>İptal</button>
                        <button className="btn-primary" style={{flex:1,justifyContent:'center'}}
                          disabled={!mesajMetni.trim()} onClick={mesajGonder}>Gönder →</button>
                      </div>
                    </div>
                  ) : (
                    <button className={styles.mesajBtn}
                      style={{background: katConf.renk}}
                      onClick={()=>{ if(!user) router.push('/giris'); else setMesajAcik(true) }}>
                      💬 Mesaj Gönder
                    </button>
                  )}

                  <div className={styles.gizliNot}>
                    🔒 Telefon numarası ücretli üyelere gösterilir
                  </div>
                </div>
              </div>

              <div style={{background:'#FFFBEB',border:'1px solid #FDE68A',borderRadius:12,padding:'14px 16px',fontSize:13,lineHeight:1.6,color:'#92400E',marginBottom:16}}>
                <div style={{fontWeight:600,marginBottom:4}}>⚠️ Güvenli Alışveriş İçin</div>
                Görmeden kapora veya ön ödeme göndermeyin. Ürünü teslim almadan para transferi yapmayın. Şüpheli bir durumla karşılaşırsanız bize bildirin.
              </div>

              <div className={styles.benzerKart}>
                <h4>Benzer İlanlar</h4>
                <a href={benzerLink}>
                  {sehirIlce} bölgesindeki {kat} ilanlarını gör →
                </a>
              </div>

              <div className={styles.paylasKart}>
                <h4>Bu ilanı paylaş</h4>
                <div className={styles.paylasButonlar}>
                  <button onClick={()=>{
                    if(navigator.share) navigator.share({title:baslik,url:window.location.href})
                    else navigator.clipboard.writeText(window.location.href)
                  }} className={styles.paylasBtn}>🔗 Kopyala</button>
                  <a href={`https://wa.me/?text=${encodeURIComponent(baslik+' '+'https://almakistiyor.com/ilan/'+ilan.id)}`}
                    target="_blank" rel="noopener" className={styles.paylasBtn}>📱 WhatsApp</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
      <IlanForm open={formOpen} onClose={()=>setFormOpen(false)} user={user} />
    </>
  )
}
