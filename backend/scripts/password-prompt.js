import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';

export function passwordPrompt(input = process.stdin, display = process.stdout) {
  let hidden = false, closed = false, pending = null;
  const output = new Writable({ write(chunk, encoding, done) {
    if (!hidden) display.write(chunk, encoding);
    done();
  } });
  const rl = createInterface({ input, output, terminal: Boolean(input.isTTY) });
  rl.on('close', () => {
    closed = true;
    if (pending) pending(new Error('Entrada encerrada. Nenhum usuário foi criado; execute novamente em um terminal interativo.'));
  });
  rl.on('SIGINT', () => rl.close());
  return {
    async ask(label) {
      if (closed) throw new Error('Entrada encerrada. Execute novamente em um terminal interativo.');
      if (pending) throw new Error('Já existe uma pergunta em andamento.');
      display.write(label);
      hidden = true;
      try {
        return await new Promise((resolve, reject) => {
          pending = reject;
          rl.question('', resolve);
        });
      } finally { pending = null; hidden = false; display.write('\n'); }
    },
    close() { rl.close(); }
  };
}
