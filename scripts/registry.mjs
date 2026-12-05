#!/usr/bin/env node
/**
 * MCP Registry 重发（2026-12-04）：GitHub token 换 JWT → 发布 server.json。
 * 前提：server.json 的 version 对应的 npm 版本必须已正式发布（Approve 之后），
 * 否则 Registry 拉不到包会 400。用法：node scripts/registry.mjs
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const runQuiet = (cmd, opts = {}) => execSync(cmd, { encoding: 'utf-8', ...opts }).trim();

const token = runQuiet(`grep '^GH_OSS_TOKEN=' "${process.env.HOME}/Desktop/东森文化/dongsenarc.com/cloudflare-worker/.keys-mingjing" | cut -d= -f2`);
if (!token) { console.error('找不到 GH_OSS_TOKEN'); process.exit(1); }

const server = JSON.parse(fs.readFileSync('server.json', 'utf-8'));
console.log(`▸ 发布 ${server.name}@${server.version}`);

const authOut = runQuiet(`curl -s -X POST https://registry.modelcontextprotocol.io/v0.1/auth/github-at -H "Content-Type: application/json" -d '{"github_token":"${token}"}'`);
const jwt = JSON.parse(authOut).registry_token;
if (!jwt) { console.error('JWT 换取失败:', authOut.slice(0, 300)); process.exit(1); }
console.log('✓ JWT 已换取');

const pubOut = runQuiet(`curl -s -X POST https://registry.modelcontextprotocol.io/v0.1/publish -H "Authorization: Bearer ${jwt}" -H "Content-Type: application/json" -d @server.json`);
if (pubOut.includes('"status":"published"') || pubOut.includes('"version"')) {
  console.log('✓ Registry 已发布:', pubOut.slice(0, 200));
} else {
  console.error('发布失败:', pubOut.slice(0, 500));
  process.exit(1);
}
