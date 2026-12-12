from pydantic import BaseModel, Field


class PresignUploadRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=200)
    content_type: str = Field(min_length=3, max_length=100)


class PresignUploadResponse(BaseModel):
    object_key: str
    storage_ref: str
    upload_url: str
    view_url: str
    expires_in: int


class UploadImageResponse(BaseModel):
    object_key: str
    storage_ref: str
    url: str
    expires_in: int


class PresignGetResponse(BaseModel):
    object_key: str
    url: str
    expires_in: int
