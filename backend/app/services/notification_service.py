from app.core.errors import ForbiddenError, NotFoundError
from app.models.notification import Notification
from app.models.user import User
from app.repositories.notification_repository import NotificationRepository


class NotificationService:
    """Use cases for creating, reading, and acknowledging user notifications."""

    def __init__(self, notification_repository: NotificationRepository) -> None:
        self._notifications = notification_repository

    def list_for_user(self, user: User) -> list[Notification]:
        return self._notifications.list_by_user(user.id)

    def get_unread_count(self, user: User) -> int:
        return self._notifications.count_unread(user.id)

    def mark_as_read(self, notification_id: int, actor: User) -> Notification:
        notification = self._notifications.get_by_id(notification_id)
        if notification is None:
            raise NotFoundError("Notification not found.", code="NOTIFICATION_NOT_FOUND")
        if notification.user_id != actor.id:
            raise ForbiddenError(
                "You can only manage your own notifications.",
                code="FORBIDDEN_NOTIFICATION_ACTION",
            )
        if not notification.is_read:
            notification.is_read = True
            return self._notifications.save(notification)
        return notification

    def mark_all_as_read(self, user: User) -> int:
        self._notifications.mark_all_read(user.id)
        return 0

    def notify(
        self,
        *,
        user_id: int,
        kind: str,
        title: str,
        message: str,
        link_url: str | None = None,
    ) -> Notification:
        notification = Notification(
            user_id=user_id,
            kind=kind,
            title=title,
            message=message,
            link_url=link_url,
            is_read=False,
        )
        return self._notifications.create(notification)
