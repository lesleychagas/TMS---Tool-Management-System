import { hashPassword } from '../src/auth.js';
export const password = 'isolated-test-password';
const hash = await hashPassword(password);
export async function seedUsers(repository) {
  await repository.addUser('testadmin', hash, 'admin');
  await repository.addUser('testviewer', hash, 'viewer');
}
