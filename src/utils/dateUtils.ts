import { UTCDate } from '@date-fns/utc';
import { addDays, format, isThisYear, isBefore, formatISO, isSameDay } from "date-fns";

export function isFullDay(date?: string) {
    if (!date) { return undefined;}
  return /^\d{4}-\d{2}-\d{2}$/.test(date);
}

export function getDateString(date: string) {
  return isFullDay(date) ? date : formatISO(date, { representation: "date" });
}

export function getTodayInLocalTime() {
  return formatISO(new Date(), { representation: "date" });
}

export function isOverdue(date?: string) {
    if (!date) { return undefined;}
    return isBefore(date, isFullDay(date) ? getTodayInLocalTime() : new Date());
}

export function isToday(date?: string) {
    if (!date) { return undefined;}
  return isSameDay(date, isFullDay(date) ? getTodayInLocalTime() : new Date());
}

export function isTomorrow(date: string) {
  const today = isFullDay(date) ? getTodayInLocalTime() : new Date();
  console.log("Today:", today);
  
  return isSameDay(date, addDays(today, 1));
}

export function displayDueDate(date?: string) {
  if (!date) {
    return undefined;
  }

  if (isToday(date)) {
    return "Today";
  }

  if (isTomorrow(date)) {
    return "Tomorrow";
  }

  const today = getTodayInLocalTime();
  const nextWeek = addDays(today, 7);

  if (isBefore(date, nextWeek)) {
    return format(new UTCDate(date), "eeee");
  }

  if (isThisYear(date)) {
    return format(new UTCDate(date), "dd MMMM");
  }

  return format(new UTCDate(date), "dd MMMM yyy");
}
