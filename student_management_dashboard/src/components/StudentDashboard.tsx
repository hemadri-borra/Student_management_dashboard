import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { StudentList } from "./StudentList";
import { StudentForm } from "./StudentForm";
import { StudentStats } from "./StudentStats";
import { Id } from "../../convex/_generated/dataModel";

type View = "list" | "add" | "edit" | "stats";

export function StudentDashboard() {
  const [currentView, setCurrentView] = useState<View>("list");
  const [editingStudentId, setEditingStudentId] = useState<Id<"students"> | null>(null);
  const loggedInUser = useQuery(api.auth.loggedInUser);

  const handleEditStudent = (studentId: Id<"students">) => {
    setEditingStudentId(studentId);
    setCurrentView("edit");
  };

  const handleViewChange = (view: View) => {
    setCurrentView(view);
    if (view !== "edit") {
      setEditingStudentId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome back, {loggedInUser?.email?.split("@")[0] || "Admin"}!
        </h1>
        <p className="text-gray-600">Manage your students efficiently</p>
      </div>

      {/* Navigation */}
      <div className="mb-6">
        <nav className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
          <button
            onClick={() => handleViewChange("list")}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              currentView === "list"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Students
          </button>
          <button
            onClick={() => handleViewChange("add")}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              currentView === "add"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Add Student
          </button>
          <button
            onClick={() => handleViewChange("stats")}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              currentView === "stats"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Statistics
          </button>
        </nav>
      </div>

      {/* Content */}
      <div className="bg-white rounded-lg shadow-sm border">
        {currentView === "list" && (
          <StudentList onEditStudent={handleEditStudent} />
        )}
        {currentView === "add" && (
          <StudentForm
            onSuccess={() => handleViewChange("list")}
            onCancel={() => handleViewChange("list")}
          />
        )}
        {currentView === "edit" && editingStudentId && (
          <StudentForm
            studentId={editingStudentId}
            onSuccess={() => handleViewChange("list")}
            onCancel={() => handleViewChange("list")}
          />
        )}
        {currentView === "stats" && <StudentStats />}
      </div>
    </div>
  );
}
