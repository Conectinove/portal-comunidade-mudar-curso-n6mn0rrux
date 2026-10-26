import React, { useEffect, useRef, useState, useCallback } from 'react'
import {
  Copy,
  Check,
  Download,
  Share2,
  MessageCircle,
  ExternalLink,
  Sparkles,
  QrCode as QrCodeIcon,
  Video,
  Plus,
  Trash2,
  Edit2,
  Star,
  RefreshCw,
  Send,
  Eye,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Surface } from '@/components/community/CommunityUI'
import {
  sendSerproWhatsAppBroadcast,
  listVideoTestimonials,
  createVideoTestimonial,
  updateVideoTestimonial,
  deleteVideoTestimonial,
} from '@/services/community'
import type { VideoTestimonialRecord } from '@/types/community'
import { cn } from '@/lib/utils'

const PRODUCTION_SERPRO_URL = 'https://portal-comunidade-mudar-curso-93990.goskip.app/curso/serpro'
const OWNER_PHONE = '+5569992680811'

interface PromoCopy {
  id: string
  title: string
  category: string
  description: string
  text: string
}

const PROMO_COPIES: PromoCopy[] = [
  {
    id: 'story-instagram',
    title: 'Story de Instagram (Curto + CTA)',
    category: 'Instagram Stories',
    description: 'Texto direto para figurinha de link no Instagram com emojis e gatilho de preço.',
    text: `🚀 ATENÇÃO CONCURSEIROS DE TI! 💻🏛️

Saiu a preparação intensiva oficial do SERPRÓ com o método Planner 360!

✨ Aulas ao vivo e gravadas
📚 PDFs resumidos e mapas mentais
🎯 Simulados comentados
📜 Certificado oficial autenticado

💥 LOTE 1 COM PREÇO PROMOCIONAL:
De R$ 597,00 por apenas R$ 297,00! 😱

👉 Toque no link do sticker e garanta sua vaga:
${PRODUCTION_SERPRO_URL}`,
  },
  {
    id: 'post-feed',
    title: 'Legenda para Post no Feed (Instagram/LinkedIn)',
    category: 'Feed / Redes',
    description: 'Legenda completa com proposta de valor, grade e diferenciais da MudarCurso.',
    text: `🎓 SERPRÓ: Tecnologia, Métodos & Carreira Pública na MudarCurso! 🚀

Estabilidade financeira, trabalho remoto e remuneração atrativa no maior órgão de tecnologia pública federal do Brasil. 🇧🇷✨

A Comunidade MudarCurso abriu oficialmente as matrículas da Turma 1 com a metodologia Planner 360!

O que você terá acesso imediato:
✅ 4 Aulas imersivas (Nuvem, Segurança, Banco de Dados e Mentoria)
✅ Sala de aula ao vivo com cronômetro do professor e tira-dúvidas
✅ Materiais de apoio mastigados e mapas mentais em PDF
✅ Simulados no padrão da banca com ranking de acertos
✅ Certificado oficial autenticado para prova de títulos
✅ Acompanhamento no WhatsApp pela Donna Simpática (+55 69 99268-0811)

🔥 CONDIÇÃO ESPECIAL DO LOTE 1:
De R$ 597,00 por APENAS R$ 297,00 (à vista no Pix com liberação imediata ou em até 12x no cartão via Asaas).

🔒 Garantia incondicional de 7 dias!

🔗 Acesse agora e reserve sua vaga antes da virada de lote:
${PRODUCTION_SERPRO_URL}

#concursos #ti #serpro #concursopublico #tecnologia #planner360 #mudarcurso`,
  },
  {
    id: 'whatsapp-grupos',
    title: 'Mensagem para Grupos de Concurseiros no WhatsApp',
    category: 'WhatsApp Grupos',
    description: 'Tom colaborativo e direto para grupos de estudo e concurseiros de TI.',
    text: `Fala, pessoal! Tudo bem por aqui? 📚⚡

Passando pra avisar quem tá de olho no concurso do *SERPRÓ*: a Comunidade MudarCurso acabou de liberar o intensivo *SERPRÓ — Tecnologia, Métodos & Carreira Pública* com o método *Planner 360*! 💻🎯

Achei muito completo porque inclui:
🔹 Aulas ao vivo e gravadas (foco total nas provas recentes)
🔹 PDFs resumidos direto ao ponto (sem enrolação teórica)
🔹 Simulados com ranking e resolução comentada
🔹 Certificado oficial autenticado com validação digital pública
🔹 Sala de estudos e suporte com a Donna Simpática

E o melhor: o *Lote 1* de lançamento tá saindo de R$ 597 por apenas *R$ 297,00* (são só 50 vagas promocionais).

Dá uma olhada na página oficial antes de virar o lote:
👉 ${PRODUCTION_SERPRO_URL}

Bons estudos e rumo à posse! 🚀👏`,
  },
  {
    id: 'whatsapp-status',
    title: 'Mensagem para Status / WhatsApp Pessoal',
    category: 'WhatsApp Status',
    description: 'Formato dinâmico e amigável para postar no status do WhatsApp ou direct pessoal.',
    text: `Estudando pra TI e concursos públicos? 🎯💻

O preparatório oficial do *SERPRÓ* na MudarCurso tá no ar com o Lote 1 por apenas *R$ 297,00* (de R$ 597)!

Aulas completas, resumos em PDF, simulados e certificado autenticado. 🏆

Confira aqui: ${PRODUCTION_SERPRO_URL}
Me chama no zap se quiser trocar ideia sobre os estudos! 💬`,
  },
]

