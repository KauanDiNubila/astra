import { execFileSync } from "node:child_process"
import { randomInt } from "node:crypto"
import { fileURLToPath } from "node:url"
import { Client } from "@stomp/stompjs"
import { chromium } from "playwright-core"

export const API = process.env.API ?? "http://localhost:8080"
export const PASSWORD = "Xk9$mQ2vN8pL4wR7"
const PASSWORD_HASH = "$2a$10$UtnoQxxDFPb2rq0gd9KbH.6IkiPdXDiohfD81QsHxENp0r4kw4C6i"
const TERMS_VERSION = "2026-10-05"
const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url))
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export function launch(args = []) {
  return chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    headless: true,
    args,
  })
}

export async function api(path, token, method = "GET", body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  return { status: res.status, json: text ? JSON.parse(text) : null }
}

function psql(statement) {
  return execFileSync(
    "docker",
    ["compose", "exec", "-T", "postgres", "psql", "-q", "-U", "astra", "-d", "astra", "-At", "-c", statement],
    { cwd: REPO_ROOT, encoding: "utf8" },
  ).trim()
}

export async function createUser(name, prefix) {
  const email = `${prefix}-${name.toLowerCase()}-${Date.now()}@astra.local`
  for (let attempt = 0; attempt < 25; attempt++) {
    const tag = String(randomInt(10000)).padStart(4, "0")
    const id = psql(`
      with u as (
        insert into users (name, email, password_hash, tag, terms_accepted_at, terms_version)
        values ('${name}', '${email}', '${PASSWORD_HASH}', '${tag}', now(), '${TERMS_VERSION}')
        on conflict (name, tag) do nothing
        returning id
      ), c as (
        insert into category (user_id, name) select id, n from u, unnest(array['Trabalho', 'Estudo']) n
      )
      select id from u`)
    if (!id) continue
    const login = await apiLogin(email)
    return { name, email, id, tag, token: login.accessToken }
  }
  throw new Error(`sem tag livre para ${name}`)
}

async function apiLogin(email) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const login = await api("/auth/login", null, "POST", { email, password: PASSWORD })
    if (login.status === 200) return login.json
    if (login.status !== 429) throw new Error(`login ${login.status}`)
    await sleep(10000)
  }
  throw new Error("login bloqueado pelo limite de tentativas")
}

export async function befriend(a, b) {
  const sent = await api("/friends", a.token, "POST", { handle: `${b.name}#${b.tag}` })
  if (sent.status !== 201) throw new Error(`friend request ${sent.status}`)
  await api(`/friends/${sent.json.id}/accept`, b.token, "POST")
}

export async function loginInBrowser(page, app, email) {
  for (let attempt = 0; attempt < 12; attempt++) {
    await page.goto(`${app}/login`)
    await page.locator("#email").fill(email)
    await page.locator("#password").fill(PASSWORD)
    const response = page.waitForResponse((r) => r.url().endsWith("/auth/login"), { timeout: 20000 })
    await page.locator('button[type="submit"]').click()
    if ((await response).status() !== 429) {
      await page.waitForURL(/dashboard/, { timeout: 20000 })
      return
    }
    await sleep(10000)
  }
  throw new Error("login bloqueado pelo limite de tentativas")
}

export async function stompSession(token) {
  const client = new Client({
    brokerURL: API.replace(/^http/, "ws") + "/ws",
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 0,
  })
  await new Promise((resolve, reject) => {
    client.onConnect = resolve
    client.onStompError = (frame) => reject(new Error(frame.headers.message))
    client.onWebSocketError = reject
    client.activate()
  })
  return {
    send: (destination, body) => client.publish({ destination, body: JSON.stringify(body) }),
    close: () => client.deactivate(),
  }
}
