import { env } from './config/env.js';
import { migrate } from './db/migrate.js';
import { createApp } from './app.js';

await migrate();
const app = createApp();
app.listen(env.port, () => console.log(`TimeWise API listening on http://localhost:${env.port}`));
