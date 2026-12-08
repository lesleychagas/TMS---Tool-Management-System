import { ApiError } from './errors.js';

export function sameRequest(previous, input, userId, resourceId, field) {
  if (!previous) return false;
  if (previous.userId !== userId || previous.quantity !== input.quantity || previous[field] !== resourceId) {
    throw new ApiError(409, 'REQUEST_CONFLICT', 'Esta solicitação já foi usada com outros dados.');
  }
  return true;
}
export function requireAvailable(item, drawer, available, quantity) {
  if (!item) throw new ApiError(404, 'NOT_FOUND', 'Item não encontrado.');
  if (drawer?.status !== 'available') throw new ApiError(409, 'DRAWER_UNAVAILABLE', 'Gaveta em manutenção. Retirada não permitida.');
  if (quantity > available) throw new ApiError(409, 'INSUFFICIENT_STOCK', 'Quantidade disponível insuficiente. Atualize os dados.');
}
export function requireReturn(loan, userId, quantity) {
  if (!loan) throw new ApiError(404, 'NOT_FOUND', 'Empréstimo não encontrado.');
  if (loan.userId !== userId) throw new ApiError(403, 'FORBIDDEN', 'Somente o responsável pelo empréstimo pode registrar a devolução.');
  if (quantity > loan.quantity - loan.returnedQuantity) throw new ApiError(409, 'RETURN_EXCEEDS_LOAN', 'Quantidade maior que o saldo pendente deste empréstimo.');
}
