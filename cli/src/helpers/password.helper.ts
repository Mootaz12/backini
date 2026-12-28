import { text } from 'node:stream/consumers';
import password from '@inquirer/password';

/** Hidden prompt in a terminal, else stdin without its last newline. */
export async function readPassword(message = 'Password:'): Promise<string> {
  if (process.stdin.isTTY) {
    return password({ message }, { output: process.stderr });
  }
  return (await text(process.stdin)).replace(/\r?\n$/, '');
}
