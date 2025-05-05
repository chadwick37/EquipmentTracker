import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDate } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2 } from "lucide-react";

interface TaskItemProps {
  task: {
    id: number;
    title: string;
    description?: string;
    dueDate?: string | Date;
    completed: boolean;
  };
}

export default function TaskItem({ task }: TaskItemProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  
  const toggleTaskCompletion = async () => {
    setIsUpdating(true);
    
    try {
      await apiRequest("PUT", `/api/tasks/${task.id}`, {
        completed: !task.completed,
      });
      
      // Invalidate queries that might be affected
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
    } catch (error) {
      console.error("Failed to update task:", error);
    } finally {
      setIsUpdating(false);
    }
  };
  
  // Determine due date display and styling
  const getDueDateDisplay = () => {
    if (!task.dueDate) return null;
    
    const dueDate = new Date(task.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    if (dueDate.toDateString() === today.toDateString()) {
      return { text: "Today", className: "bg-yellow-100 text-yellow-800" };
    } else if (dueDate.toDateString() === tomorrow.toDateString()) {
      return { text: "Tomorrow", className: "bg-yellow-100 text-yellow-800" };
    } else if (dueDate < today) {
      return { text: "Overdue", className: "bg-red-100 text-red-800" };
    } else {
      return { 
        text: formatDate(dueDate), 
        className: "bg-blue-100 text-blue-800" 
      };
    }
  };
  
  const dueDateDisplay = getDueDateDisplay();
  
  return (
    <div className="flex items-start p-3 border border-gray-200 rounded-md">
      {isUpdating ? (
        <div className="mt-1 h-4 w-4 mr-3">
          <Loader2 className="h-4 w-4 animate-spin" />
        </div>
      ) : (
        <Checkbox
          checked={task.completed}
          onCheckedChange={toggleTaskCompletion}
          className="mt-1 h-4 w-4"
        />
      )}
      
      <div className="ml-3 flex-1">
        <div className="flex justify-between">
          <p className={`text-sm font-medium ${task.completed ? 'text-gray-400 line-through' : 'text-[#1E293B]'}`}>
            {task.title}
          </p>
          {dueDateDisplay && (
            <span className={`text-xs px-2 py-1 rounded-full ${dueDateDisplay.className}`}>
              {dueDateDisplay.text}
            </span>
          )}
        </div>
        {task.description && (
          <p className={`text-xs ${task.completed ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
            {task.description}
          </p>
        )}
      </div>
    </div>
  );
}
