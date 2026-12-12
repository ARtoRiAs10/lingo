import { relations } from "drizzle-orm";
import { boolean, integer, jsonb, pgEnum, pgTable, real, serial, text, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { MAX_HEARTS } from "@/constants";

export const courseDirectionEnum = pgEnum("course_direction", ["ltr","rtl"]);
export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  imageSrc: text("imageSrc").notNull(),
  code: text("code").unique(),
  nativeName: text("native_name"),
  script: text("script"),
  direction: courseDirectionEnum("direction").notNull().default("ltr"),
  icon: text("icon"),
  difficulty: text("difficulty").notNull().default("beginner"),
  ttsLocale: text("tts_locale"),
  sourceLanguage: text("source_language").notNull().default("en"),
  category: text("category").notNull().default("Popular"),
  popularityRank: integer("popularity_rank").notNull().default(999),
  reviewStatus: text("review_status").notNull().default("draft"),
  isPublished: boolean("is_published").notNull().default(false),
}, (t)=>[index("courses_code_idx").on(t.code), index("courses_category_rank_idx").on(t.category, t.popularityRank)]);

export const units = pgTable("units", {
  id: serial("id").primaryKey(), title: text("title").notNull(), description: text("description").notNull(),
  courseId: integer("course_id").references(()=>courses.id,{onDelete:"cascade"}).notNull(), order: integer("order").notNull(), level: text("level").notNull().default("foundation"),
}, (t)=>[index("units_course_id_idx").on(t.courseId)]);

export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(), title: text("title").notNull(),
  unitId: integer("unit_id").references(()=>units.id,{onDelete:"cascade"}).notNull(), order: integer("order").notNull(),
}, (t)=>[index("lessons_unit_id_idx").on(t.unitId)]);

export const challengesEnum = pgEnum("challenge_type", ["SELECT","ASSIST","LISTEN","TRANSLATE","MATCH_PAIRS","SPEAK","TYPE"]);
export const challenges = pgTable("challenges", {
  id: serial("id").primaryKey(),
  lessonId: integer("lesson_id").references(()=>lessons.id,{onDelete:"cascade"}).notNull(),
  type: challengesEnum("type").notNull(), question: text("question").notNull(), order: integer("order").notNull(),
  explanation: text("explanation").notNull().default(""), tag: text("tag").notNull().default("vocab"),
  romanization: text("romanization"), audioSrc: text("audioSrc"),
}, (t)=>[index("challenges_lesson_id_idx").on(t.lessonId)]);

export const challengeOptions = pgTable("challenge_options", {
  id: serial("id").primaryKey(),
  challengeId: integer("challenge_id").references(()=>challenges.id,{onDelete:"cascade"}).notNull(),
  text: text("text").notNull(), correct: boolean("correct").notNull(),
  imageSrc: text("imageSrc"), audioSrc: text("audioSrc"), romanization: text("romanization"),
}, (t)=>[index("challenge_options_challenge_id_idx").on(t.challengeId)]);

export const challengeProgress = pgTable("challenge_progress", {
  id: serial("id").primaryKey(), userId: text("user_id").notNull(),
  challengeId: integer("challenge_id").references(()=>challenges.id,{onDelete:"cascade"}).notNull(),
  completed: boolean("completed").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t)=>[index("challenge_progress_user_id_idx").on(t.userId), index("challenge_progress_challenge_id_idx").on(t.challengeId), uniqueIndex("challenge_progress_user_challenge_unique").on(t.userId,t.challengeId)]);

export const userProgress = pgTable("user_progress", {
  userId: text("user_id").primaryKey(), userName: text("user_name").notNull().default("User"),
  userImageSrc: text("user_image_src").notNull().default("/mascot.svg"),
  activeCourseId: integer("active_course_id").references(()=>courses.id,{onDelete:"cascade"}),
  hearts: integer("hearts").notNull().default(MAX_HEARTS), points: integer("points").notNull().default(0),
  gems: integer("gems").notNull().default(0), streak: integer("streak").notNull().default(0),
  streakFreezes: integer("streak_freezes").notNull().default(0), lastStudyDate: text("last_study_date"),
  timezone: text("timezone").notNull().default("UTC"), dailyGoalMinutes: integer("daily_goal_minutes").notNull().default(10),
  heartsUpdatedAt: timestamp("hearts_updated_at").notNull().defaultNow(),
  weeklyXp: integer("weekly_xp").notNull().default(0), leagueTier: text("league_tier").notNull().default("bronze"),
  referralCode: text("referral_code").unique(), proUntil: timestamp("pro_until"), avatarSrc: text("avatar_src"),
}, (t)=>[index("user_progress_points_idx").on(t.points), index("user_progress_active_course_idx").on(t.activeCourseId), index("user_progress_weekly_xp_idx").on(t.weeklyXp)]);

/** Razorpay-backed subscription. */
export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(), userId: text("user_id").notNull(),
  razorpaySubscriptionId: text("razorpay_subscription_id").notNull().unique(),
  razorpayCustomerId: text("razorpay_customer_id"), planKey: text("plan_key").notNull(),
  status: text("status").notNull().default("created"),
  currentPeriodStart: timestamp("current_period_start"), currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(), updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t)=>[index("subscriptions_user_id_idx").on(t.userId), index("subscriptions_status_idx").on(t.status)]);

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(), userId: text("user_id").notNull(),
  razorpayOrderId: text("razorpay_order_id").unique(), razorpayPaymentId: text("razorpay_payment_id").unique(),
  amount: integer("amount").notNull(), currency: text("currency").notNull().default("INR"),
  status: text("status").notNull().default("created"), method: text("method"), type: text("type").notNull().default("subscription"),
  planKey: text("plan_key"), itemKey: text("item_key"), createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t)=>[index("payments_user_id_idx").on(t.userId), index("payments_status_idx").on(t.status)]);

