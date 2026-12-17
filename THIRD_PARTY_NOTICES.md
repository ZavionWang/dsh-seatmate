# 第三方参考声明

本项目（`dsh-seatmate` / Seatmate）的 API 用法与界面接入方式参考了以下项目；实现为本项目自行编写。

## DSH 官方文档与模板

- DeepSeek Harness `dsh-doc` 自带插件模板与参考文档（`host-plugin.md`、`ui-plugin.md`、`artwork.md` 等）。
- `@deepseek-ai/dsh-client-ui-sidechat`（实验包 README / 源码），用于理解右栏会话 Tab 与资源机制。

## dsh-side-chat

- 仓库：<https://github.com/BlakrPander/dsh-side-chat>
- 用途：参考其 Host `ctx.agents.create` + 共享 `/api` fetch 路由 + 自有右栏资源/Tab 的整体接入模式。
- 许可证：MIT（原文如下）。

```text
MIT License

Copyright (c) 2026 BlakrPander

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
