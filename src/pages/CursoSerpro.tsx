import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Clock,
  BookOpen,
  CreditCard,
  QrCode,
  FileText,
  Lock,
  ArrowRight,
  GraduationCap,
  Users,
  Award,
  MessageCircle,
  HelpCircle,
  Star,
  Video,
  FileCheck,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Surface } from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'

interface Testimonial {
  name: string
  role: string
  avatar: string
  text: string
  highlight: string
  stars: number
}

const TESTIMONIALS: Testimonial[] = [
  {
    name: 'Carlos M.',
    role: 'Aprovado em TI Pública · Membro Nível 4',
    avatar: 'https://img.usecurling.com/ppl/medium?gender=male&seed=142',
    text: 'O direcionamento do SERPRÓ com o método Planner 360 foi o divisor de águas na minha preparação. Aulas diretas ao ponto, resolução de provas reais e a mentoria com cronômetro na sala ao vivo me deram a disciplina que eu precisava.',
    highlight: 'Aulas práticas e foco total no edital do SERPRÓ.',
    stars: 5,
  },
  {
    name: 'Ana Costa',
    role: 'Aluna SERPRÓ · Membro Nível 5',
    avatar: 'https://img.usecurling.com/ppl/medium?gender=female&seed=289',
    text: 'A facilidade de ter a sala de aula interativa, os PDFs resumidos de apoio e o suporte rápido da Donna Simpática pelo WhatsApp tiram qualquer ansiedade. Vale cada centavo do investimento!',
    highlight: 'Suporte humanizado e materiais em PDF de altíssima qualidade.',
    stars: 5,
  },
  {
    name: 'Ítalo F.',
    role: 'Estudante de Infraestrutura e Redes · Nível 4',
    avatar: 'https://img.usecurling.com/ppl/medium?gender=male&seed=375',
    text: 'A parte de infraestrutura em nuvem e segurança da informação é impecável. Você não perde tempo com teoria inútil. Em menos de 2 semanas de imersão minha taxa de acertos nos simulados subiu de 60% para 88%.',
    highlight: 'Taxa de acertos nos simulados subiu de 60% para 88%!',
    stars: 5,
  },
  {
    name: 'Luciane R.',
    role: 'Em transição de carreira para Tecnologia',
    avatar: 'https://img.usecurling.com/ppl/medium?gender=female&seed=418',
    text: 'Eu achava que concurso de TI era inatingível para quem veio de outra área. A didática do curso desmistifica bancos de dados e metodologias ágeis. O certificado oficial ainda agregou muito no meu currículo.',
    highlight: 'Didática perfeita para quem está em transição de carreira.',
    stars: 5,
  },
]

const FAQS = [
  {
    question: 'Quais são as formas de pagamento disponíveis?',
    answer:
      'Você pode se matricular via Pix (com liberação imediata em menos de 1 minuto), Cartão de Crédito (em até 12x via checkout Asaas) ou Boleto Bancário com vencimento em 3 dias. Todas as transações são 100% seguras e intermediadas pelo Asaas.',
  },
  {
    question: 'Quando e como as aulas são liberadas?',
    answer:
      'Assim que o pagamento for confirmado pelo webhook do Asaas, suas 4 aulas completas e materiais já estarão imediatamente liberados na sua Página Pública do Aluno (/aluno/SEU-CODIGO). Não há necessidade de login ou senhas complexas: seu link único guarda todo seu progresso!',
  },
  {
    question: 'O curso oferece certificado de conclusão?',
    answer:
      'Sim! Ao concluir as aulas práticas e teóricas, você emite seu Certificado Oficial de Conclusão em PDF com código autenticado de validação digital pública e carga horária certificada pela Coordenação Pedagógica da Comunidade MudarCurso.',
  },
  {
    question: 'Por quanto tempo tenho acesso ao conteúdo?',
    answer:
      'Você terá acesso vitalício às aulas gravadas, atualizações de materiais, slides e transcrições da Turma 1, podendo rever todo o conteúdo sempre que desejar pelo seu portal do aluno.',
  },
  {
    question: 'Como funciona o suporte com a Donna Simpática pelo WhatsApp?',
    answer:
      'Ao se matricular e autorizar o contato, a Donna Simpática (+556992686170) envia para você o aviso de confirmação da matrícula, seu código exclusivo e links diretos, além de lembretes pedagógicos e avisos de novas transmissões ao vivo da turma.',
  },
  {
    question: 'E se eu não gostar do curso? Existe garantia?',
    answer:
      'Sim, oferecemos Garantia Incondicional de 7 dias. Você pode se matricular, assistir às primeiras aulas e baixar materiais. Se achar que o método não é para você, basta solicitar o reembolso e devolveremos 100% do valor pago.',
  },
]

