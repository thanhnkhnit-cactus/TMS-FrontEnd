import Swal from 'sweetalert2';

const customSwal = Swal.mixin({
  customClass: {
    popup: 'rounded-2xl border border-gray-100 py-4',
    title: 'text-xl font-bold text-gray-800 mt-2',
    htmlContainer: 'text-gray-600 text-sm',
    icon: 'border-0 scale-110 mt-6',
    confirmButton: 'bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-lg font-medium mx-2 transition-colors focus:ring-4 focus:ring-red-100',
    cancelButton: 'bg-white hover:bg-gray-100 text-gray-700 px-6 py-2.5 rounded-lg font-medium border border-gray-300 mx-2 transition-colors focus:ring-4 focus:ring-gray-100',
    actions: 'mt-6 mb-2'
  },
  buttonsStyling: false,
  showClass: { popup: '' },
  hideClass: { popup: '' }
});

export default customSwal;