export function AdminDivulgacaoKitTab() {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [activeSubTab, setActiveSubTab] = useState<'textos' | 'qrcode' | 'whatsapp' | 'videos'>(
    'textos',
  )
  const [qrSize, setQrSize] = useState<number>(240)
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // Envio WhatsApp Donna
  const [selectedCopyForWa, setSelectedCopyForWa] = useState<string>(PROMO_COPIES[0].text)
  const [customWaText, setCustomWaText] = useState<string>('')
  const [sendingWa, setSendingWa] = useState(false)
  const [lastWaResponse, setLastWaResponse] = useState<any>(null)

  // CRUD Depoimentos em Vídeo
  const [testimonials, setTestimonials] = useState<VideoTestimonialRecord[]>([])
  const [loadingTestimonials, setLoadingTestimonials] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<VideoTestimonialRecord | null>(null)
  const [savingItem, setSavingItem] = useState(false)
  const [formNome, setFormNome] = useState('')
  const [formTrilha, setFormTrilha] = useState('SERPRÓ — Tecnologia & TI Pública')
  const [formVideoUrl, setFormVideoUrl] = useState('')
  const [formDepoimento, setFormDepoimento] = useState('')
  const [formEstrelas, setFormEstrelas] = useState(5)
  const [formDestaque, setFormDestaque] = useState(false)
  const [formPublicado, setFormPublicado] = useState(true)
  const [formOrdem, setFormOrdem] = useState(1)

  const handleCopyText = async (text: string, id: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const input = document.createElement('textarea')
        input.value = text
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
      }
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 3000)
      toast.success('Texto copiado para a área de transferência!')
    } catch {
      toast.error('Não foi possível copiar.')
    }
  }

  // Desenhar QR Code no canvas usando a API nativa ou fallback SVG gerado via API QR Server
  useEffect(() => {
    const canvas = qrCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Carregar imagem gerada do QR code de alta resolução
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${qrSize}x${qrSize}&data=${encodeURIComponent(
      PRODUCTION_SERPRO_URL,
    )}&margin=10&color=58-12-163&bgcolor=255-255-255`
    img.src = qrUrl
    img.onload = () => {
      canvas.width = qrSize
      canvas.height = qrSize
      ctx.clearRect(0, 0, qrSize, qrSize)
      ctx.drawImage(img, 0, 0, qrSize, qrSize)
    }
  }, [qrSize])

  const handleDownloadQrCode = () => {
    const canvas = qrCanvasRef.current
    if (!canvas) {
      toast.error('Canvas do QR Code não encontrado.')
      return
    }
    try {
      const dataUrl = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `qrcode-curso-serpro-mudarcurso-${qrSize}x${qrSize}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      toast.success('Download do QR Code PNG iniciado!')
    } catch (err) {
      toast.error('Falha ao baixar QR Code.')
    }
  }

  const handleSendDonnaWhatsApp = async () => {
    const messageToSend = customWaText.trim() || selectedCopyForWa
    setSendingWa(true)
    setLastWaResponse(null)
    try {
      const resp = await sendSerproWhatsAppBroadcast(messageToSend)
      setLastWaResponse(resp)
      if (resp.success) {
        toast.success(`WhatsApp enviado com sucesso para ${resp.recipient || OWNER_PHONE}!`)
      } else {
        toast.error('O servidor retornou falha no envio do WhatsApp.')
      }
    } catch (err: any) {
      toast.error(err?.message || 'Falha ao contatar endpoint do WhatsApp.')
      setLastWaResponse({ success: false, error: String(err) })
    } finally {
      setSendingWa(false)
    }
  }

  // Carregar depoimentos
  const loadTestimonials = useCallback(async () => {
    setLoadingTestimonials(true)
    try {
      const list = await listVideoTestimonials(false)
      setTestimonials(list)
    } catch (err) {
      console.warn('Aviso: falha ao listar depoimentos em vídeo:', err)
    } finally {
      setLoadingTestimonials(false)
    }
  }, [])

  useEffect(() => {
    void loadTestimonials()
  }, [loadTestimonials])

  const openCreateModal = () => {
    setEditingItem(null)
    setFormNome('')
    setFormTrilha('SERPRÓ — Tecnologia & TI Pública')
    setFormVideoUrl('')
    setFormDepoimento('')
    setFormEstrelas(5)
    setFormDestaque(false)
    setFormPublicado(true)
    setFormOrdem(testimonials.length + 1)
    setModalOpen(true)
  }

  const openEditModal = (item: VideoTestimonialRecord) => {
    setEditingItem(item)
    setFormNome(item.nome_aluno)
    setFormTrilha(item.curso_trilha)
    setFormVideoUrl(item.video_url || '')
    setFormDepoimento(item.depoimento_texto || '')
    setFormEstrelas(item.nota_estrelas || 5)
    setFormDestaque(item.destaque || false)
    setFormPublicado(item.publicado ?? true)
    setFormOrdem(item.ordem || 1)
    setModalOpen(true)
  }

  const handleSaveTestimonial = async () => {
    if (!formNome.trim()) {
      toast.error('Informe o nome do aluno.')
      return
    }
    if (!formTrilha.trim()) {
      toast.error('Informe o curso ou trilha.')
      return
    }

    setSavingItem(true)
    try {
      const payload: Partial<VideoTestimonialRecord> = {
        nome_aluno: formNome.trim(),
        curso_trilha: formTrilha.trim(),
        video_url: formVideoUrl.trim() || undefined,
        depoimento_texto: formDepoimento.trim() || undefined,
        nota_estrelas: Number(formEstrelas) || 5,
        destaque: Boolean(formDestaque),
        publicado: Boolean(formPublicado),
        ordem: Number(formOrdem) || 1,
      }

      if (editingItem) {
        await updateVideoTestimonial(editingItem.id, payload)
        toast.success('Depoimento em vídeo atualizado com sucesso!')
      } else {
        await createVideoTestimonial(payload)
        toast.success('Novo depoimento em vídeo cadastrado!')
      }
      setModalOpen(false)
      void loadTestimonials()
    } catch (err: any) {
      toast.error(err?.message || 'Falha ao salvar depoimento.')
    } finally {
      setSavingItem(false)
    }
  }

  const handleDeleteTestimonial = async (id: string, nome: string) => {
    if (!confirm(`Tem certeza que deseja excluir o depoimento de "${nome}"?`)) return
    try {
      await deleteVideoTestimonial(id)
      toast.success('Depoimento excluído com sucesso.')
      void loadTestimonials()
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível excluir o depoimento.')
    }
  }

  const handleTogglePublish = async (item: VideoTestimonialRecord) => {
    try {
      await updateVideoTestimonial(item.id, { publicado: !item.publicado })
      toast.success(item.publicado ? 'Depoimento despublicado.' : 'Depoimento publicado!')
      void loadTestimonials()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao alterar visibilidade.')
    }
  }

  const handleToggleDestaque = async (item: VideoTestimonialRecord) => {
    try {
      await updateVideoTestimonial(item.id, { destaque: !item.destaque })
      toast.success(item.destaque ? 'Destaque removido.' : 'Marcado como destaque!')
      void loadTestimonials()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao alterar destaque.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Banner de Cabeçalho do Kit */}
      <Surface className="p-6 md:p-8 bg-gradient-to-r from-violet-900 via-indigo-900 to-pink-900 text-white rounded-3xl shadow-xl relative overflow-hidden space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur border border-white/20 text-pink-300 text-xs font-black uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5 text-pink-400" />
              Kit Oficial de Divulgação SERPRÓ
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              Impulsionar Divulgação do SERPRÓ (Lote 1 · R$ 297)
            </h2>
            <p className="text-xs md:text-sm text-violet-200 max-w-2xl leading-relaxed">
              Disponibilize materiais prontos de alto impacto para postar em stories, grupos de
              concurseiros e WhatsApp, gere QR Codes em alta resolução e gerencie depoimentos reais
              em vídeo.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <a
              href={PRODUCTION_SERPRO_URL}
              target="_blank"
              rel="noreferrer"
              className="gradient-button text-xs font-black py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 shadow-md"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Abrir /curso/serpro
            </a>
          </div>
        </div>

        <div className="pt-2 border-t border-white/15 flex flex-wrap items-center gap-4 text-xs text-violet-200">
          <span>
            Link Canônico: <strong className="text-white font-mono">{PRODUCTION_SERPRO_URL}</strong>
          </span>
          <span>•</span>
          <span>
            Preço Promocional: <strong className="text-pink-300">R$ 297,00 (de R$ 597)</strong>
          </span>
          <span>•</span>
          <span>
            WhatsApp do Dono: <strong className="text-white font-mono">{OWNER_PHONE}</strong>
          </span>
        </div>
      </Surface>

      {/* Navegação Interna da Aba */}
      <Tabs
        value={activeSubTab}
        onValueChange={(v) => setActiveSubTab(v as any)}
        className="space-y-4"
      >
        <TabsList className="grid grid-cols-2 md:grid-cols-4 h-auto p-1.5 rounded-2xl bg-violet-100/60 dark:bg-violet-950/40">
          <TabsTrigger value="textos" className="rounded-xl font-black text-xs py-2.5 gap-1.5">
            <Copy className="h-4 w-4" />
            Textos para Copiar
          </TabsTrigger>
          <TabsTrigger value="qrcode" className="rounded-xl font-black text-xs py-2.5 gap-1.5">
            <QrCodeIcon className="h-4 w-4" />
            QR Code do Curso
          </TabsTrigger>
          <TabsTrigger value="whatsapp" className="rounded-xl font-black text-xs py-2.5 gap-1.5">
            <MessageCircle className="h-4 w-4" />
            WhatsApp da Donna
          </TabsTrigger>
          <TabsTrigger value="videos" className="rounded-xl font-black text-xs py-2.5 gap-1.5">
            <Video className="h-4 w-4" />
            Depoimentos em Vídeo ({testimonials.length})
          </TabsTrigger>
        </TabsList>

        {/* 1. TEXTOS PRONTOS PARA COPIAR */}
        <TabsContent value="textos" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PROMO_COPIES.map((item) => {
              const isCopied = copiedId === item.id
              return (
                <Surface
                  key={item.id}
                  className="p-5 rounded-3xl border space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white text-[10px] font-black uppercase">
                        {item.category}
                      </Badge>
                      <Button
                        size="sm"
                        onClick={() => void handleCopyText(item.text, item.id)}
                        className={cn(
                          'rounded-xl text-xs font-black h-8 px-3 transition-all',
                          isCopied
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'gradient-button',
                        )}
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 mr-1" /> Copiado!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 mr-1" /> Copiar Texto
                          </>
                        )}
                      </Button>
                    </div>

                    <h3 className="text-base font-black text-foreground">{item.title}</h3>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>

                  <div className="relative mt-2">
                    <Textarea
                      readOnly
                      value={item.text}
                      rows={9}
                      className="rounded-2xl text-xs font-sans bg-muted/30 resize-none leading-relaxed border-violet-100 dark:border-violet-900"
                    />
                  </div>

                  <div className="pt-2 border-t flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{item.text.length} caracteres</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCopyForWa(item.text)
                        setActiveSubTab('whatsapp')
                      }}
                      className="text-violet-600 dark:text-violet-400 font-bold hover:underline inline-flex items-center gap-1"
                    >
                      Usar no WhatsApp da Donna <Send className="h-3 w-3" />
                    </button>
                  </div>
                </Surface>
              )
            })}
          </div>
        </TabsContent>

        {/* 2. QR CODE DO CURSO */}
        <TabsContent value="qrcode" className="space-y-4">
          <Surface className="p-6 md:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h3 className="text-lg font-black flex items-center gap-2">
                  <QrCodeIcon className="h-5 w-5 text-violet-600" />
                  Gerador de QR Code — Página /curso/serpro
                </h3>
                <p className="text-xs text-muted-foreground">
                  Gere e baixe a imagem em PNG com a paleta oficial Planner 360 para incluir em
                  banners, apostilas, stories e materiais impressos.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground">Tamanho:</span>
                <select
                  value={qrSize}
                  onChange={(e) => setQrSize(Number(e.target.value))}
                  className="rounded-xl border border-violet-200 bg-background px-3 py-1.5 text-xs font-bold text-foreground"
                >
                  <option value={200}>200x200 px (Pequeno)</option>
                  <option value={300}>300x300 px (Médio / Story)</option>
                  <option value={500}>500x500 px (Alta Resolução)</option>
                  <option value={800}>800x800 px (Impressão)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-5 flex flex-col items-center justify-center p-6 rounded-3xl bg-gradient-to-tr from-violet-100/50 via-purple-50/40 to-pink-50/50 dark:from-violet-950/20 dark:to-pink-950/20 border border-violet-200 dark:border-violet-800 space-y-4">
                <div className="bg-white p-4 rounded-3xl shadow-xl border-2 border-violet-300">
                  <canvas ref={qrCanvasRef} className="max-w-full rounded-2xl" />
                </div>

                <div className="text-center space-y-1">
                  <span className="text-xs font-black text-foreground block">
                    Aponta diretamente para:
                  </span>
                  <span className="text-[11px] font-mono text-muted-foreground break-all block max-w-xs">
                    {PRODUCTION_SERPRO_URL}
                  </span>
                </div>

                <Button
                  onClick={handleDownloadQrCode}
                  className="gradient-button rounded-2xl text-xs font-black py-2.5 px-6 shadow-md flex items-center gap-2"
                >
                  <Download className="h-4 w-4" /> Baixar Imagem em PNG ({qrSize}x{qrSize})
                </Button>
              </div>

              <div className="md:col-span-7 space-y-4">
                <div className="rounded-2xl border p-4 space-y-2 bg-muted/20 text-xs">
                  <strong className="font-bold text-foreground flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-pink-500" /> Como usar nos Stories e Grupos:
                  </strong>
                  <ul className="space-y-1.5 text-muted-foreground list-disc list-inside leading-relaxed">
                    <li>
                      <strong>Stories do Instagram:</strong> Salve o PNG e utilize como imagem ou
                      adesivo no fundo do story com o texto copiado da aba de textos.
                    </li>
                    <li>
                      <strong>Grupos de Concurseiros:</strong> Envie o QR Code acompanhado da
                      mensagem curta para que quem usa o WhatsApp Web ou dois aparelhos possa
                      escanear na hora.
                    </li>
                    <li>
                      <strong>Apostilas e PDFs:</strong> Insira na contracapa ou rodapés de
                      simulados gratuitos para atrair visitantes para o curso completo.
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-violet-100 bg-card p-4 space-y-2">
                  <span className="text-xs font-bold text-muted-foreground block">
                    Link de Produção Direto:
                  </span>
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value={PRODUCTION_SERPRO_URL}
                      className="font-mono text-xs rounded-xl bg-background"
                    />
                    <Button
                      size="sm"
                      onClick={() => void handleCopyText(PRODUCTION_SERPRO_URL, 'direct-link')}
                      className="gradient-button shrink-0 rounded-xl text-xs font-bold"
                    >
                      <Copy className="h-3.5 w-3.5 mr-1" /> Copiar Link
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Surface>
        </TabsContent>

        {/* 3. DISPARO WHATSAPP DA DONNA SIMPÁTICA */}
        <TabsContent value="whatsapp" className="space-y-4">
          <Surface className="p-6 md:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h3 className="text-lg font-black flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-emerald-500" />
                  Disparo de WhatsApp Oficial — Donna Simpática (WATI)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Reutiliza a integração do endpoint{' '}
                  <code className="font-mono font-bold">
                    /backend/v1/whatsapp/broadcast-serpro
                  </code>{' '}
                  para enviar o texto oficial de divulgação diretamente para o proprietário Ronaldo
                  (<strong>{OWNER_PHONE}</strong>).
                </p>
              </div>

              <Badge className="bg-emerald-600 text-white font-black text-xs uppercase px-3 py-1 self-start sm:self-auto">
                Destino: {OWNER_PHONE}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    Escolher texto modelo ou personalizar:
                  </label>
                  <select
                    value={selectedCopyForWa}
                    onChange={(e) => {
                      setSelectedCopyForWa(e.target.value)
                      setCustomWaText(e.target.value)
                    }}
                    className="w-full rounded-2xl border border-violet-200 bg-background px-3 py-2 text-xs font-bold text-foreground"
                  >
                    {PROMO_COPIES.map((c) => (
                      <option key={c.id} value={c.text}>
                        {c.title} ({c.category})
                      </option>
                    ))}
                    <option value="">Personalizado (escrever abaixo)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    Mensagem que será enviada pelo WhatsApp:
                  </label>
                  <Textarea
                    value={customWaText || selectedCopyForWa}
                    onChange={(e) => setCustomWaText(e.target.value)}
                    rows={11}
                    className="rounded-2xl text-xs font-sans leading-relaxed border-violet-200 dark:border-violet-800"
                    placeholder="Digite a mensagem personalizada..."
                  />
                  <small className="text-[11px] text-muted-foreground block">
                    Se deixar em branco, o backend utiliza a mensagem padrão de lançamento do curso
                    SERPRÓ.
                  </small>
                </div>

                <div className="pt-2">
                  <Button
                    onClick={handleSendDonnaWhatsApp}
                    disabled={sendingWa}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-sm font-black py-3 px-6 shadow-lg flex items-center gap-2"
                  >
                    {sendingWa ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Disparando via WATI...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Enviar pelo WhatsApp da Donna Simpática
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="md:col-span-5 space-y-4">
                <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20 p-5 space-y-3">
                  <strong className="text-xs font-extrabold text-emerald-900 dark:text-emerald-300 block">
                    Detalhes do Disparo via API WATI:
                  </strong>
                  <ul className="text-xs text-muted-foreground space-y-1.5 leading-relaxed">
                    <li>
                      <strong>Perfil do Remetente:</strong> Donna Simpática (MudarCurso)
                    </li>
                    <li>
                      <strong>Número Destino:</strong> {OWNER_PHONE}
                    </li>
                    <li>
                      <strong>Autenticação:</strong> Bearer Token configurado no servidor (variáveis
                      de ambiente WATI).
                    </li>
                    <li>
                      <strong>Garantia de Entrega:</strong> Mensagem de sessão prioritária para
                      validação instantânea do proprietário.
                    </li>
                  </ul>
                </div>

                {lastWaResponse && (
                  <Surface className="p-4 rounded-2xl border text-xs space-y-2">
                    <strong className="font-bold flex items-center gap-1.5 text-foreground">
                      {lastWaResponse.success ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Resposta da API
                          WATI: Sucesso
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-4 w-4 text-rose-600" /> Falha no envio WATI
                        </>
                      )}
                    </strong>
                    <pre className="p-2.5 rounded-xl bg-muted/40 font-mono text-[10px] overflow-x-auto max-h-40">
                      {JSON.stringify(lastWaResponse, null, 2)}
                    </pre>
                  </Surface>
                )}
              </div>
            </div>
          </Surface>
        </TabsContent>

        {/* 4. CRUD DE DEPOIMENTOS EM VÍDEO */}
        <TabsContent value="videos" className="space-y-4">
          <Surface className="p-6 md:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h3 className="text-lg font-black flex items-center gap-2">
                  <Video className="h-5 w-5 text-pink-500" />
                  Gerenciamento de Depoimentos em Vídeo
                </h3>
                <p className="text-xs text-muted-foreground">
                  Cadastre, edite, publique e reordene vídeos de alunos reais da Turma 1. Eles são
                  exibidos na página pública de vendas /curso/serpro em tempo real.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void loadTestimonials()}
                  disabled={loadingTestimonials}
                  className="rounded-full text-xs font-bold"
                >
                  <RefreshCw
                    className={cn('h-3.5 w-3.5 mr-1.5', loadingTestimonials && 'animate-spin')}
                  />
                  Atualizar
                </Button>
                <Button
                  onClick={openCreateModal}
                  size="sm"
                  className="gradient-button rounded-full text-xs font-black shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Novo Depoimento em Vídeo
                </Button>
              </div>
            </div>

            {loadingTestimonials ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto text-violet-600 mb-2" />
                Carregando depoimentos em vídeo cadastrados…
              </div>
            ) : testimonials.length === 0 ? (
              <div className="p-10 rounded-3xl border border-dashed text-center space-y-3">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-pink-100 text-pink-600 dark:bg-pink-950/40 dark:text-pink-300">
                  <Video className="h-6 w-6" />
                </div>
                <h4 className="text-base font-black">Nenhum depoimento em vídeo cadastrado</h4>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Enquanto não houver vídeos publicados, a página /curso/serpro exibe um estado
                  vazio elegante avisando que os primeiros alunos estão concluindo.
                </p>
                <Button
                  onClick={openCreateModal}
                  className="gradient-button rounded-xl text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Cadastrar Primeiro Depoimento
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {testimonials.map((item) => (
                  <Surface
                    key={item.id}
                    className={cn(
                      'p-4 rounded-3xl border space-y-3 relative flex flex-col justify-between transition-all',
                      item.destaque && 'ring-2 ring-pink-500/60 shadow-md',
                    )}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge
                            variant={item.publicado ? 'default' : 'secondary'}
                            className="text-[10px] font-black uppercase"
                          >
                            {item.publicado ? 'Publicado' : 'Rascunho'}
                          </Badge>
                          {item.destaque && (
                            <Badge className="bg-pink-600 text-white text-[10px] font-black uppercase">
                              ★ Destaque
                            </Badge>
                          )}
                          <span className="text-[10px] font-bold text-muted-foreground">
                            Ordem: #{item.ordem ?? 1}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-amber-500">
                          {Array.from({ length: item.nota_estrelas || 5 }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                          ))}
                        </div>
                      </div>

                      {/* Embed Preview ou link */}
                      {item.video_url ? (
                        <div className="relative aspect-video rounded-2xl overflow-hidden bg-black/10 border">
                          {item.video_url.includes('youtube.com') ||
                          item.video_url.includes('youtu.be') ? (
                            <iframe
                              src={
                                item.video_url.includes('watch?v=')
                                  ? item.video_url.replace('watch?v=', 'embed/')
                                  : item.video_url.replace('youtu.be/', 'youtube.com/embed/')
                              }
                              title={item.nome_aluno}
                              className="w-full h-full"
                              allowFullScreen
                            />
                          ) : item.video_url.includes('vimeo.com') ? (
                            <iframe
                              src={item.video_url.replace('vimeo.com/', 'player.vimeo.com/video/')}
                              title={item.nome_aluno}
                              className="w-full h-full"
                              allowFullScreen
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground p-3 text-center">
                              Vídeo Link: {item.video_url}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="h-28 rounded-2xl bg-muted/40 border flex items-center justify-center text-xs text-muted-foreground font-bold">
                          Vídeo sem URL direta
                        </div>
                      )}

                      <div>
                        <strong className="block text-sm font-black text-foreground">
                          {item.nome_aluno}
                        </strong>
                        <span className="text-[11px] text-muted-foreground font-bold block">
                          {item.curso_trilha}
                        </span>
                      </div>

                      {item.depoimento_texto && (
                        <p className="text-xs text-muted-foreground line-clamp-3 italic">
                          &ldquo;{item.depoimento_texto}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t flex items-center justify-between gap-1 text-xs">
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleTogglePublish(item)}
                          className="h-8 px-2 text-xs font-bold"
                          title={item.publicado ? 'Despublicar' : 'Publicar'}
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          {item.publicado ? 'Ocultar' : 'Publicar'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleToggleDestaque(item)}
                          className={cn(
                            'h-8 px-2 text-xs font-bold',
                            item.destaque && 'text-pink-600',
                          )}
                          title="Alternar Destaque"
                        >
                          ★ Destaque
                        </Button>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditModal(item)}
                          className="h-8 w-8 p-0 rounded-lg"
                        >
                          <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleDeleteTestimonial(item.id, item.nome_aluno)}
                          className="h-8 w-8 p-0 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </Surface>
                ))}
              </div>
            )}
          </Surface>
        </TabsContent>
      </Tabs>

      {/* Modal de Criação / Edição de Depoimento em Vídeo */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="rounded-3xl border-violet-100 sm:max-w-lg dark:border-violet-900">
          <DialogHeader>
            <DialogTitle className="text-lg font-black">
              {editingItem ? 'Editar Depoimento em Vídeo' : 'Novo Depoimento em Vídeo'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Cadastre o depoimento em vídeo do aluno para a página /curso/serpro.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div>
              <label className="font-bold text-foreground block mb-1">Nome do Aluno *</label>
              <Input
                value={formNome}
                onChange={(e) => setFormNome(e.target.value)}
                placeholder="Ex.: Carlos Eduardo de Morais"
                className="rounded-xl text-xs h-9"
                required
              />
            </div>

            <div>
              <label className="font-bold text-foreground block mb-1">
                Curso / Trilha / Cargo *
              </label>
              <Input
                value={formTrilha}
                onChange={(e) => setFormTrilha(e.target.value)}
                placeholder="Ex.: SERPRÓ — Tecnologia & TI Pública"
                className="rounded-xl text-xs h-9"
                required
              />
            </div>

            <div>
              <label className="font-bold text-foreground block mb-1">
                URL do Vídeo (YouTube embed ou Vimeo)
              </label>
              <Input
                value={formVideoUrl}
                onChange={(e) => setFormVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/..."
                className="rounded-xl text-xs h-9"
              />
              <span className="text-[10px] text-muted-foreground mt-0.5 block">
                Links do YouTube ou Vimeo são convertidos automaticamente para player responsivo.
              </span>
            </div>

            <div>
              <label className="font-bold text-foreground block mb-1">
                Resumo / Depoimento em Texto (opcional)
              </label>
              <Textarea
                value={formDepoimento}
                onChange={(e) => setFormDepoimento(e.target.value)}
                placeholder="Destaque uma frase marcante do depoimento do aluno..."
                rows={3}
                className="rounded-xl text-xs resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-foreground block mb-1">
                  Nota em Estrelas (1 a 5)
                </label>
                <select
                  value={formEstrelas}
                  onChange={(e) => setFormEstrelas(Number(e.target.value))}
                  className="w-full h-9 rounded-xl border border-violet-200 bg-background px-3 text-xs font-bold"
                >
                  <option value={5}>5 Estrelas (Excelente)</option>
                  <option value={4}>4 Estrelas (Muito bom)</option>
                  <option value={3}>3 Estrelas (Bom)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-foreground block mb-1">Ordem de Exibição</label>
                <Input
                  type="number"
                  min={1}
                  max={99}
                  value={formOrdem}
                  onChange={(e) => setFormOrdem(Number(e.target.value))}
                  className="rounded-xl text-xs h-9"
                />
              </div>
            </div>

            <div className="pt-2 divide-y border-t space-y-2">
              <div className="flex items-center justify-between pt-2">
                <div>
                  <strong className="block text-xs font-bold text-foreground">
                    Marcar como Destaque
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    Aparece em primeiro lugar com moldura especial.
                  </span>
                </div>
                <Switch checked={formDestaque} onCheckedChange={setFormDestaque} />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <strong className="block text-xs font-bold text-foreground">
                    Publicar Imediatamente
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    Visível aos visitantes em /curso/serpro.
                  </span>
                </div>
                <Switch checked={formPublicado} onCheckedChange={setFormPublicado} />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              disabled={savingItem}
              onClick={handleSaveTestimonial}
              className="gradient-button rounded-xl text-xs font-black px-5 shadow-sm"
            >
              {savingItem ? 'Salvando…' : 'Salvar Depoimento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
