import React from 'react';
import {
  Member,
  Transaction,
  DueInstallment,
  LoanApplication,
  FORMAT_RUPIAH,
} from '../types';

interface PortalAnggotaViewProps {
  member: Member;
  transactions: Transaction[];
  dueInstallments: DueInstallment[];
  loanApplications: LoanApplication[];
  onOpenReceipt: (tx: Transaction) => void;
  onNavigate: (view: any) => void;
  onOpenNewTransaction: () => void;
  onSwitchToPengurus?: () => void;
}

export const PortalAnggotaView: React.FC<PortalAnggotaViewProps> = ({
  member,
  transactions,
  dueInstallments,
  loanApplications,
  onOpenReceipt,
  onNavigate,
  onOpenNewTransaction,
  onSwitchToPengurus,
}) => {
  // Filter data specifically for this logged-in member
  const memberTransactions = transactions.filter(
    (t) =>
      t.memberNo === member.memberNo ||
      t.memberName.toLowerCase().includes(member.name.toLowerCase())
  );

  const memberDues = dueInstallments.filter(
    (d) =>
      d.memberNo === member.memberNo ||
      d.memberName.toLowerCase().includes(member.name.toLowerCase())
  );

  const memberApplications = loanApplications.filter(
    (a) =>
      a.memberNo === member.memberNo ||
      a.memberName.toLowerCase().includes(member.name.toLowerCase())
  );

  const totalSimpanan =
    member.simpananPokok + member.simpananWajib + member.simpananSukarela;

  return (
    <div className="space-y-6">
      {/* Banner Notice for Pending Verification */}
      {member.status === 'Menunggu Verifikasi' && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 animate-in fade-in">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[24px] text-amber-600 shrink-0">
              pending_actions
            </span>
            <div>
              <div className="font-bold text-[14px]">
                Status Keanggotaan Anda: Menunggu Verifikasi Pengurus
              </div>
              <div className="text-[12px] text-amber-800">
                Berkas pendaftaran KYC Anda telah diterima. Kepala Operasional (Muhammad Luqmanul Fikri) sedang meninjau berkas Anda.
              </div>
            </div>
          </div>
          {onSwitchToPengurus && (
            <button
              onClick={onSwitchToPengurus}
              className="px-3.5 py-1.5 bg-[#004287] text-white rounded-lg text-[12px] font-semibold hover:bg-[#1e5aa8] transition-colors shrink-0"
            >
              Masuk Akun Pengurus untuk Terima
            </button>
          )}
        </div>
      )}

      {/* Member Header Card */}
      <div className="bg-gradient-to-r from-[#004287] via-[#1e5aa8] to-[#003166] text-white p-6 sm:p-8 rounded-2xl shadow-md relative overflow-hidden">
        {/* Subtle decorative circles */}
        <div className="absolute right-0 top-0 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-[22px] shadow-md border-2 border-white/20 shrink-0 ${member.avatarBg}`}
            >
              {member.initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/20 font-mono font-semibold">
                  {member.memberNo}
                </span>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${
                    member.status === 'Aktif'
                      ? 'bg-[#86fb97] text-[#002108]'
                      : 'bg-amber-200 text-amber-950'
                  }`}
                >
                  {member.status}
                </span>
              </div>
              <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight">
                Halo, {member.name}!
              </h1>
              <p className="text-[13px] text-white/80">
                NIK: {member.nik} • Bergabung sejak {member.joinDate}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center">
            <button
              onClick={() => onNavigate('pengajuan-pinjaman')}
              className="px-4 py-2 bg-white text-[#004287] hover:bg-[#f0f3ff] font-bold text-[13px] rounded-xl shadow-sm transition-all flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">payments</span>
              <span>Ajukan Pinjaman</span>
            </button>
            <button
              onClick={onOpenNewTransaction}
              className="px-4 py-2 bg-[#86fb97] text-[#002108] hover:bg-[#6be07d] font-bold text-[13px] rounded-xl shadow-sm transition-all flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>Setor Simpanan</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Financial Balances */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Simpanan */}
        <div className="bg-white p-5 rounded-xl border border-[#c2c6d3]/60 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <span className="text-[12px] font-medium text-[#424751] block mb-1">
            Total Seluruh Simpanan
          </span>
          <div className="text-[24px] font-bold text-[#004287] tracking-tight font-mono">
            {FORMAT_RUPIAH(totalSimpanan)}
          </div>
          <span className="text-[11px] text-[#006e2b] font-medium mt-1 block">
            Hak Sisa Hasil Usaha (SHU) Berjalan
          </span>
        </div>

        {/* Simpanan Pokok */}
        <div className="bg-white p-5 rounded-xl border border-[#c2c6d3]/60 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <span className="text-[12px] font-medium text-[#424751] block mb-1">
            Simpanan Pokok (Modal Awal)
          </span>
          <div className="text-[20px] font-bold text-[#151c27] tracking-tight font-mono">
            {FORMAT_RUPIAH(member.simpananPokok)}
          </div>
          <span className="text-[11px] text-[#737782] mt-1 block">
            Setoran wajib keanggotaan
          </span>
        </div>

        {/* Simpanan Wajib */}
        <div className="bg-white p-5 rounded-xl border border-[#c2c6d3]/60 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <span className="text-[12px] font-medium text-[#424751] block mb-1">
            Simpanan Wajib Terkumpul
          </span>
          <div className="text-[20px] font-bold text-[#151c27] tracking-tight font-mono">
            {FORMAT_RUPIAH(member.simpananWajib)}
          </div>
          <span className="text-[11px] text-[#737782] mt-1 block">
            Iuran bulanan Rp150.000
          </span>
        </div>

        {/* Simpanan Sukarela */}
        <div className="bg-white p-5 rounded-xl border border-[#c2c6d3]/60 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <span className="text-[12px] font-medium text-[#424751] block mb-1">
            Tabungan Sukarela
          </span>
          <div className="text-[20px] font-bold text-[#006e2b] tracking-tight font-mono">
            {FORMAT_RUPIAH(member.simpananSukarela)}
          </div>
          <span className="text-[11px] text-[#006e2b] font-medium mt-1 block">
            Bisa ditarik sewaktu-waktu
          </span>
        </div>
      </div>

      {/* Credit & Plafond Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Plafond & Credit Score */}
        <div className="bg-white p-5 rounded-xl border border-[#c2c6d3]/60 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex items-center justify-between">
          <div>
            <span className="text-[12px] text-[#424751] block">Plafon Pinjaman Maksimal</span>
            <span className="text-[22px] font-bold text-[#004287] font-mono">
              {FORMAT_RUPIAH(member.plafonMaksimal)}
            </span>
            <span className="text-[11px] text-[#006e2b] block mt-0.5">
              Skor Kredit: <strong>{member.skor}</strong> (Layak Kredit)
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#d6e3ff] text-[#004287] flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">verified_user</span>
          </div>
        </div>

        {/* Active Loan */}
        <div className="bg-white p-5 rounded-xl border border-[#c2c6d3]/60 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex items-center justify-between">
          <div>
            <span className="text-[12px] text-[#424751] block">Sisa Pokok Pinjaman Aktif</span>
            <span className="text-[22px] font-bold text-[#151c27] font-mono">
              {FORMAT_RUPIAH(member.totalPinjamanAktif)}
            </span>
            <span className="text-[11px] text-[#737782] block mt-0.5">
              {member.totalPinjamanAktif > 0 ? 'Angsuran berjalan lancar' : 'Tidak ada pinjaman berjalan'}
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#e7eefe] text-[#1e5aa8] flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">credit_card</span>
          </div>
        </div>

        {/* Tagihan Jatuh Tempo Terdekat */}
        <div className="bg-white p-5 rounded-xl border border-[#c2c6d3]/60 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex items-center justify-between">
          <div>
            <span className="text-[12px] text-[#424751] block">Tagihan Bulan Ini</span>
            <span className="text-[22px] font-bold text-[#ba1a1a] font-mono">
              {memberDues.length > 0 ? FORMAT_RUPIAH(memberDues[0].amount) : 'Rp0'}
            </span>
            <span className="text-[11px] text-[#737782] block mt-0.5">
              {memberDues.length > 0 ? memberDues[0].dueDate : 'Semua tagihan lunas'}
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-100 text-[#ba1a1a] flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">event_upcoming</span>
          </div>
        </div>
      </div>

      {/* Loan applications under review for this member */}
      {memberApplications.length > 0 && (
        <div className="bg-white p-5 rounded-xl border border-[#c2c6d3]/60 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <h3 className="font-bold text-[15px] text-[#151c27] mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-[#004287]">pending_actions</span>
            <span>Pengajuan Pinjaman Sedang Diproses</span>
          </h3>
          <div className="space-y-2">
            {memberApplications.map((app) => (
              <div
                key={app.id}
                className="p-3.5 bg-[#f0f3ff] rounded-xl border border-[#c2c6d3]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px]"
              >
                <div>
                  <div className="font-bold text-[#151c27]">{app.loanType}</div>
                  <div className="text-[11px] text-[#737782]">
                    Nominal: <strong className="text-[#004287]">{FORMAT_RUPIAH(app.amount)}</strong> • Tenor: {app.tenor}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#d6e3ff] text-[#004287] font-semibold text-[11px] self-start sm:self-auto">
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Member Personal Transactions Table */}
      <div className="bg-white rounded-xl border border-[#c2c6d3]/60 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="p-4 border-b border-[#c2c6d3]/40 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-[16px] text-[#151c27]">
              Riwayat Transaksi &amp; Setoran Anda
            </h3>
            <p className="text-[12px] text-[#737782]">
              Penerimaan setoran dan pencairan resmi atas nama {member.name}
            </p>
          </div>
          <button
            onClick={onOpenNewTransaction}
            className="text-[12px] text-[#004287] font-semibold hover:underline"
          >
            + Setor Dana
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="bg-[#f0f3ff] text-[#424751] font-semibold border-b border-[#c2c6d3]/60 text-[12px]">
                <th className="py-3 px-4">NO. KUITANSI &amp; WAKTU</th>
                <th className="py-3 px-4">JENIS TRANSAKSI</th>
                <th className="py-3 px-4">SALURAN BAYAR</th>
                <th className="py-3 px-4 text-right">NOMINAL</th>
                <th className="py-3 px-4 text-center">STATUS</th>
                <th className="py-3 px-4 text-center">KUITANSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c2c6d3]/30">
              {memberTransactions.length > 0 ? (
                memberTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#f9f9ff]">
                    <td className="py-3 px-4">
                      <div className="font-mono text-[12px] font-semibold text-[#151c27]">
                        {tx.txNo}
                      </div>
                      <span className="text-[11px] text-[#737782]">{tx.timestamp}</span>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#151c27]">
                      {tx.type}
                    </td>
                    <td className="py-3 px-4 text-[#424751] text-[12px]">
                      {tx.channel}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      <span className={tx.isNegative ? 'text-[#ba1a1a]' : 'text-[#006e2b]'}>
                        {tx.isNegative ? '-' : '+'}
                        {FORMAT_RUPIAH(tx.amount)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-[#86fb97]/40 text-[#002108] text-[11px] font-semibold">
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => onOpenReceipt(tx)}
                        className="p-1 text-[#004287] hover:bg-[#e7eefe] rounded"
                        title="Unduh / Cetak Kuitansi"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          receipt_long
                        </span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#737782] text-[13px]">
                    Belum ada riwayat transaksi pembukuan untuk akun ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
