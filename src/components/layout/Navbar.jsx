import React, { useState } from 'react'
import {
  Search,
  Bell,
  Mail,
  MessageSquare,
  ShieldAlert,
  User,
  LogOut,
  ChevronDown,
  Sparkles,
  Zap,
  BarChart3,
  HardDrive
} from 'lucide-react'
import logo from '../../logo.png'
import { useAuth } from '../../context/AuthContext'
import { useFiles } from '../../context/FileContext'
import { useEmail } from '../../context/EmailContext'
import { useChat } from '../../context/ChatContext'
import { formatBytes } from '../../utils/helpers'

export const Navbar = ({
  onOpenLogin,
  onOpenRegister,
  onOpenProfile,
  onOpenUpgrade,
  activeView,
  setActiveView
}) => {
  const { currentUser, logout } = useAuth()
  const { searchQuery, setSearchQuery, getUserStorageUsed } = useFiles()
  const { unreadCount, setIsInboxOpen } = useEmail()
  const { isChatOpen, setIsChatOpen, unreadChatCount } = useChat()

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)

  const usedBytes = currentUser ? getUserStorageUsed(currentUser.id) : 0
  const maxBytes = currentUser ? currentUser.storageLimit : 1
  const percentUsed = Math.min(100, Math.round((usedBytes / maxBytes) * 100))

  return (
    <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => setActiveView('files')}
          className="flex items-center gap-3 text-left group"
        >
          <img
            src={logo}
            alt="Logo de CloudBox"
            className="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200 shadow-sm transition-opacity group-hover:opacity-90"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base sm:text-lg text-slate-900 tracking-tight">CloudBox</span>
              <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded border border-slate-200">
                Workspace
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">Gestión Documental Corporativa</p>
          </div>
        </button>
      </div>

      {currentUser && (
        <div className="flex-1 max-w-lg mx-3 sm:mx-8">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar archivos o carpetas..."
              className="w-full pl-10 pr-16 py-2 text-xs sm:text-sm bg-slate-100/80 hover:bg-slate-100 focus:bg-white border border-slate-200/80 focus:border-indigo-500 rounded-xl outline-none transition-all duration-150"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center gap-1.5 sm:gap-2.5">
        {currentUser && (
          <>
            <button
              onClick={() => setIsInboxOpen(true)}
              title="Buzón de Correos del Sistema"
              className="relative p-2.5 rounded-xl text-slate-600 hover:text-indigo-700 hover:bg-slate-100 transition-colors"
            >
              <Mail className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[1rem] px-1 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsChatOpen(prev => !prev)}
              title={unreadChatCount > 0 ? `Chat (${unreadChatCount} sin leer)` : 'Mensajes Directos'}
              className={`relative p-2.5 rounded-xl transition-colors ${
                isChatOpen ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-indigo-700 hover:bg-slate-100'
              }`}
            >
              <MessageSquare className="w-[18px] h-[18px]" />
              {unreadChatCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[1rem] px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadChatCount > 99 ? '99+' : unreadChatCount}
                </span>
              )}
            </button>
          </>
        )}

        {currentUser ? (
          <div className="relative">
            <button
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center gap-2.5 p-1.5 pr-2.5 rounded-xl border border-transparent hover:border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-8 h-8 rounded-lg object-cover ring-1 ring-slate-200"
              />
              <div className="hidden md:block text-left text-xs">
                <p className="font-semibold text-slate-800 truncate max-w-[130px]">{currentUser.name}</p>
                <p className="text-[11px] text-slate-500 capitalize">
                  {currentUser.role === 'admin' ? 'Administrador' : `Plan ${currentUser.plan}`}
                </p>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {isUserMenuOpen && (
              <div
                className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-100"
                onMouseLeave={() => setIsUserMenuOpen(false)}
              >
                <div className="px-4 py-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      className="w-11 h-11 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                    <div className="flex-1 overflow-hidden">
                      <p className="font-bold text-sm text-slate-900 truncate">{currentUser.name}</p>
                      <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                      <span className={`inline-block text-[10px] uppercase tracking-wider font-bold mt-1 px-2 py-0.5 rounded-md ${
                        currentUser.role === 'admin'
                          ? 'bg-slate-900 text-white'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      }`}>
                        {currentUser.role === 'admin' ? 'Administrador' : `Plan ${currentUser.plan}`}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1.5">
                      <span>Espacio utilizado</span>
                      <span className="font-semibold text-slate-700">{formatBytes(usedBytes)} / {formatBytes(maxBytes)}</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          percentUsed > 85 ? 'bg-rose-600' : percentUsed > 65 ? 'bg-amber-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${percentUsed}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="py-1 text-xs font-medium text-slate-700">
                  <button
                    onClick={() => {
                      onOpenProfile()
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    <span>Mi Perfil y Biografía</span>
                  </button>

                  <button
                    onClick={() => {
                      onOpenUpgrade()
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left text-indigo-700 font-semibold"
                  >
                    <Zap className="w-4 h-4 text-indigo-600" />
                    <span>Planes y Almacenamiento</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveView('stats')
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left"
                  >
                    <BarChart3 className="w-4 h-4 text-slate-400" />
                    <span>Estadísticas de Uso</span>
                  </button>

                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => {
                        setActiveView('admin')
                        setIsUserMenuOpen(false)
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left text-slate-900 font-semibold"
                    >
                      <ShieldAlert className="w-4 h-4 text-indigo-600" />
                      <span>Panel Administrador</span>
                    </button>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-1.5 px-2">
                  <button
                    onClick={() => {
                      logout()
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-xl text-left"
                  >
                    <LogOut className="w-4 h-4 text-rose-600" />
                    <span>Cerrar Sesión</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenLogin}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Iniciar Sesión
            </button>
            <button
              onClick={onOpenRegister}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors"
            >
              Crear Cuenta
            </button>
          </div>
        )}
      </div>
    </header>
  )
}