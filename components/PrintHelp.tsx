"use client";

import { useState } from "react";
import type { PrintMaterial } from "@/lib/print-shop";

/** 白話的材質說明，依材質代碼對應（後台改了材質名稱也找得到）。 */
export const materialHelp: Record<string, string> = {
  BC02: "最多人選。表面霧面、不反光，顏色和文字都很清楚，正反面都好印。不知道選什麼就選它。",
  BC01: "最便宜的基本款，適合大量發送、活動傳單式的名片。",
  BC03: "表面有水彩紙的紋路，摸起來有手感，適合手繪、文青、插畫風格。紋路會讓很細的線條和很小的字比較不銳利。",
  BC04: "有細緻布紋的質感紙，看起來比較高級、典雅。和水彩紙一樣，太細的線和太小的字較不清楚。",
  BC05: "偏白的平滑卡紙，顏色乾淨，適合簡約、商務風格。",
  BC06: "塑膠材質，完全防水、弄濕也不會破，適合餐飲、戶外、常會碰到水的場合。滿版照片的顏色可能和螢幕上稍有差異。",
  BC07: "比一般象牙卡更厚、更挺，拿在手上有份量，適合想要質感的品牌。",
  BC08: "表面有閃亮的珠光效果，很吸睛。因為會反光，QR code 建議印大一點並先用手機試掃。"
};

export const aiPrompt = (vertical: boolean) => `請幫我把這張名片圖片重新調整成可以直接印刷的尺寸：
・${vertical ? "直式 56×92 mm，輸出 661×1087 像素" : "橫式 92×56 mm，輸出 1087×661 像素"}（300 dpi）
・背景顏色或圖案要延伸到圖片最邊緣，滿版、不要留白邊
・所有文字、Logo、QR code 都要離四邊至少 3 mm（約 35 像素），不要貼邊
・內容和設計維持不變，只調整版面和尺寸
・只要平面的名片本身，不要加裁切線、陰影、桌面背景或立體展示效果`;

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

function PromptBox({ vertical }: { vertical: boolean }) {
  const [msg, setMsg] = useState("");
  const text = aiPrompt(vertical);
  return <div className="print-prompt">
    <div className="print-prompt-head">
      <b>{vertical ? "直式名片用" : "橫式名片用"}</b>
      <button type="button" className="btn-secondary print-mini" onClick={async () => setMsg(await copyText(text) ? "已複製，貼到 AI 對話框就可以了。" : "請手動選取下面的文字複製。")}>複製提示詞</button>
    </div>
    <pre>{text}</pre>
    {msg && <p className="print-prompt-msg" role="status">{msg}</p>}
  </div>;
}

/** 尺寸不對時怎麼改。上方教學和上傳區都會用到。 */
export function PrintSizeHelp() {
  return <div className="print-help-body">
    <h4>正確尺寸</h4>
    <table className="print-help-table">
      <thead><tr><th></th><th>橫式</th><th>直式</th></tr></thead>
      <tbody>
        <tr><td>有多留邊（建議）</td><td>92×56 mm<br /><small>1087×661 像素</small></td><td>56×92 mm<br /><small>661×1087 像素</small></td></tr>
        <tr><td>剛好名片大小</td><td>90×54 mm<br /><small>1063×638 像素</small></td><td>54×90 mm<br /><small>638×1063 像素</small></td></tr>
      </tbody>
    </table>
    <p>只要記得一件事：<b>文字、Logo、QR code 都要放在藍框裡面</b>。上傳後預覽圖上會畫出紅線和藍框，紅線是裁切的位置，紅線外面會被切掉；藍框裡面的東西一定不會被切到。</p><p>「多留邊」的意思是背景顏色往外多畫 1 mm，裁切時切掉的是這一圈背景，名片邊緣就不會露出白邊。</p>

    <h4>方法一：請 AI 幫你重新調整（用 AI 做的圖最推薦）</h4>
    <p>把原本的名片圖片傳給 ChatGPT、Gemini 等 AI，再貼上下面的提示詞：</p>
    <PromptBox vertical={false} />
    <PromptBox vertical />
    <p className="print-help-note">AI 不一定會給剛好的像素，只要比例差不多就可以；上傳後看預覽，文字都在藍色框裡面就沒問題。</p>

    <h4>方法二：用 Canva 補救（免費）</h4>
    <ol>
      <li>打開 Canva（網頁或 App），按「建立設計」→「自訂尺寸」。</li>
      <li>單位選「公釐（mm）」，橫式填 寬 92、高 56（直式填 寬 56、高 92），按「建立新設計」。</li>
      <li>把你的名片圖上傳，拖進畫面，拉大到<b>蓋滿整個白色區域</b>。</li>
      <li>看一下四邊，文字如果太靠邊，就把圖片稍微縮小，或在背景補上同樣的底色。</li>
      <li>右上角「分享」→「下載」，檔案類型選 <b>PNG</b>，下載後上傳到這裡。</li>
    </ol>

    <h4>方法三：用手機直接裁切</h4>
    <ul>
      <li><b>iPhone</b>：相片 → 編輯 → 裁切 → 右上角比例按鈕選 <b>5:3</b>（直式名片把方向轉成直的），框好後按完成。</li>
      <li><b>Android</b>：相簿多半沒有接近的比例，建議用上面的 Canva 方法。</li>
      <li>裁切會切掉邊緣，裁之前確認文字沒有太靠邊。圖片最短的一邊至少要 600 像素，太小印出來會模糊。</li>
    </ul>
    <p className="print-help-note"><b>請自行確認圖檔尺寸與文字位置，我們會依照你上傳的圖檔直接印刷，不另外修改或檢查稿件。</b></p>
  </div>;
}

/** 「選材質」上方的教學。 */
export function PrintHelp({ materials }: { materials: PrintMaterial[] }) {
  const known = materials.filter(m => materialHelp[m.code]);
  return <details className="print-help">
    <summary>第一次訂名片？看這裡：材質怎麼選、圖片尺寸怎麼做</summary>
    <div className="print-help-body">
      <h4>材質怎麼選</h4>
      <dl className="print-help-materials">
        {known.map(m => <div key={m.code}><dt>{m.name}</dt><dd>{materialHelp[m.code]}</dd></div>)}
      </dl>
      <h4>單面還是雙面</h4>
      <p><b>單面</b>只印正面，背面是白的，比較便宜。<b>雙面</b>正反面都印，背面可以放地址、QR code、營業時間或 LOGO。選雙面就要上傳正面、背面兩張圖。</p>
      <h4>數量怎麼選</h4>
      <p>一盒 100 張。第一次做或還在試，選 200 張；常常要發、或店裡要擺，選 300、500 張比較划算，每張更便宜。</p>
    </div>
    <details className="print-help print-help-inner">
      <summary>圖片尺寸不對怎麼辦？（附 AI 提示詞）</summary>
      <PrintSizeHelp />
    </details>
  </details>;
}
