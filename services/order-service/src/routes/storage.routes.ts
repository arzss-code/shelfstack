import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { config } from '../config.js'
import {
  scheduleAvatarCleanupJob,
  validateOwnedAvatarPath,
} from '../queues/avatar-cleanup.queue.js'

const avatarCleanupBodySchema = z.object({
  user_id: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]+$/, 'user_id tidak valid'),
  path: z.string().trim().min(3, 'path avatar wajib diisi').max(255),
  delay_ms: z.number().int().min(0).optional(),
})

export const storageRoutes: FastifyPluginAsync = async (app) => {
  const checkInternalAuth = (request: FastifyRequest, reply: FastifyReply): boolean => {
    const secret = config.INTERNAL_SERVICE_KEY || process.env.INTERNAL_SERVICE_KEY
    if (secret) {
      const headerSecret = request.headers['x-internal-secret']
      if (typeof headerSecret !== 'string' || headerSecret !== secret) {
        void reply.status(403).send({
          status: 'error',
          message: 'Akses ditolak. Header x-internal-secret tidak valid.',
          data: null,
          errors: null,
        })
        return false
      }
    }
    return true
  }

  app.post(
    '/api/v1/storage/avatar-cleanup',
    {
      schema: {
        body: avatarCleanupBodySchema,
      },
    },
    async (request, reply) => {
      if (!checkInternalAuth(request, reply)) return

      const body = request.body as z.infer<typeof avatarCleanupBodySchema>
      if (!validateOwnedAvatarPath(body.path, body.user_id)) {
        return reply.status(403).send({
          status: 'error',
          message: 'Path avatar tidak sesuai dengan kepemilikan user',
          data: null,
          errors: null,
        })
      }

      const correlationHeader =
        request.headers['x-correlation-id'] || request.headers['x-request-id']
      const correlationId = typeof correlationHeader === 'string' ? correlationHeader : undefined

      try {
        const scheduled = await scheduleAvatarCleanupJob({
          userId: body.user_id,
          path: body.path,
          delayMs: body.delay_ms,
          correlationId,
        })

        return reply.status(200).send({
          status: 'success',
          message: scheduled.scheduled
            ? 'Retry pembersihan avatar berhasil dijadwalkan ke BullMQ'
            : 'Antrean BullMQ tidak aktif; retry pembersihan avatar dilewati',
          data: scheduled,
        })
      } catch (error: unknown) {
        request.log.error({ err: error }, 'Failed to schedule avatar cleanup retry job')
        return reply.status(500).send({
          status: 'error',
          message: 'Gagal menjadwalkan retry pembersihan avatar',
          data: null,
          errors: null,
        })
      }
    },
  )
}
