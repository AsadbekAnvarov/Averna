import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const script = join(process.cwd(), "scripts", "vercel-deploy-schema.cjs");

describe("Vercel deploy-time schema boundary", () => {
  it.each(["preview", "development", "custom-staging", ""])(
    "does not invoke production SQL in %j",
    (environment) => {
      const output = execFileSync(process.execPath, [script], {
        env: { NODE_ENV: "test", VERCEL_ENV: environment, PATH: "", DATABASE_URL: "must-not-be-used" },
        encoding: "utf8",
      });
      expect(output).toContain("Schema deploy skipped");
    },
  );
});
