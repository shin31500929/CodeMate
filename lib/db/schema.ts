import { relations, sql } from "drizzle-orm";
import {
  pgTable,
  primaryKey,
  text,
  timestamp,
  boolean,
  check,
  index,
  jsonb,
  smallint,
  uuid,
} from "drizzle-orm/pg-core";
import type { TestResult } from "../grading/grade";
import type { TestCase } from "../problems/generate";
import { LANGUAGE_IDS, type Level } from "../problems/options";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

// AIが生成した問題。userIdは生成した人
export const problem = pgTable(
  "problem",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    language: text("language", { enum: LANGUAGE_IDS }).notNull(),
    level: smallint("level").$type<Level>().notNull(),
    title: text("title").notNull(),
    statement: text("statement").notNull(),
    inputFormat: text("input_format").notNull(),
    outputFormat: text("output_format").notNull(),
    // CSSの問題のHTMLやSQLの問題のテーブル定義など、採点でも使うコード
    givenCode: text("given_code").notNull(),
    starterCode: text("starter_code").notNull(),
    // 模範解答と採点用のテストは、解く人の画面に送らない
    referenceSolution: text("reference_solution").notNull(),
    sampleTests: jsonb("sample_tests").$type<TestCase[]>().notNull(),
    hiddenTests: jsonb("hidden_tests").$type<TestCase[]>().notNull(),
    model: text("model").notNull(),
    // 模範解答を実行して、テストが正しいことを確かめた日時
    verifiedAt: timestamp("verified_at"),
    // 作った人が正解した日時。nullの間は、作った人だけが見られる
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("problem_userId_createdAt_idx").on(table.userId, table.createdAt),
    index("problem_publishedAt_idx").on(table.publishedAt),
    check("problem_level_check", sql`${table.level} between 1 and 5`),
  ],
);

// 提出したコードと採点の結果
export const submission = pgTable(
  "submission",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    problemId: uuid("problem_id")
      .notNull()
      .references(() => problem.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    // errorは、サンドボックスの不調などで採点できなかったとき
    status: text("status", { enum: ["grading", "passed", "failed", "error"] })
      .default("grading")
      .notNull(),
    results: jsonb("results").$type<TestResult[]>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("submission_userId_createdAt_idx").on(table.userId, table.createdAt),
    index("submission_problemId_userId_idx").on(table.problemId, table.userId),
  ],
);

// 問題に正解して獲得した、言語とレベルのラベル。同じラベルは1人1つまで
export const label = pgTable(
  "label",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    language: text("language", { enum: LANGUAGE_IDS }).notNull(),
    level: smallint("level").$type<Level>().notNull(),
    earnedAt: timestamp("earned_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.language, table.level] }),
    index("label_language_level_idx").on(table.language, table.level),
    check("label_level_check", sql`${table.level} between 1 and 5`),
  ],
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  problems: many(problem),
  submissions: many(submission),
  labels: many(label),
}));

export const problemRelations = relations(problem, ({ one, many }) => ({
  user: one(user, {
    fields: [problem.userId],
    references: [user.id],
  }),
  submissions: many(submission),
}));

export const submissionRelations = relations(submission, ({ one }) => ({
  user: one(user, {
    fields: [submission.userId],
    references: [user.id],
  }),
  problem: one(problem, {
    fields: [submission.problemId],
    references: [problem.id],
  }),
}));

export const labelRelations = relations(label, ({ one }) => ({
  user: one(user, {
    fields: [label.userId],
    references: [user.id],
  }),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));
