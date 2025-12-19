import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { MapPin, Navigation, StopCircle } from 'lucide-react';

const DriverTracker = () => {
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [isTracking, setIsTracking] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [watchId, setWatchId] = useState(null);

  useEffect(() => {
    // ดึงรายชื่อรถมาให้เลือก
    const fetchVehicles = async () => {
      const { data } = await supabase.from('vehicles').select('*').order('plate_number');
      setVehicles(data || []);
    };
    fetchVehicles();
  }, []);

  const startTracking = () => {
    if (!selectedVehicleId) return alert('กรุณาเลือกรถก่อน');
    if (!navigator.geolocation) return alert('Browser ไม่รองรับ GPS');

    setIsTracking(true);
    setStatusMsg('กำลังค้นหาพิกัด...');

    // ใช้ watchPosition เพื่อติดตามการเคลื่อนที่
    const id = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setStatusMsg(`ส่งพิกัดล่าสุด: ${new Date().toLocaleTimeString()}`);

        // อัปเดตลง Supabase
        await supabase.from('vehicles').update({
          lat: latitude,
          lng: longitude,
          last_gps_update: new Date().toISOString()
        }).eq('id', selectedVehicleId);
      },
      (error) => {
        console.error(error);
        setStatusMsg('เกิดข้อผิดพลาดในการรับสัญญาณ GPS');
        setIsTracking(false);
      },
      {
        enableHighAccuracy: true, // ขอความแม่นยำสูง
        timeout: 5000,
        maximumAge: 0
      }
    );

    setWatchId(id);
  };

  const stopTracking = () => {
    if (watchId) navigator.geolocation.clearWatch(watchId);
    setIsTracking(false);
    setStatusMsg('หยุดการติดตามแล้ว');
  };

  return (
    <div style={{padding: '20px', maxWidth: '400px', margin: '0 auto', textAlign: 'center'}}>
      <h2>📡 ส่งพิกัด GPS</h2>
      <div className="card-style" style={{padding: '30px', marginTop: '20px'}}>
        
        {!isTracking ? (
          <>
            <div style={{marginBottom: '20px'}}>
              <label style={{display: 'block', marginBottom: '10px'}}>เลือกรถที่ขับ:</label>
              <select 
                value={selectedVehicleId} 
                onChange={e => setSelectedVehicleId(e.target.value)}
                style={{width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd'}}
              >
                <option value="">-- เลือกรถ --</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>{v.plate_number} ({v.type})</option>
                ))}
              </select>
            </div>
            <button 
              onClick={startTracking}
              style={{background: '#2563eb', color: 'white', padding: '15px 30px', borderRadius: '50px', border: 'none', fontSize: '1.2em', display: 'flex', alignItems: 'center', gap: '10px', margin: '0 auto', cursor: 'pointer'}}
            >
              <Navigation /> เริ่มส่งพิกัด
            </button>
          </>
        ) : (
          <div>
            <div style={{marginBottom: '20px', color: '#16a34a', animation: 'pulse 2s infinite'}}>
              <MapPin size={64} style={{margin: '0 auto'}}/>
              <h3>กำลังทำงาน...</h3>
            </div>
            <p>{statusMsg}</p>
            <button 
              onClick={stopTracking}
              style={{background: '#ef4444', color: 'white', padding: '10px 20px', borderRadius: '8px', border: 'none', marginTop: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', margin: '20px auto'}}
            >
              <StopCircle /> หยุดส่งพิกัด
            </button>
          </div>
        )}
      </div>
      <style>{`
        @keyframes pulse { 0% { opacity: 1; transform: scale(1); } 50% { opacity: 0.7; transform: scale(1.1); } 100% { opacity: 1; transform: scale(1); } }
      `}</style>
    </div>
  );
};

export default DriverTracker;