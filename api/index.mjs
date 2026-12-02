var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/src/app.ts
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit6 from "express-rate-limit";
import pinoHttp from "pino-http";
import cookieParser from "cookie-parser";
import { randomUUID as randomUUID4 } from "node:crypto";

// server/src/config/env.ts
import "dotenv/config";
import { z } from "zod";
var envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4e3),
  DATABASE_URL: z.string().min(1),
  CORS_ORIGIN: z.string().min(1),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  ACCESS_TOKEN_SECRET: z.string().min(43),
  ACCESS_TOKEN_ISSUER: z.string().min(1),
  ACCESS_TOKEN_AUDIENCE: z.string().min(1),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(5).max(60).default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).positive().default(30),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  RAZORPAY_KEY_ID: z.string().min(1),
  RAZORPAY_KEY_SECRET: z.string().min(1),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(1),
  PAYMENT_ORDER_TTL_MINUTES: z.coerce.number().int().min(5).max(60).default(30),
  REDIS_URL: z.string().default("redis://127.0.0.1:6379"),
  REDIS_SOCKET_PATH: z.string().optional(),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).optional(),
  COOKIE_SECURE: z.enum(["true", "false"]).optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().url().optional(),
  FRONTEND_URL: z.string().url().optional(),
  SENTRY_DSN: z.string().url().optional()
});
var env = envSchema.parse(process.env);

// server/src/lib/logger.ts
import pino from "pino";
var logger = pino({
  level: env.LOG_LEVEL,
  redact: [
    "req.headers.authorization",
    "req.headers.cookie",
    "req.headers['x-manage-token']",
    "password",
    "token",
    "manageToken",
    "accessToken",
    "refreshToken",
    "googleId",
    "RAZORPAY_KEY_SECRET",
    "RAZORPAY_WEBHOOK_SECRET"
  ],
  base: {
    service: "INDIAbids-api",
    environment: env.NODE_ENV
  }
});

// server/src/routes/health.routes.ts
import { Router } from "express";

// server/src/lib/prisma.ts
import dns from "node:dns";
import { Resolver } from "node:dns/promises";
import net from "node:net";
import { PrismaPg } from "@prisma/adapter-pg";

// server/src/generated/prisma/client.ts
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import "@prisma/client/runtime/client";

