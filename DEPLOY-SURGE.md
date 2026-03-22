# 用 Surge 一键部署

## 第一次（本机只需做一次）

1. 安装 [Node.js](https://nodejs.org/)（LTS 即可）
2. 在项目根目录打开终端，执行：

```bash
npm install
```

3. 第一次部署时会要求登录 Surge（没有账号会在终端里注册）：

```bash
npm run deploy
```

- **Project path**：直接回车（默认当前目录 `.`）
- **Domain**：可填 `你的名字.surge.sh`，或回车用随机子域名

## 以后每次更新

```bash
npm run deploy
```

若已部署过，Surge 会记住域名，一路回车即可覆盖上传。

## 联系表单（Web3Forms）

网站上线后，把 **正式域名**（例如 `xxx.surge.sh`）加到 Web3Forms 后台的允许域名里，否则提交可能被拦。

## 自定义域名（可选）

在 Surge 后台绑定你的域名，或在项目根目录放 `CNAME` 文件，内容一行写你的域名，详见 [surge.sh 文档](https://surge.sh/help/adding-a-custom-domain)。
