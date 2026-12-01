"""
Contract-level tests for the /api/slides endpoints
"""

import json
import re

import pytest
from httpx import AsyncClient

from tests.helpers import (
    MISSING_ID,
    PDF_BYTES,
    PNG_BYTES,
    assert_content_shape,
    assert_error,
    upload_parts,
)

DECK = json.dumps({"template": "bullets", "text": ["one"]})
IMAGE_NAME = re.compile(r"^[0-9a-f]{32}\.png$")


def _slide(module_id: int, position: int = 1, title: str = "Intro", data: str = "deck") -> dict:
    return {
        "module_id": module_id,
        "title": title,
        "position": position,
        "slide_data": data,
    }


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("method", "path", "json_body"),
    [
        ("POST", "/api/slides", _slide(1)),
        ("PATCH", "/api/slides/1", {"slide_data": "updated"}),
    ],
)
async def test_slide_routes_require_auth(client, method, path, json_body):
    """Slide routes reject a missing session."""
    response = await client.request(method, path, json=json_body)
    assert_error(response, 401, "Not authenticated")


@pytest.mark.asyncio
async def test_slide_image_routes_require_auth(client: AsyncClient):
    """Slide image routes reject a missing session."""
    uploaded = await client.post(
        "/api/slides/1/image",
        files={"file": ("photo.png", PNG_BYTES, "image/png")},
    )
    assert_error(uploaded, 401, "Not authenticated")
    downloaded = await client.get("/api/slides/1/image")
    assert_error(downloaded, 401, "Not authenticated")


# POST /api/slides


@pytest.mark.asyncio
async def test_create_slide(client: AsyncClient, world, educator_cookies):
    """POST /api/slides creates a slide and strips the title."""
    response = await client.post(
        "/api/slides",
        json=_slide(world.module_id, title="  Intro  ", data=""),
        cookies=educator_cookies,
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert_content_shape(body)
    assert body["type"] == "slide"
    assert body["title"] == "Intro"
    assert body["slide_data"] == ""
    assert body["module_id"] == world.module_id
    assert body["position"] == 1


@pytest.mark.asyncio
async def test_create_slide_duplicate_position(client: AsyncClient, world, admin_cookies):
    """POST /api/slides rejects a position another content item already uses."""
    first = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=admin_cookies
    )
    assert first.status_code == 201, first.text
    response = await client.post(
        "/api/slides", json=_slide(world.module_id, title="Clash"), cookies=admin_cookies
    )
    assert_error(response, 409, "A content item with this position already exists")


@pytest.mark.asyncio
async def test_create_slide_unknown_module(client: AsyncClient, admin_cookies):
    """POST /api/slides returns 404 when the module does not exist."""
    response = await client.post(
        "/api/slides", json=_slide(MISSING_ID), cookies=admin_cookies
    )
    assert_error(response, 404, "Module not found")


@pytest.mark.asyncio
async def test_create_slide_forbidden_for_student(
    client: AsyncClient, world, student_cookies
):
    """POST /api/slides rejects a student."""
    response = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=student_cookies
    )
    assert_error(response, 403, "You cannot edit this course")


@pytest.mark.asyncio
async def test_create_slide_forbidden_without_grant(
    client: AsyncClient, world, other_educator_cookies
):
    """POST /api/slides rejects an educator who has no edit grant."""
    response = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=other_educator_cookies
    )
    assert_error(response, 403, "You cannot edit this course")


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "payload",
    [
        {"title": "   ", "position": 1, "slide_data": "deck"},
        {"title": "Zero", "position": 0, "slide_data": "deck"},
        {"title": "Missing data", "position": 1},
    ],
)
async def test_create_slide_rejects_invalid_body(
    client: AsyncClient, world, admin_cookies, payload
):
    """POST /api/slides rejects a blank title, a bad position, and a missing deck."""
    response = await client.post(
        "/api/slides",
        json={"module_id": world.module_id, **payload},
        cookies=admin_cookies,
    )
    assert response.status_code == 422, response.text


# PATCH /api/slides/{content_id}


