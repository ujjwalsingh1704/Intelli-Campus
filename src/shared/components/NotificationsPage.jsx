import { useEffect, useState } from "react";
import { PageHeader } from "./PageHeader";
import { Card } from "./Card";
import { Badge } from "./Badge";
import { notificationService } from "../services/campusService";
import { dummyNotifications } from "../../data/dummyData";

export function NotificationsPage({ title }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    notificationService
      .getAll()
      .then(({ data }) => setItems(data))
      .catch(() =>
        setItems(
          dummyNotifications.map((n) => ({
            _id: n.id,
            title: n.title,
            message: n.message,
            type: n.type,
            read: n.read,
            createdAt: n.time,
          })),
        ),
      );
  }, []);

  const handleMarkRead = async (notification) => {
    if (notification.read) return;
    try {
      await notificationService.markRead(notification._id);
      setItems((prev) =>
        prev.map((item) =>
          item._id === notification._id ? { ...item, read: true } : item,
        ),
      );
    } catch (err) {
      console.error("Failed to mark notification read:", err);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={title}
        description="Alerts, reminders, and campus announcements"
      />
      <ul className="space-y-2">
        {items.map((n) => (
          <li key={n._id}>
            <Card
              padding="md"
              className={!n.read ? "border-l-4 border-l-primary cursor-pointer" : ""}
              onClick={() => handleMarkRead(n)}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-ink">{n.title}</p>
                  <p className="text-sm text-muted">{n.message}</p>
                </div>
                <Badge variant={n.type === "alert" ? "danger" : "neutral"}>
                  {n.type}
                </Badge>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
