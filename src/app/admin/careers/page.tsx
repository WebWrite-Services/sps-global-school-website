import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AdminShell from '@/components/admin/AdminShell'
import CareerApplicationsManager from '@/components/admin/CareerApplicationsManager'
import type { Metadata } from 'next'

export const instant = false

export const metadata: Metadata = { title: 'Career Applications' }

export default async function CareersAdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const { data: applications } = await supabase
    .from('career_applications')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <AdminShell title="Career Applications">
      <CareerApplicationsManager initialApplications={applications ?? []} />
    </AdminShell>
  )
}
