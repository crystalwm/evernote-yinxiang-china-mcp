#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import Client from './client.mjs';

const client = new Client();

const server = new McpServer({
  name: "印象笔记-Yinxiang",
  version: "1.0.0"
});

server.registerTool(
  "list_evernote_notebooks",
  {
    description: "列出印象笔记中所有笔记本的标题和 GUID",
    inputSchema: {},
    outputSchema: z.object({
      notebooks: z.array(z.object({
        guid: z.string(),
        title: z.string()
      }))
    })
  },
  async () => {
    const notebooks = await client.listNotebooks();
    const structuredContent = {
      notebooks: notebooks.map((n) => ({ guid: n.guid, title: n.name }))
    };
    return {
      content: [{ type: "text", text: JSON.stringify(structuredContent) }],
      structuredContent
    };
  }
);

server.registerTool(
  "list_evernote_notes",
  {
    description: "列出印象笔记中的笔记标题和 GUID。"
      + "支持以下筛选参数："
      + "notebookGuid: 笔记本 GUID"
      + "words: 搜索关键词，支持 Evernote 搜索语法"
      + "offset: 分页偏移量"
      + "maxNotes: 最大返回条数",
    inputSchema: {
      notebookGuid: z.string().optional(),
      order: z.number().optional(),
      ascending: z.boolean().optional(),
      words: z.string().optional(),
      tagGuids: z.array(z.string()).optional(),
      timeZone: z.string().optional(),
      inactive: z.boolean().optional(),
      emphasized: z.string().optional(),
      includeAllReadableNotebooks: z.boolean().optional(),
      offset: z.number().optional(),
      maxNotes: z.number().optional(),
    },
    outputSchema: z.object({
      notes: z.array(z.object({
        guid: z.string(),
        title: z.string()
      }))
    })
  },
  async (input) => {
    const notes = await client.listNotes(input);
    const structuredContent = {
      notes: notes.map((n) => ({ guid: n.guid, title: n.title }))
    };
    return {
      content: [{ type: "text", text: JSON.stringify(structuredContent) }],
      structuredContent
    };
  }
);

server.registerTool(
  "count_evernote_notes",
  {
    description: "统计符合条件的笔记数量",
    inputSchema: {
      notebookGuid: z.string().optional(),
      words: z.string().optional(),
      inactive: z.boolean().optional(),
      withTrash: z.boolean().optional(),
    },
  },
  async (input) => {
    const counts = await client.countNotes(input);
    const lines = [];
    let total = 0;
    if (Object.keys(counts.notebookCounts).length > 0) {
      lines.push('notebookCounts:');
      for (const [k, v] of Object.entries(counts.notebookCounts)) {
        lines.push(`- ${k}: ${v}`);
        total += v;
      }
    }
    if (Object.keys(counts.tagCounts).length > 0) {
      lines.push('tagCounts:');
      for (const [k, v] of Object.entries(counts.tagCounts)) {
        lines.push(`- ${k}: ${v}`);
        total += v;
      }
    }
    if (counts.trashCount > 0) {
      lines.push(`trashCount: ${counts.trashCount}`);
      total += counts.trashCount;
    }
    lines.push(`totalNotes: ${total}`);
    return {
      content: lines.map(line => ({ type: 'text', text: line }))
    };
  }
);

server.registerTool(
  "read_evernote_note",
  {
    description: "读取指定笔记的完整内容（支持 ENML/HTML 格式）",
    inputSchema: { guid: z.string() },
  },
  async ({ guid }) => {
    const content = await client.getNoteContent(guid);
    return {
      content: [{ type: "text", text: content }]
    };
  }
);

server.registerTool(
  "read_evernote_notes",
  {
    description: "批量读取多篇笔记内容",
    inputSchema: { guids: z.array(z.string()) },
  },
  async ({ guids }) => {
    const results = await client.readNoteContents(guids);
    return {
      content: results.map(result => ({
        type: "text",
        text: result.error
          ? `# ${result.guid} 读取失败\n\n${result.error}`
          : `# ${result.guid}\n\n${result.content}`,
      }))
    };
  }
);

server.registerTool(
  "create_evernote_note",
  {
    description: "创建一篇新的印象笔记。内容格式为 ENML（Evernote Markup Language）",
    inputSchema: {
      title: z.string(),
      content: z.string(),
      notebookGuid: z.string().optional(),
    },
  },
  async ({ title, content, notebookGuid }) => {
    const note = await client.createNote({ title, content, notebookGuid });
    return {
      content: [{ type: "text", text: `笔记已创建：${note.title} (GUID: ${note.guid})` }]
    };
  }
);

server.registerTool(
  "update_evernote_note",
  {
    description: "更新一篇已有的印象笔记",
    inputSchema: {
      guid: z.string(),
      title: z.string().optional(),
      content: z.string().optional(),
      notebookGuid: z.string().optional(),
    },
  },
  async ({ guid, title, content, notebookGuid }) => {
    const note = await client.updateNote({ guid, title, content, notebookGuid });
    return {
      content: [{ type: "text", text: `笔记已更新：${note.title} (GUID: ${note.guid})` }]
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);