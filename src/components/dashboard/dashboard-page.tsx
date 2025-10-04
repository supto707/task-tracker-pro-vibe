"use client";

import React, { useState, useMemo } from "react";
import type { Task, User, Commitment, TaskStatus } from "@/lib/types";
import { initialTasks, initialUsers, initialCommitments } from "@/lib/data";
import {
  Bell,
  GanttChartSquare,
  LayoutGrid,
  List,
  Plus,
  Wand2,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Logo } from "@/components/icons";
import { TaskCard } from "./task-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { rescheduleTasksBasedOnAnalysis } from "@/ai/flows/reschedule-tasks-based-on-analysis";
import type { RescheduleTasksBasedOnAnalysisOutput } from "@/ai/flows/reschedule-tasks-based-on-analysis";
import { format, parseISO } from "date-fns";
import { CreateTaskForm } from "./create-task-form";

const statusOrder: TaskStatus[] = ["In Progress", "To Do", "Completed"];

export function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [users] = useState<User[]>(initialUsers);
  const [commitments] = useState<Commitment[]>(initialCommitments);

  const [isScheduling, setIsScheduling] = useState(false);
  const [schedulerResult, setSchedulerResult] = useState<RescheduleTasksBasedOnAnalysisOutput["rescheduledTasks"] | null>(null);
  const [isSchedulerDialogOpen, setIsSchedulerDialogOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);

  const { toast } = useToast();

  const handleCreateTask = (newTask: Task) => {
    setTasks((prev) => [newTask, ...prev]);
    setIsCreateTaskOpen(false);
    toast({
      title: "Task Created",
      description: `Task "${newTask.title}" has been successfully created.`,
    });
  };

  const handleSmartSchedule = async () => {
    setIsScheduling(true);
    try {
      const result = await rescheduleTasksBasedOnAnalysis({ tasks, commitments });
      setSchedulerResult(result.rescheduledTasks);
      setIsSchedulerDialogOpen(true);
    } catch (error) {
      console.error("AI scheduling failed:", error);
      toast({
        variant: "destructive",
        title: "AI Scheduling Failed",
        description: "Could not generate a new schedule. Please try again.",
      });
    } finally {
      setIsScheduling(false);
    }
  };

  const applyScheduledChanges = () => {
    if (!schedulerResult) return;

    const updatedTasks = tasks.map(task => {
        const rescheduled = schedulerResult.find(rt => rt.id === task.id);
        if (rescheduled) {
            return { ...task, dueDate: rescheduled.newDueDate };
        }
        return task;
    });

    setTasks(updatedTasks);
    setIsSchedulerDialogOpen(false);
    toast({
        title: "Schedule Updated",
        description: "Your tasks have been successfully rescheduled by the AI.",
    });
  };

  const { completedCount, progress } = useMemo(() => {
    const completed = tasks.filter((t) => t.status === "Completed").length;
    return {
      completedCount: completed,
      progress: (completed / tasks.length) * 100,
    };
  }, [tasks]);
  
  const tasksByStatus = useMemo(() => {
    return statusOrder.map(status => ({
        title: status,
        tasks: tasks.filter(task => task.status === status),
    }));
  }, [tasks]);

  return (
    <TooltipProvider>
      <div className="flex min-h-screen w-full flex-col bg-background">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2 font-semibold">
            <Logo className="h-6 w-6 text-primary" />
            <h1 className="text-lg font-headline">Tubs Task Tracker</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Dialog open={isCreateTaskOpen} onOpenChange={setIsCreateTaskOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1">
                  <Plus className="h-4 w-4" />
                  Create Task
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Create a new task</DialogTitle>
                </DialogHeader>
                <CreateTaskForm users={users} onCreate={handleCreateTask} />
              </DialogContent>
            </Dialog>

            <Button
              variant="outline"
              size="sm"
              onClick={handleSmartSchedule}
              disabled={isScheduling}
            >
              <Wand2 className="h-4 w-4 mr-2" />
              {isScheduling ? "Analyzing..." : "Smart Schedule"}
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Bell className="h-4 w-4" />
            </Button>
            <Avatar className="h-8 w-8">
              <AvatarImage src={users[2].avatar} alt={users[2].name} />
              <AvatarFallback>{users[2].name.charAt(0)}</AvatarFallback>
            </Avatar>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Project Progress</CardTitle>
              <CardDescription>
                You've completed {completedCount} out of {tasks.length} tasks.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Progress value={progress} className="h-2" />
            </CardContent>
          </Card>

          <Tabs defaultValue="board">
            <div className="flex items-center justify-between mb-4">
              <TabsList>
                <TabsTrigger value="board" className="gap-2">
                  <LayoutGrid className="h-4 w-4" /> Board
                </TabsTrigger>
                <TabsTrigger value="list" className="gap-2">
                  <List className="h-4 w-4" /> List
                </TabsTrigger>
                 <TabsTrigger value="timeline" className="gap-2">
                  <GanttChartSquare className="h-4 w-4" /> Timeline
                </TabsTrigger>
              </TabsList>
              <div className="flex items-center gap-2">
                <Select defaultValue="priority">
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="priority">Priority</SelectItem>
                    <SelectItem value="dueDate">Due Date</SelectItem>
                    <SelectItem value="status">Status</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <TabsContent value="board">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {tasksByStatus.map(({ title, tasks: statusTasks }) => (
                  <div key={title}>
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      {title}
                      <Badge variant="secondary">{statusTasks.length}</Badge>
                    </h2>
                    <div className="space-y-4">
                      {statusTasks.map((task) => (
                        <TaskCard key={task.id} task={task} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="list">
                <Card>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Task</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Priority</TableHead>
                                <TableHead>Due Date</TableHead>
                                <TableHead>Assignee</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tasks.map(task => (
                                <TableRow key={task.id}>
                                    <TableCell className="font-medium">{task.title}</TableCell>
                                    <TableCell><Badge variant="outline">{task.status}</Badge></TableCell>
                                    <TableCell className="capitalize">{task.priority}</TableCell>
                                    <TableCell>{format(parseISO(task.dueDate), 'MMM d, yyyy')}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-6 w-6">
                                                <AvatarImage src={task.assignee?.avatar} />
                                                <AvatarFallback>{task.assignee?.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <span className="text-sm">{task.assignee?.name}</span>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </Card>
            </TabsContent>
             <TabsContent value="timeline">
              <Card>
                <CardContent className="p-6">
                    <div className="relative pl-6">
                        <div className="absolute left-[30px] top-0 h-full w-0.5 bg-border -translate-x-1/2"></div>
                        {tasks.sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()).map((task, index) => (
                            <div key={task.id} className="relative mb-8 flex items-center gap-6">
                                <div className="z-10 flex h-8 w-14 items-center justify-center rounded-md bg-secondary text-secondary-foreground text-sm font-semibold">
                                    {format(parseISO(task.dueDate), 'MMM d')}
                                </div>
                                <div className="absolute left-[30px] top-1/2 h-0.5 w-6 bg-border -translate-x-1/2"></div>
                                <div className="flex-1">
                                    <p className="font-medium">{task.title}</p>
                                    <p className="text-sm text-muted-foreground">{task.assignee?.name}</p>
                                </div>
                                <Badge variant={task.status === "Completed" ? "default" : "secondary"}>{task.status}</Badge>
                            </div>
                        ))}
                    </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
        
        <Dialog open={isSchedulerDialogOpen} onOpenChange={setIsSchedulerDialogOpen}>
            <DialogContent className="max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Smart Scheduler Suggestions</DialogTitle>
                    <CardDescription>The AI has analyzed your tasks and suggests the following changes to optimize your schedule.</CardDescription>
                </DialogHeader>
                <div className="max-h-[60vh] overflow-y-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Task</TableHead>
                                <TableHead>Original Due Date</TableHead>
                                <TableHead>New Due Date</TableHead>
                                <TableHead>Reason</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {schedulerResult?.map(item => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.description}</TableCell>
                                    <TableCell>{format(parseISO(item.dueDate), 'MMM d, yyyy')}</TableCell>
                                    <TableCell className={item.dueDate !== item.newDueDate ? "text-accent font-semibold" : ""}>
                                        {format(parseISO(item.newDueDate), 'MMM d, yyyy')}
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">{item.reason}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button onClick={applyScheduledChanges}>Apply Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