// server/src/generated/prisma/internal/class.ts
import * as runtime from "@prisma/client/runtime/client";
var config = {
  "previewFeatures": [],
  "clientVersion": "7.10.0",
  "engineVersion": "0edf323efd1d98336f3f0a68684b56f689b900d3",
  "activeProvider": "postgresql",
  "inlineSchema": '// This is your Prisma schema file,\n// learn more about it in the docs: https://pris.ly/d/prisma-schema\n\ngenerator client {\n  provider = "prisma-client"\n  output   = "../server/src/generated/prisma"\n}\n\ndatasource db {\n  provider = "postgresql"\n}\n\nenum UserRole {\n  USER\n  ADMIN\n}\n\nenum UserStatus {\n  ACTIVE\n  SUSPENDED\n}\n\nenum BusinessStatus {\n  PENDING\n  ACTIVE\n  SUSPENDED\n  REJECTED\n}\n\nenum BoardScope {\n  NATIONAL\n  STATE\n}\n\nenum BoardStatus {\n  ACTIVE\n  PAUSED\n  ARCHIVED\n}\n\nenum PaymentStatus {\n  CREATED\n  PENDING\n  SUCCEEDED\n  FAILED\n  REFUND_PENDING\n  REFUNDED\n}\n\nenum BidStatus {\n  PENDING\n  ACTIVE\n  REVERSED\n}\n\nenum WebhookEventStatus {\n  PROCESSED\n  IGNORED\n}\n\nmodel User {\n  id           String     @id @default(uuid())\n  email        String     @unique\n  name         String?\n  passwordHash String?\n  googleId     String?    @unique\n  role         UserRole   @default(USER)\n  status       UserStatus @default(ACTIVE)\n\n  businesses Business[]\n  sessions   AuthSession[]\n  payments   Payment[]\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  @@index([status])\n}\n\nmodel Category {\n  id          String  @id @default(uuid())\n  name        String\n  slug        String  @unique\n  description String?\n\n  businesses Business[]\n  boards     Board[]\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n}\n\nmodel Business {\n  id              String  @id @default(uuid())\n  ownerId         String?\n  manageTokenHash String? @unique\n  categoryId      String\n\n  name        String\n  slug        String  @unique\n  description String?\n\n  website      String?\n  contactEmail String?\n  contactPhone String?\n  logoUrl      String?\n\n  country String  @default("IN")\n  state   String?\n  city    String?\n\n  status BusinessStatus @default(ACTIVE)\n\n  owner    User?    @relation(fields: [ownerId], references: [id], onDelete: SetNull)\n  category Category @relation(fields: [categoryId], references: [id])\n\n  memberships BoardMembership[]\n  payments    Payment[]\n  clicks      Click[]\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  @@index([ownerId])\n  @@index([categoryId])\n  @@index([status])\n  @@index([manageTokenHash])\n  @@index([city, state, country])\n}\n\nmodel Board {\n  id         String     @id @default(uuid())\n  categoryId String\n  key        String     @unique\n  name       String\n  scope      BoardScope @default(NATIONAL)\n\n  country String? @default("IN")\n  state   String?\n  city    String?\n\n  minBidPaise       BigInt @default(10000)\n  bidIncrementPaise BigInt @default(100)\n\n  status BoardStatus @default(ACTIVE)\n\n  category Category @relation(fields: [categoryId], references: [id])\n\n  memberships BoardMembership[]\n  clicks      Click[]\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  @@index([categoryId])\n  @@index([scope, state])\n  @@index([status])\n}\n\nmodel BoardMembership {\n  id String @id @default(uuid())\n\n  businessId String\n  boardId    String\n\n  totalSpendPaise BigInt    @default(0)\n  lastBidAt       DateTime?\n\n  business Business @relation(fields: [businessId], references: [id], onDelete: Cascade)\n  board    Board    @relation(fields: [boardId], references: [id], onDelete: Cascade)\n\n  bids     Bid[]\n  payments Payment[]\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  @@unique([businessId, boardId])\n  @@index([businessId])\n  @@index([boardId])\n}\n\nmodel Payment {\n  id String @id @default(uuid())\n\n  businessId    String\n  membershipId  String\n  initiatedById String?\n\n  provider          String  @default("razorpay")\n  providerOrderId   String? @unique\n  providerPaymentId String? @unique\n\n  idempotencyKey String @unique\n\n  amountPaise BigInt\n  currency    String @default("INR")\n\n  status PaymentStatus @default(CREATED)\n\n  failureReason String?\n\n  providerRefundId String?\n  refundReason     String?\n  refundedAt       DateTime?\n\n  expiresAt DateTime?\n\n  business    Business        @relation(fields: [businessId], references: [id], onDelete: Cascade)\n  membership  BoardMembership @relation(fields: [membershipId], references: [id], onDelete: Cascade)\n  initiatedBy User?           @relation(fields: [initiatedById], references: [id], onDelete: SetNull)\n\n  bid Bid?\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  @@index([businessId])\n  @@index([membershipId])\n  @@index([initiatedById])\n  @@index([status])\n  @@index([expiresAt])\n}\n\nmodel Bid {\n  id String @id @default(uuid())\n\n  membershipId String\n  paymentId    String @unique\n\n  amountPaise BigInt\n  status      BidStatus @default(ACTIVE)\n\n  membership BoardMembership @relation(fields: [membershipId], references: [id], onDelete: Cascade)\n  payment    Payment         @relation(fields: [paymentId], references: [id], onDelete: Cascade)\n\n  createdAt DateTime @default(now())\n\n  @@index([membershipId, status])\n}\n\nmodel Click {\n  id String @id @default(uuid())\n\n  businessId String\n  boardId    String\n\n  business Business @relation(fields: [businessId], references: [id], onDelete: Cascade)\n  board    Board    @relation(fields: [boardId], references: [id], onDelete: Cascade)\n\n  createdAt DateTime @default(now())\n\n  @@index([businessId, createdAt])\n  @@index([boardId, createdAt])\n}\n\nmodel AuthSession {\n  id        String @id @default(uuid())\n  userId    String\n  tokenHash String @unique\n  familyId  String @default(uuid())\n\n  expiresAt  DateTime\n  revokedAt  DateTime?\n  lastUsedAt DateTime?\n\n  user User @relation(fields: [userId], references: [id], onDelete: Cascade)\n\n  createdAt DateTime @default(now())\n\n  @@index([userId])\n  @@index([familyId])\n  @@index([expiresAt])\n}\n\nmodel PaymentWebhookEvent {\n  id String @id @default(uuid())\n\n  provider  String\n  eventId   String\n  eventType String\n\n  providerOrderId   String?\n  providerPaymentId String?\n\n  status WebhookEventStatus\n\n  processedAt DateTime?\n  createdAt   DateTime  @default(now())\n\n  @@unique([provider, eventId])\n  @@index([providerOrderId])\n  @@index([providerPaymentId])\n}\n',
  "runtimeDataModel": {
    "models": {},
    "enums": {},
    "types": {}
  },
  "parameterizationSchema": {
    "strings": [],
    "graph": ""
  }
};
config.runtimeDataModel = JSON.parse('{"models":{"User":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"email","kind":"scalar","type":"String"},{"name":"name","kind":"scalar","type":"String"},{"name":"passwordHash","kind":"scalar","type":"String"},{"name":"googleId","kind":"scalar","type":"String"},{"name":"role","kind":"enum","type":"UserRole"},{"name":"status","kind":"enum","type":"UserStatus"},{"name":"businesses","kind":"object","type":"Business","relationName":"BusinessToUser"},{"name":"sessions","kind":"object","type":"AuthSession","relationName":"AuthSessionToUser"},{"name":"payments","kind":"object","type":"Payment","relationName":"PaymentToUser"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"Category":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"name","kind":"scalar","type":"String"},{"name":"slug","kind":"scalar","type":"String"},{"name":"description","kind":"scalar","type":"String"},{"name":"businesses","kind":"object","type":"Business","relationName":"BusinessToCategory"},{"name":"boards","kind":"object","type":"Board","relationName":"BoardToCategory"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"Business":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"ownerId","kind":"scalar","type":"String"},{"name":"manageTokenHash","kind":"scalar","type":"String"},{"name":"categoryId","kind":"scalar","type":"String"},{"name":"name","kind":"scalar","type":"String"},{"name":"slug","kind":"scalar","type":"String"},{"name":"description","kind":"scalar","type":"String"},{"name":"website","kind":"scalar","type":"String"},{"name":"contactEmail","kind":"scalar","type":"String"},{"name":"contactPhone","kind":"scalar","type":"String"},{"name":"logoUrl","kind":"scalar","type":"String"},{"name":"country","kind":"scalar","type":"String"},{"name":"state","kind":"scalar","type":"String"},{"name":"city","kind":"scalar","type":"String"},{"name":"status","kind":"enum","type":"BusinessStatus"},{"name":"owner","kind":"object","type":"User","relationName":"BusinessToUser"},{"name":"category","kind":"object","type":"Category","relationName":"BusinessToCategory"},{"name":"memberships","kind":"object","type":"BoardMembership","relationName":"BoardMembershipToBusiness"},{"name":"payments","kind":"object","type":"Payment","relationName":"BusinessToPayment"},{"name":"clicks","kind":"object","type":"Click","relationName":"BusinessToClick"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"Board":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"categoryId","kind":"scalar","type":"String"},{"name":"key","kind":"scalar","type":"String"},{"name":"name","kind":"scalar","type":"String"},{"name":"scope","kind":"enum","type":"BoardScope"},{"name":"country","kind":"scalar","type":"String"},{"name":"state","kind":"scalar","type":"String"},{"name":"city","kind":"scalar","type":"String"},{"name":"minBidPaise","kind":"scalar","type":"BigInt"},{"name":"bidIncrementPaise","kind":"scalar","type":"BigInt"},{"name":"status","kind":"enum","type":"BoardStatus"},{"name":"category","kind":"object","type":"Category","relationName":"BoardToCategory"},{"name":"memberships","kind":"object","type":"BoardMembership","relationName":"BoardToBoardMembership"},{"name":"clicks","kind":"object","type":"Click","relationName":"BoardToClick"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"BoardMembership":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"businessId","kind":"scalar","type":"String"},{"name":"boardId","kind":"scalar","type":"String"},{"name":"totalSpendPaise","kind":"scalar","type":"BigInt"},{"name":"lastBidAt","kind":"scalar","type":"DateTime"},{"name":"business","kind":"object","type":"Business","relationName":"BoardMembershipToBusiness"},{"name":"board","kind":"object","type":"Board","relationName":"BoardToBoardMembership"},{"name":"bids","kind":"object","type":"Bid","relationName":"BidToBoardMembership"},{"name":"payments","kind":"object","type":"Payment","relationName":"BoardMembershipToPayment"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"Payment":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"businessId","kind":"scalar","type":"String"},{"name":"membershipId","kind":"scalar","type":"String"},{"name":"initiatedById","kind":"scalar","type":"String"},{"name":"provider","kind":"scalar","type":"String"},{"name":"providerOrderId","kind":"scalar","type":"String"},{"name":"providerPaymentId","kind":"scalar","type":"String"},{"name":"idempotencyKey","kind":"scalar","type":"String"},{"name":"amountPaise","kind":"scalar","type":"BigInt"},{"name":"currency","kind":"scalar","type":"String"},{"name":"status","kind":"enum","type":"PaymentStatus"},{"name":"failureReason","kind":"scalar","type":"String"},{"name":"providerRefundId","kind":"scalar","type":"String"},{"name":"refundReason","kind":"scalar","type":"String"},{"name":"refundedAt","kind":"scalar","type":"DateTime"},{"name":"expiresAt","kind":"scalar","type":"DateTime"},{"name":"business","kind":"object","type":"Business","relationName":"BusinessToPayment"},{"name":"membership","kind":"object","type":"BoardMembership","relationName":"BoardMembershipToPayment"},{"name":"initiatedBy","kind":"object","type":"User","relationName":"PaymentToUser"},{"name":"bid","kind":"object","type":"Bid","relationName":"BidToPayment"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"Bid":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"membershipId","kind":"scalar","type":"String"},{"name":"paymentId","kind":"scalar","type":"String"},{"name":"amountPaise","kind":"scalar","type":"BigInt"},{"name":"status","kind":"enum","type":"BidStatus"},{"name":"membership","kind":"object","type":"BoardMembership","relationName":"BidToBoardMembership"},{"name":"payment","kind":"object","type":"Payment","relationName":"BidToPayment"},{"name":"createdAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"Click":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"businessId","kind":"scalar","type":"String"},{"name":"boardId","kind":"scalar","type":"String"},{"name":"business","kind":"object","type":"Business","relationName":"BusinessToClick"},{"name":"board","kind":"object","type":"Board","relationName":"BoardToClick"},{"name":"createdAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"AuthSession":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"tokenHash","kind":"scalar","type":"String"},{"name":"familyId","kind":"scalar","type":"String"},{"name":"expiresAt","kind":"scalar","type":"DateTime"},{"name":"revokedAt","kind":"scalar","type":"DateTime"},{"name":"lastUsedAt","kind":"scalar","type":"DateTime"},{"name":"user","kind":"object","type":"User","relationName":"AuthSessionToUser"},{"name":"createdAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"PaymentWebhookEvent":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"provider","kind":"scalar","type":"String"},{"name":"eventId","kind":"scalar","type":"String"},{"name":"eventType","kind":"scalar","type":"String"},{"name":"providerOrderId","kind":"scalar","type":"String"},{"name":"providerPaymentId","kind":"scalar","type":"String"},{"name":"status","kind":"enum","type":"WebhookEventStatus"},{"name":"processedAt","kind":"scalar","type":"DateTime"},{"name":"createdAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null}},"enums":{},"types":{}}');
config.parameterizationSchema = {
  strings: JSON.parse('["where","orderBy","cursor","owner","businesses","category","business","board","membership","initiatedBy","bid","payment","bids","payments","_count","memberships","clicks","boards","user","sessions","User.findUnique","User.findUniqueOrThrow","User.findFirst","User.findFirstOrThrow","User.findMany","data","User.createOne","User.createMany","User.createManyAndReturn","User.updateOne","User.updateMany","User.updateManyAndReturn","create","update","User.upsertOne","User.deleteOne","User.deleteMany","having","_min","_max","User.groupBy","User.aggregate","Category.findUnique","Category.findUniqueOrThrow","Category.findFirst","Category.findFirstOrThrow","Category.findMany","Category.createOne","Category.createMany","Category.createManyAndReturn","Category.updateOne","Category.updateMany","Category.updateManyAndReturn","Category.upsertOne","Category.deleteOne","Category.deleteMany","Category.groupBy","Category.aggregate","Business.findUnique","Business.findUniqueOrThrow","Business.findFirst","Business.findFirstOrThrow","Business.findMany","Business.createOne","Business.createMany","Business.createManyAndReturn","Business.updateOne","Business.updateMany","Business.updateManyAndReturn","Business.upsertOne","Business.deleteOne","Business.deleteMany","Business.groupBy","Business.aggregate","Board.findUnique","Board.findUniqueOrThrow","Board.findFirst","Board.findFirstOrThrow","Board.findMany","Board.createOne","Board.createMany","Board.createManyAndReturn","Board.updateOne","Board.updateMany","Board.updateManyAndReturn","Board.upsertOne","Board.deleteOne","Board.deleteMany","_avg","_sum","Board.groupBy","Board.aggregate","BoardMembership.findUnique","BoardMembership.findUniqueOrThrow","BoardMembership.findFirst","BoardMembership.findFirstOrThrow","BoardMembership.findMany","BoardMembership.createOne","BoardMembership.createMany","BoardMembership.createManyAndReturn","BoardMembership.updateOne","BoardMembership.updateMany","BoardMembership.updateManyAndReturn","BoardMembership.upsertOne","BoardMembership.deleteOne","BoardMembership.deleteMany","BoardMembership.groupBy","BoardMembership.aggregate","Payment.findUnique","Payment.findUniqueOrThrow","Payment.findFirst","Payment.findFirstOrThrow","Payment.findMany","Payment.createOne","Payment.createMany","Payment.createManyAndReturn","Payment.updateOne","Payment.updateMany","Payment.updateManyAndReturn","Payment.upsertOne","Payment.deleteOne","Payment.deleteMany","Payment.groupBy","Payment.aggregate","Bid.findUnique","Bid.findUniqueOrThrow","Bid.findFirst","Bid.findFirstOrThrow","Bid.findMany","Bid.createOne","Bid.createMany","Bid.createManyAndReturn","Bid.updateOne","Bid.updateMany","Bid.updateManyAndReturn","Bid.upsertOne","Bid.deleteOne","Bid.deleteMany","Bid.groupBy","Bid.aggregate","Click.findUnique","Click.findUniqueOrThrow","Click.findFirst","Click.findFirstOrThrow","Click.findMany","Click.createOne","Click.createMany","Click.createManyAndReturn","Click.updateOne","Click.updateMany","Click.updateManyAndReturn","Click.upsertOne","Click.deleteOne","Click.deleteMany","Click.groupBy","Click.aggregate","AuthSession.findUnique","AuthSession.findUniqueOrThrow","AuthSession.findFirst","AuthSession.findFirstOrThrow","AuthSession.findMany","AuthSession.createOne","AuthSession.createMany","AuthSession.createManyAndReturn","AuthSession.updateOne","AuthSession.updateMany","AuthSession.updateManyAndReturn","AuthSession.upsertOne","AuthSession.deleteOne","AuthSession.deleteMany","AuthSession.groupBy","AuthSession.aggregate","PaymentWebhookEvent.findUnique","PaymentWebhookEvent.findUniqueOrThrow","PaymentWebhookEvent.findFirst","PaymentWebhookEvent.findFirstOrThrow","PaymentWebhookEvent.findMany","PaymentWebhookEvent.createOne","PaymentWebhookEvent.createMany","PaymentWebhookEvent.createManyAndReturn","PaymentWebhookEvent.updateOne","PaymentWebhookEvent.updateMany","PaymentWebhookEvent.updateManyAndReturn","PaymentWebhookEvent.upsertOne","PaymentWebhookEvent.deleteOne","PaymentWebhookEvent.deleteMany","PaymentWebhookEvent.groupBy","PaymentWebhookEvent.aggregate","AND","OR","NOT","id","provider","eventId","eventType","providerOrderId","providerPaymentId","WebhookEventStatus","status","processedAt","createdAt","equals","in","notIn","lt","lte","gt","gte","not","contains","startsWith","endsWith","provider_eventId","userId","tokenHash","familyId","expiresAt","revokedAt","lastUsedAt","businessId","boardId","membershipId","paymentId","amountPaise","BidStatus","initiatedById","idempotencyKey","currency","PaymentStatus","failureReason","providerRefundId","refundReason","refundedAt","updatedAt","totalSpendPaise","lastBidAt","categoryId","key","name","BoardScope","scope","country","state","city","minBidPaise","bidIncrementPaise","BoardStatus","ownerId","manageTokenHash","slug","description","website","contactEmail","contactPhone","logoUrl","BusinessStatus","every","some","none","email","passwordHash","googleId","UserRole","role","UserStatus","businessId_boardId","is","isNot","connectOrCreate","upsert","disconnect","delete","connect","createMany","set","updateMany","deleteMany","increment","decrement","multiply","divide"]'),
  graph: "vgVeoAEPBAAAzwIAIA0AAOkCACATAADzAgAgvAEAAPACADC9AQAABwAQvgEAAPACADC_AQEAAAABxgEAAPICiQIiyAFAALECACHpAUAAsQIAIe4BAQCuAgAhgwIBAAAAAYQCAQCuAgAhhQIBAAAAAYcCAADxAocCIgEAAAABACAZAwAA4QIAIAUAAO0CACANAADpAgAgDwAA7gIAIBAAAO8CACC8AQAA9AIAML0BAAADABC-AQAA9AIAML8BAQCtAgAhxgEAAPUCgAIiyAFAALECACHpAUAAsQIAIewBAQCtAgAh7gEBAK0CACHxAQEArQIAIfIBAQCuAgAh8wEBAK4CACH3AQEArgIAIfgBAQCuAgAh-QEBAK0CACH6AQEArgIAIfsBAQCuAgAh_AEBAK4CACH9AQEArgIAIf4BAQCuAgAhDgMAAOgEACAFAADvBAAgDQAA5wQAIA8AAPAEACAQAADxBAAg8gEAAPYCACDzAQAA9gIAIPcBAAD2AgAg-AEAAPYCACD6AQAA9gIAIPsBAAD2AgAg_AEAAPYCACD9AQAA9gIAIP4BAAD2AgAgGQMAAOECACAFAADtAgAgDQAA6QIAIA8AAO4CACAQAADvAgAgvAEAAPQCADC9AQAAAwAQvgEAAPQCADC_AQEAAAABxgEAAPUCgAIiyAFAALECACHpAUAAsQIAIewBAQCtAgAh7gEBAK0CACHxAQEArQIAIfIBAQCuAgAh8wEBAK4CACH3AQEArgIAIfgBAQAAAAH5AQEAAAAB-gEBAK4CACH7AQEArgIAIfwBAQCuAgAh_QEBAK4CACH-AQEArgIAIQMAAAADACABAAAEADACAAAFACAPBAAAzwIAIA0AAOkCACATAADzAgAgvAEAAPACADC9AQAABwAQvgEAAPACADC_AQEArQIAIcYBAADyAokCIsgBQACxAgAh6QFAALECACHuAQEArgIAIYMCAQCtAgAhhAIBAK4CACGFAgEArgIAIYcCAADxAocCIgEAAAAHACADAAAAAwAgAQAABAAwAgAABQAgEwUAAO0CACAPAADuAgAgEAAA7wIAILwBAADqAgAwvQEAAAoAEL4BAADqAgAwvwEBAK0CACHGAQAA7AL3ASLIAUAAsQIAIekBQACxAgAh7AEBAK0CACHtAQEArQIAIe4BAQCtAgAh8AEAAOsC8AEi8QEBAK4CACHyAQEArgIAIfMBAQCuAgAh9AEEAN4CACH1AQQA3gIAIQYFAADvBAAgDwAA8AQAIBAAAPEEACDxAQAA9gIAIPIBAAD2AgAg8wEAAPYCACATBQAA7QIAIA8AAO4CACAQAADvAgAgvAEAAOoCADC9AQAACgAQvgEAAOoCADC_AQEAAAABxgEAAOwC9wEiyAFAALECACHpAUAAsQIAIewBAQCtAgAh7QEBAAAAAe4BAQCtAgAh8AEAAOsC8AEi8QEBAK4CACHyAQEArgIAIfMBAQCuAgAh9AEEAN4CACH1AQQA3gIAIQMAAAAKACABAAALADACAAAMACAOBgAA2wIAIAcAANwCACAMAADoAgAgDQAA6QIAILwBAADnAgAwvQEAAA4AEL4BAADnAgAwvwEBAK0CACHIAUAAsQIAIdsBAQCtAgAh3AEBAK0CACHpAUAAsQIAIeoBBADeAgAh6wFAALACACEFBgAA6QQAIAcAAOoEACAMAADuBAAgDQAA5wQAIOsBAAD2AgAgDwYAANsCACAHAADcAgAgDAAA6AIAIA0AAOkCACC8AQAA5wIAML0BAAAOABC-AQAA5wIAML8BAQAAAAHIAUAAsQIAIdsBAQCtAgAh3AEBAK0CACHpAUAAsQIAIeoBBADeAgAh6wFAALACACGJAgAA5gIAIAMAAAAOACABAAAPADACAAAQACALCAAA4AIAIAsAAOUCACC8AQAA4wIAML0BAAASABC-AQAA4wIAML8BAQCtAgAhxgEAAOQC4QEiyAFAALECACHdAQEArQIAId4BAQCtAgAh3wEEAN4CACECCAAA6wQAIAsAAO0EACALCAAA4AIAIAsAAOUCACC8AQAA4wIAML0BAAASABC-AQAA4wIAML8BAQAAAAHGAQAA5ALhASLIAUAAsQIAId0BAQCtAgAh3gEBAAAAAd8BBADeAgAhAwAAABIAIAEAABMAMAIAABQAIAEAAAAHACABAAAAEgAgGQYAANsCACAIAADgAgAgCQAA4QIAIAoAAOICACC8AQAA3QIAML0BAAAYABC-AQAA3QIAML8BAQCtAgAhwAEBAK0CACHDAQEArgIAIcQBAQCuAgAhxgEAAN8C5QEiyAFAALECACHYAUAAsAIAIdsBAQCtAgAh3QEBAK0CACHfAQQA3gIAIeEBAQCuAgAh4gEBAK0CACHjAQEArQIAIeUBAQCuAgAh5gEBAK4CACHnAQEArgIAIegBQACwAgAh6QFAALECACEMBgAA6QQAIAgAAOsEACAJAADoBAAgCgAA7AQAIMMBAAD2AgAgxAEAAPYCACDYAQAA9gIAIOEBAAD2AgAg5QEAAPYCACDmAQAA9gIAIOcBAAD2AgAg6AEAAPYCACAZBgAA2wIAIAgAAOACACAJAADhAgAgCgAA4gIAILwBAADdAgAwvQEAABgAEL4BAADdAgAwvwEBAAAAAcABAQCtAgAhwwEBAAAAAcQBAQAAAAHGAQAA3wLlASLIAUAAsQIAIdgBQACwAgAh2wEBAK0CACHdAQEArQIAId8BBADeAgAh4QEBAK4CACHiAQEAAAAB4wEBAK0CACHlAQEArgIAIeYBAQCuAgAh5wEBAK4CACHoAUAAsAIAIekBQACxAgAhAwAAABgAIAEAABkAMAIAABoAIAEAAAASACABAAAAGAAgCQYAANsCACAHAADcAgAgvAEAANoCADC9AQAAHgAQvgEAANoCADC_AQEArQIAIcgBQACxAgAh2wEBAK0CACHcAQEArQIAIQIGAADpBAAgBwAA6gQAIAkGAADbAgAgBwAA3AIAILwBAADaAgAwvQEAAB4AEL4BAADaAgAwvwEBAAAAAcgBQACxAgAh2wEBAK0CACHcAQEArQIAIQMAAAAeACABAAAfADACAAAgACABAAAADgAgAQAAAB4AIAEAAAADACABAAAACgAgAwAAAA4AIAEAAA8AMAIAABAAIAMAAAAYACABAAAZADACAAAaACADAAAAHgAgAQAAHwAwAgAAIAAgAQAAAA4AIAEAAAAYACABAAAAHgAgDBIAANkCACC8AQAA2AIAML0BAAAsABC-AQAA2AIAML8BAQCtAgAhyAFAALECACHVAQEArQIAIdYBAQCtAgAh1wEBAK0CACHYAUAAsQIAIdkBQACwAgAh2gFAALACACEDEgAA6AQAINkBAAD2AgAg2gEAAPYCACAMEgAA2QIAILwBAADYAgAwvQEAACwAEL4BAADYAgAwvwEBAAAAAcgBQACxAgAh1QEBAK0CACHWAQEAAAAB1wEBAK0CACHYAUAAsQIAIdkBQACwAgAh2gFAALACACEDAAAALAAgAQAALQAwAgAALgAgAwAAABgAIAEAABkAMAIAABoAIAEAAAADACABAAAALAAgAQAAABgAIAEAAAABACAGBAAAuwQAIA0AAOcEACATAADmBAAg7gEAAPYCACCEAgAA9gIAIIUCAAD2AgAgAwAAAAcAIAEAADUAMAIAAAEAIAMAAAAHACABAAA1ADACAAABACADAAAABwAgAQAANQAwAgAAAQAgDAQAAOMEACANAADlBAAgEwAA5AQAIL8BAQAAAAHGAQAAAIkCAsgBQAAAAAHpAUAAAAAB7gEBAAAAAYMCAQAAAAGEAgEAAAABhQIBAAAAAYcCAAAAhwICARkAADkAIAm_AQEAAAABxgEAAACJAgLIAUAAAAAB6QFAAAAAAe4BAQAAAAGDAgEAAAABhAIBAAAAAYUCAQAAAAGHAgAAAIcCAgEZAAA7ADABGQAAOwAwDAQAAMIEACANAADEBAAgEwAAwwQAIL8BAQD6AgAhxgEAAMEEiQIiyAFAAP4CACHpAUAA_gIAIe4BAQD7AgAhgwIBAPoCACGEAgEA-wIAIYUCAQD7AgAhhwIAAMAEhwIiAgAAAAEAIBkAAD4AIAm_AQEA-gIAIcYBAADBBIkCIsgBQAD-AgAh6QFAAP4CACHuAQEA-wIAIYMCAQD6AgAhhAIBAPsCACGFAgEA-wIAIYcCAADABIcCIgIAAAAHACAZAABAACACAAAABwAgGQAAQAAgAwAAAAEAICAAADkAICEAAD4AIAEAAAABACABAAAABwAgBg4AAL0EACAmAAC_BAAgJwAAvgQAIO4BAAD2AgAghAIAAPYCACCFAgAA9gIAIAy8AQAA0QIAML0BAABHABC-AQAA0QIAML8BAQCbAgAhxgEAANMCiQIiyAFAAJ8CACHpAUAAnwIAIe4BAQCcAgAhgwIBAJsCACGEAgEAnAIAIYUCAQCcAgAhhwIAANIChwIiAwAAAAcAIAEAAEYAMCUAAEcAIAMAAAAHACABAAA1ADACAAABACALBAAAzwIAIBEAANACACC8AQAAzgIAML0BAABNABC-AQAAzgIAML8BAQAAAAHIAUAAsQIAIekBQACxAgAh7gEBAK0CACH5AQEAAAAB-gEBAK4CACEBAAAASgAgAQAAAEoAIAsEAADPAgAgEQAA0AIAILwBAADOAgAwvQEAAE0AEL4BAADOAgAwvwEBAK0CACHIAUAAsQIAIekBQACxAgAh7gEBAK0CACH5AQEArQIAIfoBAQCuAgAhAwQAALsEACARAAC8BAAg-gEAAPYCACADAAAATQAgAQAATgAwAgAASgAgAwAAAE0AIAEAAE4AMAIAAEoAIAMAAABNACABAABOADACAABKACAIBAAAuQQAIBEAALoEACC_AQEAAAAByAFAAAAAAekBQAAAAAHuAQEAAAAB-QEBAAAAAfoBAQAAAAEBGQAAUgAgBr8BAQAAAAHIAUAAAAAB6QFAAAAAAe4BAQAAAAH5AQEAAAAB-gEBAAAAAQEZAABUADABGQAAVAAwCAQAAJ8EACARAACgBAAgvwEBAPoCACHIAUAA_gIAIekBQAD-AgAh7gEBAPoCACH5AQEA-gIAIfoBAQD7AgAhAgAAAEoAIBkAAFcAIAa_AQEA-gIAIcgBQAD-AgAh6QFAAP4CACHuAQEA-gIAIfkBAQD6AgAh-gEBAPsCACECAAAATQAgGQAAWQAgAgAAAE0AIBkAAFkAIAMAAABKACAgAABSACAhAABXACABAAAASgAgAQAAAE0AIAQOAACcBAAgJgAAngQAICcAAJ0EACD6AQAA9gIAIAm8AQAAzQIAML0BAABgABC-AQAAzQIAML8BAQCbAgAhyAFAAJ8CACHpAUAAnwIAIe4BAQCbAgAh-QEBAJsCACH6AQEAnAIAIQMAAABNACABAABfADAlAABgACADAAAATQAgAQAATgAwAgAASgAgAQAAAAUAIAEAAAAFACADAAAAAwAgAQAABAAwAgAABQAgAwAAAAMAIAEAAAQAMAIAAAUAIAMAAAADACABAAAEADACAAAFACAWAwAAlwQAIAUAAJgEACANAACaBAAgDwAAmQQAIBAAAJsEACC_AQEAAAABxgEAAACAAgLIAUAAAAAB6QFAAAAAAewBAQAAAAHuAQEAAAAB8QEBAAAAAfIBAQAAAAHzAQEAAAAB9wEBAAAAAfgBAQAAAAH5AQEAAAAB-gEBAAAAAfsBAQAAAAH8AQEAAAAB_QEBAAAAAf4BAQAAAAEBGQAAaAAgEb8BAQAAAAHGAQAAAIACAsgBQAAAAAHpAUAAAAAB7AEBAAAAAe4BAQAAAAHxAQEAAAAB8gEBAAAAAfMBAQAAAAH3AQEAAAAB-AEBAAAAAfkBAQAAAAH6AQEAAAAB-wEBAAAAAfwBAQAAAAH9AQEAAAAB_gEBAAAAAQEZAABqADABGQAAagAwAQAAAAcAIBYDAAD3AwAgBQAA-AMAIA0AAPoDACAPAAD5AwAgEAAA-wMAIL8BAQD6AgAhxgEAAPYDgAIiyAFAAP4CACHpAUAA_gIAIewBAQD6AgAh7gEBAPoCACHxAQEA-gIAIfIBAQD7AgAh8wEBAPsCACH3AQEA-wIAIfgBAQD7AgAh-QEBAPoCACH6AQEA-wIAIfsBAQD7AgAh_AEBAPsCACH9AQEA-wIAIf4BAQD7AgAhAgAAAAUAIBkAAG4AIBG_AQEA-gIAIcYBAAD2A4ACIsgBQAD-AgAh6QFAAP4CACHsAQEA-gIAIe4BAQD6AgAh8QEBAPoCACHyAQEA-wIAIfMBAQD7AgAh9wEBAPsCACH4AQEA-wIAIfkBAQD6AgAh-gEBAPsCACH7AQEA-wIAIfwBAQD7AgAh_QEBAPsCACH-AQEA-wIAIQIAAAADACAZAABwACACAAAAAwAgGQAAcAAgAQAAAAcAIAMAAAAFACAgAABoACAhAABuACABAAAABQAgAQAAAAMAIAwOAADzAwAgJgAA9QMAICcAAPQDACDyAQAA9gIAIPMBAAD2AgAg9wEAAPYCACD4AQAA9gIAIPoBAAD2AgAg-wEAAPYCACD8AQAA9gIAIP0BAAD2AgAg_gEAAPYCACAUvAEAAMkCADC9AQAAeAAQvgEAAMkCADC_AQEAmwIAIcYBAADKAoACIsgBQACfAgAh6QFAAJ8CACHsAQEAmwIAIe4BAQCbAgAh8QEBAJsCACHyAQEAnAIAIfMBAQCcAgAh9wEBAJwCACH4AQEAnAIAIfkBAQCbAgAh-gEBAJwCACH7AQEAnAIAIfwBAQCcAgAh_QEBAJwCACH-AQEAnAIAIQMAAAADACABAAB3ADAlAAB4ACADAAAAAwAgAQAABAAwAgAABQAgAQAAAAwAIAEAAAAMACADAAAACgAgAQAACwAwAgAADAAgAwAAAAoAIAEAAAsAMAIAAAwAIAMAAAAKACABAAALADACAAAMACAQBQAA8AMAIA8AAPEDACAQAADyAwAgvwEBAAAAAcYBAAAA9wECyAFAAAAAAekBQAAAAAHsAQEAAAAB7QEBAAAAAe4BAQAAAAHwAQAAAPABAvEBAQAAAAHyAQEAAAAB8wEBAAAAAfQBBAAAAAH1AQQAAAABARkAAIABACANvwEBAAAAAcYBAAAA9wECyAFAAAAAAekBQAAAAAHsAQEAAAAB7QEBAAAAAe4BAQAAAAHwAQAAAPABAvEBAQAAAAHyAQEAAAAB8wEBAAAAAfQBBAAAAAH1AQQAAAABARkAAIIBADABGQAAggEAMBAFAADVAwAgDwAA1gMAIBAAANcDACC_AQEA-gIAIcYBAADUA_cBIsgBQAD-AgAh6QFAAP4CACHsAQEA-gIAIe0BAQD6AgAh7gEBAPoCACHwAQAA0wPwASLxAQEA-wIAIfIBAQD7AgAh8wEBAPsCACH0AQQAkAMAIfUBBACQAwAhAgAAAAwAIBkAAIUBACANvwEBAPoCACHGAQAA1AP3ASLIAUAA_gIAIekBQAD-AgAh7AEBAPoCACHtAQEA-gIAIe4BAQD6AgAh8AEAANMD8AEi8QEBAPsCACHyAQEA-wIAIfMBAQD7AgAh9AEEAJADACH1AQQAkAMAIQIAAAAKACAZAACHAQAgAgAAAAoAIBkAAIcBACADAAAADAAgIAAAgAEAICEAAIUBACABAAAADAAgAQAAAAoAIAgOAADOAwAgJgAA0QMAICcAANADACBYAADPAwAgWQAA0gMAIPEBAAD2AgAg8gEAAPYCACDzAQAA9gIAIBC8AQAAwgIAML0BAACOAQAQvgEAAMICADC_AQEAmwIAIcYBAADEAvcBIsgBQACfAgAh6QFAAJ8CACHsAQEAmwIAIe0BAQCbAgAh7gEBAJsCACHwAQAAwwLwASLxAQEAnAIAIfIBAQCcAgAh8wEBAJwCACH0AQQAtgIAIfUBBAC2AgAhAwAAAAoAIAEAAI0BADAlAACOAQAgAwAAAAoAIAEAAAsAMAIAAAwAIAEAAAAQACABAAAAEAAgAwAAAA4AIAEAAA8AMAIAABAAIAMAAAAOACABAAAPADACAAAQACADAAAADgAgAQAADwAwAgAAEAAgCwYAAMoDACAHAADLAwAgDAAAzAMAIA0AAM0DACC_AQEAAAAByAFAAAAAAdsBAQAAAAHcAQEAAAAB6QFAAAAAAeoBBAAAAAHrAUAAAAABARkAAJYBACAHvwEBAAAAAcgBQAAAAAHbAQEAAAAB3AEBAAAAAekBQAAAAAHqAQQAAAAB6wFAAAAAAQEZAACYAQAwARkAAJgBADALBgAArgMAIAcAAK8DACAMAACwAwAgDQAAsQMAIL8BAQD6AgAhyAFAAP4CACHbAQEA-gIAIdwBAQD6AgAh6QFAAP4CACHqAQQAkAMAIesBQAD9AgAhAgAAABAAIBkAAJsBACAHvwEBAPoCACHIAUAA_gIAIdsBAQD6AgAh3AEBAPoCACHpAUAA_gIAIeoBBACQAwAh6wFAAP0CACECAAAADgAgGQAAnQEAIAIAAAAOACAZAACdAQAgAwAAABAAICAAAJYBACAhAACbAQAgAQAAABAAIAEAAAAOACAGDgAAqQMAICYAAKwDACAnAACrAwAgWAAAqgMAIFkAAK0DACDrAQAA9gIAIAq8AQAAwQIAML0BAACkAQAQvgEAAMECADC_AQEAmwIAIcgBQACfAgAh2wEBAJsCACHcAQEAmwIAIekBQACfAgAh6gEEALYCACHrAUAAngIAIQMAAAAOACABAACjAQAwJQAApAEAIAMAAAAOACABAAAPADACAAAQACABAAAAGgAgAQAAABoAIAMAAAAYACABAAAZADACAAAaACADAAAAGAAgAQAAGQAwAgAAGgAgAwAAABgAIAEAABkAMAIAABoAIBYGAAClAwAgCAAApgMAIAkAAKcDACAKAACoAwAgvwEBAAAAAcABAQAAAAHDAQEAAAABxAEBAAAAAcYBAAAA5QECyAFAAAAAAdgBQAAAAAHbAQEAAAAB3QEBAAAAAd8BBAAAAAHhAQEAAAAB4gEBAAAAAeMBAQAAAAHlAQEAAAAB5gEBAAAAAecBAQAAAAHoAUAAAAAB6QFAAAAAAQEZAACsAQAgEr8BAQAAAAHAAQEAAAABwwEBAAAAAcQBAQAAAAHGAQAAAOUBAsgBQAAAAAHYAUAAAAAB2wEBAAAAAd0BAQAAAAHfAQQAAAAB4QEBAAAAAeIBAQAAAAHjAQEAAAAB5QEBAAAAAeYBAQAAAAHnAQEAAAAB6AFAAAAAAekBQAAAAAEBGQAArgEAMAEZAACuAQAwAQAAAAcAIBYGAACcAwAgCAAAnQMAIAkAAJ4DACAKAACfAwAgvwEBAPoCACHAAQEA-gIAIcMBAQD7AgAhxAEBAPsCACHGAQAAmwPlASLIAUAA_gIAIdgBQAD9AgAh2wEBAPoCACHdAQEA-gIAId8BBACQAwAh4QEBAPsCACHiAQEA-gIAIeMBAQD6AgAh5QEBAPsCACHmAQEA-wIAIecBAQD7AgAh6AFAAP0CACHpAUAA_gIAIQIAAAAaACAZAACyAQAgEr8BAQD6AgAhwAEBAPoCACHDAQEA-wIAIcQBAQD7AgAhxgEAAJsD5QEiyAFAAP4CACHYAUAA_QIAIdsBAQD6AgAh3QEBAPoCACHfAQQAkAMAIeEBAQD7AgAh4gEBAPoCACHjAQEA-gIAIeUBAQD7AgAh5gEBAPsCACHnAQEA-wIAIegBQAD9AgAh6QFAAP4CACECAAAAGAAgGQAAtAEAIAIAAAAYACAZAAC0AQAgAQAAAAcAIAMAAAAaACAgAACsAQAgIQAAsgEAIAEAAAAaACABAAAAGAAgDQ4AAJYDACAmAACZAwAgJwAAmAMAIFgAAJcDACBZAACaAwAgwwEAAPYCACDEAQAA9gIAINgBAAD2AgAg4QEAAPYCACDlAQAA9gIAIOYBAAD2AgAg5wEAAPYCACDoAQAA9gIAIBW8AQAAvQIAML0BAAC8AQAQvgEAAL0CADC_AQEAmwIAIcABAQCbAgAhwwEBAJwCACHEAQEAnAIAIcYBAAC-AuUBIsgBQACfAgAh2AFAAJ4CACHbAQEAmwIAId0BAQCbAgAh3wEEALYCACHhAQEAnAIAIeIBAQCbAgAh4wEBAJsCACHlAQEAnAIAIeYBAQCcAgAh5wEBAJwCACHoAUAAngIAIekBQACfAgAhAwAAABgAIAEAALsBADAlAAC8AQAgAwAAABgAIAEAABkAMAIAABoAIAEAAAAUACABAAAAFAAgAwAAABIAIAEAABMAMAIAABQAIAMAAAASACABAAATADACAAAUACADAAAAEgAgAQAAEwAwAgAAFAAgCAgAAJQDACALAACVAwAgvwEBAAAAAcYBAAAA4QECyAFAAAAAAd0BAQAAAAHeAQEAAAAB3wEEAAAAAQEZAADEAQAgBr8BAQAAAAHGAQAAAOEBAsgBQAAAAAHdAQEAAAAB3gEBAAAAAd8BBAAAAAEBGQAAxgEAMAEZAADGAQAwCAgAAJIDACALAACTAwAgvwEBAPoCACHGAQAAkQPhASLIAUAA_gIAId0BAQD6AgAh3gEBAPoCACHfAQQAkAMAIQIAAAAUACAZAADJAQAgBr8BAQD6AgAhxgEAAJED4QEiyAFAAP4CACHdAQEA-gIAId4BAQD6AgAh3wEEAJADACECAAAAEgAgGQAAywEAIAIAAAASACAZAADLAQAgAwAAABQAICAAAMQBACAhAADJAQAgAQAAABQAIAEAAAASACAFDgAAiwMAICYAAI4DACAnAACNAwAgWAAAjAMAIFkAAI8DACAJvAEAALUCADC9AQAA0gEAEL4BAAC1AgAwvwEBAJsCACHGAQAAtwLhASLIAUAAnwIAId0BAQCbAgAh3gEBAJsCACHfAQQAtgIAIQMAAAASACABAADRAQAwJQAA0gEAIAMAAAASACABAAATADACAAAUACABAAAAIAAgAQAAACAAIAMAAAAeACABAAAfADACAAAgACADAAAAHgAgAQAAHwAwAgAAIAAgAwAAAB4AIAEAAB8AMAIAACAAIAYGAACJAwAgBwAAigMAIL8BAQAAAAHIAUAAAAAB2wEBAAAAAdwBAQAAAAEBGQAA2gEAIAS_AQEAAAAByAFAAAAAAdsBAQAAAAHcAQEAAAABARkAANwBADABGQAA3AEAMAYGAACHAwAgBwAAiAMAIL8BAQD6AgAhyAFAAP4CACHbAQEA-gIAIdwBAQD6AgAhAgAAACAAIBkAAN8BACAEvwEBAPoCACHIAUAA_gIAIdsBAQD6AgAh3AEBAPoCACECAAAAHgAgGQAA4QEAIAIAAAAeACAZAADhAQAgAwAAACAAICAAANoBACAhAADfAQAgAQAAACAAIAEAAAAeACADDgAAhAMAICYAAIYDACAnAACFAwAgB7wBAAC0AgAwvQEAAOgBABC-AQAAtAIAML8BAQCbAgAhyAFAAJ8CACHbAQEAmwIAIdwBAQCbAgAhAwAAAB4AIAEAAOcBADAlAADoAQAgAwAAAB4AIAEAAB8AMAIAACAAIAEAAAAuACABAAAALgAgAwAAACwAIAEAAC0AMAIAAC4AIAMAAAAsACABAAAtADACAAAuACADAAAALAAgAQAALQAwAgAALgAgCRIAAIMDACC_AQEAAAAByAFAAAAAAdUBAQAAAAHWAQEAAAAB1wEBAAAAAdgBQAAAAAHZAUAAAAAB2gFAAAAAAQEZAADwAQAgCL8BAQAAAAHIAUAAAAAB1QEBAAAAAdYBAQAAAAHXAQEAAAAB2AFAAAAAAdkBQAAAAAHaAUAAAAABARkAAPIBADABGQAA8gEAMAkSAACCAwAgvwEBAPoCACHIAUAA_gIAIdUBAQD6AgAh1gEBAPoCACHXAQEA-gIAIdgBQAD-AgAh2QFAAP0CACHaAUAA_QIAIQIAAAAuACAZAAD1AQAgCL8BAQD6AgAhyAFAAP4CACHVAQEA-gIAIdYBAQD6AgAh1wEBAPoCACHYAUAA_gIAIdkBQAD9AgAh2gFAAP0CACECAAAALAAgGQAA9wEAIAIAAAAsACAZAAD3AQAgAwAAAC4AICAAAPABACAhAAD1AQAgAQAAAC4AIAEAAAAsACAFDgAA_wIAICYAAIEDACAnAACAAwAg2QEAAPYCACDaAQAA9gIAIAu8AQAAswIAML0BAAD-AQAQvgEAALMCADC_AQEAmwIAIcgBQACfAgAh1QEBAJsCACHWAQEAmwIAIdcBAQCbAgAh2AFAAJ8CACHZAUAAngIAIdoBQACeAgAhAwAAACwAIAEAAP0BADAlAAD-AQAgAwAAACwAIAEAAC0AMAIAAC4AIA28AQAArAIAML0BAACEAgAQvgEAAKwCADC_AQEAAAABwAEBAK0CACHBAQEArQIAIcIBAQCtAgAhwwEBAK4CACHEAQEArgIAIcYBAACvAsYBIscBQACwAgAhyAFAALECACHUAQAAsgIAIAEAAACBAgAgAQAAAIECACAMvAEAAKwCADC9AQAAhAIAEL4BAACsAgAwvwEBAK0CACHAAQEArQIAIcEBAQCtAgAhwgEBAK0CACHDAQEArgIAIcQBAQCuAgAhxgEAAK8CxgEixwFAALACACHIAUAAsQIAIQPDAQAA9gIAIMQBAAD2AgAgxwEAAPYCACADAAAAhAIAIAEAAIUCADACAACBAgAgAwAAAIQCACABAACFAgAwAgAAgQIAIAMAAACEAgAgAQAAhQIAMAIAAIECACAJvwEBAAAAAcABAQAAAAHBAQEAAAABwgEBAAAAAcMBAQAAAAHEAQEAAAABxgEAAADGAQLHAUAAAAAByAFAAAAAAQEZAACJAgAgCb8BAQAAAAHAAQEAAAABwQEBAAAAAcIBAQAAAAHDAQEAAAABxAEBAAAAAcYBAAAAxgECxwFAAAAAAcgBQAAAAAEBGQAAiwIAMAEZAACLAgAwCb8BAQD6AgAhwAEBAPoCACHBAQEA-gIAIcIBAQD6AgAhwwEBAPsCACHEAQEA-wIAIcYBAAD8AsYBIscBQAD9AgAhyAFAAP4CACECAAAAgQIAIBkAAI4CACAJvwEBAPoCACHAAQEA-gIAIcEBAQD6AgAhwgEBAPoCACHDAQEA-wIAIcQBAQD7AgAhxgEAAPwCxgEixwFAAP0CACHIAUAA_gIAIQIAAACEAgAgGQAAkAIAIAIAAACEAgAgGQAAkAIAIAMAAACBAgAgIAAAiQIAICEAAI4CACABAAAAgQIAIAEAAACEAgAgBg4AAPcCACAmAAD5AgAgJwAA-AIAIMMBAAD2AgAgxAEAAPYCACDHAQAA9gIAIAy8AQAAmgIAML0BAACXAgAQvgEAAJoCADC_AQEAmwIAIcABAQCbAgAhwQEBAJsCACHCAQEAmwIAIcMBAQCcAgAhxAEBAJwCACHGAQAAnQLGASLHAUAAngIAIcgBQACfAgAhAwAAAIQCACABAACWAgAwJQAAlwIAIAMAAACEAgAgAQAAhQIAMAIAAIECACAMvAEAAJoCADC9AQAAlwIAEL4BAACaAgAwvwEBAJsCACHAAQEAmwIAIcEBAQCbAgAhwgEBAJsCACHDAQEAnAIAIcQBAQCcAgAhxgEAAJ0CxgEixwFAAJ4CACHIAUAAnwIAIQ4OAAChAgAgJgAAqwIAICcAAKsCACDJAQEAAAABygEBAAAABMsBAQAAAATMAQEAAAABzQEBAAAAAc4BAQAAAAHPAQEAAAAB0AEBAKoCACHRAQEAAAAB0gEBAAAAAdMBAQAAAAEODgAApAIAICYAAKkCACAnAACpAgAgyQEBAAAAAcoBAQAAAAXLAQEAAAAFzAEBAAAAAc0BAQAAAAHOAQEAAAABzwEBAAAAAdABAQCoAgAh0QEBAAAAAdIBAQAAAAHTAQEAAAABBw4AAKECACAmAACnAgAgJwAApwIAIMkBAAAAxgECygEAAADGAQjLAQAAAMYBCNABAACmAsYBIgsOAACkAgAgJgAApQIAICcAAKUCACDJAUAAAAABygFAAAAABcsBQAAAAAXMAUAAAAABzQFAAAAAAc4BQAAAAAHPAUAAAAAB0AFAAKMCACELDgAAoQIAICYAAKICACAnAACiAgAgyQFAAAAAAcoBQAAAAATLAUAAAAAEzAFAAAAAAc0BQAAAAAHOAUAAAAABzwFAAAAAAdABQACgAgAhCw4AAKECACAmAACiAgAgJwAAogIAIMkBQAAAAAHKAUAAAAAEywFAAAAABMwBQAAAAAHNAUAAAAABzgFAAAAAAc8BQAAAAAHQAUAAoAIAIQjJAQIAAAABygECAAAABMsBAgAAAATMAQIAAAABzQECAAAAAc4BAgAAAAHPAQIAAAAB0AECAKECACEIyQFAAAAAAcoBQAAAAATLAUAAAAAEzAFAAAAAAc0BQAAAAAHOAUAAAAABzwFAAAAAAdABQACiAgAhCw4AAKQCACAmAAClAgAgJwAApQIAIMkBQAAAAAHKAUAAAAAFywFAAAAABcwBQAAAAAHNAUAAAAABzgFAAAAAAc8BQAAAAAHQAUAAowIAIQjJAQIAAAABygECAAAABcsBAgAAAAXMAQIAAAABzQECAAAAAc4BAgAAAAHPAQIAAAAB0AECAKQCACEIyQFAAAAAAcoBQAAAAAXLAUAAAAAFzAFAAAAAAc0BQAAAAAHOAUAAAAABzwFAAAAAAdABQAClAgAhBw4AAKECACAmAACnAgAgJwAApwIAIMkBAAAAxgECygEAAADGAQjLAQAAAMYBCNABAACmAsYBIgTJAQAAAMYBAsoBAAAAxgEIywEAAADGAQjQAQAApwLGASIODgAApAIAICYAAKkCACAnAACpAgAgyQEBAAAAAcoBAQAAAAXLAQEAAAAFzAEBAAAAAc0BAQAAAAHOAQEAAAABzwEBAAAAAdABAQCoAgAh0QEBAAAAAdIBAQAAAAHTAQEAAAABC8kBAQAAAAHKAQEAAAAFywEBAAAABcwBAQAAAAHNAQEAAAABzgEBAAAAAc8BAQAAAAHQAQEAqQIAIdEBAQAAAAHSAQEAAAAB0wEBAAAAAQ4OAAChAgAgJgAAqwIAICcAAKsCACDJAQEAAAABygEBAAAABMsBAQAAAATMAQEAAAABzQEBAAAAAc4BAQAAAAHPAQEAAAAB0AEBAKoCACHRAQEAAAAB0gEBAAAAAdMBAQAAAAELyQEBAAAAAcoBAQAAAATLAQEAAAAEzAEBAAAAAc0BAQAAAAHOAQEAAAABzwEBAAAAAdABAQCrAgAh0QEBAAAAAdIBAQAAAAHTAQEAAAABDLwBAACsAgAwvQEAAIQCABC-AQAArAIAML8BAQCtAgAhwAEBAK0CACHBAQEArQIAIcIBAQCtAgAhwwEBAK4CACHEAQEArgIAIcYBAACvAsYBIscBQACwAgAhyAFAALECACELyQEBAAAAAcoBAQAAAATLAQEAAAAEzAEBAAAAAc0BAQAAAAHOAQEAAAABzwEBAAAAAdABAQCrAgAh0QEBAAAAAdIBAQAAAAHTAQEAAAABC8kBAQAAAAHKAQEAAAAFywEBAAAABcwBAQAAAAHNAQEAAAABzgEBAAAAAc8BAQAAAAHQAQEAqQIAIdEBAQAAAAHSAQEAAAAB0wEBAAAAAQTJAQAAAMYBAsoBAAAAxgEIywEAAADGAQjQAQAApwLGASIIyQFAAAAAAcoBQAAAAAXLAUAAAAAFzAFAAAAAAc0BQAAAAAHOAUAAAAABzwFAAAAAAdABQAClAgAhCMkBQAAAAAHKAUAAAAAEywFAAAAABMwBQAAAAAHNAUAAAAABzgFAAAAAAc8BQAAAAAHQAUAAogIAIQLAAQEAAAABwQEBAAAAAQu8AQAAswIAML0BAAD-AQAQvgEAALMCADC_AQEAmwIAIcgBQACfAgAh1QEBAJsCACHWAQEAmwIAIdcBAQCbAgAh2AFAAJ8CACHZAUAAngIAIdoBQACeAgAhB7wBAAC0AgAwvQEAAOgBABC-AQAAtAIAML8BAQCbAgAhyAFAAJ8CACHbAQEAmwIAIdwBAQCbAgAhCbwBAAC1AgAwvQEAANIBABC-AQAAtQIAML8BAQCbAgAhxgEAALcC4QEiyAFAAJ8CACHdAQEAmwIAId4BAQCbAgAh3wEEALYCACENDgAAoQIAICYAALwCACAnAAC8AgAgWAAAuwIAIFkAALwCACDJAQQAAAABygEEAAAABMsBBAAAAATMAQQAAAABzQEEAAAAAc4BBAAAAAHPAQQAAAAB0AEEALoCACEHDgAAoQIAICYAALkCACAnAAC5AgAgyQEAAADhAQLKAQAAAOEBCMsBAAAA4QEI0AEAALgC4QEiBw4AAKECACAmAAC5AgAgJwAAuQIAIMkBAAAA4QECygEAAADhAQjLAQAAAOEBCNABAAC4AuEBIgTJAQAAAOEBAsoBAAAA4QEIywEAAADhAQjQAQAAuQLhASINDgAAoQIAICYAALwCACAnAAC8AgAgWAAAuwIAIFkAALwCACDJAQQAAAABygEEAAAABMsBBAAAAATMAQQAAAABzQEEAAAAAc4BBAAAAAHPAQQAAAAB0AEEALoCACEIyQEIAAAAAcoBCAAAAATLAQgAAAAEzAEIAAAAAc0BCAAAAAHOAQgAAAABzwEIAAAAAdABCAC7AgAhCMkBBAAAAAHKAQQAAAAEywEEAAAABMwBBAAAAAHNAQQAAAABzgEEAAAAAc8BBAAAAAHQAQQAvAIAIRW8AQAAvQIAML0BAAC8AQAQvgEAAL0CADC_AQEAmwIAIcABAQCbAgAhwwEBAJwCACHEAQEAnAIAIcYBAAC-AuUBIsgBQACfAgAh2AFAAJ4CACHbAQEAmwIAId0BAQCbAgAh3wEEALYCACHhAQEAnAIAIeIBAQCbAgAh4wEBAJsCACHlAQEAnAIAIeYBAQCcAgAh5wEBAJwCACHoAUAAngIAIekBQACfAgAhBw4AAKECACAmAADAAgAgJwAAwAIAIMkBAAAA5QECygEAAADlAQjLAQAAAOUBCNABAAC_AuUBIgcOAAChAgAgJgAAwAIAICcAAMACACDJAQAAAOUBAsoBAAAA5QEIywEAAADlAQjQAQAAvwLlASIEyQEAAADlAQLKAQAAAOUBCMsBAAAA5QEI0AEAAMAC5QEiCrwBAADBAgAwvQEAAKQBABC-AQAAwQIAML8BAQCbAgAhyAFAAJ8CACHbAQEAmwIAIdwBAQCbAgAh6QFAAJ8CACHqAQQAtgIAIesBQACeAgAhELwBAADCAgAwvQEAAI4BABC-AQAAwgIAML8BAQCbAgAhxgEAAMQC9wEiyAFAAJ8CACHpAUAAnwIAIewBAQCbAgAh7QEBAJsCACHuAQEAmwIAIfABAADDAvABIvEBAQCcAgAh8gEBAJwCACHzAQEAnAIAIfQBBAC2AgAh9QEEALYCACEHDgAAoQIAICYAAMgCACAnAADIAgAgyQEAAADwAQLKAQAAAPABCMsBAAAA8AEI0AEAAMcC8AEiBw4AAKECACAmAADGAgAgJwAAxgIAIMkBAAAA9wECygEAAAD3AQjLAQAAAPcBCNABAADFAvcBIgcOAAChAgAgJgAAxgIAICcAAMYCACDJAQAAAPcBAsoBAAAA9wEIywEAAAD3AQjQAQAAxQL3ASIEyQEAAAD3AQLKAQAAAPcBCMsBAAAA9wEI0AEAAMYC9wEiBw4AAKECACAmAADIAgAgJwAAyAIAIMkBAAAA8AECygEAAADwAQjLAQAAAPABCNABAADHAvABIgTJAQAAAPABAsoBAAAA8AEIywEAAADwAQjQAQAAyALwASIUvAEAAMkCADC9AQAAeAAQvgEAAMkCADC_AQEAmwIAIcYBAADKAoACIsgBQACfAgAh6QFAAJ8CACHsAQEAmwIAIe4BAQCbAgAh8QEBAJsCACHyAQEAnAIAIfMBAQCcAgAh9wEBAJwCACH4AQEAnAIAIfkBAQCbAgAh-gEBAJwCACH7AQEAnAIAIfwBAQCcAgAh_QEBAJwCACH-AQEAnAIAIQcOAAChAgAgJgAAzAIAICcAAMwCACDJAQAAAIACAsoBAAAAgAIIywEAAACAAgjQAQAAywKAAiIHDgAAoQIAICYAAMwCACAnAADMAgAgyQEAAACAAgLKAQAAAIACCMsBAAAAgAII0AEAAMsCgAIiBMkBAAAAgAICygEAAACAAgjLAQAAAIACCNABAADMAoACIgm8AQAAzQIAML0BAABgABC-AQAAzQIAML8BAQCbAgAhyAFAAJ8CACHpAUAAnwIAIe4BAQCbAgAh-QEBAJsCACH6AQEAnAIAIQsEAADPAgAgEQAA0AIAILwBAADOAgAwvQEAAE0AEL4BAADOAgAwvwEBAK0CACHIAUAAsQIAIekBQACxAgAh7gEBAK0CACH5AQEArQIAIfoBAQCuAgAhA4ACAAADACCBAgAAAwAgggIAAAMAIAOAAgAACgAggQIAAAoAIIICAAAKACAMvAEAANECADC9AQAARwAQvgEAANECADC_AQEAmwIAIcYBAADTAokCIsgBQACfAgAh6QFAAJ8CACHuAQEAnAIAIYMCAQCbAgAhhAIBAJwCACGFAgEAnAIAIYcCAADSAocCIgcOAAChAgAgJgAA1wIAICcAANcCACDJAQAAAIcCAsoBAAAAhwIIywEAAACHAgjQAQAA1gKHAiIHDgAAoQIAICYAANUCACAnAADVAgAgyQEAAACJAgLKAQAAAIkCCMsBAAAAiQII0AEAANQCiQIiBw4AAKECACAmAADVAgAgJwAA1QIAIMkBAAAAiQICygEAAACJAgjLAQAAAIkCCNABAADUAokCIgTJAQAAAIkCAsoBAAAAiQIIywEAAACJAgjQAQAA1QKJAiIHDgAAoQIAICYAANcCACAnAADXAgAgyQEAAACHAgLKAQAAAIcCCMsBAAAAhwII0AEAANYChwIiBMkBAAAAhwICygEAAACHAgjLAQAAAIcCCNABAADXAocCIgwSAADZAgAgvAEAANgCADC9AQAALAAQvgEAANgCADC_AQEArQIAIcgBQACxAgAh1QEBAK0CACHWAQEArQIAIdcBAQCtAgAh2AFAALECACHZAUAAsAIAIdoBQACwAgAhEQQAAM8CACANAADpAgAgEwAA8wIAILwBAADwAgAwvQEAAAcAEL4BAADwAgAwvwEBAK0CACHGAQAA8gKJAiLIAUAAsQIAIekBQACxAgAh7gEBAK4CACGDAgEArQIAIYQCAQCuAgAhhQIBAK4CACGHAgAA8QKHAiKKAgAABwAgiwIAAAcAIAkGAADbAgAgBwAA3AIAILwBAADaAgAwvQEAAB4AEL4BAADaAgAwvwEBAK0CACHIAUAAsQIAIdsBAQCtAgAh3AEBAK0CACEbAwAA4QIAIAUAAO0CACANAADpAgAgDwAA7gIAIBAAAO8CACC8AQAA9AIAML0BAAADABC-AQAA9AIAML8BAQCtAgAhxgEAAPUCgAIiyAFAALECACHpAUAAsQIAIewBAQCtAgAh7gEBAK0CACHxAQEArQIAIfIBAQCuAgAh8wEBAK4CACH3AQEArgIAIfgBAQCuAgAh-QEBAK0CACH6AQEArgIAIfsBAQCuAgAh_AEBAK4CACH9AQEArgIAIf4BAQCuAgAhigIAAAMAIIsCAAADACAVBQAA7QIAIA8AAO4CACAQAADvAgAgvAEAAOoCADC9AQAACgAQvgEAAOoCADC_AQEArQIAIcYBAADsAvcBIsgBQACxAgAh6QFAALECACHsAQEArQIAIe0BAQCtAgAh7gEBAK0CACHwAQAA6wLwASLxAQEArgIAIfIBAQCuAgAh8wEBAK4CACH0AQQA3gIAIfUBBADeAgAhigIAAAoAIIsCAAAKACAZBgAA2wIAIAgAAOACACAJAADhAgAgCgAA4gIAILwBAADdAgAwvQEAABgAEL4BAADdAgAwvwEBAK0CACHAAQEArQIAIcMBAQCuAgAhxAEBAK4CACHGAQAA3wLlASLIAUAAsQIAIdgBQACwAgAh2wEBAK0CACHdAQEArQIAId8BBADeAgAh4QEBAK4CACHiAQEArQIAIeMBAQCtAgAh5QEBAK4CACHmAQEArgIAIecBAQCuAgAh6AFAALACACHpAUAAsQIAIQjJAQQAAAABygEEAAAABMsBBAAAAATMAQQAAAABzQEEAAAAAc4BBAAAAAHPAQQAAAAB0AEEALwCACEEyQEAAADlAQLKAQAAAOUBCMsBAAAA5QEI0AEAAMAC5QEiEAYAANsCACAHAADcAgAgDAAA6AIAIA0AAOkCACC8AQAA5wIAML0BAAAOABC-AQAA5wIAML8BAQCtAgAhyAFAALECACHbAQEArQIAIdwBAQCtAgAh6QFAALECACHqAQQA3gIAIesBQACwAgAhigIAAA4AIIsCAAAOACARBAAAzwIAIA0AAOkCACATAADzAgAgvAEAAPACADC9AQAABwAQvgEAAPACADC_AQEArQIAIcYBAADyAokCIsgBQACxAgAh6QFAALECACHuAQEArgIAIYMCAQCtAgAhhAIBAK4CACGFAgEArgIAIYcCAADxAocCIooCAAAHACCLAgAABwAgDQgAAOACACALAADlAgAgvAEAAOMCADC9AQAAEgAQvgEAAOMCADC_AQEArQIAIcYBAADkAuEBIsgBQACxAgAh3QEBAK0CACHeAQEArQIAId8BBADeAgAhigIAABIAIIsCAAASACALCAAA4AIAIAsAAOUCACC8AQAA4wIAML0BAAASABC-AQAA4wIAML8BAQCtAgAhxgEAAOQC4QEiyAFAALECACHdAQEArQIAId4BAQCtAgAh3wEEAN4CACEEyQEAAADhAQLKAQAAAOEBCMsBAAAA4QEI0AEAALkC4QEiGwYAANsCACAIAADgAgAgCQAA4QIAIAoAAOICACC8AQAA3QIAML0BAAAYABC-AQAA3QIAML8BAQCtAgAhwAEBAK0CACHDAQEArgIAIcQBAQCuAgAhxgEAAN8C5QEiyAFAALECACHYAUAAsAIAIdsBAQCtAgAh3QEBAK0CACHfAQQA3gIAIeEBAQCuAgAh4gEBAK0CACHjAQEArQIAIeUBAQCuAgAh5gEBAK4CACHnAQEArgIAIegBQACwAgAh6QFAALECACGKAgAAGAAgiwIAABgAIALbAQEAAAAB3AEBAAAAAQ4GAADbAgAgBwAA3AIAIAwAAOgCACANAADpAgAgvAEAAOcCADC9AQAADgAQvgEAAOcCADC_AQEArQIAIcgBQACxAgAh2wEBAK0CACHcAQEArQIAIekBQACxAgAh6gEEAN4CACHrAUAAsAIAIQOAAgAAEgAggQIAABIAIIICAAASACADgAIAABgAIIECAAAYACCCAgAAGAAgEwUAAO0CACAPAADuAgAgEAAA7wIAILwBAADqAgAwvQEAAAoAEL4BAADqAgAwvwEBAK0CACHGAQAA7AL3ASLIAUAAsQIAIekBQACxAgAh7AEBAK0CACHtAQEArQIAIe4BAQCtAgAh8AEAAOsC8AEi8QEBAK4CACHyAQEArgIAIfMBAQCuAgAh9AEEAN4CACH1AQQA3gIAIQTJAQAAAPABAsoBAAAA8AEIywEAAADwAQjQAQAAyALwASIEyQEAAAD3AQLKAQAAAPcBCMsBAAAA9wEI0AEAAMYC9wEiDQQAAM8CACARAADQAgAgvAEAAM4CADC9AQAATQAQvgEAAM4CADC_AQEArQIAIcgBQACxAgAh6QFAALECACHuAQEArQIAIfkBAQCtAgAh-gEBAK4CACGKAgAATQAgiwIAAE0AIAOAAgAADgAggQIAAA4AIIICAAAOACADgAIAAB4AIIECAAAeACCCAgAAHgAgDwQAAM8CACANAADpAgAgEwAA8wIAILwBAADwAgAwvQEAAAcAEL4BAADwAgAwvwEBAK0CACHGAQAA8gKJAiLIAUAAsQIAIekBQACxAgAh7gEBAK4CACGDAgEArQIAIYQCAQCuAgAhhQIBAK4CACGHAgAA8QKHAiIEyQEAAACHAgLKAQAAAIcCCMsBAAAAhwII0AEAANcChwIiBMkBAAAAiQICygEAAACJAgjLAQAAAIkCCNABAADVAokCIgOAAgAALAAggQIAACwAIIICAAAsACAZAwAA4QIAIAUAAO0CACANAADpAgAgDwAA7gIAIBAAAO8CACC8AQAA9AIAML0BAAADABC-AQAA9AIAML8BAQCtAgAhxgEAAPUCgAIiyAFAALECACHpAUAAsQIAIewBAQCtAgAh7gEBAK0CACHxAQEArQIAIfIBAQCuAgAh8wEBAK4CACH3AQEArgIAIfgBAQCuAgAh-QEBAK0CACH6AQEArgIAIfsBAQCuAgAh_AEBAK4CACH9AQEArgIAIf4BAQCuAgAhBMkBAAAAgAICygEAAACAAgjLAQAAAIACCNABAADMAoACIgAAAAABkgIBAAAAAQGSAgEAAAABAZICAAAAxgECAZICQAAAAAEBkgJAAAAAAQAAAAUgAAC6BQAgIQAAvQUAIIwCAAC7BQAgjQIAALwFACCQAgAAAQAgAyAAALoFACCMAgAAuwUAIJACAAABACAAAAAFIAAAsgUAICEAALgFACCMAgAAswUAII0CAAC3BQAgkAIAAAUAIAUgAACwBQAgIQAAtQUAIIwCAACxBQAgjQIAALQFACCQAgAADAAgAyAAALIFACCMAgAAswUAIJACAAAFACADIAAAsAUAIIwCAACxBQAgkAIAAAwAIAAAAAAABZICBAAAAAGVAgQAAAABlgIEAAAAAZcCBAAAAAGYAgQAAAABAZICAAAA4QECBSAAAKgFACAhAACuBQAgjAIAAKkFACCNAgAArQUAIJACAAAQACAFIAAApgUAICEAAKsFACCMAgAApwUAII0CAACqBQAgkAIAABoAIAMgAACoBQAgjAIAAKkFACCQAgAAEAAgAyAAAKYFACCMAgAApwUAIJACAAAaACAAAAAAAAGSAgAAAOUBAgUgAACbBQAgIQAApAUAIIwCAACcBQAgjQIAAKMFACCQAgAABQAgBSAAAJkFACAhAAChBQAgjAIAAJoFACCNAgAAoAUAIJACAAAQACAHIAAAlwUAICEAAJ4FACCMAgAAmAUAII0CAACdBQAgjgIAAAcAII8CAAAHACCQAgAAAQAgByAAAKADACAhAACjAwAgjAIAAKEDACCNAgAAogMAII4CAAASACCPAgAAEgAgkAIAABQAIAYIAACUAwAgvwEBAAAAAcYBAAAA4QECyAFAAAAAAd0BAQAAAAHfAQQAAAABAgAAABQAICAAAKADACADAAAAEgAgIAAAoAMAICEAAKQDACAIAAAAEgAgCAAAkgMAIBkAAKQDACC_AQEA-gIAIcYBAACRA-EBIsgBQAD-AgAh3QEBAPoCACHfAQQAkAMAIQYIAACSAwAgvwEBAPoCACHGAQAAkQPhASLIAUAA_gIAId0BAQD6AgAh3wEEAJADACEDIAAAmwUAIIwCAACcBQAgkAIAAAUAIAMgAACZBQAgjAIAAJoFACCQAgAAEAAgAyAAAJcFACCMAgAAmAUAIJACAAABACADIAAAoAMAIIwCAAChAwAgkAIAABQAIAAAAAAABSAAAI0FACAhAACVBQAgjAIAAI4FACCNAgAAlAUAIJACAAAFACAFIAAAiwUAICEAAJIFACCMAgAAjAUAII0CAACRBQAgkAIAAAwAIAsgAAC-AwAwIQAAwwMAMIwCAAC_AwAwjQIAAMADADCOAgAAwgMAMI8CAADCAwAwkAIAAMIDADCRAgAAwQMAIJICAADCAwAwkwIAAMQDADCUAgAAxQMAMAsgAACyAwAwIQAAtwMAMIwCAACzAwAwjQIAALQDADCOAgAAtgMAMI8CAAC2AwAwkAIAALYDADCRAgAAtQMAIJICAAC2AwAwkwIAALgDADCUAgAAuQMAMBQGAAClAwAgCQAApwMAIAoAAKgDACC_AQEAAAABwAEBAAAAAcMBAQAAAAHEAQEAAAABxgEAAADlAQLIAUAAAAAB2AFAAAAAAdsBAQAAAAHfAQQAAAAB4QEBAAAAAeIBAQAAAAHjAQEAAAAB5QEBAAAAAeYBAQAAAAHnAQEAAAAB6AFAAAAAAekBQAAAAAECAAAAGgAgIAAAvQMAIAMAAAAaACAgAAC9AwAgIQAAvAMAIAEZAACQBQAwGQYAANsCACAIAADgAgAgCQAA4QIAIAoAAOICACC8AQAA3QIAML0BAAAYABC-AQAA3QIAML8BAQAAAAHAAQEArQIAIcMBAQAAAAHEAQEAAAABxgEAAN8C5QEiyAFAALECACHYAUAAsAIAIdsBAQCtAgAh3QEBAK0CACHfAQQA3gIAIeEBAQCuAgAh4gEBAAAAAeMBAQCtAgAh5QEBAK4CACHmAQEArgIAIecBAQCuAgAh6AFAALACACHpAUAAsQIAIQIAAAAaACAZAAC8AwAgAgAAALoDACAZAAC7AwAgFbwBAAC5AwAwvQEAALoDABC-AQAAuQMAML8BAQCtAgAhwAEBAK0CACHDAQEArgIAIcQBAQCuAgAhxgEAAN8C5QEiyAFAALECACHYAUAAsAIAIdsBAQCtAgAh3QEBAK0CACHfAQQA3gIAIeEBAQCuAgAh4gEBAK0CACHjAQEArQIAIeUBAQCuAgAh5gEBAK4CACHnAQEArgIAIegBQACwAgAh6QFAALECACEVvAEAALkDADC9AQAAugMAEL4BAAC5AwAwvwEBAK0CACHAAQEArQIAIcMBAQCuAgAhxAEBAK4CACHGAQAA3wLlASLIAUAAsQIAIdgBQACwAgAh2wEBAK0CACHdAQEArQIAId8BBADeAgAh4QEBAK4CACHiAQEArQIAIeMBAQCtAgAh5QEBAK4CACHmAQEArgIAIecBAQCuAgAh6AFAALACACHpAUAAsQIAIRG_AQEA-gIAIcABAQD6AgAhwwEBAPsCACHEAQEA-wIAIcYBAACbA-UBIsgBQAD-AgAh2AFAAP0CACHbAQEA-gIAId8BBACQAwAh4QEBAPsCACHiAQEA-gIAIeMBAQD6AgAh5QEBAPsCACHmAQEA-wIAIecBAQD7AgAh6AFAAP0CACHpAUAA_gIAIRQGAACcAwAgCQAAngMAIAoAAJ8DACC_AQEA-gIAIcABAQD6AgAhwwEBAPsCACHEAQEA-wIAIcYBAACbA-UBIsgBQAD-AgAh2AFAAP0CACHbAQEA-gIAId8BBACQAwAh4QEBAPsCACHiAQEA-gIAIeMBAQD6AgAh5QEBAPsCACHmAQEA-wIAIecBAQD7AgAh6AFAAP0CACHpAUAA_gIAIRQGAAClAwAgCQAApwMAIAoAAKgDACC_AQEAAAABwAEBAAAAAcMBAQAAAAHEAQEAAAABxgEAAADlAQLIAUAAAAAB2AFAAAAAAdsBAQAAAAHfAQQAAAAB4QEBAAAAAeIBAQAAAAHjAQEAAAAB5QEBAAAAAeYBAQAAAAHnAQEAAAAB6AFAAAAAAekBQAAAAAEGCwAAlQMAIL8BAQAAAAHGAQAAAOEBAsgBQAAAAAHeAQEAAAAB3wEEAAAAAQIAAAAUACAgAADJAwAgAwAAABQAICAAAMkDACAhAADIAwAgARkAAI8FADALCAAA4AIAIAsAAOUCACC8AQAA4wIAML0BAAASABC-AQAA4wIAML8BAQAAAAHGAQAA5ALhASLIAUAAsQIAId0BAQCtAgAh3gEBAAAAAd8BBADeAgAhAgAAABQAIBkAAMgDACACAAAAxgMAIBkAAMcDACAJvAEAAMUDADC9AQAAxgMAEL4BAADFAwAwvwEBAK0CACHGAQAA5ALhASLIAUAAsQIAId0BAQCtAgAh3gEBAK0CACHfAQQA3gIAIQm8AQAAxQMAML0BAADGAwAQvgEAAMUDADC_AQEArQIAIcYBAADkAuEBIsgBQACxAgAh3QEBAK0CACHeAQEArQIAId8BBADeAgAhBb8BAQD6AgAhxgEAAJED4QEiyAFAAP4CACHeAQEA-gIAId8BBACQAwAhBgsAAJMDACC_AQEA-gIAIcYBAACRA-EBIsgBQAD-AgAh3gEBAPoCACHfAQQAkAMAIQYLAACVAwAgvwEBAAAAAcYBAAAA4QECyAFAAAAAAd4BAQAAAAHfAQQAAAABAyAAAI0FACCMAgAAjgUAIJACAAAFACADIAAAiwUAIIwCAACMBQAgkAIAAAwAIAQgAAC-AwAwjAIAAL8DADCQAgAAwgMAMJECAADBAwAgBCAAALIDADCMAgAAswMAMJACAAC2AwAwkQIAALUDACAAAAAAAAGSAgAAAPABAgGSAgAAAPcBAgUgAACEBQAgIQAAiQUAIIwCAACFBQAgjQIAAIgFACCQAgAASgAgCyAAAOQDADAhAADpAwAwjAIAAOUDADCNAgAA5gMAMI4CAADoAwAwjwIAAOgDADCQAgAA6AMAMJECAADnAwAgkgIAAOgDADCTAgAA6gMAMJQCAADrAwAwCyAAANgDADAhAADdAwAwjAIAANkDADCNAgAA2gMAMI4CAADcAwAwjwIAANwDADCQAgAA3AMAMJECAADbAwAgkgIAANwDADCTAgAA3gMAMJQCAADfAwAwBAYAAIkDACC_AQEAAAAByAFAAAAAAdsBAQAAAAECAAAAIAAgIAAA4wMAIAMAAAAgACAgAADjAwAgIQAA4gMAIAEZAACHBQAwCQYAANsCACAHAADcAgAgvAEAANoCADC9AQAAHgAQvgEAANoCADC_AQEAAAAByAFAALECACHbAQEArQIAIdwBAQCtAgAhAgAAACAAIBkAAOIDACACAAAA4AMAIBkAAOEDACAHvAEAAN8DADC9AQAA4AMAEL4BAADfAwAwvwEBAK0CACHIAUAAsQIAIdsBAQCtAgAh3AEBAK0CACEHvAEAAN8DADC9AQAA4AMAEL4BAADfAwAwvwEBAK0CACHIAUAAsQIAIdsBAQCtAgAh3AEBAK0CACEDvwEBAPoCACHIAUAA_gIAIdsBAQD6AgAhBAYAAIcDACC_AQEA-gIAIcgBQAD-AgAh2wEBAPoCACEEBgAAiQMAIL8BAQAAAAHIAUAAAAAB2wEBAAAAAQkGAADKAwAgDAAAzAMAIA0AAM0DACC_AQEAAAAByAFAAAAAAdsBAQAAAAHpAUAAAAAB6gEEAAAAAesBQAAAAAECAAAAEAAgIAAA7wMAIAMAAAAQACAgAADvAwAgIQAA7gMAIAEZAACGBQAwDwYAANsCACAHAADcAgAgDAAA6AIAIA0AAOkCACC8AQAA5wIAML0BAAAOABC-AQAA5wIAML8BAQAAAAHIAUAAsQIAIdsBAQCtAgAh3AEBAK0CACHpAUAAsQIAIeoBBADeAgAh6wFAALACACGJAgAA5gIAIAIAAAAQACAZAADuAwAgAgAAAOwDACAZAADtAwAgCrwBAADrAwAwvQEAAOwDABC-AQAA6wMAML8BAQCtAgAhyAFAALECACHbAQEArQIAIdwBAQCtAgAh6QFAALECACHqAQQA3gIAIesBQACwAgAhCrwBAADrAwAwvQEAAOwDABC-AQAA6wMAML8BAQCtAgAhyAFAALECACHbAQEArQIAIdwBAQCtAgAh6QFAALECACHqAQQA3gIAIesBQACwAgAhBr8BAQD6AgAhyAFAAP4CACHbAQEA-gIAIekBQAD-AgAh6gEEAJADACHrAUAA_QIAIQkGAACuAwAgDAAAsAMAIA0AALEDACC_AQEA-gIAIcgBQAD-AgAh2wEBAPoCACHpAUAA_gIAIeoBBACQAwAh6wFAAP0CACEJBgAAygMAIAwAAMwDACANAADNAwAgvwEBAAAAAcgBQAAAAAHbAQEAAAAB6QFAAAAAAeoBBAAAAAHrAUAAAAABAyAAAIQFACCMAgAAhQUAIJACAABKACAEIAAA5AMAMIwCAADlAwAwkAIAAOgDADCRAgAA5wMAIAQgAADYAwAwjAIAANkDADCQAgAA3AMAMJECAADbAwAgAAAAAZICAAAAgAICByAAAPkEACAhAACCBQAgjAIAAPoEACCNAgAAgQUAII4CAAAHACCPAgAABwAgkAIAAAEAIAUgAAD3BAAgIQAA_wQAIIwCAAD4BAAgjQIAAP4EACCQAgAASgAgCyAAAI4EADAhAACSBAAwjAIAAI8EADCNAgAAkAQAMI4CAADoAwAwjwIAAOgDADCQAgAA6AMAMJECAACRBAAgkgIAAOgDADCTAgAAkwQAMJQCAADrAwAwCyAAAIUEADAhAACJBAAwjAIAAIYEADCNAgAAhwQAMI4CAAC2AwAwjwIAALYDADCQAgAAtgMAMJECAACIBAAgkgIAALYDADCTAgAAigQAMJQCAAC5AwAwCyAAAPwDADAhAACABAAwjAIAAP0DADCNAgAA_gMAMI4CAADcAwAwjwIAANwDADCQAgAA3AMAMJECAAD_AwAgkgIAANwDADCTAgAAgQQAMJQCAADfAwAwBAcAAIoDACC_AQEAAAAByAFAAAAAAdwBAQAAAAECAAAAIAAgIAAAhAQAIAMAAAAgACAgAACEBAAgIQAAgwQAIAEZAAD9BAAwAgAAACAAIBkAAIMEACACAAAA4AMAIBkAAIIEACADvwEBAPoCACHIAUAA_gIAIdwBAQD6AgAhBAcAAIgDACC_AQEA-gIAIcgBQAD-AgAh3AEBAPoCACEEBwAAigMAIL8BAQAAAAHIAUAAAAAB3AEBAAAAARQIAACmAwAgCQAApwMAIAoAAKgDACC_AQEAAAABwAEBAAAAAcMBAQAAAAHEAQEAAAABxgEAAADlAQLIAUAAAAAB2AFAAAAAAd0BAQAAAAHfAQQAAAAB4QEBAAAAAeIBAQAAAAHjAQEAAAAB5QEBAAAAAeYBAQAAAAHnAQEAAAAB6AFAAAAAAekBQAAAAAECAAAAGgAgIAAAjQQAIAMAAAAaACAgAACNBAAgIQAAjAQAIAEZAAD8BAAwAgAAABoAIBkAAIwEACACAAAAugMAIBkAAIsEACARvwEBAPoCACHAAQEA-gIAIcMBAQD7AgAhxAEBAPsCACHGAQAAmwPlASLIAUAA_gIAIdgBQAD9AgAh3QEBAPoCACHfAQQAkAMAIeEBAQD7AgAh4gEBAPoCACHjAQEA-gIAIeUBAQD7AgAh5gEBAPsCACHnAQEA-wIAIegBQAD9AgAh6QFAAP4CACEUCAAAnQMAIAkAAJ4DACAKAACfAwAgvwEBAPoCACHAAQEA-gIAIcMBAQD7AgAhxAEBAPsCACHGAQAAmwPlASLIAUAA_gIAIdgBQAD9AgAh3QEBAPoCACHfAQQAkAMAIeEBAQD7AgAh4gEBAPoCACHjAQEA-gIAIeUBAQD7AgAh5gEBAPsCACHnAQEA-wIAIegBQAD9AgAh6QFAAP4CACEUCAAApgMAIAkAAKcDACAKAACoAwAgvwEBAAAAAcABAQAAAAHDAQEAAAABxAEBAAAAAcYBAAAA5QECyAFAAAAAAdgBQAAAAAHdAQEAAAAB3wEEAAAAAeEBAQAAAAHiAQEAAAAB4wEBAAAAAeUBAQAAAAHmAQEAAAAB5wEBAAAAAegBQAAAAAHpAUAAAAABCQcAAMsDACAMAADMAwAgDQAAzQMAIL8BAQAAAAHIAUAAAAAB3AEBAAAAAekBQAAAAAHqAQQAAAAB6wFAAAAAAQIAAAAQACAgAACWBAAgAwAAABAAICAAAJYEACAhAACVBAAgARkAAPsEADACAAAAEAAgGQAAlQQAIAIAAADsAwAgGQAAlAQAIAa_AQEA-gIAIcgBQAD-AgAh3AEBAPoCACHpAUAA_gIAIeoBBACQAwAh6wFAAP0CACEJBwAArwMAIAwAALADACANAACxAwAgvwEBAPoCACHIAUAA_gIAIdwBAQD6AgAh6QFAAP4CACHqAQQAkAMAIesBQAD9AgAhCQcAAMsDACAMAADMAwAgDQAAzQMAIL8BAQAAAAHIAUAAAAAB3AEBAAAAAekBQAAAAAHqAQQAAAAB6wFAAAAAAQMgAAD5BAAgjAIAAPoEACCQAgAAAQAgAyAAAPcEACCMAgAA-AQAIJACAABKACAEIAAAjgQAMIwCAACPBAAwkAIAAOgDADCRAgAAkQQAIAQgAACFBAAwjAIAAIYEADCQAgAAtgMAMJECAACIBAAgBCAAAPwDADCMAgAA_QMAMJACAADcAwAwkQIAAP8DACAAAAALIAAArQQAMCEAALIEADCMAgAArgQAMI0CAACvBAAwjgIAALEEADCPAgAAsQQAMJACAACxBAAwkQIAALAEACCSAgAAsQQAMJMCAACzBAAwlAIAALQEADALIAAAoQQAMCEAAKYEADCMAgAAogQAMI0CAACjBAAwjgIAAKUEADCPAgAApQQAMJACAAClBAAwkQIAAKQEACCSAgAApQQAMJMCAACnBAAwlAIAAKgEADAODwAA8QMAIBAAAPIDACC_AQEAAAABxgEAAAD3AQLIAUAAAAAB6QFAAAAAAe0BAQAAAAHuAQEAAAAB8AEAAADwAQLxAQEAAAAB8gEBAAAAAfMBAQAAAAH0AQQAAAAB9QEEAAAAAQIAAAAMACAgAACsBAAgAwAAAAwAICAAAKwEACAhAACrBAAgARkAAPYEADATBQAA7QIAIA8AAO4CACAQAADvAgAgvAEAAOoCADC9AQAACgAQvgEAAOoCADC_AQEAAAABxgEAAOwC9wEiyAFAALECACHpAUAAsQIAIewBAQCtAgAh7QEBAAAAAe4BAQCtAgAh8AEAAOsC8AEi8QEBAK4CACHyAQEArgIAIfMBAQCuAgAh9AEEAN4CACH1AQQA3gIAIQIAAAAMACAZAACrBAAgAgAAAKkEACAZAACqBAAgELwBAACoBAAwvQEAAKkEABC-AQAAqAQAML8BAQCtAgAhxgEAAOwC9wEiyAFAALECACHpAUAAsQIAIewBAQCtAgAh7QEBAK0CACHuAQEArQIAIfABAADrAvABIvEBAQCuAgAh8gEBAK4CACHzAQEArgIAIfQBBADeAgAh9QEEAN4CACEQvAEAAKgEADC9AQAAqQQAEL4BAACoBAAwvwEBAK0CACHGAQAA7AL3ASLIAUAAsQIAIekBQACxAgAh7AEBAK0CACHtAQEArQIAIe4BAQCtAgAh8AEAAOsC8AEi8QEBAK4CACHyAQEArgIAIfMBAQCuAgAh9AEEAN4CACH1AQQA3gIAIQy_AQEA-gIAIcYBAADUA_cBIsgBQAD-AgAh6QFAAP4CACHtAQEA-gIAIe4BAQD6AgAh8AEAANMD8AEi8QEBAPsCACHyAQEA-wIAIfMBAQD7AgAh9AEEAJADACH1AQQAkAMAIQ4PAADWAwAgEAAA1wMAIL8BAQD6AgAhxgEAANQD9wEiyAFAAP4CACHpAUAA_gIAIe0BAQD6AgAh7gEBAPoCACHwAQAA0wPwASLxAQEA-wIAIfIBAQD7AgAh8wEBAPsCACH0AQQAkAMAIfUBBACQAwAhDg8AAPEDACAQAADyAwAgvwEBAAAAAcYBAAAA9wECyAFAAAAAAekBQAAAAAHtAQEAAAAB7gEBAAAAAfABAAAA8AEC8QEBAAAAAfIBAQAAAAHzAQEAAAAB9AEEAAAAAfUBBAAAAAEUAwAAlwQAIA0AAJoEACAPAACZBAAgEAAAmwQAIL8BAQAAAAHGAQAAAIACAsgBQAAAAAHpAUAAAAAB7gEBAAAAAfEBAQAAAAHyAQEAAAAB8wEBAAAAAfcBAQAAAAH4AQEAAAAB-QEBAAAAAfoBAQAAAAH7AQEAAAAB_AEBAAAAAf0BAQAAAAH-AQEAAAABAgAAAAUAICAAALgEACADAAAABQAgIAAAuAQAICEAALcEACABGQAA9QQAMBkDAADhAgAgBQAA7QIAIA0AAOkCACAPAADuAgAgEAAA7wIAILwBAAD0AgAwvQEAAAMAEL4BAAD0AgAwvwEBAAAAAcYBAAD1AoACIsgBQACxAgAh6QFAALECACHsAQEArQIAIe4BAQCtAgAh8QEBAK0CACHyAQEArgIAIfMBAQCuAgAh9wEBAK4CACH4AQEAAAAB-QEBAAAAAfoBAQCuAgAh-wEBAK4CACH8AQEArgIAIf0BAQCuAgAh_gEBAK4CACECAAAABQAgGQAAtwQAIAIAAAC1BAAgGQAAtgQAIBS8AQAAtAQAML0BAAC1BAAQvgEAALQEADC_AQEArQIAIcYBAAD1AoACIsgBQACxAgAh6QFAALECACHsAQEArQIAIe4BAQCtAgAh8QEBAK0CACHyAQEArgIAIfMBAQCuAgAh9wEBAK4CACH4AQEArgIAIfkBAQCtAgAh-gEBAK4CACH7AQEArgIAIfwBAQCuAgAh_QEBAK4CACH-AQEArgIAIRS8AQAAtAQAML0BAAC1BAAQvgEAALQEADC_AQEArQIAIcYBAAD1AoACIsgBQACxAgAh6QFAALECACHsAQEArQIAIe4BAQCtAgAh8QEBAK0CACHyAQEArgIAIfMBAQCuAgAh9wEBAK4CACH4AQEArgIAIfkBAQCtAgAh-gEBAK4CACH7AQEArgIAIfwBAQCuAgAh_QEBAK4CACH-AQEArgIAIRC_AQEA-gIAIcYBAAD2A4ACIsgBQAD-AgAh6QFAAP4CACHuAQEA-gIAIfEBAQD6AgAh8gEBAPsCACHzAQEA-wIAIfcBAQD7AgAh-AEBAPsCACH5AQEA-gIAIfoBAQD7AgAh-wEBAPsCACH8AQEA-wIAIf0BAQD7AgAh_gEBAPsCACEUAwAA9wMAIA0AAPoDACAPAAD5AwAgEAAA-wMAIL8BAQD6AgAhxgEAAPYDgAIiyAFAAP4CACHpAUAA_gIAIe4BAQD6AgAh8QEBAPoCACHyAQEA-wIAIfMBAQD7AgAh9wEBAPsCACH4AQEA-wIAIfkBAQD6AgAh-gEBAPsCACH7AQEA-wIAIfwBAQD7AgAh_QEBAPsCACH-AQEA-wIAIRQDAACXBAAgDQAAmgQAIA8AAJkEACAQAACbBAAgvwEBAAAAAcYBAAAAgAICyAFAAAAAAekBQAAAAAHuAQEAAAAB8QEBAAAAAfIBAQAAAAHzAQEAAAAB9wEBAAAAAfgBAQAAAAH5AQEAAAAB-gEBAAAAAfsBAQAAAAH8AQEAAAAB_QEBAAAAAf4BAQAAAAEEIAAArQQAMIwCAACuBAAwkAIAALEEADCRAgAAsAQAIAQgAAChBAAwjAIAAKIEADCQAgAApQQAMJECAACkBAAgAAAAAAABkgIAAACHAgIBkgIAAACJAgILIAAA2gQAMCEAAN4EADCMAgAA2wQAMI0CAADcBAAwjgIAALEEADCPAgAAsQQAMJACAACxBAAwkQIAAN0EACCSAgAAsQQAMJMCAADfBAAwlAIAALQEADALIAAAzgQAMCEAANMEADCMAgAAzwQAMI0CAADQBAAwjgIAANIEADCPAgAA0gQAMJACAADSBAAwkQIAANEEACCSAgAA0gQAMJMCAADUBAAwlAIAANUEADALIAAAxQQAMCEAAMkEADCMAgAAxgQAMI0CAADHBAAwjgIAALYDADCPAgAAtgMAMJACAAC2AwAwkQIAAMgEACCSAgAAtgMAMJMCAADKBAAwlAIAALkDADAUBgAApQMAIAgAAKYDACAKAACoAwAgvwEBAAAAAcABAQAAAAHDAQEAAAABxAEBAAAAAcYBAAAA5QECyAFAAAAAAdgBQAAAAAHbAQEAAAAB3QEBAAAAAd8BBAAAAAHiAQEAAAAB4wEBAAAAAeUBAQAAAAHmAQEAAAAB5wEBAAAAAegBQAAAAAHpAUAAAAABAgAAABoAICAAAM0EACADAAAAGgAgIAAAzQQAICEAAMwEACABGQAA9AQAMAIAAAAaACAZAADMBAAgAgAAALoDACAZAADLBAAgEb8BAQD6AgAhwAEBAPoCACHDAQEA-wIAIcQBAQD7AgAhxgEAAJsD5QEiyAFAAP4CACHYAUAA_QIAIdsBAQD6AgAh3QEBAPoCACHfAQQAkAMAIeIBAQD6AgAh4wEBAPoCACHlAQEA-wIAIeYBAQD7AgAh5wEBAPsCACHoAUAA_QIAIekBQAD-AgAhFAYAAJwDACAIAACdAwAgCgAAnwMAIL8BAQD6AgAhwAEBAPoCACHDAQEA-wIAIcQBAQD7AgAhxgEAAJsD5QEiyAFAAP4CACHYAUAA_QIAIdsBAQD6AgAh3QEBAPoCACHfAQQAkAMAIeIBAQD6AgAh4wEBAPoCACHlAQEA-wIAIeYBAQD7AgAh5wEBAPsCACHoAUAA_QIAIekBQAD-AgAhFAYAAKUDACAIAACmAwAgCgAAqAMAIL8BAQAAAAHAAQEAAAABwwEBAAAAAcQBAQAAAAHGAQAAAOUBAsgBQAAAAAHYAUAAAAAB2wEBAAAAAd0BAQAAAAHfAQQAAAAB4gEBAAAAAeMBAQAAAAHlAQEAAAAB5gEBAAAAAecBAQAAAAHoAUAAAAAB6QFAAAAAAQe_AQEAAAAByAFAAAAAAdYBAQAAAAHXAQEAAAAB2AFAAAAAAdkBQAAAAAHaAUAAAAABAgAAAC4AICAAANkEACADAAAALgAgIAAA2QQAICEAANgEACABGQAA8wQAMAwSAADZAgAgvAEAANgCADC9AQAALAAQvgEAANgCADC_AQEAAAAByAFAALECACHVAQEArQIAIdYBAQAAAAHXAQEArQIAIdgBQACxAgAh2QFAALACACHaAUAAsAIAIQIAAAAuACAZAADYBAAgAgAAANYEACAZAADXBAAgC7wBAADVBAAwvQEAANYEABC-AQAA1QQAML8BAQCtAgAhyAFAALECACHVAQEArQIAIdYBAQCtAgAh1wEBAK0CACHYAUAAsQIAIdkBQACwAgAh2gFAALACACELvAEAANUEADC9AQAA1gQAEL4BAADVBAAwvwEBAK0CACHIAUAAsQIAIdUBAQCtAgAh1gEBAK0CACHXAQEArQIAIdgBQACxAgAh2QFAALACACHaAUAAsAIAIQe_AQEA-gIAIcgBQAD-AgAh1gEBAPoCACHXAQEA-gIAIdgBQAD-AgAh2QFAAP0CACHaAUAA_QIAIQe_AQEA-gIAIcgBQAD-AgAh1gEBAPoCACHXAQEA-gIAIdgBQAD-AgAh2QFAAP0CACHaAUAA_QIAIQe_AQEAAAAByAFAAAAAAdYBAQAAAAHXAQEAAAAB2AFAAAAAAdkBQAAAAAHaAUAAAAABFAUAAJgEACANAACaBAAgDwAAmQQAIBAAAJsEACC_AQEAAAABxgEAAACAAgLIAUAAAAAB6QFAAAAAAewBAQAAAAHuAQEAAAAB8QEBAAAAAfIBAQAAAAHzAQEAAAAB-AEBAAAAAfkBAQAAAAH6AQEAAAAB-wEBAAAAAfwBAQAAAAH9AQEAAAAB_gEBAAAAAQIAAAAFACAgAADiBAAgAwAAAAUAICAAAOIEACAhAADhBAAgARkAAPIEADACAAAABQAgGQAA4QQAIAIAAAC1BAAgGQAA4AQAIBC_AQEA-gIAIcYBAAD2A4ACIsgBQAD-AgAh6QFAAP4CACHsAQEA-gIAIe4BAQD6AgAh8QEBAPoCACHyAQEA-wIAIfMBAQD7AgAh-AEBAPsCACH5AQEA-gIAIfoBAQD7AgAh-wEBAPsCACH8AQEA-wIAIf0BAQD7AgAh_gEBAPsCACEUBQAA-AMAIA0AAPoDACAPAAD5AwAgEAAA-wMAIL8BAQD6AgAhxgEAAPYDgAIiyAFAAP4CACHpAUAA_gIAIewBAQD6AgAh7gEBAPoCACHxAQEA-gIAIfIBAQD7AgAh8wEBAPsCACH4AQEA-wIAIfkBAQD6AgAh-gEBAPsCACH7AQEA-wIAIfwBAQD7AgAh_QEBAPsCACH-AQEA-wIAIRQFAACYBAAgDQAAmgQAIA8AAJkEACAQAACbBAAgvwEBAAAAAcYBAAAAgAICyAFAAAAAAekBQAAAAAHsAQEAAAAB7gEBAAAAAfEBAQAAAAHyAQEAAAAB8wEBAAAAAfgBAQAAAAH5AQEAAAAB-gEBAAAAAfsBAQAAAAH8AQEAAAAB_QEBAAAAAf4BAQAAAAEEIAAA2gQAMIwCAADbBAAwkAIAALEEADCRAgAA3QQAIAQgAADOBAAwjAIAAM8EADCQAgAA0gQAMJECAADRBAAgBCAAAMUEADCMAgAAxgQAMJACAAC2AwAwkQIAAMgEACAAAAYEAAC7BAAgDQAA5wQAIBMAAOYEACDuAQAA9gIAIIQCAAD2AgAghQIAAPYCACAOAwAA6AQAIAUAAO8EACANAADnBAAgDwAA8AQAIBAAAPEEACDyAQAA9gIAIPMBAAD2AgAg9wEAAPYCACD4AQAA9gIAIPoBAAD2AgAg-wEAAPYCACD8AQAA9gIAIP0BAAD2AgAg_gEAAPYCACAGBQAA7wQAIA8AAPAEACAQAADxBAAg8QEAAPYCACDyAQAA9gIAIPMBAAD2AgAgBQYAAOkEACAHAADqBAAgDAAA7gQAIA0AAOcEACDrAQAA9gIAIAIIAADrBAAgCwAA7QQAIAwGAADpBAAgCAAA6wQAIAkAAOgEACAKAADsBAAgwwEAAPYCACDEAQAA9gIAINgBAAD2AgAg4QEAAPYCACDlAQAA9gIAIOYBAAD2AgAg5wEAAPYCACDoAQAA9gIAIAADBAAAuwQAIBEAALwEACD6AQAA9gIAIAAAEL8BAQAAAAHGAQAAAIACAsgBQAAAAAHpAUAAAAAB7AEBAAAAAe4BAQAAAAHxAQEAAAAB8gEBAAAAAfMBAQAAAAH4AQEAAAAB-QEBAAAAAfoBAQAAAAH7AQEAAAAB_AEBAAAAAf0BAQAAAAH-AQEAAAABB78BAQAAAAHIAUAAAAAB1gEBAAAAAdcBAQAAAAHYAUAAAAAB2QFAAAAAAdoBQAAAAAERvwEBAAAAAcABAQAAAAHDAQEAAAABxAEBAAAAAcYBAAAA5QECyAFAAAAAAdgBQAAAAAHbAQEAAAAB3QEBAAAAAd8BBAAAAAHiAQEAAAAB4wEBAAAAAeUBAQAAAAHmAQEAAAAB5wEBAAAAAegBQAAAAAHpAUAAAAABEL8BAQAAAAHGAQAAAIACAsgBQAAAAAHpAUAAAAAB7gEBAAAAAfEBAQAAAAHyAQEAAAAB8wEBAAAAAfcBAQAAAAH4AQEAAAAB-QEBAAAAAfoBAQAAAAH7AQEAAAAB_AEBAAAAAf0BAQAAAAH-AQEAAAABDL8BAQAAAAHGAQAAAPcBAsgBQAAAAAHpAUAAAAAB7QEBAAAAAe4BAQAAAAHwAQAAAPABAvEBAQAAAAHyAQEAAAAB8wEBAAAAAfQBBAAAAAH1AQQAAAABBxEAALoEACC_AQEAAAAByAFAAAAAAekBQAAAAAHuAQEAAAAB-QEBAAAAAfoBAQAAAAECAAAASgAgIAAA9wQAIAsNAADlBAAgEwAA5AQAIL8BAQAAAAHGAQAAAIkCAsgBQAAAAAHpAUAAAAAB7gEBAAAAAYMCAQAAAAGEAgEAAAABhQIBAAAAAYcCAAAAhwICAgAAAAEAICAAAPkEACAGvwEBAAAAAcgBQAAAAAHcAQEAAAAB6QFAAAAAAeoBBAAAAAHrAUAAAAABEb8BAQAAAAHAAQEAAAABwwEBAAAAAcQBAQAAAAHGAQAAAOUBAsgBQAAAAAHYAUAAAAAB3QEBAAAAAd8BBAAAAAHhAQEAAAAB4gEBAAAAAeMBAQAAAAHlAQEAAAAB5gEBAAAAAecBAQAAAAHoAUAAAAAB6QFAAAAAAQO_AQEAAAAByAFAAAAAAdwBAQAAAAEDAAAATQAgIAAA9wQAICEAAIAFACAJAAAATQAgEQAAoAQAIBkAAIAFACC_AQEA-gIAIcgBQAD-AgAh6QFAAP4CACHuAQEA-gIAIfkBAQD6AgAh-gEBAPsCACEHEQAAoAQAIL8BAQD6AgAhyAFAAP4CACHpAUAA_gIAIe4BAQD6AgAh-QEBAPoCACH6AQEA-wIAIQMAAAAHACAgAAD5BAAgIQAAgwUAIA0AAAAHACANAADEBAAgEwAAwwQAIBkAAIMFACC_AQEA-gIAIcYBAADBBIkCIsgBQAD-AgAh6QFAAP4CACHuAQEA-wIAIYMCAQD6AgAhhAIBAPsCACGFAgEA-wIAIYcCAADABIcCIgsNAADEBAAgEwAAwwQAIL8BAQD6AgAhxgEAAMEEiQIiyAFAAP4CACHpAUAA_gIAIe4BAQD7AgAhgwIBAPoCACGEAgEA-wIAIYUCAQD7AgAhhwIAAMAEhwIiBwQAALkEACC_AQEAAAAByAFAAAAAAekBQAAAAAHuAQEAAAAB-QEBAAAAAfoBAQAAAAECAAAASgAgIAAAhAUAIAa_AQEAAAAByAFAAAAAAdsBAQAAAAHpAUAAAAAB6gEEAAAAAesBQAAAAAEDvwEBAAAAAcgBQAAAAAHbAQEAAAABAwAAAE0AICAAAIQFACAhAACKBQAgCQAAAE0AIAQAAJ8EACAZAACKBQAgvwEBAPoCACHIAUAA_gIAIekBQAD-AgAh7gEBAPoCACH5AQEA-gIAIfoBAQD7AgAhBwQAAJ8EACC_AQEA-gIAIcgBQAD-AgAh6QFAAP4CACHuAQEA-gIAIfkBAQD6AgAh-gEBAPsCACEPBQAA8AMAIBAAAPIDACC_AQEAAAABxgEAAAD3AQLIAUAAAAAB6QFAAAAAAewBAQAAAAHtAQEAAAAB7gEBAAAAAfABAAAA8AEC8QEBAAAAAfIBAQAAAAHzAQEAAAAB9AEEAAAAAfUBBAAAAAECAAAADAAgIAAAiwUAIBUDAACXBAAgBQAAmAQAIA0AAJoEACAQAACbBAAgvwEBAAAAAcYBAAAAgAICyAFAAAAAAekBQAAAAAHsAQEAAAAB7gEBAAAAAfEBAQAAAAHyAQEAAAAB8wEBAAAAAfcBAQAAAAH4AQEAAAAB-QEBAAAAAfoBAQAAAAH7AQEAAAAB_AEBAAAAAf0BAQAAAAH-AQEAAAABAgAAAAUAICAAAI0FACAFvwEBAAAAAcYBAAAA4QECyAFAAAAAAd4BAQAAAAHfAQQAAAABEb8BAQAAAAHAAQEAAAABwwEBAAAAAcQBAQAAAAHGAQAAAOUBAsgBQAAAAAHYAUAAAAAB2wEBAAAAAd8BBAAAAAHhAQEAAAAB4gEBAAAAAeMBAQAAAAHlAQEAAAAB5gEBAAAAAecBAQAAAAHoAUAAAAAB6QFAAAAAAQMAAAAKACAgAACLBQAgIQAAkwUAIBEAAAAKACAFAADVAwAgEAAA1wMAIBkAAJMFACC_AQEA-gIAIcYBAADUA_cBIsgBQAD-AgAh6QFAAP4CACHsAQEA-gIAIe0BAQD6AgAh7gEBAPoCACHwAQAA0wPwASLxAQEA-wIAIfIBAQD7AgAh8wEBAPsCACH0AQQAkAMAIfUBBACQAwAhDwUAANUDACAQAADXAwAgvwEBAPoCACHGAQAA1AP3ASLIAUAA_gIAIekBQAD-AgAh7AEBAPoCACHtAQEA-gIAIe4BAQD6AgAh8AEAANMD8AEi8QEBAPsCACHyAQEA-wIAIfMBAQD7AgAh9AEEAJADACH1AQQAkAMAIQMAAAADACAgAACNBQAgIQAAlgUAIBcAAAADACADAAD3AwAgBQAA-AMAIA0AAPoDACAQAAD7AwAgGQAAlgUAIL8BAQD6AgAhxgEAAPYDgAIiyAFAAP4CACHpAUAA_gIAIewBAQD6AgAh7gEBAPoCACHxAQEA-gIAIfIBAQD7AgAh8wEBAPsCACH3AQEA-wIAIfgBAQD7AgAh-QEBAPoCACH6AQEA-wIAIfsBAQD7AgAh_AEBAPsCACH9AQEA-wIAIf4BAQD7AgAhFQMAAPcDACAFAAD4AwAgDQAA-gMAIBAAAPsDACC_AQEA-gIAIcYBAAD2A4ACIsgBQAD-AgAh6QFAAP4CACHsAQEA-gIAIe4BAQD6AgAh8QEBAPoCACHyAQEA-wIAIfMBAQD7AgAh9wEBAPsCACH4AQEA-wIAIfkBAQD6AgAh-gEBAPsCACH7AQEA-wIAIfwBAQD7AgAh_QEBAPsCACH-AQEA-wIAIQsEAADjBAAgEwAA5AQAIL8BAQAAAAHGAQAAAIkCAsgBQAAAAAHpAUAAAAAB7gEBAAAAAYMCAQAAAAGEAgEAAAABhQIBAAAAAYcCAAAAhwICAgAAAAEAICAAAJcFACAKBgAAygMAIAcAAMsDACAMAADMAwAgvwEBAAAAAcgBQAAAAAHbAQEAAAAB3AEBAAAAAekBQAAAAAHqAQQAAAAB6wFAAAAAAQIAAAAQACAgAACZBQAgFQMAAJcEACAFAACYBAAgDwAAmQQAIBAAAJsEACC_AQEAAAABxgEAAACAAgLIAUAAAAAB6QFAAAAAAewBAQAAAAHuAQEAAAAB8QEBAAAAAfIBAQAAAAHzAQEAAAAB9wEBAAAAAfgBAQAAAAH5AQEAAAAB-gEBAAAAAfsBAQAAAAH8AQEAAAAB_QEBAAAAAf4BAQAAAAECAAAABQAgIAAAmwUAIAMAAAAHACAgAACXBQAgIQAAnwUAIA0AAAAHACAEAADCBAAgEwAAwwQAIBkAAJ8FACC_AQEA-gIAIcYBAADBBIkCIsgBQAD-AgAh6QFAAP4CACHuAQEA-wIAIYMCAQD6AgAhhAIBAPsCACGFAgEA-wIAIYcCAADABIcCIgsEAADCBAAgEwAAwwQAIL8BAQD6AgAhxgEAAMEEiQIiyAFAAP4CACHpAUAA_gIAIe4BAQD7AgAhgwIBAPoCACGEAgEA-wIAIYUCAQD7AgAhhwIAAMAEhwIiAwAAAA4AICAAAJkFACAhAACiBQAgDAAAAA4AIAYAAK4DACAHAACvAwAgDAAAsAMAIBkAAKIFACC_AQEA-gIAIcgBQAD-AgAh2wEBAPoCACHcAQEA-gIAIekBQAD-AgAh6gEEAJADACHrAUAA_QIAIQoGAACuAwAgBwAArwMAIAwAALADACC_AQEA-gIAIcgBQAD-AgAh2wEBAPoCACHcAQEA-gIAIekBQAD-AgAh6gEEAJADACHrAUAA_QIAIQMAAAADACAgAACbBQAgIQAApQUAIBcAAAADACADAAD3AwAgBQAA-AMAIA8AAPkDACAQAAD7AwAgGQAApQUAIL8BAQD6AgAhxgEAAPYDgAIiyAFAAP4CACHpAUAA_gIAIewBAQD6AgAh7gEBAPoCACHxAQEA-gIAIfIBAQD7AgAh8wEBAPsCACH3AQEA-wIAIfgBAQD7AgAh-QEBAPoCACH6AQEA-wIAIfsBAQD7AgAh_AEBAPsCACH9AQEA-wIAIf4BAQD7AgAhFQMAAPcDACAFAAD4AwAgDwAA-QMAIBAAAPsDACC_AQEA-gIAIcYBAAD2A4ACIsgBQAD-AgAh6QFAAP4CACHsAQEA-gIAIe4BAQD6AgAh8QEBAPoCACHyAQEA-wIAIfMBAQD7AgAh9wEBAPsCACH4AQEA-wIAIfkBAQD6AgAh-gEBAPsCACH7AQEA-wIAIfwBAQD7AgAh_QEBAPsCACH-AQEA-wIAIRUGAAClAwAgCAAApgMAIAkAAKcDACC_AQEAAAABwAEBAAAAAcMBAQAAAAHEAQEAAAABxgEAAADlAQLIAUAAAAAB2AFAAAAAAdsBAQAAAAHdAQEAAAAB3wEEAAAAAeEBAQAAAAHiAQEAAAAB4wEBAAAAAeUBAQAAAAHmAQEAAAAB5wEBAAAAAegBQAAAAAHpAUAAAAABAgAAABoAICAAAKYFACAKBgAAygMAIAcAAMsDACANAADNAwAgvwEBAAAAAcgBQAAAAAHbAQEAAAAB3AEBAAAAAekBQAAAAAHqAQQAAAAB6wFAAAAAAQIAAAAQACAgAACoBQAgAwAAABgAICAAAKYFACAhAACsBQAgFwAAABgAIAYAAJwDACAIAACdAwAgCQAAngMAIBkAAKwFACC_AQEA-gIAIcABAQD6AgAhwwEBAPsCACHEAQEA-wIAIcYBAACbA-UBIsgBQAD-AgAh2AFAAP0CACHbAQEA-gIAId0BAQD6AgAh3wEEAJADACHhAQEA-wIAIeIBAQD6AgAh4wEBAPoCACHlAQEA-wIAIeYBAQD7AgAh5wEBAPsCACHoAUAA_QIAIekBQAD-AgAhFQYAAJwDACAIAACdAwAgCQAAngMAIL8BAQD6AgAhwAEBAPoCACHDAQEA-wIAIcQBAQD7AgAhxgEAAJsD5QEiyAFAAP4CACHYAUAA_QIAIdsBAQD6AgAh3QEBAPoCACHfAQQAkAMAIeEBAQD7AgAh4gEBAPoCACHjAQEA-gIAIeUBAQD7AgAh5gEBAPsCACHnAQEA-wIAIegBQAD9AgAh6QFAAP4CACEDAAAADgAgIAAAqAUAICEAAK8FACAMAAAADgAgBgAArgMAIAcAAK8DACANAACxAwAgGQAArwUAIL8BAQD6AgAhyAFAAP4CACHbAQEA-gIAIdwBAQD6AgAh6QFAAP4CACHqAQQAkAMAIesBQAD9AgAhCgYAAK4DACAHAACvAwAgDQAAsQMAIL8BAQD6AgAhyAFAAP4CACHbAQEA-gIAIdwBAQD6AgAh6QFAAP4CACHqAQQAkAMAIesBQAD9AgAhDwUAAPADACAPAADxAwAgvwEBAAAAAcYBAAAA9wECyAFAAAAAAekBQAAAAAHsAQEAAAAB7QEBAAAAAe4BAQAAAAHwAQAAAPABAvEBAQAAAAHyAQEAAAAB8wEBAAAAAfQBBAAAAAH1AQQAAAABAgAAAAwAICAAALAFACAVAwAAlwQAIAUAAJgEACANAACaBAAgDwAAmQQAIL8BAQAAAAHGAQAAAIACAsgBQAAAAAHpAUAAAAAB7AEBAAAAAe4BAQAAAAHxAQEAAAAB8gEBAAAAAfMBAQAAAAH3AQEAAAAB-AEBAAAAAfkBAQAAAAH6AQEAAAAB-wEBAAAAAfwBAQAAAAH9AQEAAAAB_gEBAAAAAQIAAAAFACAgAACyBQAgAwAAAAoAICAAALAFACAhAAC2BQAgEQAAAAoAIAUAANUDACAPAADWAwAgGQAAtgUAIL8BAQD6AgAhxgEAANQD9wEiyAFAAP4CACHpAUAA_gIAIewBAQD6AgAh7QEBAPoCACHuAQEA-gIAIfABAADTA_ABIvEBAQD7AgAh8gEBAPsCACHzAQEA-wIAIfQBBACQAwAh9QEEAJADACEPBQAA1QMAIA8AANYDACC_AQEA-gIAIcYBAADUA_cBIsgBQAD-AgAh6QFAAP4CACHsAQEA-gIAIe0BAQD6AgAh7gEBAPoCACHwAQAA0wPwASLxAQEA-wIAIfIBAQD7AgAh8wEBAPsCACH0AQQAkAMAIfUBBACQAwAhAwAAAAMAICAAALIFACAhAAC5BQAgFwAAAAMAIAMAAPcDACAFAAD4AwAgDQAA-gMAIA8AAPkDACAZAAC5BQAgvwEBAPoCACHGAQAA9gOAAiLIAUAA_gIAIekBQAD-AgAh7AEBAPoCACHuAQEA-gIAIfEBAQD6AgAh8gEBAPsCACHzAQEA-wIAIfcBAQD7AgAh-AEBAPsCACH5AQEA-gIAIfoBAQD7AgAh-wEBAPsCACH8AQEA-wIAIf0BAQD7AgAh_gEBAPsCACEVAwAA9wMAIAUAAPgDACANAAD6AwAgDwAA-QMAIL8BAQD6AgAhxgEAAPYDgAIiyAFAAP4CACHpAUAA_gIAIewBAQD6AgAh7gEBAPoCACHxAQEA-gIAIfIBAQD7AgAh8wEBAPsCACH3AQEA-wIAIfgBAQD7AgAh-QEBAPoCACH6AQEA-wIAIfsBAQD7AgAh_AEBAPsCACH9AQEA-wIAIf4BAQD7AgAhCwQAAOMEACANAADlBAAgvwEBAAAAAcYBAAAAiQICyAFAAAAAAekBQAAAAAHuAQEAAAABgwIBAAAAAYQCAQAAAAGFAgEAAAABhwIAAACHAgICAAAAAQAgIAAAugUAIAMAAAAHACAgAAC6BQAgIQAAvgUAIA0AAAAHACAEAADCBAAgDQAAxAQAIBkAAL4FACC_AQEA-gIAIcYBAADBBIkCIsgBQAD-AgAh6QFAAP4CACHuAQEA-wIAIYMCAQD6AgAhhAIBAPsCACGFAgEA-wIAIYcCAADABIcCIgsEAADCBAAgDQAAxAQAIL8BAQD6AgAhxgEAAMEEiQIiyAFAAP4CACHpAUAA_gIAIe4BAQD7AgAhgwIBAPoCACGEAgEA-wIAIYUCAQD7AgAhhwIAAMAEhwIiBAQGAg0wBw4ADhMvDQYDCAEFAAMNJwcOAAwPJgUQKAkDBAkCDgALEQ0EBAUAAw4ACg8RBRAhCQUGAAIHAAQMFQYNGwcOAAgCCAAFCwAHBAYAAggABQkWAQoXBgIMHAANHQACBgACBwAEAg8iABAjAAIEJAARJQADDSoADykAECsAARIAAQMEMQANMwATMgAAAAADDgATJgAUJwAVAAAAAw4AEyYAFCcAFQAAAw4AGiYAGycAHAAAAAMOABomABsnABwCA20BBQADAgNzAQUAAwMOACEmACInACMAAAADDgAhJgAiJwAjAQUAAwEFAAMFDgAoJgArJwAsWAApWQAqAAAAAAAFDgAoJgArJwAsWAApWQAqAgYAAgcABAIGAAIHAAQFDgAxJgA0JwA1WAAyWQAzAAAAAAAFDgAxJgA0JwA1WAAyWQAzAwYAAggABQmxAQEDBgACCAAFCbcBAQUOADomAD0nAD5YADtZADwAAAAAAAUOADomAD0nAD5YADtZADwCCAAFCwAHAggABQsABwUOAEMmAEYnAEdYAERZAEUAAAAAAAUOAEMmAEYnAEdYAERZAEUCBgACBwAEAgYAAgcABAMOAEwmAE0nAE4AAAADDgBMJgBNJwBOARIAAQESAAEDDgBTJgBUJwBVAAAAAw4AUyYAVCcAVQAAAAMOAFsmAFwnAF0AAAADDgBbJgBcJwBdFAIBFTQBFjYBFzcBGDgBGjoBGzwPHD0QHT8BHkEPH0IRIkMBI0QBJEUPKEgSKUkWKksDK0wDLE8DLVADLlEDL1MDMFUPMVYXMlgDM1oPNFsYNVwDNl0DN14POGEZOWIdOmMCO2QCPGUCPWYCPmcCP2kCQGsPQWweQm8CQ3EPRHIfRXQCRnUCR3YPSHkgSXokSnsES3wETH0ETX4ETn8ET4EBBFCDAQ9RhAElUoYBBFOIAQ9UiQEmVYoBBFaLAQRXjAEPWo8BJ1uQAS1ckQEFXZIBBV6TAQVflAEFYJUBBWGXAQVimQEPY5oBLmScAQVlngEPZp8BL2egAQVooQEFaaIBD2qlATBrpgE2bKcBB22oAQduqQEHb6oBB3CrAQdxrQEHcq8BD3OwATd0swEHdbUBD3a2ATh3uAEHeLkBB3m6AQ96vQE5e74BP3y_AQZ9wAEGfsEBBn_CAQaAAcMBBoEBxQEGggHHAQ-DAcgBQIQBygEGhQHMAQ-GAc0BQYcBzgEGiAHPAQaJAdABD4oB0wFCiwHUAUiMAdUBCY0B1gEJjgHXAQmPAdgBCZAB2QEJkQHbAQmSAd0BD5MB3gFJlAHgAQmVAeIBD5YB4wFKlwHkAQmYAeUBCZkB5gEPmgHpAUubAeoBT5wB6wENnQHsAQ2eAe0BDZ8B7gENoAHvAQ2hAfEBDaIB8wEPowH0AVCkAfYBDaUB-AEPpgH5AVGnAfoBDagB-wENqQH8AQ-qAf8BUqsBgAJWrAGCAletAYMCV64BhgJXrwGHAlewAYgCV7EBigJXsgGMAg-zAY0CWLQBjwJXtQGRAg-2AZICWbcBkwJXuAGUAle5AZUCD7oBmAJauwGZAl4"
};
async function decodeBase64AsWasm(wasmBase64) {
  const { Buffer: Buffer2 } = await import("node:buffer");
  const wasmArray = Buffer2.from(wasmBase64, "base64");
  return new WebAssembly.Module(wasmArray);
}
config.compilerWasm = {
  getRuntime: async () => await import("@prisma/client/runtime/query_compiler_fast_bg.postgresql.mjs"),
  getQueryCompilerWasmModule: async () => {
    const { wasm } = await import("@prisma/client/runtime/query_compiler_fast_bg.postgresql.wasm-base64.mjs");
    return await decodeBase64AsWasm(wasm);
  },
  importName: "./query_compiler_fast_bg.js"
};
function getPrismaClientClass() {
  return runtime.getPrismaClient(config);
}

