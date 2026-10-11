import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Share, PlusSquare, Smartphone, CheckCircle2, Sparkles, X } from 'lucide-react'

interface PwaInstallModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isIos: boolean
  onNativeInstall?: () => void
  canNativeInstall?: boolean
}

export const PwaInstallModal: React.FC<PwaInstallModalProps> = ({
  open,
  onOpenChange,
  isIos,
  onNativeInstall,
  canNativeInstall = false,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-gradient-to-b from-[#18112e] to-[#0f0a1c] border-purple-500/30 text-white shadow-2xl p-6 rounded-2xl">
        <DialogHeader className="text-left space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-600/30 border border-purple-400/40 shrink-0">
              <Smartphone className="w-6 h-6 text-white" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold bg-gradient-to-r from-purple-200 via-white to-purple-300 bg-clip-text text-transparent">
                Instalar Comunidade MudarCurso
              </DialogTitle>
              <p className="text-xs text-purple-300/80 mt-0.5">
                Acesse como aplicativo na tela inicial do seu celular
              </p>
            </div>
          </div>
          <DialogDescription className="text-sm text-purple-200/70 pt-1">
            Tenha acesso rápido aos seus cursos, aulas, missões da comunidade e materiais de estudo
            com experiência de app nativo.
          </DialogDescription>
        </DialogHeader>

        {isIos ? (
          /* Instruções passo a passo exclusivas para iOS / Safari */
          <div className="my-4 space-y-3 bg-purple-950/40 p-4 rounded-xl border border-purple-500/20">
            <div className="text-xs font-semibold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              Passo a passo no iPhone / iPad:
            </div>

            <ol className="space-y-3 text-sm text-purple-100/90">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-600/40 text-xs font-bold text-purple-200 border border-purple-500/30">
                  1
                </span>
                <span className="leading-snug">
                  Toque no botão{' '}
                  <strong className="text-white inline-flex items-center gap-1 bg-white/10 px-1.5 py-0.5 rounded text-xs">
                    <Share className="w-3.5 h-3.5 text-purple-300 inline" /> Compartilhar
                  </strong>{' '}
                  na barra inferior do Safari.
                </span>
              </li>

              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-600/40 text-xs font-bold text-purple-200 border border-purple-500/30">
                  2
                </span>
                <span className="leading-snug">
                  Role a lista para baixo e toque em{' '}
                  <strong className="text-white inline-flex items-center gap-1 bg-white/10 px-1.5 py-0.5 rounded text-xs">
                    <PlusSquare className="w-3.5 h-3.5 text-purple-300 inline" /> Adicionar à Tela
                    de Início
                  </strong>
                  .
                </span>
              </li>

              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-600/40 text-xs font-bold text-purple-200 border border-purple-500/30">
                  3
                </span>
                <span className="leading-snug">
                  No canto superior direito, confirme tocando em{' '}
                  <strong className="text-white font-semibold">"Adicionar"</strong>. Pronto!
                </span>
              </li>
            </ol>

            <div className="pt-2 border-t border-purple-500/20 text-xs text-purple-300/80 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>O ícone oficial da Comunidade aparecerá na sua tela inicial.</span>
            </div>
          </div>
        ) : (
          /* Instruções / Ação para Android & Navegadores Desktop */
          <div className="my-4 space-y-4 bg-purple-950/40 p-4 rounded-xl border border-purple-500/20">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-purple-800/50 text-purple-300">
                <Sparkles className="w-5 h-5 text-purple-300" />
              </div>
              <div className="text-sm">
                <p className="font-semibold text-white">Vantagens do App Instalado:</p>
                <ul className="list-disc list-inside text-xs text-purple-200/80 mt-1 space-y-0.5">
                  <li>Carregamento ultrarrápido com app shell pré-carregado</li>
                  <li>Tela cheia sem barras do navegador</li>
                  <li>Acesso direto da sua gaveta de aplicativos</li>
                </ul>
              </div>
            </div>

            {canNativeInstall && onNativeInstall && (
              <Button
                onClick={() => {
                  onNativeInstall()
                  onOpenChange(false)
                }}
                className="w-full bg-gradient-to-r from-purple-600 hover:from-purple-500 to-indigo-600 hover:to-indigo-500 text-white font-semibold py-2.5 rounded-xl shadow-lg shadow-purple-600/30 transition-all"
              >
                📲 Instalar Agora no Dispositivo
              </Button>
            )}

            {!canNativeInstall && (
              <div className="text-xs text-purple-300/80 bg-purple-900/30 p-2.5 rounded-lg border border-purple-500/20">
                Dica: Você também pode tocar no menu de três pontinhos{' '}
                <strong className="text-white">(⋮)</strong> do navegador e selecionar{' '}
                <strong>"Instalar aplicativo"</strong> ou{' '}
                <strong>"Adicionar à tela inicial"</strong>.
              </div>
            )}
          </div>
        )}

        <DialogFooter className="flex sm:justify-between items-center gap-2 pt-2">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-xs text-purple-300 hover:text-white hover:bg-purple-900/40 rounded-lg"
          >
            <X className="w-3.5 h-3.5 mr-1" />
            Entendi, fechar
          </Button>

          {isIos && (
            <Button
              onClick={() => onOpenChange(false)}
              className="bg-purple-600 hover:bg-purple-500 text-white text-xs px-4 py-2 rounded-lg shadow-md shadow-purple-900/40"
            >
              Concluído
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
