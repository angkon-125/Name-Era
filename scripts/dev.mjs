import { spawn, spawnSync } from "node:child_process";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const env = { ...process.env, NAME_ERA_PREVIEW: "1" };

for (const args of [["run", "validate:data"], ["run", "build:index:preview"]]) {
  const result = spawnSync(npm, args, { stdio: "inherit", env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const next = spawn(npm, ["exec", "next", "dev", "-H", "127.0.0.1", "-p", "3000"], { stdio: "inherit", env });
next.on("exit", (code) => process.exit(code ?? 0));
