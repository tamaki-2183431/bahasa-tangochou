/* 初期デッキ。[日本語, ひらがな, ローマ字, インドネシア語, カタカナ読み, 補足?] */
var SEED = [
{ id:'greet', icon:'👋', name:{ja:'基本の挨拶',id:'Salam Dasar',en:'Basic greetings'}, cards:[
 ['おはようございます','おはようございます','ohayō gozaimasu','Selamat pagi.','スラマッ パギ',{ja:'朝〜10時ごろまで。',id:'Dipakai pagi hari, sampai sekitar pukul 10.',en:'Used until about 10 a.m.'}],
 ['こんにちは','こんにちは','konnichiwa','Selamat siang.','スラマッ シアン',{ja:'11〜15時ごろ。15〜18時は「Selamat sore」。',id:'こんにちは dipakai dari siang sampai sore.',en:'About 11–3. Use “Selamat sore” from 3 to 6.'}],
 ['こんばんは','こんばんは','konbanwa','Selamat malam.','スラマッ マラム'],
 ['ありがとうございます','ありがとうございます','arigatō gozaimasu','Terima kasih.','トゥリマ カシ'],
 ['どういたしまして','どういたしまして','dō itashimashite','Sama-sama.','サマサマ'],
 ['すみません','すみません','sumimasen','Permisi. / Maaf.','プルミシ／マアフ',{ja:'呼びかけ・通るときは Permisi、謝るときは Maaf。',id:'すみません bisa berarti “permisi” atau “maaf”.',en:'Permisi = excuse me, Maaf = sorry.'}],
 ['お元気ですか？','おげんきですか','ogenki desu ka','Apa kabar?','アパ カバル'],
 ['元気です','げんきです','genki desu','Baik.','バイッ'],
 ['また明日','またあした','mata ashita','Sampai besok.','サンパイ ベソッ'],
 ['おやすみなさい','おやすみなさい','oyasuminasai','Selamat tidur.','スラマッ ティドゥル']
]},
{ id:'work', icon:'💻', name:{ja:'職場の会話',id:'Percakapan Kerja',en:'At work'}, cards:[
 ['お疲れさまです','おつかれさまです','otsukaresama desu','Terima kasih atas kerja kerasnya.','トゥリマ カシ アタス クルジャ クラスニャ',{ja:'ぴったりの訳はありません。チャットでは「Semangat!」「Makasih ya」もよく使います。',id:'Sapaan antar rekan kerja saat bertemu, chat, atau selesai kerja.',en:'A greeting between colleagues; no exact equivalent.'}],
 ['確認をお願いします','かくにんをおねがいします','kakunin o onegai shimasu','Tolong dicek, ya.','トロン ディチェッ ヤ'],
 ['少し待ってください','すこしまってください','sukoshi matte kudasai','Tunggu sebentar, ya.','トゥング スブンタル ヤ'],
 ['修正しました','しゅうせいしました','shūsei shimashita','Sudah saya perbaiki.','スダ サヤ プルバイキ'],
 ['作業は終わりましたか？','さぎょうはおわりましたか','sagyō wa owarimashita ka','Apakah pekerjaannya sudah selesai?','アパカ プクルジャアンニャ スダ スルサイ',{ja:'チャットでは「Sudah selesai?」でOK。',id:'Kepada teman dekat cukup 「終わった？」.',en:'In chat, “Sudah selesai?” is enough.'}],
 ['よろしくお願いします','よろしくおねがいします','yoroshiku onegai shimasu','Mohon bantuannya.','モホン バントゥアンニャ',{ja:'依頼・はじめましての場面で。',id:'Diucapkan saat meminta bantuan atau mulai bekerja sama.',en:'When asking for help or starting to work together.'}],
 ['わかりました','わかりました','wakarimashita','Baik, saya mengerti.','バイッ サヤ ムングルティ'],
 ['もう一度お願いします','もういちどおねがいします','mō ichido onegai shimasu','Bisa diulang sekali lagi?','ビサ ディウラン スカリ ラギ'],
 ['今、大丈夫ですか？','いま、だいじょうぶですか','ima, daijōbu desu ka','Sekarang ada waktu?','スカラン アダ ワクトゥ'],
 ['ファイルを送りました','ふぁいるをおくりました','fairu o okurimashita','File-nya sudah saya kirim.','ファイルニャ スダ サヤ キリム']
]},
{ id:'daily', icon:'🍚', name:{ja:'日常会話',id:'Percakapan Sehari-hari',en:'Everyday talk'}, cards:[
 ['もうご飯を食べましたか？','もうごはんをたべましたか','mō gohan o tabemashita ka','Sudah makan?','スダ マカン',{ja:'インドネシアでは気軽な挨拶としてもよく使います。',id:'Di Jepang lebih sebagai pertanyaan atau ajakan makan.',en:'In Indonesia it doubles as a friendly greeting.'}],
 ['いくらですか？','いくらですか','ikura desu ka','Berapa harganya?','ブラパ ハルガニャ'],
 ['おいしいです','おいしいです','oishii desu','Enak.','エナッ'],
 ['大丈夫です','だいじょうぶです','daijōbu desu','Tidak apa-apa.','ティダッ アパアパ',{ja:'会話では「Nggak apa-apa」。',id:'大丈夫です juga bisa berarti “tidak usah”.',en:'Casually: “Nggak apa-apa”.'}],
 ['また会いましょう','またあいましょう','mata aimashō','Sampai jumpa lagi.','サンパイ ジュンパ ラギ'],
 ['これをください','これをください','kore o kudasai','Saya mau yang ini.','サヤ マウ ヤン イニ'],
 ['お腹がすきました','おなかがすきました','onaka ga sukimashita','Saya lapar.','サヤ ラパル'],
 ['今日は暑いですね','きょうはあついですね','kyō wa atsui desu ne','Hari ini panas, ya.','ハリ イニ パナス ヤ'],
 ['トイレはどこですか？','といれはどこですか','toire wa doko desu ka','Toilet di mana?','トイレッ ディ マナ'],
 ['楽しかったです','たのしかったです','tanoshikatta desu','Seru sekali.','スル スカリ']
]},
{ id:'mas', icon:'🧑', name:{ja:'Mas フレーズ',id:'Frasa dengan Mas',en:'Phrases with Mas'},
 guide:{ja:'Mas（マス）はジャワ語由来の「お兄さん」。同年代〜少し年上の男性に親しみを込めて使います。目上の人や改まった場では Pak / Bapak を使いましょう。地域によって呼び方が違い、本人の希望があればそれに合わせます。',
  id:'“Mas” (dari bahasa Jawa) untuk laki-laki sebaya atau sedikit lebih tua. Untuk atasan atau situasi resmi, gunakan “Pak/Bapak”. Sapaan berbeda tiap daerah; ikuti pilihan orangnya.',
  en:'“Mas” (from Javanese, “older brother”) is a friendly address for men around your age or a bit older. Use “Pak/Bapak” for seniors or formal settings. Usage varies by region; follow the person’s preference.'},
 cards:[
 ['（男性に）ありがとうございます','ありがとうございます','arigatō gozaimasu','Terima kasih, Mas.','トゥリマ カシ マス'],
 ['（男性に）すみません、失礼します','すみません、しつれいします','sumimasen, shitsurei shimasu','Permisi, Mas.','プルミシ マス'],
 ['（男性に）はい、わかりました','はい、わかりました','hai, wakarimashita','Baik, Mas.','バイッ マス'],
 ['（男性に）おはようございます','おはようございます','ohayō gozaimasu','Pagi, Mas.','パギ マス'],
 ['（男性に）手伝ってもらえますか？','てつだってもらえますか','tetsudatte moraemasu ka','Mas, boleh minta tolong?','マス ボレ ミンタ トロン'],
 ['（男性に）確認をお願いします','かくにんをおねがいします','kakunin o onegai shimasu','Tolong dicek ya, Mas.','トロン ディチェッ ヤ マス'],
 ['（男性に）今、何をしていますか？','いま、なにをしていますか','ima, nani o shite imasu ka','Lagi apa, Mas?','ラギ アパ マス'],
 ['（男性に）先に失礼します','さきにしつれいします','saki ni shitsurei shimasu','Duluan ya, Mas.','ドゥルアン ヤ マス']
]},
{ id:'mbak', icon:'👩', name:{ja:'Mbak フレーズ',id:'Frasa dengan Mbak',en:'Phrases with Mbak'},
 guide:{ja:'Mbak（ンバッ）はジャワ語由来の「お姉さん」。同年代〜少し年上の女性に親しみを込めて使います。目上の人や改まった場では Bu / Ibu を使いましょう。地域や本人の好みで Kak（カッ）などが合うこともあります。',
  id:'“Mbak” (dari bahasa Jawa) untuk perempuan sebaya atau sedikit lebih tua. Untuk atasan atau situasi resmi, gunakan “Bu/Ibu”. Di sebagian daerah, “Kak” lebih cocok.',
  en:'“Mbak” (from Javanese, “older sister”) is a friendly address for women around your age or a bit older. Use “Bu/Ibu” for seniors or formal settings. “Kak” may suit some people or regions better.'},
 cards:[
 ['（女性に）ありがとうございます','ありがとうございます','arigatō gozaimasu','Terima kasih, Mbak.','トゥリマ カシ ンバッ'],
 ['（女性に）すみません、失礼します','すみません、しつれいします','sumimasen, shitsurei shimasu','Permisi, Mbak.','プルミシ ンバッ'],
 ['（女性に）はい、わかりました','はい、わかりました','hai, wakarimashita','Baik, Mbak.','バイッ ンバッ'],
 ['（女性に）おはようございます','おはようございます','ohayō gozaimasu','Pagi, Mbak.','パギ ンバッ'],
 ['（女性に）手伝ってもらえますか？','てつだってもらえますか','tetsudatte moraemasu ka','Mbak, boleh minta tolong?','ンバッ ボレ ミンタ トロン'],
 ['（女性に）確認をお願いします','かくにんをおねがいします','kakunin o onegai shimasu','Tolong dicek ya, Mbak.','トロン ディチェッ ヤ ンバッ'],
 ['（女性に）今、何をしていますか？','いま、なにをしていますか','ima, nani o shite imasu ka','Lagi apa, Mbak?','ラギ アパ ンバッ'],
 ['（女性に）先に失礼します','さきにしつれいします','saki ni shitsurei shimasu','Duluan ya, Mbak.','ドゥルアン ヤ ンバッ']
]}
];