// server/src/generated/prisma/internal/prismaNamespace.ts
var prismaNamespace_exports = {};
__export(prismaNamespace_exports, {
  AnyNull: () => AnyNull2,
  AuthSessionScalarFieldEnum: () => AuthSessionScalarFieldEnum,
  BidScalarFieldEnum: () => BidScalarFieldEnum,
  BoardMembershipScalarFieldEnum: () => BoardMembershipScalarFieldEnum,
  BoardScalarFieldEnum: () => BoardScalarFieldEnum,
  BusinessScalarFieldEnum: () => BusinessScalarFieldEnum,
  CategoryScalarFieldEnum: () => CategoryScalarFieldEnum,
  ClickScalarFieldEnum: () => ClickScalarFieldEnum,
  DbNull: () => DbNull2,
  Decimal: () => Decimal2,
  JsonNull: () => JsonNull2,
  ModelName: () => ModelName,
  NullTypes: () => NullTypes2,
  NullsOrder: () => NullsOrder,
  PaymentScalarFieldEnum: () => PaymentScalarFieldEnum,
  PaymentWebhookEventScalarFieldEnum: () => PaymentWebhookEventScalarFieldEnum,
  PrismaClientInitializationError: () => PrismaClientInitializationError2,
  PrismaClientKnownRequestError: () => PrismaClientKnownRequestError2,
  PrismaClientRustPanicError: () => PrismaClientRustPanicError2,
  PrismaClientUnknownRequestError: () => PrismaClientUnknownRequestError2,
  PrismaClientValidationError: () => PrismaClientValidationError2,
  QueryMode: () => QueryMode,
  SortOrder: () => SortOrder,
  Sql: () => Sql2,
  TransactionIsolationLevel: () => TransactionIsolationLevel,
  UserScalarFieldEnum: () => UserScalarFieldEnum,
  defineExtension: () => defineExtension,
  empty: () => empty2,
  getExtensionContext: () => getExtensionContext,
  join: () => join2,
  prismaVersion: () => prismaVersion,
  raw: () => raw2,
  sql: () => sql
});
import * as runtime2 from "@prisma/client/runtime/client";
var PrismaClientKnownRequestError2 = runtime2.PrismaClientKnownRequestError;
var PrismaClientUnknownRequestError2 = runtime2.PrismaClientUnknownRequestError;
var PrismaClientRustPanicError2 = runtime2.PrismaClientRustPanicError;
var PrismaClientInitializationError2 = runtime2.PrismaClientInitializationError;
var PrismaClientValidationError2 = runtime2.PrismaClientValidationError;
var sql = runtime2.sqltag;
var empty2 = runtime2.empty;
var join2 = runtime2.join;
var raw2 = runtime2.raw;
var Sql2 = runtime2.Sql;
var Decimal2 = runtime2.Decimal;
var getExtensionContext = runtime2.Extensions.getExtensionContext;
var prismaVersion = {
  client: "7.10.0",
  engine: "0edf323efd1d98336f3f0a68684b56f689b900d3"
};
var NullTypes2 = {
  DbNull: runtime2.NullTypes.DbNull,
  JsonNull: runtime2.NullTypes.JsonNull,
  AnyNull: runtime2.NullTypes.AnyNull
};
var DbNull2 = runtime2.DbNull;
var JsonNull2 = runtime2.JsonNull;
var AnyNull2 = runtime2.AnyNull;
var ModelName = {
  User: "User",
  Category: "Category",
  Business: "Business",
  Board: "Board",
  BoardMembership: "BoardMembership",
  Payment: "Payment",
  Bid: "Bid",
  Click: "Click",
  AuthSession: "AuthSession",
  PaymentWebhookEvent: "PaymentWebhookEvent"
};
var TransactionIsolationLevel = runtime2.makeStrictEnum({
  ReadUncommitted: "ReadUncommitted",
  ReadCommitted: "ReadCommitted",
  RepeatableRead: "RepeatableRead",
  Serializable: "Serializable"
});
var UserScalarFieldEnum = {
  id: "id",
  email: "email",
  name: "name",
  passwordHash: "passwordHash",
  googleId: "googleId",
  role: "role",
  status: "status",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var CategoryScalarFieldEnum = {
  id: "id",
  name: "name",
  slug: "slug",
  description: "description",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var BusinessScalarFieldEnum = {
  id: "id",
  ownerId: "ownerId",
  manageTokenHash: "manageTokenHash",
  categoryId: "categoryId",
  name: "name",
  slug: "slug",
  description: "description",
  website: "website",
  contactEmail: "contactEmail",
  contactPhone: "contactPhone",
  logoUrl: "logoUrl",
  country: "country",
  state: "state",
  city: "city",
  status: "status",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var BoardScalarFieldEnum = {
  id: "id",
  categoryId: "categoryId",
  key: "key",
  name: "name",
  scope: "scope",
  country: "country",
  state: "state",
  city: "city",
  minBidPaise: "minBidPaise",
  bidIncrementPaise: "bidIncrementPaise",
  status: "status",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var BoardMembershipScalarFieldEnum = {
  id: "id",
  businessId: "businessId",
  boardId: "boardId",
  totalSpendPaise: "totalSpendPaise",
  lastBidAt: "lastBidAt",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var PaymentScalarFieldEnum = {
  id: "id",
  businessId: "businessId",
  membershipId: "membershipId",
  initiatedById: "initiatedById",
  provider: "provider",
  providerOrderId: "providerOrderId",
  providerPaymentId: "providerPaymentId",
  idempotencyKey: "idempotencyKey",
  amountPaise: "amountPaise",
  currency: "currency",
  status: "status",
  failureReason: "failureReason",
  providerRefundId: "providerRefundId",
  refundReason: "refundReason",
  refundedAt: "refundedAt",
  expiresAt: "expiresAt",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var BidScalarFieldEnum = {
  id: "id",
  membershipId: "membershipId",
  paymentId: "paymentId",
  amountPaise: "amountPaise",
  status: "status",
  createdAt: "createdAt"
};
var ClickScalarFieldEnum = {
  id: "id",
  businessId: "businessId",
  boardId: "boardId",
  createdAt: "createdAt"
};
var AuthSessionScalarFieldEnum = {
  id: "id",
  userId: "userId",
  tokenHash: "tokenHash",
  familyId: "familyId",
  expiresAt: "expiresAt",
  revokedAt: "revokedAt",
  lastUsedAt: "lastUsedAt",
  createdAt: "createdAt"
};
var PaymentWebhookEventScalarFieldEnum = {
  id: "id",
  provider: "provider",
  eventId: "eventId",
  eventType: "eventType",
  providerOrderId: "providerOrderId",
  providerPaymentId: "providerPaymentId",
  status: "status",
  processedAt: "processedAt",
  createdAt: "createdAt"
};
var SortOrder = {
  asc: "asc",
  desc: "desc"
};
var QueryMode = {
  default: "default",
  insensitive: "insensitive"
};
var NullsOrder = {
  first: "first",
  last: "last"
};
var defineExtension = runtime2.Extensions.defineExtension;

// server/src/generated/prisma/client.ts
globalThis["__dirname"] = path.dirname(fileURLToPath(import.meta.url));
var PrismaClient = getPrismaClientClass();

// server/src/lib/prisma.ts
var DNS_FALLBACK_CODES = /* @__PURE__ */ new Set([
  "EAI_AGAIN",
  "ENOTFOUND",
  "EREFUSED",
  "ETIMEOUT"
]);
var fallbackResolver = new Resolver();
fallbackResolver.setServers(["1.1.1.1", "8.8.8.8"]);
var resilientLookup = (hostname, options, callback) => {
  dns.lookup(hostname, options, (err, address, family) => {
    if (!err || !DNS_FALLBACK_CODES.has(err.code ?? "")) {
      if (options.all) {
        callback(
          err,
          address
        );
      } else {
        callback(err, address, family);
      }
      return;
    }
    fallbackResolver.resolve4(hostname).then((ips) => {
      if (ips.length === 0) {
        callback(err, "", 4);
        return;
      }
      if (options.all) {
        callback(
          null,
          ips.map((ip) => ({ address: ip, family: 4 }))
        );
      } else {
        callback(null, ips[0], 4);
      }
    }).catch(() => {
      callback(err, "", 4);
    });
  });
};
function createResilientPgSocket() {
  const socket = new net.Socket();
  const baseConnect = socket.connect.bind(socket);
  socket.connect = ((...args) => {
    if (typeof args[0] === "number") {
      const port = args[0];
      const host = typeof args[1] === "string" ? args[1] : void 0;
      const listener = typeof args[1] === "function" ? args[1] : typeof args[2] === "function" ? args[2] : void 0;
      return baseConnect(
        { port, host, lookup: resilientLookup },
        listener
      );
    }
    if (args[0] && typeof args[0] === "object") {
      const opts = args[0];
      const listener = typeof args[1] === "function" ? args[1] : void 0;
      return baseConnect(
        { ...opts, lookup: resilientLookup },
        listener
      );
    }
    return baseConnect(...args);
  });
  return socket;
}
var adapter = new PrismaPg(
  {
    connectionString: env.DATABASE_URL,
    stream: createResilientPgSocket,
    max: process.env.VERCEL ? 3 : 10,
    idleTimeoutMillis: 2e4,
    connectionTimeoutMillis: 15e3,
    keepAlive: true
  },
  {
    onPoolError: (err) => {
      logger.error({ err }, "Unexpected PostgreSQL pool error");
    },
    onConnectionError: (err) => {
      logger.error({ err }, "Unexpected PostgreSQL connection error");
    }
  }
);
var prisma = new PrismaClient({
  adapter
});

// server/src/lib/redis.ts
import { Redis } from "ioredis";
import fs from "node:fs";
function createRedisClient() {
  if (env.REDIS_SOCKET_PATH && fs.existsSync(env.REDIS_SOCKET_PATH)) {
    return new Redis({
      path: env.REDIS_SOCKET_PATH,
      retryStrategy: (times) => Math.min(times * 100, 3e3),
      maxRetriesPerRequest: 3,
      enableReadyCheck: true
    });
  }
  return new Redis(env.REDIS_URL, {
    retryStrategy: (times) => Math.min(times * 100, 3e3),
    maxRetriesPerRequest: 3,
    enableReadyCheck: true
  });
}
var redis = createRedisClient();
redis.on("connect", () => {
  logger.info("Redis connected successfully");
});
redis.on("error", (err) => {
  logger.warn({ err }, "Redis connection error, will retry");
});
var MAX_TS = 4e9;
function calculateLeaderboardScore(totalSpendPaise, lastBidAt) {
  const spend = Number(totalSpendPaise);
  const lastBidTsSeconds = Math.floor(
    (lastBidAt ? lastBidAt.getTime() : Date.now()) / 1e3
  );
  const timeFraction = Math.min(
    0.999999,
    Math.max(0, MAX_TS - lastBidTsSeconds) / MAX_TS
  );
  return spend + timeFraction;
}
function leaderboardKey(boardId) {
  return `leaderboard:v2:${boardId}`;
}
async function updateRedisLeaderboard(boardId, businessId, totalSpendPaise, lastBidAt) {
  try {
    const score = calculateLeaderboardScore(totalSpendPaise, lastBidAt);
    const key = leaderboardKey(boardId);
    await redis.zadd(key, score, businessId);
  } catch (err) {
    logger.error({ err, boardId, businessId }, "Failed to update Redis leaderboard");
  }
}
async function reconcileBoardLeaderboard(boardId) {
  try {
    const memberships = await prisma.boardMembership.findMany({
      where: {
        boardId,
        totalSpendPaise: { gt: 0n },
        business: { status: "ACTIVE" }
      },
      select: {
        businessId: true,
        totalSpendPaise: true,
        lastBidAt: true
      },
      orderBy: [
        { totalSpendPaise: "desc" },
        { lastBidAt: "asc" }
      ]
    });
    const key = leaderboardKey(boardId);
    await redis.del(key);
    if (memberships.length > 0) {
      const pipeline = redis.pipeline();
      for (const m of memberships) {
        const score = calculateLeaderboardScore(m.totalSpendPaise, m.lastBidAt);
        pipeline.zadd(key, score, m.businessId);
      }
      await pipeline.exec();
    }
  } catch (err) {
    logger.error({ err, boardId }, "Failed to reconcile Redis leaderboard from Postgres");
  }
}
async function getTopRankings(boardId, limit = 100) {
  const key = leaderboardKey(boardId);
  try {
    const exists = await redis.exists(key);
    if (!exists) {
      await reconcileBoardLeaderboard(boardId);
    }
    const raw3 = await redis.zrevrange(key, 0, limit - 1, "WITHSCORES");
    const results = [];
    for (let i = 0; i < raw3.length; i += 2) {
      const businessId = raw3[i];
      const score = Number.parseFloat(raw3[i + 1]);
      results.push({
        rank: Math.floor(i / 2) + 1,
        businessId,
        score
      });
    }
    return results;
  } catch (err) {
    logger.warn({ err, boardId }, "Redis read failed, falling back to Postgres for leaderboard");
    const memberships = await prisma.boardMembership.findMany({
      where: {
        boardId,
        totalSpendPaise: { gt: 0n },
        business: { status: "ACTIVE" }
      },
      select: {
        businessId: true,
        totalSpendPaise: true,
        lastBidAt: true
      },
      orderBy: [
        { totalSpendPaise: "desc" },
        { lastBidAt: "asc" }
      ],
      take: limit
    });
    return memberships.map((m, idx) => ({
      rank: idx + 1,
      businessId: m.businessId,
      score: calculateLeaderboardScore(m.totalSpendPaise, m.lastBidAt)
    }));
  }
}
async function getBusinessRank(boardId, businessId) {
  const key = leaderboardKey(boardId);
  try {
    const exists = await redis.exists(key);
    if (!exists) {
      await reconcileBoardLeaderboard(boardId);
    }
    const zeroBasedRank = await redis.zrevrank(key, businessId);
    return zeroBasedRank === null ? null : zeroBasedRank + 1;
  } catch (err) {
    logger.warn({ err, boardId, businessId }, "Redis zrevrank failed, falling back to Postgres");
    const target = await prisma.boardMembership.findUnique({
      where: {
        businessId_boardId: { businessId, boardId }
      },
      select: {
        totalSpendPaise: true,
        lastBidAt: true,
        business: { select: { status: true } }
      }
    });
    if (!target || target.totalSpendPaise <= 0n || target.business.status !== "ACTIVE") {
      return null;
    }
    const aheadCount = await prisma.boardMembership.count({
      where: {
        boardId,
        business: { status: "ACTIVE" },
        OR: [
          { totalSpendPaise: { gt: target.totalSpendPaise } },
          ...target.lastBidAt ? [
            {
              totalSpendPaise: target.totalSpendPaise,
              lastBidAt: { lt: target.lastBidAt }
            }
          ] : []
        ]
      }
    });
    return aheadCount + 1;
  }
}

// server/src/routes/health.routes.ts
var router = Router();
router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: "ok",
      service: "INDIAbids-api"
    }
  });
});
router.get("/ready", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    let redisStatus = "degraded";
    try {
      const pong = await redis.ping();
      if (pong === "PONG") redisStatus = "connected";
    } catch {
      redisStatus = "degraded";
    }
    res.status(200).json({
      success: true,
      data: {
        status: "ready",
        database: "connected",
        redis: redisStatus
      }
    });
  } catch (error) {
    logger.error({ err: error }, "Readiness check failed");
    res.status(503).json({
      success: false,
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "Database readiness check failed."
      }
    });
  }
});
var health_routes_default = router;

