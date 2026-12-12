import { existsSync, readdirSync } from "node:fs";
const dir="content"; if(!existsSync(dir)||readdirSync(dir).length===0){ console.log("No content/ courses yet (Phase 3)."); process.exit(0); }
console.log("content present — full validation runs in Phase 3 script");
