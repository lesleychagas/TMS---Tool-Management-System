import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { ApiError } from './errors.js';

const derive = promisify(scrypt);
const OPTIONS = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const digest = token => createHash('sha256').update(token).digest('hex');
export const publicUser = ({ id, username, role }) => ({ id, username, role });
export function credentials(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some(k => !['username', 'password'].includes(k)) ||
      typeof body.username !== 'string' || !/^[a-zA-Z0-9_.-]{3,40}$/.test(body.username) ||
      typeof body.password !== 'string' || body.password.length < 1 || body.password.length > 128) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Informe usuário válido e senha de até 128 caracteres.');
  }
  return { username: body.username.toLowerCase(), password: body.password };
}
export async function hashPassword(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) throw new Error('A senha deve ter entre 12 e 128 caracteres.');
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64, OPTIONS);
  return `scrypt$${salt}$${key.toString('hex')}`;
}
async function verify(password, stored) {
  const parts = stored?.split('$');
  const valid = parts?.length === 3 && parts[0] === 'scrypt' && /^[a-f0-9]{32}$/.test(parts[1]) && /^[a-f0-9]{128}$/.test(parts[2]);
  const key = await derive(password, valid ? parts[1] : '0'.repeat(32), 64, OPTIONS);
  return Boolean(valid && timingSafeEqual(key, Buffer.from(parts[2], 'hex')));
}
export class Auth {
  constructor(repository, { now = Date.now, ttl = 8 * 60 * 60 * 1000 } = {}) {
    this.repository = repository; this.now = now; this.ttl = ttl;
    this.sessions = new Map(); this.attempts = new Map(); this.pending = 0;
    this.accessGeneration = 0;
  }
  prune() {
    const now = this.now();
    for (const [key, value] of this.sessions) if (value.expires <= now) this.sessions.delete(key);
    for (const [key, value] of this.attempts) if (value.until <= now) this.attempts.delete(key);
  }
  async login(body, address, oldCookie) {
    const { username, password } = credentials(body);
    this.prune();
    // Limite global por processo: o proxy loopback não fornece identidade de IP do usuário.
    const key = address || 'local';
    const bucket = this.attempts.get(key) || { count: 0, until: this.now() + 60000 };
    if (bucket.count >= 10 || this.pending >= 2 || this.sessions.size + this.pending >= 1000 || this.attempts.size >= 1000) {
      throw new ApiError(429, 'LOGIN_LIMIT', 'Muitas tentativas. Aguarde um minuto e tente novamente.');
    }
    bucket.count++; this.attempts.set(key, bucket); this.pending++;
    try {
      const generation = this.accessGeneration;
      const user = await this.repository.findUser(username);
      const matches = await verify(password, user?.passwordHash);
      if (!matches || !user?.active) {
        await this.repository.audit(null, 'auth.login_failed', 'auth', null);
        throw new ApiError(401, 'INVALID_CREDENTIALS', 'Usuário ou senha inválidos.');
      }
      await this.repository.audit(user.id, 'auth.login', 'auth', null);
      // Não emitir sessão de um login que começou antes de mudar acessos.
      if (generation !== this.accessGeneration) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Acesso alterado durante o login. Entre novamente.');
      this.revoke(oldCookie);
      const token = randomBytes(32).toString('hex');
      const session = { userId: user.id, role: user.role, csrf: randomBytes(32).toString('hex'), expires: this.now() + this.ttl };
      this.sessions.set(digest(token), session);
      return { token, data: { user: publicUser(user), csrf: session.csrf } };
    } finally { this.pending--; }
  }
  token(cookie = '') { return /(?:^|;\s*)tms_session=([a-f0-9]{64})(?:;|$)/.exec(cookie)?.[1]; }
  revoke(cookie) { const token = this.token(cookie); if (token) this.sessions.delete(digest(token)); }
  revokeUser(userId) {
    this.accessGeneration++;
    for (const [key, session] of this.sessions) if (session.userId === userId) this.sessions.delete(key);
  }
  async hashAccountPassword(password) {
    if (this.pending >= 2) throw new ApiError(429, 'LOGIN_LIMIT', 'Serviço ocupado. Aguarde e tente novamente.');
    this.pending++;
    try { return await hashPassword(password); } finally { this.pending--; }
  }
  async require(req, write = false) {
    this.prune();
    const token = this.token(req.headers.cookie);
    const session = token && this.sessions.get(digest(token));
    if (!session) throw new ApiError(401, 'UNAUTHENTICATED', 'Entre para acessar o sistema.');
    const user = await this.repository.getUser(session.userId);
    if (!user?.active || user.role !== session.role || this.sessions.get(digest(token)) !== session) { this.revoke(req.headers.cookie); throw new ApiError(401, 'UNAUTHENTICATED', 'Sessão encerrada. Entre novamente.'); }
    if (write && req.headers['x-csrf-token'] !== session.csrf) throw new ApiError(403, 'CSRF', 'Sessão inválida para esta operação. Atualize a página.');
    return { user: publicUser(user), csrf: session.csrf };
  }
}
// HTTP somente no loopback. Exigir HTTPS e Secure antes de qualquer acesso pela rede.
export const sessionCookie = (token, ttl = 28800) => `tms_session=${token}; HttpOnly; SameSite=Strict; Path=/api/v1; Max-Age=${ttl}`;
