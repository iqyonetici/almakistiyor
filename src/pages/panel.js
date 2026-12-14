import { useState, useEffect } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import IlanForm from '../components/IlanForm'
import Footer from '../components/Footer'
import styles from './panel.module.css'
import { kullanicIlanlari, konusmalariGetir, konusmaMesajlariGetir, konusmaMesajGonder, konusmaOkunduIsaretle } from '../lib/db'

// ===== Mesajlarda telefon numarası paylaşımını engelle (IlanForm.js ile aynı mantık) =====
function metinTelefonVarMi(deger) {
  const metin = deger || ''
  // Metni boşlukla ayrılmış öbeklere böl. Ardışık sadece-rakam öbeklerini birleştirerek
  // 10-11 haneli bir telefon numarası oluşup oluşmadığını kontrol et. Böylece
  // "4343 22 2323 21 13 05542980504" gibi önce alakasız sayılar sonra gerçek numara
  // olan metinlerde de numara bulunur, ama "1000000 1000 1000" gibi tek bir büyük
  // sayının İÇİNDEN yanlış eşleşme olmaz — çünkü her öbek kendi başına bir birim
  // sayılır, öbek içi kaymaya (kayan pencere) izin verilmez.
  const kelimeler = metin.split(/\s+/).filter(k => k.length > 0)
  for (let i = 0; i < kelimeler.length; i++) {
    if (!/^\d+$/.test(kelimeler[i])) continue
    let birlesik = ''
    for (let j = i; j < kelimeler.length && /^\d+$/.test(kelimeler[j]); j++) {
      birlesik += kelimeler[j]
      if (birlesik.length > 11) break
      if (birlesik.length === 10 || birlesik.length === 11) {
        if (birlesik[0] === '0' || birlesik[0] === '5') return true
      }
    }
  }
  return false
}

// Demo ilanlar — alici1@demo.com hesabına ait
const DEMO_TALEPLER = []

// Demo mesajlar — ilan bazlı, satıcılardan geliyor
const DEMO_MESAJLAR = []