// server/src/modules/auth/auth.routes.ts
import { Router as Router2 } from "express";
import rateLimit from "express-rate-limit";

// server/src/modules/auth/auth.controller.ts
import { randomBytes as randomBytes2 } from "node:crypto";

// server/src/lib/app-error.ts
var AppError = class extends Error {
  constructor(statusCode, code, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.name = "AppError";
  }
  statusCode;
  code;
  details;
};

// server/src/modules/auth/auth.schema.ts
import { z as z2 } from "zod";
var registerSchema = z2.object({
  email: z2.string().trim().toLowerCase().max(254).email(),
  name: z2.string().trim().max(100).optional(),
  password: z2.string().min(12).max(128)
});
var loginSchema = z2.object({
  email: z2.string().trim().toLowerCase().max(254).email(),
  password: z2.string().min(1).max(128)
});

// server/src/modules/auth/auth.services.ts
import { randomUUID as randomUUID2 } from "node:crypto";

// server/src/modules/auth/tokens.ts
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
var secretBytes = Buffer.from(env.ACCESS_TOKEN_SECRET, "base64");
if (secretBytes.length < 32) {
  throw new Error("ACCESS_TOKEN_SECRET must decode to at least 32 bytes.");
}
var secret = new Uint8Array(secretBytes);
function generateRefreshToken() {
  return randomBytes(64).toString("base64url");
}
function hashRefreshToken(token) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
async function createAccessToken(userId, role, sessionId) {
  return new SignJWT({
    role,
    sid: sessionId
  }).setProtectedHeader({
    alg: "HS256",
    type: "JWT"
  }).setSubject(userId).setIssuer(env.ACCESS_TOKEN_ISSUER).setAudience(env.ACCESS_TOKEN_AUDIENCE).setIssuedAt().setJti(randomUUID()).setExpirationTime(`${env.ACCESS_TOKEN_TTL_MINUTES}m`).sign(secret);
}
async function verifyAccessToken(token) {
  const result = await jwtVerify(token, secret, {
    algorithms: ["HS256"],
    issuer: env.ACCESS_TOKEN_ISSUER,
    audience: env.ACCESS_TOKEN_AUDIENCE
  });
  return result.payload;
}

