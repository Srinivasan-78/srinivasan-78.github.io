/* Serves out/ on a fixed port for the browser tests and for a quick look at
   the production build:  npx tsx scripts/serve-out.ts 4179 */
import { serve } from "./lib/serve";

serve(Number(process.argv[2]) || 4179).then(({ base }) => console.log(`out/ at ${base}`));
