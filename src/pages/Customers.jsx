import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import PermissionWrapper from '../components/PermissionWrapper';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    customerCode: '', name: '', phone: '', email: '', address: '', customerType: 'NEW', debtLimit: 0
  });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchCustomers();
  }, [page, search]);

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`/customers?page=${page}&size=10&search=${search}`, { skipLoading: true });
      if (response.data.success) {
        setCustomers(response.data.data.content || []);
        setTotalPages(response.data.data.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching customers', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    if (page === 0 && search === searchInput) {
      fetchCustomers();
    } else {
      setPage(0);
      setSearch(searchInput);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const openCreateModal = () => {
    setFormData({ customerCode: '', name: '', phone: '', email: '', address: '', customerType: 'NEW', debtLimit: 0 });
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (customer) => {
    setFormData(customer);
    setEditingId(customer.id);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/customers/${editingId}`, formData);
      } else {
        await api.post('/customers', formData);
      }
      localStorage.removeItem('tms_customers_cache'); // Clear cache
      setIsModalOpen(false);
      fetchCustomers();
    } catch (error) {
      console.error('Error saving customer', error);
      toast.error('Thiếu trường bắt buộc hoặc có lỗi xảy ra');
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Bạn có chắc chắn muốn xóa khách hàng này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/customers/${id}`);
        localStorage.removeItem('tms_customers_cache'); // Clear cache
        fetchCustomers();
      } catch (error) {
        console.error('Error deleting customer', error);
      }
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Khách hàng</h2>
        <PermissionWrapper required="CUSTOMER_CREATE">
          <button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            + Thêm khách hàng
          </button>
        </PermissionWrapper>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Nhập mã, tên hoặc sđt KH..." 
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
              <th className="p-3 font-semibold">Mã KH</th>
              <th className="p-3 font-semibold">Tên Khách hàng</th>
              <th className="p-3 font-semibold">Số điện thoại</th>
              <th className="p-3 font-semibold">Địa chỉ</th>
              <th className="p-3 font-semibold">Công nợ hiện tại</th>
              <th className="p-3 font-semibold">Loại khách</th>
              <th className="p-3 font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan="6" className="p-4 text-center text-gray-500">Đang tải...</td></tr>
            ) : customers.length === 0 ? (
              <tr><td colSpan="6" className="p-4 text-center text-gray-500">Không có dữ liệu</td></tr>
            ) : (
              customers.map(c => (
                <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  <td className="p-3 font-medium text-blue-600">{c.customerCode}</td>
                  <td className="p-3 font-medium">{c.name}</td>
                  <td className="p-3">{c.phone}</td>
                  <td className="p-3 text-gray-600">{c.address || '-'}</td>
                  <td className="p-3 text-red-600">{c.currentDebt?.toLocaleString('vi-VN')} đ</td>
                  <td className="p-3">
                    <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded-full text-xs font-medium">
                      {c.customerType}
                    </span>
                  </td>
                  <td className="p-3">
                    <PermissionWrapper required="CUSTOMER_UPDATE">
                      <button onClick={() => openEditModal(c)} className="text-blue-600 hover:underline mr-3">Sửa</button>
                    </PermissionWrapper>
                    <PermissionWrapper required="CUSTOMER_DELETE">
                      <button onClick={() => handleDelete(c.id)} className="text-red-600 hover:underline">Xóa</button>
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
          <div>Trang {page + 1} / {totalPages}</div>
          <div className="flex gap-2">
            <button disabled={page === 0} onClick={() => setPage(page - 1)} className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Trước</button>
            <button disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)} className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Sau</button>
          </div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? 'Sửa Khách Hàng' : 'Thêm Khách Hàng'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Mã KH <span className="text-red-500">*</span></label>
              <input type="text" name="customerCode" value={formData.customerCode} onChange={handleInputChange} required className="w-full border rounded p-2 focus:ring focus:ring-blue-200 invalid:[&:not(:placeholder-shown):not(:focus)]:border-red-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Tên KH <span className="text-red-500">*</span></label>
              <input type="text" name="name" value={formData.name} onChange={handleInputChange} required className="w-full border rounded p-2 focus:ring focus:ring-blue-200 invalid:[&:not(:placeholder-shown):not(:focus)]:border-red-500" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Số điện thoại</label>
              <input type="text" name="phone" value={formData.phone} onChange={handleInputChange} className="w-full border rounded p-2 focus:ring focus:ring-blue-200" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Loại khách</label>
              <select name="customerType" value={formData.customerType} onChange={handleInputChange} className="w-full border rounded p-2 focus:ring focus:ring-blue-200">
                <option value="NEW">Khách mới</option>
                <option value="OLD">Khách cũ</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Địa chỉ</label>
              <input type="text" name="address" value={formData.address || ''} onChange={handleInputChange} className="w-full border rounded p-2 focus:ring focus:ring-blue-200" />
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

export default Customers;
