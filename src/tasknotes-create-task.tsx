import {
  Form,
  ActionPanel,
  Action,
  showToast,
  Toast,
  getPreferenceValues,
  closeMainWindow,
  PopToRootType,
  Icon,
  Color,
} from "@raycast/api";
import { useForm, FormValidation } from "@raycast/utils";

type Values = {
  taskTitle: string;
  priority?: string;
  status?: string;
  due?: Date;
  scheduled?: Date;
  tags?: string;
  projects?: string;
  contexts?: string;
  details?: string;
  timeEstimate?: string; // captured from text field, parse to number
};

export default function Command() {
  const { handleSubmit } = useForm<Values>({
    async onSubmit(values) {
      const preferences = getPreferenceValues<{ port: string }>();
      const port = preferences.port || "8080";

      const title = values.taskTitle?.trim();
      if (!title) {
        await showToast({ style: Toast.Style.Failure, title: "Title required", message: "Please enter a title." });
        return;
      }
      if (title.length > 200) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Title too long",
          message: "Title must be 200 characters or fewer.",
        });
        return;
      }

      const formatDateOrDateTime = (d?: Date) => {
        if (!d) return undefined;
        // Use Raycast helper to determine if the picked date is a full-day event
        try {
          if (Form.DatePicker.isFullDay(d)) {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            return `${y}-${m}-${day}`;
          }
        } catch (e) {
          // If isFullDay is not available for some reason, fall back to checking midnight
          if (d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0) {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            return `${y}-${m}-${day}`;
          }
        }
        // Otherwise return full ISO datetime
        return d.toISOString();
      };

      const payload: any = {
        title,
      };

      if (values.priority) payload.priority = values.priority;
      if (values.status) payload.status = values.status;
      if (values.due) payload.due = formatDateOrDateTime(values.due as Date);
      if (values.scheduled) payload.scheduled = formatDateOrDateTime(values.scheduled as Date);
      if (values.tags) {
        const parsed = (values.tags as unknown as string)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (parsed.length) payload.tags = parsed;
      }
      if (values.projects) {
        const parsed = (values.projects as unknown as string)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (parsed.length) payload.projects = parsed;
      }
      if (values.contexts) {
        const parsed = (values.contexts as unknown as string)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (parsed.length) payload.contexts = parsed;
      }
      if (values.details) payload.details = values.details;
      if (values.timeEstimate) {
        const n = parseInt(values.timeEstimate as string, 10);
        if (!Number.isNaN(n)) payload.timeEstimate = n;
      }

      try {
        const res = await fetch(`http://localhost:${port}/api/tasks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          await closeMainWindow({ popToRootType: PopToRootType.Immediate });
          await showToast({ style: Toast.Style.Success, title: "Task created" });
        } else {
          const text = await res.text();
          await showToast({
            style: Toast.Style.Failure,
            title: "Failed to create task",
            message: `${res.status} ${res.statusText}${text ? ` - ${text}` : ""}`,
          });
        }
      } catch (error: any) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Network error",
          message: error?.message ?? String(error),
        });
      }
    },
    validation: {
      taskTitle: FormValidation.Required,
    },
  });

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Description text="Create a new Task." />
      <Form.TextField id="taskTitle" title="Title" placeholder="New task title" defaultValue="" />

      <Form.Dropdown id="priority" title="Priority" defaultValue="normal">
        <Form.Dropdown.Item value="high" title="High" icon={{ source: Icon.CircleFilled, tintColor: Color.Red }} />
        <Form.Dropdown.Item
          value="normal"
          title="Normal"
          icon={{ source: Icon.CircleFilled, tintColor: Color.Yellow }}
        />
        <Form.Dropdown.Item value="low" title="Low" icon={{ source: Icon.CircleFilled, tintColor: Color.Green }} />
        <Form.Dropdown.Item
          value="none"
          title="None"
          icon={{ source: Icon.CircleFilled, tintColor: Color.SecondaryText }}
        />
      </Form.Dropdown>

      <Form.Dropdown id="status" title="Status" defaultValue="open">
        <Form.Dropdown.Item value="none" title="None" icon={{ source: Icon.Circle, tintColor: Color.SecondaryText }} />
        <Form.Dropdown.Item value="open" title="Open" icon={{ source: Icon.Circle, tintColor: Color.PrimaryText }} />
        <Form.Dropdown.Item
          value="in-progress"
          title="In Progress"
          icon={{ source: Icon.CircleProgress, tintColor: Color.Blue }}
        />
        <Form.Dropdown.Item
          value="done"
          title="Done"
          icon={{ source: Icon.CircleProgress100, tintColor: Color.Green }}
        />
      </Form.Dropdown>

      <Form.DatePicker id="due" title="Due date and time" />
      <Form.DatePicker id="scheduled" title="Scheduled date and time" />

      <Form.TextField id="tags" title="Tags" placeholder="Comma-separated tags (e.g. email, urgent)" />

      <Form.TextField id="projects" title="Projects" placeholder="Comma-separated projects (e.g. [[Work Project]])" />

      <Form.TextField id="contexts" title="Contexts" placeholder="Comma-separated contexts (e.g. @computer)" />

      <Form.TextArea id="details" title="Details" placeholder="Additional task description" />

      <Form.TextField id="timeEstimate" title="Time estimate (minutes)" placeholder="60" />

      <Form.Separator />
    </Form>
  );
}
