#!/usr/bin/env node
// PreToolUse guard for the 8x assessment repo. Adapted from the mePro plugin guard.
// Exit 2 = block (stderr is shown to Claude), 0 = allow. It only runs inside this project
// because it is registered in this project's .claude/settings.json.

const BASH_RULES = [
  [/\bgit\b[^|;&]*\badd\s+(-A\b|--all\b|\.(\s|$)|\*)/,
    'blanket git add: stage explicit paths so a .env or key file can never slip into a commit.'],
  [/\bgit\b[^|;&]*\bpush\b[^|;&]*(--force\b|-f\b|--force-with-lease\b)/,
    'force push: the Git history is part of what 8x reviews. Never rewrite pushed history.'],
  [/\bgit\b[^|;&]*\b(commit|add)\b[^|;&]*--no-verify\b/,
    '--no-verify skips the safety checks. Fix the failing check instead.'],
  [/\bsupabase\s+db\s+reset\b[^|;&]*--linked\b|\bsupabase\s+db\s+push\b[^|;&]*--include-all\b/,
    'destructive command against the linked (live) Supabase project. Ask Abdullah first.'],
  [/\bstripe\b[^|;&]*\s--live\b|\bsk_live_/,
    'live Stripe mode: this assessment uses Stripe test mode only.'],
  [/\brm\s+-[a-z]*r[a-z]*f?\s+(\/|~|\$HOME|[A-Za-z]:[\\/]?)(\s|$)/i,
    'recursive delete of a root or home folder.'],
];

const READER = /\b(cat|type|head|tail|less|more|bat|strings|xxd|od|grep|rg|awk|sed|findstr|select-string|get-content|gc|cp|copy|mv|move|scp|curl)\b/i;
const SECRET = /(^|[\s"'/\\=])\.env(\.[\w-]+)?\b|\.pem\b|\.key\b|id_rsa|id_ed25519|service[-_]?account[^\s]*\.json/i;
const EXAMPLE = /\.env\.(example|sample|template)\b/i;
const PRINT_ENV = /^\s*(env|printenv|set)\s*$|\bprintenv\b|\bGet-ChildItem\s+env:|\bvercel\s+env\s+pull\b/i;

function decide(input) {
  const tool = input.tool_name || '';
  const ti = input.tool_input || {};

  if (tool === 'Bash' || tool === 'PowerShell') {
    const cmd = String(ti.command || '');
    for (const [re, why] of BASH_RULES) if (re.test(cmd)) return why;
    if (PRINT_ENV.test(cmd))
      return 'printing or pulling environment variables would expose secrets. Ask Abdullah to set or check them.';
    if (READER.test(cmd) && SECRET.test(cmd) && !EXAMPLE.test(cmd))
      return 'reading or copying a secret file (.env, keys). Use .env.example for names only.';
    return null;
  }

  if (tool === 'Read' || tool === 'Edit' || tool === 'Write' || tool === 'MultiEdit') {
    const p = String(ti.file_path || ti.path || '');
    const name = p.split(/[/\\]/).pop() || '';
    if ((/^\.env(\.|$)/i.test(name) && !EXAMPLE.test(name)) || /\.(pem|key)$/i.test(name) || /^id_(rsa|ed25519)/i.test(name))
      return 'secret file (.env, keys). Use .env.example for names only; Abdullah sets real values.';
    if (tool !== 'Read') {
      const body = String(ti.content || ti.new_string || '');
      if (/\b(sk_live_|sk_test_[A-Za-z0-9]{20,}|whsec_[A-Za-z0-9]{20,}|phc_[A-Za-z0-9]{20,}|eyJhbGciOi[A-Za-z0-9_-]{40,})/.test(body))
        return 'this edit contains what looks like a real key or token. Read it from process.env instead.';
    }
  }

  // Grep prints matching lines, so pointing it at a secret file reads the secret.
  if (tool === 'Grep') {
    const name = String(ti.path || '').split(/[/\\]/).pop() || '';
    const glob = String(ti.glob || '');
    const secretPath = (/^\.env(\.|$)/i.test(name) && !EXAMPLE.test(name)) || /\.(pem|key)$/i.test(name) || /^id_(rsa|ed25519)/i.test(name);
    // Matches .env*, *.pem, *.key and brace lists such as *.{pem,key}.
    const secretGlob = /[.{,]\s*(env|pem|key)\b|id_rsa|id_ed25519/i.test(glob) && !EXAMPLE.test(glob);
    if (secretPath || secretGlob)
      return 'searching inside a secret file (.env, keys). Use .env.example for names only; Abdullah sets real values.';
  }
  return null;
}

module.exports = { decide };

if (require.main === module) {
  let raw = '';
  process.stdin.on('data', (c) => (raw += c));
  process.stdin.on('end', () => {
    let input;
    try { input = JSON.parse(raw); } catch { process.exit(0); }
    const why = decide(input);
    if (why) {
      process.stderr.write(`BLOCKED by the 8x project guard: ${why}\n`);
      process.exit(2);
    }
    process.exit(0);
  });
}
