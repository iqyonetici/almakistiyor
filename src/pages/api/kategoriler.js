// src/pages/api/kategoriler.js — aktif kategoriler, Vercel CDN'de onbellekli
// Ziyaretci sayisi ne olursa olsun Supabase'e 6 saatte bir gider (egress tasarrufu)
import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) { res.setHeader('Cache-Control', 'no-store'); return res.status(500).json({ error: 'Supabase ayari yok' }) }
  const supabase = createClient(url, key)
  const boyut = 1000
  let tum = []
  let sayfa = 0
  while (true) {
    const { data, error } = await supabase
      .from('kategoriler')
      .select('*')
      .eq('aktif', true)
      .order('sira', { ascending: true })
      .order('label', { ascending: true })
      .range(sayfa * boyut, sayfa * boyut + boyut - 1)
    if (error) { res.setHeader('Cache-Control', 'no-store'); return res.status(500).json({ error: error.message }) }
    if (!data || data.length === 0) break
    tum = tum.concat(data)
    if (data.length < boyut) break
    sayfa++
  }
  if (!tum.length) { res.setHeader('Cache-Control', 'no-store'); return res.status(500).json({ error: 'Bos liste' }) }
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=604800')
  return res.status(200).json(tum)
}
