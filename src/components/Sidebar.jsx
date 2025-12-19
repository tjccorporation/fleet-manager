import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../supabaseClient";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Truck,
  Map,
  Navigation,
  LogOut,
  Menu,
  X
} from "lucide-react";
import "./Sidebar.css";

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const menuItems = [
    { path: "/", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/schedule", icon: CalendarDays, label: "ตารางงาน" },
    { path: "/drivers", icon: Users, label: "พนักงานขับรถ" },
    { path: "/vehicles", icon: Truck, label: "ยานพาหนะ" },
    { path: "/live-map", icon: Map, label: "แผนที่ GPS" },
    { path: "/driver-tracker", icon: Navigation, label: "ส่งพิกัด (คนขับ)" }
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Mobile Toggle Button */}
      <button 
        className="sidebar-toggle" 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle sidebar"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar Overlay (Mobile) */}
      {isOpen && <div className="sidebar-overlay" onClick={() => setIsOpen(false)} />}

      {/* Sidebar */}
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <span className="logo-icon">🚛</span>
            <h2 className="sidebar-title">Fleet Manager</h2>
          </div>
          <button 
            className="sidebar-close"
            onClick={() => setIsOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <ul className="sidebar-menu">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              
              return (
                <li key={item.path} className={`menu-item ${active ? "active" : ""}`}>
                  <Link 
                    to={item.path}
                    className="menu-link"
                    onClick={() => setIsOpen(false)}
                  >
                    <span className="menu-icon">
                      <Icon size={20} />
                    </span>
                    <span className="menu-label">{item.label}</span>
                    {active && <span className="active-indicator" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <button 
            className="logout-btn" 
            onClick={handleLogout}
            title="ออกจากระบบ"
          >
            <LogOut size={20} />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;