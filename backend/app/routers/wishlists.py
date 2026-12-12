from typing import Annotated

from fastapi import APIRouter, Depends, Path, Response, status

from app.api.deps import CurrentUser, get_media_service, get_wishlist_service
from app.schemas.listing import ListingSummary
from app.schemas.wishlist import WishlistItemResponse
from app.services.media_service import MediaService
from app.services.wishlist_service import WishlistService

router = APIRouter(prefix="/api/wishlists", tags=["wishlists"])


@router.get("", response_model=list[ListingSummary])
def list_my_wishlist(
    current_user: CurrentUser,
    wishlist_service: Annotated[WishlistService, Depends(get_wishlist_service)],
    media_service: Annotated[MediaService, Depends(get_media_service)],
) -> list[ListingSummary]:
    listings = wishlist_service.list_saved_listings(current_user)
    signed: list[ListingSummary] = []
    for item in listings:
        summary = ListingSummary.model_validate(item)
        signed.append(
            summary.model_copy(
                update={"image_url": media_service.resolve_image_url(summary.image_url)}
            )
        )
    return signed


@router.get("/ids", response_model=list[int])
def list_my_wishlist_ids(
    current_user: CurrentUser,
    wishlist_service: Annotated[WishlistService, Depends(get_wishlist_service)],
) -> list[int]:
    return wishlist_service.list_saved_ids(current_user)


@router.post(
    "/{listing_id}", response_model=WishlistItemResponse, status_code=status.HTTP_201_CREATED
)
def add_to_wishlist(
    listing_id: Annotated[int, Path(ge=1)],
    current_user: CurrentUser,
    wishlist_service: Annotated[WishlistService, Depends(get_wishlist_service)],
) -> WishlistItemResponse:
    item = wishlist_service.add_listing(listing_id, current_user)
    return WishlistItemResponse.model_validate(item)


@router.delete("/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_wishlist(
    listing_id: Annotated[int, Path(ge=1)],
    current_user: CurrentUser,
    wishlist_service: Annotated[WishlistService, Depends(get_wishlist_service)],
) -> Response:
    wishlist_service.remove_listing(listing_id, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
