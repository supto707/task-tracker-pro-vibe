'use client';

import React, { useState, useMemo, useEffect } from 'react';
import type { Task, Commitment, TaskStatus } from '@/lib/types';
import {
  AlertCircle,
  Bell,
  GanttChartSquare,
  LayoutGrid,
  List,
  LogOut,
  Moon,
  Plus,
  Sun,
  Wand2,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Logo } from '@/components/icons';
import { TaskCard } from './task-card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { rescheduleTasksBasedOnAnalysis } from '@/ai/flows/reschedule-tasks-based-on-analysis';
import type { RescheduleTasksBasedOnAnalysisOutput } from '@/ai/flows/reschedule-tasks-based-on-analysis';
import { format, isPast, parseISO } from 'date-fns';
import { CreateTaskForm } from './create-task-form';
import { EditTaskForm } from './edit-task-form';
import {
  useCollection,
  useFirebase,
  useMemoFirebase,
  useUser,
  addDocumentNonBlocking,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
  initiateSignOut,
} from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { useTheme } from 'next-themes';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Checkbox } from '../ui/checkbox';
import { useRouter } from 'next/navigation';


const statusOrder: TaskStatus[] = ['In Progress', 'To Do', 'Completed'];

export function DashboardPage() {
  const { firestore, auth } = useFirebase();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const { setTheme, theme } = useTheme();
  const router = useRouter();

  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const tasksCollection = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'users', user.uid, 'tasks');
  }, [firestore, user]);

  const { data: tasks, isLoading: areTasksLoading } =
    useCollection<Task>(tasksCollection);

  const [commitments] = useState<Commitment[]>([]);
  const [isScheduling, setIsScheduling] = useState(false);
  const [schedulerResult, setSchedulerResult] =
    useState<RescheduleTasksBasedOnAnalysisOutput['rescheduledTasks'] | null>(
      null
    );
  const [isSchedulerDialogOpen, setIsSchedulerDialogOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [showCompleted, setShowCompleted] = useState(true);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/auth');
    }
  }, [isUserLoading, user, router]);

  const handleCreateTask = (newTask: Omit<Task, 'id'>) => {
    if (!tasksCollection) return;

    addDocumentNonBlocking(tasksCollection, newTask);

    setIsCreateTaskOpen(false);
    toast({
      title: 'Task Created',
      description: `Task "${newTask.title}" has been successfully created.`,
    });
  };

  const handleEditTask = (updatedTask: Omit<Task, 'id'>) => {
    if (!user || !editingTask) return;
    const taskDocRef = doc(firestore, 'users', user.uid, 'tasks', editingTask.id);
    updateDocumentNonBlocking(taskDocRef, updatedTask);
    setEditingTask(null);
    toast({
        title: 'Task Updated',
        description: `Task "${updatedTask.title}" has been successfully updated.`,
    });
  };

  const handleDeleteTask = (taskId: string) => {
    if (!user) return;
    const taskDocRef = doc(firestore, 'users', user.uid, 'tasks', taskId);
    deleteDocumentNonBlocking(taskDocRef);
    toast({
        title: "Task Deleted",
        description: "The task has been successfully deleted.",
    });
  };

  const handleUpdateTaskStatus = (taskId: string, newStatus: TaskStatus) => {
    if(!user || !tasks) return;
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    const currentStatus = task.status;

    if (currentStatus === 'Completed' && newStatus !== 'Completed') {
        toast({
          variant: "destructive",
          title: "Invalid Status Change",
          description: "Completed tasks cannot be changed to any other status.",
        });
        return;
      }
  
      if (currentStatus === 'In Progress' && newStatus === 'To Do') {
        toast({
          variant: "destructive",
          title: "Invalid Status Change",
          description: "In-progress tasks cannot be moved back to 'To Do'.",
        });
        return;
      }

    const taskDocRef = doc(firestore, 'users', user.uid, 'tasks', taskId);
    updateDocumentNonBlocking(taskDocRef, { status: newStatus });
     toast({
        title: "Task Status Updated",
        description: `The task status has been changed to "${newStatus}".`,
    });
  };


  const handleSmartSchedule = async () => {
    if (!tasks) return;
    setIsScheduling(true);
    try {
      const result = await rescheduleTasksBasedOnAnalysis({ tasks, commitments });
      setSchedulerResult(result.rescheduledTasks);
      setIsSchedulerDialogOpen(true);
    } catch (error) {
      console.error('AI scheduling failed:', error);
      toast({
        variant: 'destructive',
        title: 'AI Scheduling Failed',
        description: 'Could not generate a new schedule. Please try again.',
      });
    } finally {
      setIsScheduling(false);
    }
  };

  const applyScheduledChanges = () => {
    if (!schedulerResult || !user) return;
    schedulerResult.forEach(item => {
      const taskDocRef = doc(firestore, 'users', user.uid, 'tasks', item.id);
      updateDocumentNonBlocking(taskDocRef, { dueDate: item.newDueDate });
    });
    setSchedulerResult(null);
    setIsSchedulerDialogOpen(false);
    toast({
        title: "Schedule Updated",
        description: "Your tasks have been successfully rescheduled.",
    });
  };

  const handleSignOut = async () => {
    if (!auth) return;
    initiateSignOut(auth);
    router.push('/auth');
    toast({
        title: "Signed Out",
        description: "You have been successfully signed out.",
    })
  }

  const { completedCount, progress, overdueTasks } = useMemo(() => {
    if (!tasks || !isClient) return { completedCount: 0, progress: 0, overdueTasks: [] };
    const completed = tasks.filter(t => t.status === 'Completed').length;
    const overdue = tasks.filter(t => t.status !== 'Completed' && isPast(parseISO(t.dueDate)));
    return {
      completedCount: completed,
      progress: tasks.length > 0 ? (completed / tasks.length) * 100 : 0,
      overdueTasks: overdue
    };
  }, [tasks, isClient]);

  const filteredTasks = useMemo(() => {
    if (!tasks) return [];
    if (showCompleted) return tasks;
    return tasks.filter(task => task.status !== 'Completed');
  }, [tasks, showCompleted]);

  const tasksByStatus = useMemo(() => {
    if (!filteredTasks) return [];
    return statusOrder.map(status => ({
      title: status,
      tasks: filteredTasks.filter(task => task.status === status),
    })).filter(group => showCompleted || group.title !== 'Completed');
  }, [filteredTasks, showCompleted]);

  const displayTasks = filteredTasks ?? [];

  if (isUserLoading || !user || !isClient) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }

  return (
    <TooltipProvider>
      <div className="flex min-h-screen w-full flex-col bg-background">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2 font-semibold">
            <Logo className="h-6 w-6 text-primary" />
            <h1 className="text-lg font-headline">Tubs Task Tracker</h1>
          </div>
          <div className="ml-auto flex items-center gap-4">
             <Tooltip>
                <TooltipTrigger asChild>
                    <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                        {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                    </button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Toggle Theme</p>
                </TooltipContent>
            </Tooltip>

            <Dialog open={isCreateTaskOpen} onOpenChange={setIsCreateTaskOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1" disabled={!user}>
                  <Plus className="h-4 w-4" />
                  Create Task
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Create a new task</DialogTitle>
                </DialogHeader>
                <CreateTaskForm onCreate={handleCreateTask} />
              </DialogContent>
            </Dialog>

            <Button
              variant="outline"
              size="sm"
              onClick={handleSmartSchedule}
              disabled={isScheduling || !tasks || tasks.length === 0}
            >
              <Wand2 className="h-4 w-4 mr-2" />
              {isScheduling ? 'Analyzing...' : 'Smart Schedule'}
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full" onClick={() => toast({ title: "No new notifications", description: "You're all caught up!"})}>
              <Bell className="h-4 w-4" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Avatar className="h-8 w-8 cursor-pointer">
                  <AvatarImage src={user?.photoURL || undefined} />
                  <AvatarFallback>{user.displayName?.[0].toUpperCase() || user.email?.[0].toUpperCase() || 'U'}</AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
            {overdueTasks.length > 0 && (
                <Alert variant="destructive" className="mb-6">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Overdue Tasks!</AlertTitle>
                    <AlertDescription>
                        You have {overdueTasks.length} task(s) past their due date. Consider rescheduling them.
                    </AlertDescription>
                </Alert>
            )}
          
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Welcome back, {user.displayName || 'User'}!</h2>
              <p className="text-muted-foreground">Here's your task dashboard for today.</p>
            </div>
          </div>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Project Progress</CardTitle>
              <CardDescription>
                You've completed {completedCount} out of {tasks?.length || 0}{' '}
                tasks.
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
              <div className="flex items-center gap-4">
                <div className="flex items-center space-x-2">
                    <Switch id="show-completed" checked={showCompleted} onCheckedChange={setShowCompleted}/>
                    <Label htmlFor="show-completed">Show Completed</Label>
                </div>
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
                {isUserLoading || areTasksLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="space-y-4">
                      <div className="h-8 w-24 bg-muted rounded-md animate-pulse"></div>
                      <div className="h-32 bg-muted rounded-md animate-pulse"></div>
                      <div className="h-32 bg-muted rounded-md animate-pulse"></div>
                    </div>
                  ))
                ) : (
                  tasksByStatus.map(({ title, tasks: statusTasks }) => (
                    <div key={title}>
                      <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        {title}
                        <Badge variant="secondary">{statusTasks.length}</Badge>
                      </h2>
                      <div className="space-y-4">
                        {statusTasks.length > 0 ? (
                          statusTasks.map(task => (
                            <TaskCard
                              key={task.id}
                              task={task}
                              onEdit={() => setEditingTask(task)}
                              onDelete={() => handleDeleteTask(task.id)}
                              onStatusChange={(status) => handleUpdateTaskStatus(task.id, status)}
                            />
                          ))
                        ) : (
                          <Card className="flex items-center justify-center h-32 border-dashed">
                            <p className="text-sm text-muted-foreground">
                              No tasks
                            </p>
                          </Card>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>

            <TabsContent value="list">
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className='w-[40px]'></TableHead>
                      <TableHead>Task</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Due Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isUserLoading || areTasksLoading ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="h-24 text-center"
                        >
                          Loading tasks...
                        </TableCell>
                      </TableRow>
                    ) : displayTasks.length > 0 ? (
                      displayTasks.map(task => (
                        <TableRow key={task.id}>
                           <TableCell>
                            <Checkbox 
                                checked={task.status === 'Completed'}
                                onCheckedChange={(checked) => handleUpdateTaskStatus(task.id, checked ? 'Completed' : 'In Progress')}
                                disabled={task.status === 'Completed'}
                            />
                          </TableCell>
                          <TableCell className="font-medium">
                            {task.title}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{task.status}</Badge>
                          </TableCell>
                          <TableCell className="capitalize">
                            {task.priority}
                          </TableCell>
                          <TableCell>
                            {format(parseISO(task.dueDate), 'MMM d, yyyy')}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="h-24 text-center"
                        >
                          No tasks created yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>
            <TabsContent value="timeline">
              <Card>
                <CardContent className="p-6">
                  {isUserLoading || areTasksLoading ? (
                    <p>Loading timeline...</p>
                  ) : displayTasks.length > 0 ? (
                    <div className="relative pl-6">
                      <div className="absolute left-[30px] top-0 h-full w-0.5 bg-border -translate-x-1/2"></div>
                      {displayTasks
                        .sort(
                          (a, b) =>
                            new Date(a.dueDate).getTime() -
                            new Date(b.dueDate).getTime()
                        )
                        .map(task => (
                          <div
                            key={task.id}
                            className="relative mb-8 flex items-center gap-6"
                          >
                            <div className="z-10 flex h-8 w-14 items-center justify-center rounded-md bg-secondary text-secondary-foreground text-sm font-semibold">
                              {format(parseISO(task.dueDate), 'MMM d')}
                            </div>
                            <div className="absolute left-[30px] top-1/2 h-0.5 w-6 bg-border -translate-x-1/2"></div>
                            <div className="flex-1">
                              <p className="font-medium">{task.title}</p>
                            </div>
                            <Badge
                              variant={
                                task.status === 'Completed'
                                  ? 'default'
                                  : 'secondary'
                              }
                            >
                              {task.status}
                            </Badge>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground py-8">
                      No tasks on the timeline.
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>

        <Dialog
          open={isSchedulerDialogOpen}
          onOpenChange={setIsSchedulerDialogOpen}
        >
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Smart Scheduler Suggestions</DialogTitle>
              <CardDescription>
                The AI has analyzed your tasks and suggests the following
                changes to optimize your schedule.
              </CardDescription>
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
                      <TableCell className="font-medium">
                        {item.description}
                      </TableCell>
                      <TableCell>
                        {format(parseISO(item.dueDate), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell
                        className={
                          item.dueDate !== item.newDueDate
                            ? 'text-accent font-semibold'
                            : ''
                        }
                      >
                        {format(parseISO(item.newDueDate), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {item.reason}
                      </TableCell>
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
        <Dialog open={!!editingTask} onOpenChange={(isOpen) => !isOpen && setEditingTask(null)}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit Task</DialogTitle>
                </DialogHeader>
                {editingTask && <EditTaskForm task={editingTask} onUpdate={handleEditTask} />}
            </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