// server/src/modules/auth/password.ts
import argon2 from "argon2";
var ARGON2_MEMORY_COST = 19456;
var ARGON2_TIME_COST = 2;
var ARGON2_PARALLELISM = 1;
async function hashPassword(password) {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: ARGON2_MEMORY_COST,
    timeCost: ARGON2_TIME_COST,
    parallelism: ARGON2_PARALLELISM
  });
}
async function verifyPassword(passwordHash, password) {
  return argon2.verify(passwordHash, password);
}

// server/src/modules/auth/auth.services.ts
var publicUserSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  status: true,
  createdAt: true
};
async function register(input) {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: input.email
    }
  });
  if (existingUser) {
    throw new AppError(
      409,
      "EMAIL_ALREADY_REGISTERED",
      "An account with this email already exists."
    );
  }
  const passwordHash = await hashPassword(input.password);
  const refreshToken = generateRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);
  const familyId = randomUUID2();
  try {
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          name: input.name?.trim() || null,
          passwordHash,
          role: "USER",
          status: "ACTIVE"
        },
        select: publicUserSelect
      });
      const ttlDays = Number(env.REFRESH_TOKEN_TTL_DAYS ?? 7);
      if (!Number.isFinite(ttlDays) || ttlDays <= 0) {
        throw new Error("REFRESH_TOKEN_TTL_DAYS must be a positive number");
      }
      const session = await tx.authSession.create({
        data: {
          userId: user.id,
          tokenHash,
          familyId,
          expiresAt: new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1e3)
        },
        select: {
          id: true
        }
      });
      return {
        user,
        sessionId: session.id
      };
    });
    const accessToken = await createAccessToken(
      result.user.id,
      result.user.role,
      result.sessionId
    );
    return {
      accessToken,
      refreshToken,
      user: result.user
    };
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      throw new AppError(
        409,
        "EMAIL_ALREADY_REGISTERED",
        "An account with this email already exists."
      );
    }
    throw error;
  }
}
async function login(input) {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email
    }
  });
  if (!user) {
    throw new AppError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password."
    );
  }
  if (!user.passwordHash) {
    throw new AppError(
      401,
      "USE_GOOGLE_SIGNIN",
      "This account uses Google Sign-In. Please continue with Google."
    );
  }
  const passwordValid = await verifyPassword(user.passwordHash, input.password);
  if (!passwordValid) {
    throw new AppError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password."
    );
  }
  if (user.status !== "ACTIVE") {
    throw new AppError(
      403,
      "ACCOUNT_UNAVAILABLE",
      "This account is currently unavailable."
    );
  }
  const refreshToken = generateRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);
  const familyId = randomUUID2();
  const ttlDays = Number(env.REFRESH_TOKEN_TTL_DAYS ?? 7);
  if (!Number.isFinite(ttlDays) || ttlDays <= 0) {
    throw new Error("REFRESH_TOKEN_TTL_DAYS must be a positive number");
  }
  const session = await prisma.authSession.create({
    data: {
      userId: user.id,
      tokenHash,
      familyId,
      expiresAt: new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1e3)
    },
    select: {
      id: true
    }
  });
  const accessToken = await createAccessToken(
    user.id,
    user.role,
    session.id
  );
  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt
    }
  };
}
async function loginWithGoogle(input) {
  const email = input.email.trim().toLowerCase();
  let user = await prisma.user.findFirst({
    where: {
      OR: [{ googleId: input.googleId }, { email }]
    },
    select: {
      ...publicUserSelect,
      googleId: true
    }
  });
  if (user) {
    if (user.status !== "ACTIVE") {
      throw new AppError(
        403,
        "ACCOUNT_UNAVAILABLE",
        "This account is currently unavailable."
      );
    }
    if (!user.googleId || !user.name && input.name) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId ?? input.googleId,
          name: user.name ?? (input.name?.trim() || null)
        },
        select: {
          ...publicUserSelect,
          googleId: true
        }
      });
    }
  } else {
    user = await prisma.user.create({
      data: {
        email,
        name: input.name?.trim() || null,
        googleId: input.googleId,
        passwordHash: null,
        role: "USER",
        status: "ACTIVE"
      },
      select: {
        ...publicUserSelect,
        googleId: true
      }
    });
  }
  const refreshToken = generateRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);
  const familyId = randomUUID2();
  const ttlDays = Number(env.REFRESH_TOKEN_TTL_DAYS ?? 7);
  if (!Number.isFinite(ttlDays) || ttlDays <= 0) {
    throw new Error("REFRESH_TOKEN_TTL_DAYS must be a positive number");
  }
  const session = await prisma.authSession.create({
    data: {
      userId: user.id,
      tokenHash,
      familyId,
      expiresAt: new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1e3)
    },
    select: { id: true }
  });
  const accessToken = await createAccessToken(
    user.id,
    user.role,
    session.id
  );
  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt
    }
  };
}
async function refresh(rawRefreshToken) {
  const tokenHash = hashRefreshToken(rawRefreshToken);
  const currentSession = await prisma.authSession.findUnique({
    where: {
      tokenHash
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          createdAt: true
        }
      }
    }
  });
  if (!currentSession) {
    throw new AppError(
      401,
      "INVALID_REFRESH_TOKEN",
      "Session is invalid or expired."
    );
  }
  const now = /* @__PURE__ */ new Date();
  if (currentSession.expiresAt <= now) {
    throw new AppError(
      401,
      "REFRESH_TOKEN_EXPIRED",
      "Session is invalid or expired."
    );
  }
  if (currentSession.user.status !== "ACTIVE") {
    throw new AppError(
      403,
      "ACCOUNT_UNAVAILABLE",
      "This account is currently unavailable."
    );
  }
  if (currentSession.revokedAt) {
    await prisma.authSession.updateMany({
      where: {
        familyId: currentSession.familyId,
        revokedAt: null
      },
      data: {
        revokedAt: now
      }
    });
    throw new AppError(
      401,
      "REFRESH_TOKEN_REUSE_DETECTED",
      "Session is no longer valid."
    );
  }
  const newRefreshToken = generateRefreshToken();
  const newTokenHash = hashRefreshToken(newRefreshToken);
  const rotation = await prisma.$transaction(async (tx) => {
    const revoked = await tx.authSession.updateMany({
      where: {
        id: currentSession.id,
        revokedAt: null,
        expiresAt: {
          gt: now
        }
      },
      data: {
        revokedAt: now,
        lastUsedAt: now
      }
    });
    if (revoked.count !== 1) {
      await tx.authSession.updateMany({
        where: {
          familyId: currentSession.familyId,
          revokedAt: null
        },
        data: {
          revokedAt: now
        }
      });
      throw new AppError(
        401,
        "REFRESH_TOKEN_REUSE_DETECTED",
        "Session is no longer valid."
      );
    }
    const ttlDays = Number(env.REFRESH_TOKEN_TTL_DAYS ?? 7);
    if (!Number.isFinite(ttlDays) || ttlDays <= 0) {
      throw new Error("REFRESH_TOKEN_TTL_DAYS must be a positive number");
    }
    const newSession = await tx.authSession.create({
      data: {
        userId: currentSession.user.id,
        tokenHash: newTokenHash,
        familyId: currentSession.familyId,
        expiresAt: new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1e3)
      },
      select: {
        id: true
      }
    });
    return {
      sessionId: newSession.id
    };
  });
  const accessToken = await createAccessToken(
    currentSession.user.id,
    currentSession.user.role,
    rotation.sessionId
  );
  return {
    accessToken,
    refreshToken: newRefreshToken,
    user: currentSession.user
  };
}
async function logout(rawRefreshToken) {
  const tokenHash = hashRefreshToken(rawRefreshToken);
  await prisma.authSession.updateMany({
    where: {
      tokenHash,
      revokedAt: null
    },
    data: {
      revokedAt: /* @__PURE__ */ new Date()
    }
  });
}

