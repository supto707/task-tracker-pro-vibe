"use client";

import type { Task, TaskStatus } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  MoreVertical,
  Calendar as CalendarIcon,
} from "lucide-react";
import { format, formatDistanceToNow, isPast, parseISO } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "../ui/checkbox";

interface TaskCardProps {
  task: Task;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: TaskStatus) => void;
}

const statusColors = {
  "To Do": "bg-gray-500/20 text-gray-400 border-gray-500/30",
  "In Progress": "bg-blue-500/20 text-blue-400 border-blue-500/30",
  Completed: "bg-green-500/20 text-green-400 border-green-500/30",
};

const priorityStyles = {
  high: "bg-red-500/20 text-red-400 border-red-500/30 capitalize",
  medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30 capitalize",
  low: "bg-green-500/20 text-green-400 border-green-500/30 capitalize",
};

export function TaskCard({ task, onEdit, onDelete, onStatusChange }: TaskCardProps) {
  const dueDate = parseISO(task.dueDate);
  const isOverdue = isPast(dueDate) && task.status !== "Completed";

  const canChangeTo = (newStatus: TaskStatus): boolean => {
    if (task.status === 'Completed') return false;
    if (task.status === 'In Progress' && newStatus === 'To Do') return false;
    return true;
  }

  return (
    <Card className="group transition-all hover:shadow-md hover:shadow-primary/20 hover:-translate-y-1">
      <CardHeader className="flex flex-row items-start justify-between p-4">
        <div className="flex items-start gap-3">
          <Checkbox 
            id={`task-${task.id}`} 
            className="mt-1"
            checked={task.status === 'Completed'}
            onCheckedChange={(checked) => onStatusChange(checked ? 'Completed' : 'In Progress')}
            disabled={task.status === 'Completed'}
          />
          <div className="space-y-1">
            <CardTitle className="text-base font-medium leading-none font-headline">
              {task.title}
            </CardTitle>
             <p className="text-sm text-muted-foreground">
                {task.description}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
            <AlertDialog>
                <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button className="rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2">
                    <MoreVertical className="h-4 w-4" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>
                    <DropdownMenuSub>
                    <DropdownMenuSubTrigger>Change Status</DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                        <DropdownMenuItem 
                        disabled={!canChangeTo('To Do')}
                        onClick={() => onStatusChange('To Do')}>
                            To Do
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                        disabled={!canChangeTo('In Progress')}
                        onClick={() => onStatusChange('In Progress')}>
                            In Progress
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                        disabled={!canChangeTo('Completed')}
                        onClick={() => onStatusChange('Completed')}>
                            Completed
                        </DropdownMenuItem>
                    </DropdownMenuSubContent>
                    </DropdownMenuSub>
                    <DropdownMenuSeparator />
                    <AlertDialogTrigger asChild>
                    <DropdownMenuItem className="text-destructive">
                        Delete
                    </DropdownMenuItem>
                    </AlertDialogTrigger>
                </DropdownMenuContent>
                </DropdownMenu>
                <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete this task
                    from our servers.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={onDelete}>Continue</AlertDialogAction>
                </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Badge
              className={cn(
                "rounded-md border text-xs font-normal",
                statusColors[task.status]
              )}
            >
              {task.status}
            </Badge>
            <div className="flex items-center gap-1">
              <CalendarIcon className="h-3.5 w-3.5" />
              <span
                className={cn(
                  isOverdue ? "text-red-400 font-medium" : ""
                )}
              >
                {format(dueDate, "MMM d")}
                {isOverdue && ` (${formatDistanceToNow(dueDate)} ago)`}
              </span>
            </div>
          </div>
          <Badge className={cn("rounded-md border text-xs font-normal", priorityStyles[task.priority])}>
            {task.priority}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
