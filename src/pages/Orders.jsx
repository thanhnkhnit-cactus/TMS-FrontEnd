import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import PermissionWrapper from '../components/PermissionWrapper';
import { useAuth } from '../context/AuthContext';
import { exportToExcel } from '../utils/excel';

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
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [formData, setFormData] = useState({
    deliveryNo: '', deliveryTo: '', address: '', fileName: ''
  });
  const [editingId, setEditingId] = useState(null);
  
  const fileInputRef = useRef(null);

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

  const handleSearch = () => {
    if (page === 0 && search === searchInput && statusFilter === statusInput) {
      fetchOrders();
    } else {
      setSearch(searchInput);
      setStatusFilter(statusInput);
      setPage(0);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const openCreateModal = () => {
    setFormData({ deliveryNo: '', deliveryTo: '', address: '', fileName: '' });
    setEditingId(null);
    setIsReadOnly(false);
    setIsModalOpen(true);
  };

  const openEditModal = (order) => {
    setFormData({
      deliveryNo: order.deliveryNo || order.orderCode || '',
      deliveryTo: order.deliveryTo || '',
      address: order.deliveryAddress || '',
      fileName: order.fileName || ''
    });
    setEditingId(order.id);
    setIsReadOnly(order.status === 'COMPLETED');
    setIsModalOpen(true);
  };

  const findAddress = async () => {
    if (!formData.deliveryTo) {
      toast.error('Vui lòng nhập Mã địa chỉ trước');
      return;
    }
    try {
      // Because deliveryTo is unique, search will return at most 1 element if precise, or we can use search endpoint
      const response = await api.get(`/locations?search=${formData.deliveryTo}`);
      if (response.data.success && response.data.data.content && response.data.data.content.length > 0) {
        // find exact match
        const loc = response.data.data.content.find(l => l.deliveryTo === formData.deliveryTo);
        if (loc) {
          setFormData({ ...formData, address: loc.address });
          toast.success('Đã tìm thấy địa chỉ');
        } else {
          toast.error('Không tìm thấy địa chỉ cho Mã địa chỉ này');
        }
      } else {
        toast.error('Không tìm thấy địa chỉ cho Mã địa chỉ này');
      }
    } catch (err) {
      toast.error('Lỗi khi tìm địa chỉ');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/orders/${editingId}`, formData);
        toast.success('Cập nhật đơn hàng thành công');
      } else {
        await api.post('/orders', formData);
        toast.success('Tạo đơn hàng thành công');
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

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const data = new FormData();
    for (let i = 0; i < files.length; i++) {
      data.append('files', files[i]);
    }

    setIsUploading(true);
    toast.loading('Đang xử lý ảnh (OCR)...', { id: 'ocrUpload' });

    try {
      const response = await api.post('/orders/ocr-process', data, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      if (response.data.success) {
        toast.success('Xử lý OCR thành công!', { id: 'ocrUpload' });
        fetchOrders();
      } else {
        toast.error('Lỗi: ' + response.data.message, { id: 'ocrUpload' });
      }
    } catch (error) {
      toast.error('Lỗi khi tải ảnh lên', { id: 'ocrUpload' });
      console.error(error);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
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
        'Mã đơn': o.deliveryNo,
        'Mã địa chỉ': o.deliveryTo,
        'Address': o.deliveryAddress,
        'FileName': o.fileName,
        'Trạng thái': STATUS_LABELS[o.status] || o.status,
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
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Đơn hàng (OCR)</h2>
        <div className="flex gap-2">
          <button onClick={handleExport} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            Xuất Excel
          </button>
          
          <PermissionWrapper required="ORDER_CREATE">
            <input 
              type="file" 
              multiple 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
            />
            <button 
              onClick={() => fileInputRef.current.click()} 
              disabled={isUploading}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-4 py-2 rounded-md font-medium transition-colors"
            >
              {isUploading ? 'Đang tải...' : 'Upload Hóa Đơn (OCR)'}
            </button>
            <button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
              + Tạo thủ công
            </button>
          </PermissionWrapper>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Tìm mã đơn, Mã địa chỉ..." 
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
              {/* {hasApprovePermission && (
                <th className="p-3 w-10">
                  <input 
                    type="checkbox" 
                    className="rounded cursor-pointer"
                    checked={orders.filter(o => o.status === 'PENDING').length > 0 && selectedOrderIds.length === orders.filter(o => o.status === 'PENDING').length}
                    onChange={toggleSelectAll}
                  />
                </th>
              )} */}
              <th className="p-3 font-semibold">Mã đơn</th>
              <th className="p-3 font-semibold">Mã địa chỉ</th>
              <th className="p-3 font-semibold">Address</th>
              <th className="p-3 font-semibold">File Name</th>
              {/* <th className="p-3 font-semibold">Trạng thái</th> */}
              <th className="p-3 font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan="5" className="p-4 text-center text-gray-500">Đang tải...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan="5" className="p-4 text-center text-gray-500">Chưa có dữ liệu</td></tr>
            ) : (
              orders.map(o => (
                <tr key={o.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  {/* {hasApprovePermission && (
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
                  )} */}
                  <td className="p-3 font-medium text-blue-600">{o.deliveryNo || o.orderCode}</td>
                  <td className="p-3 font-semibold text-gray-800">{o.deliveryTo}</td>
                  <td className="p-3 truncate max-w-[200px]" title={o.deliveryAddress}>{o.deliveryAddress}</td>
                  <td className="p-3 text-gray-500">{o.fileName}</td>
                  {/* <td className="p-3">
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
                    </div>
                  </td> */}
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
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mã đơn (DeliveryNo) <span className="text-red-500">*</span></label>
              <input type="text" name="deliveryNo" value={formData.deliveryNo} onChange={handleInputChange} required className="w-full border rounded p-2 focus:ring focus:ring-blue-200" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">File Name</label>
              <input type="text" name="fileName" value={formData.fileName} onChange={handleInputChange} className="w-full border rounded p-2 focus:ring focus:ring-blue-200" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="col-span-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Mã địa chỉ <span className="text-red-500">*</span></label>
              <div className="flex gap-2">
                <input type="text" name="deliveryTo" value={formData.deliveryTo} onChange={handleInputChange} required className="w-full border rounded p-2 focus:ring focus:ring-blue-200" />
                {!isReadOnly && (
                  <button type="button" onClick={findAddress} className="bg-gray-800 text-white px-3 py-2 rounded-md hover:bg-gray-700 whitespace-nowrap">
                    Tìm Address
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Address <span className="text-red-500">*</span></label>
            <textarea name="address" value={formData.address} onChange={handleInputChange} required className="w-full border rounded p-2 focus:ring focus:ring-blue-200" rows="3"></textarea>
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
