import "dotenv/config";

import app from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";

let server: ReturnType<typeof app.listen> | undefined;

async function startServer(): Promise<void> {
  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    logger.info("Database connection established and verified");

    const listenPort = Number(
      process.env.X_ZOHO_CATALYST_LISTEN_PORT || env.PORT
    );

    server = app.listen(listenPort, "0.0.0.0", () => {
      logger.info(
        {
          port: listenPort,
          environment: env.NODE_ENV,
        },
        "INDIAbids API started"
      );
    });
  } catch (error) {
    logger.fatal(
      {
        err: error,
      },
      "Failed to start INDIAbids API"
    );
    await prisma.$disconnect();
    process.exit(1);
  }
}


async function shutdown(signal:string):Promise<void> {
    logger.info({signal}, "Shutdown signal received");

    if(!server) {
        await prisma.$disconnect();
        process.exit(0);
    }

    server.close(async () => {
        try {
            await prisma.$disconnect();
            logger.info("Database connection closed");
            process.exit(0);
        }catch(error) {
            logger.error (
                 {
                    err:error,
                 },
                 "Error while closing databse connection"
            );
            process.exit(1);
        }
    });
}

process.on("SIGINT", () => {
    void shutdown("SIGINT");
});

process.on("SIGTERM", () =>{
    void shutdown("SIGTERM");
});

void startServer();