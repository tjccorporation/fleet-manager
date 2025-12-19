import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster'; // ตัวรวมกลุ่ม
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './LiveMap.css'; // เราจะเขียน CSS ในนี้

const LiveMap = () => {
  const [vehicles, setVehicles] = useState([]);

  useEffect(() => {
    fetchVehicles();
    
    // Subscribe Realtime
    const subscription = supabase
      .channel('public:vehicles')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'vehicles' }, (payload) => {
        setVehicles(prev => prev.map(v => v.id === payload.new.id ? payload.new : v));
      })
      .subscribe();

    return () => { supabase.removeChannel(subscription); };
  }, []);

  const fetchVehicles = async () => {
    const { data } = await supabase.from('vehicles').select('*').not('lat', 'is', null);
    setVehicles(data || []);
  };

  // --- ฟังก์ชันสร้างไอคอนรถ (Custom Icon) ---
  const createCarIcon = (plateNumber) => {
    return L.divIcon({
      className: 'custom-vehicle-marker',
      html: `
        <div class="marker-container">
           <div class="plate-label">${plateNumber}</div>
           <div class="car-circle">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-car-front"><path d="m21 8-2 2H15"/><path d="M10 10H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-4"/><path d="M16 10h.01"/><path d="M8 10h.01"/><path d="M3 6h18"/><path d="M6 6v4"/><path d="M18 6v4"/></svg>
           </div>
           <div class="marker-arrow"></div>
        </div>
      `,
      iconSize: [40, 40], // ขนาดพื้นที่
      iconAnchor: [20, 40], // จุดชี้ (กลาง, ล่าง)
    });
  };

  // --- ฟังก์ชันสร้างไอคอนกลุ่ม (Cluster Icon) ---
  const createClusterCustomIcon = function (cluster) {
    return L.divIcon({
      html: `<div class="cluster-circle"><span>${cluster.getChildCount()}</span></div>`,
      className: 'custom-cluster-icon',
      iconSize: L.point(40, 40, true),
    });
  };

  return (
    <div style={{height: '100vh', display: 'flex', flexDirection: 'column'}}>
      <div className="map-header">
        <h1>🗺️ ติดตามรถ (Fleet Tracking)</h1>
        <div className="online-badge">
           <span className="dot"></span> ออนไลน์: {vehicles.length} คัน
        </div>
      </div>
      
      <div style={{flex: 1}}>
        <MapContainer center={[13.7563, 100.5018]} zoom={6} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            // ใช้แผนที่หน้าตาคล้าย Google Maps (OSM Bright) หรือแบบเดิมก็ได้
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; OpenStreetMap contributors'
          />
          
          {/* ใช้ MarkerClusterGroup คลุม Marker ไว้ */}
          <MarkerClusterGroup
            chunkedLoading
            iconCreateFunction={createClusterCustomIcon} // ใช้ไอคอนกลุ่มที่เราแต่งเอง
          >
            {vehicles.map(v => (
              <Marker 
                key={v.id} 
                position={[v.lat, v.lng]} 
                icon={createCarIcon(v.plate_number)} // ใส่ทะเบียนรถเข้าไปในไอคอน
              >
                <Popup>
                  <strong>{v.plate_number}</strong><br/>
                  {v.type}<br/>
                  อัปเดต: {new Date(v.last_gps_update).toLocaleTimeString()}
                </Popup>
              </Marker>
            ))}
          </MarkerClusterGroup>

        </MapContainer>
      </div>
    </div>
  );
};

export default LiveMap;