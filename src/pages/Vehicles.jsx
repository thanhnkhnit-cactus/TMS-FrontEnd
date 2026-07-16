import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import PermissionWrapper from '../components/PermissionWrapper';
import { NumericFormat } from 'react-number-format';
import { exportToExcel } from '../utils/excel';

const STATUS_LABELS = {
  AVAILABLE: 'Rảnh',
  IN_USE: 'Đang chạy',
  MAINTENANCE: 'Bảo dưỡng'
};

const Vehicles = () => {
  const [vehicles, setVehicles] = useState([]);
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
    plateNumber: '', vehicleType: 'Tải thùng', capacityKg: 0, status: 'AVAILABLE', inspectionExpiry: '',
    codFeePerKm: 0, description: ''
  });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchVehicles(currentPage);
  }, [search, statusFilter, currentPage]);

  const fetchVehicles = async (page = 0) => {
    setIsLoading(true);
    try {
      const response = await api.get('/vehicles', {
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
      setVehicles(pageData.content || []);
      setTotalPages(pageData.totalPages || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error fetching vehicles', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    if (currentPage === 0 && search === searchInput && statusFilter === statusInput) {
      fetchVehicles(0);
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
    setFormData({ plateNumber: '', vehicleType: 'Tải thùng', capacityKg: 0, status: 'AVAILABLE', inspectionExpiry: '', codFeePerKm: 0, description: '' });
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (vehicle) => {
    setFormData({
      ...vehicle,
      inspectionExpiry: vehicle.inspectionExpiry ? vehicle.inspectionExpiry.substring(0, 10) : '',
      codFeePerKm: vehicle.codFeePerKm || 0,
      description: vehicle.description || ''
    });
    setEditingId(vehicle.id);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/vehicles/${editingId}`, formData);
      } else {
        await api.post('/vehicles', formData);
      }
      setIsModalOpen(false);
      fetchVehicles(currentPage);
    } catch (error) {
      console.error('Error saving vehicle', error);
      toast.error('Có lỗi xảy ra khi lưu xe');
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Bạn có chắc chắn muốn xóa xe này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/vehicles/${id}`);
        fetchVehicles(currentPage);
      } catch (error) {
        console.error('Error deleting vehicle', error);
      }
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/vehicles', {
        params: { paginate: true, search: search, status: statusFilter || undefined, page: 0, size: 1000 }
      });
      const data = response.data.data.content || [];
      const exportData = data.map(v => ({
        'Biển số': v.plateNumber,
        'Loại xe': v.vehicleType,
        'Tải trọng (Kg)': v.capacityKg,
        'Phí COD (VNĐ/Km)': v.codFeePerKm,
        'Trạng thái': v.status,
        'Hạn đăng kiểm': v.inspectionExpiry ? new Date(v.inspectionExpiry).toLocaleDateString('vi-VN') : '',
        'Mô tả': v.description
      }));
      exportToExcel(exportData, 'DanhSachXe');
    } catch (error) {
      toast.error('Không thể xuất Excel');
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Đội xe</h2>
        <div className="flex gap-2">
          <button onClick={handleExport} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            Xuất Excel
          </button>
          <PermissionWrapper required="VEHICLE_CREATE">
            <button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
              + Thêm Xe Mới
            </button>
          </PermissionWrapper>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Biển số, Loại xe..." 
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
          <option value="IN_USE">Đang chạy</option>
          <option value="MAINTENANCE">Bảo dưỡng</option>
        </select>
        <button onClick={handleSearch} className="bg-gray-800 text-white px-4 py-2 rounded-md hover:bg-gray-700">
          Tìm kiếm
        </button>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm">
              <th className="p-3 font-semibold">Biển số</th>
              <th className="p-3 font-semibold">Loại xe</th>
              <th className="p-3 font-semibold">Tải trọng (Kg)</th>
              <th className="p-3 font-semibold">Trạng thái</th>
              <th className="p-3 font-semibold">Hạn đăng kiểm</th>
              <th className="p-3 font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan="6" className="p-4 text-center text-gray-500">Đang tải...</td></tr>
            ) : vehicles.length === 0 ? (
              <tr><td colSpan="6" className="p-4 text-center text-gray-500">Chưa có dữ liệu</td></tr>
            ) : (
              vehicles.map(v => (
                <tr key={v.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  <td className="p-3 font-medium">{v.plateNumber}</td>
                  <td className="p-3">{v.vehicleType}</td>
                  <td className="p-3">{v.capacityKg}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      v.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' : 
                      v.status === 'IN_USE' ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {STATUS_LABELS[v.status] || v.status}
                    </span>
                  </td>
                  <td className="p-3">{v.inspectionExpiry ? new Date(v.inspectionExpiry).toLocaleDateString('vi-VN') : ''}</td>
                  <td className="p-3">
                    <PermissionWrapper required="VEHICLE_UPDATE">
                      <button onClick={() => openEditModal(v)} className="text-blue-600 hover:underline mr-3">Sửa</button>
                    </PermissionWrapper>
                    <PermissionWrapper required="VEHICLE_DELETE">
                      <button onClick={() => handleDelete(v.id)} className="text-red-600 hover:underline">Xóa</button>
                    </PermissionWrapper>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-between items-center mt-6 text-sm text-gray-600">
          <div>Trang {currentPage + 1} / {totalPages}</div>
          <div className="flex gap-2">
            <button disabled={currentPage === 0} onClick={() => setCurrentPage(currentPage - 1)} className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Trước</button>
            <button disabled={currentPage >= totalPages - 1} onClick={() => setCurrentPage(currentPage + 1)} className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Sau</button>
          </div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? 'Sửa Xe' : 'Thêm Xe'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Biển số</label>
            <input type="text" name="plateNumber" value={formData.plateNumber} onChange={handleInputChange} required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Loại xe</label>
            <select name="vehicleType" value={formData.vehicleType} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2">
              <option value="Tải thùng">Tải thùng</option>
              <option value="Tải lạnh">Tải lạnh</option>
              <option value="Container">Container</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Tải trọng (Kg)</label>
            <input type="number" name="capacityKg" value={formData.capacityKg} onChange={handleInputChange} required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Hạn đăng kiểm</label>
            <input type="date" name="inspectionExpiry" value={formData.inspectionExpiry} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Trạng thái</label>
            <select name="status" value={formData.status} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2">
              <option value="AVAILABLE">Sẵn sàng (AVAILABLE)</option>
              <option value="IN_USE">Đang chạy (IN_USE)</option>
              <option value="MAINTENANCE">Bảo trì (MAINTENANCE)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phí COD (VNĐ/Km)</label>
            <NumericFormat 
              value={formData.codFeePerKm} 
              onValueChange={(values) => setFormData({ ...formData, codFeePerKm: values.floatValue || 0 })}
              thousandSeparator=" "
              decimalSeparator="."
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Mô tả</label>
            <textarea name="description" value={formData.description} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" rows="2"></textarea>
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

export default Vehicles;
