import { useQuery } from "@tanstack/react-query";
import {
  UsersIcon,
  CircleCheckIcon,
  CircleDollarSignIcon,
  BanknoteIcon,
} from "lucide-react";
import MetricCard from "@/components/MetricCard";
import SalesPipeline from "@/components/SalesPipeline";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency, getStageBackgroundColor, getTypeColor, formatDate } from "@/lib/utils";
import TaskItem from "@/components/TaskItem";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { data: dashboardStats, isLoading } = useQuery({
    queryKey: ["/api/stats/dashboard"],
  });
  
  const { data: salespersons } = useQuery({
    queryKey: ["/api/salespersons"],
  });
  
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [isAddingTask, setIsAddingTask] = useState(false);
  const { toast } = useToast();
  
  const createTask = async () => {
    if (!newTaskTitle.trim()) {
      toast({
        title: "Task title is required",
        variant: "destructive",
      });
      return;
    }
    
    setIsAddingTask(true);
    
    try {
      // Get current user's ID (assume first salesperson for now)
      const assignedTo = salespersons?.[0]?.id;
      
      // Calculate due date (tomorrow)
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 1);
      
      await apiRequest("POST", "/api/tasks", {
        title: newTaskTitle,
        description: newTaskDescription,
        dueDate,
        completed: false,
        assignedTo,
      });
      
      // Reset form
      setNewTaskTitle("");
      setNewTaskDescription("");
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
      
      toast({
        title: "Task created successfully",
      });
    } catch (error) {
      console.error("Failed to create task:", error);
      toast({
        title: "Failed to create task",
        description: "Please try again later",
        variant: "destructive",
      });
    } finally {
      setIsAddingTask(false);
    }
  };
  
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-8 w-24 mt-1" />
                  </div>
                  <Skeleton className="h-12 w-12 rounded-full" />
                </div>
                <div className="mt-4">
                  <Skeleton className="h-4 w-48" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <Skeleton className="h-96 w-full rounded-lg" />
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Skeleton className="h-80 w-full rounded-lg" />
          </div>
          <div>
            <Skeleton className="h-80 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <MetricCard
          title="Total Leads"
          value={dashboardStats.totalLeads}
          icon={<UsersIcon className="h-6 w-6 text-primary" />}
          trend={12.5}
          iconBg="bg-blue-100"
        />
        
        <MetricCard
          title="Active Deals"
          value={dashboardStats.activeDeals}
          icon={<CircleCheckIcon className="h-6 w-6 text-secondary" />}
          trend={8.3}
          iconBg="bg-green-100"
        />
        
        <MetricCard
          title="Deals Won (MTD)"
          value={dashboardStats.dealsWon}
          icon={<CircleCheckIcon className="h-6 w-6 text-secondary" />}
          trend={6.8}
          iconBg="bg-green-100"
        />
        
        <MetricCard
          title="Projected Revenue"
          value={formatCurrency(dashboardStats.projectedRevenue)}
          icon={<BanknoteIcon className="h-6 w-6 text-primary" />}
          trend={10.2}
          iconBg="bg-blue-100"
        />
      </div>
      
      {/* Sales Pipeline */}
      <SalesPipeline />
      
      {/* Bottom Section: Recent Deals & Upcoming Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Deals */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-[#1E293B]">Recent Deals</h2>
                <Button variant="link" className="text-primary">View All</Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stage</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Activity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {dashboardStats.recentDeals.map((deal) => (
                      <tr key={deal.id}>
                        <td className="px-3 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="text-sm font-medium text-[#1E293B]">{deal.title.split(' ')[0]}</div>
                          </div>
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-500">{deal.product}</div>
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap">
                          <div className="text-sm text-[#1E293B]">{formatCurrency(deal.amount)}</div>
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStageBackgroundColor(deal.stage)}`}>
                            {deal.stage}
                          </span>
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(deal.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Upcoming Tasks */}
        <div>
          <Card>
            <CardHeader className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-[#1E293B]">Upcoming Tasks</h2>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="text-sm px-3 py-2 bg-primary text-white rounded-md hover:bg-blue-600">
                      Add Task
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[500px]">
                    <div className="space-y-4 pt-4">
                      <h2 className="text-xl font-bold text-[#1E293B]">Add New Task</h2>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                          Task Title*
                        </label>
                        <input
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          placeholder="Enter task title"
                          value={newTaskTitle}
                          onChange={(e) => setNewTaskTitle(e.target.value)}
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                          Description
                        </label>
                        <Textarea
                          placeholder="Enter task description"
                          className="h-20"
                          value={newTaskDescription}
                          onChange={(e) => setNewTaskDescription(e.target.value)}
                        />
                      </div>
                      
                      <div className="flex justify-end space-x-2">
                        <Button 
                          type="submit" 
                          disabled={isAddingTask}
                          onClick={createTask}
                        >
                          {isAddingTask ? "Adding..." : "Add Task"}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {dashboardStats.upcomingTasks.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No upcoming tasks
                  </div>
                ) : (
                  dashboardStats.upcomingTasks.map((task) => (
                    <TaskItem key={task.id} task={task} />
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
