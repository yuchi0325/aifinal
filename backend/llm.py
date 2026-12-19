"""LLM 包裝：統一處理結構化 JSON 輸出、模型備援與錯誤。

支援兩種模型供應商（擇一設定金鑰即可）：
- Groq：環境變數 GROQ_API_KEY（可用 GROQ_MODEL 指定模型）
- Google Gemini：環境變數 GEMINI_API_KEY（可用 GEMINI_MODEL 指定模型）
兩個都沒設定時，agents.py 會改用規則式「示範模式」。

金鑰可以寫在 backend/.env 檔（已被 .gitignore 排除），啟動時會自動讀取，
不要寫死在程式碼裡，也不要上傳到 GitHub。
"""
from __future__ import annotations

import json
import os
import re
import time
from pathlib import Path
from typing import Type, TypeVar

from pydantic import BaseModel, ValidationError

T = TypeVar("T", bound=BaseModel)


def _load_dotenv() -> None:
    """讀取 backend/.env（KEY=VALUE 格式），不覆蓋已存在的環境變數。"""
    env = Path(__file__).parent / ".env"
    if not env.exists():
        return
    for line in env.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


_load_dotenv()

GROQ_MODELS = list(dict.fromkeys([
    os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
    "openai/gpt-oss-120b",
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-20b",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "llama-3.1-8b-instant",
]))  # 被限速時依序換下一個（每個模型的免費額度分開計算）
GEMINI_MODELS = list(dict.fromkeys([
    os.getenv("GEMINI_MODEL", "gemini-3.5-flash"),
    "gemini-3.5-flash",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
]))


class LLMError(RuntimeError):
    pass


def provider() -> str:
    """目前使用的供應商：groq、gemini 或 demo（沒有金鑰）。"""
    if os.getenv("GROQ_API_KEY"):
        return "groq"
    if os.getenv("GEMINI_API_KEY"):
        return "gemini"
    return "demo"


def is_enabled() -> bool:
    return provider() != "demo"


def default_model() -> str:
    p = provider()
    return GROQ_MODELS[0] if p == "groq" else GEMINI_MODELS[0] if p == "gemini" else "demo-rule-based"


_working_model: str | None = None


def generate_json(system: str, prompt: str, schema: Type[T], temperature: float = 0.6) -> tuple[T, dict]:
    """呼叫 LLM 並回傳 (解析後的 Pydantic 物件, 呼叫資訊)。"""
    if provider() == "groq":
        return _groq_json(system, prompt, schema, temperature)
    return _gemini_json(system, prompt, schema, temperature)


# ---------------------------------------------------------------- Groq


_format_ok: dict[str, str] = {}      # 每個模型確定可用的輸出格式（json_schema 或 json_object）
_cooldown_until: dict[str, float] = {}  # 模型被限速時，什麼時間之後才能再用


def _wait_seconds(r) -> float:
    """從 Groq 的 429 回應讀出要等幾秒（retry-after 標頭或錯誤訊息中的 "try again in 12.3s"）。"""
    ra = r.headers.get("retry-after")
    if ra:
        try:
            return float(ra)
        except ValueError:
            pass
    m = re.search(r"try again in (?:(\d+)m)?([\d.]+)s", r.text)
    if m:
        return int(m.group(1) or 0) * 60 + float(m.group(2))
    return 10.0


