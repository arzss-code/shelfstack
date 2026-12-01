import { Worker, type Job } from 'bullmq'
import { config } from '../config.js'
import {
  AVATAR_CLEANUP_QUEUE_NAME,
  DEFAULT_AVATAR_CLEANUP_ATTEMPTS,
  forwardAvatarCleanupToDlq,
  validateOwnedAvatarPath,
  type AvatarCleanupJobData,
  type AvatarCleanupJobName,
} from '../queues/avatar-cleanup.queue.js'
import { getBullMqConnectionOptions } from '../queues/order-expiry.queue.js'
import { getSupabaseClient } from '../services/supabase.service.js'
import type { WorkerLogger } from './order-expiry.worker.js'

const defaultLogger: WorkerLogger = {
  info: (obj, msg) => console.info(`[AvatarCleanupWorker] ${msg}`, obj),
  warn: (obj, msg) => console.warn(`[AvatarCleanupWorker] ${msg}`, obj),
  error: (obj, msg) => console.error(`[AvatarCleanupWorker] ${msg}`, obj),
}

let bullAvatarWorker: Worker<AvatarCleanupJobData, unknown, AvatarCleanupJobName> | null = null

export interface AvatarCleanupOutcome {
  action: 'removed' | 'skipped_invalid_path'
  path: string
}

export const AvatarCleanupWorker = {
  async processJobData(data: AvatarCleanupJobData): Promise<AvatarCleanupOutcome> {
    if (!validateOwnedAvatarPath(data.path, data.userId)) {
      return {
        action: 'skipped_invalid_path',
        path: data.path,
      }
    }

    const client = getSupabaseClient()
    const { error } = await client.storage.from(data.bucket).remove([data.path])
    if (error) {
      throw new Error(`Storage remove failed: ${error.message}`)
    }

    return {
      action: 'removed',
      path: data.path,
    }
  },

  async handleFailedJob(
    job: Job<AvatarCleanupJobData, unknown, AvatarCleanupJobName> | undefined,
    error: Error,
    logger: WorkerLogger = defaultLogger,
  ): Promise<string | null> {
    if (!job) {
      logger.error({ error: error.message }, 'Avatar cleanup worker failed without job context')
      return null
    }

    const maxAttempts = job.opts.attempts ?? DEFAULT_AVATAR_CLEANUP_ATTEMPTS
    if (job.attemptsMade < maxAttempts) {
      logger.warn(
        {
          jobId: job.id,
          attemptsMade: job.attemptsMade,
          maxAttempts,
        },
        'Avatar cleanup failed; exponential retry scheduled',
      )
      return null
    }

    const dlqId = await forwardAvatarCleanupToDlq({
      originalJobId: String(job.id ?? 'unknown'),
      jobName: job.name,
      data: job.data,
      failedReason: error.message,
      stacktrace: job.stacktrace ?? [],
      attemptsMade: job.attemptsMade,
      maxAttempts,
      failedAt: new Date().toISOString(),
    })

    logger.error(
      {
        jobId: job.id,
        dlqId,
        attemptsMade: job.attemptsMade,
      },
      'Avatar cleanup exhausted retries and moved to Dead Letter Queue (DLQ)',
    )

    return dlqId
  },
}

export function startAvatarCleanupBullWorker(
  logger: WorkerLogger = defaultLogger,
): Worker<AvatarCleanupJobData, unknown, AvatarCleanupJobName> | null {
  if (bullAvatarWorker) return bullAvatarWorker

  const connection = getBullMqConnectionOptions()
  if (!connection) {
    logger.info(
      { bullmqEnabled: config.BULLMQ_ENABLED, hasRedisUrl: Boolean(config.REDIS_URL) },
      'Avatar cleanup BullMQ worker skipped (BullMQ/Redis disabled)',
    )
    return null
  }

  bullAvatarWorker = new Worker<AvatarCleanupJobData, unknown, AvatarCleanupJobName>(
    AVATAR_CLEANUP_QUEUE_NAME,
    async (job) => AvatarCleanupWorker.processJobData(job.data),
    {
      connection,
      concurrency: 2,
    },
  )

  bullAvatarWorker.on('failed', (job, error) => {
    void AvatarCleanupWorker.handleFailedJob(job, error, logger)
  })

  bullAvatarWorker.on('error', (error) => {
    logger.error({ error: error.message }, 'Avatar cleanup worker connection error')
  })

  logger.info({ queue: AVATAR_CLEANUP_QUEUE_NAME }, 'Avatar cleanup BullMQ worker started')
  return bullAvatarWorker
}

export async function stopAvatarCleanupBullWorker(): Promise<void> {
  if (bullAvatarWorker) {
    await bullAvatarWorker.close()
    bullAvatarWorker = null
  }
}
