/** Preview builds never run schema changes against a configured database. */
const { spawnSync } = require("node:child_process");

function shouldDeploySchema(env) {
  return env.VERCEL_ENV === "production";
}

if (require.main === module) {
  if (!shouldDeploySchema(process.env)) {
    console.log("Schema deploy skipped outside Vercel production.");
  } else {
    // Static command with no input from the environment or untrusted content.
    const run = spawnSync("npm run db:deploy", { shell: true, stdio: "inherit" });
    if (run.error) console.error(run.error.message);
    process.exitCode = run.status ?? 1;
  }
}
module.exports = { shouldDeploySchema };
