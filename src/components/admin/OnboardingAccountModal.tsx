import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { EnrollmentRecord, UserRecord } from '@/types/community'
import { toast } from 'sonner'

interface OnboardingAccountModalProps {
  open: boolean
  onClose: () => void
  onSave: (payload: {
    name: string
    phone: string
    email: string
    product: string
    enrollment?: string
    user?: string
    notes?: string
  }) => Promise<void>
  enrollments: EnrollmentRecord[]
  users: UserRecord[]
}

export function OnboardingAccountModal({
  open,
  onClose,
  onSave,
  enrollments,
  users,
}: OnboardingAccountModalProps) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [product, setProduct] = useState('Planner 360 PRO')
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string>('none')
  const [selectedUserId, setSelectedUserId] = useState<string>('none')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  // Ao selecionar uma matrícula existente, autopreencher nome, email e produto
  const handleEnrollmentSelect = (enrId: string) => {
    setSelectedEnrollmentId(enrId)
    if (enrId && enrId !== 'none') {
      const enr = enrollments.find((e) => e.id === enrId)
      if (enr) {
        if (enr.student_name) setName(enr.student_name)
        if (enr.student_email) setEmail(enr.student_email)
        setProduct(enr.product_slug?.toUpperCase() || 'SERPRÓ')
        if (enr.student) {
          setSelectedUserId(enr.student)
          const usr = users.find((u) => u.id === enr.student)
          if (usr?.phone) setPhone(usr.phone)
        }
      }
    }
  }

  // Ao selecionar usuário diretamente
  const handleUserSelect = (uid: string) => {
    setSelectedUserId(uid)
    if (uid && uid !== 'none') {
      const u = users.find((item) => item.id === uid)
      if (u) {
        if (u.name && !name) setName(u.name)
        if (u.email && !email) setEmail(u.email)
        if (u.phone && !phone) setPhone(u.phone)
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Informe o nome do contato.')
      return
    }

    try {
      setSaving(true)
      await onSave({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        product: product.trim() || 'Planner 360 PRO',
        enrollment: selectedEnrollmentId !== 'none' ? selectedEnrollmentId : undefined,
        user: selectedUserId !== 'none' ? selectedUserId : undefined,
        notes: notes.trim(),
      })
      toast.success('Novo contato de onboarding cadastrado!')
      onClose()
      // reset
      setName('')
      setPhone('')
      setEmail('')
      setSelectedEnrollmentId('none')
      setSelectedUserId('none')
      setNotes('')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao cadastrar contato.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900 max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-black">+ Novo Contato de Onboarding</DialogTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cadastre um novo aluno ou cliente para iniciar o fluxo automatizado de 8 etapas.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          {/* Vincular com matrícula existente */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-violet-700 dark:text-violet-300">
              Vincular a Matrícula Existente (Opcional)
            </Label>
            <Select value={selectedEnrollmentId} onValueChange={handleEnrollmentSelect}>
              <SelectTrigger className="rounded-2xl text-xs">
                <SelectValue placeholder="Selecione uma matrícula (ou deixe avulso)..." />
              </SelectTrigger>
              <SelectContent className="max-h-56">
                <SelectItem value="none">Nenhuma matrícula (contato avulso)</SelectItem>
                {enrollments.map((enr) => (
                  <SelectItem key={enr.id} value={enr.id}>
                    {enr.student_name || 'Aluno'} · Cód: {enr.access_code} ({enr.payment_status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Nome do Contato / Aluno *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Donna Importa"
              className="rounded-2xl"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Telefone / WhatsApp</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ex: 5569992680811"
                className="rounded-2xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">E-mail</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="cliente@exemplo.com"
                className="rounded-2xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Produto / Curso</Label>
              <Input
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                placeholder="Ex: Planner 360 PRO, SERPRÓ"
                className="rounded-2xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Usuário do Portal</Label>
              <Select value={selectedUserId} onValueChange={handleUserSelect}>
                <SelectTrigger className="rounded-2xl text-xs">
                  <SelectValue placeholder="Vincular usuário..." />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  <SelectItem value="none">Nenhum vínculo</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Observações Internas</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas da operação de onboarding..."
              className="rounded-2xl min-h-[60px] text-xs"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-2xl"
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" className="gradient-button rounded-2xl" disabled={saving}>
              {saving ? 'Cadastrando...' : 'Criar Contato'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