@pytest.mark.asyncio
async def test_update_slide(client: AsyncClient, world, educator_cookies):
    """PATCH /api/slides/{id} replaces the slide deck."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=educator_cookies
    )
    response = await client.patch(
        f"/api/slides/{created.json()['id']}",
        json={"slide_data": "revised"},
        cookies=educator_cookies,
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert_content_shape(body)
    assert body["slide_data"] == "revised"
    assert body["title"] == "Intro"


@pytest.mark.asyncio
async def test_update_slide_not_found_for_file(
    client: AsyncClient, world, admin_cookies
):
    """PATCH /api/slides/{id} returns 404 when the content item is not a slide."""
    uploaded = await client.post(
        "/api/files", cookies=admin_cookies, **upload_parts(world.module_id)
    )
    assert uploaded.status_code == 201, uploaded.text
    response = await client.patch(
        f"/api/slides/{uploaded.json()['id']}",
        json={"slide_data": "revised"},
        cookies=admin_cookies,
    )
    assert_error(response, 404, "Slide not found")


@pytest.mark.asyncio
async def test_update_slide_missing_content(client: AsyncClient, admin_cookies):
    """PATCH /api/slides/{id} returns 404 when the content item does not exist."""
    response = await client.patch(
        f"/api/slides/{MISSING_ID}",
        json={"slide_data": "revised"},
        cookies=admin_cookies,
    )
    assert_error(response, 404, "Content not found")


@pytest.mark.asyncio
async def test_update_slide_forbidden_for_student(
    client: AsyncClient, world, admin_cookies, student_cookies
):
    """PATCH /api/slides/{id} rejects a student."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=admin_cookies
    )
    response = await client.patch(
        f"/api/slides/{created.json()['id']}",
        json={"slide_data": "revised"},
        cookies=student_cookies,
    )
    assert_error(response, 403, "You cannot edit this course")


@pytest.mark.asyncio
async def test_update_slide_requires_slide_data(
    client: AsyncClient, world, admin_cookies
):
    """PATCH /api/slides/{id} rejects a body without slide_data."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=admin_cookies
    )
    response = await client.patch(
        f"/api/slides/{created.json()['id']}", json={}, cookies=admin_cookies
    )
    assert response.status_code == 422, response.text


def _image(
    content: bytes = PNG_BYTES,
    content_type: str = "image/png",
    filename: str = "photo.png",
) -> dict:
    return {"files": {"file": (filename, content, content_type)}}


# POST /api/slides/{content_id}/image


@pytest.mark.asyncio
async def test_upload_and_download_slide_image(
    client: AsyncClient, world, educator_cookies, student_cookies, tmp_path
):
    """POST stores a png on the slide, and an enrolled student can download it."""
    created = await client.post(
        "/api/slides",
        json=_slide(world.module_id, data=DECK),
        cookies=educator_cookies,
    )
    assert created.status_code == 201, created.text
    content_id = created.json()["id"]
    response = await client.post(
        f"/api/slides/{content_id}/image",
        cookies=educator_cookies,
        **_image(),
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert_content_shape(body)
    parsed = json.loads(body["slide_data"])
    assert parsed["template"] == "bullets"
    assert parsed["text"] == ["one"]
    assert IMAGE_NAME.fullmatch(parsed["primary_image"])
    assert {path.name for path in tmp_path.iterdir()} == {parsed["primary_image"]}

    downloaded = await client.get(
        f"/api/slides/{content_id}/image", cookies=student_cookies
    )
    assert downloaded.status_code == 200, downloaded.text
    assert downloaded.content == PNG_BYTES
    assert downloaded.headers["content-type"].startswith("image/png")
    assert parsed["primary_image"] in downloaded.headers.get("content-disposition", "")


@pytest.mark.asyncio
async def test_replace_slide_image(
    client: AsyncClient, world, admin_cookies, tmp_path
):
    """POST /api/slides/{id}/image replaces the stored file and keeps the deck text."""
    created = await client.post(
        "/api/slides",
        json=_slide(world.module_id, data=DECK),
        cookies=admin_cookies,
    )
    content_id = created.json()["id"]
    first = await client.post(
        f"/api/slides/{content_id}/image", cookies=admin_cookies, **_image()
    )
    assert first.status_code == 200, first.text
    original = json.loads(first.json()["slide_data"])["primary_image"]

    second = await client.post(
        f"/api/slides/{content_id}/image",
        cookies=admin_cookies,
        **_image(b"\x89PNG\r\n\x1a\nnext"),
    )
    assert second.status_code == 200, second.text
    parsed = json.loads(second.json()["slide_data"])
    assert parsed["template"] == "bullets"
    assert parsed["text"] == ["one"]
    assert parsed["primary_image"] != original
    assert IMAGE_NAME.fullmatch(parsed["primary_image"])
    assert {path.name for path in tmp_path.iterdir()} == {parsed["primary_image"]}


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("content", "content_type", "filename"),
    [
        (PDF_BYTES, "application/pdf", "notes.pdf"),
        (b"hello", "text/plain", "notes.txt"),
    ],
)
async def test_upload_slide_image_rejects_disallowed_type(
    client: AsyncClient,
    world,
    admin_cookies,
    tmp_path,
    content,
    content_type,
    filename,
):
    """POST /api/slides/{id}/image rejects a file that is not a jpeg, png, gif, or webp."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=admin_cookies
    )
    response = await client.post(
        f"/api/slides/{created.json()['id']}/image",
        cookies=admin_cookies,
        **_image(content, content_type, filename),
    )
    assert_error(response, 422, "File must be a jpeg, png, gif, or webp image")
    assert list(tmp_path.iterdir()) == []


