// Frente 4 — cliente do endpoint de resposta do instrutor a avaliações.
// Usa pb.send (fetch com path relativo falha 405 neste projeto).

import pb from '@/lib/pocketbase/client'

export interface ReviewReplyResult {
  success: boolean
  error?: string
  instructor_reply?: string
  instructor_reply_at?: string
}

export async function sendReviewReply(reviewId: string, reply: string): Promise<ReviewReplyResult> {
  try {
    const res = await pb.send('/backend/v1/reviews-reply', {
      method: 'POST',
      body: { review_id: reviewId, reply },
    })
    return {
      success: true,
      instructor_reply: res.instructor_reply || '',
      instructor_reply_at: res.instructor_reply_at || '',
    }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Falha ao enviar resposta.' }
  }
}

export async function clearReviewReply(reviewId: string): Promise<ReviewReplyResult> {
  try {
    const res = await pb.send('/backend/v1/reviews-reply', {
      method: 'POST',
      body: { review_id: reviewId, clear: true },
    })
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Falha ao remover resposta.' }
  }
}
