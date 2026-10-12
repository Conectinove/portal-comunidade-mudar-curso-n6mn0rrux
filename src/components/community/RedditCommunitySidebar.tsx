import { useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FileText,
  Globe,
  Info,
  Lock,
  Mail,
  Shield,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

const RULES = [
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
  memberCount?: number
  postsCount?: number
  isAdmin?: boolean
  isGuest?: boolean
  onOpenModeration?: () => void
  onOpenCreateCommunity?: () => void
}

export function RedditCommunitySidebar({
  memberCount = 1420,
  postsCount = 48,
  isAdmin = false,
  isGuest = false,
  onOpenModeration,
  onOpenCreateCommunity,
}: RedditCommunitySidebarProps) {
  const [openRule, setOpenRule] = useState<number | null>(null)

  return (
    <aside className="space-y-4">
      {/* Card Descrição da Comunidade r/mudarcurso */}
      <div className="rounded-3xl border border-violet-100 bg-card p-4 sm:p-5 shadow-xs dark:border-[#2e285d] dark:bg-[#1E1B4B]">
        <div className="flex items-center justify-between border-b border-violet-100/70 pb-3 dark:border-white/5">
          <div>
            <h3 className="font-display text-sm font-black text-foreground">mudarcurso</h3>
            <span className="text-xs text-[#7C3AED] dark:text-[#F472B6] font-bold">
              Descubra uma nova chance
            </span>
          </div>
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-100 text-[#7C3AED] dark:bg-white/10 dark:text-white">
            <Sparkles className="h-4 w-4" />
          </span>
        </div>

        <div className="mt-3.5 space-y-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Globe className="h-3.5 w-3.5 text-foreground shrink-0" />
            <span>Criada em 11 de jun. de 2024</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-foreground shrink-0" />
            <span>Acesso livre para leitura · Moderação ativa</span>
          </div>
        </div>

        {/* Guias da Comunidade / Moderação / Criar Comunidade */}
        <div className="mt-4 space-y-1.5">
          {isAdmin && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenModeration}
              className="w-full justify-start rounded-xl text-xs font-bold border-violet-100 hover:bg-violet-50 dark:border-white/10 dark:hover:bg-white/5 gap-2"
            >
              <Shield className="h-3.5 w-3.5 text-[#7C3AED]" />
              Fila da Moderação
            </Button>
          )}
          {onOpenCreateCommunity && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenCreateCommunity}
              className="w-full justify-start rounded-xl text-xs font-bold border-violet-200 text-[#7C3AED] hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5 gap-2"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />
              {isGuest ? 'Criar sua comunidade (Grátis)' : 'Criar sua comunidade'}
            </Button>
          )}
          <Link
            to="/comunidade/sala-de-aula"
            className="flex items-center gap-2 w-full rounded-xl border border-violet-100/80 px-3 py-2 text-xs font-bold text-foreground hover:bg-violet-50 dark:border-white/10 dark:hover:bg-white/5 transition"
          >
            <FileText className="h-3.5 w-3.5 text-[#F472B6]" />
            Guia da Comunidade & Metodologia
          </Link>
        </div>

        {/* Estatísticas da última semana */}
        <div className="mt-5 border-t border-violet-100/70 pt-3.5 dark:border-white/5">
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-muted-foreground">
            <span>Estatísticas</span>
            <span className="text-violet-600 dark:text-violet-400 font-bold">
              Da última semana &gt;
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-violet-50/60 p-2.5 dark:bg-white/[.02]">
              <strong className="block text-base font-black text-foreground">
                {memberCount.toLocaleString('pt-BR')}
              </strong>
              <span className="text-[10px] text-muted-foreground font-semibold">
                Visitantes & Alunos
              </span>
            </div>
            <div className="rounded-2xl bg-violet-50/60 p-2.5 dark:bg-white/[.02]">
              <strong className="block text-base font-black text-foreground">{postsCount}</strong>
              <span className="text-[10px] text-muted-foreground font-semibold">
                Contribuições ativas
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Regras do r/mudarcurso */}
      <div className="rounded-3xl border border-violet-100 bg-card p-4 sm:p-5 shadow-xs dark:border-[#2e285d] dark:bg-[#1E1B4B]">
        <div className="flex items-center justify-between border-b border-violet-100/70 pb-3 dark:border-white/5">
          <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
            REGRAS DO R/MUDARCURSO
          </h4>
          <span className="text-[10px] font-bold text-muted-foreground">{RULES.length} regras</span>
        </div>

        <div className="mt-3 divide-y divide-violet-100/60 dark:divide-white/5">
          {RULES.map((rule) => {
            const isOpen = openRule === rule.num
            return (
              <div key={rule.num} className="py-2.5">
                <button
                  type="button"
                  onClick={() => setOpenRule(isOpen ? null : rule.num)}
                  className="flex w-full items-center justify-between text-left text-xs font-bold text-foreground hover:text-[#7C3AED] transition"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-muted-foreground font-semibold">{rule.num}</span>
                    <span>{rule.title}</span>
                  </span>
                  {isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed pl-5">
                    {rule.desc}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Moderadores */}
      <div className="rounded-3xl border border-violet-100 bg-card p-4 sm:p-5 shadow-xs dark:border-[#2e285d] dark:bg-[#1E1B4B]">
        <h4 className="text-xs font-black uppercase tracking-wider text-foreground border-b border-violet-100/70 pb-3 dark:border-white/5">
          MODERADORES
        </h4>

        <div className="mt-3 space-y-2">
          <a
            href="mailto:contato@mudarcurso.com.br"
            className="flex items-center justify-center gap-2 w-full rounded-full bg-violet-50 px-4 py-2 text-xs font-extrabold text-[#7C3AED] hover:bg-violet-100 transition dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
          >
            <Mail className="h-3.5 w-3.5" />
            Contatar a moderação
          </a>

          <div className="pt-2 text-[11px] text-muted-foreground flex flex-col gap-1.5">
            <span className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#F472B6] text-white text-[9px] font-black">
                M
              </span>
              <strong className="text-foreground">u/mudarcurso_master</strong>
              <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold">
                Online
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-white text-[9px] font-black">
                P
              </span>
              <strong className="text-foreground">u/prof_pedagogico</strong>
            </span>
          </div>
        </div>
      </div>
    </aside>
  )
}
