import { text } from 'node:stream/consumers';
import password from '@inquirer/password';

/** Hidden prompt in a terminal, else stdin without its last newline. */
export async function readPassword(): Promise<string> {
  if (process.stdin.isTTY) {
    return password({ message: 'Password:' }, { output: process.stderr });
  }
  return (await text(process.stdin)).replace(/\r?\n$/, '');
}
