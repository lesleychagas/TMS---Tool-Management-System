import http from 'node:http';
import { ApiError, publicError } from './errors.js';
import { drawerInput, itemInput, movementInput } from './validation.js';
import { Auth, sessionCookie } from './auth.js';
import { accountInput, accountView } from './accounts.js';

const MAX_BODY = 16384;

async function jsonBody(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Use Content-Type application/json.');
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > MAX_BODY) {
      req.resume();
      throw new ApiError(413, 'BODY_TOO_LARGE', 'O corpo excede 16 KiB.');
    }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new ApiError(400, 'INVALID_JSON', 'JSON inválido.'); }
}

function send(res, status, value, extra = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extra
  });
  res.end(JSON.stringify(value));
}

export function createApp(repository, authOptions) {
  const auth = new Auth(repository, authOptions);
  const server = http.createServer(async (req, res) => {
    try {
      // Sem CORS: o proxy local valida Host/Origin e não encaminha Origin.
      if (req.headers.origin) throw new ApiError(403, 'ORIGIN_NOT_ALLOWED', 'Origem web não habilitada nesta etapa.');
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.search) throw new ApiError(400, 'UNSUPPORTED_QUERY', 'Parâmetros de consulta não suportados.');
      if (url.pathname === '/api/v1/health') {
        if (req.method !== 'GET') return send(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET.' } }, { Allow: 'GET' });
        await repository.health();
        return send(res, 200, { data: { status: 'ok', storage: repository.mode, hardwareConnected: false, authenticationImplemented: true, movementsReady: await repository.movementsReady() } });
      }
      if (url.pathname === '/api/v1/auth/login') {
        if (req.method !== 'POST') return send(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST.' } }, { Allow: 'POST' });
        const result = await auth.login(await jsonBody(req), req.socket.remoteAddress, req.headers.cookie);
        return send(res, 200, { data: result.data }, { 'Set-Cookie': sessionCookie(result.token) });
      }
      if (url.pathname === '/api/v1/auth/me') {
        if (req.method !== 'GET') return send(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET.' } }, { Allow: 'GET' });
        return send(res, 200, { data: await auth.require(req) });
      }
      if (url.pathname === '/api/v1/auth/logout') {
        if (req.method !== 'POST') return send(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST.' } }, { Allow: 'POST' });
        const { user } = await auth.require(req, true);
        // Revoga mesmo se houver falha ao registrar a saída.
        auth.revoke(req.headers.cookie);
        res.setHeader('Set-Cookie', sessionCookie('', 0));
        await repository.audit(user.id, 'auth.logout', 'auth', null);
        return send(res, 200, { data: { loggedOut: true } });
      }
      if (url.pathname === '/api/v1/audit') {
        const { user } = await auth.require(req);
        if (user.role !== 'admin') throw new ApiError(403, 'FORBIDDEN', 'Acesso restrito ao administrador.');
        if (req.method !== 'GET') return send(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET.' } }, { Allow: 'GET' });
        return send(res, 200, { data: await repository.listAudit() });
      }
      const account = /^\/api\/v1\/users(?:\/([1-9]\d*))?$/.exec(url.pathname);
      if (account) {
        const { user } = await auth.require(req, !['GET', 'HEAD'].includes(req.method));
        if (user.role !== 'admin') {
          await repository.audit(user.id, 'access.denied', 'users', null);
          throw new ApiError(403, 'FORBIDDEN', 'Acesso restrito ao administrador.');
        }
        const id = account[1] ? Number(account[1]) : null;
        if (id !== null && (!Number.isSafeInteger(id) || id > 2147483647)) throw new ApiError(404, 'NOT_FOUND', 'Usuário não encontrado.');
        if (req.method === 'GET' && id === null) return send(res, 200, { data: await repository.listUsers() });
        if (req.method === 'POST' && id === null) {
          const { password, ...input } = accountInput(await jsonBody(req), true);
          const passwordHash = await auth.hashAccountPassword(password);
          const data = await repository.withAudit(user.id, 'user.create', 'users', tx => tx.manageCreateUser({ ...input, passwordHash }, user.id));
          return send(res, 201, { data: accountView(data) }, { Location: `/api/v1/users/${data.id}` });
        }
        if (req.method === 'PUT' && id !== null) {
          const input = accountInput(await jsonBody(req), false);
          const data = await repository.withAudit(user.id, 'user.update', 'users', tx => tx.manageUpdateUser(id, input, user.id));
          if (!data.replayed) auth.revokeUser(id);
          return send(res, 200, { data: accountView(data) });
        }
        return send(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'Método não permitido.' } }, { Allow: id === null ? 'GET, POST' : 'PUT' });
      }
      const movement = /^\/api\/v1\/(inventory|loans)(?:\/([1-9]\d*)\/returns)?$/.exec(url.pathname);
      if (movement) {
        const [, resource, rawLoanId] = movement;
        if (resource === 'inventory' && rawLoanId) throw new ApiError(404, 'NOT_FOUND', 'Rota não encontrada.');
        const { user } = await auth.require(req, !['GET', 'HEAD'].includes(req.method));
        if (req.method !== 'GET' && user.role !== 'admin') {
          await repository.audit(user.id, 'access.denied', resource, null);
          throw new ApiError(403, 'FORBIDDEN', 'Seu perfil permite somente consulta.');
        }
        if (!await repository.movementsReady()) throw new ApiError(503, 'MOVEMENTS_UNAVAILABLE', 'Movimentações ainda não ativadas.');
        const loanId = rawLoanId ? Number(rawLoanId) : null;
        if (loanId !== null && (!Number.isSafeInteger(loanId) || loanId > 2147483647)) throw new ApiError(404, 'NOT_FOUND', 'Empréstimo não encontrado.');
        if (req.method === 'GET') return send(res, 200, { data: resource === 'inventory' ? await repository.listInventory() : loanId ? await repository.listReturns(loanId) : await repository.listLoans() });
        if (req.method === 'POST' && resource === 'loans') {
          const input = movementInput(await jsonBody(req), !loanId);
          const data = await repository.withAudit(user.id, loanId ? 'loan.return' : 'loan.create', loanId ? 'returns' : 'loans', tx => loanId ? tx.returnLoan(loanId, input, user.id) : tx.createLoan(input, user.id));
          return send(res, data.replayed ? 200 : 201, { data });
        }
        return send(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'Método não permitido.' } }, { Allow: resource === 'inventory' ? 'GET' : 'GET, POST' });
      }
      const route = /^\/api\/v1\/(drawers|items)(?:\/([1-9]\d*))?$/.exec(url.pathname);
      if (!route) throw new ApiError(404, 'NOT_FOUND', 'Rota não encontrada.');
      const [, resource, rawId] = route;
      const { user } = await auth.require(req, !['GET', 'HEAD'].includes(req.method));
      if (!['GET', 'HEAD'].includes(req.method) && user.role !== 'admin') {
        await repository.audit(user.id, 'access.denied', resource, null);
        throw new ApiError(403, 'FORBIDDEN', 'Seu perfil permite somente consulta.');
      }
      const id = rawId ? Number(rawId) : null;
      if (id !== null && (!Number.isSafeInteger(id) || id > (resource === 'drawers' ? 64 : 2147483647))) {
        throw new ApiError(404, 'NOT_FOUND', 'Registro não encontrado.');
      }
      if (req.method === 'GET') {
        let data;
        if (resource === 'drawers') data = id === null ? await repository.listDrawers() : await repository.getDrawer(id);
        else data = id === null ? await repository.listItems() : await repository.getItem(id);
        if (data === null) throw new ApiError(404, 'NOT_FOUND', 'Registro não encontrado.');
        return send(res, 200, { data });
      }
      if (resource === 'drawers' && (req.method === 'POST' && id === null || req.method === 'PUT' && id !== null)) {
        const input = drawerInput(await jsonBody(req));
        if (id !== null && input.id !== id) throw new ApiError(422, 'VALIDATION_ERROR', 'O id do corpo deve coincidir com a URL.');
        const create = req.method === 'POST';
        const data = await repository.withAudit(user.id, create ? 'drawer.create' : 'drawer.update', 'drawers', tx => tx.saveDrawer(input, create));
        return send(res, create ? 201 : 200, { data }, create ? { Location: `/api/v1/drawers/${data.id}` } : {});
      }
      if (resource === 'items' && req.method === 'POST' && id === null) {
        const input = itemInput(await jsonBody(req));
        const data = await repository.withAudit(user.id, 'item.create', 'items', tx => tx.createItem(input));
        return send(res, 201, { data }, { Location: `/api/v1/items/${data.id}` });
      }
      const allow = resource === 'drawers' ? (id === null ? 'GET, POST' : 'GET, PUT') : (id === null ? 'GET, POST' : 'GET');
      return send(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'Método não permitido para esta rota.' } }, { Allow: allow });
    } catch (error) {
      const safe = publicError(error);
      send(res, safe.status, { error: { code: safe.code, message: safe.message } });
    }
  });
  server.requestTimeout = 10000;
  server.headersTimeout = 10000;
  server.keepAliveTimeout = 5000;
  return server;
}
