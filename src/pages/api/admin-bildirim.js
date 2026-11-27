// src/pages/api/admin-bildirim.js
import { adminYeniIlanMaili } from '../../lib/mail'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ hata: 'Method not allowed' })
  }
  try {
    const { ilanBaslik, kategori, sehir, ilanId } = req.body
    await adminYeniIlanMaili(ilanBaslik, kategori, sehir, ilanId)
    return res.status(200).json({ basarili: true })
  } catch (err) {
    console.error('Admin bildirim hatasi:', err)
    return res.status(500).json({ hata: err.message })
  }
}