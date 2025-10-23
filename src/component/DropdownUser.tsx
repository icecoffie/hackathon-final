import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import UserOne from '../images/user/user-01.png';

const DropdownUser = () => {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const trigger = useRef<any>(null);
  const dropdown = useRef<any>(null);
  const navigate = useNavigate();

  const [nama, setNama] = useState('');

  useEffect(() => {
    const userString = localStorage.getItem('user');
    if (userString) {
      try {
        const user = JSON.parse(userString);
        const { name } = user || {};
        const nameResult = splitFullName(name || '');
        setNama(nameResult.nama);
      } catch (error) {
        console.error('Error parsing user from localStorage:', error);
      }
    }
  }, []);

  function splitFullName(fullName: string): { nama: string } {
    const words = (fullName || '').trim().split(' ').filter(Boolean);
    return { nama: words.slice(0, 2).join(' ') || 'User' };
  }

  // close on click outside
  useEffect(() => {
    const clickHandler = ({ target }: MouseEvent) => {
      if (!dropdown.current) return;
      if (!dropdownOpen) return;
      if (dropdown.current.contains(target) || trigger.current?.contains(target)) return;
      setDropdownOpen(false);
    };
    document.addEventListener('click', clickHandler);
    return () => document.removeEventListener('click', clickHandler);
  });

  // close if the esc key is pressed
  useEffect(() => {
    const keyHandler = ({ keyCode }: KeyboardEvent) => {
      if (!dropdownOpen || keyCode !== 27) return;
      setDropdownOpen(false);
    };
    document.addEventListener('keydown', keyHandler);
    return () => document.removeEventListener('keydown', keyHandler);
  });

  const handleLogout = () => {
    // warna doang; logic tetap
    setTimeout(() => {
      localStorage.clear();
      navigate('/', { replace: true });
      window.location.reload();
    }, 1000);
  };

  return (
    <div className="relative">
      <Link
        ref={trigger}
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center gap-3"
        to="#"
      >
        <span className="hidden text-right lg:block">
          <span className="block text-sm font-semibold text-black dark:text-white">
            {nama}
          </span>
          {/* chip kecil nuansa merah */}
          <span className="mt-0.5 inline-block rounded-full bg-red/10 px-2 py-0.5 text-[10px] font-semibold text-red">
            HPZ Crew
          </span>
        </span>

        {/* avatar dengan badge ring sederhana (tanpa animasi) */}
        <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-full">
          <span className="absolute inset-0 rounded-full bg-gradient-to-br from-red to-black p-[2px]">
            <span className="block h-full w-full rounded-full bg-white dark:bg-boxdark" />
          </span>
          <img src={UserOne} alt="User" className="relative z-[1] h-10 w-10 rounded-full object-cover" />
        </span>

        <svg
          className={`hidden sm:block ${dropdownOpen ? 'rotate-180' : ''}`}
          width="12"
          height="8"
          viewBox="0 0 12 8"
          fill="currentColor"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M0.410765 0.910734C0.736202 0.585297 1.26384 0.585297 1.58928 0.910734L6.00002 5.32148L10.4108 0.910734C10.7362 0.585297 11.2638 0.585297 11.5893 0.910734C11.9147 1.23617 11.9147 1.76381 11.5893 2.08924L6.58928 7.08924C6.26384 7.41468 5.7362 7.41468 5.41077 7.08924L0.410765 2.08924C0.0853277 1.76381 0.0853277 1.23617 0.410765 0.910734Z"
          />
        </svg>
      </Link>

      {/* Dropdown */}
      <div
        ref={dropdown}
        onFocus={() => setDropdownOpen(true)}
        onBlur={() => setDropdownOpen(false)}
        className={`absolute right-0 mt-4 w-62.5 rounded-xl border border-stroke bg-white shadow-card dark:border-strokedark dark:bg-boxdark ${dropdownOpen ? 'block' : 'hidden'}`}
      >
        {/* aksen gradient atas */}
        <div className="h-1 w-full rounded-t-xl bg-gradient-to-r from-red to-black" />

        {/* header kecil dengan nama */}
        <div className="px-4 py-3">
          <div className="text-sm font-semibold text-black dark:text-white">{nama}</div>
          <div className="text-[11px] text-textfont">Akun</div>
        </div>

        <div className="h-px w-full bg-stroke dark:bg-strokedark" />

        <button
          onClick={handleLogout}
          className="block w-full text-left px-4 py-2.5 text-sm text-black hover:bg-red hover:text-white"
        >
          Keluar
        </button>
      </div>
    </div>
  );
};

export default DropdownUser;
