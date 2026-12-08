export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function publicError(error) {
  if (error instanceof ApiError) return error;
  if (error.code === 'ER_DUP_ENTRY') {
    return new ApiError(409, 'CONFLICT', 'Identificação, canal, código ou usuário já cadastrado.');
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return new ApiError(422, 'INVALID_DRAWER', 'A gaveta informada não existe.');
  }
  return new ApiError(503, 'STORAGE_UNAVAILABLE', 'Não foi possível acessar os dados.');
}
