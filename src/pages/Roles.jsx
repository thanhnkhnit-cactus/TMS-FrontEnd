import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import PermissionWrapper from '../components/PermissionWrapper';

const MODULES = [
  { code: 'USER', name: 'Người dùng' },
  { code: 'ROLE', name: 'Vai trò' },
  { code: 'CUSTOMER', name: 'Khách hàng' },
  { code: 'ORDER', name: 'Đơn hàng' },
  { code: 'LOCATION', name: 'Địa điểm' },
  // { code: 'TRIP', name: 'Chuyến đi' },
  { code: 'VEHICLE', name: 'Phương tiện' },
  { code: 'DRIVER', name: 'Tài xế' },
  { code: 'EXPENSE', name: 'Chi phí' },
  { code: 'INVOICE', name: 'Hóa đơn' }
];

const ACTIONS = [
  { code: 'READ', name: 'Xem' },
  { code: 'CREATE', name: 'Tạo mới' },
  { code: 'UPDATE', name: 'Sửa' },
  { code: 'DELETE', name: 'Xóa' },
  { code: 'APPROVE', name: 'Duyệt' }
];

const Roles = () => {
  const [roles, setRoles] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentRole, setCurrentRole] = useState(null);

  useEffect(() => {
    fetchRoles();
  }, [page, search]);

  const fetchRoles = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`/roles?page=${page}&size=10&search=${search}`, { skipLoading: true });
      if (response.data.success) {
        setRoles(response.data.data.content);
        setTotalPages(response.data.data.totalPages);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    if (page === 0 && search === searchInput) {
      fetchRoles();
    } else {
      setPage(0); // Reset về trang 1
      setSearch(searchInput);
    }
  };

  const openModal = (role = null) => {
    setCurrentRole(role || { roleCode: '', roleName: '', permissions: [] });
    setIsModalOpen(true);
  };

  const togglePermission = (moduleCode, actionCode) => {
    const perm = `${moduleCode}_${actionCode}`;
    setCurrentRole(prev => {
      const perms = prev.permissions || [];
      if (perms.includes(perm)) {
        return { ...prev, permissions: perms.filter(p => p !== perm) };
      } else {
        return { ...prev, permissions: [...perms, perm] };
      }
    });
  };

  const saveRole = async (e) => {
    e.preventDefault();
    try {
      if (currentRole.id) {
        await api.put(`/roles/${currentRole.id}`, currentRole);
      } else {
        await api.post('/roles', currentRole);
      }
      setIsModalOpen(false);
      fetchRoles();
    } catch (error) {
      console.error("Lỗi khi lưu vai trò", error);
      toast.error("Thiếu trường bắt buộc hoặc lỗi hệ thống!");
    }
  };

  const deleteRole = async (id) => {
    const result = await Swal.fire({
      title: 'Bạn có chắc muốn xóa vai trò này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/roles/${id}`);
        fetchRoles();
      } catch (error) {
        console.error(error);
      }
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Vai trò & Quyền hạn</h2>
        <PermissionWrapper required="ROLE_CREATE">
          <button onClick={() => openModal()} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            + Tạo Vai trò
          </button>
        </PermissionWrapper>
      </div>

      {/* Thanh Tìm kiếm */}
      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Nhập mã hoặc tên vai trò..." 
          className="border border-gray-300 rounded-md px-4 py-2 w-full sm:w-1/3 focus:outline-none focus:border-blue-500"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button onClick={handleSearch} className="bg-gray-800 text-white px-4 py-2 rounded-md hover:bg-gray-700">
          Tìm kiếm
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm">
              <th className="p-3 font-semibold">Mã Vai trò</th>
              <th className="p-3 font-semibold">Tên hiển thị</th>
              <th className="p-3 font-semibold">Số quyền (Permissions)</th>
              <th className="p-3 font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan="4" className="p-4 text-center text-gray-500">Đang tải dữ liệu...</td></tr>
            ) : roles.length === 0 ? (
              <tr><td colSpan="4" className="p-4 text-center text-gray-500">Chưa có dữ liệu</td></tr>
            ) : (
              roles.map(r => (
                <tr key={r.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  <td className="p-3 font-medium text-blue-600">{r.roleCode}</td>
                  <td className="p-3">{r.roleName}</td>
                  <td className="p-3">{r.permissions?.length || 0} quyền</td>
                  <td className="p-3">
                    <PermissionWrapper required="ROLE_UPDATE">
                      <button onClick={() => openModal(r)} className="text-blue-600 hover:underline mr-3">Phân quyền</button>
                    </PermissionWrapper>
                    <PermissionWrapper required="ROLE_DELETE">
                      <button onClick={() => deleteRole(r.id)} className="text-red-600 hover:underline">Xóa</button>
                    </PermissionWrapper>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Phân trang */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center mt-6 text-sm text-gray-600">
          <div>Trang {page + 1} / {totalPages}</div>
          <div className="flex gap-2">
            <button disabled={page === 0} onClick={() => setPage(page - 1)} className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Trước</button>
            <button disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)} className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Sau</button>
          </div>
        </div>
      )}

      {/* Modal Matrix */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={currentRole?.id ? "Sửa Vai trò" : "Tạo Vai trò"}>
        <form onSubmit={saveRole} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mã Vai trò <span className="text-red-500">*</span></label>
              <input required type="text" className="w-full border rounded p-2 focus:ring focus:ring-blue-200 invalid:[&:not(:placeholder-shown):not(:focus)]:border-red-500" value={currentRole?.roleCode || ''} onChange={e => setCurrentRole({...currentRole, roleCode: e.target.value})} placeholder="VD: ADMIN, KHO..." />
              <p className="hidden text-red-500 text-xs mt-1 invalid-feedback">Trường này là bắt buộc</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên Vai trò <span className="text-red-500">*</span></label>
              <input required type="text" className="w-full border rounded p-2 focus:ring focus:ring-blue-200 invalid:[&:not(:placeholder-shown):not(:focus)]:border-red-500" value={currentRole?.roleName || ''} onChange={e => setCurrentRole({...currentRole, roleName: e.target.value})} placeholder="VD: Quản trị viên..." />
            </div>
          </div>
          
          <div className="mt-6">
            <h3 className="font-semibold text-gray-800 mb-4">Ma trận Phân quyền (Quyền hạn)</h3>
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-center text-sm border-collapse whitespace-nowrap">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="p-3 border-b border-r text-left w-1/4">Phân hệ (Menu)</th>
                    {ACTIONS.map(action => (
                      <th key={action.code} className="p-3 border-b border-r font-medium text-gray-600">{action.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MODULES.map(module => (
                    <tr key={module.code} className="border-b hover:bg-blue-50">
                      <td className="p-3 border-r text-left font-medium text-gray-700">{module.name}</td>
                      {ACTIONS.map(action => {
                        const permString = `${module.code}_${action.code}`;
                        const isChecked = currentRole?.permissions?.includes(permString);
                        return (
                          <td key={action.code} className="p-3 border-r">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 text-blue-600 rounded cursor-pointer"
                              checked={isChecked || false}
                              onChange={() => togglePermission(module.code, action.code)}
                            />
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t mt-6">
            <button type="button" onClick={() => setIsModalOpen(false)} className="mr-3 px-4 py-2 border rounded hover:bg-gray-50">Hủy</button>
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Lưu</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Roles;
