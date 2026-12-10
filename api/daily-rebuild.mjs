import { createDailyRebuildHandler } from '../server/daily-rebuild.mjs';
const handle = createDailyRebuildHandler();
export default { fetch: request => handle(request) };
