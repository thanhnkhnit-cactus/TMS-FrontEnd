import Swal from '../utils/swal';
import toast from 'react-hot-toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import PermissionWrapper from '../components/PermissionWrapper';
import { NumericFormat } from 'react-number-format';
import Select from 'react-select';

const STATUS_LABELS = {
  PLANNED: 'Đã lên kế hoạch',
  RUNNING: 'Đang chạy',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy'
};

const Trips = () => {
  const [orders, setOrders] = useState([]);
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  
  const [searchOrder, setSearchOrder] = useState('');
  const [searchTrip, setSearchTrip] = useState('');
  const [tripStatusFilter, setTripStatusFilter] = useState('');
  const [orderPage, setOrderPage] = useState(0);
  const [orderTotalPages, setOrderTotalPages] = useState(1);
  const [tripPage, setTripPage] = useState(0);
  const [tripTotalPages, setTripTotalPages] = useState(1);

  const [isOrdersLoading, setIsOrdersLoading] = useState(false);
  const [isTripsLoading, setIsTripsLoading] = useState(false);

  const formatDatetimeLocal = (date) => {
    const pad = (n) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const [isModalOpen, setIsModalOpen] = useState(false); // Create Trip Modal
  const [formData, setFormData] = useState({
    vehicleId: '', driverId: '', orderIds: [],
    departureTime: formatDatetimeLocal(new Date()),
    estimatedArrivalTime: formatDatetimeLocal(new Date()),
    orderUpdates: {}
  });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    id: null, vehicleId: '', driverId: '', status: '', generateInvoice: true, endTime: formatDatetimeLocal(new Date()),
    fuelExpense: 0, tollExpense: 0
  });

  const [orderDetail, setOrderDetail] = useState(null);
  const [tripDetail, setTripDetail] = useState(null);

  useEffect(() => {
    fetchOrders(orderPage);
  }, [orderPage]);

  useEffect(() => {
    fetchTrips(tripPage);
  }, [tripPage, tripStatusFilter]);

  useEffect(() => {
    fetchVehiclesAndDrivers();
  }, []);

  const fetchOrders = async (page = 0) => {
    setIsOrdersLoading(true);
    try {
      const res = await api.get(`/orders?status=NEW&search=${searchOrder}&page=${page}&size=10`, { skipLoading: true });
      setOrders(res.data.data.content || []);
      setOrderTotalPages(res.data.data.totalPages || 1);
      setOrderPage(page);
    } catch (e) {
      console.error(e);
    } finally {
      setIsOrdersLoading(false);
    }
  };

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

  const fetchVehiclesAndDrivers = async () => {
    try {
      const [vRes, dRes] = await Promise.all([
        api.get('/vehicles', { skipLoading: true }),
        api.get('/drivers', { skipLoading: true })
      ]);
      setVehicles(vRes.data.data || []);
      setDrivers(dRes.data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const handleOrderSelect = (orderId) => {
    setFormData(prev => ({
      ...prev,
      orderIds: prev.orderIds.includes(orderId) 
        ? prev.orderIds.filter(id => id !== orderId)
        : [...prev.orderIds, orderId]
    }));
  };

  const openCreateTripModal = () => {
    if (formData.orderIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 đơn hàng để ghép chuyến!');
      return;
    }
    
    // Khởi tạo updates ban đầu
    const initialUpdates = {};
    formData.orderIds.forEach(id => {
      const order = orders.find(o => o.id === id);
      if (order) {
        initialUpdates[id] = {
          codAmount: order.codAmount || 0,
          distanceKm: order.distanceKm || 0,
          surcharge: order.surcharge || 0
        };
      }
    });

    setFormData(prev => ({
      ...prev,
      departureTime: formatDatetimeLocal(new Date()),
      estimatedArrivalTime: formatDatetimeLocal(new Date()),
      orderUpdates: initialUpdates
    }));
    setIsModalOpen(true);
  };

  const handleVehicleChange = (e) => {
    const vId = e.target.value;
    const vehicle = vehicles.find(v => v.id == vId);
    const codFeePerKm = vehicle?.codFeePerKm || 0;
    
    const updates = { ...formData.orderUpdates };
    formData.orderIds.forEach(id => {
      const order = orders.find(o => o.id === id);
      if (order) {
        if (!order.codAmount || order.codAmount === 0) {
          const dist = updates[id]?.distanceKm || order.distanceKm || 0;
          updates[id] = { ...updates[id], codAmount: codFeePerKm * dist };
        }
      }
    });
    setFormData({...formData, vehicleId: vId, orderUpdates: updates});
  };

  const openEditTripModal = async (trip) => {
    setEditFormData({
      id: trip.id,
      vehicleId: trip.vehicle?.id || '',
      driverId: trip.driver?.id || '',
      status: trip.status,
      departureTime: trip.departureTime ? formatDatetimeLocal(new Date(trip.departureTime)) : '',
      estimatedArrivalTime: trip.estimatedArrivalTime ? formatDatetimeLocal(new Date(trip.estimatedArrivalTime)) : '',
      generateInvoice: true,
      endTime: trip.endTime ? formatDatetimeLocal(new Date(trip.endTime)) : formatDatetimeLocal(new Date()),
      fuelExpense: 0,
      tollExpense: 0,
      orderUpdates: {},
      removedOrderIds: [],
      note: trip.note || ''
    });

    try {
      const res = await api.get(`/trips/${trip.id}/details`);
      if (res.data.success) {
        const details = res.data.data;
        const updates = {};
        if (details.orders) {
          details.orders.forEach(order => {
            updates[order.id] = {
              distanceKm: order.distanceKm || 0,
              codAmount: order.codAmount || 0,
              surcharge: order.surcharge || 0,
              orderCode: order.orderCode,
              customerName: order.customer?.name || order.customerName,
              weightKg: order.weightKg || 0
            };
          });
        }
        setEditFormData(prev => ({ ...prev, orderUpdates: updates }));
      }
    } catch (e) {
      console.error('Lỗi khi lấy chi tiết chuyến để sửa', e);
    }
    
    setIsEditModalOpen(true);
  };

  const fetchTripDetails = async (id) => {
    try {
      const res = await api.get(`/trips/${id}/details`);
      if (res.data.success) {
        setTripDetail(res.data.data);
      }
    } catch (e) {
      console.error(e);
      toast.error('Không thể lấy chi tiết chuyến xe');
    }
  };

  const calculateCODFeeForCreate = () => {
    if (!formData.vehicleId) {
      toast.error("Vui lòng chọn xe trước khi tính phí COD!");
      return;
    }
    const vehicle = vehicles.find(v => v.id == formData.vehicleId);
    if (!vehicle || !vehicle.codFeePerKm) {
      toast.error("Xe này chưa được cấu hình Phí COD/Km!");
      return;
    }
    const newUpdates = { ...formData.orderUpdates };
    formData.orderIds.forEach(id => {
      const order = orders.find(o => o.id === id);
      const distance = newUpdates[id]?.distanceKm || order?.distanceKm || 0;
      const codFee = vehicle.codFeePerKm * distance;
      newUpdates[id] = {
        ...newUpdates[id],
        codAmount: codFee
      };
    });
    setFormData({ ...formData, orderUpdates: newUpdates });
  };

  const calculateCODFeeForEdit = () => {
    if (!editFormData.vehicleId) {
      toast.error("Vui lòng chọn xe trước khi tính phí COD!");
      return;
    }
    const vehicle = vehicles.find(v => v.id == editFormData.vehicleId);
    if (!vehicle || !vehicle.codFeePerKm) {
      toast.error("Xe này chưa được cấu hình Phí COD/Km!");
      return;
    }
    const newUpdates = { ...editFormData.orderUpdates };
    Object.keys(newUpdates).forEach(id => {
      const distance = newUpdates[id]?.distanceKm || 0;
      const codFee = vehicle.codFeePerKm * distance;
      newUpdates[id] = {
        ...newUpdates[id],
        codAmount: codFee
      };
    });
    setEditFormData({ ...editFormData, orderUpdates: newUpdates });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/trips', formData);
      setIsModalOpen(false);
      setFormData({ 
        vehicleId: '', driverId: '', orderIds: [],
        departureTime: formatDatetimeLocal(new Date()),
        estimatedArrivalTime: formatDatetimeLocal(new Date()),
        orderUpdates: {}
      });
      fetchOrders(orderPage);
      fetchTrips(tripPage);
      fetchVehiclesAndDrivers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Có lỗi khi lập chuyến');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editFormData.status === 'CANCELLED') {
        const result = await Swal.fire({
          title: 'Hủy chuyến xe sẽ giải phóng tài xế/xe và trả đơn hàng về trạng thái chờ xếp xe. Tiếp tục?',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Đồng ý',
          cancelButtonText: 'Hủy'
        });
        if (!result.isConfirmed) return;
      }
      
      if (editFormData.status === 'COMPLETED') {
        const result = await Swal.fire({
          title: 'Xác nhận hoàn thành chuyến xe?',
          text: 'Sau khi hoàn thành sẽ không thể sửa đổi thông tin chuyến xe. Bạn có chắc chắn muốn hoàn thành?',
          icon: 'question',
          showCancelButton: true,
          confirmButtonText: 'Đồng ý',
          cancelButtonText: 'Hủy'
        });
        if (!result.isConfirmed) return;
      }

      await api.put(`/trips/${editFormData.id}`, {
        vehicleId: editFormData.vehicleId,
        driverId: editFormData.driverId,
        status: editFormData.status,
        departureTime: editFormData.departureTime || null,
        estimatedArrivalTime: editFormData.estimatedArrivalTime || null,
        generateInvoice: editFormData.generateInvoice,
        endTime: editFormData.status === 'COMPLETED' ? editFormData.endTime : null,
        fuelExpense: editFormData.status === 'COMPLETED' ? editFormData.fuelExpense : 0,
        tollExpense: editFormData.status === 'COMPLETED' ? editFormData.tollExpense : 0,
        orderUpdates: editFormData.orderUpdates,
        removedOrderIds: editFormData.removedOrderIds,
        note: editFormData.note
      });
      setIsEditModalOpen(false);
      fetchOrders(orderPage);
      fetchTrips(tripPage);
      fetchVehiclesAndDrivers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Có lỗi khi sửa chuyến');
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex justify-between items-center bg-white p-4 rounded-lg shadow-sm border border-gray-100">
        <h2 className="text-2xl font-bold text-gray-800">Điều phối xe (Dispatch)</h2>
        <PermissionWrapper required="TRIP_CREATE">
          <button onClick={openCreateTripModal} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium transition-colors">
            + Lập chuyến ({formData.orderIds.length} đơn)
          </button>
        </PermissionWrapper>
      </div>
      
      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* Cột 1: Đơn hàng chưa ghép */}
        <div className="w-full sm:w-1/3 bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex flex-col h-full">
          <h3 className="text-lg font-semibold mb-3 text-gray-700">Đơn chờ xếp xe</h3>
          <div className="flex gap-2 mb-4">
            <input 
              type="text" 
              placeholder="Tìm mã đơn, SĐT khách, tên hàng..." 
              className="border border-gray-300 rounded-md px-3 py-1.5 w-full text-sm focus:outline-none focus:border-blue-500"
              value={searchOrder}
              onChange={(e) => setSearchOrder(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchOrders(0)}
            />
            <button onClick={() => fetchOrders(0)} className="bg-gray-800 text-white px-3 py-1.5 rounded-md text-sm hover:bg-gray-700 shrink-0">
              Tìm
            </button>
          </div>
          
          <div className="overflow-y-auto flex-1 pr-1">
            {isOrdersLoading ? (
              <div className="flex justify-center items-center py-8">
                <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center text-gray-500 py-8">Không có đơn chờ</div>
            ) : (
              orders.map(o => (
                <div key={o.id} className={`border p-3 rounded mb-3 hover:shadow-md transition-shadow relative ${formData.orderIds.includes(o.id) ? 'bg-blue-50 border-blue-400' : 'bg-gray-50 border-gray-200'}`}>
                  <div className="flex justify-between mb-1">
                    <span onClick={() => handleOrderSelect(o.id)} className="font-medium text-blue-700 cursor-pointer w-full">{o.orderCode}</span>
                    <button onClick={() => setOrderDetail(o)} className="text-gray-400 hover:text-gray-600 ml-2" title="Xem chi tiết">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    </button>
                  </div>
                  <div onClick={() => handleOrderSelect(o.id)} className="cursor-pointer">
                    <div className="text-sm text-gray-600 mt-1">{o.pickupAddress} &rarr; {o.deliveryAddress}</div>
                    <div className="text-xs text-gray-500 mt-1 font-semibold">{o.distanceKm || 0} km - {o.weightKg} kg - {o.goodsName}</div>
                  </div>
                  {formData.orderIds.includes(o.id) && <span className="absolute top-3 right-8 text-blue-600 font-bold">✓</span>}
                </div>
              ))
            )}
          </div>
          
          {/* Order Pagination */}
          {orderTotalPages > 1 && (
            <div className="flex justify-between items-center mt-3 pt-3 border-t text-xs text-gray-600">
              <span>Trang {orderPage + 1} / {orderTotalPages}</span>
              <div className="flex gap-1">
                <button disabled={orderPage === 0} onClick={() => setOrderPage(orderPage - 1)} className="px-2 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Trước</button>
                <button disabled={orderPage >= orderTotalPages - 1} onClick={() => setOrderPage(orderPage + 1)} className="px-2 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Sau</button>
              </div>
            </div>
          )}
        </div>
        
        {/* Cột 2: Các chuyến đang lập */}
        <div className="flex-1 bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex flex-col h-full">
          <h3 className="text-lg font-semibold mb-3 text-gray-700">Các Chuyến xe (Trips)</h3>
          
          <div className="flex gap-2 mb-4">
            <input 
              type="text" 
              placeholder="Tìm mã chuyến, xe, sđt tài xế..." 
              className="border border-gray-300 rounded-md px-3 py-1.5 flex-1 text-sm focus:outline-none focus:border-blue-500"
              value={searchTrip}
              onChange={(e) => setSearchTrip(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchTrips(0)}
            />
            <select 
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-blue-500"
              value={tripStatusFilter}
              onChange={(e) => { setTripStatusFilter(e.target.value); setTripPage(0); }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="PLANNED">Đã lên kế hoạch</option>
              <option value="RUNNING">Đang chạy</option>
              <option value="COMPLETED">Hoàn thành</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
            <button onClick={() => fetchTrips(0)} className="bg-gray-800 text-white px-3 py-1.5 rounded-md text-sm hover:bg-gray-700 shrink-0">
              Tìm
            </button>
          </div>

          <div className="overflow-y-auto flex-1 pr-1">
            {isTripsLoading ? (
              <div className="flex justify-center items-center py-12">
                <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : trips.length === 0 ? (
              <div className="text-center text-gray-400 py-12 border-2 border-dashed border-gray-200 rounded-lg">
                <p>Không tìm thấy chuyến xe nào</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {trips.map(t => (
                  <div key={t.id} className="border border-gray-200 bg-white shadow-sm rounded-lg p-4 hover:border-blue-300 transition-colors">
                    <div className="flex justify-between items-center mb-3 border-b pb-2">
                      <h4 className="font-bold text-gray-800">{t.tripCode}</h4>
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        t.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                        t.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                        t.status === 'RUNNING' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                      }`}>{STATUS_LABELS[t.status] || t.status}</span>
                    </div>
                    <div className="grid grid-cols-1 gap-1 text-sm mb-4">
                      <div className="text-gray-600">Xe: <span className="font-medium text-gray-800">{t.vehicle?.plateNumber || 'N/A'}</span></div>
                      <div className="text-gray-600">Tài xế: <span className="font-medium text-gray-800">{t.driver?.fullName || 'N/A'}</span> - <span className="text-blue-600">{t.driver?.phone || 'N/A'}</span></div>
                      <div className="text-gray-500 text-xs mt-1">Tạo lúc: {new Date(t.createdAt).toLocaleString('vi-VN')}</div>
                    </div>
                    <div className="flex gap-2">
                      {t.status !== 'COMPLETED' && t.status !== 'CANCELLED' && (
                        <PermissionWrapper required="TRIP_UPDATE">
                          <button onClick={() => openEditTripModal(t)} className="bg-blue-50 text-blue-600 border border-blue-200 px-3 py-1.5 rounded text-sm hover:bg-blue-100 flex-1 font-medium">Sửa chuyến</button>
                        </PermissionWrapper>
                      )}
                      <button onClick={() => fetchTripDetails(t.id)} className="bg-gray-50 text-gray-700 border border-gray-200 px-3 py-1.5 rounded text-sm hover:bg-gray-100 flex-1 font-medium text-center">Xem chi tiết</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Trip Pagination */}
          {tripTotalPages > 1 && (
            <div className="flex justify-between items-center mt-3 pt-3 border-t text-sm text-gray-600">
              <span>Trang {tripPage + 1} / {tripTotalPages}</span>
              <div className="flex gap-2">
                <button disabled={tripPage === 0} onClick={() => setTripPage(tripPage - 1)} className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Trước</button>
                <button disabled={tripPage >= tripTotalPages - 1} onClick={() => setTripPage(tripPage + 1)} className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50">Sau</button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Lập chuyến xe mới">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <p className="mb-2 text-sm text-gray-600">Đã chọn: <span className="font-bold text-blue-600">{formData.orderIds.length}</span> đơn hàng</p>
          </div>
          <div className="border rounded p-3 mb-4 bg-gray-50 max-h-48 overflow-y-auto">
            <h4 className="font-semibold text-sm mb-2 text-gray-700">Đơn hàng đã chọn:</h4>
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="pb-2 text-gray-600">Mã đơn</th>
                  <th className="pb-2 text-gray-600">Khách hàng</th>
                  <th className="pb-2 text-gray-600 w-1/4">Quãng đường (km)</th>
                  <th className="pb-2 text-gray-600 w-1/4">Phụ phí (đ)</th>
                  <th className="pb-2 text-right text-gray-600 w-1/4">Phí COD (đ)</th>
                  <th className="pb-2 text-center text-gray-600 w-16">Xóa</th>
                </tr>
              </thead>
              <tbody>
                {formData.orderIds.map(id => {
                  const order = orders.find(o => o.id === id);
                  if (!order) return null;
                  return (
                    <tr key={id} className="border-b border-gray-100 last:border-0">
                      <td className="py-2 text-blue-600 font-medium">{order.orderCode}</td>
                      <td className="py-2">{order.customerName || order.customer?.name}</td>
                      <td className="py-2 text-center">
                        {order.distanceKm ? `${order.distanceKm} km` : '0 km'}
                      </td>
                      <td className="py-2">
                        <NumericFormat 
                          value={formData.orderUpdates[id]?.surcharge || 0}
                          onValueChange={(values) => setFormData({
                            ...formData, 
                            orderUpdates: { 
                              ...formData.orderUpdates, 
                              [id]: { ...formData.orderUpdates[id], surcharge: values.floatValue || 0 } 
                            }
                          })}
                          thousandSeparator=" "
                          decimalSeparator="."
                          className="border border-gray-300 rounded p-1 w-full text-right text-sm focus:ring focus:ring-blue-200"
                        />
                      </td>
                      <td className="py-2 text-right">
                        <NumericFormat 
                          value={formData.orderUpdates[id]?.codAmount || 0}
                          onValueChange={(values) => setFormData({
                            ...formData, 
                            orderUpdates: { 
                              ...formData.orderUpdates, 
                              [id]: { ...formData.orderUpdates[id], codAmount: values.floatValue || 0 } 
                            }
                          })}
                          thousandSeparator=" "
                          decimalSeparator="."
                          className="border border-gray-300 rounded p-1 w-full text-right text-sm focus:ring focus:ring-blue-200"
                        />
                      </td>
                      <td className="py-2 text-center">
                        <button type="button" onClick={() => {
                          const updatedOrders = { ...formData.orderUpdates };
                          delete updatedOrders[id];
                          setFormData(prev => ({
                            ...prev,
                            orderIds: prev.orderIds.filter(oid => oid !== id),
                            orderUpdates: updatedOrders
                          }));
                        }} className="text-red-500 hover:text-red-700 font-bold" title="Xóa khỏi chuyến">
                          ✕
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chọn Xe</label>
              <div className="flex gap-2 items-start">
                <div className="flex-1">
                  <Select
                    options={vehicles.filter(v => {
                      if (v.status !== 'AVAILABLE') return false;
                      const totalWeight = formData.orderIds.reduce((sum, id) => {
                        const order = orders.find(o => o.id === id);
                        return sum + (order ? (order.weightKg || 0) : 0);
                      }, 0);
                      return v.capacityKg >= totalWeight;
                    }).map(v => ({ value: v.id, label: `${v.plateNumber} - ${v.capacityKg} kg - Phí COD: ${v.codFeePerKm ? v.codFeePerKm.toLocaleString('vi-VN') : '0'} đ/km` }))}
                    value={formData.vehicleId ? { 
                      value: formData.vehicleId, 
                      label: `${vehicles.find(v => v.id == formData.vehicleId)?.plateNumber} - ${vehicles.find(v => v.id == formData.vehicleId)?.capacityKg} kg - Phí COD: ${vehicles.find(v => v.id == formData.vehicleId)?.codFeePerKm ? vehicles.find(v => v.id == formData.vehicleId)?.codFeePerKm.toLocaleString('vi-VN') : '0'} đ/km` 
                    } : null}
                    onChange={(selected) => handleVehicleChange({ target: { value: selected ? selected.value : '' } })}
                    placeholder="-- Xe đang rảnh --"
                    isClearable
                    isSearchable
                    required
                    styles={{ control: (base) => ({ ...base, minHeight: '42px', borderColor: '#d1d5db', marginTop: '0.25rem' }) }}
                  />
                </div>
                <button type="button" onClick={calculateCODFeeForCreate} className="mt-1 bg-green-600 text-white px-3 py-2 rounded-md hover:bg-green-700 text-sm whitespace-nowrap h-[42px] flex items-center">
                  Tính lại phí COD
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chọn Tài xế</label>
              <Select
                options={drivers.filter(d => d.status === 'AVAILABLE').map(d => ({ value: d.id, label: `${d.fullName} - Bằng: ${d.licenseNo}` }))}
                value={formData.driverId ? { 
                  value: formData.driverId, 
                  label: `${drivers.find(d => d.id == formData.driverId)?.fullName} - Bằng: ${drivers.find(d => d.id == formData.driverId)?.licenseNo}` 
                } : null}
                onChange={(selected) => setFormData({...formData, driverId: selected ? selected.value : ''})}
                placeholder="-- Tài xế rảnh --"
                isClearable
                isSearchable
                required
                styles={{ control: (base) => ({ ...base, minHeight: '42px', borderColor: '#d1d5db', marginTop: '0.25rem' }) }}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Ngày xuất phát</label>
              <input type="datetime-local" value={formData.departureTime} onChange={(e) => setFormData({...formData, departureTime: e.target.value})} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Dự kiến trả hàng</label>
              <input type="datetime-local" value={formData.estimatedArrivalTime} onChange={(e) => setFormData({...formData, estimatedArrivalTime: e.target.value})} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            </div>
          </div>
          <div className="flex justify-end pt-4 border-t border-gray-200">
            <button type="button" onClick={() => setIsModalOpen(false)} className="mr-3 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50">Hủy</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Chốt chuyến</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Chỉnh sửa chuyến xe">
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="border rounded p-3 bg-gray-50 max-h-64 overflow-y-auto mb-4">
            <h4 className="font-semibold text-sm mb-2 text-gray-700">Chỉnh sửa thông tin đơn hàng trong chuyến:</h4>
            {editFormData.orderUpdates && Object.keys(editFormData.orderUpdates).length > 0 ? (
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="pb-2 text-gray-600">Mã đơn</th>
                    <th className="pb-2 text-gray-600">Khách hàng</th>
                    <th className="pb-2 text-gray-600 w-1/4">Quãng đường (km)</th>
                    <th className="pb-2 text-gray-600 w-1/4">Phụ phí (đ)</th>
                    <th className="pb-2 text-right text-gray-600 w-1/4">Phí COD (đ)</th>
                    <th className="pb-2 text-center text-gray-600 w-16">Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(editFormData.orderUpdates).map(idStr => {
                    const id = parseInt(idStr);
                    const updateData = editFormData.orderUpdates[id];
                    return (
                      <tr key={id} className="border-b border-gray-100 last:border-0">
                        <td className="py-2 text-blue-600 font-medium">{updateData.orderCode}</td>
                        <td className="py-2">{updateData.customerName}</td>
                        <td className="py-2">
                          <NumericFormat 
                            value={updateData.distanceKm}
                            onValueChange={(values) => setEditFormData({
                              ...editFormData, 
                              orderUpdates: { 
                                ...editFormData.orderUpdates, 
                                [id]: { ...updateData, distanceKm: values.floatValue || 0 } 
                              }
                            })}
                            thousandSeparator=" "
                            decimalSeparator="."
                            className="border border-gray-300 rounded p-1 w-full text-right text-sm focus:ring focus:ring-blue-200"
                          />
                        </td>
                        <td className="py-2">
                          <NumericFormat 
                            value={updateData.surcharge}
                            onValueChange={(values) => setEditFormData({
                              ...editFormData, 
                              orderUpdates: { 
                                ...editFormData.orderUpdates, 
                                [id]: { ...updateData, surcharge: values.floatValue || 0 } 
                              }
                            })}
                            thousandSeparator=" "
                            decimalSeparator="."
                            className="border border-gray-300 rounded p-1 w-full text-right text-sm focus:ring focus:ring-blue-200"
                          />
                        </td>
                        <td className="py-2 text-right">
                          <NumericFormat 
                            value={updateData.codAmount}
                            onValueChange={(values) => setEditFormData({
                              ...editFormData, 
                              orderUpdates: { 
                                ...editFormData.orderUpdates, 
                                [id]: { ...updateData, codAmount: values.floatValue || 0 } 
                              }
                            })}
                            thousandSeparator=" "
                            decimalSeparator="."
                            className="border border-gray-300 rounded p-1 w-full text-right text-sm focus:ring focus:ring-blue-200"
                          />
                        </td>
                        <td className="py-2 text-center">
                          <button type="button" onClick={() => {
                            const updatedOrders = { ...editFormData.orderUpdates };
                            delete updatedOrders[id];
                            setEditFormData(prev => ({
                              ...prev,
                              orderUpdates: updatedOrders,
                              removedOrderIds: [...(prev.removedOrderIds || []), id]
                            }));
                          }} className="text-red-500 hover:text-red-700 font-bold" title="Xóa khỏi chuyến">
                            ✕
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-gray-500 italic">Đang tải hoặc không có đơn hàng.</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Đổi Xe</label>
              <div className="flex gap-2 items-start">
                <div className="flex-1">
                  <Select
                    options={vehicles.filter(v => v.status === 'AVAILABLE' || v.id == editFormData.vehicleId).map(v => ({ 
                      value: v.id, 
                      label: `${v.plateNumber} - ${v.capacityKg} kg - Phí COD: ${v.codFeePerKm ? v.codFeePerKm.toLocaleString('vi-VN') : '0'} đ/km ${v.id == editFormData.vehicleId ? '(Hiện tại)' : ''}` 
                    }))}
                    value={editFormData.vehicleId ? { 
                      value: editFormData.vehicleId, 
                      label: `${vehicles.find(v => v.id == editFormData.vehicleId)?.plateNumber} - ${vehicles.find(v => v.id == editFormData.vehicleId)?.capacityKg} kg - Phí COD: ${vehicles.find(v => v.id == editFormData.vehicleId)?.codFeePerKm ? vehicles.find(v => v.id == editFormData.vehicleId)?.codFeePerKm.toLocaleString('vi-VN') : '0'} đ/km` 
                    } : null}
                    onChange={(selected) => setEditFormData({...editFormData, vehicleId: selected ? selected.value : ''})}
                    placeholder="-- Chọn xe --"
                    isClearable
                    isSearchable
                    styles={{ control: (base) => ({ ...base, minHeight: '42px', borderColor: '#d1d5db', marginTop: '0.25rem' }) }}
                  />
                </div>
                <button type="button" onClick={calculateCODFeeForEdit} className="mt-1 bg-green-600 text-white px-3 py-2 rounded-md hover:bg-green-700 text-sm whitespace-nowrap h-[42px] flex items-center">
                  Tính lại phí COD
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Đổi Tài xế</label>
              <Select
                options={drivers.filter(d => d.status === 'AVAILABLE' || d.id == editFormData.driverId).map(d => ({ 
                  value: d.id, 
                  label: `${d.fullName} ${d.id == editFormData.driverId ? '(Hiện tại)' : ''}` 
                }))}
                value={editFormData.driverId ? { 
                  value: editFormData.driverId, 
                  label: drivers.find(d => d.id == editFormData.driverId)?.fullName 
                } : null}
                onChange={(selected) => setEditFormData({...editFormData, driverId: selected ? selected.value : ''})}
                placeholder="-- Chọn tài xế --"
                isClearable
                isSearchable
                styles={{ control: (base) => ({ ...base, minHeight: '42px', borderColor: '#d1d5db', marginTop: '0.25rem' }) }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Ngày xuất phát</label>
              <input type="datetime-local" value={editFormData.departureTime} onChange={(e) => setEditFormData({...editFormData, departureTime: e.target.value})} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Dự kiến trả hàng</label>
              <input type="datetime-local" value={editFormData.estimatedArrivalTime} onChange={(e) => setEditFormData({...editFormData, estimatedArrivalTime: e.target.value})} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Trạng thái</label>
            <select value={editFormData.status} onChange={(e) => {
              const newStatus = e.target.value;
              setEditFormData({
                ...editFormData, 
                status: newStatus,
                endTime: newStatus === 'COMPLETED' ? formatDatetimeLocal(new Date()) : editFormData.endTime
              });
            }} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2">
              <option value="PLANNED">Đã lên kế hoạch</option>
              <option value="RUNNING">Đang chạy</option>
              <option value="COMPLETED">Hoàn thành</option>
              <option value="CANCELLED">Hủy (Trả đơn hàng về Kho)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Ghi chú {editFormData.status === 'CANCELLED' && <span className="text-red-500">*</span>}</label>
            <textarea 
              value={editFormData.note || ''} 
              onChange={(e) => setEditFormData({...editFormData, note: e.target.value})} 
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" 
              rows="2"
              required={editFormData.status === 'CANCELLED'}
              placeholder={editFormData.status === 'CANCELLED' ? "Bắt buộc nhập lý do hủy chuyến" : "Ghi chú thêm..."}
            ></textarea>
          </div>
          {editFormData.status === 'COMPLETED' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Thời gian trả hàng thực tế</label>
                <input type="datetime-local" value={editFormData.endTime} onChange={(e) => setEditFormData({...editFormData, endTime: e.target.value})} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" required />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Tiền Đổ Xăng/Dầu (VNĐ)</label>
                  <NumericFormat 
                    value={editFormData.fuelExpense} 
                    onValueChange={(values) => setEditFormData({...editFormData, fuelExpense: values.floatValue || 0})}
                    thousandSeparator=" "
                    decimalSeparator="."
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" 
                    placeholder="0" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Tiền Trạm thu phí (VNĐ)</label>
                  <NumericFormat 
                    value={editFormData.tollExpense} 
                    onValueChange={(values) => setEditFormData({...editFormData, tollExpense: values.floatValue || 0})}
                    thousandSeparator=" "
                    decimalSeparator="."
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" 
                    placeholder="0" 
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-blue-50 rounded border border-blue-100">
                <input type="checkbox" id="genInv" checked={editFormData.generateInvoice} onChange={(e) => setEditFormData({...editFormData, generateInvoice: e.target.checked})} className="w-4 h-4 text-blue-600 rounded cursor-pointer" />
                <label htmlFor="genInv" className="text-sm font-medium text-blue-800 cursor-pointer select-none">Tự động tạo hóa đơn (Thu hộ COD / Cước vận chuyển)</label>
              </div>
            </div>
          )}
          <div className="flex justify-end pt-4 border-t border-gray-200">
            <button type="button" onClick={() => setIsEditModalOpen(false)} className="mr-3 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50">Hủy</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Lưu thay đổi</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!orderDetail} onClose={() => setOrderDetail(null)} title="Chi tiết Đơn hàng" maxWidth="max-w-2xl">
        {orderDetail && (
          <div className="space-y-3 text-sm">
            <p><strong>Mã đơn:</strong> <span className="text-blue-600">{orderDetail.orderCode}</span></p>
            <p><strong>Khách hàng:</strong> {orderDetail.customer?.name} ({orderDetail.customer?.phone}) - {orderDetail.customer?.address || 'Chưa cập nhật địa chỉ'}</p>
            <div className="border-t py-2">
              <p><strong>Điểm lấy hàng:</strong> {orderDetail.pickupAddress}</p>
              <p><strong>Điểm giao hàng:</strong> {orderDetail.deliveryAddress}</p>
            </div>
            <div className="border-t pt-2">
              <p><strong>Tên hàng:</strong> {orderDetail.goodsName}</p>
              <p><strong>Khối lượng:</strong> {orderDetail.weightKg} kg</p>
              <p><strong>Khoảng cách:</strong> {orderDetail.distanceKm ? `${orderDetail.distanceKm} km` : '0 km'}</p>
              <p><strong>Phụ phí:</strong> {orderDetail.surcharge ? orderDetail.surcharge.toLocaleString('vi-VN') : '0'} đ</p>
              <p className="text-red-600 font-semibold"><strong>Thu hộ (COD):</strong> {orderDetail.codAmount?.toLocaleString('vi-VN')} đ</p>
            </div>
            <div className="flex justify-end pt-2">
              <button onClick={() => setOrderDetail(null)} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded text-gray-800">Đóng</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={!!tripDetail} onClose={() => setTripDetail(null)} title="Chi tiết Chuyến xe" maxWidth="max-w-4xl">
        {tripDetail && (
          <div className="space-y-4 max-h-[75vh] overflow-y-auto px-1">
            <div className="bg-gray-50 p-3 rounded-md border border-gray-200 text-sm">
              <h4 className="font-semibold text-gray-700 border-b pb-2 mb-2">Thông tin chung</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <p><strong>Mã chuyến:</strong> <span className="text-blue-600 font-medium text-base">{tripDetail.trip?.tripCode}</span></p>
                <p><strong>Trạng thái:</strong> <span className={`px-2 py-1 rounded-full text-xs font-medium ml-2 ${
                  tripDetail.trip?.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                  tripDetail.trip?.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                  tripDetail.trip?.status === 'RUNNING' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                }`}>{STATUS_LABELS[tripDetail.trip?.status] || tripDetail.trip?.status}</span></p>
                <p><strong>Xe hiện tại:</strong> {tripDetail.trip?.vehicle?.plateNumber || 'N/A'} ({tripDetail.trip?.vehicle?.vehicleType})</p>
                <p><strong>Tài xế hiện tại:</strong> {tripDetail.trip?.driver?.fullName || 'N/A'} - {tripDetail.trip?.driver?.phone || 'N/A'}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2 pt-2 border-t border-gray-200">
                <p><strong>Ngày xuất phát:</strong> {tripDetail.trip?.departureTime ? new Date(tripDetail.trip.departureTime).toLocaleString('vi-VN') : 'N/A'}</p>
                <p><strong>Dự kiến trả hàng:</strong> {tripDetail.trip?.estimatedArrivalTime ? new Date(tripDetail.trip.estimatedArrivalTime).toLocaleString('vi-VN') : 'N/A'}</p>
                {tripDetail.trip?.note && (
                  <p className="col-span-1 md:col-span-2 mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm">
                    <strong>Ghi chú:</strong> {tripDetail.trip.note}
                  </p>
                )}
              </div>
              {tripDetail.trip?.status === 'COMPLETED' && (
                <div className="mt-2 pt-2 border-t border-gray-200">
                  <p className="text-green-700"><strong>Thời gian trả hàng thực tế:</strong> {tripDetail.trip?.endTime ? new Date(tripDetail.trip.endTime).toLocaleString('vi-VN') : 'N/A'}</p>
                </div>
              )}
            </div>

            <div className="bg-white p-3 rounded-md border border-gray-200">
              <h4 className="font-semibold text-gray-700 border-b pb-2 mb-3">Danh sách Đơn hàng trong chuyến</h4>
              {(!tripDetail.orders || tripDetail.orders.length === 0) ? (
                <p className="text-sm text-gray-500">Chưa có thông tin đơn hàng.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border">
                    <thead>
                      <tr className="bg-gray-100 border-b">
                        <th className="p-2 border-r">Mã Đơn</th>
                        <th className="p-2 border-r">Khách hàng</th>
                        <th className="p-2 border-r">Từ &rarr; Đến</th>
                        <th className="p-2 border-r">Khoảng cách</th>
                        <th className="p-2 border-r">Hàng hóa</th>
                        <th className="p-2 text-right">Phụ phí</th>
                        <th className="p-2 text-right">Phí COD</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tripDetail.orders.map((ord, idx) => {
                        return (
                        <tr key={idx} className="border-b hover:bg-gray-50">
                          <td className="p-2 border-r text-blue-600 font-medium">{ord.orderCode}</td>
                          <td className="p-2 border-r">{ord.customer?.name} ({ord.customer?.phone})</td>
                          <td className="p-2 border-r max-w-xs truncate" title={`${ord.pickupAddress} -> ${ord.deliveryAddress}`}>
                            <span className="block truncate">{ord.pickupAddress}</span>
                            <span className="block truncate text-gray-500">&darr; {ord.deliveryAddress}</span>
                          </td>
                          <td className="p-2 border-r text-center">{ord.distanceKm ? `${ord.distanceKm} km` : '-'}</td>
                          <td className="p-2 border-r">{ord.goodsName} ({ord.weightKg} kg)</td>
                          <td className="p-2 text-right font-medium text-orange-600">{ord.surcharge ? ord.surcharge.toLocaleString('vi-VN') : '0'} đ</td>
                          <td className="p-2 text-right font-medium text-red-600">{ord.codAmount ? ord.codAmount.toLocaleString('vi-VN') : '0'} đ</td>
                        </tr>
                      )})}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-white p-3 rounded-md border border-gray-200">
              <h4 className="font-semibold text-gray-700 border-b pb-2 mb-3">Lịch sử thay đổi</h4>
              {(!tripDetail.history || tripDetail.history.length === 0) ? (
                <p className="text-sm text-gray-500">Chưa có thay đổi nào.</p>
              ) : (
                <div className="space-y-3">
                  {tripDetail.history.map((h, idx) => (
                    <div key={idx} className="flex gap-3 text-sm">
                      <div className="w-24 text-gray-500 text-xs shrink-0 pt-0.5">{new Date(h.changedAt).toLocaleString('vi-VN')}</div>
                      <div className="flex-1 border-l-2 border-blue-200 pl-3">
                        <span className="font-semibold text-gray-700">{h.fieldName === 'VEHICLE' ? 'Đổi Xe' : 'Đổi Tài xế'}:</span> 
                        <span className="line-through text-red-500 ml-1">{h.oldValueName}</span>
                        <span className="mx-1">&rarr;</span>
                        <span className="text-green-600 font-medium">{h.newValueName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white p-3 rounded-md border border-gray-200">
              <h4 className="font-semibold text-gray-700 border-b pb-2 mb-3">Hóa đơn sinh ra (COD)</h4>
              {(!tripDetail.invoices || tripDetail.invoices.length === 0) ? (
                <p className="text-sm text-gray-500">Không có hóa đơn nào được sinh ra.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="p-2 border-b">Mã Hóa đơn</th>
                        <th className="p-2 border-b">Đơn hàng</th>
                        <th className="p-2 border-b text-right">Tổng tiền</th>
                        <th className="p-2 border-b">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tripDetail.invoices.map(inv => (
                        <tr key={inv.id} className="border-b border-gray-100">
                          <td className="p-2 text-blue-600">{inv.invoiceCode}</td>
                          <td className="p-2">{inv.order?.orderCode}</td>
                          <td className="p-2 text-right font-medium text-red-600">{inv.totalAmount?.toLocaleString('vi-VN')} đ</td>
                          <td className="p-2">
                            <span className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded text-xs">{inv.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            
            <div className="flex justify-end pt-2">
              <button onClick={() => setTripDetail(null)} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded text-gray-800 font-medium">Đóng</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Trips;
