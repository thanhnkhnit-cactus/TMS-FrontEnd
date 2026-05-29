import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import PermissionWrapper from '../components/PermissionWrapper';
import { useAuth } from '../context/AuthContext';
import { NumericFormat } from 'react-number-format';
import { exportToExcel } from '../utils/excel';
import Select from 'react-select';

const STATUS_LABELS = {
  PENDING: 'Chờ duyệt',
  NEW: 'Chờ điều phối',
  CONFIRMED: 'Đã xác nhận',
  DISPATCHED: 'Đã điều phối',
  PICKED_UP: 'Đã lấy hàng',
  IN_TRANSIT: 'Đang giao',
  DELIVERED: 'Đã giao',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  FAILED: 'Giao thất bại'
};

const Orders = () => {
  const { user } = useAuth();
  const hasApprovePermission = user?.permissions?.includes('ORDER_APPROVE');

  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [formData, setFormData] = useState({
    isNewCustomer: false,
    customerId: '', 
    newCustomerName: '', newCustomerPhone: '', newCustomerAddress: '',
    pickupAddress: '', deliveryAddress: '', goodsName: '', weightKg: 0, codAmount: 0,
    distanceKm: 0, surcharge: 0, description: ''
  });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, [page, search, statusFilter]);

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const statusParam = statusFilter ? `&status=${statusFilter}` : '';
      const response = await api.get(`/orders?page=${page}&size=10&search=${search}${statusParam}`, { skipLoading: true });
      if (response.data.success) {
        setOrders(response.data.data.content || []);
        setTotalPages(response.data.data.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching orders', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCustomersForDropdown = async () => {
    try {
      const cached = localStorage.getItem('tms_customers_cache');
      if (cached) {
        setCustomers(JSON.parse(cached));
        return; // Skip API call if cached
      }
      const response = await api.get('/customers?size=1000');
      if (response.data.success) {
        const customersData = response.data.data.content || [];
        setCustomers(customersData);
        localStorage.setItem('tms_customers_cache', JSON.stringify(customersData));
      }
    } catch (error) {
      console.error('Error fetching customers', error);
    }
  };

  const handleSearch = () => {
    setSearch(searchInput);
    setStatusFilter(statusInput);
    setPage(0);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const openCreateModal = () => {
    setFormData({ 
      isNewCustomer: false, customerId: '', newCustomerName: '', newCustomerPhone: '', newCustomerAddress: '', 
      pickupAddress: '', deliveryAddress: '', goodsName: '', weightKg: 0, codAmount: 0,
      distanceKm: 0, surcharge: 0, description: ''
    });
    setEditingId(null);
    setIsReadOnly(false);
    setIsModalOpen(true);
    if (customers.length === 0) fetchCustomersForDropdown();
  };

  const openEditModal = (order) => {
    setFormData({
      isNewCustomer: false,
      customerId: order.customer?.id || '',
      newCustomerName: '', newCustomerPhone: '', newCustomerAddress: '',
      pickupAddress: order.pickupAddress,
      deliveryAddress: order.deliveryAddress,
      goodsName: order.goodsName,
      weightKg: order.weightKg,
      codAmount: order.codAmount,
      distanceKm: order.distanceKm || 0,
      surcharge: order.surcharge || 0,
      description: order.description || ''
    });
    setEditingId(order.id);
    setIsReadOnly(order.status === 'COMPLETED');
    setIsModalOpen(true);
    if (customers.length === 0) fetchCustomersForDropdown();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/orders/${editingId}`, formData);
      } else {
        await api.post('/orders', formData);
      }
      setIsModalOpen(false);
      fetchOrders();
    } catch (error) {
      console.error('Error saving order', error);
      toast.error('Có lỗi xảy ra khi lưu đơn hàng');
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Bạn có chắc chắn muốn xóa đơn hàng này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/orders/${id}`);
        fetchOrders();
      } catch (error) {
        console.error('Error deleting order', error);
        toast.error('Có lỗi xảy ra khi xóa đơn hàng');
      }
    }
  };

  const [selectedOrderIds, setSelectedOrderIds] = useState([]);

  const toggleSelectOrder = (id) => {
    setSelectedOrderIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const toggleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedOrderIds(orders.filter(o => o.status === 'PENDING').map(o => o.id));
    } else {
      setSelectedOrderIds([]);
    }
  };

  const handleApprove = async () => {
    if (selectedOrderIds.length === 0) return;
    try {
      await api.put('/orders/approve', selectedOrderIds);
      toast.success('Duyệt đơn hàng thành công');
      setSelectedOrderIds([]);
      fetchOrders();
    } catch (error) {
      console.error(error);
      toast.error('Có lỗi xảy ra khi duyệt đơn');
    }
  };

  const handleReject = async () => {
    if (selectedOrderIds.length === 0) return;
    const { value: reason } = await Swal.fire({
      title: 'Từ chối duyệt đơn hàng',
      input: 'textarea',
      inputLabel: 'Vui lòng nhập lý do từ chối (Bắt buộc)',
      inputPlaceholder: 'Nhập lý do...',
      showCancelButton: true,
      confirmButtonText: 'Xác nhận từ chối',
      cancelButtonText: 'Hủy',
      inputValidator: (value) => {
        if (!value) {
          return 'Bạn cần phải nhập lý do!';
        }
      }
    });

    if (reason) {
      try {
        await api.put('/orders/reject', { orderIds: selectedOrderIds, reason });
        toast.success('Từ chối đơn hàng thành công');
        setSelectedOrderIds([]);
        fetchOrders();
      } catch (error) {
        console.error(error);
        toast.error('Có lỗi xảy ra khi từ chối đơn');
      }
    }
  };

  const handleExport = async () => {
    try {
      const statusParam = statusFilter ? `&status=${statusFilter}` : '';
      const response = await api.get(`/orders?page=0&size=1000&search=${search}${statusParam}`, { skipLoading: true });
      const data = response.data.data.content || [];
      const exportData = data.map(o => ({
        'Mã đơn': o.orderCode,
        'Khách hàng': o.customerName || o.customer?.name,
        'SĐT': o.customerPhone || o.customer?.phone,
        'Lấy hàng': o.pickupAddress,
        'Giao hàng': o.deliveryAddress,
        'Hàng hóa': o.goodsName,
        'Khối lượng': o.weightKg,
        'Khoảng cách (km)': o.distanceKm,
        'Phụ phí': o.surcharge,
        'Thu hộ COD': o.codAmount,
        'Trạng thái': o.status,
        'Ngày tạo': new Date(o.createdAt).toLocaleString('vi-VN')
      }));
      exportToExcel(exportData, 'DanhSachDonHang');
    } catch (error) {
      toast.error('Không thể xuất Excel');
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Đơn hàng</h2>
        <div className="flex gap-2">
          <button onClick={handleExport} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            Xuất Excel
          </button>
          <PermissionWrapper required="ORDER_CREATE">
            <button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
              + Tạo đơn mới
            </button>
          </PermissionWrapper>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Tìm mã đơn, SĐT khách, tên hàng, địa chỉ..." 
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
          <option value="PENDING">Chờ duyệt</option>
          <option value="NEW">Chờ điều phối</option>
          <option value="DISPATCHED">Đã điều phối</option>
          <option value="IN_TRANSIT">Đang giao</option>
          <option value="DELIVERED">Đã giao</option>
          <option value="CANCELLED">Đã hủy</option>
          <option value="FAILED">Giao thất bại</option>
        </select>
        <button onClick={handleSearch} className="bg-gray-800 text-white px-4 py-2 rounded-md hover:bg-gray-700">
          Tìm kiếm
        </button>
      </div>

      {hasApprovePermission && selectedOrderIds.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 p-3 rounded-md mb-4 flex items-center justify-between">
          <span className="text-blue-800 font-medium">Đã chọn {selectedOrderIds.length} đơn hàng chờ duyệt</span>
          <div className="flex gap-2">
            <PermissionWrapper required="ORDER_APPROVE">
              <button onClick={handleApprove} className="bg-green-600 text-white px-3 py-1.5 rounded text-sm hover:bg-green-700">Duyệt đơn</button>
              <button onClick={handleReject} className="bg-red-600 text-white px-3 py-1.5 rounded text-sm hover:bg-red-700">Từ chối</button>
            </PermissionWrapper>
          </div>
        </div>
      )}
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm">
              {hasApprovePermission && (
                <th className="p-3 w-10">
                  <input 
                    type="checkbox" 
                    className="rounded cursor-pointer"
                    checked={orders.filter(o => o.status === 'PENDING').length > 0 && selectedOrderIds.length === orders.filter(o => o.status === 'PENDING').length}
                    onChange={toggleSelectAll}
                  />
                </th>
              )}
              <th className="p-3 font-semibold">Mã Đơn</th>
              <th className="p-3 font-semibold">Khách hàng</th>
              <th className="p-3 font-semibold">Tuyến đường</th>
              <th className="p-3 font-semibold">Hàng hóa</th>
              <th className="p-3 font-semibold">Trạng thái</th>
              <th className="p-3 font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={hasApprovePermission ? "7" : "6"} className="p-4 text-center text-gray-500">Đang tải...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={hasApprovePermission ? "7" : "6"} className="p-4 text-center text-gray-500">Chưa có dữ liệu</td></tr>
            ) : (
              orders.map(o => (
                <tr key={o.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  {hasApprovePermission && (
                    <td className="p-3">
                      {o.status === 'PENDING' && (
                        <input 
                          type="checkbox" 
                          className="rounded cursor-pointer"
                          checked={selectedOrderIds.includes(o.id)}
                          onChange={() => toggleSelectOrder(o.id)}
                        />
                      )}
                    </td>
                  )}
                  <td className="p-3 font-medium text-blue-600">{o.orderCode}</td>
                  <td className="p-3">
                    <div className="font-semibold text-gray-800">{o.customerName || o.customer?.name}</div>
                    <div className="text-xs text-gray-500">{o.customerPhone || o.customer?.phone}</div>
                  </td>
                  <td className="p-3">
                    <div className="text-xs text-gray-500">Từ: {o.pickupAddress}</div>
                    <div className="text-xs font-semibold text-gray-700">Đến: {o.deliveryAddress}</div>
                  </td>
                  <td className="p-3">
                    <div>{o.goodsName}</div>
                    <div className="text-xs text-gray-500">{o.weightKg} kg - COD: {o.codAmount?.toLocaleString('vi-VN')} đ</div>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-col items-start gap-1">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        ['PENDING'].includes(o.status) ? 'bg-orange-100 text-orange-800' :
                        ['NEW', 'CONFIRMED'].includes(o.status) ? 'bg-green-100 text-green-800' : 
                        ['DISPATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(o.status) ? 'bg-yellow-100 text-yellow-800' : 
                        ['DELIVERED', 'COMPLETED'].includes(o.status) ? 'bg-blue-100 text-blue-800' : 
                        'bg-red-100 text-red-800'
                      }`}>
                        {STATUS_LABELS[o.status] || o.status}
                      </span>
                      {o.status === 'CANCELLED' && o.rejectReason && (
                        <span className="text-[10px] text-red-600 italic max-w-[150px] truncate" title={o.rejectReason}>
                          Lý do: {o.rejectReason}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-3">
                    {o.status === 'COMPLETED' ? (
                      <button onClick={() => openEditModal(o)} className="text-gray-600 hover:underline mr-3">Xem</button>
                    ) : (
                      <>
                        <PermissionWrapper required="ORDER_UPDATE">
                          <button onClick={() => openEditModal(o)} className="text-blue-600 hover:underline mr-3">Sửa</button>
                        </PermissionWrapper>
                        <PermissionWrapper required="ORDER_DELETE">
                          <button onClick={() => handleDelete(o.id)} className="text-red-600 hover:underline">Xóa</button>
                        </PermissionWrapper>
                      </>
                    )}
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={isReadOnly ? 'Chi tiết Đơn Hàng' : (editingId ? 'Sửa Đơn Hàng' : 'Tạo Đơn Mới')}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset disabled={isReadOnly}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Loại Khách hàng</label>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="isNewCustomer" checked={!formData.isNewCustomer} onChange={() => setFormData({...formData, isNewCustomer: false})} className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Khách hàng có sẵn</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="isNewCustomer" checked={formData.isNewCustomer} onChange={() => setFormData({...formData, isNewCustomer: true})} className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Khách hàng mới</span>
              </label>
            </div>
          </div>

          {formData.isNewCustomer ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên khách hàng <span className="text-red-500">*</span></label>
                <input type="text" name="newCustomerName" value={formData.newCustomerName} onChange={handleInputChange} required={formData.isNewCustomer} className="w-full border rounded p-2 focus:ring focus:ring-blue-200" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại <span className="text-red-500">*</span></label>
                <input type="text" name="newCustomerPhone" value={formData.newCustomerPhone} onChange={handleInputChange} required={formData.isNewCustomer} className="w-full border rounded p-2 focus:ring focus:ring-blue-200" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Địa chỉ <span className="text-red-500">*</span></label>
                <input type="text" name="newCustomerAddress" value={formData.newCustomerAddress} onChange={handleInputChange} required={formData.isNewCustomer} className="w-full border rounded p-2 focus:ring focus:ring-blue-200" />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Khách hàng <span className="text-red-500">*</span></label>
                <Select
                  options={customers.map(c => ({ value: c.id, label: `${c.name} (${c.customerCode})` }))}
                  value={formData.customerId ? { value: formData.customerId, label: customers.find(c => c.id === formData.customerId)?.name + ' (' + customers.find(c => c.id === formData.customerId)?.customerCode + ')' } : null}
                  onChange={(selected) => setFormData({...formData, customerId: selected ? selected.value : ''})}
                  placeholder="-- Chọn Khách hàng --"
                  isClearable
                  isSearchable
                  required={!formData.isNewCustomer}
                  styles={{ control: (base) => ({ ...base, minHeight: '42px', borderColor: '#d1d5db' }) }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên Hàng hóa <span className="text-red-500">*</span></label>
              <input type="text" name="goodsName" value={formData.goodsName} onChange={handleInputChange} required className="w-full border rounded p-2 focus:ring focus:ring-blue-200 invalid:[&:not(:placeholder-shown):not(:focus)]:border-red-500" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Điểm lấy hàng <span className="text-red-500">*</span></label>
              <input type="text" name="pickupAddress" value={formData.pickupAddress} onChange={handleInputChange} required className="w-full border rounded p-2 focus:ring focus:ring-blue-200 invalid:[&:not(:placeholder-shown):not(:focus)]:border-red-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Điểm giao hàng <span className="text-red-500">*</span></label>
              <input type="text" name="deliveryAddress" value={formData.deliveryAddress} onChange={handleInputChange} required className="w-full border rounded p-2 focus:ring focus:ring-blue-200 invalid:[&:not(:placeholder-shown):not(:focus)]:border-red-500" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Trọng lượng (Kg) <span className="text-red-500">*</span></label>
              <input type="number" name="weightKg" value={formData.weightKg} onChange={handleInputChange} required className="w-full border rounded p-2 focus:ring focus:ring-blue-200 invalid:[&:not(:placeholder-shown):not(:focus)]:border-red-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Khoảng cách (Km)</label>
              <input type="number" name="distanceKm" value={formData.distanceKm} onChange={handleInputChange} className="w-full border rounded p-2 focus:ring focus:ring-blue-200" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Thu hộ COD (VNĐ)</label>
              <NumericFormat 
                value={formData.codAmount} 
                onValueChange={(values) => setFormData({ ...formData, codAmount: values.floatValue || 0 })}
                thousandSeparator=" "
                decimalSeparator="."
                className="w-full border rounded p-2 focus:ring focus:ring-blue-200" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phụ phí (VNĐ)</label>
              <NumericFormat 
                value={formData.surcharge} 
                onValueChange={(values) => setFormData({ ...formData, surcharge: values.floatValue || 0 })}
                thousandSeparator=" "
                decimalSeparator="."
                className="w-full border rounded p-2 focus:ring focus:ring-blue-200" 
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
            <textarea name="description" value={formData.description} onChange={handleInputChange} className="w-full border rounded p-2 focus:ring focus:ring-blue-200" rows="2"></textarea>
            </div>
          </fieldset>
          {!isReadOnly && (
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded-md text-gray-700 hover:bg-gray-50">Hủy</button>
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium">Lưu Đơn Hàng</button>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
};

export default Orders;
