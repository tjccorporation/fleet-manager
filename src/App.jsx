import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './supabaseClient'; // ตรวจสอบ path ให้ถูก

// Import Pages
// ✅ ถูกต้อง
import Sidebar from "./components/Sidebar";
import Dashboard from './pages/Dashboard';
import Schedule from './pages/Schedule';
import Drivers from './pages/Drivers';
import Vehicles from './pages/Vehicles';
import LiveMap from './pages/LiveMap';
import DriverTracker from './pages/DriverTracker';
import Login from './pages/Login'; // <--- Import หน้า Login

const App = () => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. เช็ค Session ปัจจุบันตอนโหลดแอป
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // 2. ฟังการเปลี่ยนแปลง (เช่น ตอนกด Login หรือ Logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div style={{height:'100vh', display:'flex', alignItems:'center', justifyContent:'center'}}>Loading...</div>;
  }

  return (
    <Router>
      <div className="app-container">
        {/* ถ้ามี Session (Login แล้ว) ให้โชว์ Sidebar */}
        {session && <Sidebar />} 

        <div className="main-content" style={!session ? {marginLeft: 0, padding: 0} : {}}>
          <Routes>
            {/* --- เส้นทาง Public (ไม่ต้อง Login ก็เข้าได้) --- */}
            <Route 
              path="/login" 
              element={!session ? <Login /> : <Navigate to="/" />} 
            />
            
            {/* --- เส้นทาง Private (ต้อง Login เท่านั้น) --- */}
            <Route path="/" element={session ? <Dashboard /> : <Navigate to="/login" />} />
            <Route path="/schedule" element={session ? <Schedule /> : <Navigate to="/login" />} />
            <Route path="/drivers" element={session ? <Drivers /> : <Navigate to="/login" />} />
            <Route path="/vehicles" element={session ? <Vehicles /> : <Navigate to="/login" />} />
            <Route path="/live-map" element={session ? <LiveMap /> : <Navigate to="/login" />} />
            
            {/* หน้าคนขับส่ง GPS อาจจะอนุโลมให้ไม่ต้อง Login หรือทำ Login แยก (ในที่นี้บังคับ Login ก่อน) */}
            <Route path="/driver-tracker" element={session ? <DriverTracker /> : <Navigate to="/login" />} />

            {/* ถ้าพิมพ์มั่ว ให้ดีดไปหน้าแรก */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
};

export default App;