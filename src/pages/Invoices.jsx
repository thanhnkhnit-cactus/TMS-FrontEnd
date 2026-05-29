import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import PermissionWrapper from '../components/PermissionWrapper';
import { NumericFormat } from 'react-number-format';
import { exportToExcel } from '../utils/excel';
import Select from 'react-select';

const STATUS_LABELS = {
  UNPAID: 'Chưa thanh toán',
  PARTIAL: 'Thanh toán một phần',
  PAID: 'Đã thanh toán',
  OVERDUE: 'Quá hạn'
};

const Invoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const size = 10;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    orderId: '', invoiceCode: '', totalAmount: 0, paidAmount: 0, status: 'UNPAID', dueDate: ''
  });
  const [editingId, setEditingId] = useState(null);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    fetchInvoices(currentPage);
  }, []);

  const fetchInvoices = async (page = 0) => {
    setIsLoading(true);
    try {
      const response = await api.get('/invoices', {
        params: {
          paginate: true,
          search: searchInput,
          page: page,
          size: size
        },
        skipLoading: true
      });
      const pageData = response.data.data;
      setInvoices(pageData.content || []);
      setTotalPages(pageData.totalPages || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error fetching invoices', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await api.get('/orders?size=1000');
      if (response.data.success) {
        setOrders(response.data.data.content || []);
      }
    } catch (error) {
      console.error('Error fetching orders', error);
    }
  };

  const handleSearch = () => {
    fetchInvoices(0);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const openCreateModal = () => {
    setFormData({ orderId: '', invoiceCode: '', totalAmount: 0, paidAmount: 0, status: 'UNPAID', dueDate: '' });
    setEditingId(null);
    setIsModalOpen(true);
    if (orders.length === 0) fetchOrders();
  };

  const openEditModal = (invoice) => {
    setFormData({
      orderId: invoice.order?.id || '',
      invoiceCode: invoice.invoiceCode || '',
      totalAmount: invoice.totalAmount || 0,
      paidAmount: invoice.paidAmount || 0,
      status: invoice.status || 'UNPAID',
      dueDate: invoice.dueDate ? invoice.dueDate.substring(0, 10) : ''
    });
    setEditingId(invoice.id);
    setIsModalOpen(true);
    if (orders.length === 0) fetchOrders();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        order: { id: formData.orderId },
        invoiceCode: formData.invoiceCode,
        totalAmount: formData.totalAmount,
        paidAmount: formData.paidAmount,
        status: formData.status,
        dueDate: formData.dueDate ? formData.dueDate + "T00:00:00" : null
      };

      if (editingId) {
        await api.put(`/invoices/${editingId}`, payload);
      } else {
        await api.post('/invoices', payload);
      }
      setIsModalOpen(false);
      fetchInvoices(currentPage);
    } catch (error) {
      console.error('Error saving invoice', error);
      toast.error('Có lỗi xảy ra khi lưu hóa đơn');
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Bạn có chắc chắn muốn xóa hóa đơn này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/invoices/${id}`);
        fetchInvoices(currentPage);
      } catch (error) {
        console.error('Error deleting invoice', error);
        toast.error('Có lỗi xảy ra khi xóa hóa đơn');
      }
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/invoices', {
        params: { paginate: true, search: searchInput, page: 0, size: 1000 }
      });
      const data = response.data.data.content || [];
      const exportData = data.map(inv => ({
        'Mã Hóa đơn': inv.invoiceCode,
        'Mã Đơn hàng': inv.order?.orderCode || 'N/A',
        'Tổng tiền': inv.totalAmount,
        'Đã thanh toán': inv.paidAmount,
        'Trạng thái': inv.status,
        'Hạn thanh toán': inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('vi-VN') : '',
        'Ngày tạo': new Date(inv.createdAt).toLocaleString('vi-VN')
      }));
      exportToExcel(exportData, 'DanhSachHoaDon');
    } catch (error) {
      toast.error('Không thể xuất Excel');
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Hóa đơn & Công nợ</h2>
        <div className="flex gap-2">
          <button onClick={handleExport} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            Xuất Excel
          </button>
          <PermissionWrapper required="INVOICE_CREATE">
            <button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
              + Tạo Hóa đơn
            </button>
          </PermissionWrapper>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Mã hóa đơn, Mã Đơn hàng..." 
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
              <th className="p-3 font-semibold">Mã Hóa đơn</th>
              <th className="p-3 font-semibold">Mã Đơn hàng</th>
              <th className="p-3 font-semibold">Khách hàng</th>
              <th className="p-3 font-semibold">Tổng tiền (COD)</th>
              <th className="p-3 font-semibold">Đã thanh toán</th>
              <th className="p-3 font-semibold">Trạng thái</th>
              <th className="p-3 font-semibold">Hạn thanh toán</th>
              <th className="p-3 font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan="8" className="p-4 text-center text-gray-500">Đang tải...</td></tr>
            ) : invoices.length === 0 ? (
              <tr><td colSpan="8" className="p-4 text-center text-gray-500">Chưa có hóa đơn nào</td></tr>
            ) : (
              invoices.map(i => (
                <tr key={i.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  <td className="p-3 font-medium text-blue-600">{i.invoiceCode}</td>
                  <td className="p-3 font-medium text-gray-700">{i.order?.orderCode}</td>
                  <td className="p-3">{i.order?.customer?.name || 'N/A'}</td>
                  <td className="p-3 font-medium">{i.totalAmount?.toLocaleString('vi-VN')} đ</td>
                  <td className="p-3 text-green-600">{i.paidAmount?.toLocaleString('vi-VN')} đ</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      i.status === 'PAID' ? 'bg-green-100 text-green-800' : 
                      i.status === 'PARTIAL' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {STATUS_LABELS[i.status] || i.status}
                    </span>
                  </td>
                  <td className="p-3">{i.dueDate ? new Date(i.dueDate).toLocaleDateString('vi-VN') : 'N/A'}</td>
                  <td className="p-3">
                    <PermissionWrapper required="INVOICE_UPDATE">
                      <button onClick={() => openEditModal(i)} className="text-blue-600 hover:underline mr-3">Sửa</button>
                    </PermissionWrapper>
                    <PermissionWrapper required="INVOICE_DELETE">
                      <button onClick={() => handleDelete(i.id)} className="text-red-600 hover:underline">Xóa</button>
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
              onClick={() => fetchInvoices(currentPage - 1)}
              className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50"
            >
              Trước
            </button>
            <button 
              disabled={currentPage === totalPages - 1} 
              onClick={() => fetchInvoices(currentPage + 1)}
              className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50"
            >
              Sau
            </button>
          </div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? 'Sửa Hóa Đơn' : 'Tạo Hóa Đơn'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Mã hóa đơn</label>
            <input type="text" name="invoiceCode" value={formData.invoiceCode} onChange={handleInputChange} required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Đơn hàng</label>
            <Select
              options={orders.map(o => ({ value: o.id, label: `${o.orderCode} - KH: ${o.customer?.name}` }))}
              value={formData.orderId ? { value: formData.orderId, label: `${orders.find(o => o.id == formData.orderId)?.orderCode} - KH: ${orders.find(o => o.id == formData.orderId)?.customer?.name}` } : null}
              onChange={(selected) => setFormData({...formData, orderId: selected ? selected.value : ''})}
              placeholder="-- Chọn Đơn hàng --"
              isClearable
              isSearchable
              required
              styles={{ control: (base) => ({ ...base, minHeight: '42px', borderColor: '#d1d5db', marginTop: '0.25rem' }) }}
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700">Tổng tiền (VNĐ)</label>
              <input type="number" name="totalAmount" value={formData.totalAmount} onChange={handleInputChange} required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700">Đã thanh toán (VNĐ)</label>
              <input type="number" name="paidAmount" value={formData.paidAmount} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700">Trạng thái</label>
              <select name="status" value={formData.status} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2">
                <option value="UNPAID">Chưa thanh toán</option>
                <option value="PARTIAL">Thanh toán một phần</option>
                <option value="PAID">Đã thanh toán xong</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700">Hạn thanh toán</label>
              <input type="date" name="dueDate" value={formData.dueDate} onChange={handleInputChange} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            </div>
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

export default Invoices;
