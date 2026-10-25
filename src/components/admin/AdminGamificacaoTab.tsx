import React, { useState, useEffect } from 'react'
import {
  Trophy,
  Plus,
  Trash2,
  Edit2,
  Sparkles,
  Award,
  Zap,
  Target,
  Users,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react'
import {
  fetchGamificationLevels,
  fetchGamificationRules,
  saveGamificationLevel,
  deleteGamificationLevel,
  saveGamificationRule,
  deleteGamificationRule,
  type GamificationLevelItem,
  type GamificationRuleItem,
} from '@/services/xpService'
import { getRanking, type RankingItem } from '@/services/rankingService'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

export const AdminGamificacaoTab: React.FC = () => {
  const { toast } = useToast()
  const [levels, setLevels] = useState<GamificationLevelItem[]>([])
  const [rules, setRules] = useState<GamificationRuleItem[]>([])
  const [ranking, setRanking] = useState<RankingItem[]>([])
  const [loading, setLoading] = useState(true)

  // Modais de edição
  const [editLevelModal, setEditLevelModal] = useState<Partial<GamificationLevelItem> | null>(null)
  const [editRuleModal, setEditRuleModal] = useState<Partial<GamificationRuleItem> | null>(null)
  const [saving, setSaving] = useState(false)

  const reloadData = async () => {
    setLoading(true)
    try {
      const [lvls, rls, rnk] = await Promise.all([
        fetchGamificationLevels(),
        fetchGamificationRules(),
        getRanking('all', 15),
      ])
      setLevels(lvls)
      setRules(rls)
      setRanking(rnk)
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar gamificação',
        description: err?.message || 'Falha na conexão.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    reloadData()
  }, [])

  const handleSaveLevel = async () => {
    if (!editLevelModal || !editLevelModal.nome) return
    setSaving(true)
    try {
      await saveGamificationLevel({
        ...editLevelModal,
        level_number: Number(editLevelModal.level_number || 1),
        min_xp: Number(editLevelModal.min_xp || 0),
      })
      toast({ title: 'Nível salvo com sucesso!' })
      setEditLevelModal(null)
      reloadData()
    } catch (err: any) {
      toast({ title: 'Erro ao salvar nível', description: err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteLevel = async (id?: string) => {
    if (!id || !confirm('Excluir este nível de gamificação?')) return
    try {
      await deleteGamificationLevel(id)
      toast({ title: 'Nível removido' })
      reloadData()
    } catch (err: any) {
      toast({ title: 'Erro ao excluir nível', description: err.message, variant: 'destructive' })
    }
  }

  const handleSaveRule = async () => {
    if (!editRuleModal || !editRuleModal.action_key || !editRuleModal.nome) return
    setSaving(true)
    try {
      await saveGamificationRule({
        ...editRuleModal,
        xp_points: Number(editRuleModal.xp_points || 10),
        active: editRuleModal.active ?? true,
      })
      toast({ title: 'Regra de XP salva com sucesso!' })
      setEditRuleModal(null)
      reloadData()
    } catch (err: any) {
      toast({ title: 'Erro ao salvar regra', description: err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteRule = async (id?: string) => {
    if (!id || !confirm('Excluir esta regra de pontuação?')) return
    try {
      await deleteGamificationRule(id)
      toast({ title: 'Regra removida' })
      reloadData()
    } catch (err: any) {
      toast({ title: 'Erro ao excluir regra', description: err.message, variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Trophy className="w-5 h-5 text-purple-600" />
            Gestão do Sistema de Gamificação
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure as regras de pontuação automática (XP), os níveis da comunidade e audite o
            leaderboard dos alunos.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={reloadData}
          disabled={loading}
          className="text-xs gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Regras de XP */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500" />
                Regras de Ação & Pontos XP
              </CardTitle>
              <CardDescription className="text-xs">
                Ações automáticas que geram pontos para o aluno
              </CardDescription>
            </div>
            <Button
              size="sm"
              className="text-xs h-7 gap-1"
              onClick={() =>
                setEditRuleModal({
                  action_key: '',
                  nome: '',
                  descricao: '',
                  xp_points: 20,
                  icone: '⚡',
                  active: true,
                })
              }
            >
              <Plus className="w-3.5 h-3.5" /> Nova Regra
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 p-4 pt-0">
            {rules.map((r) => (
              <div
                key={r.action_key}
                className="flex items-center justify-between p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl p-1.5 bg-background rounded border">
                    {r.icone || '⚡'}
                  </span>
                  <div className="truncate">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      {r.nome}
                      <code className="text-[10px] text-muted-foreground font-mono">
                        ({r.action_key})
                      </code>
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">{r.descricao}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge
                    variant="secondary"
                    className="font-mono text-xs font-bold text-purple-600"
                  >
                    +{r.xp_points} XP
                  </Badge>
                  {r.id && (
                    <div className="flex items-center">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        onClick={() => setEditRuleModal(r)}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive hover:bg-destructive/10"
                        onClick={() => handleDeleteRule(r.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* 2. Escada de Níveis */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <Award className="w-4 h-4 text-purple-600" />
                Escada de Níveis
              </CardTitle>
              <CardDescription className="text-xs">
                Classificação por acúmulo de XP com cores e ícones
              </CardDescription>
            </div>
            <Button
              size="sm"
              className="text-xs h-7 gap-1"
              onClick={() =>
                setEditLevelModal({
                  level_number: levels.length + 1,
                  nome: '',
                  min_xp: 500,
                  cor: '#8b5cf6',
                  icone: '⭐',
                  descricao: '',
                })
              }
            >
              <Plus className="w-3.5 h-3.5" /> Novo Nível
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 p-4 pt-0">
            {levels.map((lvl) => (
              <div
                key={lvl.level_number}
                className="flex items-center justify-between p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl p-1.5 bg-background rounded border">{lvl.icone}</span>
                  <div className="truncate">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: lvl.cor || '#8b5cf6' }}
                      />
                      Nível {lvl.level_number}: {lvl.nome}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {lvl.descricao}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="font-mono text-xs font-semibold">
                    &ge; {lvl.min_xp} XP
                  </Badge>
                  {lvl.id && (
                    <div className="flex items-center">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        onClick={() => setEditLevelModal(lvl)}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive hover:bg-destructive/10"
                        onClick={() => handleDeleteLevel(lvl.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* 3. Leaderboard Administrativo */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold flex items-center gap-1.5">
            <Users className="w-4 h-4 text-emerald-600" />
            Leaderboard Oficial Administrativo (Top Alunos)
          </CardTitle>
          <CardDescription className="text-xs">
            Visão geral em tempo real dos alunos mais ativos da comunidade
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {ranking.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3.5 px-6 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      idx === 0
                        ? 'bg-amber-500 text-white'
                        : idx === 1
                          ? 'bg-slate-300 text-slate-800'
                          : idx === 2
                            ? 'bg-amber-700 text-white'
                            : 'text-muted-foreground'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={item.avatar} />
                    <AvatarFallback>{item.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="text-xs font-bold">{item.name}</div>
                    <div className="text-[10px] text-muted-foreground">
                      Nível {item.level || 1} · {item.role || 'Estudante'}
                    </div>
                  </div>
                </div>
                <div className="font-mono text-xs font-bold text-purple-600">
                  {item.xpTotal ?? item.xpPeriod ?? 0} XP
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Modal Editar Nível */}
      {editLevelModal && (
        <Dialog open={true} onOpenChange={() => setEditLevelModal(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">
                {editLevelModal.id ? 'Editar Nível' : 'Novo Nível de Gamificação'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Número do Nível</Label>
                  <Input
                    type="number"
                    value={editLevelModal.level_number || 1}
                    onChange={(e) =>
                      setEditLevelModal({
                        ...editLevelModal,
                        level_number: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">XP Mínimo</Label>
                  <Input
                    type="number"
                    value={editLevelModal.min_xp || 0}
                    onChange={(e) =>
                      setEditLevelModal({ ...editLevelModal, min_xp: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Título / Nome do Nível</Label>
                <Input
                  value={editLevelModal.nome || ''}
                  onChange={(e) => setEditLevelModal({ ...editLevelModal, nome: e.target.value })}
                  placeholder="Ex: Aprendiz Ativo"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Ícone / Emoji</Label>
                  <Input
                    value={editLevelModal.icone || '⭐'}
                    onChange={(e) =>
                      setEditLevelModal({ ...editLevelModal, icone: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Cor (HEX)</Label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={editLevelModal.cor || '#8b5cf6'}
                      onChange={(e) =>
                        setEditLevelModal({ ...editLevelModal, cor: e.target.value })
                      }
                      className="w-9 h-9 rounded cursor-pointer border"
                    />
                    <Input
                      value={editLevelModal.cor || '#8b5cf6'}
                      onChange={(e) =>
                        setEditLevelModal({ ...editLevelModal, cor: e.target.value })
                      }
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Descrição / Benefício</Label>
                <Input
                  value={editLevelModal.descricao || ''}
                  onChange={(e) =>
                    setEditLevelModal({ ...editLevelModal, descricao: e.target.value })
                  }
                  placeholder="Ex: Acesso livre aos webinars avançados"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setEditLevelModal(null)}>
                Cancelar
              </Button>
              <Button size="sm" onClick={handleSaveLevel} disabled={saving}>
                Salvar Nível
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal Editar Regra */}
      {editRuleModal && (
        <Dialog open={true} onOpenChange={() => setEditRuleModal(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">
                {editRuleModal.id ? 'Editar Regra de XP' : 'Nova Regra de XP'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2 text-xs">
              <div className="space-y-1">
                <Label className="text-xs">Chave da Ação (action_key)</Label>
                <Input
                  value={editRuleModal.action_key || ''}
                  onChange={(e) =>
                    setEditRuleModal({ ...editRuleModal, action_key: e.target.value })
                  }
                  placeholder="ex: lesson_complete, forum_post"
                  disabled={Boolean(editRuleModal.id)}
                  className="font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Nome da Ação</Label>
                <Input
                  value={editRuleModal.nome || ''}
                  onChange={(e) => setEditRuleModal({ ...editRuleModal, nome: e.target.value })}
                  placeholder="Ex: Aula Concluída"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Pontos de XP</Label>
                  <Input
                    type="number"
                    value={editRuleModal.xp_points || 10}
                    onChange={(e) =>
                      setEditRuleModal({ ...editRuleModal, xp_points: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Ícone / Emoji</Label>
                  <Input
                    value={editRuleModal.icone || '⚡'}
                    onChange={(e) => setEditRuleModal({ ...editRuleModal, icone: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Descrição da Regra</Label>
                <Input
                  value={editRuleModal.descricao || ''}
                  onChange={(e) =>
                    setEditRuleModal({ ...editRuleModal, descricao: e.target.value })
                  }
                  placeholder="Ex: Pontos dados ao concluir uma aula com sucesso"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setEditRuleModal(null)}>
                Cancelar
              </Button>
              <Button size="sm" onClick={handleSaveRule} disabled={saving}>
                Salvar Regra
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
export default AdminGamificacaoTab
