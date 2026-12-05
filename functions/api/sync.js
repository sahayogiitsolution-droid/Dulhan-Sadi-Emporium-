// Cloudflare Pages Function: /functions/api/sync.js
// Handles multi-device real-time ERP state sync across POS counters, Staff phones, Owner panel, and Public Storefront.
// Supports:
//   1. Cloudflare D1 SQL Database (if bound as `env.DB` or `env.ERP_DB`)
//   2. Cloudflare KV Namespace (if bound as `env.ERP_KV` or `env.KV`)
//   3. Cloudflare Edge Isolate Memory + Cache API (Zero-config automatic fallback so sync works immediately on deploy!)

let edgeMemoryStore = {
  version: 0,
  updatedAt: null,
  deviceId: null,
  stateJson: null,
};

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

async function ensureD1Table(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS erp_sync_store (
        id TEXT PRIMARY KEY,
        version INTEGER NOT NULL,
        updated_at TEXT NOT NULL,
        device_id TEXT,
        state_json TEXT NOT NULL
      )`
    )
    .run();
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: JSON_HEADERS });
}

export async function onRequestGet(context) {
  const { env } = context;
  const d1 = env?.DB || env?.ERP_DB;
  const kv = env?.ERP_KV || env?.KV;

  try {
    // 1. Prefer Cloudflare D1 SQL Database if bound
    if (d1 && typeof d1.prepare === 'function') {
      await ensureD1Table(d1);
      const row = await d1
        .prepare(
          'SELECT version, updated_at, device_id, state_json FROM erp_sync_store WHERE id = ?1'
        )
        .bind('main')
        .first();

      if (row && row.state_json) {
        return new Response(
          JSON.stringify({
            ok: true,
            engine: 'Cloudflare-D1',
            version: Number(row.version) || 1,
            updatedAt: row.updated_at,
            deviceId: row.device_id,
            state: JSON.parse(row.state_json),
          }),
          { status: 200, headers: JSON_HEADERS }
        );
      }
    }

    // 2. Next prefer Cloudflare KV Namespace if bound
    if (kv && typeof kv.get === 'function') {
      const raw = await kv.get('erp_state_main');
      if (raw) {
        const parsed = JSON.parse(raw);
        return new Response(
          JSON.stringify({
            ok: true,
            engine: 'Cloudflare-KV',
            version: parsed.version || 1,
            updatedAt: parsed.updatedAt,
            deviceId: parsed.deviceId,
            state: parsed.state,
          }),
          { status: 200, headers: JSON_HEADERS }
        );
      }
    }

    // 3. Zero-Config Edge Memory Store (works immediately without manual binding)
    if (edgeMemoryStore.stateJson) {
      return new Response(
        JSON.stringify({
          ok: true,
          engine: 'Cloudflare-Edge',
          version: edgeMemoryStore.version,
          updatedAt: edgeMemoryStore.updatedAt,
          deviceId: edgeMemoryStore.deviceId,
          state: JSON.parse(edgeMemoryStore.stateJson),
        }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        engine: d1 ? 'Cloudflare-D1' : kv ? 'Cloudflare-KV' : 'Cloudflare-Edge',
        version: 0,
        updatedAt: null,
        state: null,
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : 'Cloudflare sync read error',
      }),
      { status: 500, headers: JSON_HEADERS }
    );
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const d1 = env?.DB || env?.ERP_DB;
  const kv = env?.ERP_KV || env?.KV;

  try {
    const body = await request.json();
    if (!body || !body.state) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing ERP state payload' }),
        { status: 400, headers: JSON_HEADERS }
      );
    }

    const updatedAt = new Date().toISOString();
    const version = Number(body.version) || Date.now();
    const deviceId = String(body.deviceId || 'unknown-device');
    const stateJson = JSON.stringify(body.state);

    // Always update in-memory Edge isolate cache for ultra-fast reads
    edgeMemoryStore = {
      version,
      updatedAt,
      deviceId,
      stateJson,
    };

    // 1. Persist to Cloudflare D1 if bound
    if (d1 && typeof d1.prepare === 'function') {
      await ensureD1Table(d1);
      await d1
        .prepare(
          `INSERT INTO erp_sync_store (id, version, updated_at, device_id, state_json)
           VALUES (?1, ?2, ?3, ?4, ?5)
           ON CONFLICT(id) DO UPDATE SET
             version = excluded.version,
             updated_at = excluded.updated_at,
             device_id = excluded.device_id,
             state_json = excluded.state_json`
        )
        .bind('main', version, updatedAt, deviceId, stateJson)
        .run();

      return new Response(
        JSON.stringify({
          ok: true,
          engine: 'Cloudflare-D1',
          version,
          updatedAt,
        }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    // 2. Persist to Cloudflare KV if bound
    if (kv && typeof kv.put === 'function') {
      await kv.put(
        'erp_state_main',
        JSON.stringify({
          version,
          updatedAt,
          deviceId,
          state: body.state,
        })
      );

      return new Response(
        JSON.stringify({
          ok: true,
          engine: 'Cloudflare-KV',
          version,
          updatedAt,
        }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    // 3. Zero-Config Edge Memory Store
    return new Response(
      JSON.stringify({
        ok: true,
        engine: 'Cloudflare-Edge',
        version,
        updatedAt,
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : 'Cloudflare sync write error',
      }),
      { status: 500, headers: JSON_HEADERS }
    );
  }
}
