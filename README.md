# GPT 使用问题与避坑手册

在线访问：https://llibetter.github.io/gpt-faq/

由 [@SiliconGooseX](https://x.com/SiliconGooseX) 长期维护的 ChatGPT / GPT 常见问题速查站，配合 X 置顶合集帖同步更新。

## 如何新增或修改内容

所有问答数据集中在 [`data/faq.json`](./data/faq.json) 中，网页会自动读取渲染：

1. **绑定 X 置顶帖**：发完 X 置顶主帖后，把帖子链接填进 `meta.pinnedPostUrl`，页面顶部会自动出现直达横幅。
2. **新增问题**：在 `items` 数组里追加一条对象（`id` 用英文短横线命名，会直接成为 `#id` 直达锚点）。
3. **关联 X 单楼讨论**：把对应楼层的 X 推文链接填进该条目的 `xUrl`，卡片底部会自动显示「X 讨论楼」按钮。
4. **同步更新时间**：每次修改后更新 `meta.lastUpdated` 和对应条目的 `updatedAt`，推送到 `main` 分支后 GitHub Pages 会自动刷新。
