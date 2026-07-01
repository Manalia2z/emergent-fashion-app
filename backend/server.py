"""StyleCraft AI - Backend
- Emergent Google OAuth
- Gemini Nano Banana image generation
- Razorpay credit pack payments
"""
import os
import uuid
import base64
import asyncio
import logging
import hmac
import hashlib
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import Optional, List

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Cookie, Header
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
import httpx
import razorpay

from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
from google import genai as google_genai
from google.genai import types as genai_types
import fal_client

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# ---------- Config ----------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
FAL_KEY = os.environ.get("FAL_KEY", "").strip()
IMAGE_PROVIDER = os.environ.get("IMAGE_PROVIDER", "fal").strip().lower()  # "fal" | "gemini"
if FAL_KEY:
    os.environ["FAL_KEY"] = FAL_KEY  # fal_client reads from env
RAZORPAY_KEY_ID = os.environ["RAZORPAY_KEY_ID"]
RAZORPAY_KEY_SECRET = os.environ["RAZORPAY_KEY_SECRET"]
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@stylecraft.ai")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "StyleCraft@2026")

EMERGENT_AUTH_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"

CREDIT_PACKS = {
    "pack_100": {"credits": 100, "price_inr": 300, "label": "Starter"},
    "pack_250": {"credits": 250, "price_inr": 790, "label": "Creator"},
    "pack_500": {"credits": 500, "price_inr": 1200, "label": "Studio"},
}
CREDITS_PER_GENERATION = 3
AVATAR_EXTRA_COST = 5
FREE_SIGNUP_CREDITS = 20
REFERRAL_BONUS = 10
IMAGES_PER_GENERATION = 4

# ---------- Setup ----------
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]
razor_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

# Direct Google Gemini client for image generation (Nano Banana)
gemini_client = google_genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

app = FastAPI(title="StyleCraft AI")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("stylecraft")


# ---------- Models ----------
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    credits: int = FREE_SIGNUP_CREDITS
    phone: Optional[str] = None
    avatar: Optional[dict] = None
    prefs: Optional[dict] = None
    created_at: str


class GenerationRequest(BaseModel):
    fabric_image_b64: Optional[str] = None
    fabric_images: Optional[List[str]] = None
    gender: Optional[str] = None
    style: Optional[str] = None
    sleeves: Optional[str] = None
    neck: Optional[str] = None
    categories: Optional[List[str]] = None
    filters: Optional[dict] = None
    extra_notes: Optional[str] = None
    surprise: bool = False
    use_avatar: bool = False
    model: str = "gemini-3.1-flash-image-preview"


class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None


class AvatarUpdate(BaseModel):
    face_images: Optional[List[str]] = None  # 1-3 base64 face images
    full_body_image: Optional[str] = None  # optional
    skin_tone: Optional[str] = None
    gender: Optional[str] = None
    hair_type: Optional[str] = None
    hair_color: Optional[str] = None
    height: Optional[str] = None
    body_type: Optional[str] = None


class PrefsUpdate(BaseModel):
    use_avatar: Optional[bool] = None


class CreateOrderRequest(BaseModel):
    pack_id: str


class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


