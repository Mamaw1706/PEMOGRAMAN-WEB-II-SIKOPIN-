import React, { useState } from 'react';
import { Member, AuthUser, FORMAT_RUPIAH } from '../types';

interface LoginViewProps {
  members: Member[];
  onLogin: (user: AuthUser) => void;
  onRegisterMember?: (member: Member) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  members,
  onLogin,
  onRegisterMember,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<'quick' | 'form' | 'register'>('quick');

  // Form states for self-registration
  const [regName, setRegName] = useState('');
  const [regNik, setRegNik] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCategory, setRegCategory] = useState<'biasa' | 'luar-biasa'>('biasa');
  const [regSuccessInfo, setRegSuccessInfo] = useState<string | null>(null);

  // Modal notice for pending verification member
  const [pendingMemberNotice, setPendingMemberNotice] = useState<Member | null>(null);

  // Pengurus / Admin Default: Muhammad Luqmanul Fikri
  const PENGURUS_USER: AuthUser = {
    id: 'pengurus-1',
    name: 'Muhammad Luqmanul Fikri, S.E.',
    email: 'muhammad.luqmanulfikri@kopkita.id',
    role: 'pengurus',
    roleTitle: 'Kepala Operasional & Admin Koperasi',
    avatarBg: 'bg-[#004287] text-white',
    initials: 'LF',
  };

  const handleFormLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setRegSuccessInfo(null);

    const query = identifier.trim().toLowerCase();

    // Check if logging in as Pengurus / Admin Muhammad Luqmanul Fikri
    if (
      query === 'muhammad.luqmanulfikri@kopkita.id' ||
      query === 'luqman' ||
      query === 'admin' ||
      query.includes('luqmanul') ||
      query.includes('fikri')
    ) {
      onLogin(PENGURUS_USER);
      return;
    }

    // Check if logging in as one of the registered members
    const matchedMember = members.find(
      (m) =>
        m.email.toLowerCase() === query ||
        m.memberNo.toLowerCase() === query ||
        m.name.toLowerCase() === query ||
        m.phone.replace(/[^0-9]/g, '') === query.replace(/[^0-9]/g, '')
    );

    if (matchedMember) {
      if (matchedMember.status === 'Menunggu Verifikasi') {
        setPendingMemberNotice(matchedMember);
        return;
      }

      const authMember: AuthUser = {
        id: matchedMember.id,
        name: matchedMember.name,
        email: matchedMember.email,
        role: 'anggota',
        roleTitle: `Anggota Koperasi (${matchedMember.memberNo})`,
        memberNo: matchedMember.memberNo,
        avatarBg: matchedMember.avatarBg,
        initials: matchedMember.initials,
        memberData: matchedMember,
      };
      onLogin(authMember);
      return;
    }

    setErrorMessage(
      'Akun tidak ditemukan. Masukkan email, nomor anggota terdaftar, atau pilih akun pada daftar cepat.'
    );
  };

  const handleQuickLoginPengurus = () => {
    onLogin(PENGURUS_USER);
  };

  const handleQuickLoginMember = (member: Member) => {
    if (member.status === 'Menunggu Verifikasi') {
      setPendingMemberNotice(member);
      return;
    }

    const authMember: AuthUser = {
      id: member.id,
      name: member.name,
      email: member.email,
      role: 'anggota',
      roleTitle: `Anggota Koperasi (${member.memberNo})`,
      memberNo: member.memberNo,
      avatarBg: member.avatarBg,
      initials: member.initials,
      memberData: member,
    };
    onLogin(authMember);
  };

  const handleSelfRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanName = regName.trim();
    if (!cleanName) return;

    const initials = cleanName
      .split(' ')
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() || '')
      .join('');

    const newMemberNo = `AG-2025-${Math.floor(1000 + Math.random() * 9000)}`;
    const newMember: Member = {
      id: `m-${Date.now()}`,
      name: cleanName,
      memberNo: newMemberNo,
      email: regEmail.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@email.com`,
      phone: regPhone.trim() || '0812-3456-7890',
      joinDate: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'Menunggu Verifikasi',
      category: regCategory,
      skor: 'Baru',
      initials: initials || 'AG',
      avatarBg: 'bg-[#dce2f3] text-[#151c27]',
      nik: regNik.trim() || '3201000000000000',
      simpananPokok: 500000,
      simpananWajib: 150000,
      simpananSukarela: 0,
      totalPinjamanAktif: 0,
      plafonMaksimal: 25000000,
    };

    if (onRegisterMember) {
      onRegisterMember(newMember);
    }

    setRegSuccessInfo(
      `Pendaftaran ${cleanName} (${newMemberNo}) berhasil dikirim! Status akun Anda adalah "Menunggu Verifikasi". Admin Muhammad Luqmanul Fikri sekarang dapat memverifikasi & menerima Anda di dashboard.`
    );

    // Reset inputs
    setRegName('');
    setRegNik('');
    setRegPhone('');
    setRegEmail('');
    setRegCategory('biasa');
    setSelectedTab('quick');
  };

  return (
    <div className="min-h-screen bg-[#f9f9ff] flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Bar Branding */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#004287] text-white flex items-center justify-center shadow-md">
            <span className="material-symbols-outlined text-[24px]">account_balance</span>
          </div>
          <div>
            <div className="font-bold text-[#004287] text-[18px] tracking-tight flex items-center gap-1.5">
              KopKita
              <span className="w-2 h-2 rounded-full bg-[#006e2b]"></span>
            </div>
            <div className="text-[11px] text-[#424751] font-medium">
              KSP Sejahtera Utama • Badan Hukum No. 518/BH/DISKOP/2012
            </div>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-[12px] text-[#737782] bg-white px-3 py-1.5 rounded-lg border border-[#c2c6d3]/50 shadow-xs">
          <span className="material-symbols-outlined text-[#006e2b] text-[16px]">security</span>
          <span>Sistem Keamanan Terenkripsi SSL 256-bit</span>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-6xl w-full mx-auto my-auto py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Form / Quick Login / Self-Registration (5 Cols) */}
          <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-2xl border border-[#c2c6d3]/70 shadow-lg space-y-6">
            <div>
              <span className="inline-block px-3 py-1 bg-[#d6e3ff] text-[#004287] text-[11px] font-bold rounded-full mb-2">
                PORTAL RESMI KOPERASI
              </span>
              <h1 className="text-[24px] font-bold text-[#151c27] tracking-tight">
                {selectedTab === 'register' ? 'Daftar Calon Anggota' : 'Masuk ke Akun Anda'}
              </h1>
              <p className="text-[13px] text-[#424751] mt-1">
                {selectedTab === 'register'
                  ? 'Isi formulir pendaftaran anggota baru untuk diproses dan diverifikasi oleh Admin Koperasi.'
                  : 'Akses sistem pengelolaan simpan pinjam, permohonan kredit, dan mutasi saldo anggota.'}
              </p>
            </div>

            {/* Error Notification */}
            {errorMessage && (
              <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-xl text-[#ba1a1a] text-[12px] flex items-start gap-2 animate-in fade-in">
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                  error
                </span>
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Registration Success Notification */}
            {regSuccessInfo && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-[#002108] text-[12px] flex items-start gap-2 animate-in fade-in">
                <span className="material-symbols-outlined text-[20px] text-[#006e2b] shrink-0 mt-0.5">
                  check_circle
                </span>
                <div className="flex-1">
                  <p className="font-semibold text-[#006e2b]">Pendaftaran Berhasil Terkirim!</p>
                  <p className="text-[11px] text-[#424751] mt-0.5">{regSuccessInfo}</p>
                </div>
              </div>
            )}

            {/* Tab Switcher: 3 tabs */}
            <div className="flex bg-[#f0f3ff] p-1 rounded-xl text-[12px] font-semibold gap-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedTab('quick');
                  setErrorMessage(null);
                }}
                className={`flex-1 py-2 px-1 rounded-lg transition-all flex items-center justify-center gap-1 ${
                  selectedTab === 'quick'
                    ? 'bg-white text-[#004287] shadow-xs'
                    : 'text-[#424751] hover:text-[#151c27]'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">touch_app</span>
                <span>Pilih Cepat</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTab('form');
                  setErrorMessage(null);
                }}
                className={`flex-1 py-2 px-1 rounded-lg transition-all flex items-center justify-center gap-1 ${
                  selectedTab === 'form'
                    ? 'bg-white text-[#004287] shadow-xs'
                    : 'text-[#424751] hover:text-[#151c27]'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">login</span>
                <span>Ketik Akun</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTab('register');
                  setErrorMessage(null);
                }}
                className={`flex-1 py-2 px-1 rounded-lg transition-all flex items-center justify-center gap-1 ${
                  selectedTab === 'register'
                    ? 'bg-[#1e5aa8] text-white shadow-xs'
                    : 'text-[#004287] hover:bg-white/50'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">person_add</span>
                <span>Daftar Baru</span>
              </button>
            </div>

            {/* Tab 1: Form Login */}
            {selectedTab === 'form' ? (
              <form onSubmit={handleFormLogin} className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#424751] mb-1">
                    Email / No. Anggota / Nama *
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#737782] text-[18px]">
                      account_circle
                    </span>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Contoh: AG-2021-0842 atau natan@email.com"
                      className="w-full h-11 pl-10 pr-3 border border-[#c2c6d3] rounded-xl text-[13px] text-[#151c27] focus:outline-none focus:border-[#004287] focus:ring-1 focus:ring-[#004287]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[13px] font-medium text-[#424751]">
                      Kata Sandi / PIN *
                    </label>
                    <span className="text-[11px] text-[#004287] font-medium cursor-pointer hover:underline">
                      Default: 123456
                    </span>
                  </div>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#737782] text-[18px]">
                      lock
                    </span>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-11 pl-10 pr-3 border border-[#c2c6d3] rounded-xl text-[13px] text-[#151c27] focus:outline-none focus:border-[#004287] focus:ring-1 focus:ring-[#004287]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[12px]">
                  <label className="flex items-center gap-2 cursor-pointer text-[#424751]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#c2c6d3] text-[#004287] focus:ring-[#004287]"
                    />
                    <span>Ingat sesi masuk</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 bg-[#1e5aa8] hover:bg-[#004287] text-white font-bold text-[14px] rounded-xl shadow-md transition-all active:scale-98 flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">login</span>
                  <span>Masuk ke Sistem</span>
                </button>
              </form>
            ) : selectedTab === 'register' ? (
              /* Tab 3: Self Registration Form */
              <form onSubmit={handleSelfRegisterSubmit} className="space-y-3.5 text-left">
                <div>
                  <label className="block text-[12px] font-medium text-[#424751] mb-1">
                    Nama Lengkap Sesuai KTP *
                  </label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Contoh: Rian Pratama"
                    className="w-full h-10 px-3 border border-[#c2c6d3] rounded-xl text-[13px] text-[#151c27] focus:outline-none focus:border-[#004287]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[12px] font-medium text-[#424751] mb-1">
                      NIK (16 Digit) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={16}
                      value={regNik}
                      onChange={(e) => setRegNik(e.target.value)}
                      placeholder="3201xxxxxxxxxxxx"
                      className="w-full h-10 px-3 border border-[#c2c6d3] rounded-xl text-[13px] text-[#151c27] focus:outline-none focus:border-[#004287]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#424751] mb-1">
                      No. WhatsApp / HP *
                    </label>
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full h-10 px-3 border border-[#c2c6d3] rounded-xl text-[13px] text-[#151c27] focus:outline-none focus:border-[#004287]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[12px] font-medium text-[#424751] mb-1">
                      Alamat Email
                    </label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="calon@email.com"
                      className="w-full h-10 px-3 border border-[#c2c6d3] rounded-xl text-[13px] text-[#151c27] focus:outline-none focus:border-[#004287]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#424751] mb-1">
                      Kategori Keanggotaan
                    </label>
                    <select
                      value={regCategory}
                      onChange={(e) => setRegCategory(e.target.value as any)}
                      className="w-full h-10 px-3 border border-[#c2c6d3] rounded-xl text-[13px] text-[#151c27] focus:outline-none focus:border-[#004287]"
                    >
                      <option value="biasa">Anggota Biasa</option>
                      <option value="luar-biasa">Anggota Luar Biasa</option>
                    </select>
                  </div>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-[#7c2d12] space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-amber-600">
                      verified_user
                    </span>
                    Alur Verifikasi Calon Anggota:
                  </div>
                  <p>
                    Data yang Anda kirimkan akan berstatus <strong>Menunggu Verifikasi</strong>. Admin Koperasi (<strong>Muhammad Luqmanul Fikri</strong>) memiliki wewenang untuk memeriksa berkas, menerima/menolak pendaftaran Anda.
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 bg-[#006e2b] hover:bg-[#005320] text-white font-bold text-[13px] rounded-xl shadow-md transition-all active:scale-98 flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">how_to_reg</span>
                  <span>Kirim Formulir Pendaftaran</span>
                </button>
              </form>
            ) : (
              /* Tab 2: Quick Selector Helper */
              <div className="space-y-3 text-[13px]">
                <p className="text-[12px] text-[#424751]">
                  Pilih peran Anda untuk masuk secara langsung tanpa perlu mengetik kata sandi:
                </p>

                {/* Primary Pengurus / Admin Button */}
                <div
                  onClick={handleQuickLoginPengurus}
                  className="p-3.5 rounded-xl border-2 border-[#004287] bg-[#f0f3ff] hover:bg-[#e7eefe] cursor-pointer transition-all flex items-center justify-between group shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#004287] text-white flex items-center justify-center font-bold text-[14px]">
                      LF
                    </div>
                    <div>
                      <div className="font-bold text-[#151c27] text-[14px] group-hover:text-[#004287]">
                        Muhammad Luqmanul Fikri
                      </div>
                      <div className="text-[11px] text-[#006e2b] font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#006e2b]"></span>
                        Kepala Operasional &amp; Admin (Akses Verifikasi)
                      </div>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-[#004287] text-[20px] group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </div>

                <div className="text-center text-[11px] text-[#737782] pt-1">
                  Atau pilih salah satu dari {members.length} anggota koperasi di sebelah kanan 👉
                </div>
              </div>
            )}

            {/* Quick credentials info box */}
            <div className="p-3.5 bg-slate-50 border border-[#c2c6d3]/40 rounded-xl text-[12px] text-[#424751] space-y-1.5">
              <div className="font-semibold text-[#151c27] flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#004287]">
                  info
                </span>
                Panduan Akun Akses:
              </div>
              <p className="text-[11px] text-[#737782]">
                • <strong>Admin (Muhammad Luqmanul Fikri)</strong>: Kelola kas, review &amp; verifikasi penerimaan/penolakan anggota baru, otorisasi pinjaman.
                <br />
                • <strong>Anggota</strong>: Cek simpanan, tagihan angsuran, dan ajukan permohonan kredit.
              </p>
            </div>
          </div>

          {/* Right Column: Registered Members Showcase & One-Click Selection (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#c2c6d3]/50 pb-3">
              <div>
                <h2 className="text-[18px] font-bold text-[#151c27]">
                  Pilih Akun Anggota Terdaftar ({members.length})
                </h2>
                <p className="text-[12px] text-[#424751]">
                  Klik pada profil anggota untuk masuk ke Portal Anggota masing-masing.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTab('register')}
                  className="px-3 py-1.5 rounded-lg bg-[#004287] hover:bg-[#1e5aa8] text-white text-[11px] font-bold flex items-center gap-1 shadow-xs transition-all"
                >
                  <span className="material-symbols-outlined text-[16px]">person_add</span>
                  <span>+ Daftar Anggota Baru</span>
                </button>
              </div>
            </div>

            {/* Grid of registered members */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
              {members.map((member, index) => (
                <div
                  key={member.id}
                  onClick={() => handleQuickLoginMember(member)}
                  className={`bg-white p-4 rounded-xl border transition-all flex flex-col justify-between group cursor-pointer ${
                    member.status === 'Menunggu Verifikasi'
                      ? 'border-amber-300 bg-amber-50/20 hover:border-amber-500 hover:shadow-md'
                      : 'border-[#c2c6d3]/60 hover:border-[#004287] hover:shadow-md'
                  }`}
                >
                  <div>
                    {/* Header: Avatar, Name & Status */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[12px] shrink-0 ${member.avatarBg}`}
                        >
                          {member.initials}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-[14px] text-[#151c27] group-hover:text-[#004287] truncate">
                            {index + 1}. {member.name}
                          </h3>
                          <span className="font-mono text-[11px] text-[#737782] block">
                            {member.memberNo}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          member.status === 'Aktif'
                            ? 'bg-[#86fb97]/40 text-[#002108]'
                            : member.status === 'Menunggu Verifikasi'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-slate-100 text-[#737782]'
                        }`}
                      >
                        {member.status === 'Aktif' ? 'Aktif' : member.status === 'Menunggu Verifikasi' ? 'Menunggu Verifikasi' : 'Nonaktif'}
                      </span>
                    </div>

                    {/* Member financial snippet */}
                    <div className="bg-[#f0f3ff] p-2.5 rounded-lg text-[11px] space-y-1 mb-3">
                      <div className="flex justify-between text-[#424751]">
                        <span>Simpanan Pokok + Wajib:</span>
                        <span className="font-mono font-semibold text-[#004287]">
                          {FORMAT_RUPIAH(member.simpananPokok + member.simpananWajib)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#424751]">
                        <span>Plafon Pinjaman:</span>
                        <span className="font-mono font-bold text-[#151c27]">
                          {FORMAT_RUPIAH(member.plafonMaksimal)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#737782]">
                        <span>Skor Kredit:</span>
                        <span className="font-bold text-[#004287]">{member.skor}</span>
                      </div>
                    </div>
                  </div>

                  {/* Action link */}
                  <div className="pt-2 border-t border-[#c2c6d3]/30 flex items-center justify-between text-[12px]">
                    <span className="text-[#737782] text-[11px] truncate max-w-[140px]">{member.email}</span>
                    <button
                      type="button"
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 transition-all ${
                        member.status === 'Menunggu Verifikasi'
                          ? 'bg-amber-500 hover:bg-amber-600 text-white'
                          : 'bg-[#004287] hover:bg-[#1e5aa8] text-white'
                      }`}
                    >
                      <span>{member.status === 'Menunggu Verifikasi' ? 'Review / Masuk' : 'Masuk'}</span>
                      <span className="material-symbols-outlined text-[14px]">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Callout box for new registered members */}
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-[12px] text-[#002108]">
              <span className="material-symbols-outlined text-[#006e2b] text-[20px] shrink-0">
                how_to_reg
              </span>
              <span>
                Setiap calon anggota yang mendaftar akan berstatus <strong>Menunggu Verifikasi</strong>. Sebagai Admin (Muhammad Luqmanul Fikri), Anda dapat memverifikasi untuk menerima atau menolaknya.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Notice Modal for Pending Members */}
      {pendingMemberNotice && (
        <div className="fixed inset-0 bg-[#0F172A]/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative animate-in fade-in zoom-in-95 border border-amber-200">
            <button
              onClick={() => setPendingMemberNotice(null)}
              className="absolute right-4 top-4 text-[#737782] hover:text-[#151c27] p-1 rounded-lg"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>

            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mb-3">
              <span className="material-symbols-outlined text-[26px]">pending_actions</span>
            </div>

            <h3 className="text-[17px] font-bold text-[#151c27]">
              Status: Menunggu Verifikasi Admin
            </h3>
            <p className="text-[13px] text-[#424751] mt-1.5">
              Pendaftaran anggota atas nama <strong>{pendingMemberNotice.name}</strong> ({pendingMemberNotice.memberNo}) saat ini masih menunggu verifikasi pengurus.
            </p>

            <div className="bg-[#f0f3ff] p-3 rounded-xl my-4 text-[12px] space-y-1 text-[#424751]">
              <div className="flex justify-between">
                <span>NIK:</span>
                <span className="font-mono font-medium">{pendingMemberNotice.nik}</span>
              </div>
              <div className="flex justify-between">
                <span>Telepon:</span>
                <span>{pendingMemberNotice.phone}</span>
              </div>
              <div className="flex justify-between">
                <span>Tanggal Daftar:</span>
                <span>{pendingMemberNotice.joinDate}</span>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setPendingMemberNotice(null);
                  onLogin(PENGURUS_USER);
                }}
                className="w-full py-2.5 px-4 bg-[#004287] hover:bg-[#1e5aa8] text-white rounded-xl font-bold text-[13px] flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
                <span>Masuk sebagai Admin Luqmanul Fikri &amp; Verifikasi</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const m = pendingMemberNotice;
                  setPendingMemberNotice(null);
                  const authMember: AuthUser = {
                    id: m.id,
                    name: m.name,
                    email: m.email,
                    role: 'anggota',
                    roleTitle: `Anggota Koperasi (${m.memberNo})`,
                    memberNo: m.memberNo,
                    avatarBg: m.avatarBg,
                    initials: m.initials,
                    memberData: m,
                  };
                  onLogin(authMember);
                }}
                className="w-full py-2.5 px-4 bg-white hover:bg-[#f0f3ff] border border-[#c2c6d3] text-[#424751] rounded-xl font-semibold text-[13px] transition-all"
              >
                Lihat Status di Portal Anggota ({pendingMemberNotice.name})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="max-w-6xl w-full mx-auto pt-6 border-t border-[#c2c6d3]/40 flex flex-col sm:flex-row items-center justify-between text-[11px] text-[#737782] gap-2">
        <div>
          © 2025 Koperasi Simpan Pinjam Sejahtera Utama (KopKita). Hak Cipta Dilindungi Undang-Undang.
        </div>
        <div className="flex items-center gap-4">
          <span className="hover:underline cursor-pointer">Syarat &amp; Ketentuan AD/ART</span>
          <span>•</span>
          <span className="hover:underline cursor-pointer">Kebijakan Privasi Anggota</span>
          <span>•</span>
          <span className="hover:underline cursor-pointer">Bantuan Call Center 1500-888</span>
        </div>
      </div>
    </div>
  );
};
