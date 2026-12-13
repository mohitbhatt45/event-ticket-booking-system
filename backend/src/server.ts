import { createApp } from './app';
import { loadConfig } from './config';
import { openDatabase } from './db';

const config = loadConfig();
const db = openDatabase(config.databasePath);
const app = createApp({ db, config });

app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});
