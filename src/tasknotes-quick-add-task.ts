import { showToast, Toast, LaunchProps, getPreferenceValues } from "@raycast/api";
import { getApiUrl, API_ENDPOINTS } from "./utils/api";

export default async function Command(props: LaunchProps) {
  const task = props.arguments?.task?.trim();

  if (!task) {
    await showToast({ style: Toast.Style.Failure, title: "Task required", message: "Please provide a task." });
    return;
  }

  await showToast({ style: Toast.Style.Animated, title: "Creating task..." });

  const preferences = getPreferenceValues<{ defaultLocale: string; port: string }>();
  const locale = preferences.defaultLocale || "en";
  const port = preferences.port || "8080";
  try {
    const res = await fetch(getApiUrl(port, API_ENDPOINTS.nlpCreate), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: task, locale }),
    });

    if (res.ok) {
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
    await showToast({ style: Toast.Style.Failure, title: "Network error", message: error?.message ?? String(error) });
  }
}
