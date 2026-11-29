# 开发与发布

Node.js 24、pnpm 11。素材和音效均在仓库内，构建不依赖个人电脑路径。

```sh
pnpm install --frozen-lockfile
pnpm check:repo
pnpm test
pnpm typecheck
pnpm build
pnpm start
```

- `src/main/`：透明窗口、托盘、窗口探测与输入事件。
- `src/core/`：动作状态、重力、吸附与睡眠规则。
- `src/renderer/`：图像、动画和鼠标交互。
- `assets/`：角色源图与五个叫声音效。
- `tests/`：互动和动作规则回归测试。
- `docs/images/`：README 的展示素材。

本地打包：Windows 用 `pnpm package:win`；Mac 用 `pnpm package:mac`。安装包写入 `release/`，不提交安装包、构建产物或依赖目录。

发布：增加 `package.json` 版本号并推送到 `main`；Actions 会分别测试与构建 Windows、macOS，然后创建 Release。也可手动运行 `Build desktop pet`。使用 GitHub 的短期 token，不保存个人 token；同一个版本的 Release 不会自动覆盖。

macOS 安装包为临时签名测试版，不代表完成 Apple 公证或 Mac 实机交互验证。正式分发可接入 Developer ID 签名与公证，凭证只能存入 GitHub Secrets。
