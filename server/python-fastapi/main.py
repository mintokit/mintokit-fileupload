"""
<file-upload> 서버 예제 (FastAPI).

    pip install -r requirements.txt
    uvicorn main:app --reload

파일 정보는 메모리(FILES)에 둡니다. 실제로는 DB 테이블로 바꾸세요.
★ 권한 확인은 check_access() 에 직접 넣어야 합니다. 넣기 전에는 모든 요청을 403 으로 거부합니다.
  권한 확인 없이 시험만 해 보려면 환경변수 DEMO_NO_AUTH=1  (운영에서는 절대 켜지 말 것)
"""
import json
import os
import re
import tempfile
import uuid
import zipfile
from pathlib import Path
from urllib.parse import quote

from fastapi import Body, FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, Response, StreamingResponse

# ---- 설정 ----
# 우선순위: 환경변수 > config.json > 기본값
#   config.json  { "uploadDir": "/data/uploads", "blockedExt": "exe,bat,sh" }
#   환경변수      UPLOAD_DIR=/data/uploads  BLOCKED_EXT=exe,bat,sh   (CONFIG_FILE 로 설정 파일 경로 변경)
DEFAULTS = {
    "uploadDir": "./uploads",
    "blockedExt": "exe,bat,cmd,com,msi,msp,scr,pif,cpl,hta,lnk,url,reg,dll,sh,ps1,psm1,vbs,vbe,js,jse,mjs,wsf,wsh,jar,apk,app,dmg,iso,jsp,jspx,jspf,war,php,php3,php4,php5,php7,phtml,phar,asp,aspx,ashx,asmx,cer,cgi,pl,py,html,htm,xhtml,shtml,mht,mhtml,svg,xml,xsl,htaccess",
    "allowedExt": "",  # "pdf,hwp,xlsx,png" 처럼 적으면 이것만 허용 (권장). 환경변수 ALLOWED_EXT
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
ALLOWED_EXT = parse_ext(setting("allowedExt", "ALLOWED_EXT"))
DEMO_NO_AUTH = os.environ.get("DEMO_NO_AUTH") == "1"
if DEMO_NO_AUTH:
    print("경고: DEMO_NO_AUTH=1 — 누구나 모든 파일을 받고 지울 수 있습니다. 시험용으로만 쓰세요.")
MAX_SIZE = 20 * 1024 * 1024
MAX_IDS = 100  # 한 번에 처리할 수 있는 파일 수 (ZIP·순서 저장)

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
    return str(value if value is not None else "").strip()[:limit]


def check_access(group_id: str | None) -> None:
    """
    ★ 여기를 채우세요. 통과시키려면 그냥 return, 막으려면 403.
      group_id is None  새 글의 첫 업로드 → 로그인했는지만 확인
      group_id 있음     로그인 사용자가 이 그룹(게시글·문서)을 볼 수 있는지 확인
                        (방금 발급되어 아직 글이 없는 그룹은 발급받은 본인만 통과)
    """
    if DEMO_NO_AUTH:
        return
    raise HTTPException(403, "check_access() 에 권한 확인을 넣어 주세요.")


def limit_ids(ids) -> list[str]:
    """같은 파일을 수백 번 넣어 서버에 부하를 주지 못하게 중복을 빼고 개수를 제한"""
    unique = list(dict.fromkeys(str(i) for i in ids if i))
    if not 1 <= len(unique) <= MAX_IDS:
        raise HTTPException(400, f"파일은 한 번에 1~{MAX_IDS}개까지 처리할 수 있습니다.")
    return unique


def clean_name(raw: str | None) -> str:
    """
    사용자가 보낸 파일명 정리.
    경로(/ 와 \\ 둘 다: ZIP 을 풀 때 폴더를 벗어나지 못하게), 글자 방향을 뒤집는 문자(확장자 위장),
    윈도우가 떼어 버리는 끝의 점·공백("a.exe.")을 없앰
    """
    name = re.split(r"[/\\]", raw or "")[-1]
    name = re.sub(r"[\x00-\x1f\x7f\u200e\u200f\u202a-\u202e\u2066-\u2069]", "", name)
    name = re.sub(r'[<>:"|?*]', "_", name)
    return re.sub(r"[. ]+$", "", name)[-200:] or "file"  # 너무 길면 확장자가 있는 뒤쪽을 남김


def ext_of(name: str) -> str:
    return name.rsplit(".", 1)[1].lower() if "." in name else ""


def content_matches(ext: str, head: bytes) -> bool:
    """흔한 형식은 앞부분을 보고 확장자와 맞는지 확인 (HTML 을 .pdf 로 속이는 것 등). 모르는 형식은 통과"""
    if ext == "pdf":
        return b"%PDF-" in head[:1024]
    starts = {"png": b"\x89PNG", "jpg": b"\xff\xd8\xff", "jpeg": b"\xff\xd8\xff", "gif": b"GIF8",
              "zip": b"PK", "docx": b"PK", "xlsx": b"PK", "pptx": b"PK", "hwpx": b"PK"}
    return ext not in starts or head.startswith(starts[ext])


def find(file_id: str) -> dict:
    f = FILES.get(file_id)
    if not f:
        raise HTTPException(404, "파일이 없습니다.")
    return f


def attachment(name: str) -> str:
    """한글 파일명: filename*=UTF-8''... (ASCII 대체 이름도 같이)"""
    fallback = re.sub(r'["\\\x00-\x1f\x7f]', "_", name.encode("ascii", "ignore").decode()) or "download"
    return f"attachment; filename=\"{fallback}\"; filename*=UTF-8''{quote(name, safe='')}"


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
    gid = clip(groupId, 64)
    check_access(gid or None)  # 남의 그룹에 파일을 끼워 넣지 못하게 저장하기 전에 확인

    name = clean_name(file.filename)
    ext = ext_of(name)
    if ext in BLOCKED_EXT or (ALLOWED_EXT and ext not in ALLOWED_EXT):
        raise HTTPException(400, "업로드할 수 없는 파일 형식입니다.")

    if not content_matches(ext, await file.read(1024)):
        raise HTTPException(400, "파일 내용이 확장자와 다릅니다.")
    await file.seek(0)

    gid = gid or str(uuid.uuid4())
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
    for i, file_id in enumerate(limit_ids(body.get("ids") or []), start=1):
        f = find(file_id)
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
    files = [find(i) for i in limit_ids(ids.split(","))]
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
                             headers={"Content-Disposition": attachment("첨부파일.zip"), "Cache-Control": "private, no-store"})


@app.get("/api/files/{file_id}/download")
def download(file_id: str):
    f = find(file_id)
    check_access(f["groupId"])
    return FileResponse(
        UPLOAD_DIR / f["stored"],
        media_type="application/octet-stream",
        headers={"Content-Disposition": attachment(f["name"]), "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"},
    )


@app.delete("/api/files/{file_id}", status_code=204)
def delete(file_id: str):
    f = find(file_id)
    check_access(f["groupId"])
    FILES.pop(file_id, None)
    (UPLOAD_DIR / f["stored"]).unlink(missing_ok=True)
    return Response(status_code=204)
