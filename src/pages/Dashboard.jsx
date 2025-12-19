import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { Truck, CheckCircle, Wallet, AlertCircle, List, Users, Calendar, ChevronDown, Building2, TrendingUp, TrendingDown, Coins } from 'lucide-react'; 
import './Dashboard.css';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('daily');
  const [displayMode, setDisplayMode] = useState('stats');
  const [financeMode, setFinanceMode] = useState('profit');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [drivers, setDrivers] = useState([]);
  const [expandedDriver, setExpandedDriver] = useState(null);

  const [stats, setStats] = useState({ 
    totalJobsView: 0, 
    activeView: 0, 
    failedView: 0,    
    completedView: 0,
    totalIncome: 0,
    totalExpense: 0,
    netProfit: 0
  });

  const [jobsToDisplay, setJobsToDisplay] = useState([]);

  useEffect(() => {
    fetchData();
  }, [viewMode, selectedMonth]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const [year, month] = selectedMonth.split('-');
      const startOfMonth = new Date(year, month - 1, 1).toISOString();
      const endOfMonth = new Date(year, month, 0, 23, 59, 59).toISOString();

      const { data: driversData } = await supabase.from('drivers').select('*');
      setDrivers(driversData || []);

      const { data: monthJobs } = await supabase
        .from('jobs')
        .select(`*, vehicles(plate_number, fleet_number), job_groups(*)`)
        .gte('start_time', startOfMonth)
        .lte('start_time', endOfMonth)
        .order('start_time', { ascending: true });
        
      const { data: monthGroups } = await supabase
        .from('job_groups')
        .select('*')
        .gte('job_date', startOfMonth)
        .lte('job_date', endOfMonth);

      const allMonthJobs = monthJobs || [];
      const allMonthGroups = monthGroups || [];

      let filteredJobs = [];
      let filteredGroups = [];
      const todayStr = new Date().toISOString().split('T')[0];

      if (viewMode === 'daily') {
        filteredJobs = allMonthJobs.filter(j => {
           const jobDate = new Date(j.start_time).toLocaleDateString('en-CA');
           return jobDate === todayStr;
        });
        filteredGroups = allMonthGroups.filter(g => {
           const groupDate = new Date(g.job_date).toLocaleDateString('en-CA');
           return groupDate === todayStr;
        });
      } else {
        filteredJobs = allMonthJobs;
        filteredGroups = allMonthGroups;
      }

      const jobsIncome = filteredJobs.filter(j => !j.group_id).reduce((sum, j) => sum + (Number(j.actual_price) || 0), 0);
      const groupsIncome = filteredGroups.filter(g => (!g.type || g.type === 'income')).reduce((sum, g) => sum + (Number(g.total_price) || 0), 0);
      const totalIncome = jobsIncome + groupsIncome;

      const jobsCost = filteredJobs.reduce((sum, j) => sum + (Number(j.cost) || 0), 0);
      const groupsCost = filteredGroups.filter(g => g.type === 'cost').reduce((sum, g) => sum + (Number(g.total_price) || 0), 0);
      const totalExpense = jobsCost + groupsCost;

      const netProfit = totalIncome - totalExpense;

      setStats({
        totalJobsView: filteredJobs.length,
        activeView: filteredJobs.filter(j => j.status === 'in_progress' || j.status === 'pending').length,
        failedView: filteredJobs.filter(j => j.status === 'failed').length,
        completedView: filteredJobs.filter(j => j.status === 'completed').length,
        totalIncome,
        totalExpense,
        netProfit
      });

      setJobsToDisplay(filteredJobs);

    } catch (error) { console.error(error); } 
    finally { setLoading(false); }
  };

  const getDriverName = (id) => {
    if (!id) return '-';
    const d = drivers.find(x => x.id === parseInt(id));
    return d ? d.name : '-';
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'completed': return 'สำเร็จ';
      case 'in_progress': return 'กำลังส่ง';
      case 'failed': return 'ไม่สำเร็จ';
      default: return 'รอส่ง';
    }
  };

  const groupedByDriver = jobsToDisplay.reduce((acc, job) => {
    if (job.driver_id) {
      const key = job.assistant_id ? `${job.driver_id}-${job.assistant_id}` : `${job.driver_id}`;
      if (!acc[key]) {
        const driver = drivers.find(d => d.id === job.driver_id);
        const assistant = job.assistant_id ? drivers.find(d => d.id === job.assistant_id) : null;
        let displayName = driver?.name || '-';
        if (assistant) displayName += ` + ${assistant.name}`;
        acc[key] = { 
            driver_name: displayName, 
            isPair: !!assistant, 
            main_driver_id: job.driver_id, 
            jobs: [] 
        };
      }
      acc[key].jobs.push(job);
    }
    return acc;
  }, {});

  const driverGroupsArray = Object.entries(groupedByDriver)
    .filter(([key, data]) => {
       const mainDriver = drivers.find(d => d.id === data.main_driver_id);
       return mainDriver?.category !== 'partner'; 
    })
    .sort((a, b) => a[1].driver_name.localeCompare(b[1].driver_name));

  const calculateDriverStats = (driverJobs) => {
    return {
      total: driverJobs.length,
      completed: driverJobs.filter(j => j.status === 'completed').length,
      inProgress: driverJobs.filter(j => j.status === 'in_progress').length,
      pending: driverJobs.filter(j => j.status === 'pending').length,
      revenue: driverJobs.reduce((sum, j) => sum + (Number(j.actual_price) || 0), 0)
    };
  };

  const getFinanceDisplay = () => {
    if (financeMode === 'income') return { label: 'รายรับรวม', value: stats.totalIncome, colorClass: 'text-green', icon: <TrendingUp size={24}/>, bgClass: 'green' };
    if (financeMode === 'expense') return { label: 'รายจ่ายรวม', value: stats.totalExpense, colorClass: 'text-red', icon: <TrendingDown size={24}/>, bgClass: 'red' };
    return { label: 'กำไรสุทธิ', value: stats.netProfit, colorClass: 'text-blue', icon: <Wallet size={24}/>, bgClass: 'blue' };
  };

  const financeData = getFinanceDisplay();

  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-top">
          <div className="header-title">
            <h1>📊 แผงควบคุมหลัก</h1>
            <p className="subtitle">
              {viewMode === 'daily' 
                ? `สรุปยอดประจำวันที่ ${new Date().toLocaleDateString('th-TH')}` 
                : `สรุปยอดประจำเดือน ${selectedMonth}`}
            </p>
          </div>
          <div className="header-actions">
            <div className="toggle-group">
              <button 
                onClick={() => setViewMode('daily')} 
                className={`toggle-btn ${viewMode === 'daily' ? 'active' : ''}`}
              >
                <List size={16}/> วันนี้
              </button>
              <button 
                onClick={() => setViewMode('monthly')} 
                className={`toggle-btn ${viewMode === 'monthly' ? 'active' : ''}`}
              >
                <Calendar size={16}/> รายเดือน
              </button>
            </div>
            {viewMode === 'monthly' && (
              <input 
                type="month" 
                className="month-picker" 
                value={selectedMonth} 
                onChange={e => setSelectedMonth(e.target.value)} 
              />
            )}
          </div>
        </div>
        
        <div className="mode-toggle">
          <button 
            onClick={() => setDisplayMode('stats')} 
            className={`mode-btn ${displayMode === 'stats' ? 'active' : ''}`}
          >
            📊 สรุปสถิติ
          </button>
          <button 
            onClick={() => setDisplayMode('drivers')} 
            className={`mode-btn ${displayMode === 'drivers' ? 'active' : ''}`}
          >
            👥 ตามคนขับ
          </button>
        </div>
      </header>

      {displayMode === 'stats' ? (
        <>
          {/* Stats Grid */}
          <div className="stats-grid">
            <div className="stat-card stat-card-blue">
              <div className="stat-icon blue"><Truck size={24}/></div>
              <div className="stat-content">
                <h3 className="stat-label">งานทั้งหมด</h3>
                <p className="stat-value">{stats.totalJobsView}</p>
                <span className="stat-period">{viewMode === 'daily' ? 'วันนี้' : 'เดือนนี้'}</span>
              </div>
            </div>

            <div className="stat-card stat-card-green">
              <div className="stat-icon green"><CheckCircle size={24}/></div>
              <div className="stat-content">
                <h3 className="stat-label">ส่งสำเร็จ</h3>
                <p className="stat-value text-green">{stats.completedView}</p>
                <span className="stat-period">{viewMode === 'daily' ? 'วันนี้' : 'เดือนนี้'}</span>
              </div>
            </div>

            <div className="stat-card stat-card-red">
              <div className="stat-icon red"><AlertCircle size={24}/></div>
              <div className="stat-content">
                <h3 className="stat-label">ไม่สำเร็จ</h3>
                <p className="stat-value text-red">{stats.failedView}</p>
                <span className="stat-period">{viewMode === 'daily' ? 'วันนี้' : 'เดือนนี้'}</span>
              </div>
            </div>

            <div className={`stat-card stat-card-${financeData.bgClass}`}>
              <div className={`stat-icon ${financeData.bgClass}`}>
                {financeData.icon}
              </div>
              <div className="stat-content">
                <h3 className="stat-label">{financeData.label}</h3>
                <p className={`stat-value ${financeData.colorClass}`}>
                  ฿{financeData.value.toLocaleString()}
                </p>
                
                <div className="finance-toggles">
                  <button 
                    className={`fin-btn ${financeMode === 'income' ? 'active' : ''}`}
                    onClick={() => setFinanceMode('income')}
                  >
                    รับ
                  </button>
                  <button 
                    className={`fin-btn ${financeMode === 'expense' ? 'active' : ''}`}
                    onClick={() => setFinanceMode('expense')}
                  >
                    จ่าย
                  </button>
                  <button 
                    className={`fin-btn ${financeMode === 'profit' ? 'active' : ''}`}
                    onClick={() => setFinanceMode('profit')}
                  >
                    กำไร
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Jobs Table */}
          <div className="table-card">
            <div className="table-header">
              <h2>📦 {viewMode === 'daily' ? 'รายการจัดส่งวันนี้' : 'ประวัติงานรายเดือน'}</h2>
              <button onClick={fetchData} className="refresh-btn">🔄 รีเฟรช</button>
            </div>

            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>กำลังโหลดข้อมูล...</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>วันที่</th>
                      <th>รถบรรทุก</th>
                      <th>คนขับ</th>
                      <th>ลูกค้า / เส้นทาง</th>
                      <th className="text-right">การเงิน</th>
                      <th className="text-center">สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobsToDisplay.length > 0 ? (
                      jobsToDisplay.map((job) => (
                        <tr key={job.id} className="table-row">
                          <td className="cell-date">
                            {new Date(job.start_time).toLocaleDateString('th-TH', {day:'2-digit', month:'short', year:'2-digit'})}
                          </td>
                          <td className="cell-vehicle">
                            {job.vehicles?.fleet_number ? `เบอร์ ${job.vehicles.fleet_number}` : job.vehicles?.plate_number || '-'}
                          </td>
                          <td className="cell-driver">
                            <strong>{getDriverName(job.driver_id)}</strong>
                            {job.assistant_id && (
                              <div className="assistant">
                                <Users size={12}/> +{getDriverName(job.assistant_id)}
                              </div>
                            )}
                          </td>
                          <td className="cell-customer">
                            <strong>{job.customer_name}</strong>
                            <div className="destination">📍 {job.destination}</div>
                            {job.group_id && <span className="badge-group">เหมากลุ่ม</span>}
                          </td>
                          <td className="cell-finance text-right">
                            {job.actual_price > 0 && (
                              <div className="finance-item income">
                                +฿{Number(job.actual_price).toLocaleString()}
                              </div>
                            )}
                            {job.cost > 0 && (
                              <div className="finance-item expense">
                                -฿{Number(job.cost).toLocaleString()}
                              </div>
                            )}
                          </td>
                          <td className="cell-status text-center">
                            <span className={`status-badge status-${job.status}`}>
                              {getStatusText(job.status)}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr className="table-empty">
                        <td colSpan="6">ไม่พบข้อมูลในช่วงเวลานี้</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        // Driver View
        <div className="driver-list">
          {driverGroupsArray.length > 0 ? (
            driverGroupsArray.map(([key, data]) => {
              const driverStats = calculateDriverStats(data.jobs);
              const isExpanded = expandedDriver === key;
              const isPair = data.isPair;

              return (
                <div key={key} className={`driver-card ${isExpanded ? 'expanded' : ''}`}>
                  <div 
                    className="driver-header"
                    onClick={() => setExpandedDriver(isExpanded ? null : key)}
                  >
                    <div className="driver-info">
                      <div className={`driver-avatar ${isPair ? 'pair' : ''}`}>
                        {isPair ? <Users size={20}/> : <Building2 size={20}/>}
                      </div>
                      <div className="driver-details">
                        <h3 className="driver-name">{data.driver_name}</h3>
                        <p className="driver-stats-line">
                          <span className="stat-item success">{driverStats.completed} ✓</span>
                          <span className="stat-item active">{driverStats.inProgress} 🔄</span>
                          <span className="stat-item pending">{driverStats.pending} ⏳</span>
                        </p>
                      </div>
                    </div>
                    <div className="driver-right">
                      <div className="revenue-info">
                        <span className="revenue-label">รายรับ</span>
                        <span className="revenue-value">฿{driverStats.revenue.toLocaleString()}</span>
                      </div>
                      <ChevronDown 
                        size={20} 
                        className={`chevron-icon ${isExpanded ? 'rotated' : ''}`}
                      />
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="driver-jobs">
                      {data.jobs.map((job, idx) => (
                        <div key={job.id} className="job-row">
                          <div className="job-number">#{idx + 1}</div>
                          <div className="job-details">
                            <div className="job-customer-name">{job.customer_name}</div>
                            <div className="job-destination">📍 {job.destination}</div>
                          </div>
                          <div className="job-finance">
                            {job.actual_price > 0 && (
                              <span className="finance-badge income">+{job.actual_price.toLocaleString()}</span>
                            )}
                            {job.cost > 0 && (
                              <span className="finance-badge expense">-{job.cost.toLocaleString()}</span>
                            )}
                          </div>
                          <span className={`status-mini status-${job.status}`}>
                            {getStatusText(job.status)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="empty-state">
              <p>ไม่พบข้อมูลการทำงานของพนักงาน</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;