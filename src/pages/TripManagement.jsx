import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import PermissionWrapper from '../components/PermissionWrapper';
import { exportToExcel } from '../utils/excel';

const STATUS_LABELS = {
  PLANNED: 'Đã lên kế hoạch',
  RUNNING: 'Đang chạy',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy'
};

const TripManagement = () => {
  const [trips, setTrips] = useState([]);
  const [searchTrip, setSearchTrip] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [tripStatusFilter, setTripStatusFilter] = useState('');
  const [tripStatusInput, setTripStatusInput] = useState('');
  const [tripPage, setTripPage] = useState(0);
  const [tripTotalPages, setTripTotalPages] = useState(1);
  const [isTripsLoading, setIsTripsLoading] = useState(false);

  useEffect(() => {
    fetchTrips(tripPage);
  }, [tripPage, searchTrip, tripStatusFilter]);

  const fetchTrips = async (page = 0) => {
    setIsTripsLoading(true);
    try {
      const statusParam = tripStatusFilter ? `&status=${tripStatusFilter}` : '';
      const res = await api.get(`/trips?paginate=true&search=${searchTrip}&page=${page}&size=10${statusParam}`, { skipLoading: true });
      setTrips(res.data.data.content || []);
      setTripTotalPages(res.data.data.totalPages || 1);
      setTripPage(page);
    } catch (e) {
      console.error(e);
    } finally {
      setIsTripsLoading(false);
    }
  };

  const handleSearch = () => {
    if (tripPage === 0 && searchTrip === searchInput && tripStatusFilter === tripStatusInput) {
      fetchTrips(0);
    } else {
      setSearchTrip(searchInput);
      setTripStatusFilter(tripStatusInput);
      setTripPage(0);
    }
  };

  const handleExport = async () => {
    try {
      const statusParam = tripStatusFilter ? `&status=${tripStatusFilter}` : '';
      const response = await api.get(`/trips?paginate=true&search=${searchTrip}&page=0&size=1000${statusParam}`, { skipLoading: true });
      const data = response.data.data.content || [];
      const exportData = data.map(t => ({
        'Mã chuyến': t.tripCode,
        'Biển số xe': t.vehicle?.plateNumber,
        'Loại xe': t.vehicle?.vehicleType,
        'Tài xế': t.driver?.fullName,
        'SĐT Tài xế': t.driver?.phone,
        'Ngày xuất phát': t.departureTime ? new Date(t.departureTime).toLocaleString('vi-VN') : '',
        'Dự kiến trả hàng': t.estimatedArrivalTime ? new Date(t.estimatedArrivalTime).toLocaleString('vi-VN') : '',
        'Trạng thái': t.status,
        'Ngày tạo': t.createdAt ? new Date(t.createdAt).toLocaleString('vi-VN') : ''
      }));
      exportToExcel(exportData, 'DanhSachChuyenXe');
    } catch (error) {
      toast.error('Không thể xuất Excel');
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex flex-col h-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Chuyến xe</h2>
        <div className="flex gap-2">
          <button onClick={handleExport} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            Xuất Excel
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <input 
          type="text" 
          placeholder="Tìm mã chuyến, xe, sđt tài xế..." 
          className="border border-gray-300 rounded-md px-4 py-2 w-full sm:w-1/3 text-sm focus:outline-none focus:border-blue-500"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <select 
          className="border border-gray-300 rounded-md px-4 py-2 text-sm focus:outline-none focus:border-blue-500 w-full sm:w-48"
          value={tripStatusInput}
          onChange={(e) => setTripStatusInput(e.target.value)}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="PLANNED">Đã lên kế hoạch</option>
          <option value="RUNNING">Đang chạy</option>
          <option value="COMPLETED">Hoàn thành</option>
          <option value="CANCELLED">Đã hủy</option>
        </select>
        <button onClick={handleSearch} className="bg-gray-800 text-white px-4 py-2 rounded-md text-sm hover:bg-gray-700 shrink-0">
          Tìm kiếm
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm">
              <th className="p-3 font-semibold">Mã Chuyến</th>
              <th className="p-3 font-semibold">Xe</th>
              <th className="p-3 font-semibold">Tài xế</th>
              <th className="p-3 font-semibold">Khởi hành</th>
              <th className="p-3 font-semibold">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {isTripsLoading ? (
              <tr><td colSpan="5" className="p-4 text-center text-gray-500">Đang tải...</td></tr>
            ) : trips.length === 0 ? (
              <tr><td colSpan="5" className="p-4 text-center text-gray-500">Không tìm thấy chuyến xe nào</td></tr>
            ) : (
              trips.map(t => (
                <tr key={t.id} className="border-b border-gray-100 hover:bg-gray-50 text-sm">
                  <td className="p-3 font-medium text-blue-600">{t.tripCode}</td>
                  <td className="p-3">
                    <div className="font-medium text-gray-800">{t.vehicle?.plateNumber || 'N/A'}</div>
                    <div className="text-xs text-gray-500">{t.vehicle?.vehicleType}</div>
                  </td>
                  <td className="p-3">
                    <div className="font-medium text-gray-800">{t.driver?.fullName || 'N/A'}</div>
                    <div className="text-xs text-gray-500">{t.driver?.phone}</div>
                  </td>
                  <td className="p-3">
                    <div className="text-xs text-gray-700">{t.departureTime ? new Date(t.departureTime).toLocaleString('vi-VN') : 'N/A'}</div>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      t.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                      t.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                      t.status === 'RUNNING' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {STATUS_LABELS[t.status] || t.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {tripTotalPages > 1 && (
        <div className="flex justify-between items-center mt-6 text-sm text-gray-600">
          <span>Trang {tripPage + 1} / {tripTotalPages}</span>
          <div className="flex gap-2">
            <button disabled={tripPage === 0} onClick={() => setTripPage(tripPage - 1)} className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Trước</button>
            <button disabled={tripPage >= tripTotalPages - 1} onClick={() => setTripPage(tripPage + 1)} className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Sau</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TripManagement;
