import { ApiError } from '../errors.js';
import { sameRequest, requireAvailable, requireReturn } from '../movements.js';
import { accountView, requireManager, checkAccountChange } from '../accounts.js';

// Repositório volátil explícito para desenvolvimento e testes. Nunca é fallback MySQL.
export class MemoryRepository {
  mode = 'memory';
  #drawers = new Map();
  #items = new Map();
  #nextItem = 1;
  #users = [];
  #events = [];
  #nextEvent = 1;
  #queue = Promise.resolve();
  #loans = new Map();
  #returns = new Map();

  async findUser(username) { return structuredClone(this.#users.find(u => u.username === username) ?? null); }
  async getUser(id) { return structuredClone(this.#users.find(u => u.id === id) ?? null); }
  async listUsers() { return this.#users.map(accountView); }
  async assertActiveAdmin(actorId) { requireManager(this.#users, actorId); }
  async manageCreateUser(input, actorId) {
    requireManager(this.#users, actorId);
    return accountView(await this.addUser(input.username, input.passwordHash, input.role));
  }
  async manageUpdateUser(id, input, actorId) {
    const target = checkAccountChange(this.#users, actorId, id, input);
    if ((input.role !== 'admin' || !input.active) && [...this.#loans.values()].some(l => l.userId === id && l.quantity > l.returnedQuantity)) throw new ApiError(409, 'OPEN_LOANS', 'Conclua as devoluções deste usuário antes de restringir seu acesso.');
    const changed = target.role !== input.role || Boolean(target.active) !== input.active;
    const auditActions = [];
    if (target.role !== input.role) auditActions.push('user.role_changed');
    if (Boolean(target.active) !== input.active) auditActions.push(input.active ? 'user.activated' : 'user.deactivated');
    Object.assign(target, { role: input.role, active: input.active });
    return { ...accountView(target), replayed: !changed, auditActions };
  }
  async addUser(username, passwordHash, role) {
    if (this.#users.some(u => u.username === username)) throw new ApiError(409, 'CONFLICT', 'Usuário já cadastrado.');
    const user = { id: this.#users.length + 1, username, passwordHash, role, active: true };
    this.#users.push(user); return structuredClone(user);
  }
  async audit(actorId, action, resource, resourceId) {
    const id = this.#nextEvent++;
    this.#events.push({ id, actor: this.#users.find(u => u.id === actorId)?.username ?? null, action, resource, resourceId, createdAt: new Date().toISOString() });
    return id;
  }
  async listAudit() { return structuredClone(this.#events.slice(-100).reverse()); }
  async withAudit(actorId, action, resource, operation) {
    // Serializa escritas para que um rollback não desfaça outra escrita concorrente.
    const previous = this.#queue;
    let release; this.#queue = new Promise(resolve => { release = resolve; });
    await previous;
    const snapshot = structuredClone([this.#drawers, this.#items, this.#nextItem, this.#loans, this.#returns, this.#users]);
    const writtenEvents = [];
    try {
      if (resource === 'loans' || resource === 'returns') await this.assertActiveAdmin(actorId);
      const data = await operation(this);
      if (!data.replayed) for (const event of data.auditActions ?? [action]) writtenEvents.push(await this.audit(actorId, event, resource, data.id));
      return data;
    } catch (error) { [this.#drawers, this.#items, this.#nextItem, this.#loans, this.#returns, this.#users] = snapshot; this.#events = this.#events.filter(e => !writtenEvents.includes(e.id)); throw error; }
    finally { release(); }
  }

  async health() { return true; }
  async movementsReady() { return true; }
  async listInventory() {
    return (await this.listItems()).map(item => {
      const onLoanQuantity = [...this.#loans.values()].filter(l => l.itemId === item.id).reduce((s, l) => s + l.quantity - l.returnedQuantity, 0);
      return { ...item, onLoanQuantity, availableQuantity: item.quantity - onLoanQuantity };
    });
  }
  async listLoans() {
    return structuredClone([...this.#loans.values()].reverse().map(l => ({ ...l, itemName: this.#items.get(l.itemId).name, itemCode: this.#items.get(l.itemId).code, drawerId: this.#items.get(l.itemId).drawerId, username: this.#users.find(u => u.id === l.userId).username, remainingQuantity: l.quantity - l.returnedQuantity })));
  }
  async listReturns(loanId) {
    if (!this.#loans.has(loanId)) throw new ApiError(404, 'NOT_FOUND', 'Empréstimo não encontrado.');
    return structuredClone([...this.#returns.values()].filter(r => r.loanId === loanId));
  }
  async createLoan(input, userId) {
    const previous = [...this.#loans.values()].find(l => l.requestId === input.requestId);
    if (sameRequest(previous, input, userId, input.itemId, 'itemId')) return { ...structuredClone(previous), replayed: true };
    const item = this.#items.get(input.itemId);
    const inventory = (await this.listInventory()).find(i => i.id === input.itemId);
    requireAvailable(item, this.#drawers.get(item?.drawerId), inventory?.availableQuantity, input.quantity);
    const loan = { id: this.#loans.size + 1, ...input, userId, returnedQuantity: 0, createdAt: new Date().toISOString(), returnedAt: null };
    this.#loans.set(loan.id, loan);
    return { ...structuredClone(loan), replayed: false };
  }
  async returnLoan(loanId, input, userId) {
    const previous = [...this.#returns.values()].find(r => r.requestId === input.requestId);
    if (sameRequest(previous, input, userId, loanId, 'loanId')) return { ...structuredClone(previous), replayed: true };
    const loan = this.#loans.get(loanId);
    requireReturn(loan, userId, input.quantity);
    const receipt = { id: this.#returns.size + 1, loanId, ...input, userId, createdAt: new Date().toISOString() };
    this.#returns.set(receipt.id, receipt);
    loan.returnedQuantity += input.quantity;
    if (loan.returnedQuantity === loan.quantity) loan.returnedAt = receipt.createdAt;
    return { ...structuredClone(receipt), replayed: false };
  }
  async close() {}
  async listDrawers() { return structuredClone([...this.#drawers.values()].sort((a, b) => a.id - b.id)); }
  async getDrawer(id) { return structuredClone(this.#drawers.get(id) ?? null); }
  async saveDrawer(drawer, create) {
    const exists = this.#drawers.has(drawer.id);
    if (create && exists) throw new ApiError(409, 'CONFLICT', 'Identificação já cadastrada.');
    if (!create && !exists) throw new ApiError(404, 'NOT_FOUND', 'Gaveta não encontrada.');
    if ([...this.#drawers.values()].some(d => d.id !== drawer.id && d.channel === drawer.channel)) {
      throw new ApiError(409, 'CONFLICT', 'Canal já cadastrado.');
    }
    this.#drawers.set(drawer.id, structuredClone(drawer));
    return structuredClone(drawer);
  }
  async listItems() { return structuredClone([...this.#items.values()]); }
  async getItem(id) { return structuredClone(this.#items.get(id) ?? null); }
  async createItem(item) {
    if (!this.#drawers.has(item.drawerId)) throw new ApiError(422, 'INVALID_DRAWER', 'A gaveta informada não existe.');
    if ([...this.#items.values()].some(i => i.code === item.code)) throw new ApiError(409, 'CONFLICT', 'Código já cadastrado.');
    const record = { id: this.#nextItem++, ...item };
    this.#items.set(record.id, record);
    return structuredClone(record);
  }
}
