import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { FiUsers, FiTag, FiBox } from 'react-icons/fi';
import { IoIosAddCircleOutline } from 'react-icons/io';
import logo from '/logo-hpz.png'

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (arg: boolean) => void;
}

const Sidebar = ({ sidebarOpen, setSidebarOpen }: SidebarProps) => {
  const { pathname } = useLocation();

  const trigger = useRef<HTMLButtonElement | null>(null);
  const sidebar = useRef<HTMLDivElement | null>(null);

  const storedSidebarExpanded = localStorage.getItem('sidebar-expanded');
  const [sidebarExpanded, setSidebarExpanded] = useState(
    storedSidebarExpanded === null ? false : storedSidebarExpanded === 'true',
  );

  // close on click outside
  useEffect(() => {
    const clickHandler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!sidebar.current || !trigger.current) return;
      if (!sidebarOpen) return;
      if (sidebar.current.contains(target) || trigger.current.contains(target)) return;
      setSidebarOpen(false);
    };
    document.addEventListener('click', clickHandler);
    return () => document.removeEventListener('click', clickHandler);
  }, [sidebarOpen, setSidebarOpen]);

  // close on ESC
  useEffect(() => {
    const keyHandler = (e: KeyboardEvent) => {
      if (!sidebarOpen) return;
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', keyHandler);
    return () => document.removeEventListener('keydown', keyHandler);
  }, [sidebarOpen, setSidebarOpen]);

  // persist expand state
  useEffect(() => {
    localStorage.setItem('sidebar-expanded', sidebarExpanded.toString());
    const body = document.querySelector('body');
    if (!body) return;
    if (sidebarExpanded) body.classList.add('sidebar-expanded');
    else body.classList.remove('sidebar-expanded');
  }, [sidebarExpanded]);

  // warna konsisten sama config
  const itemBase =
    'group relative flex items-center gap-2.5 rounded-sm py-2 px-4 font-medium text-subtleText hover:text-white hover:bg-red dark:hover:bg-red';

  const itemActive =
    'text-white bg-gradient-to-r from-red to-black';

  return (
    <aside
      id="sidebar"
      ref={sidebar}
      aria-hidden={!sidebarOpen}
      className={`absolute left-0 top-0 z-[9999] flex h-screen w-72.5 flex-col overflow-y-hidden bg-white dark:bg-boxdark lg:static lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* HEADER */}
      <div className="px-6 pt-5.5 lg:pt-6.5">
  {/* Header row */}
  <div className="flex items-center justify-between gap-2">
    <NavLink to="/" onClick={() => setSidebarOpen(false)} className="flex items-center gap-3">
      <img src={logo} alt="Logo" className="h-10 cursor-pointer" />
    </NavLink>

    <button
      ref={trigger}
      onClick={() => setSidebarOpen(!sidebarOpen)}
      aria-controls="sidebar"
      aria-expanded={sidebarOpen}
      className="block lg:hidden rounded-md p-2 text-black hover:bg-gray-3"
      title={sidebarOpen ? 'Tutup Sidebar' : 'Buka Sidebar'}
    >
      <svg
        className="h-4 w-4"
        width="20"
        height="18"
        viewBox="0 0 20 18"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M19 8.175H2.98748L9.36248 1.6875C9.69998 1.35 9.69998 0.825 9.36248 0.4875C9.02498 0.15 8.49998 0.15 8.16248 0.4875L0.399976 8.3625C0.0624756 8.7 0.0624756 9.225 0.399976 9.5625L8.16248 17.4375C8.31248 17.5875 8.53748 17.7 8.76248 17.7C8.98748 17.7 9.17498 17.625 9.36248 17.475C9.69998 17.1375 9.69998 16.6125 9.36248 16.275L3.02498 9.8625H19C19.45 9.8625 19.825 9.4875 19.825 9.0375C19.825 8.55 19.45 8.175 19 8.175Z" />
      </svg>
    </button>
  </div>

  {/* thin gradient accent like Home */}
  <div className="mt-4 h-1 w-full rounded bg-gradient-to-r from-red to-black" />
</div>


      <div className="no-scrollbar flex flex-col overflow-y-auto">
        <nav className="mt-5 py-4 px-4 lg:px-6">
          {/* MENU */}
          <div>
            <h3 className="mb-4 ml-4 text-sm font-semibold text-subtleText">MENU</h3>
            <ul className="mb-6 flex flex-col gap-1.5">
              <li>
                <NavLink
                  to="/admin/Dashboard"
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `${itemBase} ${isActive ? itemActive : ''}`
                  }
                >
                  <FiUsers className="text-lg" />
                  Dashboard
                </NavLink>
              </li>

              <li>
                <NavLink
                  to="/admin/CustomerDetails"
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `${itemBase} ${isActive ? itemActive : ''}`
                  }
                >
                  <FiUsers className="text-lg" />
                  Detail Pengguna
                </NavLink>
              </li>

              <li>
                <NavLink
                  to="/admin/Submission"
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `${itemBase} ${isActive ? itemActive : ''}`
                  }
                >
                  <FiTag className="text-lg" />
                  Submission Pengguna
                </NavLink>
              </li>
            </ul>
          </div>

          {/* PRODUCT */}
          <div>
            <h3 className="mb-4 ml-4 text-sm font-semibold text-subtleText">PRODUCT</h3>
            <ul className="mb-6 flex flex-col gap-1.5">
              <li>
                <NavLink
                  to="/admin/Campaign"
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `${itemBase} ${isActive ? itemActive : ''}`
                  }
                >
                  <FiBox className="text-lg" />
                  Campaign
                </NavLink>
              </li>

              <li>
                <NavLink
                  to="/admin/AddProduct"
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `${itemBase} ${isActive ? itemActive : ''}`
                  }
                >
                  <IoIosAddCircleOutline className="text-lg" />
                  Tambah Rewards
                </NavLink>
              </li>
            </ul>
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;
