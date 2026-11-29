import dotenv from 'dotenv';
import { createApp } from "./app";
import { setupVite, serveStatic, log } from "./vite";

// Load environment variables
dotenv.config();

(async () => {
  const { app, server } = await createApp();

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Serve the app on PORT (default 5000): both the API and the client.
  const port = process.env.PORT || 5000;
  server.listen(port, () => {
    log(`serving on port ${port}`);
  });
})();
