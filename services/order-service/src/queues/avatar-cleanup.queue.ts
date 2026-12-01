import { Queue } from 'bullmq'
import { config } from '../config.js'
import { getBullMqConnectionOptions, isBullMqActive } from './order-expiry.queue.js'

export const AVATAR_CLEANUP_QUEUE_NAME = 'avatar-cleanup'
export const AVATAR_CLEANUP_DLQ_NAME = 'avatar-cleanup-dlq'
export const DEFAULT_AVATAR_CLEANUP_ATTEMPTS = 4
export const DEFAULT_AVATAR_CLEANUP_BACKOFF_MS = 10_000
export const DEFAULT_AVATAR_CLEANUP_DELAY_MS = 5_000

export type AvatarCleanupJobName = 'cleanup-avatar'

export interface AvatarCleanupJobData {
  userId: string
  path: string
  bucket: 'avatars'
  correlationId?: string
}

export interface AvatarCleanupDlqRecord {
  originalJobId: string
  jobName: AvatarCleanupJobName
  data: AvatarCleanupJobData
  failedReason: string
  stacktrace: string[]
  attemptsMade: number
  maxAttempts: number
  failedAt: string
}

export interface ScheduleAvatarCleanupResult {
  scheduled: boolean
  jobId: string
  delayMs: number
  mode: 'bullmq' | 'disabled'
}

export interface AvatarCleanupQueueAdapter {
  isActive: () => boolean
  scheduleCleanup: (params: {
    userId: string
    path: string
    delayMs?: number
    correlationId?: string
  }) => Promise<ScheduleAvatarCleanupResult>
  forwardToDlq: (record: AvatarCleanupDlqRecord) => Promise<string | null>
}

let cleanupQueue: Queue<AvatarCleanupJobData, unknown, AvatarCleanupJobName> | null = null
let cleanupDlq: Queue<AvatarCleanupDlqRecord, unknown, 'dead-letter-avatar-cleanup'> | null = null
let testAdapterOverride: AvatarCleanupQueueAdapter | null = null

export function setAvatarCleanupQueueAdapterForTests(adapter: AvatarCleanupQueueAdapter | null) {
  testAdapterOverride = adapter
}

export function validateOwnedAvatarPath(path: string, userId: string): boolean {
  if (!/^[A-Za-z0-9_-]+$/.test(userId)) return false
  const parts = path.split('/')
  if (parts.length !== 2) return false
  const [owner, filename] = parts
  return owner === userId && Boolean(filename) && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(filename)
}

export function buildAvatarCleanupJobId(path: string): string {
  const safePath = path.replace(/[^A-Za-z0-9_-]/g, '_')
  return `cleanup-avatar-${safePath}`
}

export function getAvatarCleanupQueue(): Queue<
  AvatarCleanupJobData,
  unknown,
  AvatarCleanupJobName
> | null {
  if (cleanupQueue) return cleanupQueue

  const connection = getBullMqConnectionOptions()
  if (!connection) return null

  cleanupQueue = new Queue<AvatarCleanupJobData, unknown, AvatarCleanupJobName>(
    AVATAR_CLEANUP_QUEUE_NAME,
    {
      connection,
      defaultJobOptions: {
        attempts: DEFAULT_AVATAR_CLEANUP_ATTEMPTS,
        backoff: {
          type: 'exponential',
          delay: DEFAULT_AVATAR_CLEANUP_BACKOFF_MS,
        },
        removeOnComplete: 500,
        removeOnFail: 1_000,
      },
    },
  )

  return cleanupQueue
}

export function getAvatarCleanupDlq(): Queue<
  AvatarCleanupDlqRecord,
  unknown,
  'dead-letter-avatar-cleanup'
> | null {
  if (cleanupDlq) return cleanupDlq

  const connection = getBullMqConnectionOptions()
  if (!connection) return null

  cleanupDlq = new Queue<AvatarCleanupDlqRecord, unknown, 'dead-letter-avatar-cleanup'>(
    AVATAR_CLEANUP_DLQ_NAME,
    {
      connection,
      defaultJobOptions: {
        attempts: 1,
        removeOnComplete: 1_000,
        removeOnFail: 5_000,
      },
    },
  )

  return cleanupDlq
}

export async function scheduleAvatarCleanupJob(params: {
  userId: string
  path: string
  delayMs?: number
  correlationId?: string
}): Promise<ScheduleAvatarCleanupResult> {
  if (!validateOwnedAvatarPath(params.path, params.userId)) {
    throw new Error('INVALID_OWNED_AVATAR_PATH: Path avatar tidak sesuai kepemilikan user')
  }

  if (testAdapterOverride) {
    return testAdapterOverride.scheduleCleanup(params)
  }

  const delayMs = Math.max(0, params.delayMs ?? DEFAULT_AVATAR_CLEANUP_DELAY_MS)
  const jobId = buildAvatarCleanupJobId(params.path)
  const queue = getAvatarCleanupQueue()

  if (!queue || !isBullMqActive() || config.BULLMQ_ENABLED !== 'true') {
    return {
      scheduled: false,
      jobId,
      delayMs,
      mode: 'disabled',
    }
  }

  await queue.add(
    'cleanup-avatar',
    {
      userId: params.userId,
      path: params.path,
      bucket: 'avatars',
      correlationId: params.correlationId,
    },
    {
      jobId,
      delay: delayMs,
      attempts: DEFAULT_AVATAR_CLEANUP_ATTEMPTS,
      backoff: {
        type: 'exponential',
        delay: DEFAULT_AVATAR_CLEANUP_BACKOFF_MS,
      },
    },
  )

  return {
    scheduled: true,
    jobId,
    delayMs,
    mode: 'bullmq',
  }
}

export async function forwardAvatarCleanupToDlq(
  record: AvatarCleanupDlqRecord,
): Promise<string | null> {
  if (testAdapterOverride) {
    return testAdapterOverride.forwardToDlq(record)
  }

  const dlq = getAvatarCleanupDlq()
  if (!dlq) return null

  const job = await dlq.add('dead-letter-avatar-cleanup', record, {
    jobId: `dlq-${record.originalJobId}-${Date.now()}`,
  })
  return job.id ?? null
}

export async function closeAvatarCleanupQueues(): Promise<void> {
  if (cleanupQueue) {
    await cleanupQueue.close()
    cleanupQueue = null
  }
  if (cleanupDlq) {
    await cleanupDlq.close()
    cleanupDlq = null
  }
}
