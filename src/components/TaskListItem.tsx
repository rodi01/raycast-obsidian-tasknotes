import { List, Icon, Color } from "@raycast/api";
import { startCase } from "lodash";
import { Task } from "../models/types";
import { format, formatDistanceToNow } from "date-fns";
import { TaskActions } from "./TaskActions";

import { displayDueDate, isFullDay, isOverdue, isToday } from "../utils/dateUtils";
import { getPriorityIcon, getStatusIcon } from "../utils/helpers";

interface TaskListItemProps {
  task: Task;
  onTaskUpdated: () => void;
}

export function TaskListItem({ task, onTaskUpdated }: TaskListItemProps) {
  const isCompleted = task.status === "done";
  const keywords = [task.title];
  const accessories: List.Item.Accessory[] = [];
  const overdue = task.due ? isOverdue(task.due) : false;

  if ((task.priority && task.priority == "high") || task.priority == "low") {
    accessories.push({
      icon: getPriorityIcon(task.priority, true),
      tooltip: `Priority: ${task.priority === "high" ? "High" : "Low"}`,
    });

    keywords.push(task.priority);
  }

  if (task.due) {
    const { due } = task;
    accessories.push({
      icon: { source: Icon.Calendar, tintColor: !isCompleted && overdue ? Color.Red : undefined },
      text: {
        value: isFullDay(task.due) ? displayDueDate(task.due) : formatDistanceToNow(task.due, { addSuffix: true }),
        color: !isCompleted && overdue ? Color.Red : undefined,
      },
      tooltip: `Due date: ${
        isFullDay(task.due) ? displayDueDate(task.due) : format(task.due, "EEEE dd MMMM yyyy 'at' HH:mm")
      }`,
    });

    keywords.push(format(due, "dd"), format(due, "MMMM"));
  }

  return (
    <List.Item
      icon={getStatusIcon(task.status)}
      key={task.id}
      title={task.title}
      subtitle={task.tags.length > 0 ? task.tags.join(", ") : undefined}
      accessories={accessories}
      keywords={keywords}
      actions={<TaskActions task={task} onTaskUpdated={onTaskUpdated} />}
    />
  );
}
