// IlanForm.js içine eklenecek yardımcı fonksiyon.
// Kullanım: handleSubmit() içinde API çağrısından ÖNCE çağır.
//
// const hata = saçmaMetinKontrol(baslikVeyaAciklama);
// if (hata) { alert(hata); return; }

function saçmaMetinKontrol(metin) {
  if (!metin || typeof metin !== 'string') return 'Lütfen bir açıklama girin.';

  const temiz = metin.trim();

  // 1) Minimum uzunluk
  if (temiz.length < 10) {
    return 'Açıklama çok kısa. Lütfen ne aradığınızı en az birkaç kelimeyle anlatın.';
  }

  // 2) Aynı karakterin art arda çok tekrarı (ör: "asdasdasd", "aaaaaa")
  if (/(.)\1{4,}/.test(temiz)) {
    return 'Açıklamanız anlamsız karakter tekrarı içeriyor gibi görünüyor. Lütfen gerçek bir açıklama yazın.';
  }

  // 3) Kısa tekrarlayan desen (ör: "asdasdasdasd", "sfdsdfsfdsdf")
  if (/(.{2,4})\1{3,}/.test(temiz.replace(/\s/g, ''))) {
    return 'Açıklamanız anlamsız bir desen tekrarı içeriyor gibi görünüyor. Lütfen gerçek bir açıklama yazın.';
  }

  // 4) Klavye rastgeleliği / anlamlı kelime yokluğu
  //    Türkçe'de her kelimede en az bir sesli harf beklenir.
  const kelimeler = temiz.split(/\s+/).filter(k => k.length > 0);
  const unluler = /[aeıioöuüAEIİOÖUÜ]/;
  const anlamsizKelimeler = kelimeler.filter(k => k.length >= 3 && !unluler.test(k));
  if (kelimeler.length > 0 && anlamsizKelimeler.length / kelimeler.length > 0.4) {
    return 'Açıklamanız anlamlı kelimeler içermiyor gibi görünüyor. Lütfen ne aradığınızı net bir şekilde yazın.';
  }

  // 5) Çok fazla benzersiz olmayan karakter çeşitliliği (tek tip klavye basma)
  const benzersizKarakter = new Set(temiz.toLowerCase().replace(/\s/g, '')).size;
  if (temiz.replace(/\s/g, '').length >= 8 && benzersizKarakter <= 3) {
    return 'Açıklamanız anlamsız görünüyor. Lütfen gerçek bir açıklama yazın.';
  }

  // 6) En az 2 farklı kelime olmalı (tek kelime + tekrar değil)
  const benzersizKelimeler = new Set(kelimeler.map(k => k.toLowerCase()));
  if (kelimeler.length >= 3 && benzersizKelimeler.size === 1) {
    return 'Açıklamanız aynı kelimenin tekrarından oluşuyor. Lütfen ne aradığınızı anlatın.';
  }

  return null; // Sorun yok
}

export default saçmaMetinKontrol;
