// db_yedek.js
// Kullanım: node db_yedek.js <hedef_klasor>
const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')

function envOku(dosyaYolu) {
  const icerik = fs.readFileSync(dosyaYolu, 'utf8')
  const sonuc = {}
  for (const satir of icerik.split('\n')) {
    const temiz = satir.trim()
    if (!temiz || temiz.startsWith('#')) continue
    const idx = temiz.indexOf('=')
    if (idx === -1) continue
    const anahtar = temiz.slice(0, idx).trim()
    let deger = temiz.slice(idx + 1).trim()
    if ((deger.startsWith('"') && deger.endsWith('"')) || (deger.startsWith("'") && deger.endsWith("'"))) {
      deger = deger.slice(1, -1)
    }
    sonuc[anahtar] = deger
  }
  return sonuc
}

const TABLOLAR = [
  'adminler', 'destek_talepleri', 'ilanlar', 'kategoriler',
  'konusma_mesajlari', 'konusmalar', 'kullanicilar', 'mesajlar',
  'odeme_istekleri', 'paketler', 'sikayetler', 'telefon_goruntulemeler',
  'uygulama_versiyon', 'yanitlar',
]

async function tablolariYedekle(supabase, hedefKlasor) {
  const veriKlasoru = path.join(hedefKlasor, 'veri')
  fs.mkdirSync(veriKlasoru, { recursive: true })
  const ozet = { tarih: new Date().toISOString(), tablolar: [] }

  console.log(`\n[1/3] ${TABLOLAR.length} tablonun VERİSİ yedekleniyor...`)
  for (const tablo of TABLOLAR) {
    try {
      let tumSatirlar = []
      let sayfa = 0
      const sayfaBoyutu = 1000
      while (true) {
        const { data, error } = await supabase
          .from(tablo).select('*')
          .range(sayfa * sayfaBoyutu, sayfa * sayfaBoyutu + sayfaBoyutu - 1)
        if (error) throw error
        tumSatirlar = tumSatirlar.concat(data)
        if (data.length < sayfaBoyutu) break
        sayfa++
      }
      fs.writeFileSync(path.join(veriKlasoru, `${tablo}.json`), JSON.stringify(tumSatirlar, null, 2), 'utf8')
      console.log(`  ✓ ${tablo}: ${tumSatirlar.length} satır`)
      ozet.tablolar.push({ tablo, satirSayisi: tumSatirlar.length })
    } catch (hata) {
      console.error(`  ✗ ${tablo} yedeklenemedi:`, hata.message)
      ozet.tablolar.push({ tablo, hata: hata.message })
    }
  }
  fs.writeFileSync(path.join(veriKlasoru, '_ozet.json'), JSON.stringify(ozet, null, 2), 'utf8')
}

async function semayiYedekle(supabase, hedefKlasor) {
  console.log('\n[2/3] Tablo ŞEMASI (kolon yapıları) yedekleniyor...')
  try {
    const { data, error } = await supabase.rpc('yedek_sema_bilgisi')
    if (error) throw error
    fs.writeFileSync(path.join(hedefKlasor, 'sema.json'), JSON.stringify(data, null, 2), 'utf8')
    console.log('  ✓ Şema bilgisi kaydedildi (sema.json)')
  } catch (hata) {
    console.error('  ✗ Şema yedeklenemedi (fonksiyon eksik olabilir):', hata.message)
    fs.writeFileSync(
      path.join(hedefKlasor, 'sema_HATA.txt'),
      'Şema otomatik yedeklenemedi. Supabase SQL Editor\'de yedek_sema_bilgisi fonksiyonunun ' +
      'oluşturulduğundan emin olun (kurulum talimatı için Claude sohbetine bakın).\n\nHata: ' + hata.message,
      'utf8'
    )
  }
}

async function storageYedekle(supabase, hedefKlasor) {
  console.log('\n[3/3] Supabase Storage dosyaları yedekleniyor...')
  const storageKlasoru = path.join(hedefKlasor, 'storage')
  try {
    const { data: bucketlar, error: bucketErr } = await supabase.storage.listBuckets()
    if (bucketErr) throw bucketErr
    if (!bucketlar || bucketlar.length === 0) {
      console.log('  (Hiç storage bucket bulunamadı, atlanıyor)')
      return
    }
    for (const bucket of bucketlar) {
      console.log(`  Bucket: ${bucket.name}`)
      const bucketKlasoru = path.join(storageKlasoru, bucket.name)
      fs.mkdirSync(bucketKlasoru, { recursive: true })
      await klasoruIndir(supabase, bucket.name, '', bucketKlasoru)
    }
  } catch (hata) {
    console.error('  ✗ Storage yedeklenemedi:', hata.message)
  }
}

async function klasoruIndir(supabase, bucketAdi, uzakYol, yerelKlasor) {
  const { data: girdiler, error } = await supabase.storage.from(bucketAdi).list(uzakYol, { limit: 1000 })
  if (error) { console.error(`    ✗ ${uzakYol || '/'} listelenemedi:`, error.message); return }
  for (const girdi of girdiler || []) {
    const tamUzakYol = uzakYol ? `${uzakYol}/${girdi.name}` : girdi.name
    if (girdi.id === null) {
      const altKlasor = path.join(yerelKlasor, girdi.name)
      fs.mkdirSync(altKlasor, { recursive: true })
      await klasoruIndir(supabase, bucketAdi, tamUzakYol, altKlasor)
    } else {
      try {
        const { data: dosyaVerisi, error: indirHata } = await supabase.storage.from(bucketAdi).download(tamUzakYol)
        if (indirHata) throw indirHata
        const buffer = Buffer.from(await dosyaVerisi.arrayBuffer())
        fs.writeFileSync(path.join(yerelKlasor, girdi.name), buffer)
      } catch (dosyaHata) {
        console.error(`    ✗ ${tamUzakYol} indirilemedi:`, dosyaHata.message)
      }
    }
  }
}

async function main() {
  const hedefKlasor = process.argv[2]
  if (!hedefKlasor) { console.error('Hata: hedef klasor belirtilmedi.'); process.exit(1) }
  if (!fs.existsSync(hedefKlasor)) fs.mkdirSync(hedefKlasor, { recursive: true })

  const env = envOku(path.join(__dirname, '.env.local'))
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) { console.error('Hata: NEXT_PUBLIC_SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY bulunamadi'); process.exit(1) }

  const supabase = createClient(url, key)

  await tablolariYedekle(supabase, hedefKlasor)
  await semayiYedekle(supabase, hedefKlasor)
  await storageYedekle(supabase, hedefKlasor)

  console.log('\nVeritabani + storage yedegi tamamlandi:', hedefKlasor)
}

main().catch(err => { console.error('Genel hata:', err); process.exit(1) })
