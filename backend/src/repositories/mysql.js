import mysql from 'mysql2/promise';
import { ApiError } from '../errors.js';
import { sameRequest, requireAvailable, requireReturn } from '../movements.js';
import { accountView, requireManager, checkAccountChange } from '../accounts.js';

const drawersSelect = 'SELECT id, name, channel, status FROM drawers';
const itemsSelect = 'SELECT id, code, name, category, drawer_id AS drawerId, quantity FROM items';
const loanSelect = 'SELECT id, item_id AS itemId, user_id AS userId, quantity, returned_quantity AS returnedQuantity, request_id AS requestId, created_at AS createdAt, returned_at AS returnedAt FROM loans';
const returnSelect = 'SELECT id, loan_id AS loanId, user_id AS userId, quantity, request_id AS requestId, created_at AS createdAt FROM loan_returns';

export class MysqlRepository {
  mode = 'mysql';
  constructor(pool) { this.pool = pool; }
  async health() {
    // Verifica também se o esquema esperado foi aplicado.
    await this.pool.execute('SELECT id, name, channel, status FROM drawers LIMIT 0');
    await this.pool.execute('SELECT id, code, name, category, drawer_id, quantity FROM items LIMIT 0');
    await this.pool.execute('SELECT id, username, password_hash, role, active FROM users LIMIT 0');
    await this.pool.execute('SELECT id, actor_id, action, resource, resource_id, created_at FROM audit_events LIMIT 0');
    return true;
  }
  async close() { await this.pool.end(); }
  async findUser(username) {
    const [rows] = await this.pool.execute('SELECT id, username, password_hash AS passwordHash, role, active FROM users WHERE username = ?', [username]);
    return rows[0] ?? null;
  }
  async getUser(id) {
    const [rows] = await this.pool.execute('SELECT id, username, role, active FROM users WHERE id = ?', [id]);
    return rows[0] ?? null;
  }
  async listUsers() {
    const [rows] = await this.pool.execute('SELECT id, username, role, active FROM users ORDER BY id');
    return rows.map(accountView);
  }
  async assertActiveAdmin(actorId) {
    const [rows] = await this.pool.execute('SELECT id, role, active FROM users WHERE id = ? FOR SHARE', [actorId]);
    requireManager(rows, actorId);
  }
  async manageCreateUser(input, actorId) {
    const [rows] = await this.pool.execute('SELECT id, username, role, active FROM users ORDER BY id FOR UPDATE');
    requireManager(rows, actorId);
    return accountView(await this.addUser(input.username, input.passwordHash, input.role));
  }
  async manageUpdateUser(id, input, actorId) {
    // Todos os caminhos de administração usam a mesma ordem de bloqueio.
    const [rows] = await this.pool.execute('SELECT id, username, role, active FROM users ORDER BY id FOR UPDATE');
    const target = checkAccountChange(rows, actorId, id, input);
    if (input.role !== 'admin' || !input.active) {
      let pending = [];
      try { [pending] = await this.pool.execute('SELECT id FROM loans WHERE user_id = ? AND returned_quantity < quantity LIMIT 1', [id]); }
      catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error; }
      if (pending.length) throw new ApiError(409, 'OPEN_LOANS', 'Conclua as devoluções deste usuário antes de restringir seu acesso.');
    }
    const auditActions = [];
    if (target.role !== input.role) auditActions.push('user.role_changed');
    if (Boolean(target.active) !== input.active) auditActions.push(input.active ? 'user.activated' : 'user.deactivated');
    if (auditActions.length) await this.pool.execute('UPDATE users SET role = ?, active = ? WHERE id = ?', [input.role, input.active, id]);
    return { ...accountView({ ...target, ...input }), replayed: !auditActions.length, auditActions };
  }
  async addUser(username, passwordHash, role) {
    const [result] = await this.pool.execute('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)', [username, passwordHash, role]);
    return { id: result.insertId, username, role };
  }
  // Recuperação local, somente dentro de withAudit e com a API parada.
  async resetPassword(username, passwordHash) {
    const [rows] = await this.pool.execute('SELECT id FROM users WHERE username = ? FOR UPDATE', [username]);
    if (!rows.length) throw new Error('Usuário não encontrado; nenhum dado alterado.');
    await this.pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, rows[0].id]);
    return { id: rows[0].id };
  }
  async audit(actorId, action, resource, resourceId) {
    await this.pool.execute('INSERT INTO audit_events (actor_id, action, resource, resource_id) VALUES (?, ?, ?, ?)', [actorId, action, resource, resourceId]);
  }
  async listAudit() {
    const [rows] = await this.pool.execute('SELECT e.id, u.username AS actor, e.action, e.resource, e.resource_id AS resourceId, e.created_at AS createdAt FROM audit_events e LEFT JOIN users u ON u.id = e.actor_id ORDER BY e.id DESC LIMIT 100');
    return rows;
  }
  async withAudit(actorId, action, resource, operation) {
    const connection = await this.pool.getConnection();
    try {
      if (resource === 'loans' || resource === 'returns') await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
      await connection.beginTransaction();
      const tx = new MysqlRepository(connection);
      if (resource === 'loans' || resource === 'returns') await tx.assertActiveAdmin(actorId);
      const data = await operation(tx);
      if (!data.replayed) for (const event of data.auditActions ?? [action]) await tx.audit(actorId, event, resource, data.id);
      await connection.commit();
      return data;
    } catch (error) { await connection.rollback(); throw error; }
    finally { connection.release(); }
  }
  async listDrawers() { const [rows] = await this.pool.execute(`${drawersSelect} ORDER BY id`); return rows; }
  async movementsReady() {
    try {
      await this.pool.execute(`${loanSelect} LIMIT 0`);
      await this.pool.execute(`${returnSelect} LIMIT 0`);
      return true;
    } catch (error) { if (error.code === 'ER_NO_SUCH_TABLE') return false; throw error; }
  }
  async listInventory() {
    const [rows] = await this.pool.execute('SELECT i.id, i.code, i.name, i.category, i.drawer_id AS drawerId, i.quantity, COALESCE(SUM(l.quantity - l.returned_quantity), 0) AS onLoanQuantity FROM items i LEFT JOIN loans l ON l.item_id = i.id GROUP BY i.id ORDER BY i.id');
    return rows.map(row => ({ ...row, onLoanQuantity: Number(row.onLoanQuantity), availableQuantity: row.quantity - Number(row.onLoanQuantity) }));
  }
  async listLoans() {
    const [rows] = await this.pool.execute('SELECT l.id, l.item_id AS itemId, l.user_id AS userId, l.quantity, l.returned_quantity AS returnedQuantity, l.quantity - l.returned_quantity AS remainingQuantity, l.created_at AS createdAt, l.returned_at AS returnedAt, i.name AS itemName, i.code AS itemCode, i.drawer_id AS drawerId, u.username FROM loans l JOIN items i ON i.id = l.item_id JOIN users u ON u.id = l.user_id ORDER BY l.id DESC');
    return rows;
  }
  async listReturns(loanId) {
    const [loan] = await this.pool.execute(`${loanSelect} WHERE id = ?`, [loanId]);
    if (!loan.length) throw new ApiError(404, 'NOT_FOUND', 'Empréstimo não encontrado.');
    const [rows] = await this.pool.execute(`${returnSelect} WHERE loan_id = ? ORDER BY id`, [loanId]);
    return rows;
  }
  async createLoan(input, userId) {
    // Executar exclusivamente dentro de withAudit: o item é o mutex de estoque.
    const [items] = await this.pool.execute(`${itemsSelect} WHERE id = ? FOR UPDATE`, [input.itemId]);
    const [requests] = await this.pool.execute(`${loanSelect} WHERE request_id = ? FOR UPDATE`, [input.requestId]);
    if (sameRequest(requests[0], input, userId, input.itemId, 'itemId')) return { ...requests[0], replayed: true };
    const item = items[0];
    if (!item) throw new ApiError(404, 'NOT_FOUND', 'Item não encontrado.');
    const [drawers] = await this.pool.execute(`${drawersSelect} WHERE id = ? FOR SHARE`, [item.drawerId]);
    // Leitura atual bloqueante evita snapshot anterior após aguardar outra retirada.
    const [pending] = await this.pool.execute('SELECT quantity, returned_quantity AS returnedQuantity FROM loans WHERE item_id = ? FOR UPDATE', [input.itemId]);
    const available = item.quantity - pending.reduce((sum, l) => sum + l.quantity - l.returnedQuantity, 0);
    requireAvailable(item, drawers[0], available, input.quantity);
    const [result] = await this.pool.execute('INSERT INTO loans (item_id, user_id, quantity, request_id) VALUES (?, ?, ?, ?)', [input.itemId, userId, input.quantity, input.requestId]);
    const [rows] = await this.pool.execute(`${loanSelect} WHERE id = ?`, [result.insertId]);
    return { ...rows[0], replayed: false };
  }
  async returnLoan(loanId, input, userId) {
    const [initial] = await this.pool.execute('SELECT item_id AS itemId FROM loans WHERE id = ?', [loanId]);
    if (!initial.length) throw new ApiError(404, 'NOT_FOUND', 'Empréstimo não encontrado.');
    // Mesma ordem da retirada: item antes de empréstimo, incluindo devoluções parciais.
    await this.pool.execute('SELECT id FROM items WHERE id = ? FOR UPDATE', [initial[0].itemId]);
    const [loans] = await this.pool.execute(`${loanSelect} WHERE id = ? FOR UPDATE`, [loanId]);
    const [requests] = await this.pool.execute(`${returnSelect} WHERE request_id = ? FOR UPDATE`, [input.requestId]);
    if (sameRequest(requests[0], input, userId, loanId, 'loanId')) return { ...requests[0], replayed: true };
    requireReturn(loans[0], userId, input.quantity);
    const [result] = await this.pool.execute('INSERT INTO loan_returns (loan_id, user_id, quantity, request_id) VALUES (?, ?, ?, ?)', [loanId, userId, input.quantity, input.requestId]);
    await this.pool.execute('UPDATE loans SET returned_at = CASE WHEN returned_quantity + ? = quantity THEN CURRENT_TIMESTAMP(3) ELSE NULL END, returned_quantity = returned_quantity + ? WHERE id = ?', [input.quantity, input.quantity, loanId]);
    const [rows] = await this.pool.execute(`${returnSelect} WHERE id = ?`, [result.insertId]);
    return { ...rows[0], replayed: false };
  }
  async getDrawer(id) { const [rows] = await this.pool.execute(`${drawersSelect} WHERE id = ?`, [id]); return rows[0] ?? null; }
  async saveDrawer(drawer, create) {
    const { id, name, channel, status } = drawer;
    if (create) {
      await this.pool.execute('INSERT INTO drawers (id, name, channel, status) VALUES (?, ?, ?, ?)', [id, name, channel, status]);
    } else {
      // Como não há exclusão nesta API, a existência não muda entre consulta e update.
      if (!await this.getDrawer(id)) throw new ApiError(404, 'NOT_FOUND', 'Gaveta não encontrada.');
      await this.pool.execute('UPDATE drawers SET name = ?, channel = ?, status = ? WHERE id = ?', [name, channel, status, id]);
    }
    return { ...drawer };
  }
  async listItems() { const [rows] = await this.pool.execute(`${itemsSelect} ORDER BY id`); return rows; }
  async getItem(id) { const [rows] = await this.pool.execute(`${itemsSelect} WHERE id = ?`, [id]); return rows[0] ?? null; }
  async createItem(item) {
    const { code, name, category, drawerId, quantity } = item;
    const [result] = await this.pool.execute(
      'INSERT INTO items (code, name, category, drawer_id, quantity) VALUES (?, ?, ?, ?, ?)',
      [code, name, category, drawerId, quantity]
    );
    return { id: result.insertId, ...item };
  }
}

export function mysqlRepository(env) {
  for (const name of ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
    if (!env[name]) throw new Error(`Defina ${name} no ambiente local.`);
  }
  const port = Number(env.DB_PORT ?? 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('DB_PORT inválida.');
  const pool = mysql.createPool({
    host: env.DB_HOST, port, database: env.DB_NAME,
    user: env.DB_USER, password: env.DB_PASSWORD,
    connectionLimit: 5, connectTimeout: 5000,
    waitForConnections: true, queueLimit: 20,
    charset: 'utf8mb4', multipleStatements: false
  });
  return new MysqlRepository(pool);
}
