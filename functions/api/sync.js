// Cloudflare Pages Function: /functions/api/sync.js
// Handles multi-device real-time ERP state sync across POS counters, Staff phones, Owner panel, and Public Storefront.
// Supports:
//   1. Cloudflare D1 SQL Database (if bound as `env.DB` or `env.ERP_DB`)
//   2. Cloudflare KV Namespace (if bound as `env.ERP_KV` or `env.KV`)
//   3. Cloudflare Edge Cache API (`caches.default`) + Isolate Memory (Zero-config persistent edge storage across isolates!)

let edgeMemoryStore = {
  version: 0,
  updatedAt: null,
  deviceId: null,
  stateJson: null,
};

const EDGE_CACHE_KEY = 'https://vastraloom-erp-internal.local/api/sync-state-v1';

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

async function readFromEdgeCache() {
  try {
    if (typeof caches !== 'undefined' && caches.default) {
      const cachedRes = await caches.default.match(new Request(EDGE_CACHE_KEY));
      if (cachedRes) {
        return await cachedRes.json();
      }
    }
  } catch {
    // ignore cache error
  }
  return null;
}

async function writeToEdgeCache(payloadObj) {
  try {
    if (typeof caches !== 'undefined' && caches.default) {
      const cacheRes = new Response(JSON.stringify(payloadObj), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=31536000',
        },
      });
      await caches.default.put(new Request(EDGE_CACHE_KEY), cacheRes);
    }
  } catch {
    // ignore cache error
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: JSON_HEADERS });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const mode = url.searchParams.get('mode');
  const d1 = env?.DB || env?.ERP_DB;
  const kv = env?.ERP_KV || env?.KV;

  try {
    // 1. Prefer Cloudflare D1 SQL Database if bound
    if (d1 && typeof d1.prepare === 'function') {
      await ensureD1Table(d1);
      if (mode === 'meta') {
        const metaRow = await d1
          .prepare('SELECT version, updated_at, device_id FROM erp_sync_store WHERE id = ?1')
          .bind('main')
          .first();
        return new Response(
          JSON.stringify({
            ok: true,
            engine: 'Cloudflare-D1',
            version: metaRow ? Number(metaRow.version) || 1 : 0,
            updatedAt: metaRow ? metaRow.updated_at : null,
            deviceId: metaRow ? metaRow.device_id : null,
          }),
          { status: 200, headers: JSON_HEADERS }
        );
      }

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
        if (mode === 'meta') {
          return new Response(
            JSON.stringify({
              ok: true,
              engine: 'Cloudflare-KV',
              version: parsed.version || 1,
              updatedAt: parsed.updatedAt,
              deviceId: parsed.deviceId,
            }),
            { status: 200, headers: JSON_HEADERS }
          );
        }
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

    // 3. Check Cloudflare Edge Cache API (`caches.default`) shared across edge isolates
    const edgeCached = await readFromEdgeCache();
    if (
      edgeCached &&
      edgeCached.state &&
      (!edgeMemoryStore.version || Number(edgeCached.version) >= Number(edgeMemoryStore.version))
    ) {
      if (mode === 'meta') {
        return new Response(
          JSON.stringify({
            ok: true,
            engine: 'Cloudflare-Edge-Cache',
            version: Number(edgeCached.version) || 1,
            updatedAt: edgeCached.updatedAt,
            deviceId: edgeCached.deviceId,
          }),
          { status: 200, headers: JSON_HEADERS }
        );
      }
      return new Response(
        JSON.stringify({
          ok: true,
          engine: 'Cloudflare-Edge-Cache',
          version: Number(edgeCached.version) || 1,
          updatedAt: edgeCached.updatedAt,
          deviceId: edgeCached.deviceId,
          state: edgeCached.state,
        }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    // 4. Fallback to Isolate Memory Store
    if (edgeMemoryStore.stateJson) {
      if (mode === 'meta') {
        return new Response(
          JSON.stringify({
            ok: true,
            engine: 'Cloudflare-Edge',
            version: edgeMemoryStore.version,
            updatedAt: edgeMemoryStore.updatedAt,
            deviceId: edgeMemoryStore.deviceId,
          }),
          { status: 200, headers: JSON_HEADERS }
        );
      }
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
        engine: d1 ? 'Cloudflare-D1' : kv ? 'Cloudflare-KV' : 'Cloudflare-Edge-Cache',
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

    // Always update both in-memory Edge isolate store AND Cloudflare Edge Cache API
    edgeMemoryStore = {
      version,
      updatedAt,
      deviceId,
      stateJson,
    };

    await writeToEdgeCache({
      version,
      updatedAt,
      deviceId,
      state: body.state,
    });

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

    // 3. Zero-Config Cloudflare Edge Cache Store
    return new Response(
      JSON.stringify({
        ok: true,
        engine: 'Cloudflare-Edge-Cache',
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
