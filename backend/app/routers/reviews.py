from typing import Annotated

from fastapi import APIRouter, Depends, Path, Response, status

from app.api.deps import CurrentUser, get_review_service
from app.schemas.review import ReviewCreate, ReviewResponse, ReviewUpdate
from app.services.review_service import ReviewService

router = APIRouter(tags=["reviews"])


@router.get("/api/listings/{listing_id}/reviews", response_model=list[ReviewResponse])
def list_listing_reviews(
    listing_id: Annotated[int, Path(ge=1)],
    review_service: Annotated[ReviewService, Depends(get_review_service)],
) -> list[ReviewResponse]:
    reviews = review_service.list_listing_reviews(listing_id)
    return [ReviewResponse.model_validate(r) for r in reviews]


@router.post(
    "/api/listings/{listing_id}/reviews",
    response_model=ReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_review(
    listing_id: Annotated[int, Path(ge=1)],
    payload: ReviewCreate,
    current_user: CurrentUser,
    review_service: Annotated[ReviewService, Depends(get_review_service)],
) -> ReviewResponse:
    review = review_service.create_review(listing_id, payload, author=current_user)
    return ReviewResponse.model_validate(review)


@router.put("/api/reviews/{review_id}", response_model=ReviewResponse)
def update_review(
    review_id: Annotated[int, Path(ge=1)],
    payload: ReviewUpdate,
    current_user: CurrentUser,
    review_service: Annotated[ReviewService, Depends(get_review_service)],
) -> ReviewResponse:
    review = review_service.update_review(review_id, payload, actor=current_user)
    return ReviewResponse.model_validate(review)


@router.delete("/api/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: Annotated[int, Path(ge=1)],
    current_user: CurrentUser,
    review_service: Annotated[ReviewService, Depends(get_review_service)],
) -> Response:
    review_service.delete_review(review_id, actor=current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
