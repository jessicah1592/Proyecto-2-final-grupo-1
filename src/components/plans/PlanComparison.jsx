import React from 'react'
import { Check, Sparkles, Zap } from 'lucide-react'
import { STORAGE_PLANS } from '../../data/initialData'
import { useAuth } from '../../context/AuthContext'

export const PlanComparison = ({ onSelectPlan }) => {
  const { currentUser } = useAuth()

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[760px] table-fixed border-collapse text-left">
        <thead>
          <tr>
            <th className="w-40 bg-slate-50 p-4 text-xs font-bold uppercase tracking-wide text-slate-500">
              Comparación
            </th>
            {STORAGE_PLANS.map(plan => {
              const isCurrent = currentUser.plan === plan.id
              return (
                <th
                  key={plan.id}
                  scope="col"
                  className={`relative border-l border-slate-200 p-4 align-top ${
                    isCurrent ? 'bg-emerald-50' : plan.popular ? 'bg-indigo-50' : 'bg-white'
                  }`}
                >
                  <div className="flex min-h-10 items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{plan.name}</div>
                      <div className="mt-1 text-[11px] font-normal text-slate-500">{plan.tagline}</div>
                    </div>
                    {isCurrent ? (
                      <span className="shrink-0 rounded-full bg-emerald-600 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-white">
                        Actual
                      </span>
                    ) : plan.popular ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-white">
                        <Sparkles className="h-3 w-3" />
                        Popular
                      </span>
                    ) : null}
                  </div>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-slate-200">
            <th scope="row" className="bg-slate-50 p-4 text-xs font-semibold text-slate-600">
              Almacenamiento
            </th>
            {STORAGE_PLANS.map(plan => (
              <td
                key={plan.id}
                className={`border-l border-slate-200 p-4 font-mono text-lg font-black ${
                  currentUser.plan === plan.id ? 'bg-emerald-50/60 text-emerald-800' : 'text-slate-900'
                }`}
              >
                {plan.sizeText}
              </td>
            ))}
          </tr>
          <tr className="border-t border-slate-200">
            <th scope="row" className="bg-slate-50 p-4 text-xs font-semibold text-slate-600">
              Precio simulado
            </th>
            {STORAGE_PLANS.map(plan => (
              <td
                key={plan.id}
                className={`border-l border-slate-200 p-4 ${
                  currentUser.plan === plan.id ? 'bg-emerald-50/60' : ''
                }`}
              >
                <span className="font-bold text-slate-900">${plan.price.toFixed(2)}</span>
                <span className="ml-1 text-xs text-slate-500">USD / mes</span>
              </td>
            ))}
          </tr>
          <tr className="border-t border-slate-200">
            <th scope="row" className="bg-slate-50 p-4 align-top text-xs font-semibold text-slate-600">
              Incluye
            </th>
            {STORAGE_PLANS.map(plan => (
              <td
                key={plan.id}
                className={`border-l border-slate-200 p-4 align-top ${
                  currentUser.plan === plan.id ? 'bg-emerald-50/60' : ''
                }`}
              >
                <ul className="space-y-2.5">
                  {plan.features.map(feature => (
                    <li key={feature} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </td>
            ))}
          </tr>
          <tr className="border-t border-slate-200">
            <th scope="row" className="bg-slate-50 p-4 text-xs font-semibold text-slate-600">
              Suscripción
            </th>
            {STORAGE_PLANS.map(plan => {
              const isCurrent = currentUser.plan === plan.id
              return (
                <td
                  key={plan.id}
                  className={`border-l border-slate-200 p-4 ${
                    isCurrent ? 'bg-emerald-50/60' : ''
                  }`}
                >
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => onSelectPlan(plan)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors ${
                      isCurrent
                        ? 'cursor-not-allowed bg-emerald-100 text-emerald-800'
                        : plan.popular
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {!isCurrent && <Zap className="h-3.5 w-3.5" />}
                    {isCurrent ? 'Plan actual' : 'Elegir plan'}
                  </button>
                </td>
              )
            })}
          </tr>
        </tbody>
      </table>
      <p className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-[11px] text-slate-500">
        Precios de demostración en USD. No se realizará ningún cobro real.
      </p>
    </div>
  )
}
