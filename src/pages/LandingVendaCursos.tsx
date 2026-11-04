import React from 'react'
import { Link } from 'react-router-dom'
import {
  GraduationCap,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Award,
  BookOpen,
  DollarSign,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default function LandingVendaCursos() {
  const courses = [
    {
      title: 'Marketplace Digital & E-commerce',
      slug: 'marketplace-digital',
      price: 'R$ 497',
      tag: 'E-commerce',
      desc: 'Domine Mercado Livre, Shopee e Amazon com operação multicanal de alta lucratividade.',
      link: '/marketplace-digital',
      checkout: '/matricula/serpro?curso=marketplace-digital',
    },
    {
      title: 'Formação Gestor de Afiliados Pro',
      slug: 'afiliados-pro',
      price: 'R$ 397',
      tag: 'Marketing',
      desc: 'Aprenda a faturar comissões e gerenciar redes de afiliados profissionais com tráfego pago.',
      link: '/afiliados',
      checkout: '/matricula/serpro?curso=afiliados-pro',
    },
    {
      title: 'Método Lançamento & Escala Digital',
      slug: 'lancamento-digital',
      price: 'R$ 697',
      tag: 'Lançamentos',
      desc: 'Passo a passo comprovado para lotar turmas com captação barata de leads e eventos ao vivo.',
      link: '/lancamento',
      checkout: '/matricula/serpro?curso=lancamento-digital',
    },
    {
      title: 'Acelerador de Vendas & Webinários',
      slug: 'webinar-alta-conversao',
      price: 'R$ 297',
      tag: 'Vendas Ao Vivo',
      desc: 'Roteiros de pitch invisível e slides para fechar vendas em aulas ao vivo e webinários perpétuos.',
      link: '/webinar',
      checkout: '/matricula/serpro?curso=webinar-alta-conversao',
    },
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-purple-500 selection:text-white">
      {/* Banner Superior */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-600 to-purple-800 py-2.5 px-4 text-center text-xs md:text-sm font-medium text-white flex items-center justify-center gap-2">
        <Sparkles className="w-4 h-4 animate-pulse" />
        <span>Vitrine de Cursos Oficiais Comunidade Mudar Curso — Acesso Imediato</span>
        <Badge variant="secondary" className="bg-white/20 text-white border-0 text-[11px]">
          Descontos Ativos
        </Badge>
      </div>

      {/* Hero */}
      <section className="relative pt-12 pb-16 px-4 md:px-8 max-w-6xl mx-auto text-center space-y-6">
        <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 px-3 py-1 text-xs">
          Formações Profissionais
        </Badge>
        <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight max-w-4xl mx-auto">
          Aprenda Habilidades de Alta Demanda e{' '}
          <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400 bg-clip-text text-transparent">
            Acelere Sua Carreira
          </span>
        </h1>
        <p className="text-base md:text-xl text-slate-300 max-w-2xl mx-auto">
          Metodologia prática, suporte de especialistas e certificados reconhecidos pelo mercado
          para você começar a ter resultados agora.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
          <Button
            asChild
            size="lg"
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold"
          >
            <Link to="/catalogo">
              Ver Todos os Cursos no Catálogo
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Grid de Cursos */}
      <section className="py-8 px-4 md:px-8 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {courses.map((course, idx) => (
            <Card
              key={idx}
              className="bg-slate-900/60 border-slate-800 hover:border-purple-500/40 transition-all flex flex-col justify-between"
            >
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-xs">
                    {course.tag}
                  </Badge>
                  <span className="text-lg font-bold text-white">{course.price}</span>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-white mb-2">{course.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{course.desc}</p>
                </div>

                <div className="pt-4 border-t border-slate-800/80 flex items-center gap-3">
                  <Button
                    asChild
                    className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-sm"
                  >
                    <Link to={course.checkout}>
                      Matricular Agora
                      <ArrowRight className="w-4 h-4 ml-1.5" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="border-slate-700 text-slate-300 hover:bg-slate-800"
                  >
                    <Link to={course.link}>Página Detalhada</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Selos de Confiança */}
      <section className="py-12 px-4 md:px-8 max-w-4xl mx-auto text-center border-t border-slate-800/80 mt-12">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm text-slate-400">
          <div className="flex items-center justify-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span>Garantia incondicional de 7 dias</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Award className="w-5 h-5 text-purple-400" />
            <span>Certificado com código de validação</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-indigo-400" />
            <span>Pagamento seguro via Asaas</span>
          </div>
        </div>
      </section>
    </div>
  )
}