export default function Panel() {
  const { user, cikisYap, yuklendi } = useAuth()
  const router = useRouter()
  const [aktifTab, setAktifTab] = useState('talepler')
  const [formOpen, setFormOpen] = useState(false)
  const [duzenlenecekIlan, setDuzenlenecekIlan] = useState(null)
  const [talepler, setTalepler] = useState(DEMO_TALEPLER)
  const [konusmalar, setKonusmalar] = useState([]) // Gerçek konuşmalar
  const [seciliKonusma, setSeciliKonusma] = useState(null)
  const [konusmaMesajlar, setKonusmaMesajlar] = useState([]) // Seçili konuşmanın mesajları
  const [yanitMetni, setYanitMetni] = useState('')
  const [yanitGonderiliyor, setYanitGonderiliyor] = useState(false)
  const [profil, setProfil] = useState({})

  const okunmamisSayi = konusmalar.reduce((t, k) => {
    const rolAlici = k.alici_email === user?.email
    return t + (rolAlici ? (k.okunmamis_alici||0) : (k.okunmamis_satici||0))
  }, 0)

  useEffect(() => {
    if (!yuklendi) return
    if (!user) { router.push('/giris'); return }
    setProfil({ ad: user.ad, soyad: user.soyad, email: user.email, telefon: user.telefon || '', sehir: user.sehir || '', iletisimTercihi: 'ikisi' })
    if (router.query.tab) setAktifTab(router.query.tab)
    if (user.email) {
      // İlanları yükle
      kullanicIlanlari(user.email).then(({ data }) => {
        if (data && data.length > 0) setTalepler(data.map(d => ({
          id: d.id,
          baslik: (d.sehir||'') + (d.ilce?' '+d.ilce:'') + ' — ' + (d.kategori||'') + ' arıyorum',
          kategori: d.kategori ? d.kategori.charAt(0).toUpperCase() + d.kategori.slice(1) : 'Diğer',
          tarih: new Date(d.created_at).toLocaleDateString('tr-TR'),
          durum: d.durum, goruntuleme: d.goruntuleme || 0, bitisTarihi: d.bitis_tarihi, suresiDoldu: d.bitis_tarihi ? new Date(d.bitis_tarihi) < new Date() : false,
          mesajSayisi: 0,
          bekleyenDegisiklik: !!d.bekleyen_degisiklik,
          ham: d,
          detay: [d.fiyat_min&&d.fiyat_max ? '₺'+Number(d.fiyat_min).toLocaleString('tr-TR')+' – ₺'+Number(d.fiyat_max).toLocaleString('tr-TR') : null, d.m2_min&&d.m2_max ? d.m2_min+'–'+d.m2_max+' m²' : null, d.oda, d.emlak_tip].filter(Boolean).join(' | ')
        })))
      })
      // Konuşmaları yükle
      konusmalariGetir(user.email).then(({ data }) => {
        if (data) setKonusmalar(data)
      })
    }
  }, [yuklendi, user, router.query.tab])

  if (!yuklendi) return <div style={{minHeight:'100vh',background:'var(--bg)'}} />
  if (!user) return <div style={{minHeight:'100vh',background:'var(--bg)'}} />

  function ilanSil(id) { setTalepler(p => p.filter(i => i.id !== id)) }
  async function ilanToggle(id) { const ilan = talepler.find(i => i.id === id); if (!ilan) return; const islem = ilan.durum === 'aktif' ? 'pasif' : 'aktif'; const r = await fetch('/api/ilan-uzat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ilanId: id, email: user.email, islem }) }).then(x => x.json()).catch(() => null); if (r && r.basarili) { setTalepler(p => p.map(i => i.id === id ? { ...i, durum: r.durum, bitisTarihi: r.bitisTarihi || i.bitisTarihi, suresiDoldu: r.durum === 'aktif' ? false : i.suresiDoldu } : i)) } else { alert((r && r.hata) || 'İşlem başarısız, tekrar deneyin') } }

  async function konusmaAc(k) {
    setSeciliKonusma(k)
    setYanitMetni('')
    // Mesajları yükle
    const { data } = await konusmaMesajlariGetir(k.id)
    setKonusmaMesajlar(data || [])
    // Okundu işaretle
    const rolAlici = k.alici_email === user.email
    await konusmaOkunduIsaretle(k.id, user.email, rolAlici)
    setKonusmalar(p => p.map(x => x.id === k.id
      ? {...x, okunmamis_alici: rolAlici ? 0 : x.okunmamis_alici, okunmamis_satici: !rolAlici ? 0 : x.okunmamis_satici}
      : x
    ))
  }

  async function mesajGonderKonusma() {
    if (!yanitMetni.trim() || !seciliKonusma || yanitGonderiliyor) return
    if (metinTelefonVarMi(yanitMetni)) {
      alert('📵 Telefon numarası paylaşamazsınız — iletişim bilgisi platform üzerinden güvenli şekilde sağlanır.')
      return
    }
    setYanitGonderiliyor(true)
    const rolAlici = seciliKonusma.alici_email === user.email
    const { data } = await konusmaMesajGonder({
      konusmaId: seciliKonusma.id,
      gonderenEmail: user.email,
      gonderenAd: `${user.ad||''} ${user.soyad||''}`.trim(),
      metin: yanitMetni,
      gonderenAliciMi: rolAlici,
    })
    if (data) {
      setKonusmaMesajlar(p => [...p, data])
      setKonusmalar(p => p.map(x => x.id === seciliKonusma.id
        ? {...x, son_mesaj: yanitMetni.slice(0,100), guncellendi_at: new Date().toISOString()}
        : x
      ))
      // Karsi tarafa push bildirim (hata olsa mesaj akisini engellemez)
      const aliciEmailBildirim = rolAlici ? seciliKonusma.satici_email : seciliKonusma.alici_email
      if (aliciEmailBildirim) {
        fetch('/api/bildirim-gonder', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: aliciEmailBildirim,
            baslik: `${(user.ad || '').trim() || 'Yeni'} size mesaj gönderdi`,
            govde: yanitMetni.slice(0, 100),
            tur: 'mesaj',
          }),
        }).catch(() => {})
      }
    }
    setYanitMetni('')
    setYanitGonderiliyor(false)
  }

  // Konuşmaları ilan bazlı grupla
  const konusmaGruplari = konusmalar.reduce((acc, k) => {
    const key = k.ilan_id || 'genel'
    if (!acc[key]) acc[key] = { ilanBaslik: k.ilan_baslik || 'Genel', ilanKategori: k.ilan_kategori, konusmalar: [] }
    acc[key].konusmalar.push(k)
    return acc
  }, {})

  return (
    <>
      <Head><title>Panelim — AlmakIstiyor.com</title></Head>
      <Navbar onIlanVer={() => setFormOpen(true)} />

      <div className={styles.wrap}>
        {/* SIDEBAR */}
        <aside className={styles.sidebar}>
          <div className={styles.userCard}>
            <div className={styles.avatar}>{(user.ad?.[0]||'')+(user.soyad?.[0]||'')}</div>
            <div style={{minWidth:0}}>
              <div className={styles.userName}>{user.ad} {user.soyad}</div>
              <div className={styles.userEmail}>{user.email}</div>
            </div>
          </div>

          <nav className={styles.nav}>
            {[
              { id:'talepler', icon:'📋', label:'Talep İlanlarım', badge: talepler.length },
              { id:'mesajlar', icon:'💬', label:'Mesajlarım', badge: okunmamisSayi||null },
              { id:'profil', icon:'👤', label:'Profilim' },
            ].map(m => (
              <button key={m.id}
                className={`${styles.navItem} ${aktifTab===m.id ? styles.navActive : ''}`}
                onClick={() => { setAktifTab(m.id); setSeciliKonusma(null) }}>
                <span className={styles.navIcon}>{m.icon}</span>
                <span>{m.label}</span>
                {m.badge ? <span className={styles.badge}>{m.badge}</span> : null}
              </button>
            ))}
          </nav>

          {user.paket && user.paket !== 'ucretsiz' ? (
            <div className={styles.proKart}>
              <div className={styles.proIcon}>✓</div>
              <div className={styles.proText}>
                <strong>{user.paket}</strong> üyeliğiniz aktif
                {user.paket_bitis && (
                  <><br />Bitiş: {new Date(user.paket_bitis).toLocaleDateString('tr-TR')}</>
                )}
              </div>
              {user.paket_bitis && (Math.ceil((new Date(user.paket_bitis) - new Date()) / (24*60*60*1000)) <= 5) && (
                <div style={{fontSize:12.5, color:'#B91C1C', fontWeight:600, marginTop:6}}>
                  ⚠️ Üyeliğiniz yakında sona eriyor
                </div>
              )}
              <a href="/pro" className={styles.proBtn}>Üyeliğimi Yönet →</a>
            </div>
          ) : (
            <div className={styles.proKart}>
              <div className={styles.proIcon}>🏢</div>
              <div className={styles.proText}>Emlakçı veya galericiyseniz alıcı ilanlarına erişin</div>
              <a href="/pro" className={styles.proBtn}>Profesyonel Erişim →</a>
            </div>
          )}

          {user.davet_kodu && (() => {
            const link = 'https://almakistiyor.com/?davet=' + user.davet_kodu
            const sayi = user.basarili_davet || 0
            const kalan = 3 - (sayi % 3)
            const mesaj = 'Ne almak istiyorsan yaz, satıcılar sana gelsin. Ücretsiz: ' + link
            return (
              <div className={styles.proKart}>
                <div className={styles.proIcon}>🎁</div>
                <div className={styles.proText}>
                  <strong>Arkadaşını davet et</strong><br />
                  Davet ettiğin 3 kişi ilk ilanını verip onaylanınca <strong>1 ay Pro</strong> senin.<br />
                  Başarılı davet: <strong>{sayi}</strong> · Pro'ya kalan: <strong>{kalan}</strong>
                </div>
                <div style={{fontSize:12, wordBreak:'break-all', margin:'8px 0', color:'rgba(255,255,255,0.85)'}}>{link}</div>
                <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
                  <button type="button" className={styles.proBtn}
                    style={{background:'none', border:'none', padding:0, cursor:'pointer', fontFamily:'inherit'}}
                    onClick={(e) => { const b = e.currentTarget; try { navigator.clipboard.writeText(link); b.textContent = 'Kopyalandı ✓'; setTimeout(() => { b.textContent = 'Linki kopyala' }, 2000) } catch (err) {} }}>Linki kopyala</button>
                  <a className={styles.proBtn} target="_blank" rel="noopener noreferrer"
                    href={'https://wa.me/?text=' + encodeURIComponent(mesaj)}>WhatsApp'ta paylaş</a>
                </div>
              </div>
            )
          })()}

          <button className={styles.cikisBtn} onClick={() => { cikisYap(); router.push('/') }}>← Çıkış Yap</button>
        </aside>

        {/* MAIN */}
        <main className={styles.main}>

          {/* TALEPLERİM */}
          {aktifTab === 'talepler' && (
            <div>
              <div className={styles.pageHeader}>
                <div>
                  <h1 className={styles.pageTitle}>Talep İlanlarım</h1>
                  <p className={styles.pageSub}>Yayınladığınız talepler</p>
                </div>
                <button className="btn-primary" onClick={() => setFormOpen(true)}>+ Yeni Talep</button>
              </div>
              {talepler.length === 0 ? (
                <div className={styles.bosKart}>
                  <div className={styles.bosIcon}>📋</div>
                  <h3>Henüz talep ilanınız yok</h3>
                  <p>Ne aradığınızı yazın, satıcılar sizi bulsun.</p>
                  <button className="btn-primary" onClick={() => setFormOpen(true)}>İlk talebinizi verin →</button>
                </div>
              ) : talepler.map(ilan => (
                <div key={ilan.id} className={styles.ilanKarti}>
                  <div className={styles.ilanUst}>
                    <div style={{flex:1}}>
                      <span className={styles.ilanKat}>{ilan.kategori}</span>
                      <h3 className={styles.ilanBaslik}>{ilan.baslik}</h3>
                      <p className={styles.ilanDetay}>{ilan.detay}</p>
                      <div className={styles.ilanMeta}>
                        <span>📅 {ilan.tarih}</span>
                        <span>👁️ {ilan.goruntuleme} satıcı baktı</span>
                        <span>💬 {ilan.mesajSayisi} mesaj</span>
                      </div>
                    </div>
                    <span className={`${styles.durumBadge} ${ilan.durum==='aktif'?styles.durumAktif:styles.durumPasif}`}>{ilan.durum}</span>
                  </div>
                  {ilan.bekleyenDegisiklik && <div style={{background:'#FFFBEB',border:'1px solid #FDE68A',color:'#92400E',borderRadius:8,padding:'10px 14px',fontSize:13,margin:'10px 0'}}>🔄 Düzenleme talebiniz onay bekliyor. Onaylanana kadar ilanınız mevcut haliyle yayında.</div>}
                  {ilan.suresiDoldu && ilan.durum !== 'aktif' && <div style={{background:'#FEF2F2',border:'1px solid #FECACA',color:'#B91C1C',borderRadius:8,padding:'10px 14px',fontSize:13,margin:'10px 0',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8}}><span>⚠️ 30 günlük ilan süreniz doldu. İsterseniz ücretsiz 30 gün daha aktif edebilirsiniz.</span><button onClick={() => ilanToggle(ilan.id)} style={{background:'#0D7A6B',color:'white',border:'none',borderRadius:7,padding:'8px 14px',fontSize:12.5,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>🔄 30 Gün Daha Yayınla</button></div>}<div className={styles.ilanAlt}>
                    <button className={styles.ilanBtn} onClick={() => { setAktifTab('mesajlar'); setFiltreIlan(String(ilan.id)) }}>
                      💬 Mesajları Gör ({ilan.mesajSayisi})
                    </button>
                    <button className={styles.ilanBtn} disabled={ilan.bekleyenDegisiklik}
                      title={ilan.bekleyenDegisiklik ? 'Bekleyen bir düzenlemeniz onaylanana kadar tekrar düzenleyemezsiniz' : ''}
                      style={ilan.bekleyenDegisiklik ? {opacity:.5,cursor:'not-allowed'} : undefined}
                      onClick={() => { if (!ilan.bekleyenDegisiklik) setDuzenlenecekIlan(ilan.ham) }}>
                      ✏️ Düzenle
                    </button>
                    <button className={styles.ilanBtn} onClick={() => ilanToggle(ilan.id)}>
                      {ilan.durum==='aktif'?'⏸ Pasife Al':'▶ Aktife Al'}
                    </button>
                    <button className={`${styles.ilanBtn} ${styles.ilanSilBtn}`} onClick={() => ilanSil(ilan.id)}>🗑 Sil</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* MESAJLARIM — Konuşma bazlı */}
          {aktifTab === 'mesajlar' && !seciliKonusma && (
            <div>
              <div className={styles.pageHeader}>
                <div>
                  <h1 className={styles.pageTitle}>Mesajlarım</h1>
                  <p className={styles.pageSub}>İlan bazlı özel konuşmalar</p>
                </div>
                {okunmamisSayi > 0 && <span className={styles.okunmamisBadge}>{okunmamisSayi} okunmamış</span>}
              </div>

              {konusmalar.length === 0 ? (
                <div className={styles.bosKart}>
                  <div className={styles.bosIcon}>💬</div>
                  <h3>Henüz mesajınız yok</h3>
                  <p>Talep ilanı verdiğinizde satıcılar size mesaj gönderebilir.</p>
                </div>
              ) : (
                <div>
                  {/* Konuşmaları ilan bazlı grupla — ilan başlığı en üstte */}
                  {Object.entries(konusmaGruplari).map(([ilanId, grup]) => (
                    <div key={ilanId} className={styles.konusmaGrup}>
                      <div className={styles.konusmaGrupBaslik}>
                        <span className={styles.ilanKat}>{grup.ilanKategori || 'Genel'}</span>
                        <span className={styles.konusmaGrupIlan}>📋 {grup.ilanBaslik || 'Talep ilanı'}</span>
                      </div>
                      {grup.konusmalar.map(k => {
                        const rolAlici = k.alici_email === user.email
                        const karsiTarafAd = rolAlici ? (k.satici_ad||'Satıcı') : (k.alici_ad||'Alıcı')
                        const karsiTarafFirma = rolAlici ? (k.satici_firma||'') : ''
                        const okunmamis = rolAlici ? (k.okunmamis_alici||0) : (k.okunmamis_satici||0)
                        return (
                          <div key={k.id}
                            className={`${styles.konusmaKarti} ${okunmamis > 0 ? styles.konusmaYeni : ''}`}
                            onClick={() => konusmaAc(k)}>
                            <div className={styles.mesajUst}>
                              <div className={styles.mesajAvatar}
                                style={{background: okunmamis > 0 ? 'var(--teal)' : 'var(--teal-light)', color: okunmamis > 0 ? 'white' : 'var(--teal)'}}>
                                {(karsiTarafAd[0]||'?').toUpperCase()}
                              </div>
                              <div className={styles.mesajInfo}>
                                <div className={styles.mesajGonderen}>
                                  {karsiTarafAd}
                                  {karsiTarafFirma && <span className={styles.mesajFirma}>{karsiTarafFirma}</span>}
                                  {okunmamis > 0 && <span className={styles.yeniBadge}>{okunmamis} yeni</span>}
                                </div>
                                {k.son_mesaj && <p className={styles.mesajOnizleme}>{k.son_mesaj.slice(0,80)}{k.son_mesaj.length>80?'…':''}</p>}
                              </div>
                              <div className={styles.mesajTarih}>
                                {new Date(k.guncellendi_at||k.created_at).toLocaleDateString('tr-TR')}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* KONUŞMA DETAYI */}
          {aktifTab === 'mesajlar' && seciliKonusma && (
            <div style={{display:'flex',flexDirection:'column',height:'calc(100vh - 130px)'}}>
              {/* Başlık */}
              <div className={styles.pageHeader} style={{flexShrink:0}}>
                <button className={styles.geriBtn} onClick={() => setSeciliKonusma(null)}>
                  ← Tüm mesajlar
                </button>
                <div style={{flex:1}}>
                  <div style={{fontWeight:600,fontSize:15,color:'var(--text)'}}>
                    {seciliKonusma.alici_email === user.email
                      ? (seciliKonusma.satici_ad||'Satıcı')
                      : (seciliKonusma.alici_ad||'Alıcı')}
                    {seciliKonusma.satici_firma && <span style={{fontSize:12,color:'var(--text-3)',marginLeft:8}}>{seciliKonusma.satici_firma}</span>}
                  </div>
                  <div className={styles.detayIlanTag} style={{marginBottom:0}}>
                    📋 {seciliKonusma.ilan_baslik || 'Talep ilanı'}
                  </div>
                </div>
              </div>

              {/* Mesaj balonları */}
              <div className={styles.konusma} style={{flex:1,maxHeight:'none'}}>
                {konusmaMesajlar.length === 0 && (
                  <div style={{textAlign:'center',color:'var(--text-3)',fontSize:13,padding:'24px 0'}}>
                    Henüz mesaj yok — ilk mesajı siz gönderin
                  </div>
                )}
                {konusmaMesajlar.map(m => {
                  const benden = m.gonderen_email === user.email
                  return (
                    <div key={m.id} className={benden ? styles.mesajBalonBen : styles.mesajBalon}>
                      <div className={benden ? styles.balonBen : styles.balonSatici}>{m.metin}</div>
                      <div className={styles.balonMeta} style={{textAlign:benden?'right':'left'}}>
                        {benden ? 'Siz' : (m.gonderen_ad||'Karşı taraf')} · {new Date(m.created_at).toLocaleString('tr-TR',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'})}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Mesaj gönder */}
              <div className={styles.yanitKutu} style={{flexShrink:0}}>
                <div style={{display:'flex',gap:10,alignItems:'flex-end'}}>
                  <textarea className="form-input" rows={3}
                    placeholder="Mesajınızı yazın..."
                    style={{resize:'none',lineHeight:1.6,flex:1}}
                    value={yanitMetni}
                    onChange={e => setYanitMetni(e.target.value)}
                    onKeyDown={e => { if(e.key==='Enter' && !e.shiftKey) { e.preventDefault(); mesajGonderKonusma() }}}
                  />
                  <button className="btn-primary"
                    style={{padding:'12px 20px',flexShrink:0}}
                    disabled={!yanitMetni.trim() || yanitGonderiliyor || metinTelefonVarMi(yanitMetni)}
                    onClick={mesajGonderKonusma}>
                    {yanitGonderiliyor ? '...' : 'Gönder →'}
                  </button>
                </div>
                {metinTelefonVarMi(yanitMetni) ? (
                  <p style={{fontSize:11,color:'#c0392b',marginTop:4,fontWeight:600}}>📵 Telefon numarası paylaşamazsınız — iletişim bilgisi platform üzerinden güvenli şekilde sağlanır.</p>
                ) : (
                  <p style={{fontSize:11,color:'var(--text-3)',marginTop:4}}>Enter ile gönder, Shift+Enter yeni satır</p>
                )}
              </div>
            </div>
          )}

          {/* PROFİLİM */}
          {aktifTab === 'profil' && (
            <div>
              <div className={styles.pageHeader}>
                <div><h1 className={styles.pageTitle}>Profilim</h1><p className={styles.pageSub}>Bilgilerinizi güncelleyin</p></div>
              </div>
              <div className={styles.profilForm}>
                <div className={styles.profilGrid}>
                  <div><label className="form-label">Ad</label><input className="form-input" value={profil.ad||''} onChange={e => setProfil(p=>({...p,ad:e.target.value}))} /></div>
                  <div><label className="form-label">Soyad</label><input className="form-input" value={profil.soyad||''} onChange={e => setProfil(p=>({...p,soyad:e.target.value}))} /></div>
                  <div><label className="form-label">E-posta</label><input className="form-input" value={profil.email||''} disabled style={{opacity:.6}} /></div>
                  <div><label className="form-label">Telefon</label><input className="form-input" value={profil.telefon||''} onChange={e => setProfil(p=>({...p,telefon:e.target.value}))} /></div>
                  <div style={{gridColumn:'1/-1'}}>
                    <label className="form-label">İletişim Tercihi</label>
                    <div className={styles.iletisimSecenekler}>
                      {[{v:'mesaj',l:'💬 Sadece Mesaj',a:'Telefon gizli'},{v:'telefon',l:'📞 Sadece Telefon',a:'Telefon görünür'},{v:'ikisi',l:'✉️ Her İkisi',a:'Mesaj + telefon'}].map(o => (
                        <button key={o.v} className={`${styles.iletisimOpt} ${profil.iletisimTercihi===o.v?styles.iletisimOptSel:''}`}
                          onClick={() => setProfil(p=>({...p,iletisimTercihi:o.v}))}>
                          <span style={{fontWeight:500}}>{o.l}</span>
                          <span style={{fontSize:11,color:'var(--text-3)'}}>{o.a}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className={styles.profilAlt}>
                  <button className="btn-primary" style={{padding:'10px 28px'}}>Kaydet</button>
                  <div className={styles.sifreDegistir}>
                    <h4>Şifre Değiştir</h4>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12,marginTop:10}}>
                      <div><label className="form-label">Mevcut</label><input className="form-input" type="password" placeholder="••••••" /></div>
                      <div><label className="form-label">Yeni</label><input className="form-input" type="password" placeholder="••••••" /></div>
                      <div><label className="form-label">Tekrar</label><input className="form-input" type="password" placeholder="••••••" /></div>
                    </div>
                    <button className="btn-ghost" style={{marginTop:10,padding:'8px 20px'}}>Güncelle</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <Footer />
      <IlanForm open={formOpen || !!duzenlenecekIlan} onClose={() => { setFormOpen(false); setDuzenlenecekIlan(null) }} user={user}
        duzenlenecekIlan={duzenlenecekIlan}
        onSubmit={d => {
          if (duzenlenecekIlan) {
            // Düzenleme onaya gönderildi: listede rozet göstermek için bekleyenDegisiklik işaretlenir,
            // asıl alanlar (eski hali) DEĞİŞTİRİLMEZ — admin onaylayana kadar mevcut ilan aynen kalır.
            setTalepler(p => p.map(i => i.id === duzenlenecekIlan.id ? { ...i, bekleyenDegisiklik: true } : i))
            return
          }
          const yeni = { id: Date.now(), baslik: `${d.sehir}${d.ilce?' '+d.ilce:''} — ${d.kategori}`, kategori: d.kategori, tarih: 'Az önce', durum: 'aktif', goruntuleme: 0, mesajSayisi: 0, detay: '' }
          setTalepler(p => [yeni, ...p])
        }}
      />
    </>
  )
}
