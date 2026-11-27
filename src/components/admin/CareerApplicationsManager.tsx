'use client'

import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { Search, Download, Phone, Mail, Check, X, Briefcase } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface Application {
  id: string
  name: string
  email: string
  phone: string
  position: string
  qualification: string
  experience: string
  resume_note: string
  status: string
  created_at: string
}

interface Props { initialApplications: Application[] }

const STATUSES = ['new', 'reviewed', 'shortlisted', 'interview_scheduled', 'selected', 'rejected']
const STATUS_DISPLAY: Record<string, { label: string; cls: string; color: string }> = {
  new:                 { label: 'New',                cls: 'bg-blue-50 text-blue-700 border-blue-200',     color: 'bg-blue-500' },
  reviewed:            { label: 'Reviewed',           cls: 'bg-yellow-50 text-yellow-700 border-yellow-200', color: 'bg-yellow-500' },
  shortlisted:         { label: 'Shortlisted',        cls: 'bg-purple-50 text-purple-700 border-purple-200', color: 'bg-purple-500' },
  interview_scheduled: { label: 'Interview Scheduled', cls: 'bg-orange-50 text-orange-700 border-orange-200', color: 'bg-orange-500' },
  selected:            { label: 'Selected',           cls: 'bg-green-50 text-green-700 border-green-200',  color: 'bg-green-500' },
  rejected:            { label: 'Rejected',           cls: 'bg-red-50 text-red-700 border-red-200',       color: 'bg-red-500' },
}