// server/src/modules/auth/auth-cookie.ts
var usesHttps = (env.FRONTEND_URL || env.CORS_ORIGIN).toLowerCase().includes("https://");
var isSecureCookie = env.COOKIE_SECURE ? env.COOKIE_SECURE === "true" : env.NODE_ENV === "production" && usesHttps;
var cookieSameSite = env.COOKIE_SAME_SITE ?? (isSecureCookie ? "none" : "lax");
var REFRESH_COOKIE_NAME = isSecureCookie ? "__Host-INDIAbids_refresh" : "INDIAbids_refresh";
var refreshMaxAge = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1e3;
function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: cookieSameSite,
    path: "/",
    maxAge: refreshMaxAge
  });
}
function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: cookieSameSite,
    path: "/"
  });
}

// server/src/modules/auth/auth.controller.ts
async function register2(req, res, next) {
  try {
    const input = registerSchema.parse(req.body);
    const result = await register(input);
    setRefreshCookie(res, result.refreshToken);
    res.setHeader("Cache-Control", "no-store");
    res.status(201).json({
      success: true,
      data: {
        accessToken: result.accessToken,
        user: result.user
      }
    });
  } catch (error) {
    next(error);
  }
}
async function login2(req, res, next) {
  try {
    const input = loginSchema.parse(req.body);
    const result = await login(input);
    setRefreshCookie(res, result.refreshToken);
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: {
        accessToken: result.accessToken,
        user: result.user
      }
    });
  } catch (error) {
    next(error);
  }
}
async function refresh2(req, res, next) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!token) {
      throw new AppError(
        401,
        "REFRESH_TOKEN_REQUIRED",
        "Refresh token is required."
      );
    }
    const result = await refresh(token);
    setRefreshCookie(res, result.refreshToken);
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: {
        accessToken: result.accessToken,
        user: result.user
      }
    });
  } catch (error) {
    next(error);
  }
}
async function logout2(req, res, next) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (token) {
      await logout(token);
    }
    clearRefreshCookie(res);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
