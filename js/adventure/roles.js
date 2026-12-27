// 役割ごとの設定。役割を増やすときは ROLES に1つ足すだけで動く。
// 任務は「入口」だけを用意し、中身（何を見つけるか）はユーザーに委ねる。

const q = encodeURIComponent;

// 調査道具（外部サイトへのリンク）
export const TOOLS = {
  wiki: (s) => ({ label: "Wikipediaで調べる", url: `https://ja.wikipedia.org/w/index.php?search=${q(s)}` }),
  wikiRandom: () => ({ label: "Wikipediaおまかせ表示", url: "https://ja.wikipedia.org/wiki/Special:Random" }),
  map: (s) => ({ label: "地図で探す", url: `https://www.google.com/maps/search/${q(s)}` }),
  gsi: () => ({ label: "地理院地図", url: "https://maps.gsi.go.jp/" }),
  konjaku: () => ({ label: "今昔マップ（昔の地図）", url: "https://ktgis.net/kjmapw/" }),
  image: (s) => ({ label: "画像を見る", url: `https://www.google.com/search?tbm=isch&q=${q(s)}` }),
  video: (s) => ({ label: "映像を探す", url: `https://www.youtube.com/results?search_query=${q(s)}` }),
  search: (s) => ({ label: "Webで検索", url: `https://www.google.com/search?q=${q(s)}` }),
};

const PREFS = [
  "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県", "茨城県", "栃木県", "群馬県",
  "埼玉県", "千葉県", "東京都", "神奈川県", "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県",
  "岐阜県", "静岡県", "愛知県", "三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県",
  "鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県", "福岡県",
  "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県",
];

