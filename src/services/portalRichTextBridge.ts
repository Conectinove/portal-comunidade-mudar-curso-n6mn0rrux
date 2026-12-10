// Reexporta os tipos/consts do editor de rich text para que o serviço e a
// view pública importem de um único lugar (evita ciclo editor → service).
export type {
  RichMark,
  RichLink,
  RichInlineImage,
  RichBlock,
  RichDoc,
} from '@/components/portais/PortalRichTextEditor'
export {
  emptyRichDoc,
  newParagraph,
  richDocToPlainText,
  plainTextToRichDoc,
  isValidRichDoc,
} from '@/components/portais/PortalRichTextEditor'
