// Prints the hash of a password, for ADVENT_PASSWORD_HASH or ADVENT_AUTHOR_PASSWORD_HASH.
// Usage: pnpm make-hash            (asks for the password, without showing it)
//        printf %s 'secret' | pnpm make-hash
import { hashPassword, PASSWORD_MAX_LENGTH } from "../auth/password.ts";

/**
 * Reads a line from the terminal without showing it, so the password stays off the
 * screen and out of the scrollback. Backspace erases, Ctrl+C quits.
 */
function readHidden(prompt: string): Promise<string> {
  const { stdin, stderr } = process;
  stderr.write(prompt);
  stdin.setRawMode(true);
  stdin.setEncoding("utf8");
  stdin.resume();
  return new Promise((resolve) => {
    let text = "";
    const finish = () => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stderr.write("\n");
    };
    const onData = (chunk: string) => {
      // An arrow or another special key: an escape sequence, ignored whole.
      if (chunk.startsWith("\u001b")) return;
      for (const char of chunk) {
        if (char === "\r" || char === "\n" || char === "\u0004") {
          finish();
          resolve(text);
          return;
        }
        if (char === "\u0003") {
          finish();
          process.exit(130);
        }
        if (char === "\u007f" || char === "\b") {
          text = Array.from(text).slice(0, -1).join("");
        } else if (char >= " ") {
          text += char;
        }
      }
    };
    stdin.on("data", onData);
  });
}

async function readPassword(): Promise<string> {
  // Piped in: readline would wait for a line end that `printf %s` never sends.
  if (!process.stdin.isTTY) {
    const chunks: Buffer[] = [];
    for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
    return Buffer.concat(chunks)
      .toString("utf8")
      .replace(/\r?\n$/, "");
  }
  return readHidden("Password (hidden): ");
}

const password = await readPassword();
if (password === "" || password.length > PASSWORD_MAX_LENGTH) {
  console.error(
    `The password must hold 1 to ${String(PASSWORD_MAX_LENGTH)} characters.`,
  );
  process.exit(1);
}
console.log(await hashPassword(password));
