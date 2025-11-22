import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { paginationOptsValidator } from "convex/server";

async function getLoggedInUser(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error("User not authenticated");
  }
  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error("User not found");
  }
  return user;
}

export const listStudents = query({
  args: { 
    paginationOpts: paginationOptsValidator,
    search: v.optional(v.string()),
    grade: v.optional(v.string()),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await getLoggedInUser(ctx);
    
    if (args.search) {
      return await ctx.db
        .query("students")
        .withSearchIndex("search_students", (q) => {
          let searchQuery = q.search("name", args.search!);
          if (args.grade) {
            searchQuery = searchQuery.eq("grade", args.grade);
          }
          if (args.status) {
            searchQuery = searchQuery.eq("status", args.status as "active" | "inactive" | "graduated");
          }
          return searchQuery;
        })
        .paginate(args.paginationOpts);
    } else if (args.grade) {
      return await ctx.db
        .query("students")
        .withIndex("by_grade", (q) => q.eq("grade", args.grade!))
        .order("desc")
        .paginate(args.paginationOpts);
    } else if (args.status) {
      return await ctx.db
        .query("students")
        .withIndex("by_status", (q) => q.eq("status", args.status as "active" | "inactive" | "graduated"))
        .order("desc")
        .paginate(args.paginationOpts);
    } else {
      return await ctx.db
        .query("students")
        .order("desc")
        .paginate(args.paginationOpts);
    }
  },
});

export const getStudent = query({
  args: { id: v.id("students") },
  handler: async (ctx, args) => {
    await getLoggedInUser(ctx);
    return await ctx.db.get(args.id);
  },
});

export const createStudent = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    grade: v.string(),
    age: v.number(),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("inactive"), v.literal("graduated")),
    gpa: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getLoggedInUser(ctx);
    
    // Check if email already exists
    const existingStudent = await ctx.db
      .query("students")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .unique();
    
    if (existingStudent) {
      throw new Error("A student with this email already exists");
    }
    
    return await ctx.db.insert("students", {
      ...args,
      enrollmentDate: Date.now(),
      createdBy: user._id,
    });
  },
});

export const updateStudent = mutation({
  args: {
    id: v.id("students"),
    name: v.string(),
    email: v.string(),
    grade: v.string(),
    age: v.number(),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("inactive"), v.literal("graduated")),
    gpa: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await getLoggedInUser(ctx);
    
    const { id, ...updates } = args;
    
    // Check if email already exists for another student
    const existingStudent = await ctx.db
      .query("students")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .unique();
    
    if (existingStudent && existingStudent._id !== id) {
      throw new Error("A student with this email already exists");
    }
    
    return await ctx.db.patch(id, updates);
  },
});

export const deleteStudent = mutation({
  args: { id: v.id("students") },
  handler: async (ctx, args) => {
    await getLoggedInUser(ctx);
    return await ctx.db.delete(args.id);
  },
});

export const getStudentStats = query({
  args: {},
  handler: async (ctx) => {
    await getLoggedInUser(ctx);
    
    const allStudents = await ctx.db.query("students").collect();
    
    const totalStudents = allStudents.length;
    const activeStudents = allStudents.filter(s => s.status === "active").length;
    const inactiveStudents = allStudents.filter(s => s.status === "inactive").length;
    const graduatedStudents = allStudents.filter(s => s.status === "graduated").length;
    
    const gradeDistribution: Record<string, number> = {};
    allStudents.forEach(student => {
      gradeDistribution[student.grade] = (gradeDistribution[student.grade] || 0) + 1;
    });
    
    const averageGPA = allStudents
      .filter(s => s.gpa !== undefined)
      .reduce((sum, s) => sum + (s.gpa || 0), 0) / allStudents.filter(s => s.gpa !== undefined).length || 0;
    
    return {
      totalStudents,
      activeStudents,
      inactiveStudents,
      graduatedStudents,
      gradeDistribution,
      averageGPA: Math.round(averageGPA * 100) / 100,
    };
  },
});
