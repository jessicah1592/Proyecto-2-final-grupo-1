import React, { useState, useEffect } from 'react'
import { ShieldCheck, Eye, Share2, BarChart3, Lock, FolderTree } from 'lucide-react'
import logo from './logo.png'
import { EmailProvider, useEmail } from './context/EmailContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { FileProvider, useFiles } from './context/FileContext'
import { ChatProvider } from './context/ChatContext'
import { Navbar } from './components/layout/Navbar'
import { Sidebar } from './components/layout/Sidebar'
import { EmailNotificationDrawer, EmailToast } from './components/layout/EmailNotificationDrawer'
import { FileList } from './components/files/FileList'
import { TrashView } from './components/trash/TrashView'
import { StatsDashboard } from './components/stats/StatsDashboard'
import { AdminDashboard } from './components/admin/AdminDashboard'
import { ChatDrawer, ChatToast } from './components/chat/ChatDrawer'
import { LoginModal } from './components/auth/LoginModal'
import { RegisterModal } from './components/auth/RegisterModal'
import { VerifyModal } from './components/auth/VerifyModal'
import { ForgotPasswordModal } from './components/auth/ForgotPasswordModal'
import { ResetPasswordModal } from './components/auth/ResetPasswordModal'
import { ProfileModal } from './components/auth/ProfileModal'
import { FileUploadModal } from './components/files/FileUploadModal'
import { CreateFolderModal } from './components/folders/CreateFolderModal'
import { ManageFolderModal } from './components/folders/ManageFolderModal'
import { FilePreviewModal } from './components/files/FilePreviewModal'
import { FileDetailsModal } from './components/files/FileDetailsModal'
import { MoveCopyModal } from './components/files/MoveCopyModal'
import { ShareLinksModal } from './components/shares/ShareLinksModal'
import { UpgradeModal } from './components/plans/UpgradeModal'
import { PaymentModal } from './components/plans/PaymentModal'
import { PlanComparison } from './components/plans/PlanComparison'
import { PublicShareView } from './components/shares/PublicShareView'
import { ReportsView } from './components/reports/ReportsView'

