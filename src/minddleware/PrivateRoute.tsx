import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';

interface PrivateRouteProps {
  allowedRoles: string[];
}

const VITE_API_URL = import.meta.env.VITE_API_URL as string;

const PrivateRoute = ({ allowedRoles }: PrivateRouteProps) => {
  const token = localStorage.getItem('token');
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);
  const navigate = useNavigate();

  // fetch user (top-level hook, no condition)
  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setUnauthorized(true);
        setLoading(false);
        return;
      }
      try {
        const res = await axios.get(`${VITE_API_URL}/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUserRole(res.data.user?.role ?? null);
      } catch (err) {
        console.error('Gagal ambil data user', err);
        setUnauthorized(true);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [token]);

  // computed: apakah akses ditolak (token ada tapi role tak sesuai / gagal ambil)
  const denied = useMemo(() => {
    if (loading) return false;
    if (!token) return false; // ini ditangani dengan <Navigate /> di render
    if (unauthorized) return true;
    if (!userRole) return true;
    return !allowedRoles.includes(userRole);
  }, [loading, token, unauthorized, userRole, allowedRoles]);

  // side effect popup + redirect, tetap top-level
  useEffect(() => {
    if (!denied) return;
    Swal.fire({
      icon: 'error',
      title: 'Akses ditolak',
      text: 'Anda tidak memiliki izin untuk mengakses halaman ini',
      timer: 2000,
      showConfirmButton: false,
    }).then(() => {
      navigate('/', { replace: true });
    });
  }, [denied, navigate]);

  // UI
  if (loading) {
    return <div className="text-center mt-10">Loading...</div>;
  }

  if (!token) {
    return <Navigate to="/auth/signin" replace />;
  }

  if (denied) {
    // efek redirect ditangani di useEffect di atas
    return null;
  }

  return <Outlet />;
};

export default PrivateRoute;
