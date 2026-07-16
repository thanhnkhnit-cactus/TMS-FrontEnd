import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import Select from 'react-select';
import PermissionWrapper from '../components/PermissionWrapper';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const [isLoading, setIsLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, [page, search]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`/users?page=${page}&size=10&search=${search}`, { skipLoading: true });
      if (response.data.success) {
        setUsers(response.data.data.content);
        setTotalPages(response.data.data.totalPages);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await api.get('/roles/all', { skipLoading: true });
      if (response.data.success) {
        setRoles(response.data.data);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleSearch = () => {
    if (page === 0 && search === searchInput) {
      fetchUsers();
    } else {
      setPage(0);
      setSearch(searchInput);
    }
  };

  const openModal = (user = null) => {
    setCurrentUser(user || { username: '', email: '', phone: '', status: true, role: null });
    setIsModalOpen(true);
  };

  const saveUser = async (e) => {
    e.preventDefault();
    try {
      if (currentUser.id) {
        await api.put(`/users/${currentUser.id}`, currentUser);
      } else {
        await api.post('/users', currentUser);
      }
      setIsModalOpen(false);
      fetchUsers();
    } catch (error) {
      console.error("Error saving user", error);
      toast.error("Lỗi khi lưu người dùng. Vui lòng kiểm tra lại thông tin!");
    }
  };

  const deleteUser = async (id) => {
    const result = await Swal.fire({
      title: 'Bạn có chắc muốn xóa người dùng này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/users/${id}`);
        fetchUsers();
      } catch (error) {
        console.error(error);
      }
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Người dùng</h2>
        <PermissionWrapper required="USER_CREATE">
          <button onClick={() => openModal()} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            + Tạo User
          </button>
        </PermissionWrapper>
      </div>

      {/* Thanh Tìm kiếm */}
      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Tên đăng nhập hoặc Email..." 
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
              <th className="p-3 font-semibold">Tài khoản</th>
              <th className="p-3 font-semibold">Liên hệ</th>
              <th className="p-3 font-semibold">Vai trò</th>
              <th className="p-3 font-semibold">Trạng thái</th>
              <th className="p-3 font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan="5" className="p-4 text-center text-gray-500">Đang tải dữ liệu...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan="5" className="p-4 text-center text-gray-500">Không có dữ liệu</td></tr>
            ) : (
              users.map(u => (
                <tr key={u.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  <td className="p-3 font-medium text-blue-600">{u.username}</td>
                  <td className="p-3">
                    <div>{u.email}</div>
                    <div className="text-xs text-gray-500">{u.phone}</div>
                  </td>
                  <td className="p-3 font-semibold text-gray-700">{u.role?.roleName || 'Chưa gán'}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${u.status ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {u.status ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </td>
                  <td className="p-3">
                    <PermissionWrapper required="USER_UPDATE">
                      <button onClick={() => openModal(u)} className="text-blue-600 hover:underline mr-3">Sửa</button>
                    </PermissionWrapper>
                    <PermissionWrapper required="USER_DELETE">
                      <button onClick={() => deleteUser(u.id)} className="text-red-600 hover:underline">Xóa</button>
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

      {/* Modal User */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={currentUser?.id ? "Sửa người dùng" : "Thêm người dùng"}>
        <form onSubmit={saveUser} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên đăng nhập <span className="text-red-500">*</span></label>
              <input required type="text" className="w-full border rounded p-2 focus:ring focus:ring-blue-200 invalid:[&:not(:placeholder-shown):not(:focus)]:border-red-500" value={currentUser?.username || ''} onChange={e => setCurrentUser({...currentUser, username: e.target.value})} />
              <p className="hidden text-red-500 text-xs mt-1 invalid-feedback">Trường này là bắt buộc</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mật khẩu</label>
              <input type="password" placeholder={currentUser?.id ? "Để trống nếu không muốn đổi" : "Mặc định: 123456"} className="w-full border rounded p-2 focus:ring focus:ring-blue-200" value={currentUser?.passwordHash || ''} onChange={e => setCurrentUser({...currentUser, passwordHash: e.target.value})} />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" className="w-full border rounded p-2 focus:ring focus:ring-blue-200" value={currentUser?.email || ''} onChange={e => setCurrentUser({...currentUser, email: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
              <input type="text" className="w-full border rounded p-2 focus:ring focus:ring-blue-200" value={currentUser?.phone || ''} onChange={e => setCurrentUser({...currentUser, phone: e.target.value})} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vai trò <span className="text-red-500">*</span></label>
              <Select
                options={roles.map(r => ({ value: r.id, label: r.roleName }))}
                value={currentUser?.role?.id ? { value: currentUser.role.id, label: roles.find(r => r.id == currentUser.role.id)?.roleName } : null}
                onChange={(selected) => setCurrentUser({...currentUser, role: { id: selected ? selected.value : null }})}
                placeholder="-- Chọn vai trò --"
                isClearable
                isSearchable
                required
                styles={{ control: (base) => ({ ...base, minHeight: '42px', borderColor: '#d1d5db', marginTop: '0.25rem' }) }}
              />
              <p className="hidden text-red-500 text-xs mt-1 invalid-feedback">Trường này là bắt buộc</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
              <div className="flex items-center h-10">
                <input type="checkbox" className="w-4 h-4 text-blue-600 rounded" checked={currentUser?.status || false} onChange={e => setCurrentUser({...currentUser, status: e.target.checked})} />
                <span className="ml-2 text-sm text-gray-700">Hoạt động</span>
              </div>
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

export default Users;
