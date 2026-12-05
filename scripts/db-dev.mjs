// `npm run db:dev`: the local Turso database server from the lecture
// ("Local development"): `turso dev --db-file dev.db`. Keep it running while you
// work; the app reaches it at http://127.0.0.1:8080 (TURSO_DATABASE_URL in .env).
// Data is kept in dev.db, so it survives restarts.
//
// The Turso CLI runs on macOS and Linux. On Windows it is installed inside WSL,
// so this starts it there (WSL shares localhost with Windows).
import { spawn } from "node:child_process";

// The installer puts the CLI in ~/.turso, which non-interactive shells don't have on PATH.
const command =
  'export PATH="$PATH:$HOME/.turso" && turso dev --db-file dev.db';

const [program, args] =
  process.platform === "win32"
    ? ["wsl", ["--", "sh", "-c", command]]
    : ["sh", ["-c", command]];

const server = spawn(program, args, { stdio: "inherit" });
server.on("exit", (code) => process.exit(code ?? 0));