async function me(req, res, next) {
  try {
    if (!req.auth) {
      throw new AppError(
        401,
        "AUTHENTICATION_REQUIRED",
        "Authentication is required."
      );
    }
    const user = await prisma.user.findUnique({
      where: {
        id: req.auth.userId
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true
      }
    });
    if (!user) {
      throw new AppError(
        401,
        "USER_NOT_FOUND",
        "User account could not be found."
      );
    }
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: {
        user
      }
    });
  } catch (error) {
    next(error);
  }
}
var OAUTH_STATE_COOKIE = "ib_oauth_state";
function getFrontendBaseUrl() {
  if (env.FRONTEND_URL) return env.FRONTEND_URL.replace(/\/$/, "");
  const firstOrigin = env.CORS_ORIGIN.split(",")[0]?.trim();
  return (firstOrigin || "http://localhost:3000").replace(/\/$/, "");
}
function sanitizeNextPath(raw3) {
  if (typeof raw3 !== "string") return "/dashboard";
  if (!raw3.startsWith("/") || raw3.startsWith("//")) return "/dashboard";
  return raw3;
}
async function authProviders(_req, res) {
  res.status(200).json({
    success: true,
    data: {
      manual: true,
      google: Boolean(
        env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REDIRECT_URI
      )
    }
  });
}
async function googleAuthStart(req, res) {
  const frontendUrl = getFrontendBaseUrl();
  const nextPath = sanitizeNextPath(req.query.next);
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_REDIRECT_URI) {
    res.redirect(`${frontendUrl}/login?error=google_not_configured`);
    return;
  }
  const stateToken = randomBytes2(24).toString("base64url");
  res.cookie(
    OAUTH_STATE_COOKIE,
    JSON.stringify({ state: stateToken, next: nextPath }),
    {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 10 * 60 * 1e3
    }
  );
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", env.GOOGLE_REDIRECT_URI);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", stateToken);
  authUrl.searchParams.set("prompt", "select_account");
  res.redirect(authUrl.toString());
}
async function googleAuthCallback(req, res) {
  const frontendUrl = getFrontendBaseUrl();
  const rawStateCookie = req.cookies?.[OAUTH_STATE_COOKIE];
  res.clearCookie(OAUTH_STATE_COOKIE, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
  });
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_REDIRECT_URI) {
    res.redirect(`${frontendUrl}/login?error=google_not_configured`);
    return;
  }
  const code = typeof req.query.code === "string" ? req.query.code : "";
  const state = typeof req.query.state === "string" ? req.query.state : "";
  let expectedState = "";
  let nextPath = "/dashboard";
  try {
    const parsed = JSON.parse(rawStateCookie || "{}");
    expectedState = parsed.state || "";
    nextPath = sanitizeNextPath(parsed.next);
  } catch {
    expectedState = "";
  }
  if (!code || !state || !expectedState || state !== expectedState) {
    res.redirect(`${frontendUrl}/login?error=google_state_invalid`);
    return;
  }
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: env.GOOGLE_REDIRECT_URI,
        grant_type: "authorization_code"
      })
    });
    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson.access_token) {
      res.redirect(`${frontendUrl}/login?error=google_token_failed`);
      return;
    }
    const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` }
    });
    const profile = await userRes.json();
    if (!userRes.ok || !profile.sub || !profile.email || !profile.email_verified) {
      res.redirect(`${frontendUrl}/login?error=google_unverified_email`);
      return;
    }
    const result = await loginWithGoogle({
      googleId: profile.sub,
      email: profile.email,
      name: profile.name
    });
    setRefreshCookie(res, result.refreshToken);
    res.redirect(`${frontendUrl}${nextPath}`);
  } catch {
    res.redirect(`${frontendUrl}/login?error=google_failed`);
  }
}

// server/src/middleware/attach-user.ts
async function attachUser(req, res, next) {
  const authorization = req.get("authorization");
  if (!authorization) {
    req.auth = void 0;
    return next();
  }
  if (!authorization.startsWith("Bearer ")) {
    return next(
      new AppError(
        401,
        "INVALID_ACCESS_TOKEN",
        "Authorization header must be Bearer token."
      )
    );
  }
  const token = authorization.slice("Bearer ".length).trim();
  if (!token) {
    return next(
      new AppError(
        401,
        "INVALID_ACCESS_TOKEN",
        "Authentication token is required."
      )
    );
  }
  try {
    const payload = await verifyAccessToken(token);
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") {
      throw new AppError(
        401,
        "INVALID_ACCESS_TOKEN",
        "Authentication token is invalid."
      );
    }
    const session = await prisma.authSession.findUnique({
      where: {
        id: payload.sid
      },
      select: {
        userId: true,
        revokedAt: true,
        expiresAt: true,
        user: {
          select: {
            id: true,
            role: true,
            status: true
          }
        }
      }
    });
    if (!session || session.userId !== payload.sub || session.revokedAt !== null || session.expiresAt <= /* @__PURE__ */ new Date() || session.user.status !== "ACTIVE") {
      throw new AppError(
        401,
        "SESSION_INVALID",
        "Authentication session is invalid or expired."
      );
    }
    req.auth = {
      userId: session.user.id,
      role: session.user.role,
      sessionId: payload.sid
    };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(
      new AppError(
        401,
        "INVALID_ACCESS_TOKEN",
        "Authentication token is invalid or expired."
      )
    );
  }
}

// server/src/middleware/require-auth.ts
async function requireAuth(req, res, next) {
  if (req.auth) {
    return next();
  }
  await attachUser(req, res, (err) => {
    if (err) return next(err);
    if (!req.auth) {
      return next(
        new AppError(
          401,
          "AUTHENTICATION_REQUIRED",
          "Authentication is required."
        )
      );
    }
    next();
  });
}

// server/src/middleware/require-same-origin.ts
var allowedOrigins = env.CORS_ORIGIN.split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean);
function requireSameOrigin(req, res, next) {
  const origin = req.get("origin")?.trim().replace(/\/$/, "");
  if (!origin) {
    const referer = req.get("referer");
    if (referer) {
      try {
        const refOrigin = new URL(referer).origin;
        if (!allowedOrigins.includes(refOrigin)) {
          next(new AppError(403, "INVALID_ORIGIN", "Request origin is not allowed."));
          return;
        }
      } catch {
        next(new AppError(403, "INVALID_ORIGIN", "Invalid referer header."));
        return;
      }
    }
    next();
    return;
  }
  if (!allowedOrigins.includes(origin)) {
    next(new AppError(403, "INVALID_ORIGIN", "Request origin is not allowed."));
    return;
  }
  next();
}

// server/src/modules/auth/auth.routes.ts
var router2 = Router2();
var registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1e3,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many registration attempts. Please try again later."
    }
  }
});
var loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1e3,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many login attempts.Please try again later."
    }
  }
});
router2.post("/register", registerLimiter, requireSameOrigin, register2);
router2.post("/login", loginLimiter, requireSameOrigin, login2);
router2.post("/refresh", requireSameOrigin, refresh2);
router2.post("/logout", requireSameOrigin, logout2);
router2.get("/providers", authProviders);
router2.get("/google", googleAuthStart);
router2.get("/google/callback", googleAuthCallback);
router2.get("/me", requireAuth, me);
var auth_routes_default = router2;

// server/src/modules/categories/category.routes.ts
import { Router as Router3 } from "express";

// server/src/modules/categories/category.service.ts
async function listCategories() {
  return prisma.category.findMany({
    orderBy: {
      name: "asc"
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      createdAt: true,
      updatedAt: true
    }
  });
}
async function getCategoryBySlug(slug) {
  const category = await prisma.category.findUnique({
    where: {
      slug
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      createdAt: true,
      updatedAt: true
    }
  });
  if (!category) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
  }
  return category;
}

// server/src/modules/categories/category.controller.ts
async function listCategories2(req, res, next) {
  try {
    const categories = await listCategories();
    res.status(200).json({
      success: true,
      data: {
        categories
      }
    });
  } catch (error) {
    next(error);
  }
}
async function getCategoryBySlug2(req, res, next) {
  try {
    const category = await getCategoryBySlug(req.params.slug);
    res.status(200).json({
      success: true,
      data: {
        category
      }
    });
  } catch (error) {
    next(error);
  }
}

// server/src/modules/categories/category.routes.ts
var router3 = Router3();
router3.get("/", listCategories2);
router3.get("/:slug", getCategoryBySlug2);
var category_routes_default = router3;

// server/src/modules/businesses/business.routes.ts
import { Router as Router4 } from "express";
import rateLimit2 from "express-rate-limit";

// server/src/modules/businesses/business.schemas.ts
import { z as z3 } from "zod";
var safeUrl = z3.string().trim().url().refine(
  (value) => {
    const parsed = new URL(value);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password;
  },
  {
    message: "URL must use HTTP/HTTPS and must not contain credentials."
  }
);
var nullableSafeUrl = safeUrl.nullable().optional();
var nullableText = z3.string().trim().max(2e3).nullable().optional();
var createBusinessSchema = z3.object({
  name: z3.string().trim().min(2).max(120),
  description: nullableText,
  website: nullableSafeUrl,
  contactEmail: z3.string().email().nullable().optional(),
  contactPhone: z3.string().trim().max(20).nullable().optional(),
  logoUrl: nullableSafeUrl,
  categoryId: z3.string().uuid(),
  state: z3.string().trim().min(1).max(100).optional(),
  city: z3.string().trim().min(1).max(100).optional()
});
var updateBusinessSchema = z3.object({
  name: z3.string().trim().min(2).max(120).optional(),
  description: nullableText,
  website: nullableSafeUrl,
  contactEmail: z3.string().email().nullable().optional(),
  contactPhone: z3.string().trim().max(20).nullable().optional(),
  logoUrl: nullableSafeUrl,
  state: z3.string().trim().min(1).max(100).nullable().optional(),
  city: z3.string().trim().min(1).max(100).nullable().optional()
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field must be provided."
});
var businessIdSchema = z3.object({
  id: z3.string().uuid()
});

// server/src/lib/manage-token.ts
import { createHash as createHash2, randomBytes as randomBytes3 } from "node:crypto";
function generateManageToken() {
  return randomBytes3(32).toString("hex");
}
function hashManageToken(token) {
  return createHash2("sha256").update(token.trim(), "utf8").digest("hex");
}

// server/src/lib/slug.ts
import { randomBytes as randomBytes4 } from "node:crypto";
function randomSuffix() {
  return randomBytes4(4).toString("hex");
}
function slugify(value) {
  const slug = value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  return slug;
}
function createFallbackBusinessSlug() {
  return `business-${randomSuffix()}`;
}
function createUniqueallbackSlug(baseSlug) {
  return `${baseSlug}-${randomSuffix()}`;
}

// server/src/modules/businesses/business.service.ts
var publicBusinessSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  website: true,
  logoUrl: true,
  country: true,
  state: true,
  city: true,
  status: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true
    }
  },
  memberships: {
    select: {
      id: true,
      totalSpendPaise: true,
      lastBidAt: true,
      board: {
        select: {
          id: true,
          name: true,
          key: true,
          scope: true,
          state: true,
          minBidPaise: true,
          bidIncrementPaise: true
        }
      }
    }
  },
  createdAt: true,
  updatedAt: true
};
var businessSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  website: true,
  contactEmail: true,
  contactPhone: true,
  logoUrl: true,
  country: true,
  state: true,
  city: true,
  status: true,
  ownerId: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true
    }
  },
  memberships: {
    select: {
      id: true,
      totalSpendPaise: true,
      lastBidAt: true,
      board: {
        select: {
          id: true,
          name: true,
          key: true,
          scope: true,
          state: true,
          minBidPaise: true,
          bidIncrementPaise: true
        }
      }
    }
  },
  createdAt: true,
  updatedAt: true
};
async function createBusiness(ownerId, input) {
  const category = await prisma.category.findUnique({
    where: {
      id: input.categoryId
    },
    select: {
      id: true
    }
  });
  if (!category) {
    throw new AppError(
      404,
      "CATEGORY_NOT_FOUND",
      "Selected category does not exist."
    );
  }
  const baseSlug = slugify(input.name) || createFallbackBusinessSlug();
  let slug = baseSlug;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.business.create({
        data: {
          ownerId: ownerId ?? null,
          manageTokenHash: input.manageTokenHash ?? null,
          categoryId: input.categoryId,
          name: input.name,
          slug,
          description: input.description ?? null,
          website: input.website ?? null,
          contactEmail: input.contactEmail ?? null,
          contactPhone: input.contactPhone ?? null,
          logoUrl: input.logoUrl ?? null,
          country: "IN",
          state: input.state ?? null,
          city: input.city ?? null,
          status: "ACTIVE"
        },
        select: businessSelect
      });
    } catch (error) {
      if (error instanceof prismaNamespace_exports.PrismaClientKnownRequestError && error.code === "P2002") {
        slug = createUniqueallbackSlug(baseSlug);
        continue;
      }
      throw error;
    }
  }
  throw new AppError(
    500,
    "SLUG_GENERATION_FAILED",
    "Could not generate a unique business URL."
  );
}
async function listMyBusinesses(ownerId) {
  const businesses = await prisma.business.findMany({
    where: {
      ownerId
    },
    orderBy: [
      { createdAt: "desc" },
      { id: "desc" }
    ],
    select: businessSelect
  });
  return Promise.all(
    businesses.map(async (b) => {
      const membershipsWithRank = await Promise.all(
        b.memberships.map(async (m) => {
          const rank = await getBusinessRank(m.board.id, b.id);
          return {
            ...m,
            totalSpendPaise: m.totalSpendPaise.toString(),
            board: {
              ...m.board,
              minBidPaise: m.board.minBidPaise.toString(),
              bidIncrementPaise: m.board.bidIncrementPaise.toString()
            },
            rank
          };
        })
      );
      return {
        ...b,
        memberships: membershipsWithRank
      };
    })
  );
}
async function getPublicBusinessBySlug(slug) {
  const business = await prisma.business.findFirst({
    where: {
      slug,
      status: "ACTIVE"
    },
    select: publicBusinessSelect
  });
  if (!business) {
    throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found.");
  }
  const membershipsWithRank = await Promise.all(
    business.memberships.map(async (m) => {
      const rank = await getBusinessRank(m.board.id, business.id);
      return {
        ...m,
        totalSpendPaise: m.totalSpendPaise.toString(),
        board: {
          ...m.board,
          minBidPaise: m.board.minBidPaise.toString(),
          bidIncrementPaise: m.board.bidIncrementPaise.toString()
        },
        rank
      };
    })
  );
  return {
    ...business,
    memberships: membershipsWithRank
  };
}
async function getBusinessByManageToken(token) {
  const tokenHash = hashManageToken(token);
  const business = await prisma.business.findUnique({
    where: {
      manageTokenHash: tokenHash
    },
    select: businessSelect
  });
  if (!business) {
    throw new AppError(
      404,
      "BUSINESS_NOT_FOUND",
      "Listing not found or this manage link has expired/been claimed."
    );
  }
  const membershipsWithRank = await Promise.all(
    business.memberships.map(async (m) => {
      const rank = await getBusinessRank(m.board.id, business.id);
      return {
        ...m,
        totalSpendPaise: m.totalSpendPaise.toString(),
        board: {
          ...m.board,
          minBidPaise: m.board.minBidPaise.toString(),
          bidIncrementPaise: m.board.bidIncrementPaise.toString()
        },
        rank
      };
    })
  );
  return {
    ...business,
    memberships: membershipsWithRank
  };
}
async function claimBusinessByManageToken(userId, token) {
  const tokenHash = hashManageToken(token);
  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.business.findUnique({
      where: {
        manageTokenHash: tokenHash
      },
      select: {
        id: true,
        ownerId: true
      }
    });
    if (!existing) {
      throw new AppError(
        404,
        "BUSINESS_NOT_FOUND",
        "Listing not found or has already been claimed."
      );
    }
    const claimed = await tx.business.updateMany({
      where: {
        id: existing.id,
        manageTokenHash: tokenHash,
        ownerId: null
      },
      data: {
        ownerId: userId,
        manageTokenHash: null
      }
    });
    if (claimed.count !== 1) {
      throw new AppError(
        409,
        "ALREADY_CLAIMED",
        "This listing has already been claimed."
      );
    }
    return tx.business.findUniqueOrThrow({
      where: { id: existing.id },
      select: businessSelect
    });
  });
  return {
    ...updated,
    memberships: updated.memberships.map((m) => ({
      ...m,
      totalSpendPaise: m.totalSpendPaise.toString(),
      board: {
        ...m.board,
        minBidPaise: m.board.minBidPaise.toString(),
        bidIncrementPaise: m.board.bidIncrementPaise.toString()
      }
    }))
  };
}
async function updateBusiness(identifier, businessId, input) {
  let whereClause;
  if (identifier.ownerId && identifier.manageToken) {
    whereClause = {
      id: businessId,
      OR: [
        { ownerId: identifier.ownerId },
        { manageTokenHash: hashManageToken(identifier.manageToken) }
      ]
    };
  } else if (identifier.ownerId) {
    whereClause = { id: businessId, ownerId: identifier.ownerId };
  } else if (identifier.manageToken) {
    whereClause = {
      id: businessId,
      manageTokenHash: hashManageToken(identifier.manageToken)
    };
  } else {
    throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication or manage token required.");
  }
  const existing = await prisma.business.findFirst({
    where: whereClause,
    select: { id: true }
  });
  if (!existing) {
    throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found or access denied.");
  }
  const updated = await prisma.business.update({
    where: { id: existing.id },
    data: {
      ...input.name !== void 0 ? { name: input.name } : {},
      ...input.description !== void 0 ? { description: input.description } : {},
      ...input.website !== void 0 ? { website: input.website } : {},
      ...input.contactEmail !== void 0 ? { contactEmail: input.contactEmail } : {},
      ...input.contactPhone !== void 0 ? { contactPhone: input.contactPhone } : {},
      ...input.logoUrl !== void 0 ? { logoUrl: input.logoUrl } : {},
      ...input.state !== void 0 ? { state: input.state } : {},
      ...input.city !== void 0 ? { city: input.city } : {}
    },
    select: businessSelect
  });
  return {
    ...updated,
    memberships: updated.memberships.map((m) => ({
      ...m,
      totalSpendPaise: m.totalSpendPaise.toString(),
      board: {
        ...m.board,
        minBidPaise: m.board.minBidPaise.toString(),
        bidIncrementPaise: m.board.bidIncrementPaise.toString()
      }
    }))
  };
}

// server/src/modules/businesses/business.controller.ts
async function createBusiness2(req, res, next) {
  try {
    const input = createBusinessSchema.parse(req.body);
    const business = await createBusiness(
      req.auth?.userId ?? null,
      input
    );
    res.status(201).json({
      success: true,
      data: { business }
    });
  } catch (error) {
    next(error);
  }
}
async function listMyBusinesses2(req, res, next) {
  try {
    if (!req.auth) {
      throw new AppError(
        401,
        "AUTHENTICATION_REQUIRED",
        "Authentication is required."
      );
    }
    const businesses = await listMyBusinesses(req.auth.userId);
    res.status(200).json({
      success: true,
      data: { businesses }
    });
  } catch (error) {
    next(error);
  }
}
async function getPublicBusinessBySlug2(req, res, next) {
  try {
    const business = await getPublicBusinessBySlug(
      req.params.slug
    );
    res.status(200).json({
      success: true,
      data: { business }
    });
  } catch (error) {
    next(error);
  }
}
async function getBusinessByManageToken2(req, res, next) {
  try {
    const { token } = req.params;
    if (!token) {
      throw new AppError(400, "TOKEN_REQUIRED", "Manage token is required.");
    }
    const business = await getBusinessByManageToken(token);
    res.status(200).json({
      success: true,
      data: { business }
    });
  } catch (error) {
    next(error);
  }
}
async function claimBusinessByManageToken2(req, res, next) {
  try {
    if (!req.auth) {
      throw new AppError(
        401,
        "AUTHENTICATION_REQUIRED",
        "Authentication is required to claim a listing."
      );
    }
    const { token } = req.params;
    if (!token) {
      throw new AppError(400, "TOKEN_REQUIRED", "Manage token is required.");
    }
    const business = await claimBusinessByManageToken(
      req.auth.userId,
      token
    );
    res.status(200).json({
      success: true,
      data: { business }
    });
  } catch (error) {
    next(error);
  }
}
async function updateBusiness2(req, res, next) {
  try {
    const { id } = businessIdSchema.parse(req.params);
    const input = updateBusinessSchema.parse(req.body);
    const manageToken = req.headers["x-manage-token"] || req.body.manageToken;
    const business = await updateBusiness(
      {
        ownerId: req.auth?.userId,
        manageToken
      },
      id,
      input
    );
    res.status(200).json({
      success: true,
      data: { business }
    });
  } catch (error) {
    next(error);
  }
}

// server/src/modules/businesses/business.routes.ts
var router4 = Router4();
var createBusinessLimiter = rateLimit2({
  windowMs: 60 * 60 * 1e3,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many business creation attempts. Please try again later."
    }
  }
});
var updateBusinessLimiter = rateLimit2({
  windowMs: 15 * 60 * 1e3,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many update requests. Please try again later."
    }
  }
});
var manageLimiter = rateLimit2({
  windowMs: 15 * 60 * 1e3,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many listing management requests. Please try again later."
    }
  }
});
router4.get("/mine", requireAuth, listMyBusinesses2);
router4.get("/manage/:token", manageLimiter, getBusinessByManageToken2);
router4.post("/manage/:token/claim", manageLimiter, requireAuth, claimBusinessByManageToken2);
router4.post("/", attachUser, createBusinessLimiter, createBusiness2);
router4.patch("/:id", attachUser, updateBusinessLimiter, updateBusiness2);
router4.get("/:slug", getPublicBusinessBySlug2);
var business_routes_default = router4;

// server/src/modules/boards/board.routes.ts
import { Router as Router5 } from "express";
import rateLimit3 from "express-rate-limit";

// server/src/modules/boards/board.schema.ts
import { z as z4 } from "zod";
var locationText = z4.string().trim().min(1).max(100);
var createBoardSchema = z4.object({
  categoryId: z4.string().uuid(),
  country: z4.string().trim().length(2).transform((value) => value.toUpperCase()).default("IN"),
  state: locationText.optional(),
  city: locationText.optional()
}).refine(
  (data) => {
    return !data.city || Boolean(data.state);
  },
  {
    message: "State is required when city is provided.",
    path: ["state"]
  }
).refine((data) => data.country === "IN", {
  message: "Only India boards are supported in the MVP.",
  path: ["country"]
});
var boardKeySchema = z4.object({
  key: z4.string().trim().min(1).max(250)
});
var listBoardsQuerySchema = z4.object({
  category: z4.string().trim().toLowerCase().max(100).optional(),
  scope: z4.enum(["NATIONAL", "STATE"]).optional(),
  state: z4.string().trim().max(100).optional(),
  city: z4.string().trim().max(100).optional()
});

// server/src/modules/boards/board-key.ts
function createBoardKey(input) {
  const parts = [
    input.categorySlug,
    input.country.toLowerCase(),
    input.state ? slugify(input.state) : void 0,
    input.city ? slugify(input.city) : void 0
  ].filter(Boolean);
  return parts.join(":");
}

// server/src/modules/boards/board.service.ts
var boardSelect = {
  id: true,
  key: true,
  name: true,
  scope: true,
  country: true,
  state: true,
  city: true,
  minBidPaise: true,
  bidIncrementPaise: true,
  status: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true
    }
  },
  createdAt: true,
  updatedAt: true
};
async function createfBoard(input) {
  const category = await prisma.category.findUnique({
    where: {
      id: input.categoryId
    },
    select: {
      id: true,
      name: true,
      slug: true
    }
  });
  if (!category) {
    throw new AppError(
      404,
      "CATEGORY_NOT_FOUND",
      "Selected category does not exist."
    );
  }
  const key = createBoardKey({
    categorySlug: category.slug,
    country: input.country,
    state: input.state,
    city: input.city
  });
  const name = input.city ? `${category.name}-${input.city}` : input.state ? `${category.name}-${input.state}` : `${category.name}-India`;
  try {
    return await prisma.board.create({
      data: {
        categoryId: category.id,
        key,
        name,
        country: input.country,
        state: input.state ?? null,
        city: input.city ?? null,
        status: "ACTIVE"
      },
      select: boardSelect
    });
  } catch (error) {
    if (error instanceof prismaNamespace_exports.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(
        409,
        "BOARD_ALREADY_EXIST",
        `Board "${name}" already exists.`
      );
    }
    if (error instanceof prismaNamespace_exports.PrismaClientKnownRequestError && error.code === "P2003") {
      throw new AppError(
        404,
        "CATEGORY_NOT_FOUND",
        "Selected category does not exist. "
      );
    }
    throw error;
  }
}
async function listBoards(query) {
  return prisma.board.findMany({
    where: {
      status: "ACTIVE",
      ...query.scope ? { scope: query.scope } : {},
      ...query.category ? {
        category: {
          slug: query.category
        }
      } : {},
      ...query.state ? {
        state: {
          equals: query.state,
          mode: "insensitive"
        }
      } : {},
      ...query.city ? {
        city: {
          equals: query.city,
          mode: "insensitive"
        }
      } : {}
    },
    orderBy: {
      name: "asc"
    },
    select: boardSelect
  });
}
async function getBoardByKey(key) {
  const existing = await prisma.board.findUnique({
    where: { key },
    select: boardSelect
  });
  if (existing) {
    if (existing.status !== "ACTIVE") {
      throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
    }
    return existing;
  }
  const isNational = key.endsWith("-national");
  const categories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true }
  });
  const matchedCategory = isNational ? categories.find((c) => `${c.slug}-national` === key) : categories.filter((c) => key.startsWith(`${c.slug}-`)).sort((a, b) => b.slug.length - a.slug.length)[0];
  if (!matchedCategory) {
    throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
  }
  const statePart = isNational ? null : key.slice(matchedCategory.slug.length + 1).trim();
  if (!isNational && !statePart) {
    throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
  }
  const stateName = statePart ? statePart.split("-").filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") : null;
  return prisma.board.upsert({
    where: { key },
    update: {},
    create: {
      categoryId: matchedCategory.id,
      key,
      name: isNational ? `${matchedCategory.name} - National` : `${matchedCategory.name} - ${stateName || "State"}`,
      scope: isNational ? "NATIONAL" : "STATE",
      state: stateName,
      country: "IN",
      minBidPaise: isNational ? 50000n : 10000n,
      bidIncrementPaise: 100n,
      status: "ACTIVE"
    },
    select: boardSelect
  });
}
function hasPrismaErrorCode(error) {
  return typeof error === "object" && error !== null && "code" in error && typeof error.code === "string";
}

// server/src/modules/boards/board.serializer.ts
function serializeBoard(board) {
  return {
    id: board.id,
    key: board.key,
    name: board.name,
    scope: board.scope,
    country: board.country,
    state: board.state,
    city: board.city,
    minBidPaise: board.minBidPaise.toString(),
    bidIncrementPaise: board.bidIncrementPaise.toString(),
    status: board.status,
    category: {
      id: board.category.id,
      name: board.category.name,
      slug: board.category.slug
    },
    createdAt: board.createdAt.toISOString(),
    updatedAt: board.updatedAt.toISOString()
  };
}

// server/src/modules/boards/board.controller.ts
async function createBoard(req, res, next) {
  try {
    const input = createBoardSchema.parse(req.body);
    const board = await createfBoard(input);
    res.status(201).json({
      success: true,
      data: {
        board: serializeBoard(board)
      }
    });
  } catch (error) {
    next(error);
  }
}
async function listBoards2(req, res, next) {
  try {
    const query = listBoardsQuerySchema.parse(req.query);
    const boards = await listBoards(query);
    res.status(200).json({
      success: true,
      data: {
        boards: boards.map(serializeBoard)
      }
    });
  } catch (error) {
    next(error);
  }
}
async function getBoardByKey2(req, res, next) {
  try {
    const { key } = boardKeySchema.parse(req.params);
    const board = await getBoardByKey(key);
    res.status(200).json({
      success: true,
      data: {
        board: serializeBoard(board)
      }
    });
  } catch (error) {
    next(error);
  }
}

// server/src/middleware/require-role.ts
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.auth) {
      next(
        new AppError(
          401,
          "AUTHENTICATION_REQUIRED",
          "Authentication is required."
        )
      );
      return;
    }
    if (!allowedRoles.includes(req.auth.role)) {
      next(
        new AppError(
          403,
          "FORBIDDEN",
          "You are not authorized to perform this action."
        )
      );
      return;
    }
    next();
  };
}

// server/src/modules/boards/membership.schemas.ts
import { z as z5 } from "zod";
var boardIdSchema = z5.object({
  boardId: z5.string().uuid()
});
var businessIdSchema2 = z5.object({
  businessId: z5.string().uuid()
});
var joinBoardSchema = z5.object({
  businessId: z5.string().uuid()
});

// server/src/modules/boards/membership.service.ts
var membershipSelect = {
  id: true,
  business: {
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      category: {
        select: {
          id: true,
          name: true,
          slug: true
        }
      },
      country: true,
      state: true,
      city: true
    }
  },
  board: {
    select: {
      id: true,
      key: true,
      name: true,
      country: true,
      state: true,
      city: true,
      status: true,
      category: {
        select: {
          id: true,
          name: true,
          slug: true
        }
      }
    }
  },
  createdAt: true,
  updatedAt: true
};
function normalizeLocation(value) {
  return value?.trim().toLowerCase() ?? null;
}
function validateGeographicEligibility(business, board) {
  if (board.country && normalizeLocation(business.country) !== normalizeLocation(board.country)) {
    throw new AppError(
      409,
      "BUSINESS_OUTSIDE_BOARD",
      "Business is not eligible for this board."
    );
  }
  if (board.state && normalizeLocation(business.state) !== normalizeLocation(board.state)) {
    throw new AppError(
      409,
      "BUSINESS_OUTSIDE_BOARD",
      "Business is not eligible for this board."
    );
  }
  if (board.city && normalizeLocation(business.city) !== normalizeLocation(board.city)) {
    throw new AppError(
      409,
      "BUSINESS_OUTSIDE_BOARD",
      "Business is not eligble for this board."
    );
  }
}
async function joinBoard(userId, boardId, input) {
  const business = await prisma.business.findUnique({
    where: {
      id: input.businessId
    },
    select: {
      id: true,
      ownerId: true,
      status: true,
      categoryId: true,
      country: true,
      state: true,
      city: true
    }
  });
  if (!business) {
    throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found.");
  }
  if (business.ownerId !== userId) {
    throw new AppError(403, "FORBIDDEN", "You do not own this business.");
  }
  const board = await prisma.board.findUnique({
    where: {
      id: boardId
    },
    select: {
      id: true,
      categoryId: true,
      country: true,
      state: true,
      city: true,
      status: true
    }
  });
  if (!board) {
    throw new AppError(
      404,
      "BOARD_UNAVAILABLE",
      "This board is not currently accepting memberships."
    );
  }
  if (business.categoryId !== board.categoryId) {
    throw new AppError(
      409,
      "CATEGORY_MISMATCH",
      "Business category does not match the board."
    );
  }
  validateGeographicEligibility(business, board);
  try {
    const membership = await prisma.boardMembership.upsert({
      where: {
        businessId_boardId: {
          businessId: business.id,
          boardId: board.id
        }
      },
      update: {},
      create: {
        businessId: business.id,
        boardId: board.id
      },
      select: membershipSelect
    });
    return membership;
  } catch (error) {
    if (hasPrismaErrorCode(error) && error.code === "P2002") {
      const existing = await prisma.boardMembership.findUnique({
        where: {
          businessId_boardId: {
            businessId: business.id,
            boardId: board.id
          }
        },
        select: membershipSelect
      });
      if (existing) {
        return existing;
      }
      throw error;
    }
  }
}

// server/src/modules/boards/membership.controller.ts
async function joinBoard2(req, res, next) {
  try {
    if (!req.auth) {
      throw new AppError(
        401,
        "AUTHENTICATION_REQUIRED",
        "Authentication is required."
      );
    }
    const { boardId } = boardIdSchema.parse(
      req.params
    );
    const input = joinBoardSchema.parse(
      req.body
    );
    const membership = await joinBoard(
      req.auth.userId,
      boardId,
      input
    );
    res.status(200).json({
      success: true,
      data: {
        membership
      }
    });
  } catch (error) {
    next(error);
  }
}

// server/src/modules/bidding/bidding.schemas.ts
import { z as z6 } from "zod";
var boardIdSchema2 = z6.object({
  boardId: z6.string().uuid()
});
var quoteSchema = z6.object({
  businessId: z6.string().uuid().optional(),
  manageToken: z6.string().trim().optional()
});
var leaderboardQuerySchema = z6.object({
  limit: z6.coerce.number().int().min(1).max(100).default(50)
});
var safeWebsite = z6.string().trim().refine(
  (value) => {
    if (!value) return true;
    try {
      const parsed = new URL(value);
      return (parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  },
  {
    message: "Website must be a valid HTTP or HTTPS URL without credentials."
  }
).optional().or(z6.literal(""));
var placeBidSchema = z6.object({
  boardId: z6.string().uuid().optional(),
  categorySlug: z6.string().trim().optional(),
  scope: z6.enum(["NATIONAL", "STATE"]).default("NATIONAL"),
  state: z6.string().trim().nullish(),
  // Raising existing listing
  businessId: z6.string().uuid().optional(),
  manageToken: z6.string().trim().min(8).optional(),
  // New listing
  name: z6.string().trim().min(2).max(120).optional(),
  website: safeWebsite.transform((v) => v === "" ? void 0 : v),
  description: z6.string().trim().max(1e3).optional(),
  contactEmail: z6.string().trim().email().optional().or(z6.literal("")).transform((v) => v === "" ? void 0 : v),
  contactPhone: z6.string().trim().max(20).optional(),
  amountPaise: z6.union([z6.string(), z6.number(), z6.bigint()]).transform((val) => {
    try {
      const b = BigInt(val);
      if (b <= 0n) throw new Error();
      return b;
    } catch {
      throw new Error("Invalid bid amount in paise.");
    }
  }),
  idempotencyKey: z6.string().trim().min(8).max(128).optional()
});

// server/src/modules/bidding/bidding.service.ts
import { randomUUID as randomUUID3 } from "node:crypto";

// server/src/modules/payments/razorpay.ts
import Razorpay from "razorpay";
var razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_KEY_SECRET
});

// server/src/modules/bidding/bidding.money.ts
function paiseToInr(paise) {
  const rupees = paise / 100n;
  const remainder = (paise % 100n).toString().padStart(2, "0");
  return `${rupees}.${remainder}`;
}

// server/src/modules/bidding/bidding.service.ts
function paymentExpiry() {
  return new Date(Date.now() + env.PAYMENT_ORDER_TTL_MINUTES * 60 * 1e3);
}
async function placeBid(userId, input) {
  let board = null;
  if (input.boardId) {
    board = await prisma.board.findUnique({
      where: { id: input.boardId },
      include: { category: true }
    });
  } else if (input.categorySlug) {
    const category = await prisma.category.findUnique({
      where: { slug: input.categorySlug }
    });
    if (!category) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", `Category '${input.categorySlug}' not found.`);
    }
    const scope = input.scope || "NATIONAL";
    let key;
    let name;
    let minBidPaise = 50000n;
    if (scope === "NATIONAL") {
      key = `${category.slug}-national`;
      name = `${category.name} - National`;
      minBidPaise = 50000n;
    } else {
      const trimmedState = input.state?.trim();
      if (!trimmedState) {
        throw new AppError(400, "STATE_REQUIRED", "State is required for state boards.");
      }
      key = `${category.slug}-${trimmedState.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      name = `${category.name} - ${trimmedState}`;
      minBidPaise = 10000n;
    }
    board = await prisma.board.upsert({
      where: { key },
      update: {},
      create: {
        categoryId: category.id,
        key,
        name,
        scope,
        state: scope === "STATE" ? input.state?.trim() || null : null,
        country: "IN",
        minBidPaise,
        bidIncrementPaise: 100n,
        status: "ACTIVE"
      },
      include: { category: true }
    });
  }
  if (!board) {
    throw new AppError(400, "BOARD_REQUIRED", "Either boardId or categorySlug must be provided.");
  }
  if (board.status !== "ACTIVE") {
    throw new AppError(409, "BOARD_UNAVAILABLE", "This board is not currently accepting bids.");
  }
  if (input.idempotencyKey) {
    const existingPayment = await prisma.payment.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: {
        business: { select: { id: true, ownerId: true } },
        membership: { select: { boardId: true } }
      }
    });
    if (existingPayment) {
      if (existingPayment.membership.boardId !== board.id || existingPayment.amountPaise !== input.amountPaise || input.businessId && existingPayment.businessId !== input.businessId || existingPayment.business.ownerId && existingPayment.business.ownerId !== userId) {
        throw new AppError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Idempotency key was already used with different bid parameters."
        );
      }
      if (existingPayment.status === "FAILED" || !existingPayment.providerOrderId) {
        throw new AppError(
          409,
          "PAYMENT_ALREADY_FAILED",
          "This payment attempt failed. Please submit a new bid request."
        );
      }
      return {
        paymentId: existingPayment.id,
        orderId: existingPayment.providerOrderId,
        keyId: env.RAZORPAY_KEY_ID,
        amountPaise: existingPayment.amountPaise.toString(),
        currency: existingPayment.currency,
        businessId: existingPayment.businessId,
        boardId: board.id,
        manageToken: void 0
      };
    }
  }
  let business = null;
  let oneTimeManageToken = null;
  if (input.manageToken) {
    const tokenHash = hashManageToken(input.manageToken);
    business = await prisma.business.findUnique({
      where: { manageTokenHash: tokenHash }
    });
    if (!business) {
      throw new AppError(404, "BUSINESS_NOT_FOUND", "No listing found for the provided manage token.");
    }
    if (business.status !== "ACTIVE") {
      throw new AppError(403, "BUSINESS_UNAVAILABLE", "This listing is not active.");
    }
  } else if (input.businessId) {
    if (!userId) {
      throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication or a valid manage token is required to bid on an existing listing.");
    }
    business = await prisma.business.findUnique({
      where: { id: input.businessId }
    });
    if (!business) {
      throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found.");
    }
    if (!business.ownerId || business.ownerId !== userId) {
      throw new AppError(403, "FORBIDDEN", "You do not own this business.");
    }
    if (business.status !== "ACTIVE") {
      throw new AppError(403, "BUSINESS_UNAVAILABLE", "This listing is not active.");
    }
  } else {
    if (!input.name || !input.name.trim()) {
      throw new AppError(400, "NAME_REQUIRED", "Business name is required.");
    }
    let ownerId = null;
    let manageTokenHash = null;
    if (userId) {
      ownerId = userId;
      manageTokenHash = null;
      oneTimeManageToken = null;
    } else {
      oneTimeManageToken = generateManageToken();
      manageTokenHash = hashManageToken(oneTimeManageToken);
    }
    const baseSlug = slugify(input.name) || createFallbackBusinessSlug();
    let slug = baseSlug;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        business = await prisma.business.create({
          data: {
            name: input.name.trim(),
            slug,
            description: input.description ?? null,
            website: input.website ?? null,
            contactEmail: input.contactEmail ?? null,
            contactPhone: input.contactPhone ?? null,
            categoryId: board.categoryId,
            ownerId,
            manageTokenHash,
            country: "IN",
            state: board.state ?? input.state ?? null,
            status: "ACTIVE"
          }
        });
        break;
      } catch (err) {
        if (err.code === "P2002") {
          slug = createUniqueallbackSlug(baseSlug);
          continue;
        }
        throw err;
      }
    }
    if (!business) {
      throw new AppError(500, "CREATION_FAILED", "Could not create business listing.");
    }
  }
  const membership = await prisma.boardMembership.upsert({
    where: {
      businessId_boardId: {
        businessId: business.id,
        boardId: board.id
      }
    },
    update: {},
    create: {
      businessId: business.id,
      boardId: board.id,
      totalSpendPaise: 0n
    }
  });
  const currentSpend = membership.totalSpendPaise;
  if (currentSpend === 0n) {
    if (input.amountPaise < board.minBidPaise) {
      throw new AppError(
        400,
        "BID_AMOUNT_TOO_LOW",
        `Minimum initial bid for this board is \u20B9${paiseToInr(board.minBidPaise)}.`,
        { minimumAdditionalPaise: board.minBidPaise.toString() }
      );
    }
  } else if (input.amountPaise < board.bidIncrementPaise) {
    throw new AppError(
      400,
      "BID_AMOUNT_TOO_LOW",
      `Minimum bid increment is \u20B9${paiseToInr(board.bidIncrementPaise)}.`,
      { minimumAdditionalPaise: board.bidIncrementPaise.toString() }
    );
  }
  const idempotencyKey = input.idempotencyKey || `bid_${randomUUID3()}`;
  const payment = await prisma.payment.create({
    data: {
      businessId: business.id,
      membershipId: membership.id,
      initiatedById: userId ?? null,
      provider: "razorpay",
      idempotencyKey,
      amountPaise: input.amountPaise,
      currency: "INR",
      status: "CREATED",
      expiresAt: paymentExpiry()
    }
  });
  let providerOrderId;
  try {
    const amountNumber = Number(input.amountPaise);
    if (!Number.isSafeInteger(amountNumber) || amountNumber <= 0) {
      throw new AppError(400, "INVALID_AMOUNT", "Bid amount exceeds safe gateway range.");
    }
    const order = await razorpay.orders.create({
      amount: amountNumber,
      currency: "INR",
      receipt: `bid_${payment.id.slice(0, 20)}`,
      notes: {
        paymentId: payment.id,
        businessId: business.id,
        boardId: board.id
      }
    });
    providerOrderId = order.id;
  } catch (err) {
    if (env.NODE_ENV === "test") {
      logger.warn({ err }, "Razorpay API bypassed in test mode; using synthetic order ID");
      providerOrderId = `order_test_${randomUUID3().replace(/-/g, "").slice(0, 14)}`;
    } else {
      logger.error({ err, paymentId: payment.id }, "Razorpay order creation failed");
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED", failureReason: "Razorpay order creation failed" }
      });
      throw new AppError(
        502,
        "PAYMENT_GATEWAY_ERROR",
        "Unable to initialize payment with Razorpay. Please try again."
      );
    }
  }
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      providerOrderId,
      status: "PENDING"
    }
  });
  return {
    paymentId: payment.id,
    orderId: providerOrderId,
    keyId: env.RAZORPAY_KEY_ID,
    amountPaise: input.amountPaise.toString(),
    currency: "INR",
    businessId: business.id,
    boardId: board.id,
    manageToken: oneTimeManageToken ?? void 0
    // returned once!
  };
}
async function getBidQuote(boardId, input) {
  const board = await prisma.board.findUnique({
    where: { id: boardId },
    select: {
      id: true,
      key: true,
      name: true,
      scope: true,
      state: true,
      status: true,
      minBidPaise: true,
      bidIncrementPaise: true
    }
  });
  if (!board) {
    throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
  }
  let businessId = input.businessId;
  if (!businessId && input.manageToken) {
    const tokenHash = hashManageToken(input.manageToken);
    const biz = await prisma.business.findUnique({
      where: { manageTokenHash: tokenHash },
      select: { id: true }
    });
    if (biz) businessId = biz.id;
  }
  let currentSpend = 0n;
  let business = null;
  if (businessId) {
    const membership = await prisma.boardMembership.findUnique({
      where: {
        businessId_boardId: {
          businessId,
          boardId
        }
      },
      include: {
        business: {
          select: { id: true, name: true, slug: true, status: true }
        }
      }
    });
    if (membership) {
      currentSpend = membership.totalSpendPaise;
      business = membership.business;
    }
  }
  const competitor = await prisma.boardMembership.findFirst({
    where: {
      boardId,
      ...businessId ? { businessId: { not: businessId } } : {},
      totalSpendPaise: { gt: 0n },
      business: { status: "ACTIVE" }
    },
    orderBy: [
      { totalSpendPaise: "desc" },
      { lastBidAt: "asc" },
      { id: "asc" }
    ],
    select: {
      id: true,
      totalSpendPaise: true,
      business: {
        select: { id: true, name: true, slug: true }
      }
    }
  });
  let minimumAdditional = 0n;
  if (currentSpend === 0n) {
    minimumAdditional = board.minBidPaise;
  }
  if (competitor) {
    const targetSpend = competitor.totalSpendPaise + board.bidIncrementPaise;
    const additionalRequired = targetSpend > currentSpend ? targetSpend - currentSpend : 0n;
    if (additionalRequired > minimumAdditional) {
      minimumAdditional = additionalRequired;
    }
  }
  const alreadyLeading = competitor === null || currentSpend > competitor.totalSpendPaise;
  return {
    board: {
      id: board.id,
      key: board.key,
      name: board.name,
      scope: board.scope,
      state: board.state
    },
    business: business ? { id: business.id, name: business.name } : null,
    currentSpend: {
      paise: currentSpend.toString(),
      inr: paiseToInr(currentSpend)
    },
    competitor: competitor ? {
      businessId: competitor.business.id,
      businessName: competitor.business.name,
      totalSpend: {
        paise: competitor.totalSpendPaise.toString(),
        inr: paiseToInr(competitor.totalSpendPaise)
      }
    } : null,
    alreadyLeading,
    minimumAdditionalBid: {
      paise: minimumAdditional.toString(),
      inr: paiseToInr(minimumAdditional)
    },
    rules: {
      minimumFirstBidPaise: board.minBidPaise.toString(),
      bidIncrementPaise: board.bidIncrementPaise.toString()
    },
    generatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
async function getLeaderboard(boardId, limit = 50) {
  const board = await prisma.board.findUnique({
    where: { id: boardId },
    select: {
      id: true,
      key: true,
      name: true,
      scope: true,
      state: true,
      status: true,
      minBidPaise: true,
      bidIncrementPaise: true
    }
  });
  if (!board || board.status !== "ACTIVE") {
    throw new AppError(404, "BOARD_NOT_FOUND", "Board not found.");
  }
  const redisEntries = await getTopRankings(board.id, limit);
  if (redisEntries.length === 0) {
    return {
      board: {
        id: board.id,
        key: board.key,
        name: board.name,
        scope: board.scope,
        state: board.state,
        minBidPaise: board.minBidPaise.toString(),
        bidIncrementPaise: board.bidIncrementPaise.toString()
      },
      entries: []
    };
  }
  const businessIds = redisEntries.map((e) => e.businessId);
  const memberships = await prisma.boardMembership.findMany({
    where: {
      boardId: board.id,
      businessId: { in: businessIds }
    },
    include: {
      business: {
        select: {
          id: true,
          name: true,
          slug: true,
          website: true,
          description: true,
          status: true
        }
      }
    }
  });
  const activeMemberships = memberships.filter((m) => m.business.status === "ACTIVE" && m.totalSpendPaise > 0n).sort((a, b) => {
    if (b.totalSpendPaise !== a.totalSpendPaise) {
      return b.totalSpendPaise > a.totalSpendPaise ? 1 : -1;
    }
    const aTime = a.lastBidAt?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const bTime = b.lastBidAt?.getTime() ?? Number.MAX_SAFE_INTEGER;
    return aTime - bTime;
  });
  const entries = activeMemberships.map((m, idx) => ({
    rank: idx + 1,
    business: {
      id: m.business.id,
      name: m.business.name,
      slug: m.business.slug,
      website: m.business.website,
      description: m.business.description
    },
    totalSpend: {
      paise: m.totalSpendPaise.toString(),
      inr: paiseToInr(m.totalSpendPaise)
    },
    lastBidAt: m.lastBidAt?.toISOString() ?? null
  }));
  return {
    board: {
      id: board.id,
      key: board.key,
      name: board.name,
      scope: board.scope,
      state: board.state,
      minBidPaise: board.minBidPaise.toString(),
      bidIncrementPaise: board.bidIncrementPaise.toString()
    },
    entries
  };
}

// server/src/modules/bidding/bidding.controller.ts
async function createBid(req, res, next) {
  try {
    const input = placeBidSchema.parse(req.body);
    const result = await placeBid(req.auth?.userId ?? null, input);
    res.status(201).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
}
async function getQuote(req, res, next) {
  try {
    const { boardId } = boardIdSchema2.parse(req.params);
    const input = quoteSchema.parse(req.body || {});
    const quote = await getBidQuote(boardId, input);
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: { quote }
    });
  } catch (error) {
    next(error);
  }
}
async function getBoardLeaderboard(req, res, next) {
  try {
    const { boardId } = boardIdSchema2.parse(req.params);
    const { limit } = leaderboardQuerySchema.parse(req.query);
    const data = await getLeaderboard(boardId, limit);
    res.status(200).json({
      success: true,
      data: {
        leaderboard: data.entries,
        board: data.board
      }
    });
  } catch (error) {
    next(error);
  }
}

// server/src/modules/boards/board.routes.ts
var router5 = Router5();
var createBoardLimiter = rateLimit3({
  windowMs: 15 * 60 * 1e3,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many board creation requests."
    }
  }
});
var membershipLimiter = rateLimit3({
  windowMs: 15 * 60 * 1e3,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many board membership requests."
    }
  }
});
router5.post(
  "/:boardId/memberships",
  requireAuth,
  membershipLimiter,
  joinBoard2
);
router5.post(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  createBoardLimiter,
  createBoard
);
router5.post(
  "/:boardId/bids/quote",
  requireAuth,
  getQuote
);
router5.get(
  "/:boardId/leaderboard",
  getBoardLeaderboard
);
router5.get("/", listBoards2);
router5.get("/:key", getBoardByKey2);
var board_routes_default = router5;

