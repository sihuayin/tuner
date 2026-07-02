# Guitar Tuner Web

一个基于 `React + Vite` 的吉他调音器网页。

## 本地开发

```bash
pnpm install
pnpm dev
```

## GitHub Pages 部署

这个项目已经包含 GitHub Pages 的自动部署工作流：

1. 把仓库推到 GitHub。
2. 确保默认分支是 `main`。
3. 在 GitHub 仓库的 `Settings -> Pages` 中，将 `Source` 设为 `GitHub Actions`。
4. 推送到 `main` 后，Actions 会自动构建并发布 `dist/`。

默认工作流假定仓库名是 `tuner`，所以 `vite.config.ts` 中的 Pages 基础路径配置为：

```ts
base: process.env.GITHUB_ACTIONS ? '/tuner/' : '/'
```

如果你的 GitHub 仓库名不是 `tuner`，把这里改成实际仓库名即可，例如仓库名是 `guitar-tuner`：

```ts
base: process.env.GITHUB_ACTIONS ? '/guitar-tuner/' : '/'
```
