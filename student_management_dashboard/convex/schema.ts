import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  students: defineTable({
    name: v.string(),
    email: v.string(),
    grade: v.string(),
    age: v.number(),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    enrollmentDate: v.number(),
    status: v.union(v.literal("active"), v.literal("inactive"), v.literal("graduated")),
    gpa: v.optional(v.number()),
    createdBy: v.id("users"),
  })
    .index("by_email", ["email"])
    .index("by_grade", ["grade"])
    .index("by_status", ["status"])
    .index("by_created_by", ["createdBy"])
    .searchIndex("search_students", {
      searchField: "name",
      filterFields: ["grade", "status"],
    }),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
