import { credentials } from './auth.js';
import { ApiError } from './errors.js';

export const accountView = ({ id, username, role, active = true }) => ({ id, username, role, active: Boolean(active) });
export function accountInput(body, create) {
  const allowed = create ? ['username', 'password', 'role'] : ['role', 'active', 'expectedRole', 'expectedActive'];
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => !allowed.includes(key)) || !['admin', 'viewer'].includes(body.role)) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Informe somente os campos permitidos e perfil admin ou viewer.');
  }
  if (create) {
    const login = credentials({ username: body.username, password: body.password });
    if (login.password.length < 12) throw new ApiError(422, 'VALIDATION_ERROR', 'A senha deve ter entre 12 e 128 caracteres.');
    return { ...login, role: body.role };
  }
  if (typeof body.active !== 'boolean') throw new ApiError(422, 'VALIDATION_ERROR', 'Ativo deve ser true ou false.');
  if (!['admin', 'viewer'].includes(body.expectedRole) || typeof body.expectedActive !== 'boolean') throw new ApiError(422, 'VALIDATION_ERROR', 'Informe o perfil e a situação originalmente consultados.');
  return { role: body.role, active: body.active, expectedRole: body.expectedRole, expectedActive: body.expectedActive };
}
export function requireManager(users, actorId) {
  if (!users.some(u => u.id === actorId && u.role === 'admin' && u.active)) {
    throw new ApiError(403, 'FORBIDDEN', 'Acesso restrito ao administrador ativo.');
  }
}
export function checkAccountChange(users, actorId, id, input) {
  requireManager(users, actorId);
  const target = users.find(u => u.id === id);
  if (!target) throw new ApiError(404, 'NOT_FOUND', 'Usuário não encontrado.');
  if (input.expectedRole !== undefined && (target.role !== input.expectedRole || Boolean(target.active) !== input.expectedActive)) throw new ApiError(409, 'STALE_ACCOUNT', 'A conta foi alterada por outra sessão. Atualize antes de salvar.');
  if (id === actorId && (input.role !== 'admin' || !input.active)) throw new ApiError(409, 'SELF_ACCESS_CHANGE', 'Você não pode desativar ou remover seu próprio perfil de administrador.');
  if (!users.some(u => u.id === id ? input.role === 'admin' && input.active : u.role === 'admin' && u.active)) {
    throw new ApiError(409, 'LAST_ADMIN', 'Mantenha pelo menos um administrador ativo.');
  }
  return target;
}