export default function CursoSerpro() {
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  const toggleFaq = (idx: number) => {
    setOpenFaq((prev) => (prev === idx ? null : idx))
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50/70 via-background to-background dark:from-violet-950/20 text-foreground transition-colors duration-200">
      {/* 1. Header Fixo com Branding MudarCurso */}
      <header className="border-b bg-card/85 backdrop-blur sticky top-0 z-40 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/comunidade" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <span className="text-sm font-black tracking-tight block">Comunidade MudarCurso</span>
              <span className="text-[10px] text-muted-foreground block -mt-1 font-bold">
                Método Planner 360 · Concursos Públicos de TI
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/matricula/serpro"
              className="gradient-button hidden sm:inline-flex items-center gap-1.5 text-xs font-black py-2.5 px-4 rounded-xl shadow-md"
            >
              Matricule-se por R$ 297 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/login"
              className="font-bold text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Área de Membros
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Hero Section com Identidade Planner 360 */}
      <section className="relative overflow-hidden pt-12 pb-16 md:pt-16 md:pb-24 border-b">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(168,85,247,0.12),transparent_40%),radial-gradient(circle_at_80%_60%,rgba(236,72,153,0.12),transparent_40%)] pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-100 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-black uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-pink-500 animate-spin" />
            Turma 1 Oficial · Vagas Limitadas com Preço Promocional
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15] text-foreground max-w-4xl mx-auto">
            SERPRÓ —{' '}
            <span className="bg-gradient-to-r from-violet-600 via-pink-500 to-indigo-600 bg-clip-text text-transparent">
              Tecnologia, Métodos & Carreira Pública
            </span>
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Domine os temas mais cobrados no concurso do Serviço Federal de Processamento de Dados
            com a metodologia <strong>Planner 360</strong>. Aulas intensivas, simulados de alto
            nível, banco de questões comentadas e acompanhamento direto da nossa inteligência e
            comunidade.
          </p>

          {/* Destaque de Preço e CTA */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="flex items-baseline gap-2 bg-card border px-5 py-2.5 rounded-2xl shadow-sm">
              <span className="text-xs text-muted-foreground line-through font-bold">
                de R$ 597,00
              </span>
              <span className="text-xs text-muted-foreground font-bold">por apenas</span>
              <span className="text-2xl md:text-3xl font-black text-violet-600 dark:text-violet-400">
                R$ 297,00
              </span>
              <span className="text-[11px] text-muted-foreground font-bold">
                à vista ou no cartão
              </span>
            </div>

            <Link
              to="/matricula/serpro"
              className="gradient-button text-sm md:text-base font-black py-3.5 px-8 rounded-2xl shadow-xl flex items-center gap-2 hover:scale-[1.02] transition-transform"
            >
              Quero me Matricular Agora <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-muted-foreground pt-3">
            <span className="flex items-center gap-1.5 font-bold text-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Pagamento 100% Seguro via Asaas
            </span>
            <span className="flex items-center gap-1.5 font-bold text-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Acesso Imediato via Pix
            </span>
            <span className="flex items-center gap-1.5 font-bold text-foreground">
              <Lock className="h-4 w-4 text-emerald-500" /> Garantia Incondicional de 7 Dias
            </span>
          </div>
        </div>
      </section>

      {/* 3. Selos de Benefícios em Grade */}
      <section className="py-14 md:py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-2 mb-10">
          <Badge variant="outline" className="text-xs font-black border-violet-400 text-violet-600">
            EXPERIÊNCIA COMPLETA PLANNER 360
          </Badge>
          <h2 className="text-2xl md:text-3xl font-black">
            Tudo o Que Você Recebe na Sua Matrícula
          </h2>
          <p className="text-xs md:text-sm text-muted-foreground max-w-xl mx-auto">
            Uma formação desenhada milimetricamente para sua aprovação na carreira pública federal
            de TI.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Benefício 1 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-violet-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md">
              <Video className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">Aulas Ao Vivo & Gravadas</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Assista às transmissões interativas com chat integrado e cronômetro do professor ou
              reveja todas as gravações no seu ritmo, quantas vezes precisar.
            </p>
          </Surface>

          {/* Benefício 2 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-pink-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 text-white shadow-md">
              <FileCheck className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">Materiais & Resumos em PDF</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Apostilas digitais, mapas mentais e resumos focados em Computação em Nuvem, Bancos de
              Dados, Engenharia de Software e Legislação do SERPRÓ.
            </p>
          </Surface>

          {/* Benefício 3 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-emerald-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white shadow-md">
              <Award className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">
              Certificado Oficial Autenticado
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Certificado oficial de conclusão emitido pela Comunidade MudarCurso com código de
              validação digital pública e carga horária para prova de títulos.
            </p>
          </Surface>

          {/* Benefício 4 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-violet-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">Comunidade Ativa & Gamificação</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Ganhe XP, dispute duelos de estudo com amigos, participe do ranking mensal e troque
              dúvidas reais com outros concursandos focados no mesmo objetivo.
            </p>
          </Surface>

          {/* Benefício 5 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-emerald-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-green-500 text-white shadow-md">
              <MessageCircle className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">Suporte da Donna Simpática</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Avisos instantâneos e acolhedores no seu WhatsApp pela Donna Simpática
              (+556992686170). Links de acesso, lembretes de aulas e suporte direto sem
              complicações.
            </p>
          </Surface>

          {/* Benefício 6 */}
          <Surface className="p-6 space-y-3 rounded-3xl border hover:border-amber-400 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-md">
              <GraduationCap className="h-6 w-6" />
            </div>
            <h3 className="text-base font-black text-foreground">Página Pública do Aluno</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Acesso simples sem necessidade de decorar senhas. Use seu link e código individual
              para acessar todas as 4 aulas, cronograma e emitir seu certificado.
            </p>
          </Surface>
        </div>
      </section>

      {/* 4. Para Quem É o Curso */}
      <section className="py-14 md:py-20 bg-muted/20 border-y">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center space-y-2 mb-12">
            <Badge className="bg-pink-600 text-white text-xs font-black uppercase">
              PÚBLICO-ALVO
            </Badge>
            <h2 className="text-2xl md:text-3xl font-black">
              Este Curso Foi Feito Sob Medida Para:
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-card border shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 shrink-0 font-bold">
                ✓
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-foreground">
                  Profissionais e Estudantes de TI
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Que desejam estabilidade profissional, remuneração inicial atrativa e os
                  benefícios de uma das maiores estatais de tecnologia do Brasil.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-card border shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 shrink-0 font-bold">
                ✓
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-foreground">
                  Concursandos em Transição de Carreira
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Quem vem de outras áreas e precisa de uma didática mastigada, estruturada e focada
                  no estilo das bancas que elaboram o concurso do SERPRÓ.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-card border shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 shrink-0 font-bold">
                ✓
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-foreground">
                  Quem tem Pouco Tempo para Estudar
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Com o método Planner 360 você estuda com foco e constância, aproveitando cada hora
                  sem se perder em teorias desnecessárias que não caem na prova.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-card border shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 shrink-0 font-bold">
                ✓
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-foreground">
                  Quem Precisa de Motivação & Comunidade
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Estudar sozinho gera desistência. Aqui você tem missões, simulados, lembretes no
                  WhatsApp e colegas na mesma jornada impulsionando seu progresso.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Depoimentos de Alunos */}
      <section className="py-14 md:py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-2 mb-12">
          <Badge variant="outline" className="text-xs font-black border-pink-400 text-pink-600">
            RESULTADOS REAIS
          </Badge>
          <h2 className="text-2xl md:text-3xl font-black">O Que Nossos Alunos e Membros Dizem</h2>
          <p className="text-xs md:text-sm text-muted-foreground max-w-xl mx-auto">
            Histórias de quem já está aplicando o método Planner 360 no SERPRÓ e transformando sua
            rotina.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TESTIMONIALS.map((dep, idx) => (
            <Surface key={idx} className="p-6 space-y-4 rounded-3xl border shadow-sm relative">
              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({ length: dep.stars }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>

              <p className="text-xs md:text-sm text-foreground leading-relaxed italic">
                &ldquo;{dep.text}&rdquo;
              </p>

              <div className="pt-2 border-t flex items-center gap-3">
                <img
                  src={dep.avatar}
                  alt={dep.name}
                  className="h-11 w-11 rounded-2xl object-cover border-2 border-violet-400 shadow-sm"
                />
                <div>
                  <strong className="block text-sm font-black text-foreground">{dep.name}</strong>
                  <span className="text-[11px] text-muted-foreground block font-bold">
                    {dep.role}
                  </span>
                </div>
              </div>
            </Surface>
          ))}
        </div>
      </section>

      {/* 6. CTA de Destaque Pré-FAQ */}
      <section className="py-12 max-w-5xl mx-auto px-4 sm:px-6">
        <Surface className="p-8 md:p-12 rounded-[32px] bg-gradient-to-tr from-violet-900 via-indigo-900 to-purple-950 text-white shadow-2xl relative overflow-hidden text-center space-y-6">
          <div className="max-w-2xl mx-auto space-y-4">
            <Badge className="bg-pink-500 text-white text-xs font-black uppercase tracking-wider px-3 py-1">
              INSCRIÇÃO IMEDIATA
            </Badge>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white leading-tight">
              Sua Carreira Pública no SERPRÓ Começa Hoje
            </h2>

            <p className="text-xs sm:text-sm text-violet-200 leading-relaxed">
              Acesso completo a todas as aulas, sala interativa, materiais em PDF, certificado
              oficial e suporte via WhatsApp por apenas <strong>R$ 297,00</strong>.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/matricula/serpro"
                className="gradient-button text-sm sm:text-base font-black py-4 px-8 rounded-2xl shadow-xl w-full sm:w-auto flex items-center justify-center gap-2"
              >
                Quero me Matricular Agora <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </Surface>
      </section>

      {/* 7. Seção de Perguntas Frequentes (FAQ) */}
      <section className="py-14 md:py-20 max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-2 mb-10">
          <Badge variant="outline" className="text-xs font-black border-violet-400 text-violet-600">
            DÚVIDAS FREQUENTES
          </Badge>
          <h2 className="text-2xl md:text-3xl font-black">Perguntas & Respostas sobre o SERPRÓ</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl border bg-card shadow-sm transition-all cursor-pointer hover:border-violet-300 dark:hover:border-violet-700"
                onClick={() => toggleFaq(idx)}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-extrabold text-sm text-foreground flex items-center gap-2.5">
                    <HelpCircle className="h-4 w-4 text-violet-600 shrink-0" />
                    {faq.question}
                  </h3>
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground shrink-0 p-1"
                    aria-label="Abrir ou fechar pergunta"
                  >
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {isOpen && (
                  <p className="text-xs text-muted-foreground leading-relaxed pt-3 border-t mt-3">
                    {faq.answer}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* 8. Botão Flutuante Mobile Fixo no Rodapé */}
      <div className="fixed bottom-0 left-0 right-0 p-3 bg-card/95 backdrop-blur border-t z-50 sm:hidden flex items-center justify-between gap-3 shadow-2xl">
        <div>
          <span className="text-[10px] text-muted-foreground block font-bold">
            Investimento Único
          </span>
          <span className="text-base font-black text-violet-600 dark:text-violet-400">
            R$ 297,00
          </span>
        </div>
        <Link
          to="/matricula/serpro"
          className="gradient-button text-xs font-black py-3 px-5 rounded-xl shadow-lg flex items-center gap-1.5"
        >
          Quero me Matricular <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* 9. Rodapé */}
      <footer className="border-t bg-card py-10 pb-24 sm:pb-10 text-xs text-muted-foreground">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white font-black text-xs">
              M
            </span>
            <span className="font-bold text-foreground">Comunidade MudarCurso · Planner 360</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
            <Link to="/matricula/serpro" className="hover:text-foreground transition-colors">
              Fazer Matrícula
            </Link>
            <Link to="/login" className="hover:text-foreground transition-colors">
              Área de Membros
            </Link>
            <a
              href="https://www.mudarcurso.com.br"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground transition-colors"
            >
              mudarcurso.com.br
            </a>
          </div>

          <p className="text-[11px] text-center sm:text-right">
            © {new Date().getFullYear()} MudarCurso. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  )
}
