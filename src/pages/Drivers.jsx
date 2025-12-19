import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { User, Phone, ArrowLeft, Plus, X, Pencil, Trash2, History, Building2, Handshake, Users, Coins, MapPin, Truck } from 'lucide-react'; 
import './Drivers.css';

const Drivers = () => {
  const [drivers, setDrivers] = useState([]); 
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [driverJobs, setDriverJobs] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  const [formData, setFormData] = useState({ id: null, name: '', phone: '', photo_url: '', category: 'company' });
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => { fetchDrivers(); }, []);

  const fetchDrivers = async () => {
    const { data } = await supabase.from('drivers').select('*').order('id', { ascending: true });
    setDrivers(data || []);
  };

  const findDriverName = (id) => {
    if (!id) return '-';
    const d = drivers.find(drv => drv.id == id); 
    return d ? d.name : 'ไม่ระบุชื่อ';
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('th-TH', {
      day: '2-digit', 
      month: '2-digit', 
      year: '2-digit'
    });
  };

  const openAddModal = () => { 
    setIsEditing(false); 
    setFormData({ id: null, name: '', phone: '', photo_url: '', category: 'company' }); 
    setShowModal(true); 
  };
  
  const openEditModal = (e, driver) => { 
    e.stopPropagation(); 
    setIsEditing(true); 
    setFormData({ ...driver, category: driver.category || 'company' }); 
    setShowModal(true); 
  };

  const handleSaveDriver = async (e) => {
    e.preventDefault();
    const payload = { 
      name: formData.name, 
      phone: formData.phone, 
      photo_url: formData.photo_url,
      category: formData.category
    };
    
    if (isEditing) { await supabase.from('drivers').update(payload).eq('id', formData.id); } 
    else { await supabase.from('drivers').insert([payload]); }
    
    setShowModal(false); fetchDrivers();
  };

  const handleDeleteDriver = async (e, id) => {
    e.stopPropagation();
    if (window.confirm('ยืนยันลบ?')) {
       try { await supabase.from('drivers').delete().eq('id', id); fetchDrivers(); } 
       catch (e) { alert('ลบไม่ได้เนื่องจากมีงานค้างอยู่'); }
    }
  };

  const handleSelectDriver = async (driver) => {
    setSelectedDriver(driver);
    try {
        const { data, error } = await supabase
          .from('jobs')
          .select('*, vehicles(plate_number)')
          .or(`driver_id.eq.${driver.id},assistant_id.eq.${driver.id}`)
          .order('start_time', { ascending: false });

        if (error) throw error;
        setDriverJobs(data || []);
    } catch (err) {
        console.error(err);
    }
  };

  const getStats = () => {
     const total = driverJobs.length;
     const completed = driverJobs.filter(j => j.status === 'completed').length;
     return { total, completed, rate: total === 0 ? 0 : Math.round((completed / total) * 100) };
  };
  const stats = selectedDriver ? getStats() : {};

  const filteredDrivers = drivers.filter(d => {
    if (activeTab === 'all') return true;
    return (d.category || 'company') === activeTab;
  });

  return (
    <div className="drivers-page">
      {!selectedDriver ? (
        <>
          <div className="page-header">
            <div className="header-content">
              <h1>👥 รายชื่อคนขับรถ</h1>
              <p className="header-subtitle">จัดการข้อมูลคนขับและพนักงานช่วยเหลือ</p>
            </div>
            <button className="add-btn" onClick={openAddModal}>
              <Plus size={18} /> เพิ่มคนขับ
            </button>
          </div>

          <div className="tabs-container">
            <button className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>
              <span className="tab-badge">{drivers.length}</span> ทั้งหมด
            </button>
            <button className={`tab-btn ${activeTab === 'company' ? 'active' : ''}`} onClick={() => setActiveTab('company')}>
              <Building2 size={16} /> พนักงานประจำ
            </button>
            <button className={`tab-btn ${activeTab === 'partner' ? 'active' : ''}`} onClick={() => setActiveTab('partner')}>
              <Handshake size={16} /> รถร่วม
            </button>
          </div>

          <div className="drivers-grid">
            {filteredDrivers.map(driver => (
              <div key={driver.id} className="driver-card" onClick={() => handleSelectDriver(driver)}>
                <div className="card-overlay"></div>
                <div className="card-actions">
                  <button className="action-btn edit" onClick={(e) => openEditModal(e, driver)} title="แก้ไข">
                    <Pencil size={16} />
                  </button>
                  <button className="action-btn delete" onClick={(e) => handleDeleteDriver(e, driver.id)} title="ลบ">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="driver-avatar">
                  {driver.photo_url ? (
                    <img src={driver.photo_url} className="avatar-img" alt={driver.name} />
                  ) : (
                    <div className="avatar-placeholder">
                      <User size={40} />
                    </div>
                  )}
                </div>
                <div className={`driver-badge badge-${driver.category || 'company'}`}>
                  {driver.category === 'partner' ? (
                    <><Handshake size={12} /> รถร่วม</>
                  ) : (
                    <><Building2 size={12} /> พนักงาน</>
                  )}
                </div>
                <h3 className="driver-name">{driver.name}</h3>
                <p className="driver-phone">
                  <Phone size={14} /> {driver.phone || 'ไม่ระบุ'}
                </p>
              </div>
            ))}
            {filteredDrivers.length === 0 && (
              <div className="empty-state">
                <User size={48} />
                <p>ไม่มีคนขับในหมวดหมู่นี้</p>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="driver-profile">
          <button className="back-btn" onClick={() => setSelectedDriver(null)}>
            <ArrowLeft size={18} /> กลับ
          </button>

          <div className="profile-header">
            <div className="profile-info">
              <div className="big-avatar">
                {selectedDriver.photo_url ? (
                  <img src={selectedDriver.photo_url} className="avatar-img-big" alt={selectedDriver.name} />
                ) : (
                  <div className="avatar-placeholder-big">
                    <User size={60} />
                  </div>
                )}
              </div>
              <div className="driver-details">
                <h2>{selectedDriver.name}</h2>
                <div className={`driver-badge badge-${selectedDriver.category || 'company'}`}>
                  {selectedDriver.category === 'partner' ? '🤝 รถร่วม' : '🏢 พนักงานประจำ'}
                </div>
                <div className="driver-contact">
                  <Phone size={16} /> {selectedDriver.phone || 'ไม่ระบุ'}
                </div>
              </div>
            </div>

            <div className="profile-stats">
              <div className="stat-box">
                <div className="stat-label">งานทั้งหมด</div>
                <h3 className="stat-value">{stats.total}</h3>
              </div>
              <div className="stat-box">
                <div className="stat-label">สำเร็จ</div>
                <h3 className="stat-value text-green">{stats.completed}</h3>
              </div>
              <div className="stat-box">
                <div className="stat-label">อัตราสำเร็จ</div>
                <h3 className="stat-value text-blue">{stats.rate}%</h3>
              </div>
            </div>
          </div>

          <div className="history-section">
            <div className="section-header">
              <h3><History size={20} /> ประวัติงาน</h3>
              <span className="job-count">{driverJobs.length} งาน</span>
            </div>

            {driverJobs.length > 0 ? (
              <div className="table-responsive">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>วันที่เริ่ม</th>
                      <th>วันที่ส่งถึง</th>
                      <th>ตำแหน่ง</th>
                      <th>เพื่อนร่วมงาน</th>
                      <th>รายจ่าย</th>
                      <th>เส้นทาง</th>
                      <th>สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {driverJobs.map(j => {
                      const isMainDriver = j.driver_id == selectedDriver.id;
                      
                      let partnerName = '-';
                      if (isMainDriver) {
                        if (j.assistant_id) partnerName = findDriverName(j.assistant_id);
                      } else {
                        if (j.driver_id) partnerName = findDriverName(j.driver_id);
                      }

                      return (
                        <tr key={j.id} className="table-row">
                          <td className="cell-date">{formatDate(j.start_time)}</td>
                          
                          <td className="cell-date">
                            {j.status === 'completed' && j.end_time ? (
                              <span className="completed-date">{formatDate(j.end_time)}</span>
                            ) : (
                              <span className="text-muted">-</span>
                            )}
                          </td>

                          <td>
                            <span className={`role-badge ${isMainDriver ? 'role-main' : 'role-assist'}`}>
                              {isMainDriver ? 'หลัก' : 'ช่วย'}
                            </span>
                          </td>
                          
                          <td>
                            {partnerName !== '-' && partnerName !== 'ไม่ระบุชื่อ' ? (
                              <div className="partner-name">
                                <Users size={14} /> {partnerName}
                              </div>
                            ) : (
                              <span className="text-muted">-</span>
                            )}
                          </td>

                          <td className="cell-cost">
                            {j.cost > 0 ? (
                              <div className="cost-display">
                                <Coins size={13} /> -{j.cost.toLocaleString()}
                              </div>
                            ) : (
                              <span className="text-muted">-</span>
                            )}
                          </td>

                          <td className="cell-route">
                            <div className="route-info">
                              <MapPin size={14} /> {j.destination}
                            </div>
                            <div className="vehicle-plate">
                              <Truck size={12} /> {j.vehicles?.plate_number || '-'}
                            </div>
                          </td>

                          <td>
                            <span className={`status-badge status-${j.status}`}>
                              {j.status === 'completed' ? '✓ สำเร็จ' : 
                               j.status === 'in_progress' ? '🔄 กำลังส่ง' : 
                               j.status === 'failed' ? '✗ ไม่สำเร็จ' : 
                               '⏳ รอส่ง'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-history">
                <History size={40} />
                <p>ไม่มีประวัติงาน</p>
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{isEditing ? '✏️ แก้ไข' : '➕ เพิ่ม'}คนขับ</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveDriver}>
              <div className="form-group">
                <label className="form-label">ประเภท</label>
                <div className="radio-group-driver">
                  <label className={`radio-opt ${formData.category === 'company' ? 'active' : ''}`}>
                    <input 
                      type="radio" 
                      name="cat" 
                      checked={formData.category === 'company'} 
                      onChange={() => setFormData({...formData, category: 'company'})} 
                    />
                    <Building2 size={16} /> พนักงานประจำ
                  </label>
                  <label className={`radio-opt ${formData.category === 'partner' ? 'active' : ''}`}>
                    <input 
                      type="radio" 
                      name="cat" 
                      checked={formData.category === 'partner'} 
                      onChange={() => setFormData({...formData, category: 'partner'})} 
                    />
                    <Handshake size={16} /> คนขับรถร่วม
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">ชื่อ-นามสกุล *</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                  placeholder="กรอกชื่อ-นามสกุล"
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">เบอร์โทร</label>
                <input 
                  type="tel" 
                  className="form-input"
                  value={formData.phone} 
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  placeholder="0812345678"
                />
              </div>

              <div className="form-group">
                <label className="form-label">รูปโปรไฟล์ (URL)</label>
                <input 
                  type="url" 
                  className="form-input"
                  value={formData.photo_url} 
                  onChange={e => setFormData({...formData, photo_url: e.target.value})}
                  placeholder="https://example.com/photo.jpg"
                />
              </div>

              <button type="submit" className="submit-btn">
                {isEditing ? '💾 บันทึกการเปลี่ยนแปลง' : '✓ เพิ่มคนขับ'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Drivers;