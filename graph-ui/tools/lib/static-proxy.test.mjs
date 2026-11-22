import http from 'node:http';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startStaticProxy } from './static-proxy.mjs';

/** Ein Aufruf mit frei gewaehltem Host/Origin; fetch darf den Host-Kopf nicht setzen. */
function call(port, { method = 'GET', path = '/', host, origin, body }) {
    return new Promise((resolveCall, reject) => {
        const headers = { Host: host };
        if (origin !== undefined) headers.Origin = origin;
        if (body !== undefined) headers['Content-Length'] = Buffer.byteLength(body);
        const req = http.request({ host: '127.0.0.1', port, method, path, headers }, (res) => {
            let text = '';
            res.on('data', (c) => (text += c));
            res.on('end', () => resolveCall({ status: res.statusCode, text }));
        });
        req.on('error', reject);
        if (body !== undefined) req.write(body);
        req.end();
    });
}

describe('startStaticProxy Host/Origin guard and body cap', () => {
    let dist;
    let upstream;
    const upstreamSeen = [];
    let proxy;

    beforeAll(async () => {
        dist = mkdtempSync(join(tmpdir(), 'cbm-proxy-'));
        writeFileSync(join(dist, 'index.html'), '<h1>ok</h1>');
        upstream = http.createServer((req, res) => {
            upstreamSeen.push({ host: req.headers.host, origin: req.headers.origin });
            req.resume();
            req.on('end', () => res.end('{"ok":true}'));
        });
        await new Promise((r) => upstream.listen(0, '127.0.0.1', r));
        proxy = await startStaticProxy({
            distDir: dist,
            upstreamPort: upstream.address().port,
            port: 0,
            maxBodyBytes: 1024,
        });
    });

    afterAll(async () => {
        await proxy.close();
        await new Promise((r) => upstream.close(r));
        rmSync(dist, { recursive: true, force: true });
    });

    it('antwortet 403 bei fremdem Host, bevor etwas weitergereicht wird', async () => {
        const before = upstreamSeen.length;
        for (const path of ['/', '/api/tree', '/rpc']) {
            const r = await call(proxy.port, { path, host: `evil.example:${proxy.port}` });
            expect(r.status, path).toBe(403);
        }
        expect((await call(proxy.port, { path: '/api/tree', host: '127.0.0.1:1' })).status).toBe(403);
        expect(upstreamSeen.length).toBe(before);
    });

    it('antwortet 403 bei fremdem Origin trotz richtigem Host', async () => {
        const r = await call(proxy.port, {
            path: '/api/tree',
            host: `127.0.0.1:${proxy.port}`,
            origin: 'http://evil.example',
        });
        expect(r.status).toBe(403);
    });

    it('laesst richtigen Host durch und schreibt Host/Origin fuer den Upstream um', async () => {
        const page = await call(proxy.port, { host: `localhost:${proxy.port}` });
        expect(page.status).toBe(200);
        const r = await call(proxy.port, {
            path: '/api/tree',
            host: `127.0.0.1:${proxy.port}`,
            origin: `http://127.0.0.1:${proxy.port}`,
        });
        expect(r.status).toBe(200);
        const seen = upstreamSeen.at(-1);
        expect(seen.host).toBe(`127.0.0.1:${upstream.address().port}`);
        expect(seen.origin).toBeUndefined();
    });

    it('begrenzt den Rumpf: 413 ueber dem Limit, 200 darunter', async () => {
        const host = `127.0.0.1:${proxy.port}`;
        const big = await call(proxy.port, { method: 'POST', path: '/rpc', host, body: 'x'.repeat(4096) });
        expect(big.status).toBe(413);
        const small = await call(proxy.port, { method: 'POST', path: '/rpc', host, body: '{"a":1}' });
        expect(small.status).toBe(200);
    });
});
