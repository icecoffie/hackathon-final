import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { PiShoppingBagOpenBold } from 'react-icons/pi';
import { CgLogOut } from 'react-icons/cg';
import { MdOutlineDashboard } from 'react-icons/md';

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (arg: boolean) => void;
}

const Sidebar = ({ sidebarOpen, setSidebarOpen }: SidebarProps) => {
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();

  const trigger = useRef<HTMLButtonElement | null>(null);
  const sidebar = useRef<HTMLDivElement | null>(null);

  const storedSidebarExpanded = localStorage.getItem('sidebar-expanded');
  const [sidebarExpanded] = useState(
    storedSidebarExpanded === null ? false : storedSidebarExpanded === 'true',
  );

  // close on click outside
  useEffect(() => {
    const clickHandler = ({ target }: MouseEvent) => {
      if (!sidebar.current || !trigger.current) return;
      if (
        !sidebarOpen ||
        sidebar.current.contains(target as Node) ||
        trigger.current.contains(target as Node)
      )
        return;
      setSidebarOpen(false);
    };
    document.addEventListener('click', clickHandler);
    return () => document.removeEventListener('click', clickHandler);
  });

  // close on ESC
  useEffect(() => {
    const keyHandler = ({ key }: KeyboardEvent) => {
      if (!sidebarOpen || key !== 'Escape') return;
      setSidebarOpen(false);
    };
    document.addEventListener('keydown', keyHandler);
    return () => document.removeEventListener('keydown', keyHandler);
  });

  useEffect(() => {
    localStorage.setItem('sidebar-expanded', sidebarExpanded.toString());
    if (sidebarExpanded) {
      document.querySelector('body')?.classList.add('sidebar-expanded');
    } else {
      document.querySelector('body')?.classList.remove('sidebar-expanded');
    }
  }, [sidebarExpanded]);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/auth/signin');
  };

  const baseItem = 'group flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium';
  const activeItem = 'bg-error text-white shadow';
  const inactiveItem = 'text-slate-600 hover:bg-aquaSpring hover:text-primaryBrand';

  return (
    <>
      {/* MOBILE TOP BAR — selalu tampil saat sidebar tertutup */}
{!sidebarOpen && (
  <div
    className="lg:hidden fixed top-0 left-0 right-0 z-[9999] text-white"
    style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
  >
    <div className="flex items-center justify-between px-4 py-3">
      <div className="text-sm font-extrabold tracking-wide">HPZ Crew</div>

      {/* Quick links (Dashboard & Riwayat) */}
      <div className="flex items-center gap-2">
        <NavLink
          to="/profil"
          className="rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold"
        >
          Dashboard
        </NavLink>
        <NavLink
          to="/PesananSaya"
          className="rounded-md border border-white/40 px-3 py-1.5 text-xs font-semibold"
        >
          Riwayat
        </NavLink>

        {/* Hamburger open sidebar */}
        <button
          onClick={() => setSidebarOpen(true)}
          aria-controls="sidebar"
          aria-expanded={sidebarOpen}
          className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/10"
          title="Buka menu"
        >
          <svg
            width="18" height="18" viewBox="0 0 24 24" fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="3" y="6" width="18" height="2" />
            <rect x="3" y="11" width="18" height="2" />
            <rect x="3" y="16" width="18" height="2" />
          </svg>
        </button>
      </div>
    </div>
  </div>
)}


      {/* SIDEBAR */}
      <aside
        ref={sidebar}
        className={`h-screen w-[260px] bg-white border-r border-slate-200 shadow-md flex flex-col
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static fixed z-50 top-0 left-0`}
        aria-label="Sidebar Navigasi"
      >
        {/* Header / Brand */}
        <div
          className="relative px-5 py-5 text-white"
          style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 font-extrabold">
                HC
              </span>
              <div className="leading-tight">
                <div className="text-sm font-extrabold tracking-wide">HPZ Crew</div>
                <div className="text-[11px] text-red-200">Community Dashboard</div>
              </div>
            </div>

            {/* Close (mobile) */}
            <button
              ref={trigger}
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/10"
              aria-label="Tutup sidebar"
              title="Tutup"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Small divider glow */}
        <div className="h-[10px] w-full bg-gradient-to-b from-black/5 to-transparent" />

        {/* Menu */}
<nav className="flex-1 overflow-y-auto px-3 py-4">
  <div className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
    Menu
  </div>
  <ul className="space-y-2">
    <li>
      <NavLink
        to="/profil"
        className={({ isActive }) =>
          `flex items-center gap-3 px-2 py-2 text-sm font-medium rounded-md relative ${
            isActive 
              ? "bg-red text-white hover:bg-red hover:text-white"  // Active + hover
              : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"  // Inactive + hover
          }`
        }
        onClick={() => setSidebarOpen(false)}
      >
        {({ isActive }) => (
          <>
            <span
              className={`absolute -ml-5 h-6 w-1 rounded-r ${
                isActive ? 'bg-blue-600' : 'bg-transparent'
              }`}
              aria-hidden
            />
            <MdOutlineDashboard className={`${isActive ? 'text-blue-600' : 'text-gray-500'}`} />
            <span>Dashboard</span>
          </>
        )}
      </NavLink>
    </li>

    <li>
      <NavLink
        to="/PesananSaya"
        className={({ isActive }) =>
          `flex items-center gap-3 px-2 py-2 text-sm font-medium rounded-md relative ${
            isActive 
              ? "bg-red text-white hover:bg-red hover:text-white"  // Active + hover  
              : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"  // Inactive + hover
          }`
        }
        onClick={() => setSidebarOpen(false)}
      >
        {({ isActive }) => (
          <>
            <span
              className={`absolute -ml-5 h-6 w-1 rounded-r ${
                isActive ? 'bg-blue-600' : 'bg-transparent'
              }`}
              aria-hidden
            />
            <PiShoppingBagOpenBold className={`${isActive ? 'text-blue-600' : 'text-gray-500'}`} />
            <span>Riwayat Penukaran</span>
          </>
        )}
      </NavLink>
    </li>
  </ul>

  {/* Section divider */}
  <div className="my-4 h-px bg-slate-200" />

  <div className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
    Akun
  </div>
  <ul className="space-y-2">
    <li>
      <button
        onClick={() => {
          localStorage.clear();
          navigate('/auth/signin');
        }}
        className="flex items-center gap-3 px-2 py-2 text-sm font-medium rounded-md relative text-gray-700 hover:bg-gray-100 hover:text-gray-900 w-full text-left transition-colors duration-200"
      >
        <CgLogOut className="text-lg text-gray-500" />
        <span>Keluar</span>
      </button>
    </li>
  </ul>
</nav>

        {/* Footer mini */}
        <div className="px-5 py-4 border-t border-slate-200 text-[11px] text-slate-500">
          <div className="flex items-center justify-between">
            <span>© {new Date().getFullYear()} HPZ Crew</span>
            <Link to="/leaderboard" className="font-medium text-red hover:underline">
              Leaderboard
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
