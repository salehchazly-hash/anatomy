import { TUNERS } from "../kit/tune.mjs";

const [kind, ...rest] = process.argv.slice(2);
const tuner = TUNERS[kind];
if (!tuner || rest.length % 2) {
  console.error(`usage: node scripts/tune.mjs <${Object.keys(TUNERS).join("|")}> --name value ...\n  spring  --settle 0.5 --bounce 0.05\n  follow  --settle 0.8\n  settle  --settle 0.6\n  explode --count 12 --total 1\n  drop    --height 40 --fall 0.35 --bounce 0.4\n  burst   --life 0.6\n  sparks  --reach 30 --life 0.5 --drop 12`);
  process.exit(2);
}
const options = {};
for (let i = 0; i < rest.length; i += 2) options[rest[i].replace(/^--/, "")] = Number(rest[i + 1]);
try {
  console.log(JSON.stringify(tuner(options)));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