def _groq_json(system: str, prompt: str, schema: Type[T], temperature: float) -> tuple[T, dict]:
    """Groq 是 OpenAI 相容 API。

    省 token 與限速處理：
    - gpt-oss 是推理模型，設定 reasoning_effort=low，避免思考過程吃掉大量 token。
    - 模型被限速（429）時先換下一個模型（每個模型的額度分開計算），
      全部都被限速時才等待 Groq 指定的秒數再試。
    - 先用 json_schema 結構化輸出，不支援的模型改用 json_object 模式，最後一律用 Pydantic 驗證。
    """
    global _working_model
    import httpx

    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {"Authorization": f"Bearer {os.environ['GROQ_API_KEY']}"}
    json_schema = schema.model_json_schema()
    compact_schema = json.dumps(json_schema, ensure_ascii=False, separators=(",", ":"))
    order = ([_working_model] if _working_model else []) + [m for m in GROQ_MODELS if m != _working_model]
    last_err: Exception | None = None

    for round_no in range(4):
        tried_any = False
        for model in order:
            if _cooldown_until.get(model, 0) > time.time():
                continue
            fmt_names = [_format_ok[model]] if model in _format_ok else ["json_schema", "json_object"]
            for fmt_name in fmt_names:
                tried_any = True
                t0 = time.time()
                if fmt_name == "json_schema":
                    fmt = {"type": "json_schema", "json_schema": {"name": schema.__name__, "schema": json_schema}}
                    sys_msg = system + "\n\n只輸出 JSON。"
                else:
                    fmt = {"type": "json_object"}
                    sys_msg = system + "\n\n請只輸出一個符合以下 JSON Schema 的 JSON 物件，不要有其他文字：\n" + compact_schema
                body = {
                    "model": model,
                    "temperature": temperature,
                    "max_completion_tokens": 4096,
                    "messages": [{"role": "system", "content": sys_msg}, {"role": "user", "content": prompt}],
                    "response_format": fmt,
                }
                if "gpt-oss" in model:
                    body["reasoning_effort"] = "low"
                try:
                    r = httpx.post(url, headers=headers, json=body, timeout=90)
                except httpx.HTTPError as e:
                    last_err = e
                    continue
                if r.status_code in (401, 403):
                    raise LLMError(f"Groq API 金鑰無效或沒有權限（{r.status_code}）")
                if r.status_code == 429:
                    wait = _wait_seconds(r)
                    _cooldown_until[model] = time.time() + wait
                    last_err = LLMError(f"Groq 免費額度暫時用完（{model} 需等 {wait:.0f} 秒）")
                    break  # 換下一個模型
                if r.status_code == 404 or "model_not_found" in r.text or "decommissioned" in r.text:
                    _cooldown_until[model] = time.time() + 3600
                    last_err = LLMError(f"模型 {model} 不可用")
                    break
                if r.status_code == 400 and ("response format" in r.text.lower() or "json_schema" in r.text):
                    last_err = LLMError(f"{model} 不支援 {fmt_name}")
                    continue  # 換下一種輸出格式
                if r.status_code >= 400:
                    last_err = LLMError(f"Groq 錯誤 {r.status_code}：{r.text[:300]}")
                    continue
                data = r.json()
                text = data["choices"][0]["message"].get("content") or ""
                try:
                    parsed = schema.model_validate(json.loads(_strip_fence(text)))
                except (json.JSONDecodeError, ValidationError) as e:
                    last_err = e  # JSON 格式不符 → 試下一種格式或模型
                    continue
                _working_model = model
                _format_ok[model] = fmt_name
                return parsed, {
                    "model": f"groq/{model}",
                    "ms": int((time.time() - t0) * 1000),
                    "tokens": (data.get("usage") or {}).get("total_tokens"),
                }
        # 所有模型都被限速：等最快恢復的那一個（最多 30 秒）
        waits = [t - time.time() for t in _cooldown_until.values() if t > time.time()]
        if not tried_any and waits:
            time.sleep(min(30, max(1, min(waits))) + 0.5)
        elif tried_any and waits and len(waits) >= len(order):
            time.sleep(min(30, max(1, min(waits))) + 0.5)
    raise LLMError(f"Groq 呼叫失敗：{last_err}")


def _strip_fence(text: str) -> str:
    t = text.strip()
    if t.startswith("```"):
        t = t.split("\n", 1)[1] if "\n" in t else t
        t = t.rsplit("```", 1)[0]
    return t.strip()


# ---------------------------------------------------------------- Gemini

_gemini_client = None


def _gemini_json(system: str, prompt: str, schema: Type[T], temperature: float) -> tuple[T, dict]:
    global _working_model, _gemini_client
    from google import genai  # 延遲匯入，沒用 Gemini 時不需要
    from google.genai import types

    if _gemini_client is None:
        _gemini_client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
    models = [_working_model] if _working_model else GEMINI_MODELS
    last_err: Exception | None = None
    for model in models:
        for attempt in range(2):
            t0 = time.time()
            try:
                resp = _gemini_client.models.generate_content(
                    model=model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=system,
                        response_mime_type="application/json",
                        response_schema=schema,
                        temperature=temperature,
                    ),
                )
                parsed = resp.parsed
                if parsed is None:
                    parsed = schema.model_validate(json.loads(resp.text))
                _working_model = model
                usage = getattr(resp, "usage_metadata", None)
                return parsed, {
                    "model": model,
                    "ms": int((time.time() - t0) * 1000),
                    "tokens": getattr(usage, "total_token_count", None) if usage else None,
                }
            except Exception as e:  # noqa: BLE001
                last_err = e
                msg = str(e).lower()
                if "not found" in msg or "404" in msg or "not supported" in msg:
                    break
                if "api key" in msg or "permission" in msg or "401" in msg or "403" in msg:
                    raise LLMError(f"Gemini API 金鑰無效或沒有權限：{e}") from e
                time.sleep(4 if ("429" in msg or "quota" in msg or "resource_exhausted" in msg) else 1)
    raise LLMError(f"Gemini 呼叫失敗：{last_err}")
