import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import PermissionWrapper from '../components/PermissionWrapper';
import { exportToExcel } from '../utils/excel';

const STATUS_LABELS = {
  AVAILABLE: 'Rảnh',
  ON_TRIP: 'Đang chạy chuyến',
  OFF_DUTY: 'Nghỉ phép'
};

const Drivers = () => {
  const [drivers, setDrivers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const size = 10;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '', phone: '', cccd: '', licenseNo: '', licenseExpiry: '', status: 'AVAILABLE'
  });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchDrivers(currentPage);
  }, [search, statusFilter, currentPage]);

  const fetchDrivers = async (page = 0) => {
    setIsLoading(true);
    try {
      const response = await api.get('/drivers', {
        params: {
          paginate: true,
          search: search,
          status: statusFilter || undefined,
          page: page,
          size: size
        },
        skipLoading: true
      });
      const pageData = response.data.data;
      setDrivers(pageData.content || []);
      setTotalPages(pageData.totalPages || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error fetching drivers', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    if (currentPage === 0 && search === searchInput && statusFilter === statusInput) {
      fetchDrivers(0);
    } else {
      setSearch(searchInput);
      setStatusFilter(statusInput);
      setCurrentPage(0);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const openCreateModal = () => {
    setFormData({ fullName: '', phone: '', cccd: '', licenseNo: '', licenseExpiry: '', status: 'AVAILABLE' });
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (driver) => {
    setFormData({
      ...driver,
      licenseExpiry: driver.licenseExpiry ? driver.licenseExpiry.substring(0, 10) : ''
    });
    setEditingId(driver.id);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/drivers/${editingId}`, formData);
      } else {
        await api.post('/drivers', formData);
      }
      setIsModalOpen(false);
      fetchDrivers(currentPage);
    } catch (error) {
      console.error('Error saving driver', error);
      toast.error('Có lỗi xảy ra khi lưu tài xế');
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Bạn có chắc chắn muốn xóa tài xế này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/drivers/${id}`);
        fetchDrivers(currentPage);
      } catch (error) {
        console.error('Error deleting driver', error);
        toast.error('Có lỗi xảy ra khi xóa tài xế');
      }
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Tài xế</h2>
        <PermissionWrapper required="DRIVER_CREATE">
          <button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            + Thêm Tài xế
          </button>
        </PermissionWrapper>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Tên tài xế, SĐT..." 
          className="border border-gray-300 rounded-md px-4 py-2 w-full sm:w-1/3 focus:outline-none focus:border-blue-500"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <select 
          className="border border-gray-300 rounded-md px-4 py-2 w-full sm:w-48 focus:outline-none focus:border-blue-500"
          value={statusInput}
          onChange={(e) => setStatusInput(e.target.value)}
        >
          <option value="">-- Tất cả trạng thái --</option>
          <option value="AVAILABLE">Rảnh</option>
          <option value="ON_TRIP">Đang chạy chuyến</option>
          <option value="OFF_DUTY">Nghỉ phép</option>
        </select>
        <button onClick={handleSearch} className="bg-gray-800 text-white px-4 py-2 rounded-md hover:bg-gray-700">
          Tìm kiếm
        </button>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm">
              <th className="p-3 font-semibold">Họ tên</th>
              <th className="p-3 font-semibold">Số điện thoại</th>
              <th className="p-3 font-semibold">Hạng bằng</th>
              <th className="p-3 font-semibold">Trạng thái</th>
              <th className="p-3 font-semibold">Ngày hết hạn bằng</th>
              <th className="p-3 font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan="6" className="p-4 text-center text-gray-500">Đang tải...</td></tr>
            ) : drivers.length === 0 ? (
              <tr><td colSpan="6" className="p-4 text-center text-gray-500">Chưa có dữ liệu</td></tr>
            ) : (
              drivers.map(d => (
                <tr key={d.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  <td className="p-3 font-medium">{d.fullName}</td>
                  <td className="p-3">{d.phone}</td>
                  <td className="p-3">{d.licenseNo}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      d.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' : 
                      d.status === 'ON_TRIP' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {STATUS_LABELS[d.status] || d.status}
                    </span>
                  </td>
                  <td className="p-3">{d.licenseExpiry ? new Date(d.licenseExpiry).toLocaleDateString('vi-VN') : ''}</td>
                  <td className="p-3">
                    <PermissionWrapper required="DRIVER_UPDATE">
                      <button onClick={() => openEditModal(d)} className="text-blue-600 hover:underline mr-3">Sửa</button>
                    </PermissionWrapper>
                    <PermissionWrapper required="DRIVER_DELETE">
                      <button onClick={() => handleDelete(d.id)} className="text-red-600 hover:underline">Xóa</button>
                    </PermissionWrapper>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-between items-center mt-4 text-sm text-gray-600">
          <button onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))} disabled={currentPage === 0} className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50">Trước</button>
          <span className="text-sm">Trang {currentPage + 1} / {totalPages}</span>
          <button onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))} disabled={currentPage >= totalPages - 1} className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50">Sau</button>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? 'Sửa Tài xế' : 'Thêm Tài xế'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Họ và tên</label>
            <input type="text" name="fullName" value={formData.fullName} onChange={handleInputChange} required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Số điện thoại</label>
            <input type="text" name="phone" value={formData.phone} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">CCCD</label>
            <input type="text" name="cccd" value={formData.cccd} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Số/Hạng bằng lái</label>
            <input type="text" name="licenseNo" value={formData.licenseNo} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Hạn bằng lái</label>
            <input type="date" name="licenseExpiry" value={formData.licenseExpiry} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Trạng thái</label>
            <select name="status" value={formData.status} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2">
              <option value="AVAILABLE">Sẵn sàng (AVAILABLE)</option>
              <option value="ON_TRIP">Đang chạy (ON_TRIP)</option>
              <option value="INACTIVE">Nghỉ (INACTIVE)</option>
            </select>
          </div>
          <div className="flex justify-end pt-4 border-t border-gray-200">
            <button type="button" onClick={() => setIsModalOpen(false)} className="mr-3 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50">Hủy</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Lưu</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Drivers;
