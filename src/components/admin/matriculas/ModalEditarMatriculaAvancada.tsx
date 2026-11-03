import React, { useState, useEffect } from 'react'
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
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import type { EnrollmentRecord, CourseRecord, CourseClassRecord } from '@/types/community'
import {
  GraduationCap,
  CreditCard,
  User,
  Calendar,
  FileText,
  Save,
  CheckCircle2,
  Clock,
  Ban,
  Building,
  DollarSign,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'

interface ModalEditarMatriculaAvancadaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  enrollment: EnrollmentRecord | null
  courses?: CourseRecord[]
  classes?: CourseClassRecord[]
  onSaved?: (updated: EnrollmentRecord) => void
}

export function ModalEditarMatriculaAvancada({
  open,
  onOpenChange,
  enrollment,
  courses = [],
  classes = [],
  onSaved,
}: ModalEditarMatriculaAvancadaProps) {
  const [activeTab, setActiveTab] = useState<'dados' | 'curso' | 'pagamento' | 'pedagogico'>(
    'dados',
  )
  const [saving, setSaving] = useState(false)

  // Form states
  const [studentName, setStudentName] = useState('')
  const [studentEmail, setStudentEmail] = useState('')
  const [studentPhone, setStudentPhone] = useState('')
  const [studentCpf, setStudentCpf] = useState('')
  const [studentRg, setStudentRg] = useState('')
  const [studentBirthdate, setStudentBirthdate] = useState('')
  const [responsavelNome, setResponsavelNome] = useState('')
  const [responsavelCpf, setResponsavelCpf] = useState('')

  const [selectedCourse, setSelectedCourse] = useState('')
  const [selectedClass, setSelectedClass] = useState('')
  const [attendanceDay, setAttendanceDay] = useState('')
  const [attendanceTime, setAttendanceTime] = useState('')
  const [polo, setPolo] = useState('')

  const [paymentStatus, setPaymentStatus] = useState<'paga' | 'pendente' | 'cancelada'>('pendente')
  const [amount, setAmount] = useState<number>(0)
  const [billingType, setBillingType] = useState('BOLETO')
  const [installmentCount, setInstallmentCount] = useState<number>(1)
  const [dueDate, setDueDate] = useState('')

  const [statusAluno, setStatusAluno] = useState('ativo')
  const [liberarApostila, setLiberarApostila] = useState(true)
  const [liberacaoCertificado, setLiberacaoCertificado] = useState(false)
  const [notes, setNotes] = useState('')
  const [justificativaCancelamento, setJustificativaCancelamento] = useState('')

  useEffect(() => {
    if (enrollment) {
      setStudentName(enrollment.student_name || enrollment.expand?.student?.name || '')
      setStudentEmail(enrollment.student_email || enrollment.expand?.student?.email || '')
      setStudentPhone(enrollment.student_phone || '')
      setStudentCpf(enrollment.student_cpf || '')
      setStudentRg(enrollment.student_rg || '')
      setStudentBirthdate(
        enrollment.student_birthdate ? enrollment.student_birthdate.slice(0, 10) : '',
      )
      setResponsavelNome(enrollment.responsavel_nome || '')
      setResponsavelCpf(enrollment.responsavel_cpf || '')

      setSelectedCourse(enrollment.course || enrollment.expand?.class?.course || '')
      setSelectedClass(enrollment.class || '')
      setAttendanceDay(enrollment.attendance_day || 'Segunda a Sexta')
      setAttendanceTime(enrollment.attendance_time || '19:00 - 21:00')
      setPolo(enrollment.polo || 'Sede Principal')

      setPaymentStatus(enrollment.payment_status || 'pendente')
      setAmount(enrollment.amount || 0)
      setBillingType(enrollment.billing_type || 'BOLETO')
      setInstallmentCount(enrollment.installment_count || 1)
      setDueDate(enrollment.due_date ? enrollment.due_date.slice(0, 10) : '')

      setStatusAluno(
        enrollment.status_aluno ||
          (enrollment.payment_status === 'cancelada' ? 'cancelado' : 'ativo'),
      )
      setLiberarApostila(
        enrollment.liberar_apostila !== 'nao' && enrollment.liberar_apostila !== 'false',
      )
      setLiberacaoCertificado(
        enrollment.liberacao_certificado === 'sim' || enrollment.liberacao_certificado === 'true',
      )
      setNotes(enrollment.notes || '')
      setJustificativaCancelamento(enrollment.justificativa_cancelamento || '')
    }
  }, [enrollment])

  if (!enrollment) return null

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload: Record<string, any> = {
        student_name: studentName.trim(),
        student_email: studentEmail.trim().toLowerCase(),
        student_phone: studentPhone.trim(),
        student_cpf: studentCpf.trim(),
        student_rg: studentRg.trim(),
        student_birthdate: studentBirthdate || null,
        responsavel_nome: responsavelNome.trim(),
        responsavel_cpf: responsavelCpf.trim(),
        course: selectedCourse || null,
        class: selectedClass || null,
        attendance_day: attendanceDay,
        attendance_time: attendanceTime,
        polo: polo.trim(),
        payment_status: paymentStatus,
        amount: Number(amount) || 0,
        billing_type: billingType,
        installment_count: Number(installmentCount) || 1,
        due_date: dueDate || null,
        status_aluno: statusAluno,
        liberar_apostila: liberarApostila ? 'sim' : 'nao',
        liberacao_certificado: liberacaoCertificado ? 'sim' : 'nao',
        notes: notes.trim(),
        justificativa_cancelamento: justificativaCancelamento.trim(),
      }

      if (paymentStatus === 'paga' && !enrollment.paid_at) {
        payload.paid_at = new Date().toISOString()
      }

      const updated = await pb
        .collection('enrollments')
        .update<EnrollmentRecord>(enrollment.id, payload)
      toast.success('Matrícula atualizada com sucesso no banco de dados!')
      onSaved?.({ ...enrollment, ...updated, ...payload })
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao salvar matrícula:', err)
      toast.error(`Falha ao salvar: ${err.message || 'Erro de comunicação com o servidor'}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 border-violet-100 dark:border-violet-900/50">
        <DialogHeader className="space-y-1 pb-3 border-b border-border/60">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-600 text-white flex items-center justify-center font-bold shadow-xs">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black text-foreground">
                  Edição Avançada de Matrícula
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  ID:{' '}
                  <span className="font-mono text-violet-600 dark:text-violet-400 font-bold">
                    {enrollment.id}
                  </span>
                  {enrollment.access_code && (
                    <span className="ml-2 font-mono">· Cód. Acesso: {enrollment.access_code}</span>
                  )}
                </p>
              </div>
            </div>

            <Badge
              variant="outline"
              className={`text-xs font-bold px-3 py-1 rounded-full ${
                paymentStatus === 'paga'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : paymentStatus === 'cancelada'
                    ? 'border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                    : 'border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
              }`}
            >
              {paymentStatus === 'paga' ? (
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Paga / Ativa
                </span>
              ) : paymentStatus === 'cancelada' ? (
                <span className="flex items-center gap-1">
                  <Ban className="h-3 w-3" /> Cancelada
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Pagamento Pendente
                </span>
              )}
            </Badge>
          </div>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as any)}
          className="w-full pt-2"
        >
          <TabsList className="grid grid-cols-4 h-10 p-1 bg-muted/60 rounded-2xl text-xs font-bold mb-4">
            <TabsTrigger value="dados" className="rounded-xl gap-1.5 text-xs">
              <User className="h-3.5 w-3.5" />
              <span>Aluno</span>
            </TabsTrigger>
            <TabsTrigger value="curso" className="rounded-xl gap-1.5 text-xs">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Curso / Turma</span>
            </TabsTrigger>
            <TabsTrigger value="pagamento" className="rounded-xl gap-1.5 text-xs">
              <CreditCard className="h-3.5 w-3.5" />
              <span>Financeiro</span>
            </TabsTrigger>
            <TabsTrigger value="pedagogico" className="rounded-xl gap-1.5 text-xs">
              <FileText className="h-3.5 w-3.5" />
              <span>Pedagógico</span>
            </TabsTrigger>
          </TabsList>

          {/* ABA 1: DADOS DO ALUNO */}
          <TabsContent value="dados" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-bold text-foreground">Nome Completo do Aluno</Label>
                <Input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Nome do aluno"
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">E-mail</Label>
                <Input
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="aluno@exemplo.com"
                  className="rounded-xl text-xs h-9 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Telefone / WhatsApp</Label>
                <Input
                  value={studentPhone}
                  onChange={(e) => setStudentPhone(e.target.value)}
                  placeholder="(69) 99999-9999"
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">CPF do Aluno</Label>
                <Input
                  value={studentCpf}
                  onChange={(e) => setStudentCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  className="rounded-xl text-xs h-9 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">RG</Label>
                <Input
                  value={studentRg}
                  onChange={(e) => setStudentRg(e.target.value)}
                  placeholder="Número do RG"
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Data de Nascimento</Label>
                <Input
                  type="date"
                  value={studentBirthdate}
                  onChange={(e) => setStudentBirthdate(e.target.value)}
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Nome do Responsável (se menor)
                </Label>
                <Input
                  value={responsavelNome}
                  onChange={(e) => setResponsavelNome(e.target.value)}
                  placeholder="Nome do responsável"
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">CPF do Responsável</Label>
                <Input
                  value={responsavelCpf}
                  onChange={(e) => setResponsavelCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  className="rounded-xl text-xs h-9 font-mono"
                />
              </div>
            </div>
          </TabsContent>

          {/* ABA 2: CURSO E TURMA */}
          <TabsContent value="curso" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-bold text-foreground">Curso Vinculado</Label>
                <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                  <SelectTrigger className="rounded-xl text-xs h-9">
                    <SelectValue placeholder="Selecione o curso" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-bold text-foreground">Turma Presencial</Label>
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger className="rounded-xl text-xs h-9">
                    <SelectValue placeholder="Selecione a turma" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((cl) => (
                      <SelectItem key={cl.id} value={cl.id}>
                        {cl.title || cl.name || `Turma ${cl.id.slice(0, 6)}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Dias de Atendimento / Aula
                </Label>
                <Input
                  value={attendanceDay}
                  onChange={(e) => setAttendanceDay(e.target.value)}
                  placeholder="Ex: Terça e Quinta"
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Horário</Label>
                <Input
                  value={attendanceTime}
                  onChange={(e) => setAttendanceTime(e.target.value)}
                  placeholder="Ex: 19:00 - 21:00"
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-bold text-foreground">Polo / Unidade</Label>
                <Input
                  value={polo}
                  onChange={(e) => setPolo(e.target.value)}
                  placeholder="Sede Principal / Polo Centro"
                  className="rounded-xl text-xs h-9"
                />
              </div>
            </div>
          </TabsContent>

          {/* ABA 3: PAGAMENTO E FINANCEIRO */}
          <TabsContent value="pagamento" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Status do Pagamento</Label>
                <Select
                  value={paymentStatus}
                  onValueChange={(v) => setPaymentStatus(v as 'paga' | 'pendente' | 'cancelada')}
                >
                  <SelectTrigger className="rounded-xl text-xs h-9 font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paga" className="text-emerald-700 font-bold">
                      Paga (Confirmada)
                    </SelectItem>
                    <SelectItem value="pendente" className="text-amber-700 font-bold">
                      Pendente (Aguardando Pagamento)
                    </SelectItem>
                    <SelectItem value="cancelada" className="text-rose-700 font-bold">
                      Cancelada
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Valor Total (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  placeholder="0.00"
                  className="rounded-xl text-xs h-9 font-mono font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Forma de Cobrança</Label>
                <Select value={billingType} onValueChange={setBillingType}>
                  <SelectTrigger className="rounded-xl text-xs h-9 font-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BOLETO">Boleto Bancário</SelectItem>
                    <SelectItem value="PIX">PIX</SelectItem>
                    <SelectItem value="CREDIT_CARD">Cartão de Crédito</SelectItem>
                    <SelectItem value="CARNE">Carnê Recorrente</SelectItem>
                    <SelectItem value="GRATUITO">Bolsa / Gratuito</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Quantidade de Parcelas</Label>
                <Input
                  type="number"
                  min="1"
                  max="48"
                  value={installmentCount}
                  onChange={(e) => setInstallmentCount(Number(e.target.value))}
                  className="rounded-xl text-xs h-9 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Data de Vencimento</Label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="rounded-xl text-xs h-9"
                />
              </div>

              {paymentStatus === 'cancelada' && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-bold text-rose-700 dark:text-rose-300">
                    Justificativa do Cancelamento
                  </Label>
                  <Input
                    value={justificativaCancelamento}
                    onChange={(e) => setJustificativaCancelamento(e.target.value)}
                    placeholder="Motivo formal de cancelamento ou desistência"
                    className="rounded-xl text-xs h-9 border-rose-300"
                  />
                </div>
              )}
            </div>
          </TabsContent>

          {/* ABA 4: PEDAGÓGICO E OBSERVAÇÕES */}
          <TabsContent value="pedagogico" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Situação do Aluno</Label>
                <Select value={statusAluno} onValueChange={setStatusAluno}>
                  <SelectTrigger className="rounded-xl text-xs h-9 font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="trancado">Trancado</SelectItem>
                    <SelectItem value="cancelado">Cancelado</SelectItem>
                    <SelectItem value="concluido">Concluído</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3 pt-3 sm:col-span-2 border-t">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border">
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      Liberar Apostila Física / Digital
                    </span>
                    <span className="text-[11px] text-muted-foreground block">
                      Permite que o aluno retire material didático no polo presencial
                    </span>
                  </div>
                  <Switch checked={liberarApostila} onCheckedChange={setLiberarApostila} />
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border">
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      Aprovar Emissão de Certificado
                    </span>
                    <span className="text-[11px] text-muted-foreground block">
                      Libera certificado final com validação de carga horária
                    </span>
                  </div>
                  <Switch
                    checked={liberacaoCertificado}
                    onCheckedChange={setLiberacaoCertificado}
                  />
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-bold text-foreground">Observações Internas</Label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anotações pedagógicas, acordos de pagamento, histórico de atendimento..."
                  rows={3}
                  className="w-full rounded-2xl border border-input bg-transparent px-3 py-2 text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="pt-4 border-t border-border/60 flex items-center justify-between sm:justify-between w-full">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-2xl text-xs font-bold h-9"
          >
            Fechar
          </Button>

          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-2xl text-xs font-bold h-9 gap-1.5 bg-violet-600 hover:bg-violet-700 text-white shadow-xs"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Gravando no PocketBase...' : 'Salvar Alterações'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
