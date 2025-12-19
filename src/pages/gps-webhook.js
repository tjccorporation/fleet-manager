// src/pages/api/gps-webhook.js
import { createClient } from '@supabase/supabase-js';

// Setup Supabase (ใช้ Service Role Key เพื่อให้เขียนข้อมูลได้โดยไม่ต้อง Login)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY // ⚠️ สำคัญ: ต้องใช้ Service Key หาได้ใน Supabase Setting > API
);

export default async function handler(req, res) {
  if (req.method === 'POST') {
    try {
      const data = req.body;
      
      // Traccar จะส่งข้อมูลมาประมาณนี้: { device: { uniqueId: "12345..." }, position: { latitude: 13.7, longitude: 100.5, ... } }
      
      const imei = data.device.uniqueId;
      const { latitude, longitude, speed, course } = data.position; // course คือทิศทางหัวรถ

      if (!imei || !latitude || !longitude) {
        return res.status(400).json({ error: 'Missing data' });
      }

      console.log(`📡 รับพิกัดจาก IMEI: ${imei} -> ${latitude}, ${longitude}`);

      // อัปเดตลง Supabase โดยอ้างอิงจาก IMEI
      const { error } = await supabase
        .from('vehicles')
        .update({
          lat: latitude,
          lng: longitude,
          // angle: course, // (ถ้าคุณเพิ่มคอลัมน์ทิศทาง)
          // speed: speed,  // (ถ้าคุณเพิ่มคอลัมน์ความเร็ว)
          last_gps_update: new Date().toISOString()
        })
        .eq('imei', imei); // ค้นหาด้วย IMEI

      if (error) throw error;

      return res.status(200).json({ status: 'success' });

    } catch (error) {
      console.error('Error updating GPS:', error);
      return res.status(500).json({ error: error.message });
    }
  } else {
    res.setHeader('Allow', ['POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}