/* ガーデンプランナー: 地域・植物データ
 * 栽培時期は「遅霜の目安日」からの日数で持ち、地域区分ごとに自動でずらします。
 * いずれも家庭菜園の一般的な目安で、品種・年・場所によって前後します。 */
(function () {
  // 地域区分（種袋などでよく使われる区分の目安）
  // frost: 遅霜の心配がなくなる目安 [月, 日] / fall: 秋の初霜の目安
  const ZONES = {
    kanchi:    { name: '寒地',   frost: [5, 20], fall: [10, 10], note: '北海道など。夏が短く、植え付けは5月下旬から。' },
    kanreichi: { name: '寒冷地', frost: [5, 1],  fall: [10, 25], note: '東北・北陸・長野など。植え付けは5月上旬から。' },
    chukanchi: { name: '中間地', frost: [4, 15], fall: [11, 15], note: '関東〜近畿・中国など。夏野菜の植え付けはゴールデンウィーク前後。' },
    danchi:    { name: '暖地',   frost: [3, 31], fall: [11, 30], note: '四国・九州など。春が早く、秋も長く収穫できます。' },
    anettai:   { name: '亜熱帯', frost: [1, 25], fall: null,     note: '沖縄など。霜の心配はほぼなく、真夏の暑さに弱い野菜は冬〜春に育てます。', noFrost: true }
  };

  // [JISコード, 名前, 県庁所在地の緯度, 地域区分]
  const PREFS = [
    [1, '北海道', 43.06, 'kanchi'], [2, '青森県', 40.82, 'kanreichi'], [3, '岩手県', 39.70, 'kanreichi'],
    [4, '宮城県', 38.27, 'kanreichi'], [5, '秋田県', 39.72, 'kanreichi'], [6, '山形県', 38.24, 'kanreichi'],
    [7, '福島県', 37.75, 'kanreichi'], [8, '茨城県', 36.34, 'chukanchi'], [9, '栃木県', 36.57, 'chukanchi'],
    [10, '群馬県', 36.39, 'chukanchi'], [11, '埼玉県', 35.86, 'chukanchi'], [12, '千葉県', 35.61, 'chukanchi'],
    [13, '東京都', 35.69, 'chukanchi'], [14, '神奈川県', 35.45, 'chukanchi'], [15, '新潟県', 37.90, 'kanreichi'],
    [16, '富山県', 36.70, 'kanreichi'], [17, '石川県', 36.59, 'kanreichi'], [18, '福井県', 36.07, 'kanreichi'],
    [19, '山梨県', 35.66, 'chukanchi'], [20, '長野県', 36.65, 'kanreichi'], [21, '岐阜県', 35.39, 'chukanchi'],
    [22, '静岡県', 34.98, 'chukanchi'], [23, '愛知県', 35.18, 'chukanchi'], [24, '三重県', 34.73, 'chukanchi'],
    [25, '滋賀県', 35.00, 'chukanchi'], [26, '京都府', 35.02, 'chukanchi'], [27, '大阪府', 34.69, 'chukanchi'],
    [28, '兵庫県', 34.69, 'chukanchi'], [29, '奈良県', 34.69, 'chukanchi'], [30, '和歌山県', 34.23, 'chukanchi'],
    [31, '鳥取県', 35.50, 'chukanchi'], [32, '島根県', 35.47, 'chukanchi'], [33, '岡山県', 34.66, 'chukanchi'],
    [34, '広島県', 34.40, 'chukanchi'], [35, '山口県', 34.19, 'chukanchi'], [36, '徳島県', 34.07, 'danchi'],
    [37, '香川県', 34.34, 'danchi'], [38, '愛媛県', 33.84, 'danchi'], [39, '高知県', 33.56, 'danchi'],
    [40, '福岡県', 33.61, 'danchi'], [41, '佐賀県', 33.25, 'danchi'], [42, '長崎県', 32.74, 'danchi'],
    [43, '熊本県', 32.79, 'danchi'], [44, '大分県', 33.24, 'danchi'], [45, '宮崎県', 31.91, 'danchi'],
    [46, '鹿児島県', 31.56, 'danchi'], [47, '沖縄県', 26.21, 'anettai']
  ].map(([id, name, lat, zone]) => ({ id, name, lat, zone }));

  // 郵便番号の上3桁 → 都道府県（範囲の下限, 上限, JISコード）
  const POSTAL = [
    [1, 9, 1], [10, 19, 5], [20, 29, 3], [30, 39, 2], [40, 99, 1],
    [100, 209, 13], [210, 259, 14], [260, 299, 12], [300, 319, 8], [320, 329, 9],
    [330, 369, 11], [370, 379, 10], [380, 399, 20], [400, 409, 19], [410, 439, 22],
    [440, 499, 23], [500, 509, 21], [510, 519, 24], [520, 529, 25], [530, 599, 27],
    [600, 629, 26], [630, 639, 29], [640, 649, 30], [650, 679, 28], [680, 689, 31],
    [690, 699, 32], [700, 719, 33], [720, 739, 34], [740, 759, 35], [760, 769, 37],
    [770, 779, 36], [780, 789, 39], [790, 799, 38], [800, 839, 40], [840, 849, 41],
    [850, 859, 42], [860, 869, 43], [870, 879, 44], [880, 889, 45], [890, 899, 46],
    [900, 909, 47], [910, 919, 18], [920, 929, 17], [930, 939, 16], [940, 959, 15],
    [960, 979, 7], [980, 989, 4], [990, 999, 6]
  ];

  /* 植物データ
   * start: indoor=室内で育苗 / direct=じかまき / seedling=苗を植える / tuber=種イモ
   * nursery: 苗を買って植えることが多い（「苗から育てる」に切り替え可）
   * plant: 植え付け（またはじかまき）日 = 遅霜の目安日 + plant 日
   * grow: 植え付けから収穫（開花）まで / window: 収穫（開花）期間 / frostEnd: 初霜で終わる
   * cells: 30cm角マスの数 / pot: おすすめの鉢の号数 / win: 窓辺OK */
  const PLANTS = [
    // 野菜
    { id: 'tomato', cat: 'veg', name: 'ミニトマト', sci: 'Solanum lycopersicum', icon: 'tomato', color: '#c4502f', diff: 0,
      start: 'indoor', weeks: 8, nursery: true, plant: 14, grow: 55, window: 90, frostEnd: true,
      cells: 4, spacing: '株間 50〜60cm', pot: 10, win: false, sun: '日なた', water: '控えめ', good: ['bed', 'plot', 'pots'],
      how: '日当たりと風通しのよい場所に植え、支柱を立てて主枝をひもで誘引します。葉のつけ根から出るわき芽はこまめに摘み、1本仕立てに。水は土の表面が乾いてから与えると実が甘くなります。',
      pests: 'アブラムシ、オオタバコガ、うどんこ病', support: 'tall' },
    { id: 'piman', cat: 'veg', name: 'ピーマン', sci: 'Capsicum annuum', icon: 'pepper', color: '#8c3a1f', diff: 0,
      start: 'indoor', weeks: 10, nursery: true, plant: 21, grow: 50, window: 120, frostEnd: true,
      cells: 2, spacing: '株間 45〜50cm', pot: 8, win: false, sun: '日なた', water: 'ふつう', good: ['bed', 'plot', 'pots'],
      how: '暖かさが好きなので、気温が十分に上がってから植え付けます。最初の花のすぐ下のわき芽2本を残して3本仕立てにし、短い支柱で支えます。実は若いうちにこまめに収穫すると株が疲れません。',
      pests: 'アブラムシ、タバコガ', support: 'short' },
    { id: 'nasu', cat: 'veg', name: 'ナス', sci: 'Solanum melongena', icon: 'eggplant', color: '#5b3a6b', diff: 0,
      start: 'indoor', weeks: 10, nursery: true, plant: 21, grow: 45, window: 120, frostEnd: true,
      cells: 4, spacing: '株間 60cm', pot: 10, win: false, sun: '日なた', water: 'たっぷり', good: ['bed', 'plot'],
      how: '水と肥料をよく吸うので、乾かさないように育てます。3本仕立てにして支柱を立て、2〜3週間ごとに追肥を。真夏に株が疲れたら枝を切り戻すと、秋においしい秋ナスがとれます。',
      pests: 'アブラムシ、ハダニ、テントウムシダマシ', support: 'short' },
    { id: 'kyuri', cat: 'veg', name: 'キュウリ', sci: 'Cucumis sativus', icon: 'cucumber', color: '#7d8f2e', diff: 0,
      start: 'indoor', weeks: 4, nursery: true, plant: 14, grow: 35, window: 45, frostEnd: true,
      cells: 2, spacing: '株間 40〜50cm', pot: 10, win: false, sun: '日なた', water: 'たっぷり', good: ['bed', 'plot'],
      how: '支柱とネットを立て、つるを絡ませて上へ伸ばします。成長がとても早く、実は1日で大きくなるので毎朝の収穫がおすすめ。根が浅いので夏は株元にわらなどを敷いて乾燥を防ぎます。',
      pests: 'ウリハムシ、うどんこ病、べと病', support: 'net' },
    { id: 'lettuce', cat: 'veg', name: 'リーフレタス', sci: 'Lactuca sativa', icon: 'lettuce', color: '#9bbf5a', diff: 0,
      start: 'direct', plant: -21, grow: 45, window: 30,
      cells: 1, spacing: '株間 20〜25cm', pot: 5, win: true, sun: '日なた〜半日陰', water: 'ふつう', good: ['window', 'pots', 'bed'],
      how: '種は光で発芽しやすいので、土はごく薄くかけます。外葉から必要な分だけかき取れば、長く収穫を楽しめます。暑くなるととう立ちしやすいので、春は早めにまきましょう。',
      pests: 'アブラムシ、ナメクジ', net: true },
    { id: 'carrot', cat: 'veg', name: 'ニンジン', sci: 'Daucus carota', icon: 'carrot', color: '#d9822b', diff: 1,
      start: 'direct', plant: -14, grow: 110, window: 20,
      cells: 1, spacing: '条間 15〜20cm', pot: 8, win: false, sun: '日なた', water: 'ふつう', good: ['bed', 'plot'],
      how: '発芽までは土を乾かさないことが一番のコツ。芽が出たら混み合ったところを間引き、最終的に10〜12cm間隔にします。深さのある土がふかふかだと、まっすぐな根が育ちます。',
      pests: 'キアゲハの幼虫', net: true },
    { id: 'edamame', cat: 'veg', name: 'エダマメ', sci: 'Glycine max', icon: 'edamame', color: '#a5b55a', diff: 0,
      start: 'direct', plant: 7, grow: 80, window: 10,
      cells: 1, spacing: '株間 20〜30cm', pot: 8, win: false, sun: '日なた', water: 'ふつう', good: ['bed', 'plot', 'pots'],
      how: '種は鳥に食べられやすいので、芽が出るまで不織布などで覆います。花が咲くころに水切れすると実が入りにくいので注意。さやがふっくらしたら、とりたてをすぐゆでるのが一番おいしい食べ方です。',
      pests: 'カメムシ、ハト（発芽時）' },
    { id: 'potato', cat: 'veg', name: 'ジャガイモ', sci: 'Solanum tuberosum', icon: 'potato', color: '#b88a4a', diff: 0,
      start: 'tuber', plant: -40, grow: 95, window: 21,
      cells: 2, spacing: '株間 30cm', pot: 10, win: false, sun: '日なた', water: '控えめ', good: ['plot', 'bed'],
      how: '種イモを切り口を乾かしてから植え付けます。芽が伸びたら元気な2〜3本を残して芽かきし、株元に土を寄せて、イモが日に当たって緑になるのを防ぎます。葉が黄色くなったら晴れた日に掘り上げます。',
      pests: 'テントウムシダマシ、そうか病' },
    { id: 'ingen', cat: 'veg', name: 'つるなしインゲン', sci: 'Phaseolus vulgaris', icon: 'bean', color: '#c9a227', diff: 0,
      start: 'direct', plant: 7, grow: 55, window: 25,
      cells: 1, spacing: '株間 25〜30cm', pot: 8, win: false, sun: '日なた', water: 'ふつう', good: ['bed', 'pots', 'plot'],
      how: 'つるが伸びないタイプなので支柱いらずで、プランターでも育てやすい豆です。さやの中の豆がふくらみすぎる前、若いうちに収穫すると次々に実がつきます。',
      pests: 'アブラムシ、カメムシ' },
    { id: 'goya', cat: 'veg', name: 'ゴーヤ', sci: 'Momordica charantia', icon: 'goya', color: '#93a832', diff: 0,
      start: 'indoor', weeks: 4, nursery: true, plant: 28, grow: 65, window: 60,
      cells: 2, spacing: '株間 90cm', pot: 10, win: false, sun: '日なた', water: 'たっぷり', good: ['pots', 'plot', 'bed'],
      how: '暑さに強く、ネットに絡ませれば夏の日差しをさえぎる「緑のカーテン」にもなります。本葉5〜6枚で先端を摘むと子づるが増え、実がたくさんつきます。',
      pests: 'アブラムシ、ウリハムシ', support: 'net' },
    { id: 'radish', cat: 'veg', name: 'ラディッシュ', sci: 'Raphanus sativus', icon: 'radish', color: '#c74a6a', diff: 0,
      start: 'direct', plant: -21, grow: 30, window: 14,
      cells: 1, spacing: '株間 3〜5cm', pot: 5, win: true, sun: '日なた〜半日陰', water: 'ふつう', good: ['window', 'pots', 'bed'],
      how: '別名「二十日大根」。種まきから約1か月で収穫できる、はじめての栽培にぴったりの野菜です。込み合ったところを間引き、根の直径が2〜3cmになったら早めに抜きます。',
      pests: 'アオムシ、キスジノミハムシ', net: true },
    { id: 'zucchini', cat: 'veg', name: 'ズッキーニ', sci: 'Cucurbita pepo', icon: 'zucchini', color: '#e0b53a', diff: 1,
      start: 'indoor', weeks: 4, nursery: true, plant: 14, grow: 45, window: 50,
      cells: 4, spacing: '株間 80〜100cm', pot: 12, win: false, sun: '日なた', water: 'ふつう', good: ['plot', 'bed'],
      how: '株が大きく広がるので、場所に余裕をもたせて植えます。虫が少ない時期は、朝のうちに雄花の花粉を雌花につける人工授粉をすると実つきがよくなります。長さ20cmほどの若い実を収穫。',
      pests: 'うどんこ病、ウリハムシ' },
    { id: 'satsuma', cat: 'veg', name: 'サツマイモ', sci: 'Ipomoea batatas', icon: 'sweetpotato', color: '#9b4f6e', diff: 0,
      start: 'seedling', plant: 35, grow: 120, window: 30,
      cells: 4, spacing: '株間 30〜40cm', pot: 12, win: false, sun: '日なた', water: '控えめ', good: ['plot'],
      how: '茎だけの「苗（さし穂）」を斜めに植え付けます。肥料が多すぎると葉ばかり茂る「つるぼけ」になるので、元肥は控えめに。秋に葉が黄色くなりはじめたら掘りどきです。',
      pests: 'コガネムシの幼虫、ナカジロシタバ' },
    { id: 'spinach', cat: 'veg', name: 'ホウレンソウ', sci: 'Spinacia oleracea', icon: 'spinach', color: '#78a85a', diff: 1,
      start: 'direct', plant: -21, grow: 40, window: 20,
      cells: 1, spacing: '株間 5〜10cm', pot: 6, win: false, sun: '日なた', water: 'ふつう', good: ['bed', 'plot', 'pots'],
      how: '酸性の土が苦手なので、植える前に苦土石灰で土を整えます。春まきは日が長くなるととう立ちしやすいため、春まき用の品種を選ぶのがコツ。草丈20cmほどで収穫します。',
      pests: 'アブラムシ、べと病', net: true },

    // ハーブ・薬味
    { id: 'basil', cat: 'herb', name: 'バジル', sci: 'Ocimum basilicum', icon: 'basil', color: '#b7c24a', diff: 0,
      start: 'direct', plant: 21, grow: 40, window: 120, frostEnd: true,
      cells: 1, spacing: '株間 25〜30cm', pot: 6, win: true, sun: '日なた', water: 'ふつう', good: ['window', 'pots', 'bed'],
      how: '暖かくなってから種をまきます。草丈20cmほどになったら先端を摘むと、わき芽が増えてこんもり茂ります。花穂は見つけたら早めに摘むと、やわらかい葉を長く収穫できます。',
      pests: 'アブラムシ、ヨトウムシ' },
    { id: 'shiso', cat: 'herb', name: '大葉（シソ）', sci: 'Perilla frutescens var. crispa', icon: 'shiso', color: '#6f9a3f', diff: 0,
      start: 'direct', plant: 14, grow: 50, window: 100,
      cells: 1, spacing: '株間 30cm', pot: 6, win: true, sun: '日なた〜半日陰', water: 'たっぷり', good: ['window', 'pots', 'bed', 'plot'],
      how: '種は光が当たると発芽しやすいので、土はほとんどかけません。本葉が10枚ほどになったら下の葉から収穫を。乾燥すると葉がかたくなるので、水切れに注意します。',
      pests: 'ハダニ、ベニフキノメイガ' },
    { id: 'pakuchi', cat: 'herb', name: 'パクチー', sci: 'Coriandrum sativum', icon: 'cilantro', color: '#c8cc55', diff: 0,
      start: 'direct', plant: -7, grow: 45, window: 25,
      cells: 1, spacing: '株間 15〜20cm', pot: 6, win: true, sun: '日なた〜半日陰', water: 'ふつう', good: ['window', 'pots'],
      how: '移植を嫌うので、育てる場所に直接種をまきます。暑くなると花が咲いて葉がかたくなるため、春まきは早めに。秋まきにすると冬越しして長く収穫できます。',
      pests: 'アブラムシ' },
    { id: 'parsley', cat: 'herb', name: 'パセリ', sci: 'Petroselinum crispum', icon: 'parsley', color: '#4f9a5a', diff: 0,
      start: 'seedling', nursery: true, plant: 0, grow: 40, window: 160, frostEnd: true,
      cells: 1, spacing: '株間 20〜25cm', pot: 6, win: true, sun: '日なた〜半日陰', water: 'ふつう', good: ['window', 'pots'],
      how: '苗から育てると手軽です。外側の葉から必要な分を摘み取り、中心の新芽を残すと次々に葉が出てきます。キアゲハの幼虫がつきやすいので、見つけたら取り除きます。',
      pests: 'キアゲハの幼虫、アブラムシ' },
    { id: 'mint', cat: 'herb', name: 'ミント', sci: 'Mentha spp.', icon: 'mint', color: '#6cc0a0', diff: 0,
      start: 'seedling', nursery: true, plant: 0, grow: 30, window: 160, frostEnd: true,
      cells: 1, spacing: '1鉢に1株', pot: 6, win: true, sun: '日なた〜半日陰', water: 'たっぷり', good: ['window', 'pots'],
      how: '地下茎でどんどん広がるので、鉢で育てるのが安心です。伸びた茎を摘むほど脇から新芽が出ます。蒸れに弱いので、梅雨前にすっきり切り戻しましょう。',
      pests: 'ハダニ、アブラムシ' },
    { id: 'rosemary', cat: 'herb', name: 'ローズマリー', sci: 'Salvia rosmarinus', icon: 'rosemary', color: '#7f8fb0', diff: 0,
      start: 'seedling', nursery: true, plant: 7, grow: 30, window: 200,
      cells: 2, spacing: '株間 40〜50cm', pot: 8, win: false, sun: '日なた', water: '控えめ', good: ['pots', 'bed'],
      how: '乾燥気味の環境を好む常緑のハーブ。水のやりすぎに注意し、水はけのよい土で育てます。一年中収穫でき、枝先を切ると枝数が増えて形も整います。',
      pests: 'ほとんどつきません（過湿による根腐れに注意）' },
    { id: 'negi', cat: 'herb', name: '小ネギ', sci: 'Allium fistulosum', icon: 'negi', color: '#9fc06b', diff: 0,
      start: 'direct', plant: -14, grow: 70, window: 90,
      cells: 1, spacing: '条間 10〜15cm', pot: 5, win: true, sun: '日なた〜半日陰', water: '控えめ', good: ['window', 'pots'],
      how: '薬味にぴったり。根元を3cmほど残して切れば、また伸びてきて何度も収穫できます。過湿が苦手なので、水やりは土が乾いてから。',
      pests: 'アザミウマ、さび病' },
    { id: 'mitsuba', cat: 'herb', name: 'ミツバ', sci: 'Cryptotaenia japonica', icon: 'mitsuba', color: '#8bb174', diff: 0,
      start: 'direct', plant: 7, grow: 60, window: 60,
      cells: 1, spacing: '条間 10cm', pot: 5, win: true, sun: '半日陰', water: 'たっぷり', good: ['window', 'pots'],
      how: '強い日差しが苦手で、明るい日陰でよく育つので窓辺向き。乾燥させると葉がかたくなるので、土が乾ききる前に水やりを。株元を少し残して切れば再生します。',
      pests: 'アブラムシ、キアゲハの幼虫' },

    // 花
    { id: 'himawari', cat: 'flower', name: 'ヒマワリ', sci: 'Helianthus annuus', icon: 'sunflower', color: '#e8b923', diff: 0,
      start: 'direct', plant: 14, grow: 65, window: 25,
      cells: 1, spacing: '株間 30〜40cm（小型品種）', pot: 8, win: false, sun: '日なた', water: 'ふつう', good: ['bed', 'plot', 'pots'],
      how: '移植を嫌うので、咲かせたい場所に直接まきます。鉢なら背の低い品種を選びましょう。花が終わったら種をとって、来年また楽しめます。',
      pests: 'ヨトウムシ、うどんこ病' },
    { id: 'marigold', cat: 'flower', name: 'マリーゴールド', sci: 'Tagetes spp.', icon: 'marigold', color: '#e58a2b', diff: 0,
      start: 'seedling', nursery: true, plant: 14, grow: 30, window: 150, frostEnd: true,
      cells: 1, spacing: '株間 20〜30cm', pot: 5, win: true, sun: '日なた', water: 'ふつう', good: ['bed', 'pots', 'plot'],
      how: '初夏から霜が降りるまで長く咲き続けます。野菜のそばに植える「コンパニオンプランツ」としても人気。咲き終わった花をこまめに摘むと、次のつぼみがよく育ちます。',
      pests: 'ハダニ（乾燥時）' },
    { id: 'cosmos', cat: 'flower', name: 'コスモス', sci: 'Cosmos bipinnatus', icon: 'cosmos', color: '#e48fb3', diff: 0,
      start: 'direct', plant: 14, grow: 80, window: 80,
      cells: 1, spacing: '株間 30〜40cm', pot: 8, win: false, sun: '日なた', water: '控えめ', good: ['plot', 'bed'],
      how: 'やせた土でも育つ丈夫な花。肥料が多いと背ばかり伸びて倒れやすくなるので控えめに。夏にまくと、背が低いまま秋に咲きます。',
      pests: 'アブラムシ' },
    { id: 'zinnia', cat: 'flower', name: 'ジニア（百日草）', sci: 'Zinnia elegans', icon: 'zinnia', color: '#d6637d', diff: 0,
      start: 'direct', plant: 21, grow: 60, window: 100, frostEnd: true,
      cells: 1, spacing: '株間 25〜30cm', pot: 6, win: false, sun: '日なた', water: 'ふつう', good: ['bed', 'plot', 'pots'],
      how: '名前のとおり、夏から秋まで長く咲く暑さに強い花です。切り花にすると、わき芽が伸びて次の花が咲きます。風通しをよくして、うどんこ病を防ぎましょう。',
      pests: 'うどんこ病' },
    { id: 'asagao', cat: 'flower', name: 'アサガオ', sci: 'Ipomoea nil', icon: 'morningglory', color: '#5866b3', diff: 0,
      start: 'direct', plant: 28, grow: 60, window: 70,
      cells: 1, spacing: '株間 20〜30cm', pot: 8, win: false, sun: '日なた', water: 'たっぷり', good: ['pots', 'bed'],
      how: '種皮がかたいので、一晩水につけるか少し傷をつけてからまくと発芽がそろいます。つるを支柱やネットに絡ませれば、緑のカーテンにもなります。',
      pests: 'ハダニ、アブラムシ', support: 'net' },
    { id: 'nasturtium', cat: 'flower', name: 'ナスタチウム', sci: 'Tropaeolum majus', icon: 'nasturtium', color: '#f0a13a', diff: 0,
      start: 'direct', plant: 14, grow: 50, window: 100,
      cells: 1, spacing: '株間 30cm', pot: 6, win: true, sun: '日なた〜半日陰', water: '控えめ', good: ['window', 'pots'],
      how: '花も葉も食べられるエディブルフラワー。ピリッとした辛みがサラダのアクセントになります。真夏の暑さで弱ることがあるので、夏は半日陰に移すと元気に咲きます。',
      pests: 'アブラムシ、ハモグリバエ' }
  ];

  const PRESETS = [
    { name: '夏野菜', plants: ['tomato', 'nasu', 'piman', 'kyuri', 'basil'] },
    { name: 'サラダ', plants: ['lettuce', 'radish', 'tomato', 'parsley'] },
    { name: '料理用ハーブ', plants: ['basil', 'parsley', 'mint', 'rosemary', 'pakuchi'] },
    { name: '薬味', plants: ['shiso', 'negi', 'mitsuba'] },
    { name: '切り花', plants: ['himawari', 'zinnia', 'cosmos'] },
    { name: 'はじめての菜園', plants: ['tomato', 'edamame', 'radish', 'basil', 'marigold'] }
  ];

  const CONTAINERS = {
    window: { name: '窓辺', long: '窓辺', icon: 'window' },
    pots:   { name: '鉢・プランター', long: '鉢・プランター', icon: 'pot' },
    bed:    { name: '花壇・ベッド', long: 'レイズドベッド', icon: 'bed' },
    plot:   { name: '畑・市民農園', long: '畑', icon: 'plot' }
  };

  const CATS = [['veg', '野菜'], ['herb', 'ハーブ・薬味'], ['flower', '花']];

  window.GP_DATA = { ZONES, PREFS, POSTAL, PLANTS, PRESETS, CONTAINERS, CATS };
})();
