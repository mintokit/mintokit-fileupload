"""
<file-upload> 서버 예제 (FastAPI).

    pip install -r requirements.txt
    uvicorn main:app --reload

파일 정보는 메모리(FILES)에 둡니다. 실제로는 DB 테이블로 바꾸세요.
권한 확인(이 사용자가 이 그룹의 파일을 볼 수 있는지)은 check_access() 자리에 넣으세요.
"""
import json
import os
import shutil
import tempfile
import uuid
import zipfile
from pathlib import Path, PurePath
from urllib.parse import quote

from fastapi import Body, FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, Response, StreamingResponse

# ---- 설정 ----
# 우선순위: 환경변수 > config.json > 기본값
#   config.json  { "uploadDir": "/data/uploads", "blockedExt": "exe,bat,sh" }
#   환경변수      UPLOAD_DIR=/data/uploads  BLOCKED_EXT=exe,bat,sh   (CONFIG_FILE 로 설정 파일 경로 변경)
DEFAULTS = {
    "uploadDir": "./uploads",
    "blockedExt": "exe,bat,cmd,com,msi,sh,ps1,vbs,js,jar,jsp,jspx,php,asp,aspx,html,htm,svg",
}
_config_path = Path(os.environ.get("CONFIG_FILE", Path(__file__).with_name("config.json")))
CONFIG = {**DEFAULTS, **(json.loads(_config_path.read_text(encoding="utf-8")) if _config_path.exists() else {})}


def setting(key: str, env: str):
    return os.environ.get(env) or CONFIG[key]


def parse_ext(value) -> set[str]:
    """ "exe, .BAT" 또는 ["exe", ".bat"] → {"exe", "bat"} """
    items = value.split(",") if isinstance(value, str) else value
    return {e.strip().lstrip(".").lower() for e in items if e.strip()}


UPLOAD_DIR = Path(setting("uploadDir", "UPLOAD_DIR")).resolve()  # 웹 루트 밖
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
BLOCKED_EXT = parse_ext(setting("blockedExt", "BLOCKED_EXT"))
MAX_SIZE = 20 * 1024 * 1024

FILES: dict[str, dict] = {}  # TODO: DB

app = FastAPI()


def to_json(f: dict) -> dict:
    return {
        "id": f["id"], "groupId": f["groupId"], "name": f["name"], "size": f["size"],
        "category": f["category"], "description": f["description"], "sortOrder": f["sortOrder"],
        "downloadUrl": f"/api/files/{f['id']}/download",
    }


def clip(value, limit: int) -> str:
    """None 은 빈 문자열로, 너무 길면 자름"""
    return (value or "").strip()[:limit]


def check_access(group_id: str) -> None:
    # TODO: 로그인 사용자가 이 group_id(게시글·문서)를 볼 수 있는지 확인하고, 아니면 403
    pass


def find(file_id: str) -> dict:
    f = FILES.get(file_id)
    if not f:
        raise HTTPException(404, "파일이 없습니다.")
    return f


def attachment(name: str) -> str:
    """한글 파일명: filename*=UTF-8''... (ASCII 대체 이름도 같이)"""
    fallback = name.encode("ascii", "ignore").decode() or "download"
    return f"attachment; filename=\"{fallback}\"; filename*=UTF-8''{quote(name)}"


def unique_name(name: str, used: set[str]) -> str:
    """ZIP 안에서 같은 이름이 겹치면 '이름 (2).pdf'"""
    stem, ext = os.path.splitext(name)
    candidate, n = name, 2
    while candidate in used:
        candidate, n = f"{stem} ({n}){ext}", n + 1
    used.add(candidate)
    return candidate


