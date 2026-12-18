import { execSync } from "child_process";
import dotenv from "dotenv";

export default function setup() {
  dotenv.config({ path: ".env.test", override: true });
  execSync("npx prisma migrate reset --force --skip-seed --skip-generate", {
    stdio: "inherit",
    env: process.env,
  });
}