export const ROLES = {
  detective: {
    name: "探偵",
    greeting: "今夜のあなたは、探偵です。",
    mission: "事件",
    notebook: "捜査ファイル",
    finding: "見つけた手がかり",
    question: "残った謎",
    tool: "捜査道具",
    start: "捜査を始める",
    codename: ["霧", "鍵", "影", "針", "鏡", "灯", "砂", "糸"],
    words: {
      pref: PREFS,
      odd: ["読み方が想像できない地名", "同じ名前が近くに2つある地名", "動物の名前が入った地名", "数字が入った地名", "今はない川や池の名前が残る地名"],
      era: ["江戸時代", "明治時代", "大正時代", "昭和初期", "平安時代"],
      thing: ["消えた村", "移された神社", "幻の鉄道計画", "名前だけ残った城", "理由のわからない境界線"],
    },
    templates: [
      {
        title: "{pref}・地名の謎",
        brief: "{pref}で「{odd}」をひとつ見つけ出せ。",
        tools: (w) => [TOOLS.map(`${w.pref} 地名`), TOOLS.wiki(`${w.pref}の地名`), TOOLS.konjaku()],
        questions: ["なぜその名前になったのか、仮説を3つ立てるなら？", "周りの地名との共通点は？"],
      },
      {
        title: "{era}の未解決事件",
        brief: "{era}の出来事で、はっきり理由がわかっていないものを探し出せ。",
        tools: (w) => [TOOLS.wiki(`${w.era} 謎`), TOOLS.search(`${w.era} 原因 不明`)],
        questions: ["当時の人はどう説明していたか？", "あなたの推理は？"],
      },
      {
        title: "「{thing}」の行方",
        brief: "日本のどこかにある「{thing}」の記録を追え。",
        tools: (w) => [TOOLS.search(w.thing), TOOLS.wiki(w.thing), TOOLS.konjaku()],
        questions: ["今その場所はどうなっている？", "記録から消えた理由は？"],
      },
      {
        title: "偶然の依頼人",
        brief: "おまかせ表示で開いた記事が、今夜の依頼人だ。記事の中の「説明されていない部分」を探せ。",
        tools: () => [TOOLS.wikiRandom()],
        questions: ["この記事を書いた人が知らなかったことは何だろう？", "別の記事とつながる手がかりは？"],
      },
    ],
    followUp: { title: "謎の続き", brief: "前回残った謎「{seed}」を、もう一度追え。" },
  },

  explorer: {
    name: "探検家",
    greeting: "今夜のあなたは、探検家です。",
    mission: "遠征",
    notebook: "探検日誌",
    finding: "見つけたもの",
    question: "まだ行っていない場所",
    tool: "探検道具",
    start: "出発する",
    codename: ["北極星", "羅針盤", "等高線", "灯台", "峠", "岬", "源流", "島影"],
    words: {
      pref: PREFS,
      feature: ["名前のない小さな島", "不自然にまっすぐな道", "山奥にぽつんとある建物", "丸い形の集落", "地図上で途切れている道", "川が急に曲がる場所", "海岸にある謎の人工物"],
      dir: ["いちばん北の", "いちばん南の", "いちばん東の", "いちばん西の", "いちばん標高の高い", "いちばん人里離れた"],
      world: ["砂漠", "氷河", "熱帯雨林", "火山島", "高原の村", "大河の河口"],
    },
    templates: [
      {
        title: "{pref}・航空写真の旅",
        brief: "{pref}の航空写真を飛び回り、「{feature}」を見つけよ。",
        tools: (w) => [TOOLS.map(w.pref), TOOLS.gsi()],
        questions: ["それは何のためにあるのか？", "そこへ行くには、どんな道をたどる？"],
      },
      {
        title: "{pref}の果て",
        brief: "{pref}の{dir}場所を探し、そこに何があるか確かめよ。",
        tools: (w) => [TOOLS.map(w.pref), TOOLS.wiki(w.pref)],
        questions: ["そこに暮らす人はいる？", "昔の地図では、どうなっていた？"],
      },
      {
        title: "地球の裏側・{world}",
        brief: "世界のどこかの「{world}」に降り立ち、地図とストリートビューで歩き回れ。",
        tools: (w) => [TOOLS.map(w.world), TOOLS.image(w.world), TOOLS.video(`${w.world} 散歩`)],
        questions: ["そこで暮らすなら、何が必要？", "日本と似ているところは？"],
      },
    ],
    followUp: { title: "次の目的地", brief: "前回の日誌に残した「{seed}」へ向かえ。" },
  },

  researcher: {
    name: "研究者",
    greeting: "今夜のあなたは、研究者です。",
    mission: "調査",
    notebook: "観測ログ",
    finding: "観測したこと",
    question: "新しく生まれた問い",
    tool: "観測機器",
    start: "観測を始める",
    codename: ["深淵", "軌道", "胞子", "潮汐", "極光", "結晶", "重力", "共鳴"],
    words: {
      field: ["深海", "宇宙", "南極", "地底", "微生物", "火山", "雲", "渡り鳥", "粘菌", "鉱物"],
      angle: ["まだわかっていないこと", "最近の発見", "意外な事実", "いちばん極端な例"],
      object: ["土星の衛星", "深海魚", "クマムシ", "オーロラ", "ブラックホール", "化石", "雪の結晶", "発光生物"],
    },
    templates: [
      {
        title: "{field}の空白",
        brief: "「{field}」について、「{angle}」をひとつ見つけ出せ。",
        tools: (w) => [TOOLS.wiki(w.field), TOOLS.search(`${w.field} ${w.angle}`), TOOLS.video(w.field)],
        questions: ["それがわかると、何が変わる？", "あなたの仮説は？"],
      },
      {
        title: "標本番号・{object}",
        brief: "「{object}」の画像や映像を観察し、誰も話題にしていない特徴を記録せよ。",
        tools: (w) => [TOOLS.image(w.object), TOOLS.video(w.object), TOOLS.wiki(w.object)],
        questions: ["なぜその形・色なのか？", "似ているものは何？"],
      },
    ],
    followUp: { title: "追加調査", brief: "前回のログに残った問い「{seed}」を調べよ。" },
  },
};
