import { ApiError } from './errors.js';

function fail(message) { throw new ApiError(422, 'VALIDATION_ERROR', message); }

export function integer(value, name, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    fail(`${name} deve ser inteiro entre ${min} e ${max}.`);
  }
  return value;
}

function text(value, name, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    fail(`${name} é obrigatório e deve ter até ${max} caracteres.`);
  }
  return value.trim();
}

function shape(body, allowed) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Informe um objeto JSON.');
  if (Object.keys(body).some(key => !allowed.includes(key))) fail('O corpo contém campos desconhecidos.');
}

export function drawerInput(body) {
  shape(body, ['id', 'name', 'channel', 'status']);
  if (!['available', 'maintenance'].includes(body.status)) {
    fail('Situação deve ser available ou maintenance.');
  }
  return {
    id: integer(body.id, 'Identificação', 1, 64),
    name: text(body.name, 'Nome', 70),
    channel: integer(body.channel, 'Canal', 1, 64),
    status: body.status
  };
}

export function itemInput(body) {
  shape(body, ['code', 'name', 'category', 'drawerId', 'quantity']);
  const code = text(body.code, 'Código', 32).toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]*$/.test(code)) fail('Código deve usar letras, números, hífen ou sublinhado.');
  return {
    code,
    name: text(body.name, 'Nome', 100),
    category: text(body.category, 'Categoria', 70),
    drawerId: integer(body.drawerId, 'Gaveta', 1, 64),
    quantity: integer(body.quantity, 'Quantidade', 0, 1000000)
  };
}

export function movementInput(body, withdrawal = false) {
  shape(body, withdrawal ? ['itemId', 'quantity', 'requestId'] : ['quantity', 'requestId']);
  if (typeof body.requestId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.requestId)) fail('Identificador da solicitação deve ser UUID v4.');
  return {
    ...(withdrawal ? { itemId: integer(body.itemId, 'Item', 1, 2147483647) } : {}),
    quantity: integer(body.quantity, 'Quantidade', 1, 1000000),
    requestId: body.requestId.toLowerCase()
  };
}
