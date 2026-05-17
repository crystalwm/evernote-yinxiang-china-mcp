# evernote-yinxiang-china-mcp

MCP Server for **印象笔记 (Yinxiang / Evernote China)** — connect Claude Code to your 印象笔记 account with full read, search, create, and update support.

> Why not the official [yxbj-mcp](https://www.npmjs.com/package/yxbj-mcp)? It only supports **saving** notes. This server supports the full CRUD + search that you need for real daily use.

## Features

| Tool                      | Description                            |
| ------------------------- | -------------------------------------- |
| `list_evernote_notebooks` | List all notebooks                     |
| `list_evernote_notes`     | List/search notes with keyword support |
| `count_evernote_notes`    | Count notes by notebook                |
| `read_evernote_note`      | Read a single note's full content      |
| `read_evernote_notes`     | Batch read multiple notes              |
| `create_evernote_note`    | Create a new note                      |
| `update_evernote_note`    | Update an existing note                |

## Quick Start

### 1. Get a Developer Token

- Open [https://dev.yinxiang.com/doc/articles/dev_tokens.php](https://dev.yinxiang.com/doc/articles/dev_tokens.php)
- For production: [https://app.yinxiang.com/api/DeveloperToken.action](https://app.yinxiang.com/api/DeveloperToken.action)
- Log in with your 印象笔记 account, create an app, and copy the Developer Token

token 的有效期比较短，一般是 7 天。

### 2. Configure Claude Code

Add to `~/.claude/.mcp.json`:

```json
{
  "mcpServers": {
    "yinxiang": {
      "command": "npx",
      "args": ["-y", "evernote-yinxiang-china-mcp"],
      "env": {
        "EVERNOTE_API_TOKEN": "your-developer-token-here"
      }
    }
  }
}
```

### 3. Restart Claude Code

Restart Claude Code. On first launch, approve the `yinxiang` MCP server when prompted.

### 4. Try It

```
> 列出我的印象笔记笔记本
> 搜索包含"前端"的笔记
> 帮我总结最近的技术笔记
```

## Manual Installation

If you prefer to install locally:

```bash
mkdir -p ~/.claude/evernote-yinxiang-china-mcp
cd ~/.claude/evernote-yinxiang-china-mcp

# Copy client.mjs and index.mjs from this repo, then:
npm install
```

Then configure `~/.claude/.mcp.json` with the absolute path:

```json
{
  "mcpServers": {
    "yinxiang": {
      "command": "/path/to/node",
      "args": ["/Users/you/.claude/evernote-yinxiang-china-mcp/index.mjs"],
      "env": {
        "EVERNOTE_API_TOKEN": "your-developer-token-here"
      }
    }
  }
}
```

## How It Works

```
Claude Code → .mcp.json → MCP Server → Evernote SDK (china:true) → app.yinxiang.com
```

The key insight: Evernote's official JavaScript SDK has a built-in `china: true` option. When enabled, all API requests route to `app.yinxiang.com` instead of `www.evernote.com`. This project is a thin wrapper around [evernote-mcp-server](https://github.com/yasuhiroki/evernote-mcp-server) with that one critical flag.

```javascript
// The one-line difference that makes it work with 印象笔记:
new Evernote.Client({ token, china: true, sandbox: false });
//                       ^^^^^^^^^^
```

## Prerequisites

- Node.js >= 18
- 印象笔记 account
- macOS / Linux (Windows should work but is untested)

## Troubleshooting

**Connection failed?**

```bash
cd ~/.claude/evernote-yinxiang-china-mcp
EVERNOTE_API_TOKEN="your-token" node -e "
import Evernote from 'evernote';
const c = new Evernote.Client({ token: process.env.EVERNOTE_API_TOKEN, china: true, sandbox: false });
c.getNoteStore().listNotebooks().then(n => console.log('OK, ' + n.length + ' notebooks')).catch(e => console.error('FAIL:', e.message));
"
```

**Token expired?** Get a new one from [dev.yinxiang.com](https://dev.yinxiang.com) and update `.mcp.json`.

## License

MIT
