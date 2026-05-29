import React, { useState, useEffect } from 'react';

const LoadingOverlay = () => {
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const handleLoadingEvent = (e) => {
      setIsLoading(e.detail.loading);
    };

    window.addEventListener('api_loading', handleLoadingEvent);

    return () => {
      window.removeEventListener('api_loading', handleLoadingEvent);
    };
  }, []);

  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-30 backdrop-blur-sm transition-opacity duration-300">
      <div className="flex flex-col items-center bg-white p-6 rounded-lg shadow-xl">
        <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-700 font-medium animate-pulse">Đang xử lý dữ liệu...</p>
      </div>
    </div>
  );
};

export default LoadingOverlay;