// server/src/modules/bidding/bidding.routes.ts
import { Router as Router6 } from "express";
import rateLimit4 from "express-rate-limit";
var router6 = Router6();
var bidRateLimiter = rateLimit4({
  windowMs: 60 * 1e3,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many bid requests. Please slow down."
    }
  }
});
var quoteRateLimiter = rateLimit4({
  windowMs: 60 * 1e3,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many bid quote requests. Please try again later."
    }
  }
});
var leaderboardRateLimiter = rateLimit4({
  windowMs: 60 * 1e3,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many leaderboard requests. Please try again later."
    }
  }
});
router6.post("/", bidRateLimiter, attachUser, createBid);
router6.post("/:boardId/quote", quoteRateLimiter, attachUser, getQuote);
router6.get("/:boardId/leaderboard", leaderboardRateLimiter, getBoardLeaderboard);
var bidding_routes_default = router6;

// server/src/modules/payments/payment.routes.ts
import { Router as Router7 } from "express";
import rateLimit5 from "express-rate-limit";

// server/src/modules/payments/payment.schemas.ts
import { z as z7 } from "zod";
var paiseSchema = z7.string().trim().regex(/^\d+$/, {
  message: "Amount must contain only digits."
}).transform((value) => BigInt(value)).refine((value) => value > 0n, {
  message: "Amount must be greater than zero."
});
var createPaymentOrderSchema = z7.object({
  businessId: z7.string().uuid(),
  boardId: z7.string().uuid(),
  amountPaise: paiseSchema
});
var verifyPaymentSchema = z7.object({
  razorpayOrderId: z7.string().trim().min(1).max(100),
  razorpayPaymentId: z7.string().trim().min(1).max(100),
  razorpaySignature: z7.string().trim().min(1).max(200)
});
var paymentIdSchema = z7.object({
  id: z7.string().uuid()
});
var idempotencyKeySchema = z7.string().trim().min(16).max(128).regex(
  /^[A-Za-z0-9._:-]+$/,
  "Invalid idempotency key."
);

// server/src/modules/payments/payment.crypto.ts
import { createHmac, timingSafeEqual } from "node:crypto";
function safeCompare(expected, received) {
  const expectedBuffer = Buffer.from(expected, "utf8");
  const receivedBuffer = Buffer.from(received, "utf8");
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, receivedBuffer);
}
function verifyCheckoutSignature(orderId, paymentId, signature) {
  const message = `${orderId}|${paymentId}`;
  const expected = createHmac("sha256", env.RAZORPAY_KEY_SECRET).update(message, "utf8").digest("hex");
  return safeCompare(expected, signature);
}
function verifyWebhookSignature(rawBody, receivedSignature) {
  const expected = createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex");
  return safeCompare(expected, receivedSignature);
}

// server/src/modules/payments/payment.service.ts
async function reconcileCapturedPayment(input) {
  const updatedMembership = await prisma.$transaction(async (tx) => {
    if (input.webhookEvent) {
      const existingEvent = await tx.paymentWebhookEvent.findUnique({
        where: {
          provider_eventId: {
            provider: input.webhookEvent.provider,
            eventId: input.webhookEvent.eventId
          }
        },
        select: { id: true }
      });
      if (existingEvent) {
        return {
          alreadyHandled: true,
          duplicateWebhook: true,
          paymentId: null,
          membership: null
        };
      }
    }
    const payments = await tx.$queryRaw`
      SELECT id, "businessId", "membershipId", "amountPaise", currency, status, "providerPaymentId"
      FROM "Payment"
      WHERE "providerOrderId" = ${input.providerOrderId}
      FOR UPDATE
    `;
    const payment = payments[0];
    if (!payment) {
      throw new AppError(404, "PAYMENT_NOT_FOUND", "Local payment record was not found.");
    }
    if (payment.amountPaise !== input.amountPaise) {
      throw new AppError(
        400,
        "AMOUNT_MISMATCH",
        "Captured payment amount does not match order amount."
      );
    }
    if (payment.currency !== input.currency) {
      throw new AppError(
        400,
        "CURRENCY_MISMATCH",
        "Captured payment currency does not match order currency."
      );
    }
    if (payment.status === "SUCCEEDED") {
      if (input.webhookEvent) {
        await tx.paymentWebhookEvent.create({
          data: {
            provider: input.webhookEvent.provider,
            eventId: input.webhookEvent.eventId,
            eventType: input.webhookEvent.eventType,
            providerOrderId: input.providerOrderId,
            providerPaymentId: input.providerPaymentId,
            status: "PROCESSED",
            processedAt: /* @__PURE__ */ new Date()
          }
        });
      }
      const mem = await tx.boardMembership.findUnique({
        where: { id: payment.membershipId },
        select: {
          id: true,
          boardId: true,
          businessId: true,
          totalSpendPaise: true,
          lastBidAt: true
        }
      });
      return {
        alreadyHandled: true,
        duplicateWebhook: false,
        paymentId: payment.id,
        membership: mem
      };
    }
    if (payment.status === "REFUNDED" || payment.status === "REFUND_PENDING") {
      throw new AppError(409, "PAYMENT_REFUNDED", "Cannot reconcile a refunded payment.");
    }
    await tx.$executeRaw`
      SELECT pg_advisory_xact_lock(hashtextextended(${payment.membershipId}, 0))
    `;
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "SUCCEEDED",
        providerPaymentId: input.providerPaymentId,
        failureReason: null
      }
    });
    const existingBid = await tx.bid.findUnique({
      where: { paymentId: payment.id }
    });
    if (!existingBid) {
      await tx.bid.create({
        data: {
          membershipId: payment.membershipId,
          paymentId: payment.id,
          amountPaise: payment.amountPaise,
          status: "ACTIVE"
        }
      });
    }
    const membership = await tx.boardMembership.update({
      where: { id: payment.membershipId },
      data: {
        totalSpendPaise: {
          increment: payment.amountPaise
        },
        lastBidAt: /* @__PURE__ */ new Date()
      },
      select: {
        id: true,
        boardId: true,
        businessId: true,
        totalSpendPaise: true,
        lastBidAt: true
      }
    });
    if (input.webhookEvent) {
      await tx.paymentWebhookEvent.create({
        data: {
          provider: input.webhookEvent.provider,
          eventId: input.webhookEvent.eventId,
          eventType: input.webhookEvent.eventType,
          providerOrderId: input.providerOrderId,
          providerPaymentId: input.providerPaymentId,
          status: "PROCESSED",
          processedAt: /* @__PURE__ */ new Date()
        }
      });
    }
    return {
      alreadyHandled: false,
      duplicateWebhook: false,
      paymentId: payment.id,
      membership
    };
  });
  if (updatedMembership?.membership) {
    const { boardId, businessId, totalSpendPaise, lastBidAt } = updatedMembership.membership;
    await updateRedisLeaderboard(boardId, businessId, totalSpendPaise, lastBidAt);
  }
  return {
    success: true,
    paymentId: updatedMembership.paymentId,
    alreadyHandled: updatedMembership.alreadyHandled,
    duplicateWebhook: updatedMembership.duplicateWebhook
  };
}
async function getPaymentStatus(paymentId) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: {
      id: true,
      status: true,
      amountPaise: true,
      currency: true,
      providerOrderId: true,
      providerPaymentId: true,
      businessId: true,
      membershipId: true,
      createdAt: true,
      membership: {
        select: {
          boardId: true,
          totalSpendPaise: true,
          board: {
            select: {
              id: true,
              name: true,
              key: true,
              scope: true,
              state: true
            }
          }
        }
      }
    }
  });
  if (!payment) {
    throw new AppError(404, "PAYMENT_NOT_FOUND", "Payment not found.");
  }
  return {
    id: payment.id,
    status: payment.status,
    amountPaise: payment.amountPaise.toString(),
    currency: payment.currency,
    providerOrderId: payment.providerOrderId,
    providerPaymentId: payment.providerPaymentId,
    businessId: payment.businessId,
    boardId: payment.membership.boardId,
    board: payment.membership.board,
    createdAt: payment.createdAt.toISOString()
  };
}
async function verifyPayment(input) {
  const valid = verifyCheckoutSignature(
    input.razorpayOrderId,
    input.razorpayPaymentId,
    input.razorpaySignature
  );
  if (!valid) {
    throw new AppError(400, "SIGNATURE_INVALID", "Payment signature verification failed.");
  }
  const payment = await prisma.payment.findUnique({
    where: { providerOrderId: input.razorpayOrderId },
    select: {
      id: true,
      amountPaise: true,
      currency: true,
      status: true,
      providerOrderId: true
    }
  });
  if (!payment) {
    throw new AppError(404, "PAYMENT_NOT_FOUND", "Payment record not found for this order.");
  }
  if (payment.status === "FAILED" && !payment.providerOrderId) {
    throw new AppError(409, "PAYMENT_FAILED", "This payment order has already failed.");
  }
  return reconcileCapturedPayment({
    providerOrderId: input.razorpayOrderId,
    providerPaymentId: input.razorpayPaymentId,
    amountPaise: payment.amountPaise,
    currency: payment.currency
  });
}
function isPrismaUniqueViolation(error) {
  return error instanceof prismaNamespace_exports.PrismaClientKnownRequestError && error.code === "P2002";
}

// server/src/modules/payments/payment.controller.ts
async function verifyPayment2(req, res, next) {
  try {
    const input = verifyPaymentSchema.parse(req.body);
    const result = await verifyPayment(input);
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
}
async function getPaymentStatus2(req, res, next) {
  try {
    const { id } = req.params;
    if (!id) {
      throw new AppError(400, "PAYMENT_ID_REQUIRED", "Payment ID is required.");
    }
    const payment = await getPaymentStatus(id);
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: payment
    });
  } catch (error) {
    next(error);
  }
}

// server/src/modules/payments/payment.webhook.controller.ts
async function handleRazorpayWebhook(req, res, next) {
  try {
    const rawBody = req.rawBody;
    if (!rawBody) {
      throw new AppError(400, "RAW_BODY_REQUIRED", "Raw webhook body is required.");
    }
    const signature = req.get("x-razorpay-signature") || req.get("X-Razorpay-Signature");
    if (!signature) {
      throw new AppError(400, "WEBHOOK_SIGNATURE_REQUIRED", "Webhook signature is required.");
    }
    const valid = verifyWebhookSignature(rawBody, signature);
    if (!valid) {
      throw new AppError(401, "WEBHOOK_SIGNATURE_INVALID", "Webhook signature is invalid.");
    }
    const eventId = req.get("x-razorpay-event-id") || req.get("X-Razorpay-Event-Id");
    if (!eventId) {
      throw new AppError(400, "WEBHOOK_EVENT_ID_REQUIRED", "Webhook event ID is required.");
    }
    const payload = JSON.parse(rawBody.toString("utf8"));
    const eventType = payload.event;
    if (!eventType) {
      throw new AppError(400, "WEBHOOK_EVENT_INVALID", "Webhook event type is missing.");
    }
    const providerPaymentId = payload.payload?.payment?.entity?.id;
    const providerOrderId = payload.payload?.payment?.entity?.order_id;
    if (eventType !== "payment.captured" && eventType !== "payment.failed") {
      try {
        await prisma.paymentWebhookEvent.create({
          data: {
            provider: "razorpay",
            eventId,
            eventType,
            providerOrderId: providerOrderId ?? null,
            providerPaymentId: providerPaymentId ?? null,
            status: "IGNORED",
            processedAt: /* @__PURE__ */ new Date()
          }
        });
      } catch (err) {
        if (isPrismaUniqueViolation(err)) {
          res.status(200).json({ received: true, duplicate: true });
          return;
        }
        throw err;
      }
      res.status(200).json({ received: true, ignored: true });
      return;
    }
    if (!providerPaymentId || !providerOrderId) {
      throw new AppError(
        400,
        "WEBHOOK_PAYMENT_DATA_MISSING",
        "Payment or order ID is missing from the webhook."
      );
    }
    if (eventType === "payment.failed") {
      try {
        await prisma.$transaction(async (tx) => {
          await tx.paymentWebhookEvent.create({
            data: {
              provider: "razorpay",
              eventId,
              eventType,
              providerOrderId,
              providerPaymentId,
              status: "PROCESSED",
              processedAt: /* @__PURE__ */ new Date()
            }
          });
          await tx.payment.updateMany({
            where: {
              providerOrderId,
              status: { in: ["CREATED", "PENDING"] }
            },
            data: { status: "FAILED" }
          });
        });
      } catch (err) {
        if (isPrismaUniqueViolation(err)) {
          res.status(200).json({ received: true, duplicate: true });
          return;
        }
        throw err;
      }
      res.status(200).json({ received: true, status: "FAILED" });
      return;
    }
    const entity = payload.payload?.payment?.entity;
    const amount = entity?.amount;
    const currency = entity?.currency || "INR";
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount <= 0) {
      throw new AppError(400, "WEBHOOK_PAYMENT_DATA_INVALID", "Invalid payment amount.");
    }
    try {
      const result = await reconcileCapturedPayment({
        providerOrderId,
        providerPaymentId,
        amountPaise: BigInt(amount),
        currency,
        webhookEvent: {
          provider: "razorpay",
          eventId,
          eventType
        }
      });
      if (result.duplicateWebhook) {
        res.status(200).json({ received: true, duplicate: true });
        return;
      }
      res.status(200).json({
        received: true,
        status: "SUCCEEDED",
        alreadyHandled: result.alreadyHandled
      });
    } catch (err) {
      if (isPrismaUniqueViolation(err)) {
        res.status(200).json({ received: true, duplicate: true });
        return;
      }
      throw err;
    }
  } catch (error) {
    logger.error({ error }, "Error handling Razorpay webhook");
    next(error);
  }
}

// server/src/modules/payments/payment.routes.ts
var router7 = Router7();
var statusLimiter = rateLimit5({
  windowMs: 60 * 1e3,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many payment status requests."
    }
  }
});
var verifyLimiter = rateLimit5({
  windowMs: 15 * 60 * 1e3,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many payment verification attempts."
    }
  }
});
router7.post("/webhooks/razorpay", handleRazorpayWebhook);
router7.get("/status/:id", statusLimiter, getPaymentStatus2);
router7.get("/:id", statusLimiter, getPaymentStatus2);
router7.post("/verify", verifyLimiter, verifyPayment2);
var payment_routes_default = router7;

// server/src/middleware/not-found.ts
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: "ROUTE_NOT_FOUND",
      message: `Route ${req.method} ${req.originalUrl} not found`
    }
  });
}

// server/src/middleware/error-handler.ts
import { ZodError } from "zod";

// server/src/lib/error-tracker.ts
function reportServerError(error, context) {
  if (!env.SENTRY_DSN) return;
  try {
    const parsed = new URL(env.SENTRY_DSN);
    const projectId = parsed.pathname.replace(/^\//, "");
    const publicKey = parsed.username;
    if (!projectId || !publicKey) return;
    const storeUrl = `${parsed.protocol}//${parsed.host}/api/${projectId}/store/`;
    const errObj = error instanceof Error ? { type: error.name, value: error.message } : { type: "UnknownError", value: String(error) };
    void fetch(storeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${publicKey}, sentry_client=indiabids-api/1.0`
      },
      body: JSON.stringify({
        platform: "node",
        environment: env.NODE_ENV,
        level: "error",
        exception: { values: [errObj] },
        tags: {
          method: context.method,
          path: context.path,
          requestId: context.requestId ?? "unknown"
        }
      })
    }).catch((dispatchErr) => {
      logger.warn({ dispatchErr }, "Failed to ship error event to Sentry");
    });
  } catch {
  }
}

// server/src/middleware/error-handler.ts
var errorHandler = (error, req, res, _next) => {
  if (res.headersSent) {
    return;
  }
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: error.flatten()
      }
    });
    return;
  }
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        ...error.details !== void 0 ? { details: error.details } : {}
      }
    });
    return;
  }
  logger.error(
    {
      err: error,
      method: req.method,
      path: req.originalUrl,
      requestId: res.locals.requestId
    },
    "Unhandled request error"
  );
  reportServerError(error, {
    method: req.method,
    path: req.originalUrl,
    requestId: res.locals.requestId
  });
  const developmentError = env.NODE_ENV !== "production" && error instanceof Error ? {
    message: error.message,
    name: error.name,
    stack: error.stack
  } : void 0;
  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: env.NODE_ENV !== "production" ? developmentError?.message ?? "An unexpected error occurred." : "An unexpected error occurred.",
      ...env.NODE_ENV !== "production" && developmentError ? {
        details: developmentError
      } : {}
    }
  });
};

// server/src/app.ts
var app = express();
app.set("trust proxy", env.TRUST_PROXY);
app.disable("x-powered-by");
app.use(
  helmet({
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);
var allowedOrigins2 = env.CORS_ORIGIN.split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean);
app.use(
  cors({
    origin: allowedOrigins2.length === 1 ? allowedOrigins2[0] : allowedOrigins2,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Manage-Token"],
    maxAge: 86400
  })
);
app.use((req, res, next) => {
  const requestId = randomUUID4();
  res.locals.requestId = requestId;
  res.setHeader("x-Request-ID", requestId);
  next();
});
app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => res.locals.requestId
  })
);
app.use(
  express.json({
    limit: "100kb",
    verify: (req, res, buffer) => {
      if (req.url?.startsWith("/api/v1/payments/webhooks/razorpay")) {
        req.rawBody = Buffer.from(buffer);
      }
    }
  })
);
app.use(
  express.urlencoded({
    extended: false,
    limit: "50kb"
  })
);
app.use(
  rateLimit6({
    windowMs: 15 * 60 * 1e3,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests. Please try again later."
      }
    }
  })
);
app.use(cookieParser());
app.use("/", health_routes_default);
app.use("/api/v1", health_routes_default);
app.use("/api/v1/auth", auth_routes_default);
app.use("/api/v1/categories", category_routes_default);
app.use("/api/v1/businesses", business_routes_default);
app.use("/api/v1/boards", board_routes_default);
app.use("/api/v1/bids", bidding_routes_default);
app.use("/api/v1/checkout", bidding_routes_default);
app.use("/api/v1/payments", payment_routes_default);
var manageLimiter2 = rateLimit6({
  windowMs: 15 * 60 * 1e3,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many listing management requests. Please try again later."
    }
  }
});
app.get("/api/v1/manage/:token", manageLimiter2, getBusinessByManageToken2);
app.post("/api/v1/manage/:token/claim", manageLimiter2, requireAuth, claimBusinessByManageToken2);
app.use(notFoundHandler);
app.use(errorHandler);
var app_default = app;
export {
  app_default as default
};
