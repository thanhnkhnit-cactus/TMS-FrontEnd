import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Truck, Package, Users, LayoutDashboard, Settings, LogOut, Bell, Search, User as UserIcon, Menu, X } from 'lucide-react';
import PermissionWrapper from '../components/PermissionWrapper';
import { useAuth } from '../context/AuthContext';

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const isActive = (path) => location.pathname.startsWith(path);

  const NavItem = ({ to, icon: Icon, children, required }) => {
    const active = isActive(to);
    const linkContent = (
      <Link 
        to={to} 
        onClick={() => setIsSidebarOpen(false)}
        className={`flex items-center px-6 py-3 my-1 mx-3 rounded-xl transition-all duration-200 ${
          active 
            ? 'bg-blue-600 text-white shadow-md' 
            : 'text-gray-400 hover:bg-gray-800 hover:text-white'
        }`}
      >
        <Icon className="mr-3" size={20} strokeWidth={active ? 2.5 : 2} /> 
        <span className="font-medium">{children}</span>
      </Link>
    );

    if (required) {
      return <PermissionWrapper required={required}>{linkContent}</PermissionWrapper>;
    }
    return linkContent;
  };

  return (
    <div className="flex h-screen bg-gray-50 font-sans overflow-hidden">
      
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-gray-900/50 z-20 md:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      {/* Sidebar - Modern Dark Theme */}
      <aside className={`fixed inset-y-0 left-0 w-64 bg-gray-900 text-white flex flex-col shadow-xl z-30 transform transition-transform duration-300 md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/30">
              <Truck className="text-white" size={24} />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">TMS Admin</span>
          </div>
          <button className="md:hidden text-gray-400 hover:text-white" onClick={() => setIsSidebarOpen(false)}>
            <X size={24} />
          </button>
        </div>
        
        <div className="px-6 mb-4 mt-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Menu chính</p>
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin">
          <NavItem to="/dashboard" icon={LayoutDashboard}>Dashboard</NavItem>
          <NavItem to="/orders" icon={Package} required="ORDER_READ">Quản lý Đơn</NavItem>
          <NavItem to="/locations" icon={Package} required="LOCATION_READ">Địa điểm Xuất hàng</NavItem>
          {/* <NavItem to="/trip-management" icon={Truck} required="TRIP_READ">Quản lý Chuyến xe</NavItem> */}
          {/* <NavItem to="/trips" icon={Truck} required="TRIP_READ">Điều phối Xe</NavItem> */}
          <NavItem to="/vehicles" icon={Truck} required="VEHICLE_READ">Quản lý Xe</NavItem>
          <NavItem to="/drivers" icon={Users} required="DRIVER_READ">Quản lý Tài xế</NavItem>
          <NavItem to="/customers" icon={Users} required="CUSTOMER_READ">Khách hàng</NavItem>
          
          {(user?.permissions?.includes('EXPENSE_READ') || user?.permissions?.includes('INVOICE_READ')) && (
            <div className="px-6 mt-8 mb-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Tài chính & Kế toán</p>
            </div>
          )}
          <NavItem to="/expenses" icon={Settings} required="EXPENSE_READ">Chi phí</NavItem>
          <NavItem to="/invoices" icon={Settings} required="INVOICE_READ">Hóa đơn & Công nợ</NavItem>

          {(user?.permissions?.includes('USER_READ') || user?.permissions?.includes('ROLE_READ')) && (
            <div className="px-6 mt-8 mb-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Cấu hình Hệ thống</p>
            </div>
          )}
          <NavItem to="/users" icon={Users} required="USER_READ">Người dùng</NavItem>
          <NavItem to="/roles" icon={Users} required="ROLE_READ">Vai trò</NavItem>
        </nav>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Header - Modern White Theme */}
        <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-4 md:px-8 z-10">
          
          <div className="flex items-center gap-4">
            {/* Hamburger Menu (Mobile Only) */}
            <button 
              className="md:hidden text-gray-600 hover:text-gray-900 bg-gray-100 p-2 rounded-lg"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>


          </div>

          <div className="flex items-center gap-3 md:gap-6">
            <div className="hidden md:block h-8 w-px bg-gray-200"></div>

            <div className="flex items-center gap-3">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-sm font-semibold text-gray-800">{user?.username || 'Admin'}</span>
                <span className="text-xs font-medium text-gray-500">{user?.role || 'Administrator'}</span>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center border-2 border-white shadow-sm cursor-pointer hover:shadow-md transition-all">
                <UserIcon size={18} className="md:w-5 md:h-5" />
              </div>
            </div>

            <button 
              onClick={logout}
              className="flex items-center justify-center p-2 md:px-4 md:py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors md:ml-2"
              title="Đăng xuất"
            >
              <LogOut size={18} />
              <span className="hidden md:inline ml-2">Đăng xuất</span>
            </button>
          </div>
        </header>

        {/* Content area */}
        <div className="flex-1 overflow-auto p-4 md:p-8">
          <div className="w-full">
            <Outlet key={location.pathname} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
