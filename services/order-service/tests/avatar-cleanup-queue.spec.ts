import type { SupabaseClient } from '@supabase/supabase-js'
import type { FastifyInstance } from 'fastify'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { buildApp } from '../src/app.js'
import { config } from '../src/config.js'
import {
  buildAvatarCleanupJobId,
  setAvatarCleanupQueueAdapterForTests,
  validateOwnedAvatarPath,
  type AvatarCleanupDlqRecord,
  type AvatarCleanupQueueAdapter,
} from '../src/queues/avatar-cleanup.queue.js'
import { setSupabaseClient } from '../src/services/supabase.service.js'
import { AvatarCleanupWorker } from '../src/workers/avatar-cleanup.worker.js'
import type { WorkerLogger } from '../src/workers/order-expiry.worker.js'

function createInMemoryAvatarAdapter() {
  const scheduledJobs: Array<{ userId: string; path: string; delayMs?: number }> = []
  const dlqItems: Array<{ id: string; payload: AvatarCleanupDlqRecord }> = []

  const adapter: AvatarCleanupQueueAdapter = {
    isActive: () => true,
    scheduleCleanup: async (params) => {
      scheduledJobs.push(params)
      return {
        scheduled: true,
        jobId: buildAvatarCleanupJobId(params.path),
        delayMs: params.delayMs ?? 5_000,
        mode: 'bullmq',
      }
    },
    forwardToDlq: async (record) => {
      const id = `dlq-${record.originalJobId}`
      dlqItems.push({ id, payload: record })
      return id
    },
  }

  return { adapter, scheduledJobs, dlqItems }
}

describe('Avatar Cleanup Retry Queue & Worker', () => {
  let app: FastifyInstance
  const userId = '11111111-1111-4111-8111-111111111111'
  const otherId = '22222222-2222-4222-8222-222222222222'
  const validPath = `${userId}/1800000000000.png`
  const originalInternalKey = config.INTERNAL_SERVICE_KEY

  beforeAll(async () => {
    config.INTERNAL_SERVICE_KEY = 'test-internal-avatar-key'
    app = await buildApp()
  })

  afterEach(() => {
    setAvatarCleanupQueueAdapterForTests(null)
    setSupabaseClient(null)
    vi.restoreAllMocks()
  })

  afterAll(async () => {
    config.INTERNAL_SERVICE_KEY = originalInternalKey
    await app.close()
  })

  it('validates owned avatar paths and rejects traversal or foreign folders', () => {
    expect(validateOwnedAvatarPath(validPath, userId)).toBe(true)
    expect(validateOwnedAvatarPath(`${otherId}/avatar.png`, userId)).toBe(false)
    expect(validateOwnedAvatarPath(`${userId}/../${otherId}/avatar.png`, userId)).toBe(false)
    expect(validateOwnedAvatarPath(`${userId}/nested/avatar.png`, userId)).toBe(false)
    expect(validateOwnedAvatarPath(`${userId}/.hidden`, userId)).toBe(false)
  })

  it('rejects /api/v1/storage/avatar-cleanup without valid x-internal-secret', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/storage/avatar-cleanup',
      payload: { user_id: userId, path: validPath },
    })
    expect(res.statusCode).toBe(403)
  })

  it('rejects /api/v1/storage/avatar-cleanup when path does not belong to user_id', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/storage/avatar-cleanup',
      headers: { 'x-internal-secret': 'test-internal-avatar-key' },
      payload: { user_id: userId, path: `${otherId}/old.png` },
    })
    expect(res.statusCode).toBe(403)
  })

  it('enqueues avatar cleanup retry job when secret and ownership match', async () => {
    const { adapter, scheduledJobs } = createInMemoryAvatarAdapter()
    setAvatarCleanupQueueAdapterForTests(adapter)

    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/storage/avatar-cleanup',
      headers: { 'x-internal-secret': 'test-internal-avatar-key' },
      payload: { user_id: userId, path: validPath, delay_ms: 2500 },
    })

    expect(res.statusCode).toBe(200)
    const body = res.json()
    expect(body.data.scheduled).toBe(true)
    expect(body.data.mode).toBe('bullmq')
    expect(scheduledJobs).toHaveLength(1)
    expect(scheduledJobs[0]).toMatchObject({ userId, path: validPath, delayMs: 2500 })
  })

  it('removes owned avatar file in worker and forwards exhausted failures to DLQ', async () => {
    const removeMock = vi
      .fn()
      .mockResolvedValueOnce({ data: [{ name: validPath }], error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'Storage 503' } })

    const fakeSupabase = {
      storage: {
        from: vi.fn(() => ({
          remove: removeMock,
        })),
      },
    } as unknown as SupabaseClient
    setSupabaseClient(fakeSupabase)

    const ok = await AvatarCleanupWorker.processJobData({
      userId,
      path: validPath,
      bucket: 'avatars',
    })
    expect(ok).toEqual({ action: 'removed', path: validPath })
    expect(removeMock).toHaveBeenCalledWith([validPath])

    await expect(
      AvatarCleanupWorker.processJobData({
        userId,
        path: validPath,
        bucket: 'avatars',
      }),
    ).rejects.toThrow('Storage remove failed: Storage 503')

    const { adapter, dlqItems } = createInMemoryAvatarAdapter()
    setAvatarCleanupQueueAdapterForTests(adapter)
    const silentLogger: WorkerLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }

    const dlqId = await AvatarCleanupWorker.handleFailedJob(
      {
        id: 'cleanup-avatar-job-1',
        name: 'cleanup-avatar',
        data: { userId, path: validPath, bucket: 'avatars' },
        opts: { attempts: 4 },
        attemptsMade: 4,
        stacktrace: ['Error: Storage 503'],
      } as never,
      new Error('Storage 503'),
      silentLogger,
    )

    expect(dlqId).toBe('dlq-cleanup-avatar-job-1')
    expect(dlqItems).toHaveLength(1)
  })
})
