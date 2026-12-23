# 聖誕信：上線步驟

## 1. 確認名字（已設定好）
目前寄件人是 **AA**、收件人是 **BB**。要改的話：
- `app.js` 最上面的 `CONFIG`：`sender`（你）、`recipient`（朋友）
- `index.html` 的 `og:title`：LINE 預覽卡標題（現在是「🎁你收到了一份來自  的禮物」）


## 2. 放上 GitHub Pages
1. GitHub → New repository，名稱例如 `christmas`，設為 **Public**
2. 上傳這些檔案（直接拖進網頁的 "uploading an existing file"）：
   `index.html`、`style.css`、`app.js`、整個 `assets/` 資料夾
   （`mian.html`、`README-deploy.md`、`og-src/` 不用傳）
3. repo 的 Settings → Pages → Source 選 **Deploy from a branch**，Branch 選 `main`、資料夾選 `/ (root)` → Save
4. 等 1～2 分鐘，網址會是：`https://你的帳號.github.io/christmas/`

> repo 名稱如果不是 `christmas`，下面第 3 步兩個網址裡的 `christmas` 也要換成你的 repo 名稱。

## 3. 設定預覽卡網址（必做）
在 `index.html` 把這兩行的 `YOUR-NAME` 換成你的 GitHub 帳號，再重新上傳 `index.html`：
```html
<meta property="og:image" content="https://YOUR-NAME.github.io/christmas/assets/og-image.png">
<meta property="og:url" content="https://YOUR-NAME.github.io/christmas/">
```
沒換的話，LINE 預覽卡不會有圖。

## 4. 傳出前檢查
- [ ] 用手機開正式網址，走完一次：拆信封 → 填回條 → 寄出 → 存圖
- [ ] 原諒程度往下拉，放手會彈回 100%
- [ ] 存圖按鈕會跳出分享選單或下載圖片
- [ ] **先傳給自己**（LINE「Keep 筆記」或自己的群組），確認預覽卡有圖、有標題，圖片重要的字沒被裁掉
- [ ] 要傳給朋友的網址**不要**帶 `#p2`、`#p3`

## 5. 傳給朋友
傳這個網址（後面那段會讓 LINE 用手機瀏覽器開，存圖比較順）：
```
https://你的帳號.github.io/christmas/?openExternalBrowser=1
```

- LINE 會快取預覽卡：如果已經傳過一次之後才改圖或標題，在網址後面加 `&v=2` 讓它重抓。

## 小工具
- 網址後面加 `#p2` 或 `#p3` 可以直接看第 2、3 頁（只是方便你預覽，朋友不會看到）。
- 回條裡的資料只存在對方的瀏覽器頁面中，沒有送到任何地方；你只會收到對方存圖後傳給你的圖片。