export default function CareerApplicationsManager({ initialApplications }: Props) {
  const [applications, setApplications] = useState(initialApplications)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPosition, setFilterPosition] = useState('')
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const supabase = createClient()

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 4000)
  }

  // Realtime updates
  useEffect(() => {
    const channel = supabase
      .channel('career-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'career_applications' }, (payload: any) => {
        setApplications(prev => {
          if (prev.some(a => a.id === payload.new.id)) return prev
          return [payload.new as Application, ...prev]
        })
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'career_applications' }, (payload: any) => {
        setApplications(prev => prev.map(a => a.id === payload.new.id ? (payload.new as Application) : a))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'career_applications' }, (payload: any) => {
        setApplications(prev => prev.filter(a => a.id !== payload.old.id))
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [supabase])

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('career_applications').update({ status }).eq('id', id)
    if (error) { showToast('error', 'Failed to update status'); return }
    setApplications(prev => prev.map(a => a.id === id ? { ...a, status } : a))
    showToast('success', 'Status updated')
  }

  const exportCSV = () => {
    const headers = ['Name', 'Email', 'Phone', 'Position', 'Qualification', 'Experience', 'Status', 'Date']
    const rows = filtered.map(a => [
      a.name, a.email || '', a.phone, a.position, a.qualification || '',
      a.experience || '', a.status, format(new Date(a.created_at), 'dd/MM/yyyy')
    ])
    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `career-applications-${format(new Date(), 'yyyyMMdd')}.csv`
    a.click()
  }

  const uniquePositions = Array.from(new Set(applications.map(a => a.position).filter(Boolean))).sort()

  const filtered = applications.filter(a => {
    const q = search.toLowerCase()
    const matchSearch = !search ||
      a.name.toLowerCase().includes(q) ||
      a.phone.includes(q) ||
      (a.email || '').toLowerCase().includes(q) ||
      a.position.toLowerCase().includes(q)
    return matchSearch && (!filterStatus || a.status === filterStatus) && (!filterPosition || a.position === filterPosition)
  })

  const newCount = applications.filter(a => a.status === 'new').length

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {toast && (
        <div className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2
          ${toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
          {toast.type === 'success' ? <Check size={16} /> : <X size={16} />}
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold text-[#242424]">Career Applications</h2>
          <p className="text-sm text-[#626262]">
            {filtered.length} applications · {newCount} new
          </p>
        </div>
        <button
          onClick={exportCSV}
          className="flex items-center gap-2 border border-[#E5E5E5] bg-white hover:bg-[#F5F5F5] px-4 py-2.5 rounded-xl text-sm font-medium text-[#626262] transition-colors"
        >
          <Download size={15} /> Export CSV
        </button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {STATUSES.map(s => {
          const count = applications.filter(a => a.status === s).length
          const d = STATUS_DISPLAY[s]
          return (
            <button
              key={s}
              onClick={() => setFilterStatus(filterStatus === s ? '' : s)}
              className={`rounded-xl border px-3 py-2.5 text-left transition-all ${filterStatus === s ? d.cls + ' ring-2 ring-offset-1 ring-current' : 'bg-white border-[#E5E5E5] hover:bg-[#F5F5F5]'}`}
            >
              <p className="text-xs font-semibold text-[#626262]">{d.label}</p>
              <p className="text-xl font-extrabold text-[#242424]">{count}</p>
            </button>
          )
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-2 bg-white border border-[#E5E5E5] rounded-xl px-3 py-2 flex-1 min-w-[200px]">
          <Search size={14} className="text-[#9CA3AF]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, phone, or position..."
            className="bg-transparent text-sm outline-none flex-1"
          />
        </div>
        <select value={filterPosition} onChange={e => setFilterPosition(e.target.value)} className="admin-input w-52 text-sm">
          <option value="">All Positions</option>
          {uniquePositions.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#E5E5E5] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-[#9CA3AF] gap-3">
            <Briefcase size={36} className="opacity-30" />
            <p className="font-medium">No applications found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full admin-table">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left">Candidate</th>
                  <th className="px-4 py-3 text-left hidden md:table-cell">Position</th>
                  <th className="px-4 py-3 text-left hidden lg:table-cell">Qualification</th>
                  <th className="px-4 py-3 text-left hidden lg:table-cell">Experience</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left hidden lg:table-cell">Applied On</th>
                  <th className="px-4 py-3 text-center">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F5F5]">
                {filtered.map(app => {
                  const s = STATUS_DISPLAY[app.status] ?? STATUS_DISPLAY['new']
                  return (
                    <tr key={app.id} className="hover:bg-[#FFF7F8] transition-colors">
                      {/* Candidate */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#FCE5E9] flex items-center justify-center text-[#A50026] text-xs font-bold shrink-0">
                            {app.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#242424]">{app.name}</p>
                            {app.resume_note && (
                              <p className="text-xs text-[#9CA3AF] truncate max-w-[180px]" title={app.resume_note}>
                                {app.resume_note}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      {/* Position */}
                      <td className="px-4 py-3.5 hidden md:table-cell">
                        <span className="text-xs font-semibold bg-[#FCE5E9] text-[#A50026] px-2 py-0.5 rounded-full">
                          {app.position}
                        </span>
                      </td>
                      {/* Qualification */}
                      <td className="px-4 py-3.5 hidden lg:table-cell">
                        <p className="text-sm text-[#626262]">{app.qualification || '—'}</p>
                      </td>
                      {/* Experience */}
                      <td className="px-4 py-3.5 hidden lg:table-cell">
                        <p className="text-sm text-[#626262]">{app.experience || '—'}</p>
                      </td>
                      {/* Status dropdown */}
                      <td className="px-4 py-3.5">
                        <select
                          value={app.status}
                          onChange={e => updateStatus(app.id, e.target.value)}
                          className="text-xs border border-[#E5E5E5] rounded-lg px-2 py-1 bg-white outline-none focus:border-[#A50026]"
                        >
                          {STATUSES.map(s => (
                            <option key={s} value={s}>{STATUS_DISPLAY[s]?.label}</option>
                          ))}
                        </select>
                      </td>
                      {/* Date */}
                      <td className="px-4 py-3.5 hidden lg:table-cell">
                        <span className="text-xs text-[#9CA3AF]">
                          {format(new Date(app.created_at), 'MMM d, yyyy')}
                        </span>
                      </td>
                      {/* Contact actions */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <a
                            href={`tel:${app.phone}`}
                            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F5F5F5] text-[#626262] transition-colors"
                            title={app.phone}
                          >
                            <Phone size={13} />
                          </a>
                          {app.email && (
                            <a
                              href={`mailto:${app.email}`}
                              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F5F5F5] text-[#626262] transition-colors"
                              title={app.email}
                            >
                              <Mail size={13} />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
