import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Plus, User, Truck, MapPin, X, Users, DollarSign, Pencil, Trash2, Calendar, CheckCircle, Building2, Handshake, Coins, Layers, CheckSquare, Square, Edit } from 'lucide-react';
import './Schedule.css';

const Schedule = () => {
  const [jobs, setJobs] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showAssistantInput, setShowAssistantInput] = useState(false);
  
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [isEditingGroup, setIsEditingGroup] = useState(false);
  const [groupData, setGroupData] = useState({ id: null, name: '', price: '', type: 'income' });

  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [jobToComplete, setJobToComplete] = useState(null);
  const [completionDate, setCompletionDate] = useState('');

  const [filterDriverId, setFilterDriverId] = useState(''); 
  const [filterDate, setFilterDate] = useState(''); 
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedJobIds, setSelectedJobIds] = useState([]);

  const [formData, setFormData] = useState({
    id: null, customer_name: '', destination: '', start_time: '', end_time: '', 
    driver_id: '', assistant_id: '', vehicle_id: '', price_note: '', actual_price: '', cost: ''
  });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: driversData } = await supabase.from('drivers').select('*').order('name');
      setDrivers(driversData || []);
      const { data: vehiclesData } = await supabase.from('vehicles').select('*');
      setVehicles(vehiclesData || []);
      
      const { data: jobsData } = await supabase
        .from('jobs')
        .select(`*, vehicles(plate_number, fleet_number), job_groups(*)`)
        .order('start_time', { ascending: false });
      
      setJobs(jobsData || []);
      setSelectedJobIds([]); 
    } catch (error) { console.error('Error:', error); } 
    finally { setLoading(false); }
  };

  const getDriverObj = (id) => drivers.find(d => d.id === parseInt(id));

  const formatDateThai = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: '2-digit' });
  };

  const getDateRangeDisplay = (job) => {
    const startStr = formatDateThai(job.start_time);
    if (job.status === 'completed' && job.end_time) {
      return `${startStr} - ${formatDateThai(job.end_time)}`;
    }
    return startStr;
  };

  const toggleJobSelect = (jobId) => {
    setSelectedJobIds(prev => prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev, jobId]);
  };

  const isSelected = (id) => selectedJobIds.includes(id);

  const openCreateGroupModal = () => {
    if (selectedJobIds.length < 2) return alert('กรุณาเลือกอย่างน้อย 2 งานเพื่อรวมบิล');
    const selectedJobs = jobs.filter(j => selectedJobIds.includes(j.id));
    const initialPrice = selectedJobs.reduce((sum, j) => sum + (Number(j.actual_price) || 0), 0);
    
    setIsEditingGroup(false);
    setGroupData({ id: null, name: `เหมา ${selectedJobIds.length} เที่ยว`, price: initialPrice, type: 'income' });
    setShowGroupModal(true);
  };

  const openEditGroupModal = (group) => {
    setIsEditingGroup(true);
    setGroupData({ 
      id: group.id, 
      name: group.group_name, 
      price: group.total_price, 
      type: group.type || 'income' 
    });
    setShowGroupModal(true);
  };

  const handleSaveGroup = async () => {
    try {
      const price = parseFloat(groupData.price);
      if (isNaN(price)) return alert('กรุณากรอกราคาให้ถูกต้อง');

      if (isEditingGroup) {
        await supabase.from('job_groups').update({ 
          group_name: groupData.name, 
          total_price: price, 
          type: groupData.type 
        }).eq('id', groupData.id);
      } else {
        const firstJob = jobs.find(j => j.id === selectedJobIds[0]);
        const groupDate = firstJob ? firstJob.start_time : new Date().toISOString();
        
        const { data: newGroup, error } = await supabase.from('job_groups').insert([{ 
          group_name: groupData.name, 
          total_price: price, 
          job_date: groupDate,
          type: groupData.type 
        }]).select().single();
        
        if (error) throw error;

        const updatePayload = { group_id: newGroup.id };
        if (groupData.type === 'income') {
            updatePayload.actual_price = 0;
        } else {
            updatePayload.cost = 0;
        }

        await supabase.from('jobs').update(updatePayload).in('id', selectedJobIds);
      }

      setShowGroupModal(false);
      fetchData();
    } catch (e) { alert(e.message); }
  };

  const handleUngroup = async (groupId) => {
    if (!window.confirm('ต้องการยกเลิกการรวมกลุ่มนี้ใช่หรือไม่?')) return;
    try {
      await supabase.from('jobs').update({ group_id: null }).eq('group_id', groupId);
      await supabase.from('job_groups').delete().eq('id', groupId);
      setShowGroupModal(false);
      fetchData();
    } catch (e) { alert(e.message); }
  };

  const openAddModal = () => {
    setIsEditing(false);
    setFormData({ id: null, customer_name: '', destination: '', start_time: '', end_time: '', driver_id: '', assistant_id: '', vehicle_id: '', price_note: '', actual_price: '', cost: '' });
    setShowAssistantInput(false);
    setShowModal(true);
  };

  const openEditModal = (job) => {
    setIsEditing(true);
    setFormData({
      id: job.id, customer_name: job.customer_name, destination: job.destination,
      start_time: job.start_time ? new Date(job.start_time).toISOString().split('T')[0] : '', 
      end_time: job.end_time || '', 
      driver_id: job.driver_id, assistant_id: job.assistant_id || '', vehicle_id: job.vehicle_id, 
      price_note: job.price_note || '', actual_price: job.actual_price || '',
      cost: job.cost || ''
    });
    setShowAssistantInput(!!job.assistant_id);
    setShowModal(true);
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...formData };
      if (!showAssistantInput) payload.assistant_id = null;
      if (!payload.end_time) payload.end_time = null;
      
      payload.actual_price = parseFloat(String(payload.price_note).replace(/,/g, '')) || 0;
      payload.cost = payload.cost ? parseFloat(payload.cost) : 0;

      const { id, ...insertData } = payload; 
      if (isEditing) await supabase.from('jobs').update(insertData).eq('id', id);
      else await supabase.from('jobs').insert([insertData]);
      
      setShowModal(false); fetchData();
    } catch (e) { alert(e.message); }
  };

  const handleDeleteJob = async (id) => { 
    if(window.confirm('ยืนยันลบ?')) { 
      await supabase.from('jobs').delete().eq('id', id); 
      fetchData(); 
    } 
  };

  const handleStatusChange = async (job, newStatus) => {
    if (newStatus === 'completed') {
      setJobToComplete(job);
      setCompletionDate(new Date().toISOString().split('T')[0]);
      setShowCompleteModal(true);
    } else {
      const updateData = { status: newStatus };
      if (newStatus !== 'completed') updateData.end_time = null;
      await supabase.from('jobs').update(updateData).eq('id', job.id);
      fetchData();
    }
  };

  const confirmCompletion = async () => {
    await supabase.from('jobs').update({ status: 'completed', end_time: completionDate }).eq('id', jobToComplete.id);
    setShowCompleteModal(false); 
    setJobToComplete(null); 
    fetchData();
  };

  const renderDriverOptions = (excludeId = null) => {
    const availableDrivers = excludeId ? drivers.filter(d => d.id !== parseInt(excludeId)) : drivers;
    const company = availableDrivers.filter(d => !d.category || d.category === 'company').sort((a,b) => a.name.localeCompare(b.name));
    const partner = availableDrivers.filter(d => d.category === 'partner').sort((a,b) => a.name.localeCompare(b.name));
    return ( 
      <> 
        <optgroup label="🏢 พนักงานประจำ">{company.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</optgroup> 
        <optgroup label="🤝 รถร่วมบริการ">{partner.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</optgroup> 
      </> 
    );
  };

  const renderVehicleOptions = () => {
    const company = vehicles.filter(v => !v.category || v.category === 'company');
    const partner = vehicles.filter(v => v.category === 'partner');
    return ( 
      <> 
        <optgroup label="🏢 รถบริษัท">{company.map(v => <option key={v.id} value={v.id}>{v.fleet_number?`เบอร์ ${v.fleet_number} - `:''}[{v.type}] {v.plate_number}</option>)}</optgroup> 
        <optgroup label="🤝 รถร่วม">{partner.map(v => <option key={v.id} value={v.id}>[{v.type}] {v.plate_number||'ไม่ระบุ'}</option>)}</optgroup> 
      </> 
    );
  };

  const filteredJobs = jobs.filter(job => {
    const matchDriver = filterDriverId ? (job.driver_id === parseInt(filterDriverId) || job.assistant_id === parseInt(filterDriverId)) : true;
    const matchDate = filterDate ? new Date(job.start_time).toISOString().split('T')[0] === filterDate : true;
    const matchStatus = filterStatus === 'all' ? true : job.status === filterStatus;
    return matchDriver && matchDate && matchStatus;
  });

  return (
    <div className="schedule-page">
      <div className="page-header">
        <div className="header-title">
          <h1>📅 ตารางเดินรถ</h1>
          <p className="header-subtitle">จัดการงานและตารางการจัดส่ง</p>
        </div>
        <div className="header-tools">
          <div className="filter-wrapper date-filter-wrapper">
            <Calendar size={16} className="filter-icon" />
            <input 
              type="date" 
              className="date-filter" 
              value={filterDate} 
              onChange={(e) => setFilterDate(e.target.value)} 
            />
            {filterDate && (
              <button className="clear-date-btn" onClick={() => setFilterDate('')}>
                <X size={14} />
              </button>
            )}
          </div>

          <div className="filter-wrapper">
            <User size={16} className="filter-icon" />
            <select 
              className="driver-filter" 
              value={filterDriverId} 
              onChange={(e) => setFilterDriverId(e.target.value)}
            >
              <option value="">- พนักงาน -</option>
              {renderDriverOptions()}
            </select>
          </div>

          <div className="filter-wrapper">
            <CheckCircle size={16} className="filter-icon" />
            <select 
              className="driver-filter status-filter" 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">ทุกสถานะ</option>
              <option value="pending">⏳ รอส่ง</option>
              <option value="in_progress">🚚 กำลังส่ง</option>
              <option value="completed">✅ สำเร็จ</option>
              <option value="failed">❌ ไม่สำเร็จ</option>
            </select>
          </div>
          
          {selectedJobIds.length > 0 && (
            <button className="group-btn" onClick={openCreateGroupModal}>
              <Layers size={18} /> รวมบิล ({selectedJobIds.length})
            </button>
          )}

          <button className="add-btn" onClick={openAddModal}>
            <Plus size={18} /> เพิ่มงาน
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>กำลังโหลด...</p>
        </div>
      ) : (
        <div className="job-grid">
          {filteredJobs.length > 0 ? filteredJobs.map((job) => {
            const driverObj = getDriverObj(job.driver_id);
            const assistantObj = getDriverObj(job.assistant_id);
            const isGrouped = !!job.group_id;
            const groupType = job.job_groups?.type || 'income';

            return (
              <div key={job.id} className={`job-card status-${job.status} ${isSelected(job.id) ? 'selected-card' : ''}`}>
                <div className="job-header">
                  <div className="checkbox-wrapper" onClick={() => toggleJobSelect(job.id)}>
                    {isSelected(job.id) ? (
                      <CheckSquare className="check-icon checked" />
                    ) : (
                      <Square className="check-icon" />
                    )}
                    <span className="job-time">{getDateRangeDisplay(job)}</span>
                  </div>
                  <div className="header-actions">
                    <select 
                      value={job.status} 
                      onChange={(e) => handleStatusChange(job, e.target.value)} 
                      className="status-select"
                    >
                      <option value="pending">⏳</option>
                      <option value="in_progress">🚚</option>
                      <option value="completed">✅</option>
                      <option value="failed">❌</option>
                    </select>
                    <button className="icon-btn edit" onClick={() => openEditModal(job)} title="แก้ไข">
                      <Pencil size={14} />
                    </button>
                    <button className="icon-btn delete" onClick={() => handleDeleteJob(job.id)} title="ลบ">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="job-details">
                  <h3 className="customer-name">{job.customer_name}</h3>
                  <p className="destination">
                    <MapPin size={14} /> {job.destination}
                  </p>
                  
                  {isGrouped ? (
                    <div 
                      className={`group-badge ${groupType === 'income' ? 'income-group' : 'cost-group'}`} 
                      onClick={(e) => { e.stopPropagation(); openEditGroupModal(job.job_groups); }}
                    >
                      <Layers size={14} /> 
                      {job.job_groups?.group_name} 
                      <span className="group-price">฿{Number(job.job_groups?.total_price).toLocaleString()}</span>
                      <Edit size={10} style={{marginLeft: 4, opacity: 0.5}} />
                    </div>
                  ) : (
                    <div className="price-section">
                      {job.price_note && (
                        <div className="price-tag income">
                          <DollarSign size={13} /> {job.price_note}
                        </div>
                      )}
                      {job.cost > 0 && (
                        <div className="price-tag expense">
                          <Coins size={13} /> {job.cost.toLocaleString()}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="job-meta">
                    <div className="driver-info">
                      <div className="main-driver">
                        {driverObj?.category === 'partner' ? (
                          <Handshake size={14} />
                        ) : (
                          <Building2 size={14} />
                        )}
                        <span>{driverObj?.name || '-'}</span>
                      </div>
                      {assistantObj && (
                        <div className="assistant-driver">
                          <Users size={13} /> +{assistantObj.name}
                        </div>
                      )}
                    </div>
                    <span className="vehicle-info">
                      <Truck size={13} /> {job.vehicles?.fleet_number ? `เบอร์ ${job.vehicles.fleet_number}` : job.vehicles?.plate_number}
                    </span>
                  </div>
                </div>
              </div>
            );
          }) : (
            <div className="empty-state">
              <MapPin size={48} />
              <p>ไม่พบงานในตัวกรองที่เลือก</p>
            </div>
          )}
        </div>
      )}

      {/* Group Modal */}
      {showGroupModal && (
        <div className="modal-overlay">
          <div className="modal-content small-modal">
            <div className="modal-header">
              <h3>{isEditingGroup ? '✏️ แก้ไขกลุ่ม' : '📦 รวมบิล / เหมา'}</h3>
              <button onClick={() => setShowGroupModal(false)}><X size={20} /></button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">ประเภท:</label>
                <div className="radio-group-type">
                  <label className={`radio-pill ${groupData.type === 'income' ? 'active income' : ''}`}>
                    <input 
                      type="radio" 
                      checked={groupData.type === 'income'} 
                      onChange={() => setGroupData({...groupData, type: 'income'})} 
                    />
                    💰 รายรับ (ลูกค้าเหมา)
                  </label>
                  <label className={`radio-pill ${groupData.type === 'cost' ? 'active cost' : ''}`}>
                    <input 
                      type="radio" 
                      checked={groupData.type === 'cost'} 
                      onChange={() => setGroupData({...groupData, type: 'cost'})} 
                    />
                    ⛽ รายจ่าย (เหมาน้ำมัน/เที่ยว)
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">ชื่อกลุ่ม / รายการ:</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={groupData.name} 
                  onChange={e => setGroupData({...groupData, name: e.target.value})} 
                  placeholder="เช่น เหมาไปกลับ กทม."
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label className="form-label">ยอดรวม (บาท):</label>
                <input 
                  type="number" 
                  className="form-input"
                  value={groupData.price} 
                  onChange={e => setGroupData({...groupData, price: e.target.value})} 
                />
              </div>
            </div>

            <div className="modal-actions">
              {isEditingGroup && (
                <button className="ungroup-btn" onClick={() => handleUngroup(groupData.id)}>
                  🗑️ ยกเลิกกลุ่ม
                </button>
              )}
              <div className="button-group">
                <button className="cancel-btn" onClick={() => setShowGroupModal(false)}>ยกเลิก</button>
                <button className="submit-btn" onClick={handleSaveGroup}>บันทึก</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Completion Modal */}
      {showCompleteModal && (
        <div className="modal-overlay">
          <div className="modal-content small-modal">
            <div className="modal-header">
              <h3 style={{color: '#16a34a'}}>✅ ลงเวลาส่งสำเร็จ</h3>
              <button onClick={() => setShowCompleteModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <p style={{marginBottom: '16px', color: '#6b7280'}}>วันที่รถกลับ/ส่งเสร็จ:</p>
              <div className="form-group">
                <input 
                  type="date" 
                  className="date-input-large form-input"
                  value={completionDate} 
                  onChange={e => setCompletionDate(e.target.value)} 
                />
              </div>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowCompleteModal(false)}>ยกเลิก</button>
              <button 
                className="submit-btn" 
                style={{background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)'}} 
                onClick={confirmCompletion}
              >
                ยืนยัน
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Job Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{isEditing ? '✏️ แก้ไขงาน' : '➕ เพิ่มงานใหม่'}</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="modal-body">
              <div className="form-group">
                <label className="form-label">ลูกค้า *</label>
                <input 
                  className="form-input"
                  value={formData.customer_name} 
                  onChange={e => setFormData({...formData, customer_name: e.target.value})} 
                  placeholder="ชื่อลูกค้า"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">ปลายทาง *</label>
                <input 
                  className="form-input"
                  value={formData.destination} 
                  onChange={e => setFormData({...formData, destination: e.target.value})} 
                  placeholder="ที่ปลายทาง"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">รายรับ (ค่าจ้าง)</label>
                  <input 
                    className="form-input"
                    value={formData.price_note} 
                    onChange={e => setFormData({...formData, price_note: e.target.value})} 
                    placeholder="3500"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">รายจ่าย (ค่าน้ำมัน/เบี้ยเลี้ยง)</label>
                  <input 
                    type="number" 
                    className="form-input"
                    value={formData.cost} 
                    onChange={e => setFormData({...formData, cost: e.target.value})} 
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">วันที่เริ่ม *</label>
                <input 
                  type="date" 
                  className="form-input"
                  value={formData.start_time} 
                  onChange={e => setFormData({...formData, start_time: e.target.value})} 
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">รถ</label>
                <select 
                  className="form-input"
                  value={formData.vehicle_id} 
                  onChange={(e) => setFormData({...formData, vehicle_id: e.target.value})}
                >
                  <option value="">- เลือกรถ -</option>
                  {renderVehicleOptions()}
                </select>
              </div>

              <div className="driver-selection-section">
                <div className="form-group">
                  <label className="form-label">คนขับหลัก</label>
                  <select 
                    className="form-input"
                    value={formData.driver_id} 
                    onChange={e => setFormData({...formData, driver_id: e.target.value})}
                  >
                    <option value="">- เลือกคนขับ -</option>
                    {renderDriverOptions()}
                  </select>
                </div>

                {showAssistantInput ? (
                  <div className="form-group">
                    <label className="form-label">ผู้ช่วย</label>
                    <select 
                      className="form-input"
                      value={formData.assistant_id} 
                      onChange={e => setFormData({...formData, assistant_id: e.target.value})}
                    >
                      <option value="">- เลือกผู้ช่วย -</option>
                      {renderDriverOptions(formData.driver_id)}
                    </select>
                  </div>
                ) : (
                  <button 
                    type="button" 
                    className="add-assistant-btn" 
                    onClick={() => setShowAssistantInput(true)}
                  >
                    + ผู้ช่วย
                  </button>
                )}
              </div>

              <button type="submit" className="submit-btn">
                {isEditing ? '💾 บันทึกการเปลี่ยนแปลง' : '✓ เพิ่มงาน'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Schedule;