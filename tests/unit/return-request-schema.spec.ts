import { describe, it, expect } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '~/types/database.types'
import {
  createReturnRequestSchema,
  updateReturnTrackingSchema,
  adminReviewReturnRequestSchema,
  returnReasonTypeSchema,
  returnSolutionTypeSchema,
} from '../../shared/schemas/return-request'
import {
  ADMIN_REPLACEMENT_COURIER_OPTIONS,
  RETURN_COURIER_OPTIONS,
  RETURN_REASON_LABELS,
  RETURN_STATUS_MAP,
  isTerminalOrInactiveReturnStatus,
} from '../../shared/utils/return-request'
import {
  checkReturnWindowEligibility,
  rehydrateReturnProofUrls,
} from '../../server/utils/return-request'

describe('Return Request Schema Validation & Eligibility', () => {
  describe('createReturnRequestSchema', () => {
    it('berhasil memvalidasi payload retur lengkap yang valid', () => {
      const validPayload = {
        reason_type: 'defective',
        solution_type: 'refund',
        customer_notes: 'Layar perangkat berkedip dan mati total saat dinyalakan pertama kali.',
        proof_image_urls: ['https://example.com/proof1.jpg'],
        unboxing_video_url: 'https://drive.google.com/file/d/12345/view',
      }

      const result = createReturnRequestSchema.safeParse(validPayload)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.reason_type).toBe('defective')
        expect(result.data.solution_type).toBe('refund')
      }
    })

    it('gagal jika deskripsi kendala kurang dari 20 karakter', () => {
      const invalidPayload = {
        reason_type: 'wrong_item',
        solution_type: 'replacement',
        customer_notes: 'Barang salah', // hanya 12 karakter
        proof_image_urls: ['https://example.com/proof.jpg'],
      }

      const result = createReturnRequestSchema.safeParse(invalidPayload)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('minimal 20 karakter')
      }
    })

    it('gagal jika tidak melampirkan foto bukti sama sekali', () => {
      const invalidPayload = {
        reason_type: 'damaged_in_transit',
        solution_type: 'replacement',
        customer_notes: 'Boks penyok parah dan tombol volume terlepas dari bodi unit.',
        proof_image_urls: [],
      }

      const result = createReturnRequestSchema.safeParse(invalidPayload)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('Unggah minimal 1 foto')
      }
    })

    it('gagal jika melampirkan foto bukti lebih dari 3 lembar', () => {
      const invalidPayload = {
        reason_type: 'missing_accessories',
        solution_type: 'replacement',
        customer_notes: 'Kabel charger dan adaptor tidak ada dalam boks kemasan resmi.',
        proof_image_urls: [
          'https://example.com/1.jpg',
          'https://example.com/2.jpg',
          'https://example.com/3.jpg',
          'https://example.com/4.jpg',
        ],
      }

      const result = createReturnRequestSchema.safeParse(invalidPayload)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('Maksimal 3 foto')
      }
    })

    it('menolak pilihan alasan atau solusi yang tidak dikenal', () => {
      const invalidReason = returnReasonTypeSchema.safeParse('bored_with_product')
      expect(invalidReason.success).toBe(false)

      const invalidSolution = returnSolutionTypeSchema.safeParse('free_gift')
      expect(invalidSolution.success).toBe(false)
    })
  })

  describe('updateReturnTrackingSchema', () => {
    it('menerima kurir dan nomor resi yang valid', () => {
      const valid = {
        return_courier: 'JNE Express',
        return_tracking_number: 'JNE1234567890',
      }
      const result = updateReturnTrackingSchema.safeParse(valid)
      expect(result.success).toBe(true)
    })

    it('menolak nomor resi dengan panjang kurang dari 5 karakter atau karakter ilegal', () => {
      const tooShort = {
        return_courier: 'JNE',
        return_tracking_number: '123',
      }
      expect(updateReturnTrackingSchema.safeParse(tooShort).success).toBe(false)

      const invalidChars = {
        return_courier: 'JNE',
        return_tracking_number: 'RESI@#$*!',
      }
      expect(updateReturnTrackingSchema.safeParse(invalidChars).success).toBe(false)
    })
  })

  describe('adminReviewReturnRequestSchema', () => {
    it('memvalidasi keputusan admin dengan opsi restock default true', () => {
      const review = {
        status: 'completed',
        admin_notes: 'Unit telah diverifikasi dan dana telah dikembalikan via payment gateway.',
        restock_inventory: true,
      }
      const result = adminReviewReturnRequestSchema.safeParse(review)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.status).toBe('completed')
        expect(result.data.restock_inventory).toBe(true)
      }
    })

    it('menolak status keputusan ilegal', () => {
      const result = adminReviewReturnRequestSchema.safeParse({
        status: 'unknown_status',
      })
      expect(result.success).toBe(false)
    })

    it('mewajibkan alasan penolakan minimal 10 karakter saat status rejected', () => {
      const missingNotes = adminReviewReturnRequestSchema.safeParse({
        status: 'rejected',
        admin_notes: 'Ditolak',
      })
      expect(missingNotes.success).toBe(false)

      const validReject = adminReviewReturnRequestSchema.safeParse({
        status: 'rejected',
        admin_notes: 'Segel garansi sudah rusak dan unit pernah dibongkar mandiri.',
      })
      expect(validReject.success).toBe(true)
    })
  })

  describe('checkReturnWindowEligibility & Proof URL Rehydration', () => {
    it('menolak pesanan yang belum berstatus completed', () => {
      const result = checkReturnWindowEligibility({
        status: 'shipped',
        completed_at: null,
      })
      expect(result.isEligible).toBe(false)
      expect(result.reason).toContain('hanya dapat diproses untuk pesanan yang telah selesai')
    })

    it('mengizinkan pesanan completed yang masih dalam jendela 7 hari', () => {
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
      const result = checkReturnWindowEligibility({
        status: 'completed',
        completed_at: threeDaysAgo,
      })
      expect(result.isEligible).toBe(true)
      expect(result.remainingDays).toBe(4)
    })

    it('menolak pesanan completed yang telah melebihi jendela 7 hari', () => {
      const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
      const result = checkReturnWindowEligibility({
        status: 'completed',
        completed_at: eightDaysAgo,
      })
      expect(result.isEligible).toBe(false)
      expect(result.reason).toContain('Jendela jaminan retur 7 hari')
    })

    it('menjaga URL seed HTTPS non-storage dan menandatangani ulang URL return-proofs', async () => {
      const fakeClient = {
        storage: {
          from: () => ({
            getPublicUrl: (path: string) => ({
              data: {
                publicUrl: `https://demo.supabase.co/storage/v1/object/public/return-proofs/${path}`,
              },
            }),
            createSignedUrl: async (path: string) => ({
              data: {
                signedUrl: `https://demo.supabase.co/storage/v1/object/sign/return-proofs/${path}?token=fresh`,
              },
              error: null,
            }),
          }),
        },
      } as unknown as SupabaseClient<Database>

      const resolved = await rehydrateReturnProofUrls(fakeClient, [
        'https://demo.supabase.co/storage/v1/object/sign/return-proofs/user1/proof.jpg?token=expired',
        'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400',
        'https://demo.supabase.co/storage/v1/object/sign/return-proofs/user1/../secret.jpg',
      ])

      expect(resolved).toEqual([
        'https://demo.supabase.co/storage/v1/object/sign/return-proofs/user1/proof.jpg?token=fresh',
        'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400',
      ])
    })
  })

  describe('Labels and Metadata Dictionaries', () => {
    it('memiliki label Bahasa Indonesia resmi untuk seluruh alasan retur', () => {
      expect(RETURN_REASON_LABELS.defective).toBe('Cacat Pabrik / Kendala Fungsi')
      expect(RETURN_REASON_LABELS.damaged_in_transit).toBe('Barang Rusak Saat Pengiriman')
      expect(RETURN_REASON_LABELS.wrong_item).toBe('Produk Tidak Sesuai / Salah Kirim')
      expect(ADMIN_REPLACEMENT_COURIER_OPTIONS.length).toBeGreaterThanOrEqual(5)
      expect(RETURN_COURIER_OPTIONS.some((c) => c.value === 'other')).toBe(true)
      expect(isTerminalOrInactiveReturnStatus('rejected')).toBe(true)
      expect(isTerminalOrInactiveReturnStatus('cancelled')).toBe(true)
      expect(isTerminalOrInactiveReturnStatus('approved')).toBe(false)
    })

    it('memiliki metadata langkah alur untuk seluruh status retur', () => {
      expect(RETURN_STATUS_MAP.requested.step).toBe(1)
      expect(RETURN_STATUS_MAP.approved.step).toBe(2)
      expect(RETURN_STATUS_MAP.item_received.step).toBe(3)
      expect(RETURN_STATUS_MAP.completed.step).toBe(4)
      expect(RETURN_STATUS_MAP.rejected.tone).toBe('danger')
    })
  })
})
