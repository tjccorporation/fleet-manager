import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Truck, Plus, Settings, X, Pencil, Trash2, Building2, Handshake, Phone, Hash, DollarSign } from 'lucide-react';
import './Vehicles.css';

const Vehicles = () => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  const [formData, setFormData] = useState({ 
    id: null, 
    plate_number: '', 
    type: '4 ล้อ', 
    status: 'available', 
    category: 'company', 
    phone: '', 
    fleet_number: '', 
    daily_rate: '' 
  });

  useEffect(() => { fetchVehicles(); }, []);

  const fetchVehicles = async () => {
    try {
      const { data, error } = await supabase.from('vehicles').select('*');
      if (error) throw error;
      
      const sortedData = (data || []).sort((a, b) => {
        if (a.category === 'company' && b.category === 'company') {
           const numA = parseInt(a.fleet_number) || 99999;
           const numB = parseInt(b.fleet_number) || 99999;
           if (numA !== numB) return numA - numB;
        }
        return (a.plate_number || '').localeCompare(b.plate_number || '');
      });
      setVehicles(sortedData);
    } catch (error) { console.error(error); } 
    finally { setLoading(false); }
  };

  const openAddModal = () => { 
    setIsEditing(false); 
    setFormData({ 
      id: null, 
      plate_number: '', 
      type: '4 ล้อ', 
      status: 'available', 
      category: 'company', 
      phone: '', 
      fleet_number: '', 
      daily_rate: '' 
    }); 
    setShowModal(true); 
  };
  
  const openEditModal = (vehicle) => { 
    setIsEditing(true); 
    setFormData({ 
      ...vehicle, 
      category: vehicle.category || 'company', 
      phone: vehicle.phone || '', 
      fleet_number: vehicle.fleet_number || '',
      daily_rate: vehicle.daily_rate || ''
    }); 
    setShowModal(true); 
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();
    try {
      let finalPlate = formData.plate_number;
      if (formData.category === 'partner' && !finalPlate.trim()) {
         finalPlate = `รถร่วม (ไม่ระบุทะเบียน)`;
      }

      const payload = { 
        plate_number: finalPlate, 
        type: formData.type, 
        category: formData.category, 
        phone: formData.phone,
        fleet_number: formData.fleet_number,
        daily_rate: formData.daily_rate
      };
      
      if (isEditing) { 
        await supabase.from('vehicles').update(payload).eq('id', formData.id); 
      } else { 
        await supabase.from('vehicles').insert([{ ...payload, status: 'available' }]); 
      }
      
      setShowModal(false); 
      fetchVehicles();
    } catch (error) { alert(error.message); }
  };

  const handleDeleteVehicle = async (id) => { 
    if(window.confirm('ยืนยันลบรถใหม่ต่อไป?')) { 
      await supabase.from('vehicles').delete().eq('id', id); 
      fetchVehicles(); 
    } 
  };

  const toggleStatus = async (vehicle) => { 
    const s = vehicle.status === 'maintenance' ? 'available' : 'maintenance'; 
    await supabase.from('vehicles').update({status: s}).eq('id', vehicle.id); 
    fetchVehicles(); 
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'available': return '✓ พร้อมใช้';
      case 'busy': return '🔄 วิ่งงาน';
      case 'maintenance': return '🔧 ซ่อมบำรุง';
      default: return status;
    }
  };

  return (
    <div className="vehicles-page">
      <div className="page-header">
        <div className="header-title">
          <h1>🚛 ข้อมูลยานพาหนะ</h1>
          <p className="header-subtitle">จัดการข้อมูลรถบรรทุกและรถร่วม</p>
        </div>
        <button className="add-btn" onClick={openAddModal}>
          <Plus size={18} /> เพิ่มรถใหม่
        </button>
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>กำลังโหลดข้อมูล...</p>
        </div>
      ) : (
        <div className="vehicles-grid">
          {vehicles.length > 0 ? vehicles.map(vehicle => (
            <div key={vehicle.id} className={`vehicle-card status-${vehicle.status}`}>
              <div className="vehicle-actions">
                <button 
                  className={`icon-btn maintenance ${vehicle.status === 'maintenance' ? 'active' : ''}`}
                  onClick={() => toggleStatus(vehicle)}
                  title={vehicle.status === 'maintenance' ? 'เปลี่ยนเป็นพร้อมใช้' : 'เปลี่ยนเป็นซ่อมบำรุง'}
                >
                  <Settings size={16}/>
                </button>
                <button 
                  className="icon-btn edit" 
                  onClick={() => openEditModal(vehicle)}
                  title="แก้ไข"
                >
                  <Pencil size={16}/>
                </button>
                <button 
                  className="icon-btn delete" 
                  onClick={() => handleDeleteVehicle(vehicle.id)}
                  title="ลบ"
                >
                  <Trash2 size={16}/>
                </button>
              </div>

              <div className="card-icon">
                {vehicle.fleet_number ? (
                  <span className="fleet-num-big">{vehicle.fleet_number}</span>
                ) : (
                  <Truck size={32} />
                )}
              </div>

              <div className="card-info">
                <div className={`category-badge badge-${vehicle.category || 'company'}`}>
                  {vehicle.category === 'partner' ? (
                    <><Handshake size={14}/> รถร่วม</>
                  ) : (
                    <><Building2 size={14}/> รถบริษัท</>
                  )}
                </div>

                <h3 className="vehicle-title">
                  {vehicle.fleet_number && (
                    <span className="fleet-prefix">เบอร์ {vehicle.fleet_number}</span>
                  )}
                  {vehicle.plate_number}
                </h3>

                <p className="vehicle-type">
                  <Truck size={12} /> {vehicle.type}
                </p>
                
                {vehicle.category === 'partner' && vehicle.daily_rate && (
                  <div className="daily-rate-badge">
                    <DollarSign size={12}/> ค่าจ้างวันละ {vehicle.daily_rate} บาท
                  </div>
                )}

                {vehicle.phone && (
                  <div className="vehicle-phone">
                    <Phone size={12}/> {vehicle.phone}
                  </div>
                )}

                <div className={`status-badge status-${vehicle.status}`}>
                  {getStatusLabel(vehicle.status)}
                </div>
              </div>
            </div>
          )) : (
            <div className="empty-state">
              <Truck size={48} />
              <p>ไม่มีข้อมูลรถยนต์</p>
              <button className="add-btn" onClick={openAddModal}>
                <Plus size={16} /> เพิ่มรถคันแรก
              </button>
            </div>
          )}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{isEditing ? '✏️ แก้ไข' : '➕ เพิ่ม'}รถ</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X size={20}/>
              </button>
            </div>

            <form onSubmit={handleSaveVehicle} className="modal-body">
              <div className="form-group">
                <label className="form-label">ประเภท</label>
                <div className="radio-group">
                  <label className={`radio-option ${formData.category === 'company' ? 'selected' : ''}`}>
                    <input 
                      type="radio" 
                      name="cat" 
                      value="company" 
                      checked={formData.category === 'company'} 
                      onChange={e => setFormData({...formData, category: 'company'})}
                    />
                    🏢 รถบริษัท
                  </label>
                  <label className={`radio-option ${formData.category === 'partner' ? 'selected' : ''}`}>
                    <input 
                      type="radio" 
                      name="cat" 
                      value="partner" 
                      checked={formData.category === 'partner'} 
                      onChange={e => setFormData({...formData, category: 'partner'})}
                    />
                    🤝 รถร่วม
                  </label>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group fleet-group">
                  <label className="form-label">เบอร์รถ (Fleet No.)</label>
                  <input 
                    type="text" 
                    className="form-input"
                    placeholder="01" 
                    value={formData.fleet_number} 
                    onChange={e => setFormData({...formData, fleet_number: e.target.value})} 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    {formData.category === 'partner' ? 'ชื่อรถ / ทะเบียน' : 'ทะเบียนรถ'}
                  </label>
                  <input 
                    type="text" 
                    className="form-input"
                    placeholder={formData.category === 'partner' ? 'เช่น รถลุงแดง' : '70-9999'}
                    required={formData.category === 'company'}
                    value={formData.plate_number} 
                    onChange={e => setFormData({...formData, plate_number: e.target.value})} 
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">ประเภทรถ</label>
                <select 
                  className="form-input"
                  value={formData.type} 
                  onChange={e => setFormData({...formData, type: e.target.value})}
                >
                  <option value="4 ล้อ">🚗 4 ล้อ</option>
                  <option value="6 ล้อ">🚛 6 ล้อ</option>
                  <option value="10 ล้อ">🚚 10 ล้อ</option>
                  <option value="หัวลาก">🚐 หัวลาก</option>
                </select>
              </div>

              {formData.category === 'partner' && (
                <div className="form-group daily-rate-group">
                  <label className="form-label">💰 เรตค่าจ้างรายวัน (มาตรฐาน)</label>
                  <input 
                    type="text" 
                    className="form-input"
                    placeholder="เช่น 2500" 
                    value={formData.daily_rate} 
                    onChange={e => setFormData({...formData, daily_rate: e.target.value})} 
                  />
                  <small className="form-hint">ค่านี้จะถูกดึงไปใส่ในใบงานให้อัตโนมัติ</small>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">เบอร์โทร (ไม่บังคับ)</label>
                <input 
                  type="tel" 
                  className="form-input"
                  placeholder="0812345678"
                  value={formData.phone} 
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                />
              </div>

              <button type="submit" className="submit-btn">
                {isEditing ? '💾 บันทึกการเปลี่ยนแปลง' : '✓ เพิ่มรถ'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Vehicles;