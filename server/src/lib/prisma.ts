import dns from "node:dns";
import { Resolver } from "node:dns/promises";
import net from "node:net";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

const DNS_FALLBACK_CODES = new Set([
  "EAI_AGAIN",
  "ENOTFOUND",
  "EREFUSED",
  "ETIMEOUT",
]);

const fallbackResolver = new Resolver();
fallbackResolver.setServers(["1.1.1.1", "8.8.8.8"]);

/**
 * Resolves database hostnames via system DNS first and falls back to public
 * resolvers if the local router/ISP DNS refuses or drops Neon queries.
 */
const resilientLookup: net.LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, options, (err, address, family) => {
    if (!err || !DNS_FALLBACK_CODES.has(err.code ?? "")) {
      if (options.all) {
        (callback as unknown as (e: NodeJS.ErrnoException | null, addresses: dns.LookupAddress[]) => void)(
          err,
          address as unknown as dns.LookupAddress[]
        );
      } else {
        callback(err, address as string, family);
      }
      return;
    }

    fallbackResolver
      .resolve4(hostname)
      .then((ips) => {
        if (ips.length === 0) {
          callback(err, "", 4);
          return;
        }
        if (options.all) {
          (callback as unknown as (e: NodeJS.ErrnoException | null, addresses: dns.LookupAddress[]) => void)(
            null,
            ips.map((ip) => ({ address: ip, family: 4 }))
          );
        } else {
          callback(null, ips[0], 4);
        }
      })
      .catch(() => {
        callback(err, "", 4);
      });
  });
};

function createResilientPgSocket(): net.Socket {
  const socket = new net.Socket();
  const baseConnect = socket.connect.bind(socket);

  socket.connect = ((...args: unknown[]) => {
    if (typeof args[0] === "number") {
      const port = args[0];
      const host = typeof args[1] === "string" ? args[1] : undefined;
      const listener =
        typeof args[1] === "function"
          ? (args[1] as () => void)
          : typeof args[2] === "function"
            ? (args[2] as () => void)
            : undefined;
      return baseConnect(
        { port, host, lookup: resilientLookup },
        listener
      );
    }

    if (args[0] && typeof args[0] === "object") {
      const opts = args[0] as net.SocketConnectOpts;
      const listener =
        typeof args[1] === "function" ? (args[1] as () => void) : undefined;
      return baseConnect(
        { ...opts, lookup: resilientLookup } as net.SocketConnectOpts,
        listener
      );
    }

    return (baseConnect as (...a: unknown[]) => net.Socket)(...args);
  }) as net.Socket["connect"];

  return socket;
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const adapter = new PrismaPg(
  {
    connectionString: env.DATABASE_URL,
    stream: createResilientPgSocket,
    max: process.env.VERCEL ? 3 : 10,
    idleTimeoutMillis: process.env.VERCEL ? 10_000 : 20_000,
    connectionTimeoutMillis: 15_000,
    keepAlive: true,
  },
  {
    onPoolError: (err) => {
      logger.error({ err }, "Unexpected PostgreSQL pool error");
    },
    onConnectionError: (err) => {
      logger.error({ err }, "Unexpected PostgreSQL connection error");
    },
  }
);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production" || process.env.VERCEL) {
  globalForPrisma.prisma = prisma;
}