const AppContent = () => {
  const {
    currentUser,
    users,
    verifyAccount,
    isLoadingAuth,
    sessionClosedNotice,
    clearSessionClosedNotice
  } = useAuth()
  const {
    files,
    folders,
    downloadLinks,
    isLoadingFiles,
    recordDownload,
    previewFile,
    setPreviewFile,
    detailsFile,
    setDetailsFile,
    isUploadModalOpen,
    setIsUploadModalOpen,
    isCreateFolderModalOpen,
    setIsCreateFolderModalOpen
  } = useFiles()

  const [activeView, setActiveView] = useState('files')
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)
  const [isVerifyOpen, setIsVerifyOpen] = useState(false)
  const [verifyEmailTarget, setVerifyEmailTarget] = useState('')
  const [verifyTokenTarget, setVerifyTokenTarget] = useState('')
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false)
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false)
  const [resetTokenTarget, setResetTokenTarget] = useState('')
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false)
  const [planToPay, setPlanToPay] = useState(null)
  const [folderToEdit, setFolderToEdit] = useState(null)
  const [folderToManage, setFolderToManage] = useState(null)
  const [shareTarget, setShareTarget] = useState(null)
  const [moveCopyTarget, setMoveCopyTarget] = useState(null)

  const [publicShareToken, setPublicShareToken] = useState(null)
  const [publicSharePwd, setPublicSharePwd] = useState(null)

  useEffect(() => {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
    const params = new URLSearchParams(window.location.search)
    const share = params.get('share')
    const pwd = params.get('pwd')
    const verify = params.get('verify')
    const tokenParam = params.get('token')
    const legacyReset = params.get('reset')
    const email = params.get('email')

    if (share) {
      setPublicShareToken(share)
      setPublicSharePwd(pwd || '')
    }

    if (verify && email) {
      setVerifyEmailTarget(email)
      setVerifyTokenTarget(verify)
      setIsVerifyOpen(true)
    }

    if (pathname === '/reset-password' || tokenParam || legacyReset) {
      setResetTokenTarget(tokenParam || legacyReset || '')
      setIsResetPasswordOpen(true)
    } else if (pathname === '/forgot-password') {
      setIsForgotPasswordOpen(true)
    }
  }, [])

  useEffect(() => {
    if (!currentUser) {
      setActiveView('files')
      setIsProfileOpen(false)
      setIsUpgradeOpen(false)
      return
    }
    if (activeView === 'admin' && currentUser.role !== 'admin') {
      setActiveView('files')
    }
  }, [currentUser, activeView])

  useEffect(() => {
    if (sessionClosedNotice) {
      setActiveView('files')
      setIsProfileOpen(false)
      setIsUpgradeOpen(false)
      setIsLoginOpen(true)
    }
  }, [sessionClosedNotice])

  if (isLoadingAuth || isLoadingFiles) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        <p className="text-xs font-semibold">Cargando datos desde SQLite...</p>
      </div>
    )
  }

  if (publicShareToken) {
    return (
      <PublicShareView
        token={publicShareToken}
        urlPassword={publicSharePwd}
        onRecordDownload={recordDownload}
        onClose={() => {
          setPublicShareToken(null)
          window.history.pushState({}, '', window.location.pathname)
        }}
      />
    )
  }

  const handleOpenVerifyModal = (email, token = '') => {
    setVerifyEmailTarget(email)
    setVerifyTokenTarget(token)
    setIsVerifyOpen(true)
  }

  const handleOpenResetPasswordModal = (token = '') => {
    setResetTokenTarget(token)
    setIsResetPasswordOpen(true)
  }

  const handleCloseResetPasswordModal = () => {
    setIsResetPasswordOpen(false)
    if (
      window.location.pathname.startsWith('/reset-password') ||
      window.location.search.includes('token=') ||
      window.location.search.includes('reset=')
    ) {
      window.history.replaceState({}, '', '/')
    }
  }

  const handleCloseForgotPasswordModal = () => {
    setIsForgotPasswordOpen(false)
    if (window.location.pathname.startsWith('/forgot-password')) {
      window.history.replaceState({}, '', '/')
    }
  }

  const handleConfirmTokenFromEmail = async (email, token) => {
    try {
      await verifyAccount(email, token)
      setIsVerifyOpen(false)
      if (window.location.search.includes('verify=')) {
        window.history.replaceState({}, '', window.location.pathname)
      }
      alert(`¡Cuenta (${email}) confirmada exitosamente! Ya puedes iniciar sesión.`)
      setIsLoginOpen(true)
    } catch (e) {
      handleOpenVerifyModal(email, token)
    }
  }

  const handleResetTokenFromEmail = (_email, token) => {
    if (token) {
      handleOpenResetPasswordModal(token)
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex flex-col font-sans">
      <Navbar
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenRegister={() => setIsRegisterOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenUpgrade={() => setIsUpgradeOpen(true)}
        activeView={activeView}
        setActiveView={setActiveView}
      />

      {currentUser && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'files', label: 'Archivos' },
            { id: 'trash', label: 'Papelera' },
            { id: 'stats', label: 'Estadísticas' },
            { id: 'reports', label: 'Reportes' },
            { id: 'plans', label: 'Planes' },
            ...(currentUser.role === 'admin' ? [{ id: 'admin', label: 'Administración' }] : [])
          ].map(item => (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeView === item.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        {currentUser && (
          <Sidebar
            activeView={activeView}
            setActiveView={setActiveView}
            onOpenUpgrade={() => setIsUpgradeOpen(true)}
          />
        )}

        <main className="flex-1 p-4 sm:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {!currentUser ? (
            <div className="max-w-4xl mx-auto py-8 sm:py-12 space-y-8">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-8 sm:p-12 text-center space-y-6">
                <div className="flex flex-col items-center gap-3">
                  <img
                    src={logo}
                    alt="Logo de CloudBox"
                    className="w-16 h-16 rounded-2xl object-cover ring-1 ring-slate-200 shadow-sm"
                  />
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[11px] font-semibold">
                    <Lock className="w-3 h-3" />
                    Plataforma Corporativa de Almacenamiento Seguro
                  </span>
                </div>

                <div className="max-w-2xl mx-auto space-y-3">
                  <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                    Gestiona, organiza y comparte tus archivos con control total
                  </h1>
                  <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                    Almacena documentos en carpetas jerárquicas, previsualiza archivos sin descargas previas, audita enlaces protegidos con contraseña y colabora mediante mensajería directa.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => setIsLoginOpen(true)}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm shadow-sm transition-colors"
                  >
                    Iniciar Sesión
                  </button>
                  <button
                    onClick={() => setIsRegisterOpen(true)}
                    className="px-6 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl font-semibold text-sm transition-colors"
                  >
                    Crear Cuenta Nueva
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-100">
                    <FolderTree className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">Organización Jerárquica</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">Carpetas personalizadas, papelera de reciclaje y control exacto de tu cuota.</p>
                </div>
                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-100">
                    <Eye className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">Visor Integrado</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">Previsualización inmediata de imágenes, audio, video, PDF y código.</p>
                </div>
                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-100">
                    <Share2 className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">Enlaces Auditables</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">Múltiples enlaces simultáneos con clave, expiración y trazabilidad.</p>
                </div>
                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-100">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">Seguridad y Auditoría</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">Sesiones HTTPOnly, verificación real por correo y panel de moderación.</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {activeView === 'files' && (
                <FileList
                  onNewFolder={() => {
                    setFolderToEdit(null)
                    setIsCreateFolderModalOpen(true)
                  }}
                  onUpload={() => setIsUploadModalOpen(true)}
                  onEditFolder={(folder) => {
                    setFolderToEdit(folder)
                    setIsCreateFolderModalOpen(true)
                  }}
                  onManageFolder={(folder) => setFolderToManage(folder)}
                  onShareTarget={(target) => setShareTarget(target)}
                  onMoveCopy={(file, mode) => setMoveCopyTarget({ file, mode })}
                  onPreviewFile={(file) => setPreviewFile(file)}
                  onDetailsFile={(file) => setDetailsFile(file)}
                />
              )}

              {activeView === 'trash' && <TrashView />}

              {activeView === 'stats' && (
                <StatsDashboard onOpenUpgrade={() => setIsUpgradeOpen(true)} />
              )}

              {activeView === 'reports' && <ReportsView />}

              {activeView === 'plans' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-xl font-bold text-slate-800">Planes de almacenamiento</h1>
                    <p className="text-xs text-slate-500">
                      Compara las cuotas y precios simulados. Tu plan actual aparece destacado.
                    </p>
                  </div>
                  <PlanComparison onSelectPlan={setPlanToPay} />
                </div>
              )}

              {activeView === 'admin' && currentUser.role === 'admin' && (
                <AdminDashboard onPreviewFile={(file) => setPreviewFile(file)} />
              )}
            </>
          )}
        </main>
      </div>

      <ChatDrawer />
      <ChatToast />

      <EmailToast />

      <EmailNotificationDrawer
        onConfirmToken={handleConfirmTokenFromEmail}
        onResetToken={handleResetTokenFromEmail}
      />

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => {
          setIsLoginOpen(false)
          clearSessionClosedNotice()
        }}
        onOpenRegister={() => {
          clearSessionClosedNotice()
          setIsRegisterOpen(true)
        }}
        onOpenForgotPassword={() => {
          clearSessionClosedNotice()
          setIsForgotPasswordOpen(true)
        }}
        onOpenVerify={(email) => handleOpenVerifyModal(email)}
      />

      <RegisterModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenVerify={(email) => handleOpenVerifyModal(email)}
      />

      <VerifyModal
        isOpen={isVerifyOpen}
        onClose={() => setIsVerifyOpen(false)}
        targetEmail={verifyEmailTarget}
        defaultToken={verifyTokenTarget}
        onOpenLogin={() => setIsLoginOpen(true)}
      />

      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        onClose={handleCloseForgotPasswordModal}
        onOpenLogin={() => setIsLoginOpen(true)}
      />

      <ResetPasswordModal
        isOpen={isResetPasswordOpen}
        onClose={handleCloseResetPasswordModal}
        defaultToken={resetTokenTarget}
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenForgotPassword={() => setIsForgotPasswordOpen(true)}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />

      <FileUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />

      <CreateFolderModal
        isOpen={isCreateFolderModalOpen}
        onClose={() => {
          setIsCreateFolderModalOpen(false)
          setFolderToEdit(null)
        }}
        folderToEdit={folderToEdit}
      />

      <ManageFolderModal
        folder={folders.find(f => f.id === folderToManage?.id) || folderToManage}
        isOpen={Boolean(folderToManage)}
        onClose={() => setFolderToManage(null)}
      />

      <FilePreviewModal
        file={previewFile}
        isOpen={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        onShare={(file) => setShareTarget({ type: 'file', item: file })}
      />

      <FileDetailsModal
        file={detailsFile}
        isOpen={Boolean(detailsFile)}
        onClose={() => setDetailsFile(null)}
      />

      <MoveCopyModal
        file={moveCopyTarget?.file}
        mode={moveCopyTarget?.mode}
        isOpen={Boolean(moveCopyTarget)}
        onClose={() => setMoveCopyTarget(null)}
      />

      <ShareLinksModal
        target={shareTarget}
        isOpen={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
      />

      <UpgradeModal
        isOpen={isUpgradeOpen}
        onClose={() => setIsUpgradeOpen(false)}
        onSelectPlanToPay={(plan) => setPlanToPay(plan)}
      />

      <PaymentModal
        plan={planToPay}
        isOpen={Boolean(planToPay)}
        onClose={() => setPlanToPay(null)}
      />
    </div>
  )
}

export default function App() {
  return (
    <EmailProvider>
      <AuthProvider>
        <FileProvider>
          <ChatProvider>
            <AppContent />
          </ChatProvider>
        </FileProvider>
      </AuthProvider>
    </EmailProvider>
  )
}