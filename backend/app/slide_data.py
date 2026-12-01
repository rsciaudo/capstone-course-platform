import json
from pathlib import Path

from app.file_storage import image_file_path


def _slide_object(slide_data: str | None) -> dict:
    try:
        parsed = json.loads(slide_data or "")
    except json.JSONDecodeError:
        return {}
    if isinstance(parsed, dict):
        return parsed
    return {}


def primary_image_name(slide_data: str | None) -> str | None:
    name = _slide_object(slide_data).get("primary_image")
    if isinstance(name, str) and name:
        return name
    return None


def primary_image_path(slide_data: str | None) -> Path | None:
    return image_file_path(primary_image_name(slide_data))


def with_primary_image(slide_data: str | None, filename: str) -> str:
    parsed = _slide_object(slide_data)
    parsed["primary_image"] = filename
    return json.dumps(parsed)