@app.post("/api/files")
async def upload(
    file: UploadFile = File(...),
    groupId: str | None = Form(None),
    category: str | None = Form(None),
    description: str | None = Form(None),
    sortOrder: int | None = Form(None),
):
    name = PurePath(file.filename or "file").name  # 경로가 섞여 와도 파일명만
    if PurePath(name).suffix.lower().lstrip(".") in BLOCKED_EXT:
        raise HTTPException(400, "업로드할 수 없는 파일 형식입니다.")

    gid = groupId or str(uuid.uuid4())
    # TODO: 기존 groupId면 현재 사용자가 그 그룹에 파일을 붙일 권한이 있는지 확인
    stored = str(uuid.uuid4())  # 디스크엔 사용자 파일명을 쓰지 않음
    dest = UPLOAD_DIR / stored
    size = 0
    with dest.open("wb") as out:
        while chunk := await file.read(1024 * 1024):
            size += len(chunk)
            if size > MAX_SIZE:
                out.close()
                dest.unlink(missing_ok=True)
                raise HTTPException(400, "파일 용량이 너무 큽니다.")
            out.write(chunk)
    if size == 0:
        dest.unlink(missing_ok=True)
        raise HTTPException(400, "빈 파일입니다.")

    f = {
        "id": str(uuid.uuid4()), "groupId": gid, "name": name, "size": size, "stored": stored,
        "category": clip(category, 50), "description": clip(description, 200),
        "sortOrder": sortOrder or 0,
    }
    FILES[f["id"]] = f
    return to_json(f)


@app.put("/api/files/order", status_code=204)
def save_order(body: dict = Body(...)):
    """순서 저장: { "ids": [13, 12, ...] } 순서대로 1, 2, 3 … (화면의 getOrder())"""
    for i, file_id in enumerate(body.get("ids", []), start=1):
        f = find(str(file_id))
        check_access(f["groupId"])
        f["sortOrder"] = i
    return Response(status_code=204)


@app.patch("/api/files/{file_id}")
def update_meta(file_id: str, body: dict = Body(...)):
    """문서종류·설명 수정 (화면의 getChangedMeta() 를 저장할 때)"""
    f = find(file_id)
    check_access(f["groupId"])
    if "category" in body:
        f["category"] = clip(body["category"], 50)
    if "description" in body:
        f["description"] = clip(body["description"], 200)
    return to_json(f)


@app.get("/api/files")
def list_files(groupId: str):
    """그룹의 파일 목록 → 화면에서 loadExisting() 에 그대로"""
    check_access(groupId)
    files = sorted((f for f in FILES.values() if f["groupId"] == groupId), key=lambda f: f["sortOrder"])
    return [to_json(f) for f in files]


# /zip 이 /{file_id}/download 보다 먼저 와도 경로 모양이 달라 겹치지 않음
@app.get("/api/files/zip")
def download_zip(ids: str = Query(...)):
    files = [find(i) for i in ids.split(",") if i]
    for f in files:
        check_access(f["groupId"])

    # 큰 파일도 메모리에 다 올리지 않도록 임시 파일에 만든 뒤 흘려보냄
    tmp = tempfile.TemporaryFile()
    used: set[str] = set()
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as z:
        for f in files:
            z.write(UPLOAD_DIR / f["stored"], arcname=unique_name(f["name"], used))
    tmp.seek(0)

    def stream():
        try:
            while chunk := tmp.read(1024 * 1024):
                yield chunk
        finally:
            tmp.close()

    return StreamingResponse(stream(), media_type="application/zip",
                             headers={"Content-Disposition": attachment("첨부파일.zip")})


@app.get("/api/files/{file_id}/download")
def download(file_id: str):
    f = find(file_id)
    check_access(f["groupId"])
    return FileResponse(
        UPLOAD_DIR / f["stored"],
        media_type="application/octet-stream",
        headers={"Content-Disposition": attachment(f["name"]), "X-Content-Type-Options": "nosniff"},
    )


@app.delete("/api/files/{file_id}", status_code=204)
def delete(file_id: str):
    f = find(file_id)
    check_access(f["groupId"])
    FILES.pop(file_id, None)
    (UPLOAD_DIR / f["stored"]).unlink(missing_ok=True)
    return Response(status_code=204)
