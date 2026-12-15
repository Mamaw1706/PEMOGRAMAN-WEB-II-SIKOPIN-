import React, { useState } from 'react';
import {
  ViewType,
  Member,
  Transaction,
  LoanApplication,
  DueInstallment,
  AuthUser,
} from './types';
import {
  INITIAL_MEMBERS,
  INITIAL_TRANSACTIONS,
  INITIAL_LOAN_APPLICATIONS,
  INITIAL_DUE_INSTALLMENTS,
} from './data/mockData';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardOperasional } from './components/DashboardOperasional';
import { DashboardRingkasan } from './components/DashboardRingkasan';
import { DataAnggotaView } from './components/DataAnggotaView';
import { AjukanPinjamanView } from './components/AjukanPinjamanView';
import { LaporanKeuanganView } from './components/LaporanKeuanganView';
import { SimpananView } from './components/SimpananView';
import { AngsuranView } from './components/AngsuranView';
import { PengaturanView } from './components/PengaturanView';
import { LoginView } from './components/LoginView';
import { PortalAnggotaView } from './components/PortalAnggotaView';
import {
  NewTransactionModal,
  NewMemberModal,
  ReceiptModal,
  WhatsAppModal,
} from './components/Modals';

const DEFAULT_PENGURUS: AuthUser = {
  id: 'pengurus-1',
  name: 'Muhammad Luqmanul Fikri, S.E.',
  email: 'muhammad.luqmanulfikri@kopkita.id',
  role: 'pengurus',
  roleTitle: 'Kepala Operasional',
  avatarBg: 'bg-[#004287] text-white',
  initials: 'LF',
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(DEFAULT_PENGURUS);
  const [currentView, setCurrentView] = useState<ViewType>('dashboard-operasional');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Data state
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [loanApplications, setLoanApplications] = useState<LoanApplication[]>(INITIAL_LOAN_APPLICATIONS);
  const [dueInstallments, setDueInstallments] = useState<DueInstallment[]>(INITIAL_DUE_INSTALLMENTS);

  // Modal states
  const [newTransactionOpen, setNewTransactionOpen] = useState(false);
  const [newMemberOpen, setNewMemberOpen] = useState(false);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [whatsAppModalData, setWhatsAppModalData] = useState<{
    memberName: string;
    phone: string;
    amount: number;
    dueDate: string;
  } | null>(null);
  const [selectedMemberForLoan, setSelectedMemberForLoan] = useState<Member | null>(null);

  // Global Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleLogin = (user: AuthUser) => {
    setCurrentUser(user);
    if (user.role === 'anggota') {
      setCurrentView('portal-anggota');
    } else {
      setCurrentView('dashboard-operasional');
    }
    showToast(`Berhasil masuk sebagai ${user.name} (${user.roleTitle})`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    showToast('Sesi Anda telah diakhiri. Silakan masuk kembali.');
  };

  // Handlers
  const handleAddTransaction = (newTx: Omit<Transaction, 'id'>) => {
    const createdTx: Transaction = {
      ...newTx,
      id: `tx-${Date.now()}`,
    };
    setTransactions((prev) => [createdTx, ...prev]);
    showToast(`Transaksi ${createdTx.txNo} berhasil dibukukan ke kas.`);
  };

  const handleAddMember = (newMember: Member) => {
    setMembers((prev) => [newMember, ...prev]);
    if (newMember.status === 'Aktif') {
      showToast(`Anggota baru ${newMember.name} (${newMember.memberNo}) berhasil didaftarkan dan langsung diterima aktif.`);
    } else {
      showToast(`Anggota baru ${newMember.name} (${newMember.memberNo}) didaftarkan, menunggu verifikasi pengurus.`);
    }
  };

  const handleApproveMember = (memberId: string) => {
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              status: 'Aktif',
              skor: m.skor === 'Baru' ? 'A (750)' : m.skor,
              avatarBg: 'bg-[#86fb97] text-[#002108]',
            }
          : m
      )
    );
    const target = members.find((m) => m.id === memberId);
    showToast(`Pendaftaran ${target?.name || 'anggota'} resmi diterima & akun diaktifkan!`);
  };

  const handleRejectMember = (memberId: string) => {
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? { ...m, status: 'Nonaktif' }
          : m
      )
    );
    const target = members.find((m) => m.id === memberId);
    showToast(`Pendaftaran ${target?.name || 'anggota'} ditolak/dinonaktifkan.`);
  };

  const handleOpenWhatsApp = (due: DueInstallment) => {
    const member = members.find((m) => m.memberNo === due.memberNo) || {
      phone: '0812-3456-7890',
    };
    setWhatsAppModalData({
      memberName: due.memberName,
      phone: member.phone,
      amount: due.amount,
      dueDate: due.dueDate,
    });
  };

  const handleSendWhatsApp = () => {
    if (whatsAppModalData) {
      showToast(`Pengingat WhatsApp berhasil dikirim ke ${whatsAppModalData.memberName}.`);
      setWhatsAppModalData(null);
    }
  };

  const handleSubmitLoan = (loanData: any) => {
    const newApp: LoanApplication = {
      id: `app-${Date.now()}`,
      memberName: loanData.memberName,
      memberNo: loanData.memberNo,
      score: loanData.score,
      initials: loanData.initials,
      avatarBg: loanData.avatarBg,
      tenor: loanData.tenor,
      loanType: loanData.loanType,
      amount: loanData.amount,
      status: 'Menunggu Verifikasi Pengurus',
      statusColor: 'bg-[#a72f2e]',
      actionLabel: 'Review',
    };
    setLoanApplications((prev) => [newApp, ...prev]);
    showToast(`Pengajuan pinjaman ${loanData.memberName} sebesar Rp${loanData.amount.toLocaleString('id-ID')} berhasil diajukan.`);
  };

  const handleReviewLoan = (app: LoanApplication) => {
    if (app.actionLabel === 'Cairkan') {
      const txNo = `TX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
      const pencairanTx: Transaction = {
        id: `tx-${Date.now()}`,
        txNo,
        timestamp: '15 Sep 2025, 14:30 WIB',
        date: '15 Sep 2025',
        time: '14:30 WIB',
        memberName: app.memberName,
        memberNo: app.memberNo,
        memberInitials: app.initials,
        memberAvatarBg: app.avatarBg,
        type: `Pencairan ${app.loanType}`,
        category: 'pencairan',
        amount: app.amount,
        isNegative: true,
        channel: 'Transfer Bank BCA',
        channelIcon: 'account_balance',
        status: 'Disetujui',
        runningBalance: 1012400000,
      };
      setTransactions((prev) => [pencairanTx, ...prev]);
      setLoanApplications((prev) => prev.filter((a) => a.id !== app.id));
      showToast(`Pinjaman ${app.memberName} sebesar Rp${app.amount.toLocaleString('id-ID')} berhasil dicairkan.`);
    } else {
      showToast(`Membuka berkas analisis kredit surveyor untuk ${app.memberName}.`);
      setCurrentView('pengajuan-pinjaman');
    }
  };

  // If not logged in, show Login Page
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#f9f9ff]">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#151c27] text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 border border-[#c2c6d3]/30 animate-in fade-in slide-in-from-bottom-3">
            <span className="material-symbols-outlined text-[#83f894] text-[20px]">
              check_circle
            </span>
            <span className="text-[13px] font-medium">{toastMessage}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="ml-2 text-[#737782] hover:text-white"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        )}
        <LoginView
          members={members}
          onLogin={handleLogin}
          onRegisterMember={handleAddMember}
        />
      </div>
    );
  }

  const activeMemberForPortal =
    (currentUser.role === 'anggota'
      ? members.find((m) => m.id === currentUser.id)
      : null) ||
    currentUser.memberData ||
    members[0];

  return (
    <div className="min-h-screen bg-[#f9f9ff] text-[#151c27] flex">
      {/* Toast popup */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#151c27] text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 border border-[#c2c6d3]/30 animate-in fade-in slide-in-from-bottom-3">
          <span className="material-symbols-outlined text-[#83f894] text-[20px]">
            check_circle
          </span>
          <span className="text-[13px] font-medium">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 text-[#737782] hover:text-white"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}

      {/* Sidebar navigation */}
      <Sidebar
        currentView={currentView}
        onNavigate={setCurrentView}
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        currentUser={currentUser}
        onLogout={handleLogout}
        membersCount={members.length}
        pendingMembersCount={members.filter((m) => m.status === 'Menunggu Verifikasi').length}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[260px]">
        <Header
          onOpenNewTransaction={() => setNewTransactionOpen(true)}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          onSearchChange={setSearchQuery}
          searchQuery={searchQuery}
          currentUser={currentUser}
          onLogout={handleLogout}
        />

        <main className="flex-1 pt-[88px] pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {/* Active View Router */}
          {currentView === 'portal-anggota' ? (
            <PortalAnggotaView
              member={activeMemberForPortal}
              transactions={transactions}
              dueInstallments={dueInstallments}
              loanApplications={loanApplications}
              onOpenReceipt={setReceiptTx}
              onNavigate={setCurrentView}
              onOpenNewTransaction={() => setNewTransactionOpen(true)}
              onSwitchToPengurus={() => handleLogin(DEFAULT_PENGURUS)}
            />
          ) : currentView === 'dashboard' || currentView === 'dashboard-operasional' ? (
            <DashboardOperasional
              transactions={transactions}
              loanApplications={loanApplications}
              onOpenReceipt={setReceiptTx}
              onOpenNewTransaction={() => setNewTransactionOpen(true)}
              onNavigate={setCurrentView}
              onReviewLoan={handleReviewLoan}
              members={members}
              onApproveMember={handleApproveMember}
              onRejectMember={handleRejectMember}
            />
          ) : currentView === 'dashboard-ringkasan' ? (
            <DashboardRingkasan
              dueInstallments={dueInstallments}
              onOpenWhatsApp={handleOpenWhatsApp}
              onNavigate={setCurrentView}
              members={members}
            />
          ) : currentView === 'data-anggota' ? (
            <DataAnggotaView
              members={members}
              onOpenNewMember={() => setNewMemberOpen(true)}
              onNavigate={setCurrentView}
              onApproveMember={handleApproveMember}
              onRejectMember={handleRejectMember}
              onSelectMemberForLoan={(m) => {
                setSelectedMemberForLoan(m);
                setCurrentView('pengajuan-pinjaman');
              }}
            />
          ) : currentView === 'pengajuan-pinjaman' ? (
            <AjukanPinjamanView
              members={members}
              selectedMember={selectedMemberForLoan}
              onNavigate={setCurrentView}
              onSubmitLoan={handleSubmitLoan}
            />
          ) : currentView === 'laporan-keuangan' ? (
            <LaporanKeuanganView
              transactions={transactions}
              onOpenReceipt={setReceiptTx}
              onNavigate={setCurrentView}
            />
          ) : currentView === 'simpanan-pokok' ? (
            <SimpananView
              type="pokok"
              members={members}
              onOpenNewTransaction={() => setNewTransactionOpen(true)}
              onNavigate={setCurrentView}
            />
          ) : currentView === 'simpanan-wajib' ? (
            <SimpananView
              type="wajib"
              members={members}
              onOpenNewTransaction={() => setNewTransactionOpen(true)}
              onNavigate={setCurrentView}
            />
          ) : currentView === 'simpanan-sukarela' ? (
            <SimpananView
              type="sukarela"
              members={members}
              onOpenNewTransaction={() => setNewTransactionOpen(true)}
              onNavigate={setCurrentView}
            />
          ) : currentView === 'angsuran-pinjaman' ? (
            <AngsuranView
              isHistory={false}
              dueInstallments={dueInstallments}
              transactions={transactions}
              onOpenReceipt={setReceiptTx}
              onOpenWhatsApp={handleOpenWhatsApp}
              onOpenNewTransaction={() => setNewTransactionOpen(true)}
              onNavigate={setCurrentView}
            />
          ) : currentView === 'riwayat-pinjaman' ? (
            <AngsuranView
              isHistory={true}
              dueInstallments={dueInstallments}
              transactions={transactions}
              onOpenReceipt={setReceiptTx}
              onOpenWhatsApp={handleOpenWhatsApp}
              onOpenNewTransaction={() => setNewTransactionOpen(true)}
              onNavigate={setCurrentView}
            />
          ) : currentView === 'pengaturan-akun' ? (
            <PengaturanView onNavigate={setCurrentView} />
          ) : null}
        </main>
      </div>

      {/* Global Modals */}
      <NewTransactionModal
        isOpen={newTransactionOpen}
        onClose={() => setNewTransactionOpen(false)}
        members={members}
        onAddTransaction={handleAddTransaction}
      />

      <NewMemberModal
        isOpen={newMemberOpen}
        onClose={() => setNewMemberOpen(false)}
        onAddMember={handleAddMember}
      />

      <ReceiptModal
        transaction={receiptTx}
        onClose={() => setReceiptTx(null)}
      />

      <WhatsAppModal
        isOpen={!!whatsAppModalData}
        onClose={() => setWhatsAppModalData(null)}
        data={whatsAppModalData}
        onSend={handleSendWhatsApp}
      />
    </div>
  );
}
