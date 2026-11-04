import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { EditableCourseExperience } from '@/components/classroom/EditableCourseExperience'

export default function CoursePortal() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isAdmin = perms.isAdminMaster || perms.isProfessor

  return (
    <EditableCourseExperience
      courseId={id}
      isAdmin={isAdmin}
      currentUserId={user?.id}
      currentUserName={user?.name}
      onBack={() => navigate('/comunidade/sala-de-aula')}
    />
  )
}