# ---------- Auth helper ----------
async def get_current_user(
    request: Request,
    session_token_cookie: Optional[str] = Cookie(default=None, alias="session_token"),
    authorization: Optional[str] = Header(default=None),
) -> User:
    token = session_token_cookie
    if not token and authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    expires_at = session["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    user_doc = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user_doc)


# ---------- Routes: Auth ----------
@api.get("/")
async def root():
    return {"message": "StyleCraft AI API", "status": "ok"}


@api.post("/auth/session")
async def auth_session(request: Request, response: Response):
    """Exchange session_id (from Emergent OAuth fragment) for a persistent session."""
    body = await request.json()
    session_id = body.get("session_id")
    referral_code = body.get("referral_code")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")

    async with httpx.AsyncClient(timeout=15.0) as hc:
        r = await hc.get(EMERGENT_AUTH_URL, headers={"X-Session-ID": session_id})
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session_id")
    data = r.json()
    email = data["email"]
    name = data.get("name") or email.split("@")[0]
    picture = data.get("picture")
    session_token = data["session_token"]

    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture}},
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        ref_code = f"SC{uuid.uuid4().hex[:6].upper()}"
        await db.users.insert_one(
            {
                "user_id": user_id,
                "email": email,
                "name": name,
                "picture": picture,
                "credits": FREE_SIGNUP_CREDITS,
                "ref_code": ref_code,
                "referred_by": None,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        # Referral bonus
        if referral_code:
            ref = await db.users.find_one({"ref_code": referral_code.upper()}, {"_id": 0})
            if ref and ref["user_id"] != user_id:
                await db.users.update_one({"user_id": ref["user_id"]}, {"$inc": {"credits": REFERRAL_BONUS}})
                await db.users.update_one({"user_id": user_id}, {"$set": {"referred_by": ref["user_id"]}})

    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one(
        {
            "user_id": user_id,
            "session_token": session_token,
            "expires_at": expires_at.isoformat(),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )

    response.set_cookie(
        key="session_token",
        value=session_token,
        max_age=7 * 24 * 60 * 60,
        path="/",
        httponly=True,
        secure=True,
        samesite="none",
    )

    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"user": user_doc}


@api.get("/auth/me")
async def auth_me(user: User = None, request: Request = None):
    # Manually resolve to enable cookie + header auth without Depends quirks
    return await _me(request)


async def _me(request: Request):
    user = await get_current_user(
        request=request,
        session_token_cookie=request.cookies.get("session_token"),
        authorization=request.headers.get("authorization"),
    )
    return user.model_dump()


@api.post("/auth/logout")
async def auth_logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/")
    return {"success": True}


# ---------- Routes: Generation ----------
def _build_prompt(req: GenerationRequest) -> str:
    gender = (req.gender or "").strip()
    if req.surprise:
        gender_clause = (
            f"STRICT REQUIREMENT: the model in the photo MUST be {gender.lower()}. "
            if gender else
            "Pick an appropriate model (adult woman, adult man, or child) and stay consistent. "
        )
        return (
            "Use the provided fabric/material/print as the EXACT textile for the outfit. "
            "Design a complete, stylish, ready-to-wear outfit using this fabric. "
            + gender_clause +
            "Render a high-fashion editorial full-body photograph of a model wearing the outfit "
            "on a clean neutral studio backdrop, soft daylight, natural pose, sharp focus, "
            "magazine-quality, no text/watermarks."
        )

    parts = [
        "Design an outfit using the provided fabric/print image as the EXACT textile of the garment.",
    ]
    if gender:
        gmap = {"Men": "an adult man", "Women": "an adult woman", "Kids": "a child"}
        parts.append(
            f"STRICT REQUIREMENT: the photo MUST show {gmap.get(gender, gender.lower())}. "
            f"Do NOT generate any other gender. The garment must be tailored for {gender.lower()}."
        )
    if req.style:
        parts.append(f"Style category: {req.style}.")
    if req.categories:
        parts.append(
            f"The garment must be a {', or '.join(req.categories)} (use exactly one of these categories)."
        )
    if req.sleeves:
        parts.append(f"Sleeves: {req.sleeves}.")
    if req.neck:
        parts.append(f"Neckline: {req.neck}.")
    if req.filters:
        flat = [f"{k.replace('_', ' ')}: {v}" for k, v in req.filters.items() if v]
        if flat:
            parts.append("Style filters — " + "; ".join(flat) + ".")
    if req.extra_notes:
        parts.append(f"Additional notes from the user: {req.extra_notes}.")
    parts.append(
        "Render as a high-fashion editorial full-body photograph of the model wearing the outfit "
        "on a clean neutral studio backdrop, soft daylight, natural pose, sharp focus, "
        "magazine-quality, no text/watermarks."
    )
    return " ".join(parts)
    parts.append(
        "Render as a high-fashion editorial full-body photograph of a model "
        "wearing the outfit on a clean neutral studio backdrop, soft daylight, "
        "sharp focus, magazine-quality, no text/watermarks."
    )
    return " ".join(parts)


class _ProviderBalanceError(Exception):
    """Raised when the AI image provider account has zero balance."""
    pass


async def _download_url_to_b64(url: str) -> Optional[str]:
    """Fetch a fal.ai returned image URL and return base64 (no data: prefix)."""
    try:
        async with httpx.AsyncClient(timeout=45.0) as hc:
            r = await hc.get(url)
            if r.status_code == 200:
                return base64.b64encode(r.content).decode("utf-8")
    except Exception as e:
        logger.warning(f"Failed to download fal image: {e}")
    return None


async def _generate_one_fal(prompt: str, fabric_b64_list: List[str], idx: int) -> Optional[str]:
    """Generate one image using fal.ai nano-banana/edit (Google Gemini Nano Banana on fal infra)."""
    if not FAL_KEY:
        logger.error("FAL_KEY not configured.")
        return None

    image_urls = []
    for b in fabric_b64_list:
        raw = b.split(",", 1)[1] if b.startswith("data:") else b
        image_urls.append(f"data:image/png;base64,{raw}")

    variation_prompt = prompt + f" Variation {idx + 1}: explore a different silhouette or styling."
    for attempt in range(3):
        try:
            handler = await fal_client.submit_async(
                "fal-ai/nano-banana/edit",
                arguments={
                    "prompt": variation_prompt,
                    "image_urls": image_urls,
                    "num_images": 1,
                    "output_format": "png",
                },
            )
            result = await handler.get()
            imgs = (result or {}).get("images") or []
            if not imgs:
                logger.warning(f"fal.ai returned no images for gen {idx}")
                return None
            url = imgs[0].get("url")
            if not url:
                return None
            return await _download_url_to_b64(url)
        except Exception as e:
            msg = str(e)
            lower = msg.lower()
            if "exhausted" in lower or "balance" in lower or "billing" in lower or "locked" in lower:
                logger.error(f"fal.ai account issue (gen {idx}): {msg[:200]}")
                # Signal balance issue to caller so we return a clear message to the user.
                raise _ProviderBalanceError("fal.ai balance is exhausted. Please top up at https://fal.ai/dashboard/billing.")
            if "429" in msg or "rate" in lower or "timeout" in lower:
                await asyncio.sleep(1.5 * (attempt + 1))
                continue
            logger.error(f"fal.ai generation {idx} failed: {msg[:250]}")
            return None
    return None


async def _generate_one_gemini(prompt: str, fabric_b64_list: List[str], idx: int, model_id: str) -> Optional[str]:
    """Generate one image using Google Gemini image models directly (kept as alternative path for future use with billing-enabled GEMINI_API_KEY)."""
    if not gemini_client:
        logger.error("GEMINI_API_KEY not configured.")
        return None
    parts: List = [prompt + f" Variation {idx + 1}: explore a different silhouette or styling."]
    for b in fabric_b64_list:
        try:
            raw = b.split(",", 1)[1] if b.startswith("data:") else b
            parts.append(genai_types.Part.from_bytes(data=base64.b64decode(raw), mime_type="image/png"))
        except Exception as e:
            logger.warning(f"Skipping malformed reference image: {e}")

    def _blocking_call() -> Optional[str]:
        resp = gemini_client.models.generate_content(model=model_id, contents=parts)
        if not resp.candidates:
            return None
        for p in resp.candidates[0].content.parts or []:
            inline = getattr(p, "inline_data", None)
            if inline and getattr(inline, "data", None):
                data = inline.data
                if isinstance(data, bytes):
                    return base64.b64encode(data).decode("utf-8")
                if isinstance(data, str):
                    return data
        return None

    for attempt in range(3):
        try:
            return await asyncio.to_thread(_blocking_call)
        except Exception as e:
            err = str(e).lower()
            if "429" in err or "resource_exhausted" in err or "rate" in err or "quota" in err:
                logger.warning(f"Gemini gen {idx} attempt {attempt + 1} throttled")
                await asyncio.sleep(1.5 * (attempt + 1))
                continue
            logger.error(f"Gemini gen {idx} failed: {str(e)[:250]}")
            return None
    return None


async def _generate_one(prompt: str, fabric_b64_list: List[str], idx: int, model_id: str, sem: asyncio.Semaphore) -> Optional[str]:
    """Dispatcher: uses IMAGE_PROVIDER env var (fal | gemini)."""
    async with sem:
        if IMAGE_PROVIDER == "gemini":
            return await _generate_one_gemini(prompt, fabric_b64_list, idx, model_id)
        return await _generate_one_fal(prompt, fabric_b64_list, idx)


@api.post("/generate")
async def generate(req: GenerationRequest, request: Request):
    user = await get_current_user(
        request=request,
        session_token_cookie=request.cookies.get("session_token"),
        authorization=request.headers.get("authorization"),
    )
    if user.credits < CREDITS_PER_GENERATION:
        raise HTTPException(status_code=402, detail="Not enough credits")

    # If avatar requested, ensure user has enough credits (base + avatar extra)
    required = CREDITS_PER_GENERATION + (AVATAR_EXTRA_COST if req.use_avatar else 0)
    if user.credits < required:
        raise HTTPException(status_code=402, detail=f"Need {required} credits ({CREDITS_PER_GENERATION} base + {AVATAR_EXTRA_COST} avatar). You have {user.credits}.")

    # Collect fabric image list (new multi field, fallback to legacy single)
    raw = req.fabric_images if req.fabric_images else ([req.fabric_image_b64] if req.fabric_image_b64 else [])
    if not raw:
        raise HTTPException(status_code=400, detail="At least one fabric image is required")
    if len(raw) > 4:
        raw = raw[:4]
    fabric_list: List[str] = []
    for b in raw:
        if b and b.startswith("data:"):
            b = b.split(",", 1)[1]
        if b:
            fabric_list.append(b)

    # Avatar reference images (face + optional full body) when enabled
    avatar_images: List[str] = []
    avatar_prompt = ""
    if req.use_avatar:
        u = await db.users.find_one({"user_id": user.user_id}, {"_id": 0, "avatar": 1})
        av = (u or {}).get("avatar") or {}
        faces = av.get("face_images") or []
        if not faces:
            raise HTTPException(status_code=400, detail="No avatar uploaded yet. Add face images in Profile.")
        avatar_images = list(faces[:3])
        if av.get("full_body_image"):
            avatar_images.append(av["full_body_image"])
        # Build avatar prompt
        details = []
        for key, label in [("gender","gender"),("skin_tone","skin tone"),("hair_type","hair"),("hair_color","hair color"),("height","height"),("body_type","body type")]:
            if av.get(key):
                details.append(f"{label}: {av[key]}")
        avatar_prompt = (
            " IMPORTANT: The first reference images show the user's FACE (and optionally full body). "
            "Render this exact same person as the model — preserve their facial features, "
            "skin tone, hair, body proportions and overall identity. "
            + (f"Person details: {', '.join(details)}. " if details else "")
            + "The LAST image(s) show the fabric to be used as the outfit textile. "
        )

    base_prompt = _build_prompt(req)
    prompt = avatar_prompt + base_prompt if avatar_prompt else base_prompt
    model_id = "gemini-3.1-flash-image-preview"

    # Concatenate: avatar refs first, then fabric refs
    image_inputs = avatar_images + fabric_list

    # Cap concurrency to 2 to avoid Gemini concurrency_request_limit
    sem = asyncio.Semaphore(2)
    tasks = [_generate_one(prompt, image_inputs, i, model_id, sem) for i in range(IMAGES_PER_GENERATION)]
    try:
        results = await asyncio.gather(*tasks, return_exceptions=True)
    except Exception as e:
        logger.error(f"generation gather crashed: {e}")
        results = []

    # Detect provider-balance errors quickly (any task raised one)
    balance_error: Optional[str] = None
    good: List[str] = []
    for r in results:
        if isinstance(r, _ProviderBalanceError):
            balance_error = str(r)
        elif isinstance(r, Exception):
            logger.error(f"gen task exception: {r}")
        elif r:
            good.append(r)
    images = good

    if not images:
        # Use 400 (not 5xx) so Cloudflare/ingress don't hijack the response with their own HTML error page.
        if IMAGE_PROVIDER == "gemini" and not gemini_client:
            raise HTTPException(status_code=400, detail="Image generation is not configured. GEMINI_API_KEY is missing on the server.")
        if IMAGE_PROVIDER == "fal" and not FAL_KEY:
            raise HTTPException(status_code=400, detail="Image generation is not configured. FAL_KEY is missing on the server.")
        if balance_error:
            raise HTTPException(status_code=400, detail=balance_error)
        raise HTTPException(status_code=400, detail="Image generation failed — the AI provider is temporarily unavailable or rate-limited. Please try again in a minute.")

    # Charge proportionally: only deduct full credits if at least half the images were produced.
    base_cost = CREDITS_PER_GENERATION if len(images) >= (IMAGES_PER_GENERATION // 2 + 1) else 1
    cost = base_cost + (AVATAR_EXTRA_COST if req.use_avatar else 0)
    await db.users.update_one(
        {"user_id": user.user_id}, {"$inc": {"credits": -cost}}
    )

    gen_id = f"gen_{uuid.uuid4().hex[:12]}"
    gen_doc = {
        "gen_id": gen_id,
        "user_id": user.user_id,
        "prompt": prompt,
        "options": {
            "gender": req.gender,
            "style": req.style,
            "sleeves": req.sleeves,
            "neck": req.neck,
            "categories": req.categories or [],
            "filters": req.filters or {},
            "surprise": req.surprise,
        },
        "fabric_thumb": fabric_list[0][:0],  # don't store full fabric to save space
        "images": images,  # base64 strings
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.generations.insert_one(gen_doc)

    updated_user = await db.users.find_one({"user_id": user.user_id}, {"_id": 0})
    return {
        "gen_id": gen_id,
        "images": images,
        "credits": updated_user["credits"],
    }


@api.get("/generations")
async def list_generations(request: Request):
    user = await get_current_user(
        request=request,
        session_token_cookie=request.cookies.get("session_token"),
        authorization=request.headers.get("authorization"),
    )
    gens = (
        await db.generations.find({"user_id": user.user_id}, {"_id": 0})
        .sort("created_at", -1)
        .to_list(200)
    )
    return {"generations": gens}


@api.get("/referral/me")
async def referral_me(request: Request):
    user = await get_current_user(
        request=request,
        session_token_cookie=request.cookies.get("session_token"),
        authorization=request.headers.get("authorization"),
    )
    doc = await db.users.find_one({"user_id": user.user_id}, {"_id": 0})
    code = doc.get("ref_code")
    if not code:
        code = f"SC{uuid.uuid4().hex[:6].upper()}"
        await db.users.update_one({"user_id": user.user_id}, {"$set": {"ref_code": code}})
    count = await db.users.count_documents({"referred_by": user.user_id})
    return {"ref_code": code, "referrals": count, "bonus_per_referral": REFERRAL_BONUS}


# ---------- Admin ----------
@api.post("/admin/login")
async def admin_login(request: Request, response: Response):
    body = await request.json()
    if body.get("email") != ADMIN_EMAIL or body.get("password") != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid admin credentials")
    token = f"admin_{uuid.uuid4().hex}"
    await db.admin_sessions.insert_one({
        "token": token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
    })
    return {"token": token}


async def require_admin(request: Request) -> bool:
    auth = request.headers.get("authorization", "")
    token = auth.split(" ", 1)[1].strip() if auth.lower().startswith("bearer ") else None
    if not token:
        raise HTTPException(status_code=401, detail="Admin auth required")
    sess = await db.admin_sessions.find_one({"token": token})
    if not sess:
        raise HTTPException(status_code=401, detail="Invalid admin token")
    return True


@api.get("/admin/users")
async def admin_users(request: Request):
    await require_admin(request)
    users = await db.users.find({}, {"_id": 0, "avatar": 0}).sort("created_at", -1).to_list(500)
    return {"users": users, "total": len(users)}


@api.post("/admin/users/{user_id}/credits")
async def admin_add_credits(user_id: str, request: Request):
    await require_admin(request)
    body = await request.json()
    delta = int(body.get("delta", 0))
    if not delta:
        raise HTTPException(status_code=400, detail="delta required")
    await db.users.update_one({"user_id": user_id}, {"$inc": {"credits": delta}})
    fresh = await db.users.find_one({"user_id": user_id}, {"_id": 0, "avatar": 0})
    return fresh


@api.get("/admin/payments")
async def admin_payments(request: Request):
    await require_admin(request)
    orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    # enrich with user emails
    uids = list({o["user_id"] for o in orders})
    umap = {u["user_id"]: u for u in await db.users.find({"user_id": {"$in": uids}}, {"_id": 0, "user_id": 1, "email": 1, "name": 1}).to_list(500)}
    for o in orders:
        u = umap.get(o["user_id"], {})
        o["user_email"] = u.get("email")
        o["user_name"] = u.get("name")
    return {"orders": orders, "total": len(orders)}


@api.patch("/profile")
async def update_profile(body: ProfileUpdate, request: Request):
    user = await get_current_user(
        request=request,
        session_token_cookie=request.cookies.get("session_token"),
        authorization=request.headers.get("authorization"),
    )
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    await db.users.update_one({"user_id": user.user_id}, {"$set": updates})
    fresh = await db.users.find_one({"user_id": user.user_id}, {"_id": 0})
    return fresh


@api.patch("/avatar")
async def update_avatar(body: AvatarUpdate, request: Request):
    user = await get_current_user(
        request=request,
        session_token_cookie=request.cookies.get("session_token"),
        authorization=request.headers.get("authorization"),
    )
    incoming = {k: v for k, v in body.model_dump().items() if v is not None}
    if not incoming:
        raise HTTPException(status_code=400, detail="No avatar fields to update")
    # Strip data: prefixes on images
    if "face_images" in incoming:
        incoming["face_images"] = [
            (b.split(",", 1)[1] if isinstance(b, str) and b.startswith("data:") else b)
            for b in incoming["face_images"][:3]
        ]
    if "full_body_image" in incoming and isinstance(incoming["full_body_image"], str) and incoming["full_body_image"].startswith("data:"):
        incoming["full_body_image"] = incoming["full_body_image"].split(",", 1)[1]

    existing = (await db.users.find_one({"user_id": user.user_id}, {"_id": 0, "avatar": 1}) or {}).get("avatar") or {}
    merged = {**existing, **incoming}
    await db.users.update_one({"user_id": user.user_id}, {"$set": {"avatar": merged}})
    fresh = await db.users.find_one({"user_id": user.user_id}, {"_id": 0})
    return fresh


@api.patch("/prefs")
async def update_prefs(body: PrefsUpdate, request: Request):
    user = await get_current_user(
        request=request,
        session_token_cookie=request.cookies.get("session_token"),
        authorization=request.headers.get("authorization"),
    )
    incoming = {k: v for k, v in body.model_dump().items() if v is not None}
    existing = (await db.users.find_one({"user_id": user.user_id}, {"_id": 0, "prefs": 1}) or {}).get("prefs") or {}
    merged = {**existing, **incoming}
    await db.users.update_one({"user_id": user.user_id}, {"$set": {"prefs": merged}})
    fresh = await db.users.find_one({"user_id": user.user_id}, {"_id": 0})
    return fresh


# ---------- Routes: Razorpay ----------
@api.get("/payments/packs")
async def list_packs():
    return {
        "packs": [
            {"id": pid, **info} for pid, info in CREDIT_PACKS.items()
        ],
        "razorpay_key_id": RAZORPAY_KEY_ID,
    }


@api.post("/payments/create-order")
async def create_order(req: CreateOrderRequest, request: Request):
    user = await get_current_user(
        request=request,
        session_token_cookie=request.cookies.get("session_token"),
        authorization=request.headers.get("authorization"),
    )
    if req.pack_id not in CREDIT_PACKS:
        raise HTTPException(status_code=400, detail="Invalid pack")
    pack = CREDIT_PACKS[req.pack_id]
    amount_paise = pack["price_inr"] * 100
    receipt = f"rcpt_{uuid.uuid4().hex[:12]}"
    order = razor_client.order.create(
        {
            "amount": amount_paise,
            "currency": "INR",
            "receipt": receipt,
            "payment_capture": 1,
            "notes": {"user_id": user.user_id, "pack_id": req.pack_id},
        }
    )
    await db.orders.insert_one(
        {
            "order_id": order["id"],
            "user_id": user.user_id,
            "pack_id": req.pack_id,
            "credits": pack["credits"],
            "amount_inr": pack["price_inr"],
            "status": "created",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    return {
        "order_id": order["id"],
        "amount": amount_paise,
        "currency": "INR",
        "razorpay_key_id": RAZORPAY_KEY_ID,
        "pack": {"id": req.pack_id, **pack},
        "user": {"email": user.email, "name": user.name},
    }


@api.post("/payments/verify")
async def verify_payment(req: VerifyPaymentRequest, request: Request):
    user = await get_current_user(
        request=request,
        session_token_cookie=request.cookies.get("session_token"),
        authorization=request.headers.get("authorization"),
    )
    # Verify HMAC signature
    body = f"{req.razorpay_order_id}|{req.razorpay_payment_id}".encode()
    expected = hmac.new(
        RAZORPAY_KEY_SECRET.encode(), body, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(expected, req.razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid signature")

    order = await db.orders.find_one({"order_id": req.razorpay_order_id}, {"_id": 0})
    if not order or order["user_id"] != user.user_id:
        raise HTTPException(status_code=404, detail="Order not found")
    if order["status"] == "paid":
        return {"success": True, "credits": user.credits, "already": True}

    await db.orders.update_one(
        {"order_id": req.razorpay_order_id},
        {
            "$set": {
                "status": "paid",
                "payment_id": req.razorpay_payment_id,
                "paid_at": datetime.now(timezone.utc).isoformat(),
            }
        },
    )
    await db.users.update_one(
        {"user_id": user.user_id}, {"$inc": {"credits": order["credits"]}}
    )
    updated = await db.users.find_one({"user_id": user.user_id}, {"_id": 0})
    return {"success": True, "credits": updated["credits"], "added": order["credits"]}


# ---------- Wire up ----------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
