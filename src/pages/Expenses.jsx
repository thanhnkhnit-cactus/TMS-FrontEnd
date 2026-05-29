import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import PermissionWrapper from '../components/PermissionWrapper';
import { NumericFormat } from 'react-number-format';
import { exportToExcel } from '../utils/excel';
import Select from 'react-select';

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const size = 10;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    vehicleId: '', tripId: '', expenseType: 'FUEL', amount: 0, notes: '',
    expenseDate: new Date().toISOString().split('T')[0], attachmentUrl: ''
  });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchExpenses(currentPage);
  }, []);

  const fetchExpenses = async (page = 0) => {
    setIsLoading(true);
    try {
      const response = await api.get('/expenses', {
        params: {
          paginate: true,
          search: searchInput,
          page: page,
          size: size
        },
        skipLoading: true
      });
      const pageData = response.data.data;
      setExpenses(pageData.content || []);
      setTotalPages(pageData.totalPages || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error fetching expenses', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTripsAndVehicles = async () => {
    try {
      const [tripsRes, vehiclesRes] = await Promise.all([
        api.get('/trips', { skipLoading: true }),
        api.get('/vehicles', { skipLoading: true })
      ]);
      setTrips(tripsRes.data.data || []);
      setVehicles(vehiclesRes.data.data || []);
    } catch (error) {
      console.error('Error fetching dependencies', error);
    }
  };

  const handleSearch = () => {
    fetchExpenses(0);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const openCreateModal = () => {
    setFormData({ vehicleId: '', tripId: '', expenseType: 'FUEL', amount: 0, notes: '', expenseDate: new Date().toISOString().split('T')[0], attachmentUrl: '' });
    setEditingId(null);
    setIsModalOpen(true);
    if (trips.length === 0 || vehicles.length === 0) fetchTripsAndVehicles();
  };

  const openEditModal = (expense) => {
    setFormData({
      vehicleId: expense.vehicle?.id || '',
      tripId: expense.trip?.id || '',
      expenseType: expense.expenseType,
      amount: expense.amount,
      notes: expense.notes,
      expenseDate: expense.expenseDate ? expense.expenseDate.substring(0, 10) : new Date().toISOString().split('T')[0],
      attachmentUrl: expense.attachmentUrl || ''
    });
    setEditingId(expense.id);
    setIsModalOpen(true);
    if (trips.length === 0 || vehicles.length === 0) fetchTripsAndVehicles();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        vehicle: { id: formData.vehicleId },
        trip: formData.tripId ? { id: formData.tripId } : null,
        expenseType: formData.expenseType,
        amount: formData.amount,
        notes: formData.notes,
        expenseDate: formData.expenseDate,
        attachmentUrl: formData.attachmentUrl
      };

      if (editingId) {
        await api.put(`/expenses/${editingId}`, payload);
      } else {
        await api.post('/expenses', payload);
      }
      setIsModalOpen(false);
      fetchExpenses(currentPage);
    } catch (error) {
      console.error('Error saving expense', error);
      toast.error('Có lỗi xảy ra khi lưu chi phí');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const data = new FormData();
    data.append('file', file);

    try {
      const res = await api.post('/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        setFormData({ ...formData, attachmentUrl: res.data.data.url });
      }
    } catch (error) {
      console.error('Lỗi upload file', error);
      toast.error('Không thể upload chứng từ.');
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Bạn có chắc chắn muốn xóa ghi nhận chi phí này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/expenses/${id}`);
        fetchExpenses(currentPage);
      } catch (error) {
        console.error('Error deleting expense', error);
        toast.error('Có lỗi xảy ra khi xóa');
      }
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/expenses', {
        params: { paginate: true, search: searchInput, page: 0, size: 1000 },
        skipLoading: true
      });
      const data = response.data.data.content || [];
      const exportData = data.map(e => ({
        'Biển số xe': e.vehicle?.plateNumber || 'N/A',
        'Mã chuyến': e.trip?.tripCode || '-',
        'Loại chi phí': e.expenseType,
        'Số tiền': e.amount,
        'Ngày chi phí': e.expenseDate ? new Date(e.expenseDate).toLocaleDateString('vi-VN') : '',
        'Ghi chú': e.notes,
        'Ngày tạo': new Date(e.createdAt).toLocaleString('vi-VN')
      }));
      exportToExcel(exportData, 'ChiPhiVanHanh');
    } catch (error) {
      toast.error('Không thể xuất Excel');
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Chi phí vận hành</h2>
        <div className="flex gap-2">
          <button onClick={handleExport} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            Xuất Excel
          </button>
          <PermissionWrapper required="EXPENSE_CREATE">
            <button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
              + Ghi nhận chi phí
            </button>
          </PermissionWrapper>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Mã chuyến xe, Loại chi phí..." 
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
              <th className="p-3 font-semibold">Biển số Xe</th>
              <th className="p-3 font-semibold">Chuyến xe</th>
              <th className="p-3 font-semibold">Loại chi phí</th>
              <th className="p-3 font-semibold">Số tiền</th>
              <th className="p-3 font-semibold">Ngày chi phí</th>
              <th className="p-3 font-semibold">Chứng từ</th>
              <th className="p-3 font-semibold">Ghi chú</th>
              <th className="p-3 font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan="8" className="p-4 text-center text-gray-500">Đang tải...</td></tr>
            ) : expenses.length === 0 ? (
              <tr><td colSpan="8" className="p-4 text-center text-gray-500">Chưa có dữ liệu chi phí</td></tr>
            ) : (
              expenses.map(e => (
                <tr key={e.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  <td className="p-3 font-bold text-gray-800">{e.vehicle?.plateNumber || 'N/A'}</td>
                  <td className="p-3 font-medium text-blue-600">{e.trip?.tripCode || '-'}</td>
                  <td className="p-3">
                    <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-medium">
                      {e.expenseType}
                    </span>
                  </td>
                  <td className="p-3 font-medium text-red-600">{e.amount?.toLocaleString('vi-VN')} đ</td>
                  <td className="p-3">{e.expenseDate ? new Date(e.expenseDate).toLocaleDateString('vi-VN') : ''}</td>
                  <td className="p-3">
                    {e.attachmentUrl ? <a href={e.attachmentUrl.startsWith('http') ? e.attachmentUrl : `http://localhost:8080${e.attachmentUrl}`} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">Xem</a> : '-'}
                  </td>
                  <td className="p-3">{e.notes}</td>
                  <td className="p-3">
                    <PermissionWrapper required="EXPENSE_UPDATE">
                      <button onClick={() => openEditModal(e)} className="text-blue-600 hover:underline mr-3">Sửa</button>
                    </PermissionWrapper>
                    <PermissionWrapper required="EXPENSE_DELETE">
                      <button onClick={() => handleDelete(e.id)} className="text-red-600 hover:underline">Xóa</button>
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
          <div>
            Trang {currentPage + 1} / {totalPages}
          </div>
          <div className="flex gap-1">
            <button 
              disabled={currentPage === 0} 
              onClick={() => fetchExpenses(currentPage - 1)}
              className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50"
            >
              Trước
            </button>
            <button 
              disabled={currentPage === totalPages - 1} 
              onClick={() => fetchExpenses(currentPage + 1)}
              className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50"
            >
              Sau
            </button>
          </div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? 'Sửa Chi Phí' : 'Ghi Nhận Chi Phí Mới'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Chọn Xe</label>
            <Select
              options={vehicles.map(v => ({ value: v.id, label: v.plateNumber }))}
              value={formData.vehicleId ? { value: formData.vehicleId, label: vehicles.find(v => v.id == formData.vehicleId)?.plateNumber } : null}
              onChange={(selected) => setFormData({...formData, vehicleId: selected ? selected.value : ''})}
              placeholder="-- Chọn xe --"
              isClearable
              isSearchable
              required
              styles={{ control: (base) => ({ ...base, minHeight: '42px', borderColor: '#d1d5db', marginTop: '0.25rem' }) }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Loại chi phí</label>
            <select name="expenseType" value={formData.expenseType} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2">
              <option value="FUEL">Đổ xăng/Dầu</option>
              <option value="TOLL">Trạm thu phí</option>
              <option value="MAINTENANCE">Sửa chữa/Bảo dưỡng</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
          {(formData.expenseType === 'FUEL' || formData.expenseType === 'TOLL') && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Chuyến xe</label>
              <Select
                options={trips.filter(t => !formData.vehicleId || t.vehicle?.id == formData.vehicleId).map(t => ({ 
                  value: t.id, 
                  label: `${t.tripCode} (${t.status})` 
                }))}
                value={formData.tripId ? { 
                  value: formData.tripId, 
                  label: `${trips.find(t => t.id == formData.tripId)?.tripCode} (${trips.find(t => t.id == formData.tripId)?.status})` 
                } : null}
                onChange={(selected) => setFormData({...formData, tripId: selected ? selected.value : ''})}
                placeholder="-- Chọn chuyến xe --"
                isClearable
                isSearchable
                styles={{ control: (base) => ({ ...base, minHeight: '42px', borderColor: '#d1d5db', marginTop: '0.25rem' }) }}
              />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Số tiền (VNĐ)</label>
              <NumericFormat 
                value={formData.amount} 
                onValueChange={(values) => setFormData({ ...formData, amount: values.floatValue || 0 })}
                thousandSeparator=" "
                decimalSeparator="."
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Ngày phát sinh</label>
              <input type="date" name="expenseDate" value={formData.expenseDate} onChange={handleInputChange} required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Tải lên chứng từ</label>
            <input type="file" onChange={handleFileUpload} className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
            {formData.attachmentUrl && (
              <a href={formData.attachmentUrl.startsWith('http') ? formData.attachmentUrl : `http://localhost:8080${formData.attachmentUrl}`} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-500 hover:underline mt-2 inline-block">Xem chứng từ đã tải lên</a>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Ghi chú</label>
            <textarea name="notes" value={formData.notes} onChange={handleInputChange} rows={3} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"></textarea>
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

export default Expenses;
