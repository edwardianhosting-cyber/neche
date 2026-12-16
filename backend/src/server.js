import 'dotenv/config';
import os from 'node:os';
import app from './app.js';
import { config } from './config/index.js';
import { startCampaignWorker } from './jobs/campaignWorker.js';
import { startEmailWorker } from './jobs/emailWorker.js';

startCampaignWorker();
startEmailWorker();

// Detect a non-loopback LAN IPv4 so the startup log reflects the current Wi-Fi IP.
function lanAddress() {
  for (const iface of Object.values(os.networkInterfaces() || {})) {
    if (!iface) continue;
    for (const addr of iface) {
      if (addr.family === 'IPv4' && !addr.internal && !addr.address.startsWith('127.')) return addr.address;
    }
  }
  return 'localhost';
}

export const server = app.listen(config.port, '0.0.0.0', () => {
  const lan = lanAddress();
  console.log(`Neche's Kitchen API listening on http://0.0.0.0:${config.port} (LAN: http://${lan}:${config.port})`);
});
export default server;
