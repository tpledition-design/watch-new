import http from "node:http";
import { handleRequest, initDataOnce, PORT, HOST } from "./app.mjs";

await initDataOnce();

const server = http.createServer(async (req, res) => {
  await handleRequest(req, res);
});

server.listen(PORT, HOST, () => {
  console.log(`Watch New running at http://${HOST}:${PORT}`);
  console.log(`Admin: http://${HOST}:${PORT}/admin`);
});
