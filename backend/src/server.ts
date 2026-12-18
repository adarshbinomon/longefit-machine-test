import { app } from "./app";
import { pool } from "./config/database";
import { env } from "./config/env";

const server = app.listen(env.PORT, () => {
  console.log("Longefit Backend Server running on port", env.PORT);
});

let shuttingDown = false;
// A busy keep-alive socket can become idle after server.close() starts.
server.on("request", (_req, res) => {
  res.once("finish", () => {
    if (shuttingDown) server.closeIdleConnections();
  });
});

function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}. Finishing active requests.`);

  const deadline = setTimeout(() => {
    console.error("Shutdown timed out after 10 seconds.");
    process.exit(1);
  }, 10_000);
  deadline.unref();

  // Active request handlers may still need a database connection.
  server.close(async (error) => {
    if (error) {
      console.error("HTTP server failed to close", error.message);
      process.exitCode = 1;
    }
    try {
      await pool.end();
      clearTimeout(deadline);
      console.log("Database pool closed.");
    } catch {
      console.error("Database pool failed to close.");
      process.exitCode = 1;
    }
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