@pytest.mark.asyncio
async def test_upload_slide_image_rejects_empty(
    client: AsyncClient, world, admin_cookies, tmp_path
):
    """POST /api/slides/{id}/image rejects an empty image."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=admin_cookies
    )
    response = await client.post(
        f"/api/slides/{created.json()['id']}/image",
        cookies=admin_cookies,
        **_image(b""),
    )
    assert_error(response, 422, "File is empty")
    assert list(tmp_path.iterdir()) == []


@pytest.mark.asyncio
async def test_upload_slide_image_forbidden_for_student(
    client: AsyncClient, world, admin_cookies, student_cookies, tmp_path
):
    """POST /api/slides/{id}/image rejects a student and writes nothing."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=admin_cookies
    )
    response = await client.post(
        f"/api/slides/{created.json()['id']}/image",
        cookies=student_cookies,
        **_image(),
    )
    assert_error(response, 403, "You cannot edit this course")
    assert list(tmp_path.iterdir()) == []


@pytest.mark.asyncio
async def test_upload_slide_image_forbidden_without_grant(
    client: AsyncClient, world, admin_cookies, other_educator_cookies, tmp_path
):
    """POST /api/slides/{id}/image rejects an educator who has no edit grant."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=admin_cookies
    )
    response = await client.post(
        f"/api/slides/{created.json()['id']}/image",
        cookies=other_educator_cookies,
        **_image(),
    )
    assert_error(response, 403, "You cannot edit this course")
    assert list(tmp_path.iterdir()) == []


@pytest.mark.asyncio
async def test_upload_slide_image_not_found_for_file(
    client: AsyncClient, world, admin_cookies, tmp_path
):
    """POST /api/slides/{id}/image returns 404 when the content item is not a slide."""
    uploaded = await client.post(
        "/api/files", cookies=admin_cookies, **upload_parts(world.module_id)
    )
    assert uploaded.status_code == 201, uploaded.text
    kept = {path.name for path in tmp_path.iterdir()}
    response = await client.post(
        f"/api/slides/{uploaded.json()['id']}/image",
        cookies=admin_cookies,
        **_image(),
    )
    assert_error(response, 404, "Slide not found")
    assert {path.name for path in tmp_path.iterdir()} == kept


@pytest.mark.asyncio
async def test_upload_slide_image_missing_content(
    client: AsyncClient, admin_cookies, tmp_path
):
    """POST /api/slides/{id}/image returns 404 when the content item does not exist."""
    response = await client.post(
        f"/api/slides/{MISSING_ID}/image", cookies=admin_cookies, **_image()
    )
    assert_error(response, 404, "Content not found")
    assert list(tmp_path.iterdir()) == []


# GET /api/slides/{content_id}/image


@pytest.mark.asyncio
async def test_download_slide_image_missing_image(
    client: AsyncClient, world, admin_cookies
):
    """GET /api/slides/{id}/image returns 404 when the slide has no image."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id), cookies=admin_cookies
    )
    response = await client.get(
        f"/api/slides/{created.json()['id']}/image", cookies=admin_cookies
    )
    assert_error(response, 404, "Image not found")


