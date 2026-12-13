from typing import Annotated

from fastapi import APIRouter, Depends, File, Query, UploadFile, status

from app.api.deps import CurrentUser, get_media_service
from app.schemas.media import (
    PresignGetResponse,
    PresignUploadRequest,
    PresignUploadResponse,
    UploadImageResponse,
)
from app.services.media_service import MediaService

router = APIRouter(prefix="/api/media", tags=["media"])


@router.post("/upload", response_model=UploadImageResponse, status_code=status.HTTP_201_CREATED)
async def upload_listing_image(
    current_user: CurrentUser,
    media_service: Annotated[MediaService, Depends(get_media_service)],
    file: Annotated[UploadFile, File(...)],
) -> UploadImageResponse:
    object_key, storage_ref, url, expires_in = media_service.upload_image(
        owner=current_user,
        filename=file.filename or "image.jpg",
        content_type=file.content_type or "application/octet-stream",
        data=await file.read(),
    )
    return UploadImageResponse(
        object_key=object_key,
        storage_ref=storage_ref,
        url=url,
        expires_in=expires_in,
    )


@router.post("/presign-upload", response_model=PresignUploadResponse)
def presign_upload(
    payload: PresignUploadRequest,
    current_user: CurrentUser,
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> PresignUploadResponse:
    object_key, storage_ref, upload_url, view_url, expires_in = (
        media_service.create_presigned_upload(
            owner=current_user,
            filename=payload.filename,
            content_type=payload.content_type,
        )
    )
    return PresignUploadResponse(
        object_key=object_key,
        storage_ref=storage_ref,
        upload_url=upload_url,
        view_url=view_url,
        expires_in=expires_in,
    )


@router.get("/presign-get", response_model=PresignGetResponse)
def presign_get(
    key: Annotated[str, Query(min_length=1, max_length=500)],
    current_user: CurrentUser,
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> PresignGetResponse:
    object_key, url, expires_in = media_service.create_presigned_get(key, actor=current_user)
    return PresignGetResponse(object_key=object_key, url=url, expires_in=expires_in)