export const webhookEvents = pgTable("webhook_events", {
  id: serial("id").primaryKey(), eventId: text("event_id").notNull().unique(), eventType: text("event_type").notNull(),
  payload: jsonb("payload"), processedAt: timestamp("processed_at").notNull().defaultNow(),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(), userId: text("user_id").notNull(),
  razorpayInvoiceId: text("razorpay_invoice_id").unique(), razorpayPaymentId: text("razorpay_payment_id"),
  amount: integer("amount").notNull(), currency: text("currency").notNull().default("INR"),
  status: text("status").notNull().default("issued"), pdfUrl: text("pdf_url"), createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t)=>[index("invoices_user_id_idx").on(t.userId)]);

export const coupons = pgTable("coupons", {
  id: serial("id").primaryKey(), code: text("code").notNull().unique(), discountPercent: integer("discount_percent").notNull(),
  active: boolean("active").notNull().default(true), expiresAt: timestamp("expires_at"),
  maxRedemptions: integer("max_redemptions"), redeemedCount: integer("redeemed_count").notNull().default(0),
});

export const srsProgress = pgTable("srs_progress", {
  id: serial("id").primaryKey(), userId: text("user_id").notNull(),
  challengeId: integer("challenge_id").references(()=>challenges.id,{onDelete:"cascade"}).notNull(),
  easeFactor: real("ease_factor").notNull().default(2.5), intervalDays: integer("interval_days").notNull().default(0),
  repetitions: integer("repetitions").notNull().default(0), lapses: integer("lapses").notNull().default(0),
  dueAt: timestamp("due_at").notNull().defaultNow(), updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t)=>[index("srs_user_due_idx").on(t.userId,t.dueAt), uniqueIndex("srs_user_challenge_unique").on(t.userId,t.challengeId)]);

export const userAchievements = pgTable("user_achievements", {
  id: serial("id").primaryKey(), userId: text("user_id").notNull(), achievementKey: text("achievement_key").notNull(),
  unlockedAt: timestamp("unlocked_at").notNull().defaultNow(),
}, (t)=>[uniqueIndex("user_achievement_unique").on(t.userId,t.achievementKey)]);

export const follows = pgTable("follows", {
  id: serial("id").primaryKey(), followerId: text("follower_id").notNull(), followingId: text("following_id").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t)=>[uniqueIndex("follow_pair_unique").on(t.followerId,t.followingId), index("follows_following_idx").on(t.followingId)]);

export const referrals = pgTable("referrals", {
  id: serial("id").primaryKey(), referrerId: text("referrer_id").notNull(), referredId: text("referred_id").notNull().unique(),
  rewardDays: integer("reward_days").notNull().default(7), createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t)=>[index("referrals_referrer_idx").on(t.referrerId)]);

export const mistakeReports = pgTable("mistake_reports", {
  id: serial("id").primaryKey(), userId: text("user_id").notNull(),
  challengeId: integer("challenge_id").references(()=>challenges.id,{onDelete:"cascade"}),
  courseId: integer("course_id").references(()=>courses.id,{onDelete:"cascade"}),
  message: text("message").notNull(), status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t)=>[index("reports_status_idx").on(t.status)]);

export const questProgress = pgTable("quest_progress", {
  id: serial("id").primaryKey(), userId: text("user_id").notNull(), questKey: text("quest_key").notNull(),
  periodStart: text("period_start").notNull(), progress: integer("progress").notNull().default(0),
  completed: boolean("completed").notNull().default(false), claimedAt: timestamp("claimed_at"),
}, (t)=>[uniqueIndex("quest_user_period_unique").on(t.userId,t.questKey,t.periodStart)]);

export const coursesRelations = relations(courses, ({ many }) => ({ userProgress: many(userProgress), units: many(units) }));
export const unitsRelations = relations(units, ({ many, one }) => ({ course: one(courses,{fields:[units.courseId],references:[courses.id]}), lessons: many(lessons) }));
export const lessonsRelations = relations(lessons, ({ one, many }) => ({ unit: one(units,{fields:[lessons.unitId],references:[units.id]}), challenges: many(challenges) }));
export const challengesRelations = relations(challenges, ({ one, many }) => ({ lesson: one(lessons,{fields:[challenges.lessonId],references:[lessons.id]}), challengeOptions: many(challengeOptions), challengeProgress: many(challengeProgress) }));
export const challengeOptionsRelations = relations(challengeOptions, ({ one }) => ({ challenge: one(challenges,{fields:[challengeOptions.challengeId],references:[challenges.id]}) }));
export const challengeProgressRelations = relations(challengeProgress, ({ one }) => ({ challenge: one(challenges,{fields:[challengeProgress.challengeId],references:[challenges.id]}) }));
export const userProgressRelations = relations(userProgress, ({ one }) => ({ activeCourse: one(courses,{fields:[userProgress.activeCourseId],references:[courses.id]}) }));
