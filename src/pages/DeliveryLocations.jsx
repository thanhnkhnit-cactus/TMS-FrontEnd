import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import PermissionWrapper from '../components/PermissionWrapper';

const DeliveryLocations = () => {
  const [locations, setLocations] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ deliveryTo: '', address: '' });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchLocations();
  }, [page, search]);

  const fetchLocations = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`/locations?page=${page}&size=10&search=${search}`);
      if (response.data.success) {
        setLocations(response.data.data.content || []);
        setTotalPages(response.data.data.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching locations', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    if (page === 0 && search === searchInput) {
      fetchLocations();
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
    setFormData({ deliveryTo: '', address: '' });
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (loc) => {
    setFormData(loc);
    setEditingId(loc.id);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/locations/${editingId}`, formData);
        toast.success('Cập nhật địa điểm thành công');
      } else {
        await api.post('/locations', formData);
        toast.success('Thêm địa điểm thành công');
      }
      setIsModalOpen(false);
      fetchLocations();
    } catch (error) {
      console.error('Error saving location', error);
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra');
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Bạn có chắc chắn muốn xóa địa điểm này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/locations/${id}`);
        toast.success('Xóa địa điểm thành công');
        fetchLocations();
      } catch (error) {
        console.error('Error deleting location', error);
        toast.error('Có lỗi xảy ra');
      }
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Địa điểm</h2>
        <PermissionWrapper required="LOCATION_CREATE">
          <button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            + Thêm địa điểm
          </button>
        </PermissionWrapper>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Tìm theo Mã địa chỉ hoặc Address..." 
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
              <th className="p-3 font-semibold">Mã địa chỉ</th>
              <th className="p-3 font-semibold">Địa chỉ (Address)</th>
              <th className="p-3 font-semibold w-32">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan="3" className="p-4 text-center text-gray-500">Đang tải...</td></tr>
            ) : locations.length === 0 ? (
              <tr><td colSpan="3" className="p-4 text-center text-gray-500">Không có dữ liệu</td></tr>
            ) : (
              locations.map(loc => (
                <tr key={loc.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  <td className="p-3 font-medium text-blue-600">{loc.deliveryTo}</td>
                  <td className="p-3">{loc.address}</td>
                  <td className="p-3">
                    <PermissionWrapper required="LOCATION_UPDATE">
                      <button onClick={() => openEditModal(loc)} className="text-blue-600 hover:underline mr-3">Sửa</button>
                    </PermissionWrapper>
                    <PermissionWrapper required="LOCATION_DELETE">
                      <button onClick={() => handleDelete(loc.id)} className="text-red-600 hover:underline">Xóa</button>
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? 'Sửa Địa điểm' : 'Thêm Địa điểm'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Mã địa chỉ (Duy nhất) <span className="text-red-500">*</span></label>
            <input type="text" name="deliveryTo" value={formData.deliveryTo} onChange={handleInputChange} required className="w-full border rounded p-2 focus:ring focus:ring-blue-200" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Địa chỉ (Address) <span className="text-red-500">*</span></label>
            <textarea name="address" value={formData.address} onChange={handleInputChange} required rows={3} className="w-full border rounded p-2 focus:ring focus:ring-blue-200"></textarea>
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

export default DeliveryLocations;
