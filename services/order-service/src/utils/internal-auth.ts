import crypto from 'node:crypto'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { config } from '../config.js'

export function checkInternalAuth(request: FastifyRequest, reply: FastifyReply): boolean {
  const secret = config.INTERNAL_SERVICE_KEY || process.env.INTERNAL_SERVICE_KEY || ''

  if (!secret) {
    if (config.NODE_ENV === 'test') {
      return true
    }
    void reply.status(503).send({
      status: 'error',
      message: 'INTERNAL_SERVICE_KEY belum dikonfigurasi; akses internal ditolak.',
      data: null,
      errors: null,
    })
    return false
  }

  const headerSecret = request.headers['x-internal-secret']
  if (typeof headerSecret !== 'string') {
    void reply.status(403).send({
      status: 'error',
      message: 'Akses ditolak. Header x-internal-secret tidak valid.',
      data: null,
      errors: null,
    })
    return false
  }

  const expectedBuf = Buffer.from(secret, 'utf8')
  const actualBuf = Buffer.from(headerSecret, 'utf8')
  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    void reply.status(403).send({
      status: 'error',
      message: 'Akses ditolak. Header x-internal-secret tidak valid.',
      data: null,
      errors: null,
    })
    return false
  }

  return true
}
