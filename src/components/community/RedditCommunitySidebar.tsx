import React, { useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Globe,
  Lock,
  Mail,
  Shield,
  Sparkles,
  Users,
  Compass,
  ExternalLink,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import type { CommunityRecord } from '@/types/community'

const DEFAULT_RULES = [
  {
    num: 1,
    title: 'Respeite os outros e seja cordial.',
    desc: 'Trate todos com respeito, empatia e cordialidade. Não toleramos ataques, ofensas ou discriminação.',
  },
  {
    num: 2,
    title: 'Sem spam ou links não autorizados.',
    desc: 'Publicações comerciais, correntes ou autopromoção agressiva sem relação com estudos serão removidas.',
  },
  {
    num: 3,
    title: 'Foco na aprendizagem e Planner 360.',
    desc: 'Compartilhe dúvidas reais, conquistas nas trilhas, simulados e dicas de estudo para crescermos juntos.',
  },
  {
    num: 4,
    title: 'Privacidade e proteção de dados.',
    desc: 'Não publique telefones, CPFs, documentos ou dados sensíveis nos posts e comentários públicos.',
  },
]

export interface RedditCommunitySidebarProps {
  community?: CommunityRecord | null
  memberCount?: number
  postsCount?: number
  isAdmin?: boolean
  isGuest?: boolean
  onOpenModeration?: () => void
  onOpenCreateCommunity?: () => void
  onOpenEditCommunity?: () => void
  onToggleJoin?: () => void
  isJoined?: boolean
}

export function RedditCommunitySidebar({
  community,
  memberCount = 1420,
  postsCount = 48,
  isAdmin = false,
  isGuest = false,
  onOpenModeration,
  onOpenCreateCommunity,
  onOpenEditCommunity,
  onToggleJoin,
  isJoined = false,
}: RedditCommunitySidebarProps) {
  const navigate = useNavigate()
  const [openRule, setOpenRule] = useState<number | null>(null)

  const commName = community?.display_name || 'Comunidade MudarCurso'
  const commHandle = community?.slug ? `@${community.slug}` : '@mudarcurso'
  const commDesc =
    community?.description ||
    'Comunidade oficial para discutir cursos, IA, simulados e aceleração profissional. Metodologia Planner 360.'

  const displayMembers = community?.members_count || memberCount
  const displayPosts = community?.posts_count || postsCount

  // Regras reais da comunidade ou fallback padrão do Reddit
  const resolvedRules = React.useMemo(() => {
    if (Array.isArray(community?.rules) && community.rules.length > 0) {
      return community.rules.map((r, i) => ({
        num: i + 1,
        title: r.title,
        desc: r.description,
      }))
    }
    return DEFAULT_RULES
  }, [community?.rules])

  return (
    <aside className="space-y-4">
      {/* Card: Sobre a comunidade (Estilo exato da captura r/ChatGPT) */}
      <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-xs">
        {/* Cabeçalho do Card */}
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div>
            <h3 className="font-display text-sm font-black text-foreground">{commName}</h3>
            <span className="text-xs text-primary font-bold">{commHandle}</span>
          </div>
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles className="h-4 w-4" />
          </span>
        </div>

        {/* Descrição */}
        <p className="mt-3 text-xs text-muted-foreground leading-relaxed">{commDesc}</p>

        {/* Metadados: criação e tipo */}
        <div className="mt-3 space-y-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Globe className="h-3.5 w-3.5 text-foreground shrink-0" />
            <span>Criada em 11 de jun. de 2024</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-foreground shrink-0" />
            <span>Pública · Moderação ativa</span>
          </div>
        </div>

        {/* Botão Guia da Comunidade */}
        <div className="mt-4">
          <Link
            to="/comunidade/sala-de-aula"
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-muted/60 hover:bg-muted py-2 px-3 text-xs font-bold text-foreground transition"
          >
            <FileText className="h-3.5 w-3.5 text-primary" />
            Guia da comunidade
          </Link>
        </div>

        {/* Métricas semanais no padrão da captura do Reddit: Visitantes e Contribuições */}
        <div className="mt-4 border-t border-border/60 pt-3.5">
          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="p-2 rounded-2xl bg-muted/40">
              <strong className="block text-base font-black text-foreground">
                {displayMembers >= 1000
                  ? `${(displayMembers / 1000).toFixed(1).replace('.', ',')} mil`
                  : displayMembers}
              </strong>
              <span className="text-[10px] text-muted-foreground font-semibold">
                visitantes semanais
              </span>
            </div>
            <div className="p-2 rounded-2xl bg-muted/40">
              <strong className="block text-base font-black text-foreground">{displayPosts}</strong>
              <span className="text-[10px] text-muted-foreground font-semibold">
                contribuições semanais
              </span>
            </div>
          </div>
        </div>

        {/* Links rápidos e Favoritos da Comunidade (Discord, Fórum, FAQ) */}
        <div className="mt-4 border-t border-border/60 pt-3 space-y-1.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block mb-2">
            FAVORITOS DA COMUNIDADE
          </span>
          <button
            type="button"
            onClick={() => navigate('/comunidade/explorar')}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold bg-muted/40 hover:bg-muted text-foreground transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-primary" />
              Explorar outras comunidades
            </span>
            <ExternalLink className="w-3 h-3 text-muted-foreground" />
          </button>
        </div>

        {/* Ações de Gestão e Moderação */}
        <div className="mt-3 space-y-1.5">
          {isAdmin && onOpenModeration && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenModeration}
              className="w-full justify-start rounded-xl text-xs font-bold gap-2"
            >
              <Shield className="h-3.5 w-3.5 text-primary" />
              Fila de Moderação
            </Button>
          )}

          {onOpenCreateCommunity && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenCreateCommunity}
              className="w-full justify-start rounded-xl text-xs font-bold gap-2"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {isGuest ? 'Criar comunidade (Grátis)' : 'Criar nova comunidade'}
            </Button>
          )}
        </div>
      </div>

      {/* Regras da Comunidade */}
      <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
              REGRAS DO {commHandle.toUpperCase()}
            </h4>
            {isAdmin && onOpenEditCommunity && (
              <button
                type="button"
                onClick={onOpenEditCommunity}
                className="text-[10px] font-bold text-teal-600 dark:text-teal-400 hover:underline"
                title="Adicionar ou editar regras da comunidade"
              >
                (Gerenciar)
              </button>
            )}
          </div>
          <span className="text-[10px] font-bold text-muted-foreground">
            {resolvedRules.length} regras
          </span>
        </div>

        <div className="mt-3 divide-y divide-border/40">
          {resolvedRules.map((rule) => {
            const isOpen = openRule === rule.num
            return (
              <div key={rule.num} className="py-2.5">
                <button
                  type="button"
                  onClick={() => setOpenRule(isOpen ? null : rule.num)}
                  className="flex w-full items-center justify-between text-left text-xs font-bold text-foreground hover:text-primary transition"
                >
                  <span className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-black shrink-0">
                      {rule.num}
                    </span>
                    <span className="line-clamp-1">{rule.title}</span>
                  </span>
                  {isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed pl-6 bg-muted/20 p-2 rounded-xl">
                    {rule.desc}
                  </p>
                )}
              </div>
            )
          })}
        </div>

        {isAdmin && onOpenEditCommunity && (
          <div className="pt-3 border-t border-border/50 mt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenEditCommunity}
              className="w-full rounded-full text-xs font-bold text-teal-600 dark:text-teal-400 border-teal-500/20 hover:bg-teal-50 dark:hover:bg-teal-950/30 h-8"
            >
              + Adicionar / Editar Regras
            </Button>
          </div>
        )}
      </div>

      {/* Moderadores */}
      <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-xs">
        <h4 className="text-xs font-black uppercase tracking-wider text-foreground border-b border-border/60 pb-3">
          MODERADORES
        </h4>

        <div className="mt-3 space-y-2">
          <a
            href="mailto:contato@mudarcurso.com.br"
            className="flex items-center justify-center gap-2 w-full rounded-full bg-primary/10 hover:bg-primary/20 px-4 py-2 text-xs font-bold text-primary transition"
          >
            <Mail className="h-3.5 w-3.5" />
            Contatar a moderação
          </a>

          <div className="pt-2 text-[11px] text-muted-foreground flex flex-col gap-1.5">
            <span className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[9px] font-black">
                M
              </span>
              <strong className="text-foreground">u/mudarcurso_master</strong>
              <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold">
                Online
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-white text-[9px] font-black">
                D
              </span>
              <strong className="text-foreground">u/donna_ia</strong>
              <span className="text-[9px] text-teal-600 dark:text-teal-400 font-bold">
                Assistente
              </span>
            </span>
          </div>
        </div>
      </div>
    </aside>
  )
}
