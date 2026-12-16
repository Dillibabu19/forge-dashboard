import type { App } from "../api/types";
import { API_URL } from "./config";

/** What a developer needs to connect this app, ready to paste. */
export function getExamples(app: App): { label: string; code: string }[] {
  const callback = app.redirect_uris[0];

  const settings = `Discovery      ${API_URL}/.well-known/openid-configuration
Issuer         ${API_URL}
Client ID      ${app.client_id}
Client secret  ${app.is_public ? "none, use PKCE" : "the one you created above"}
Redirect URL   ${callback ?? "add one above"}
Scopes         openid email`;

  const fastapi = `# pip install fastapi uvicorn authlib httpx2 itsdangerous
import os
from authlib.integrations.starlette_client import OAuth
from fastapi import FastAPI, Request
from fastapi.responses import RedirectResponse
from starlette.middleware.sessions import SessionMiddleware

app = FastAPI()
app.add_middleware(SessionMiddleware, secret_key=os.environ["SESSION_SECRET"])

oauth = OAuth()
oauth.register(
    "forge",
    server_metadata_url="${API_URL}/.well-known/openid-configuration",
    client_id="${app.client_id}",
    client_secret=os.environ["FORGE_CLIENT_SECRET"],
    client_kwargs={"scope": "openid email", "code_challenge_method": "S256"},
)

@app.get("/login")
async def login(request: Request):
    return await oauth.forge.authorize_redirect(request, "${callback ?? "https://shop.example.com/callback"}")

@app.get("/callback")
async def callback(request: Request):
    tokens = await oauth.forge.authorize_access_token(request)
    person = tokens["userinfo"]
    request.session["user"] = {"id": person["sub"], "email": person["email"]}
    return RedirectResponse("/")

@app.get("/")
async def home(request: Request):
    return request.session.get("user") or "Not signed in"`;

  const checkToken = `# pip install "pyjwt[crypto]"
# For an API of your own that gets the access token in an Authorization header.
import jwt

forge_keys = jwt.PyJWKClient("${API_URL}/.well-known/jwks.json")

def read_token(token: str) -> dict:
    """Raises jwt.PyJWTError unless Forge made this token for your app in the last 15 minutes."""
    return jwt.decode(
        token,
        forge_keys.get_signing_key_from_jwt(token).key,
        algorithms=["RS256"],
        audience="${app.client_id}",
        issuer="${API_URL}",
    )  # {"sub": the user's ID, "role": ..., "tenant_id": ...}`;

  return [
    { label: "Settings", code: settings },
    ...(app.is_public ? [] : [{ label: "FastAPI", code: fastapi }]),
    { label: "Check a token", code: checkToken },
  ];
}
