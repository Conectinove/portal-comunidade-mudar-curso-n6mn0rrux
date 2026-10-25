import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Award, ExternalLink, Plus, Trash2, Calendar, Building2, Clock } from 'lucide-react'
import { toast } from 'sonner'
import {
  ExternalCertificationRecord,
  deleteExternalCertification,
} from '@/services/externalCertificationsService'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { ImportCertificationsModal } from './ImportCertificationsModal'

interface MyCertificationsSectionProps {
  userId: string
  certifications: ExternalCertificationRecord[]
  loading?: boolean
  onRefresh?: () => void
  compact?: boolean
}

export function MyCertificationsSection({
  userId,
  certifications,
  loading = false,
  onRefresh,
  compact = false,
}: MyCertificationsSectionProps) {
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ExternalCertificationRecord | null>(null)

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const ok = await deleteExternalCertification(deleteTarget.id)
    if (ok) {
      toast.success(`Certificação "${deleteTarget.title}" removida.`)
      onRefresh?.()
    } else {
      toast.error('Não foi possível remover. Tente novamente.')
    }
    setDeleteTarget(null)
  }

  const totalHours = certifications.reduce((acc, c) => acc + Number(c.workload_hours || 0), 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-violet-400" />
          <h3 className="font-semibold text-lg text-white">Minhas Certificações</h3>
          {certifications.length > 0 && (
            <Badge className="bg-violet-600/20 text-violet-300 border-violet-500/30">
              {certifications.length} registro{certifications.length > 1 ? 's' : ''}
            </Badge>
          )}
          {totalHours > 0 && (
            <Badge variant="outline" className="border-slate-700 text-slate-400 text-xs">
              <Clock className="h-3 w-3 mr-1 inline" />
              {totalHours}h acumuladas
            </Badge>
          )}
        </div>
        <Button
          size="sm"
          onClick={() => setImportModalOpen(true)}
          className="bg-violet-600 hover:bg-violet-700 text-white text-xs h-8 rounded-xl font-bold shadow-xs"
        >
          <Plus className="h-3.5 w-3.5 mr-1" />
          Importar Certificação
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1, 2].map((k) => (
            <div
              key={k}
              className="h-24 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : certifications.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-800 bg-slate-900/40 text-center space-y-2">
          <Award className="h-8 w-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">Nenhuma certificação externa registrada ainda.</p>
          <p className="text-xs text-slate-500">
            Importe certificados de outras instituições (SENAI, Sebrae, etc.) para compor seu
            portfólio.
          </p>
        </div>
      ) : (
        <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
          {certifications.map((cert) => (
            <div
              key={cert.id}
              className="group p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-violet-800/50 transition-colors space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <h4 className="font-medium text-sm text-white truncate">{cert.title}</h4>
                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Building2 className="h-3 w-3 text-slate-500" />
                      {cert.issuer}
                    </span>
                    {cert.issue_date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-slate-500" />
                        {cert.issue_date}
                      </span>
                    )}
                    {Number(cert.workload_hours) > 0 && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-500" />
                        {cert.workload_hours}h
                      </span>
                    )}
                    {cert.score && <span>Nota: {cert.score}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {cert.credential_url && (
                    <a
                      href={cert.credential_url}
                      target="_blank"
                      rel="noreferrer"
                      title="Ver credencial"
                      className="p-1.5 rounded bg-violet-950/50 border border-violet-800/40 text-violet-300 hover:bg-violet-900/60"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cert)}
                    title="Excluir"
                    className="p-1.5 rounded bg-slate-950/50 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-800/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {Array.isArray(cert.skills) && cert.skills.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {cert.skills.slice(0, 4).map((s, i) => (
                    <span
                      key={i}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-violet-950/40 border border-violet-900/40 text-violet-300"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ImportCertificationsModal
        open={importModalOpen}
        onOpenChange={setImportModalOpen}
        userId={userId}
        onImportSuccess={() => onRefresh?.()}
      />

      {/* Confirmação de exclusão */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm bg-slate-950 border-slate-800 text-slate-100">
          <DialogHeader>
            <DialogTitle className="text-base">Excluir Certificação?</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              {deleteTarget?.title} — {deleteTarget?.issuer}. Essa ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(null)}>
              Cancelar
            </Button>
            <Button size="sm" variant="destructive" onClick={handleConfirmDelete}>
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              Excluir
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
