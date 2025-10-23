import React, { useEffect } from 'react';
import { motion } from 'framer-motion';

const CommunityGuideline: React.FC = () => {
    useEffect(() => {
      window.scrollTo(0, 0);
    }, []);

  return (
    <div className="bg-slate-50 min-h-screen">
      
      {/* ===== Hero Section (Title & Deskripsi) ===== */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="pt-32 pb-20 text-white"
        style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
      >
        <div className="mx-auto max-w-7xl px-4">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-4xl md:text-6xl font-extrabold leading-tight font-racing"
          >
            Our Guideline 📜
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-4 text-xl md:text-2xl text-red-200 max-w-3xl"
          >
            Aturan main untuk menjaga HPZ Crew tetap positif, suportif, 
            dan <span className="text-white font-semibold">jadi komunitas terbaik</span>.
          </motion.p>
        </div>
      </motion.section>

      {/* ===== Stats Grid Section ===== */}
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Box 1 */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100"
            >
              <p className="text-7xl font-bold font-racing text-red-700">5K+</p>
              <h3 className="text-xl font-semibold text-slate-900 mt-4">Members Active</h3>
              <p className="text-slate-600 mt-2">Bergabung dengan rider lain dari seluruh Indonesia.</p>
            </motion.div>

            {/* Box 2 */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100"
            >
              <p className="text-7xl font-bold font-racing text-slate-900">100%</p>
              <h3 className="text-xl font-semibold text-slate-900 mt-4">Respect Policy</h3>
              <p className="text-slate-600 mt-2">Komunitas suportif yang bebas drama dan saling menghargai.</p>
            </motion.div>

            {/* Box 3 */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100"
            >
              <p className="text-7xl font-bold font-racing text-slate-900">24 / 7</p>
              <h3 className="text-xl font-semibold text-slate-900 mt-4">Support System</h3>
              <p className="text-slate-600 mt-2">Dukungan admin dan akses materi kapanpun kamu butuh.</p>
            </motion.div>

          </div>
        </div>
      </section>

      {/* ===== PDF Viewer Section (Responsif & Rata Tengah) ===== */}
      <section className="pb-16 md:pb-24">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center font-racing">
            Detail Panduan Komunitas
          </h2>
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            viewport={{ once: true }}
            className="bg-white rounded-2xl shadow-2xl shadow-slate-200 overflow-hidden border border-slate-200"
          >
            <iframe
              src="/guideline.pdf" 
              title="Community Guideline PDF"
              className="w-full h-[75vh] md:h-[1000px] border-none"
            >
              <p className="p-8">
                Browser Anda tidak mendukung preview PDF. 
                Silakan <a href="/guideline.pdf">unduh file</a> untuk membacanya.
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
                        href="https://docs.google.com/document/d/1jeP-e0t325cyMDGabFhyR-oMuv-AZ5A5bfIw0ghZ7vQ/edit?usp=drivesdk" 
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center bg-black text-white font-bold text-lg px-8 py-3 rounded-xl shadow-lg hover:bg-red-800 hover:shadow-xl transition-all duration-300 ease-in-out transform hover:-translate-y-1"
                      >
                        {/* Icon Download (inline SVG) */}
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Download Panduan
                      </a>
                    </motion.div>
        </div>
      </section>
    </div>
    // <Footer />
  );
};

export default CommunityGuideline;