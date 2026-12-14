import React from 'react'
import { X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { PlanComparison } from './PlanComparison'

export const UpgradeModal = ({ isOpen, onClose, onSelectPlanToPay }) => {
  const { currentUser } = useAuth()
  if (!isOpen || !currentUser) return null

  const handleChoosePlan = (plan) => {
    onClose()
    onSelectPlanToPay(plan)
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 my-6">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Planes de Almacenamiento</h2>
            <p className="text-xs text-slate-500">
              Amplía la capacidad de tu nube y desbloquea funciones avanzadas
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <PlanComparison onSelectPlan={handleChoosePlan} />
        </div>
      </div>
    </div>
  )
}