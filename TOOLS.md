# Recommended tools for Intent Layer OMP

[Back to the README](README.md) / [Model roles](README.md#model-roles)

**My starting setup is Gortex for code relationships, Hindsight for long-term memory and a language server for each language I use.** All three are optional. Intent Layer uses tools you have configured in OMP. It does not install them or manage their credentials.

## 1. Choose one code intelligence tool

A code graph can answer questions such as "If I change this function, which callers and tests should I check?" Start with one tool to avoid duplicate indexing and overlapping results.

| Tool | OMP support | Best place to start |
|---|---|---|
| [Gortex](https://github.com/zzet/gortex) | The installer recognizes OMP. An external bridge adds lifecycle hooks and graph subagents. | [OMP setup](https://github.com/zzet/gortex/blob/main/docs/agents.md#oh-my-pi) for project or user scope. |
| [codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp) | Its own installer detects OMP and can configure MCP, a skill and graph subagents. | Use its Oh My Pi instructions for a persistent code graph. The [community extension](https://github.com/pashifika/omp-codebase-memory) is optional. |
| [CodeDB](https://github.com/justrach/codedb) | The installer supports OMP registration. | [OMP instructions](https://github.com/justrach/codedb/blob/main/docs/mcp.md#oh-my-pi) for symbol search, outlines and dependency queries. |
| [CodeGraph](https://github.com/colbymchenry/codegraph) | A separate [Pi and OMP adapter](https://github.com/isac322/pi-codegraph) provides an MCP connection. | Check the adapter's Node.js requirements, especially when working across Git worktrees. |
| [code-review-graph](https://github.com/tirth8205/code-review-graph) | General MCP server. An OMP-specific setup was not confirmed. | Use its `code-review-graph serve` command for review context and change impact. |
| [GitNexus](https://github.com/abhigyanpatwari/GitNexus) | General MCP server. An OMP-specific setup was not confirmed. | See [manual MCP configuration](https://github.com/abhigyanpatwari/GitNexus/blob/main/docs/editor-setup.md) for exploring execution flows. |

**MCP** is a standard way for OMP to call external tools. If your chosen installer has already registered its server, skip manual registration. Otherwise follow [OMP's MCP guide](https://github.com/can1357/oh-my-pi/blob/main/site/src/docs/pages/customize/mcp.mdx). These are documented integration routes. Compatibility depends on the versions you install.

**Check it works.** Ask OMP to find the callers of a known function using the graph, then confirm one result in the source. Refresh the index if the result is stale.

## 2. Remember decisions with Hindsight

OMP includes a [Hindsight memory backend](https://github.com/can1357/oh-my-pi/blob/main/docs/memory.md#hindsight-remote-backend). It needs a running [Hindsight service](https://hindsight.vectorize.io/) on your machine or a hosted endpoint. OMP memory is off by default.

1. Start the service or obtain a hosted endpoint.
2. Select Hindsight in OMP's `/settings` and configure its URL and authentication as needed.
3. Review what is retained and where it is stored before using private projects. OMP can retain conversation turns automatically.
4. Test with a harmless fact and check that a later session can recall it.

Use memory for durable facts, preferences and decisions. Verify recalled information against the current code and approved specification. The repository's progress files remain the starting point for unfinished work.

## 3. Enable language servers

The Language Server Protocol (LSP) gives OMP access to editor features such as jump to definition, find references and diagnostics.

| Language | Example server |
|---|---|
| JavaScript or TypeScript | TypeScript Language Server |
| Python | Pyright |
| Rust | rust-analyzer |
| C or C++ | clangd |
| Go | gopls |

Choose the server that matches your project and follow [OMP's language server guide](https://github.com/can1357/oh-my-pi/blob/main/docs/lsp-config.md). Open a file in that language and ask OMP to locate a definition. Check the server status in `/session`.

## Artwork

[View the still image](assets/intent-layer.png) / [View the animated logo](assets/intent-layer.gif)

The illustration uses the OMP mark as a reference. The seven icons illustrate model choices in OMP. OMP handles model selection and routing. The artwork does not imply endorsement or simultaneous execution. The respective owners retain their trademarks.

Grok, Z.ai (GLM), Claude, OpenAI, Kimi, DeepSeek and Muse icons from [Lobe Icons](https://github.com/lobehub/lobe-icons).

<details>
<summary>Lobe Icons license</summary>

```text
MIT License

Copyright (c) 2023 LobeHub

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

</details>
