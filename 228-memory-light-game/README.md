# 霧裡的燈

給國中八年級（約 13–14 歲）學生的二二八與白色恐怖歷史探索遊戲。

- 技術：Three.js 3D 雨夜校園＋同畫風生成的 2D 角色精靈（2.5D 浮雕立牌）
- 題庫：`data/questions.csv`，共 12 題；每局實際作答 10 題
- 操作：電腦 WASD／方向鍵＋E；手機虛擬搖桿＋觸控按鈕
- 場景：開場、3D 探索關卡、成功結局、失敗結局
- 完整設計與教學說明：見 [`專案報告書.md`](專案報告書.md)（網頁閱讀版：[`專案報告書.html`](專案報告書.html)）

## 本機開啟

因為遊戲會讀取 CSV，請不要直接用 `file://` 開啟 `index.html`。在本資料夾執行：

```bash
python3 -m http.server 8000
```

再開啟 `http://localhost:8000/`。

## GitHub Pages

將本資料夾內容放在 GitHub repository 根目錄，於 repository 的 **Settings → Pages** 選擇從 `main` 分支根目錄發布即可。遊戲不需要 build step。
