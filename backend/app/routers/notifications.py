from typing import Annotated

from fastapi import APIRouter, Depends, Path

from app.api.deps import CurrentUser, get_notification_service
from app.schemas.notification import NotificationResponse, UnreadCountResponse
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationResponse])
def list_notifications(
    current_user: CurrentUser,
    notification_service: Annotated[NotificationService, Depends(get_notification_service)],
) -> list[NotificationResponse]:
    items = notification_service.list_for_user(current_user)
    return [NotificationResponse.model_validate(item) for item in items]


@router.get("/unread-count", response_model=UnreadCountResponse)
def get_unread_count(
    current_user: CurrentUser,
    notification_service: Annotated[NotificationService, Depends(get_notification_service)],
) -> UnreadCountResponse:
    count = notification_service.get_unread_count(current_user)
    return UnreadCountResponse(unread_count=count)


@router.post("/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: Annotated[int, Path(ge=1)],
    current_user: CurrentUser,
    notification_service: Annotated[NotificationService, Depends(get_notification_service)],
) -> NotificationResponse:
    item = notification_service.mark_as_read(notification_id, actor=current_user)
    return NotificationResponse.model_validate(item)


@router.post("/read-all", response_model=UnreadCountResponse)
def mark_all_notifications_read(
    current_user: CurrentUser,
    notification_service: Annotated[NotificationService, Depends(get_notification_service)],
) -> UnreadCountResponse:
    count = notification_service.mark_all_as_read(current_user)
    return UnreadCountResponse(unread_count=count)