@pytest.mark.asyncio
async def test_download_slide_image_missing_content(client: AsyncClient, admin_cookies):
    """GET /api/slides/{id}/image returns 404 when the content item does not exist."""
    response = await client.get(f"/api/slides/{MISSING_ID}/image", cookies=admin_cookies)
    assert_error(response, 404, "Content not found")


@pytest.mark.asyncio
async def test_download_slide_image_not_found_for_file(
    client: AsyncClient, world, admin_cookies
):
    """GET /api/slides/{id}/image returns 404 when the content item is not a slide."""
    uploaded = await client.post(
        "/api/files", cookies=admin_cookies, **upload_parts(world.module_id)
    )
    response = await client.get(
        f"/api/slides/{uploaded.json()['id']}/image", cookies=admin_cookies
    )
    assert_error(response, 404, "Slide not found")


@pytest.mark.asyncio
async def test_download_slide_image_forbidden(
    client: AsyncClient, world, admin_cookies, other_student_cookies, other_admin_cookies
):
    """GET /api/slides/{id}/image rejects callers who cannot view the course."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id, data=DECK), cookies=admin_cookies
    )
    content_id = created.json()["id"]
    uploaded = await client.post(
        f"/api/slides/{content_id}/image", cookies=admin_cookies, **_image()
    )
    assert uploaded.status_code == 200, uploaded.text
    for cookies in (other_student_cookies, other_admin_cookies):
        response = await client.get(f"/api/slides/{content_id}/image", cookies=cookies)
        assert_error(response, 403, "You cannot view this course")


@pytest.mark.asyncio
async def test_download_slide_image_rejects_unsafe_name(
    client: AsyncClient, world, admin_cookies
):
    """GET /api/slides/{id}/image does not serve a primary_image outside the upload directory."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id, data=DECK), cookies=admin_cookies
    )
    content_id = created.json()["id"]
    updated = await client.patch(
        f"/api/slides/{content_id}",
        json={
            "slide_data": json.dumps(
                {"template": "bullets", "text": ["one"], "primary_image": "../secret.png"}
            )
        },
        cookies=admin_cookies,
    )
    assert updated.status_code == 200, updated.text
    response = await client.get(f"/api/slides/{content_id}/image", cookies=admin_cookies)
    assert_error(response, 404, "Image not found")


@pytest.mark.asyncio
async def test_update_slide_removes_replaced_image(
    client: AsyncClient, world, admin_cookies, tmp_path
):
    """PATCH /api/slides/{id} deletes the stored image when primary_image is removed."""
    created = await client.post(
        "/api/slides", json=_slide(world.module_id, data=DECK), cookies=admin_cookies
    )
    content_id = created.json()["id"]
    uploaded = await client.post(
        f"/api/slides/{content_id}/image", cookies=admin_cookies, **_image()
    )
    assert uploaded.status_code == 200, uploaded.text
    parsed = json.loads(uploaded.json()["slide_data"])
    assert (tmp_path / parsed.pop("primary_image")).is_file()

    response = await client.patch(
        f"/api/slides/{content_id}",
        json={"slide_data": json.dumps(parsed)},
        cookies=admin_cookies,
    )
    assert response.status_code == 200, response.text
    assert json.loads(response.json()["slide_data"]) == parsed
    assert list(tmp_path.iterdir()) == []
