import React, { useEffect } from 'react';
import { motion } from 'framer-motion';

const AffiliateProgram: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    // <Header />
    <div className="bg-slate-50 min-h-screen">
      
      {/* ===== Hero Section (Title & Deskripsi) ===== */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="pt-32 pb-20 text-white"
        style={{ background: 'linear-gradient(to right, #000000, #B91C1C)' }}
      >
        <div className="mx-auto max-w-7xl px-4">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-4xl md:text-6xl font-extrabold leading-tight font-racing"
          >
            Affiliate Program 🚀
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-4 text-xl md:text-2xl text-red-200 max-w-3xl"
          >
            Share konten mu, ajak teman, dan dapatkan reward. 
            <span className="text-white font-semibold"> Mari bertumbuh bersama HPZ Crew.</span>
          </motion.p>
        </div>
      </motion.section>

      {/* ===== Stats Grid Section (Style "Layzo") ===== */}
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100"
            >
              <p className="text-7xl font-bold font-racing text-red-700">5%</p>
              <h3 className="text-xl font-semibold text-slate-900 mt-4">Komisi Referral</h3>
              <p className="text-slate-600 mt-2">Dapatkan komisi dari setiap teman yang kamu ajak.</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100"
            >
              <p className="text-7xl font-bold font-racing text-slate-900">30</p>
              <h3 className="text-xl font-semibold text-slate-900 mt-4">Hari Masa Cookie</h3>
              <p className="text-slate-600 mt-2">Tracking link affiliate kamu aktif selama 30 hari penuh.</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100"
            >
              <p className="text-7xl font-bold font-racing text-slate-900">Auto</p>
              <h3 className="text-xl font-semibold text-slate-900 mt-4">Weekly Payout</h3>
              <p className="text-slate-600 mt-2">Komisi cair otomatis ke rekeningmu setiap minggu.</p>
            </motion.div>

          </div>
        </div>
      </section>

      {/* ===== PDF Viewer Section ===== */}
      <section className="pb-16 md:pb-24">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center font-racing">
            Detail Panduan Affiliate
          </h2>
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            viewport={{ once: true }}
            className="bg-white rounded-2xl shadow-2xl shadow-slate-200 overflow-hidden border border-slate-200"
          >
            <iframe
              src="/affiliate.pdf" 
              title="Affiliate Program PDF"
              className="w-full h-[75vh] md:h-[1000px] border-none"
            >
              <p className="p-8">
                Browser Anda tidak mendukung preview PDF. 
                Silakan <a href="/affiliate.pdf">unduh file</a> untuk membacanya.
              </p>
            </iframe>
          </motion.div>

          {/* ===== Download ===== */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            viewport={{ once: true }}
            className="mt-10 text-center"
          >
            <a
              href="https://drive.google.com/drive/folders/1F3E5PE5wq8cTjKykGQdJ6oz_u7vRc9kX?usp=sharing" 
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center bg-black text-white font-bold text-lg px-8 py-3 rounded-xl shadow-lg hover:bg-red-800 hover:shadow-xl transition-all duration-300 ease-in-out transform hover:-translate-y-1"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Template Konten & Panduan
            </a>
          </motion.div>
        </div>
      </section>
    </div>

    // <Footer />
  );
};

export default AffiliateProgram;