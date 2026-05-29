import React from 'react';
import { useAuth } from '../context/AuthContext';

const PermissionWrapper = ({ required, children }) => {
  const { user } = useAuth();

  if (!user || !user.permissions || !user.permissions.includes(required)) {
    return null; // Ẩn component nếu không có quyền
  }

  return <>{children}</>;
};

export default PermissionWrapper;
