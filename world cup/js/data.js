// ============================================================
// 2026 世界杯足球小游戏 - 完整数据文件
// ============================================================

// -------------------- 阵型定义 --------------------
const FORMATIONS = [
  // 4-4-2：经典平行中场，4后卫-4中场-2前锋
  {
    id: "4-4-2", name: "4-4-2",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "右后卫", x: 82, y: 65 },
      { role: "DEF", label: "左中卫", x: 38, y: 70 },
      { role: "DEF", label: "右中卫", x: 62, y: 70 },
      { role: "DEF", label: "左后卫", x: 18, y: 65 },
      { role: "MID", label: "右中场",   x: 78, y: 40 },
      { role: "MID", label: "左中中场", x: 42, y: 38 },
      { role: "MID", label: "右中中场", x: 58, y: 38 },
      { role: "MID", label: "左中场",   x: 22, y: 40 },
      { role: "FWD", label: "左前锋", x: 35, y: 14 },
      { role: "FWD", label: "右前锋", x: 65, y: 14 }
    ]
  },
  // 4-3-3：4后卫-3中场-3前锋(两边锋+中锋)
  {
    id: "4-3-3", name: "4-3-3",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "右后卫", x: 82, y: 65 },
      { role: "DEF", label: "左中卫", x: 38, y: 70 },
      { role: "DEF", label: "右中卫", x: 62, y: 70 },
      { role: "DEF", label: "左后卫", x: 18, y: 65 },
      { role: "MID", label: "右中场", x: 75, y: 40 },
      { role: "MID", label: "中中场", x: 50, y: 40 },
      { role: "MID", label: "左中场", x: 25, y: 40 },
      { role: "FWD", label: "右边锋", x: 85, y: 14 },
      { role: "FWD", label: "中锋",   x: 50, y: 12 },
      { role: "FWD", label: "左边锋", x: 15, y: 14 }
    ]
  },
  // 4-2-3-1：双后腰+三前腰+单前锋
  {
    id: "4-2-3-1", name: "4-2-3-1",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "右后卫", x: 82, y: 65 },
      { role: "DEF", label: "左中卫", x: 38, y: 70 },
      { role: "DEF", label: "右中卫", x: 62, y: 70 },
      { role: "DEF", label: "左后卫", x: 18, y: 65 },
      { role: "MID", label: "左后腰", x: 42, y: 45 },
      { role: "MID", label: "右后腰", x: 58, y: 45 },
      { role: "MID", label: "右前腰", x: 78, y: 28 },
      { role: "MID", label: "前腰",   x: 50, y: 26 },
      { role: "MID", label: "左前腰", x: 22, y: 28 },
      { role: "FWD", label: "中锋",   x: 50, y: 12 }
    ]
  },
  // 3-5-2：3中卫-5中场(两边翼卫)-2前锋
  {
    id: "3-5-2", name: "3-5-2",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "左中卫", x: 30, y: 72 },
      { role: "DEF", label: "中后卫", x: 50, y: 75 },
      { role: "DEF", label: "右中卫", x: 70, y: 72 },
      { role: "MID", label: "右翼卫", x: 88, y: 50 },
      { role: "MID", label: "左中场", x: 35, y: 42 },
      { role: "MID", label: "中中场", x: 50, y: 38 },
      { role: "MID", label: "右中场", x: 65, y: 42 },
      { role: "MID", label: "左翼卫", x: 12, y: 50 },
      { role: "FWD", label: "左前锋", x: 35, y: 14 },
      { role: "FWD", label: "右前锋", x: 65, y: 14 }
    ]
  },
  // 3-4-3：3中卫-4中场(平行)-3前锋
  {
    id: "3-4-3", name: "3-4-3",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "左中卫", x: 30, y: 72 },
      { role: "DEF", label: "中后卫", x: 50, y: 75 },
      { role: "DEF", label: "右中卫", x: 70, y: 72 },
      { role: "MID", label: "右中场",   x: 78, y: 42 },
      { role: "MID", label: "左中中场", x: 42, y: 38 },
      { role: "MID", label: "右中中场", x: 58, y: 38 },
      { role: "MID", label: "左中场",   x: 22, y: 42 },
      { role: "FWD", label: "右边锋", x: 85, y: 14 },
      { role: "FWD", label: "中锋",   x: 50, y: 12 },
      { role: "FWD", label: "左边锋", x: 15, y: 14 }
    ]
  },
  // 5-3-2：5后卫(两边翼卫)-3中场-2前锋
  {
    id: "5-3-2", name: "5-3-2",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "右翼卫", x: 88, y: 60 },
      { role: "DEF", label: "左中卫", x: 30, y: 74 },
      { role: "DEF", label: "中后卫", x: 50, y: 78 },
      { role: "DEF", label: "右中卫", x: 70, y: 74 },
      { role: "DEF", label: "左翼卫", x: 12, y: 60 },
      { role: "MID", label: "左中场", x: 35, y: 42 },
      { role: "MID", label: "中中场", x: 50, y: 38 },
      { role: "MID", label: "右中场", x: 65, y: 42 },
      { role: "FWD", label: "左前锋", x: 35, y: 14 },
      { role: "FWD", label: "右前锋", x: 65, y: 14 }
    ]
  },
  // 4-1-4-1：单后腰+4中场平行+单前锋
  {
    id: "4-1-4-1", name: "4-1-4-1",
    positions: [
      { role: "GK",  label: "门将",   x: 50, y: 88 },
      { role: "DEF", label: "右后卫", x: 82, y: 65 },
      { role: "DEF", label: "左中卫", x: 38, y: 70 },
      { role: "DEF", label: "右中卫", x: 62, y: 70 },
      { role: "DEF", label: "左后卫", x: 18, y: 65 },
      { role: "MID", label: "后腰",   x: 50, y: 48 },
      { role: "MID", label: "右中场",   x: 78, y: 34 },
      { role: "MID", label: "左中中场", x: 42, y: 30 },
      { role: "MID", label: "右中中场", x: 58, y: 30 },
      { role: "MID", label: "左中场",   x: 22, y: 34 },
      { role: "FWD", label: "中锋",   x: 50, y: 10 }
    ]
  }
];

// 球员位置在阵型中的映射（从阵型角色匹配球员位置）
function getRolePositions(formation) {
  const counts = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
  formation.positions.forEach(p => counts[p.role]++);
  return counts;
}

// -------------------- 球队+球员数据 --------------------
// 属性生成辅助：根据位置和总评分配五项属性
function makeAttrs(rating, pos) {
  const base = rating * 0.8;
  const spread = rating * 0.2;
  const r = () => Math.round(base + Math.random() * spread);
  const clamp = v => Math.min(99, Math.max(30, v));
  switch(pos) {
    case "GK": return { pace: clamp(r()-15), shooting: clamp(r()-30), passing: clamp(r()-10), defending: clamp(r()+5), physical: clamp(r()-5) };
    case "DEF": return { pace: clamp(r()-5), shooting: clamp(r()-20), passing: clamp(r()-5), defending: clamp(r()+5), physical: clamp(r()+3) };
    case "MID": return { pace: clamp(r()-2), shooting: clamp(r()-5), passing: clamp(r()+3), defending: clamp(r()-5), physical: clamp(r()-2) };
    case "FWD": return { pace: clamp(r()+3), shooting: clamp(r()+5), passing: clamp(r()-3), defending: clamp(r()-20), physical: clamp(r()-2) };
    default: return { pace: r(), shooting: r(), passing: r(), defending: r(), physical: r() };
  }
}

// 简化创建球员
function p(id, name, pos, rating) {
  const attrs = makeAttrs(rating, pos);
  return { id, name, position: pos, rating, ...attrs };
}

// 球队综合实力（用于AI模拟）
function calcTeamStrength(players) {
  const ratings = players.map(p => p.rating).sort((a,b)=>b-a);
  const top11 = ratings.slice(0, 11);
  return Math.round(top11.reduce((a,b)=>a+b,0) / top11.length);
}

// -------------------- 48支球队数据 --------------------
// 按真实2026世界杯分组，包含真实球员名单

const TEAMS_DATA = [
  // ==================== GROUP A ====================
  {
    id: "MEX", name: "墨西哥", group: "A", flag: "🇲🇽",
    players: [
      p("MEX_acevedo","C·阿塞维多","GK",76), p("MEX_ochoa","G·奥乔亚","GK",78), p("MEX_rangel","R·兰赫尔","GK",73),
      p("MEX_alvarez","E·阿尔瓦雷斯","DEF",80), p("MEX_reyes","I·雷耶斯","DEF",77), p("MEX_gallardo","J·加利亚多","DEF",75),
      p("MEX_vasquez","J·巴斯克斯","DEF",78), p("MEX_sanchez","J·桑切斯","DEF",76), p("MEX_chavez","M·查韦斯","DEF",74),
      p("MEX_fidalgo","A·菲达尔戈","MID",79), p("MEX_gutierrez","B·古铁雷斯","MID",77), p("MEX_lira","E·利拉","MID",74),
      p("MEX_mora","G·莫拉","MID",73), p("MEX_romo","L·罗莫","MID",76), p("MEX_vargas","O·巴尔加斯","MID",78),
      p("MEX_pineda","O·皮内达","MID",77), p("MEX_vega","A·维加","FWD",79), p("MEX_gonzalez","A·冈萨雷斯","FWD",74),
      p("MEX_huerta","C·韦尔塔","FWD",78), p("MEX_martinez","G·马丁内斯","FWD",75), p("MEX_quinones","J·基尼奥内斯","FWD",77),
      p("MEX_jimenez","R·希门尼斯","FWD",82), p("MEX_gimenez","S·希门尼斯","FWD",83)
    ]
  },
  {
    id: "RSA", name: "南非", group: "A", flag: "🇿🇦",
    players: [
      p("RSA_williams","R·威廉姆斯","GK",75), p("RSA_goss","R·戈斯","GK",71), p("RSA_chaine","S·沙伊内","GK",72),
      p("RSA_modiba","A·莫迪巴","DEF",74), p("RSA_mudau","K·穆道","DEF",75), p("RSA_sibisi","N·西比西","DEF",73),
      p("RSA_mbokazi","M·姆博卡齐","DEF",72), p("RSA_okon","I·奥孔","DEF",73), p("RSA_kabini","S·卡比尼","DEF",71),
      p("RSA_ndamane","K·恩达马内","DEF",70), p("RSA_mokoena","T·莫科纳","MID",74), p("RSA_sithole","S·西托莱","MID",72),
      p("RSA_mbatha","T·姆巴塔","MID",73), p("RSA_adams","J·亚当斯","MID",72), p("RSA_cross","B·克罗斯","MID",71),
      p("RSA_zwane","T·兹瓦内","MID",73), p("RSA_foster","L·福斯特","FWD",76), p("RSA_makgopa","E·马克戈帕","FWD",74),
      p("RSA_appollis","O·阿波利斯","FWD",73), p("RSA_rayners","I·雷纳斯","FWD",72), p("RSA_mofokeng","R·莫佛肯","FWD",73),
      p("RSA_maseko","T·马塞科","FWD",72)
    ]
  },
  {
    id: "KOR", name: "韩国", group: "A", flag: "🇰🇷",
    players: [
      p("KOR_jo","赵贤祐","GK",79), p("KOR_kimsg","金承奎","GK",77), p("KOR_song","宋范根","GK",75),
      p("KOR_kimmh","金纹奂","DEF",77), p("KOR_kmj","金玟哉","DEF",85), p("KOR_kimth","金泰贤","DEF",75),
      p("KOR_parkjs","朴珍燮","DEF",73), p("KOR_seol","薛英佑","DEF",76), p("KOR_castrop","J·卡斯特罗普","MID",74),
      p("KOR_leeth","李太锡","DEF",72), p("KOR_lee","李韩汎","DEF",74), p("KOR_cho","曹侑珉","DEF",73),
      p("KOR_paik","白昇浩","MID",78), p("KOR_bae","裵俊镐","MID",76), p("KOR_yang","梁铉浚","FWD",75),
      p("KOR_eom","严智星","MID",75), p("KOR_lki","李刚仁","MID",82), p("KOR_ldg","李东炅","MID",76),
      p("KOR_ljs","李在城","MID",79), p("KOR_hib","黄仁范","MID",80), p("KOR_hhc","黄喜灿","FWD",83),
      p("KOR_son","孙兴慜","FWD",88), p("KOR_oh","吴贤揆","FWD",76), p("KOR_cgs","曹圭成","FWD",78)
    ]
  },
  {
    id: "CZE", name: "捷克", group: "A", flag: "🇨🇿",
    players: [
      p("CZE_hornicek","L·霍尼切克","GK",74), p("CZE_kovar","M·科瓦日","GK",76), p("CZE_stanek","J·斯塔涅克","GK",75),
      p("CZE_coufal","V·曹法尔","DEF",80), p("CZE_doudera","D·多乌杰拉","DEF",75), p("CZE_holes","T·霍莱什","DEF",77),
      p("CZE_hranac","R·赫拉纳奇","DEF",76), p("CZE_chaloupek","S·哈卢佩克","DEF",73), p("CZE_jurasek","D·尤拉塞克","DEF",75),
      p("CZE_krejci","L·克雷伊奇","DEF",77), p("CZE_zeleny","J·泽莱尼","DEF",73), p("CZE_cerv","L·切尔夫","MID",74),
      p("CZE_darida","V·达里达","MID",78), p("CZE_provod","L·普罗沃德","MID",76), p("CZE_sadilek","M·萨迪莱克","MID",75),
      p("CZE_soucek","T·绍切克","MID",82), p("CZE_sulc","P·舒尔茨","MID",77), p("CZE_hlozek","A·赫洛热克","FWD",79),
      p("CZE_chory","T·乔里","FWD",76), p("CZE_chytil","M·希季尔","FWD",75), p("CZE_kuchta","J·库赫塔","FWD",77),
      p("CZE_schick","P·希克","FWD",83)
    ]
  },

  // ==================== GROUP B ====================
  {
    id: "CAN", name: "加拿大", group: "B", flag: "🇨🇦",
    players: [
      p("CAN_crepeau","M·克雷波","GK",77), p("CAN_goodman","O·古德曼","GK",73), p("CAN_stclair","D·圣克莱尔","GK",75),
      p("CAN_bombito","M·邦比托","DEF",78), p("CAN_cornelius","D·科尼利厄斯","DEF",76), p("CAN_davies","A·戴维斯","DEF",84),
      p("CAN_johnston","A·约翰斯顿","DEF",79), p("CAN_jones","A·琼斯","DEF",75), p("CAN_laryea","R·拉雷亚","DEF",77),
      p("CAN_sigur","N·西古尔","MID",73), p("CAN_ahmed","A·艾哈迈德","MID",74), p("CAN_buchanan","T·布坎南","MID",78),
      p("CAN_eustaquio","S·尤斯塔基奥","MID",80), p("CAN_flores","M·弗洛雷斯","MID",76), p("CAN_kone","I·科内","MID",77),
      p("CAN_millar","L·米拉尔","MID",75), p("CAN_shaffelburg","J·沙弗尔伯格","MID",75), p("CAN_jdavid","J·戴维","FWD",84),
      p("CAN_pdavid","P·戴维","FWD",76), p("CAN_larin","C·拉林","FWD",80), p("CAN_oluwaseyi","T·奥卢瓦塞伊","FWD",75)
    ]
  },
  {
    id: "BIH", name: "波黑", group: "B", flag: "🇧🇦",
    players: [
      p("BIH_vasilj","N·瓦西利","GK",75), p("BIH_zlomislic","M·兹洛米斯利奇","GK",72), p("BIH_hadzikic","O·哈季基奇","GK",71),
      p("BIH_kolasinac","S·科拉希纳茨","DEF",80), p("BIH_dedic","A·德迪奇","DEF",76), p("BIH_mujakic","N·穆亚基奇","DEF",74),
      p("BIH_katic","N·卡蒂奇","DEF",73), p("BIH_muharemovic","T·穆哈雷莫维奇","DEF",73), p("BIH_radeljic","S·拉代利奇","DEF",72),
      p("BIH_hadzikadunic","D·哈季卡杜尼奇","DEF",74), p("BIH_celic","N·切利奇","DEF",72),
      p("BIH_sunjic","I·舒尼奇","MID",76), p("BIH_basic","I·巴西奇","MID",74), p("BIH_burnic","D·布尔尼奇","MID",73),
      p("BIH_tahirovic","B·塔希罗维奇","MID",75), p("BIH_gigovic","A·吉戈维奇","MID",74), p("BIH_bajraktarevic","E·巴伊拉克塔雷维奇","MID",75),
      p("BIH_demirovic","E·德米罗维奇","FWD",79), p("BIH_lukic","J·卢基奇","FWD",73), p("BIH_bazdar","S·巴兹达尔","FWD",75),
      p("BIH_tabakovic","H·塔巴科维奇","FWD",77), p("BIH_dzeko","E·哲科","FWD",84)
    ]
  },
  {
    id: "QAT", name: "卡塔尔", group: "B", flag: "🇶🇦",
    players: [
      p("QAT_barsham","M·巴尔沙姆","GK",77), p("QAT_zakaria","S·扎卡里亚","GK",74), p("QAT_abunada","M·阿布纳达","GK",72),
      p("QAT_hussein","H·侯赛因","DEF",76), p("QAT_khoukhi","B·霍希","DEF",78), p("QAT_miguel","佩德罗·米格尔","DEF",77),
      p("QAT_mendes","卢卡斯·门德斯","DEF",75), p("QAT_brake","S·阿尔-布雷克","DEF",73), p("QAT_laaye","I·拉耶","DEF",74),
      p("QAT_alawi","A·阿拉维","DEF",72), p("QAT_boudiaf","K·布迪亚夫","MID",78), p("QAT_hatem","A·哈特姆","MID",76),
      p("QAT_madibo","A·马迪博","MID",75), p("QAT_fathi","A·法蒂","MID",74), p("QAT_jaber","J·贾比尔","MID",73),
      p("QAT_afif","阿克拉姆·阿菲夫","FWD",83), p("QAT_ali","阿尔莫埃兹·阿里","FWD",81), p("QAT_muntari","M·蒙塔里","FWD",76),
      p("QAT_edmilson","埃德米尔森","FWD",79), p("QAT_abdulrazzaq","Y·阿卜杜勒拉扎克","FWD",74), p("QAT_haydos","H·阿尔-海多斯","FWD",78),
      p("QAT_alaa","A·阿拉","FWD",73)
    ]
  },
  {
    id: "SUI", name: "瑞士", group: "B", flag: "🇨🇭",
    players: [
      p("SUI_kobel","G·科贝尔","GK",84), p("SUI_mvogo","Y·姆沃戈","GK",77), p("SUI_keller","M·凯勒","GK",75),
      p("SUI_akanji","M·阿坎吉","DEF",85), p("SUI_amenda","A·阿门达","DEF",76), p("SUI_comert","E·科默特","DEF",78),
      p("SUI_elvedi","N·埃尔维迪","DEF",80), p("SUI_jaquez","L·雅克","DEF",77), p("SUI_rodriguez","R·罗德里格斯","DEF",80),
      p("SUI_widmer","S·维德默","DEF",77), p("SUI_aebischer","M·埃比舍尔","MID",78), p("SUI_freuler","R·弗罗伊勒","MID",80),
      p("SUI_xhaka","G·扎卡","MID",84), p("SUI_zakaria","D·扎卡里亚","MID",81), p("SUI_sow","D·索乌","MID",79),
      p("SUI_jashari","A·贾沙里","MID",77), p("SUI_rieder","F·里德尔","MID",76), p("SUI_vargas","R·巴尔加斯","MID",78),
      p("SUI_amdouni","Z·阿姆杜尼","FWD",79), p("SUI_embolo","B·恩博洛","FWD",81), p("SUI_itten","C·伊滕","FWD",76),
      p("SUI_ndoye","D·恩多耶","FWD",80), p("SUI_okaford","N·奥卡福尔","FWD",78)
    ]
  },

  // ==================== GROUP C ====================
  {
    id: "BRA", name: "巴西", group: "C", flag: "🇧🇷",
    players: [
      p("BRA_alisson","阿利松","GK",90), p("BRA_ederson","埃德森","GK",88), p("BRA_weverton","韦弗顿","GK",80),
      p("BRA_marquinhos","马尔基尼奥斯","DEF",87), p("BRA_gabriel","加布里埃尔","DEF",85), p("BRA_bremer","布雷默","DEF",85),
      p("BRA_ibanez","伊巴涅斯","DEF",82), p("BRA_danilo","达尼洛","DEF",81), p("BRA_alexsandro","亚历克斯·桑德罗","DEF",80),
      p("BRA_douglass","道格拉斯·桑托斯","DEF",81), p("BRA_casemiro","卡塞米罗","MID",85), p("BRA_bguimaraes","布鲁诺·吉马良斯","MID",86),
      p("BRA_fabinho","法比尼奥","MID",83), p("BRA_paqueta","卢卡斯·帕奎塔","MID",84), p("BRA_edersona","埃德森（亚特兰大）","MID",82),
      p("BRA_vinicius","维尼修斯","FWD",90), p("BRA_raphinha","拉菲尼亚","FWD",87), p("BRA_cunha","马特乌斯·库尼亚","FWD",84),
      p("BRA_luizhenrique","路易斯·恩里克","FWD",83), p("BRA_endrick","恩德里克","FWD",82), p("BRA_martinelli","马蒂内利","FWD",84),
      p("BRA_neymar","内马尔","FWD",88), p("BRA_igor","伊戈尔·蒂亚戈","FWD",80), p("BRA_rayan","拉扬","FWD",79)
    ]
  },
  {
    id: "MAR", name: "摩洛哥", group: "C", flag: "🇲🇦",
    players: [
      p("MAR_bounou","Y·布努","GK",84), p("MAR_mohamedi","M·穆罕默迪","GK",76), p("MAR_tagnaouti","A·塔格纳乌蒂","GK",75),
      p("MAR_mazraoui","N·马兹拉维","DEF",82), p("MAR_salaheddine","A·萨拉赫-埃丁","DEF",77), p("MAR_belammari","Y·贝拉马里","DEF",75),
      p("MAR_aguerd","N·阿盖尔德","DEF",82), p("MAR_riad","C·里亚德","DEF",78), p("MAR_diop","I·迪奥普","DEF",76),
      p("MAR_hakimi","A·哈基米","DEF",86), p("MAR_elouahdi","Z·埃尔瓦赫迪","DEF",76), p("MAR_amrabat","S·阿姆拉巴特","MID",83),
      p("MAR_ounahi","A·奥纳希","MID",81), p("MAR_elkhanouss","B·埃尔哈努斯","MID",79), p("MAR_saibari","I·赛巴里","MID",78),
      p("MAR_bouaddi","A·布阿迪","MID",76), p("MAR_diaz","布拉希姆·迪亚斯","FWD",85), p("MAR_ezzalzouli","A·埃扎尔佐利","FWD",78),
      p("MAR_talbi","C·塔尔比","FWD",77), p("MAR_rahimi","S·拉希米","FWD",76), p("MAR_elkaabi","A·埃尔卡比","FWD",78),
      p("MAR_gessime","Y·杰西梅","FWD",76)
    ]
  },
  {
    id: "HAI", name: "海地", group: "C", flag: "🇭🇹",
    players: [
      p("HAI_placide","J·普拉西德","GK",73), p("HAI_pierre","A·皮埃尔","GK",71), p("HAI_duverger","J·杜韦格尔","GK",70),
      p("HAI_arcus","C·阿尔库斯","DEF",74), p("HAI_lacroix","D·拉克鲁瓦","DEF",72), p("HAI_experience","M·埃克斯佩里昂斯","DEF",71),
      p("HAI_duverne","J·杜韦尔纳","DEF",72), p("HAI_delcroix","H·德尔克鲁瓦","DEF",73), p("HAI_ade","R·阿代","DEF",71),
      p("HAI_pierrot","L·皮埃罗","MID",73), p("HAI_sainthe","C·圣特","MID",71), p("HAI_bellegarde","J·贝勒加德","MID",76),
      p("HAI_simon","D·西蒙","MID",72), p("HAI_nazon","D·纳宗","FWD",75), p("HAI_pierrotf","F·皮埃罗","FWD",74),
      p("HAI_isidor","W·伊西多尔","FWD",77), p("HAI_casimir","J·卡西米尔","FWD",73), p("HAI_etienne","D·艾蒂安","FWD",73),
      p("HAI_providence","R·普罗维登斯","FWD",72)
    ]
  },
  {
    id: "SCO", name: "苏格兰", group: "C", flag: "SCO",
    players: [
      p("SCO_gordon","C·戈登","GK",79), p("SCO_gunn","A·冈恩","GK",78), p("SCO_kelly","L·凯利","GK",75),
      p("SCO_hanley","G·汉利","DEF",77), p("SCO_hendry","J·亨德利","DEF",76), p("SCO_hickey","A·希基","DEF",80),
      p("SCO_mckenna","S·麦肯纳","DEF",78), p("SCO_patterson","N·帕特森","DEF",77), p("SCO_robertson","A·罗伯逊","DEF",86),
      p("SCO_souttar","J·苏塔尔","DEF",76), p("SCO_tierney","K·蒂尔尼","DEF",82), p("SCO_christie","R·克里斯蒂","MID",79),
      p("SCO_ferguson","L·弗格森","MID",80), p("SCO_mcginn","J·麦金","MID",83), p("SCO_mclean","K·麦克莱恩","MID",77),
      p("SCO_mctominay","S·麦克托米奈","MID",82), p("SCO_adams","C·亚当斯","FWD",80), p("SCO_dykes","L·戴克斯","FWD",77),
      p("SCO_shankland","L·香克兰","FWD",76), p("SCO_stewart","R·斯图尔特","FWD",75), p("SCO_fletcher","T·弗莱彻","FWD",74),
      p("SCO_hirst","G·赫斯特","FWD",74)
    ]
  },

  // ==================== GROUP D ====================
  {
    id: "USA", name: "美国", group: "D", flag: "🇺🇸",
    players: [
      p("USA_turner","M·特纳","GK",80), p("USA_brady","C·布雷迪","GK",76), p("USA_freese","M·弗里兹","GK",74),
      p("USA_dest","S·德斯特","DEF",79), p("USA_rees","T·里姆","DEF",78), p("USA_richards","C·理查兹","DEF",80),
      p("USA_robinson","A·罗宾逊","DEF",83), p("USA_scally","J·斯卡利","DEF",78), p("USA_trusty","A·特拉斯蒂","DEF",77),
      p("USA_mckenzie","M·麦肯齐","DEF",76), p("USA_adams","T·亚当斯","MID",82), p("USA_mckennie","W·麦肯尼","MID",82),
      p("USA_reyna","G·雷纳","MID",80), p("USA_tillman","M·蒂尔曼","MID",78), p("USA_roldan","C·罗尔丹","MID",77),
      p("USA_pulisic","C·普利西奇","FWD",85), p("USA_balogun","F·巴洛贡","FWD",82), p("USA_pepi","R·佩皮","FWD",79),
      p("USA_weah","T·维阿","FWD",80), p("USA_aaronson","B·阿伦森","MID",78), p("USA_wright","H·赖特","FWD",77),
      p("USA_zendejas","A·曾德哈斯","FWD",76)
    ]
  },
  {
    id: "PAR", name: "巴拉圭", group: "D", flag: "🇵🇾",
    players: [
      p("PAR_fernandez","R·费尔南德斯","GK",77), p("PAR_gill","O·吉尔","GK",73), p("PAR_olveira","G·奥尔韦拉","GK",72),
      p("PAR_alderete","O·阿尔德雷特","DEF",79), p("PAR_alonso","J·阿隆索","DEF",77), p("PAR_balbuena","F·巴尔武埃纳","DEF",78),
      p("PAR_caceres","J·卡塞雷斯","DEF",76), p("PAR_gomez","G·戈麦斯","DEF",80), p("PAR_velazquez","G·贝拉斯克斯","DEF",74),
      p("PAR_bobadilla","D·博瓦迪利亚","MID",75), p("PAR_cubas","A·库瓦斯","MID",76), p("PAR_gomez","D·戈麦斯","MID",78),
      p("PAR_enciso","J·恩西索","MID",79), p("PAR_romero","A·罗梅罗","MID",77), p("PAR_almiron","M·阿尔米隆","FWD",82),
      p("PAR_sanabria","A·萨纳夫里亚","FWD",78), p("PAR_sosa","R·索萨","FWD",76), p("PAR_arce","A·阿尔塞","FWD",74),
      p("PAR_avalos","G·阿瓦洛斯","FWD",75), p("PAR_pitta","I·皮塔","FWD",75)
    ]
  },
  {
    id: "AUS", name: "澳大利亚", group: "D", flag: "🇦🇺",
    players: [
      p("AUS_ryan","M·瑞安","GK",80), p("AUS_izzo","P·伊佐","GK",75), p("AUS_beach","P·比奇","GK",73),
      p("AUS_behich","A·贝希奇","DEF",77), p("AUS_bos","J·博斯","DEF",78), p("AUS_burgess","C·伯吉斯","DEF",76),
      p("AUS_circati","A·奇尔卡蒂","DEF",77), p("AUS_souttar","H·苏塔","DEF",79), p("AUS_degenek","M·德格内克","DEF",76),
      p("AUS_devlin","C·德夫林","MID",75), p("AUS_irvine","J·欧文","MID",79), p("AUS_metcalfe","C·梅特卡夫","MID",76),
      p("AUS_oneill","A·奥尼尔","MID",75), p("AUS_hrustic","A·赫鲁斯蒂奇","MID",77), p("AUS_leckie","M·莱基","FWD",79),
      p("AUS_mabil","A·马比尔","FWD",76), p("AUS_irankunda","N·伊兰昆达","FWD",77), p("AUS_toure","M·图雷","FWD",75),
      p("AUS_velupillay","N·韦卢皮莱","FWD",74), p("AUS_yengi","T·延吉","FWD",75)
    ]
  },
  {
    id: "TUR", name: "土耳其", group: "D", flag: "🇹🇷",
    players: [
      p("TUR_bayindir","A·巴因德尔","GK",79), p("TUR_gunok","M·古诺克","GK",78), p("TUR_cakir","U·恰基尔","GK",77),
      p("TUR_bardakci","A·巴尔达克奇","DEF",78), p("TUR_demiral","M·德米拉尔","DEF",81), p("TUR_kadioglu","F·卡迪奥卢","DEF",80),
      p("TUR_muldur","M·米迪尔","DEF",77), p("TUR_kabak","O·卡巴克","DEF",79), p("TUR_soyunuc","C·瑟云聚","DEF",81),
      p("TUR_celik","Z·切利克","DEF",78), p("TUR_calhanoglu","H·恰尔汗奥卢","MID",86), p("TUR_yuksek","I·于克塞克","MID",77),
      p("TUR_ozcan","S·厄兹詹","MID",78), p("TUR_kokcu","O·柯克曲","MID",80), p("TUR_guler","A·居莱尔","MID",82),
      p("TUR_yildiz","K·伊尔迪兹","FWD",81), p("TUR_akturkoglu","K·阿克蒂尔科奥卢","FWD",79), p("TUR_yilmaz","B·伊尔马兹","FWD",78),
      p("TUR_kahveci","I·卡赫韦奇","FWD",77), p("TUR_gul","D·居尔","FWD",76), p("TUR_aydin","O·艾丁","FWD",75)
    ]
  },

  // ==================== GROUP E ====================
  {
    id: "GER", name: "德国", group: "E", flag: "🇩🇪",
    players: [
      p("GER_baumann","O·鲍曼","GK",82), p("GER_neuer","M·诺伊尔","GK",86), p("GER_nubel","A·努贝尔","GK",82),
      p("GER_anton","W·安东","DEF",82), p("GER_raum","D·劳姆","DEF",81), p("GER_rudiger","A·吕迪格","DEF",87),
      p("GER_schlotterbeck","N·施洛特贝克","DEF",83), p("GER_tah","J·塔","DEF",84), p("GER_thiaw","M·蒂奥","DEF",81),
      p("GER_kimmich","J·基米希","MID",87), p("GER_goretzka","L·戈雷茨卡","MID",84), p("GER_wirtz","F·维尔茨","MID",87),
      p("GER_musiala","J·穆西亚拉","MID",87), p("GER_pavlovic","A·帕夫洛维奇","MID",80), p("GER_stiller","A·施蒂勒","MID",80),
      p("GER_sane","L·萨内","FWD",84), p("GER_havertz","K·哈弗茨","FWD",85), p("GER_undav","D·翁达夫","FWD",82),
      p("GER_beier","M·拜尔","FWD",80), p("GER_lewe","J·莱韦林","FWD",78), p("GER_woltemade","N·沃尔特马德","FWD",78),
      p("GER_karl","L·卡尔","FWD",77)
    ]
  },
  {
    id: "CUR", name: "库拉索", group: "E", flag: "🇨🇼",
    players: [
      p("CUR_room","E·罗姆","GK",73), p("CUR_bodak","T·博达克","GK",70), p("CUR_doornbusch","T·多恩布施","GK",69),
      p("CUR_bazoer","R·巴佐尔","DEF",76), p("CUR_brenet","J·布雷内特","DEF",72), p("CUR_gae","J·加里","DEF",73),
      p("CUR_sambo","S·桑博","DEF",71), p("CUR_floranus","S·弗洛拉努斯","DEF",72), p("CUR_obispo","A·奥比斯波","DEF",73),
      p("CUR_bacuna","J·巴库纳","MID",75), p("CUR_bacunal","L·巴库纳","MID",74), p("CUR_roemeratoe","G·罗梅拉托","MID",72),
      p("CUR_noslin","T·诺斯林","FWD",74), p("CUR_chong","T·钟","FWD",76), p("CUR_gorre","K·戈雷","FWD",73),
      p("CUR_hansen","S·汉森","FWD",75), p("CUR_kastaneer","G·卡斯塔尼尔","FWD",72), p("CUR_janga","J·扬加","FWD",73),
      p("CUR_locadia","J·洛卡迪亚","FWD",74), p("CUR_margaritha","J·马尔加里塔","FWD",71)
    ]
  },
  {
    id: "CIV", name: "科特迪瓦", group: "E", flag: "🇨🇮",
    players: [
      p("CIV_fofana","Y·福法纳","GK",78), p("CIV_kone","M·科内","GK",75), p("CIV_lafont","A·拉丰","GK",77),
      p("CIV_agbadou","E·阿格巴杜","DEF",76), p("CIV_diomande","O·迪奥曼德","DEF",80), p("CIV_doue","G·杜埃","DEF",75),
      p("CIV_kossounou","O·科苏努","DEF",81), p("CIV_ndicka","E·恩迪卡","DEF",83), p("CIV_singo","W·辛戈","DEF",79),
      p("CIV_kessie","F·凯西","MID",85), p("CIV_sangare","I·桑加雷","MID",82), p("CIV_fofana","S·福法纳","MID",81),
      p("CIV_seri","J·塞里","MID",78), p("CIV_adringra","S·阿丁格拉","FWD",81), p("CIV_diallo","阿马德·迪亚洛","FWD",82),
      p("CIV_pepe","N·佩佩","FWD",80), p("CIV_diakite","O·迪亚基特","FWD",77), p("CIV_guessand","E·盖桑","FWD",78),
      p("CIV_toure","B·图雷","FWD",79), p("CIV_wahi","E·瓦希","FWD",80), p("CIV_bonny","A·邦尼","FWD",78)
    ]
  },
  {
    id: "ECU", name: "厄瓜多尔", group: "E", flag: "🇪🇨",
    players: [
      p("ECU_galindez","H·加林德斯","GK",77), p("ECU_ramirez","M·拉米雷斯","GK",74), p("ECU_valle","G·巴列","GK",73),
      p("ECU_hincapie","P·因卡皮耶","DEF",84), p("ECU_pacho","W·帕乔","DEF",83), p("ECU_estupinan","P·埃斯图皮南","DEF",83),
      p("ECU_torres","F·托雷斯","DEF",79), p("ECU_ordonez","J·奥多涅斯","DEF",78), p("ECU_preciado","A·普雷西亚多","DEF",78),
      p("ECU_caicedo","M·凯塞多","MID",85), p("ECU_franco","A·弗朗科","MID",78), p("ECU_paez","K·派斯","MID",79),
      p("ECU_vite","P·维特","MID",76), p("ECU_medina","Y·梅迪纳","MID",77), p("ECU_valencia","E·瓦伦西亚","FWD",82),
      p("ECU_rodriguez","K·罗德里格斯","FWD",76), p("ECU_caicedoj","J·凯塞多","FWD",77), p("ECU_angulo","N·安古洛","FWD",75),
      p("ECU_arevalo","J·阿雷瓦洛","FWD",74), p("ECU_valenciaa","A·瓦伦西亚","FWD",75)
    ]
  },

  // ==================== GROUP F ====================
  {
    id: "NED", name: "荷兰", group: "F", flag: "🇳🇱",
    players: [
      p("NED_verbruggen","B·费布鲁亨","GK",84), p("NED_flekken","M·弗莱肯","GK",83), p("NED_roefs","R·鲁夫斯","GK",76),
      p("NED_vandijk","V·范迪克","DEF",89), p("NED_vanhecke","J·范赫克","DEF",82), p("NED_ake","N·阿克","DEF",85),
      p("NED_vandeven","M·范德文","DEF",84), p("NED_dumfries","D·邓弗里斯","DEF",83), p("NED_hato","J·哈托","DEF",80),
      p("NED_timber","J·廷贝尔","DEF",84), p("NED_fdjong","F·德容","MID",87), p("NED_reijnders","T·赖因德斯","MID",85),
      p("NED_koopmeiners","T·库普梅纳斯","MID",84), p("NED_gravenberch","R·赫拉芬贝赫","MID",83), p("NED_deroon","M·德容恩","MID",81),
      p("NED_gakpo","C·加克波","FWD",85), p("NED_malen","D·马伦","FWD",82), p("NED_depay","M·德佩","FWD",84),
      p("NED_weghorst","W·韦格霍斯特","FWD",81), p("NED_brobbey","B·布罗比","FWD",81), p("NED_lang","N·朗","FWD",80),
      p("NED_summerville","C·萨默维尔","FWD",79)
    ]
  },
  {
    id: "JPN", name: "日本", group: "F", flag: "🇯🇵",
    players: [
      p("JPN_hayakawa","早川友基","GK",76), p("JPN_osako","大迫敬介","GK",77), p("JPN_suzukiz","铃木彩艳","GK",78),
      p("JPN_nagatomo","长友佑都","DEF",77), p("JPN_taniguchi","谷口彰悟","DEF",79), p("JPN_itakura","板仓滉","DEF",81),
      p("JPN_tomiyasu","富安健洋","DEF",83), p("JPN_ito","伊藤洋辉","DEF",81), p("JPN_watanabe","渡边刚","DEF",78),
      p("JPN_sugawara","菅原由势","DEF",77), p("JPN_endo","远藤航","MID",83), p("JPN_kamada","镰田大地","MID",82),
      p("JPN_doan","堂安律","MID",81), p("JPN_kubo","久保建英","MID",83), p("JPN_tanaka","田中碧","MID",79),
      p("JPN_itoj","伊东纯也","MID",80), p("JPN_minamino","南野拓实","FWD",81), p("JPN_ueda","上田绮世","FWD",79),
      p("JPN_nakamura","中村敬斗","FWD",78), p("JPN_suzukiy","铃木优磨","FWD",78), p("JPN_maeda","前田大然","FWD",77),
      p("JPN_ogawa","小川航基","FWD",77)
    ]
  },
  {
    id: "SWE", name: "瑞典", group: "F", flag: "🇸🇪",
    players: [
      p("SWE_johansson","V·约翰松","GK",78), p("SWE_nordfeldt","K·努德费尔特","GK",76), p("SWE_zetterstrom","J·泽特斯特伦","GK",74),
      p("SWE_lindelof","V·林德洛夫","DEF",82), p("SWE_hien","I·希恩","DEF",80), p("SWE_starfelt","C·斯塔费尔特","DEF",79),
      p("SWE_gudmundsson","G·古德蒙德松","DEF",77), p("SWE_holm","E·霍尔姆","DEF",77), p("SWE_svensson","D·斯文松","DEF",78),
      p("SWE_ekdal","H·埃克达尔","MID",79), p("SWE_svanberg","M·斯万贝里","MID",77), p("SWE_olsson","G·奥尔松","MID",76),
      p("SWE_ayari","Y·阿亚里","MID",75), p("SWE_bergvall","L·贝里瓦尔","MID",77), p("SWE_elanga","A·埃兰加","FWD",79),
      p("SWE_gyokeres","V·约克雷斯","FWD",86), p("SWE_isak","A·伊萨克","FWD",86), p("SWE_karlstrom","J·卡尔斯特伦","MID",76),
      p("SWE_alit","T·阿里","FWD",74), p("SWE_nygren","B·尼格伦","FWD",74), p("SWE_zeneli","B·泽内利","FWD",75)
    ]
  },
  {
    id: "TUN", name: "突尼斯", group: "F", flag: "🇹🇳",
    players: [
      p("TUN_dahmen","A·达赫门","GK",77), p("TUN_ben","B·本·赛义德","GK",75), p("TUN_hasan","M·哈桑","GK",73),
      p("TUN_talbi","M·塔尔比","DEF",79), p("TUN_meriah","Y·梅里亚","DEF",78), p("TUN_bronn","D·布朗","DEF",77),
      p("TUN_abdi","A·阿卜迪","DEF",76), p("TUN_kechrida","W·凯奇里达","DEF",75), p("TUN_ghandri","H·甘德里","DEF",74),
      p("TUN_skhiri","E·斯希里","MID",81), p("TUN_laidouni","A·莱杜尼","MID",79), p("TUN_slimane","N·斯利马内","MID",77),
      p("TUN_benromdhane","F·本·罗姆丹","MID",76), p("TUN_rafia","H·拉菲亚","MID",75), p("TUN_msakni","Y·姆萨克尼","FWD",81),
      p("TUN_jaziri","S·贾齐里","FWD",78), p("TUN_khenissi","T·赫尼西","FWD",77), p("TUN_benayed","Y·本·阿耶德","FWD",75),
      p("TUN_abdi","A·阿卜迪","FWD",74), p("TUN_mejbri","H·梅杰布里","MID",76)
    ]
  },

  // ==================== GROUP G ====================
  {
    id: "BEL", name: "比利时", group: "G", flag: "🇧🇪",
    players: [
      p("BEL_courtois","T·库尔图瓦","GK",89), p("BEL_lammens","S·拉门斯","GK",79), p("BEL_penders","M·彭德斯","GK",77),
      p("BEL_castagne","T·卡斯塔涅","DEF",82), p("BEL_debast","Z·德巴斯特","DEF",80), p("BEL_decuyper","M·德克伊珀","DEF",78),
      p("BEL_dwinter","K·德温特","DEF",79), p("BEL_meunier","T·默尼耶","DEF",80), p("BEL_theate","A·蒂特","DEF",81),
      p("BEL_debruyne","K·德布劳内","MID",90), p("BEL_onana","A·奥纳纳","MID",83), p("BEL_tielemans","Y·蒂勒曼斯","MID",84),
      p("BEL_vanaken","H·瓦纳肯","MID",82), p("BEL_witsel","A·维特塞尔","MID",81), p("BEL_lukaku","R·卢卡库","FWD",86),
      p("BEL_doku","J·多库","FWD",84), p("BEL_trossard","L·特罗萨德","FWD",83), p("BEL_dketelaere","C·德凯特拉雷","FWD",81),
      p("BEL_lukebakio","D·卢克巴吉奥","FWD",80), p("BEL_openda","L·奥蓬达","FWD",82), p("BEL_saelemaekers","A·萨勒马克尔斯","MID",79)
    ]
  },
  {
    id: "EGY", name: "埃及", group: "G", flag: "🇪🇬",
    players: [
      p("EGY_elshenawy","M·埃尔-舍纳维","GK",79), p("EGY_shobeir","M·肖贝尔","GK",75), p("EGY_soliman","E·索利曼","GK",73),
      p("EGY_abdelmonem","M·阿卜杜勒莫内姆","DEF",80), p("EGY_rabia","R·拉比亚","DEF",77), p("EGY_hany","M·汉尼","DEF",76),
      p("EGY_fatouh","A·法图赫","DEF",75), p("EGY_ibrahim","Y·易卜拉欣","DEF",74), p("EGY_ashour","E·阿舒尔","MID",78),
      p("EGY_fathi","H·法蒂","MID",76), p("EGY_lashin","M·拉欣","MID",77), p("EGY_elsaid","A·埃尔-赛义德","MID",76),
      p("EGY_zizo","A·赛义德·齐齐","MID",78), p("EGY_marmoush","O·马尔穆什","FWD",85), p("EGY_salah","M·萨拉赫","FWD",91),
      p("EGY_trezeguet","特雷泽盖","FWD",80), p("EGY_adel","I·阿德尔","FWD",76), p("EGY_zico","M·齐科","FWD",77),
      p("EGY_mohamed","T·穆罕默德","FWD",75)
    ]
  },
  {
    id: "IRN", name: "伊朗", group: "G", flag: "🇮🇷",
    players: [
      p("IRN_beiranvand","A·贝兰万德","GK",78), p("IRN_hosseini","H·侯赛尼","GK",76), p("IRN_niazmand","P·尼亚兹曼德","GK",74),
      p("IRN_khalilzadeh","S·哈利勒扎德","DEF",77), p("IRN_kanaani","H·卡纳尼","DEF",78), p("IRN_hajsafi","E·哈吉萨菲","DEF",76),
      p("IRN_mohammadi","M·穆罕默迪","DEF",76), p("IRN_ezatolahi","S·埃扎托拉希","MID",79), p("IRN_ghoddos","S·古多斯","MID",78),
      p("IRN_jahanbakhsh","A·贾汉巴赫什","MID",80), p("IRN_torabi","M·托拉比","MID",76), p("IRN_ghayedi","M·盖迪","MID",77),
      p("IRN_taremi","M·塔雷米","FWD",83), p("IRN_alipour","A·阿利普尔","FWD",76), p("IRN_ansarifard","K·安萨里法德","FWD",77),
      p("IRN_moghanlou","S·莫汉卢","FWD",75), p("IRN_mohebi","M·莫赫比","FWD",75), p("IRN_razzaghinia","A·拉扎吉尼亚","MID",74)
    ]
  },
  {
    id: "NZL", name: "新西兰", group: "G", flag: "🇳🇿",
    players: [
      p("NZL_crocombe","M·克罗科姆","GK",74), p("NZL_paulsen","A·保尔森","GK",73), p("NZL_woud","M·伍德","GK",71),
      p("NZL_cacace","L·卡卡切","DEF",77), p("NZL_boxall","M·博克索尔","DEF",75), p("NZL_pijnaker","N·皮纳克尔","DEF",74),
      p("NZL_smith","T·史密斯","DEF",76), p("NZL_payne","T·佩恩","DEF",73), p("NZL_surman","F·苏尔曼","DEF",72),
      p("NZL_stamenic","M·斯塔梅尼奇","MID",76), p("NZL_just","E·贾斯特","MID",74), p("NZL_garbett","M·加贝特","MID",75),
      p("NZL_bell","J·贝尔","MID",73), p("NZL_singh","S·辛格","MID",74), p("NZL_wood","C·伍德","FWD",83),
      p("NZL_waine","B·韦恩","FWD",75), p("NZL_barbarouses","K·巴巴鲁塞斯","FWD",76), p("NZL_mccowatt","C·麦科瓦特","FWD",73),
      p("NZL_randall","J·兰德尔","FWD",72)
    ]
  },

  // ==================== GROUP H ====================
  {
    id: "ESP", name: "西班牙", group: "H", flag: "🇪🇸",
    players: [
      p("ESP_simon","乌奈·西蒙","GK",86), p("ESP_raya","大卫·拉亚","GK",85), p("ESP_garcia","霍安·加西亚","GK",80),
      p("ESP_cucurella","M·库库雷利亚","DEF",83), p("ESP_grimaldo","A·格里马尔多","DEF",84), p("ESP_cubarsi","P·库巴西","DEF",84),
      p("ESP_laporte","A·拉波尔特","DEF",85), p("ESP_garciae","埃里克·加西亚","DEF",81), p("ESP_porro","P·波罗","DEF",82),
      p("ESP_rodri","罗德里","MID",91), p("ESP_pedri","佩德里","MID",87), p("ESP_ruiz","法比安·鲁伊斯","MID",86),
      p("ESP_zubimendi","M·苏维门迪","MID",85), p("ESP_gavi","加维","MID",84), p("ESP_olmo","达尼·奥尔莫","MID",85),
      p("ESP_yamal","L·亚马尔","FWD",88), p("ESP_nico","尼科·威廉斯","FWD",86), p("ESP_torres","F·托雷斯","FWD",83),
      p("ESP_morata","Á·莫拉塔","FWD",84), p("ESP_oyarzabal","M·奥亚萨瓦尔","FWD",83), p("ESP_pino","Y·皮诺","FWD",81),
      p("ESP_iglesias","B·伊格莱西亚斯","FWD",81)
    ]
  },
  {
    id: "CPV", name: "佛得角", group: "H", flag: "🇨🇻",
    players: [
      p("CPV_sousa","J·索萨","GK",73), p("CPV_dias","I·迪亚斯","GK",71), p("CPV_furtado","F·富尔塔多","GK",70),
      p("CPV_stopira","S·斯托皮拉","DEF",74), p("CPV_costa","D·科斯塔","DEF",73), p("CPV_furtadod","D·富尔塔多","DEF",72),
      p("CPV_ponck","P·蓬克","DEF",71), p("CPV_roberto","J·罗伯托","DEF",72), p("CPV_duarte","R·杜阿尔特","MID",74),
      p("CPV_cabral","J·卡布拉尔","MID",73), p("CPV_monteiro","K·蒙泰罗","MID",73), p("CPV_almeida","N·阿尔梅达","MID",72),
      p("CPV_andrade","W·安德拉德","FWD",75), p("CPV_mendes","R·门德斯","FWD",74), p("CPV_gomes","R·戈麦斯","FWD",73),
      p("CPV_tavares","J·塔瓦雷斯","FWD",73), p("CPV_fortes","G·福尔特斯","FWD",72), p("CPV_borges","L·博尔赫斯","FWD",71)
    ]
  },
  {
    id: "KSA", name: "沙特阿拉伯", group: "H", flag: "🇸🇦",
    players: [
      p("KSA_owais","M·奥韦斯","GK",77), p("KSA_akyd","N·阿尔-阿基迪","GK",75), p("KSA_alshehri","M·阿尔-谢赫里","GK",72),
      p("KSA_ambarki","A·阿姆里","DEF",76), p("KSA_bulayhi","A·布拉伊希","DEF",77), p("KSA_alshahrani","Y·阿尔-沙赫拉尼","DEF",75),
      p("KSA_tambakti","H·坦巴克蒂","DEF",75), p("KSA_abdulhamid","S·阿卜杜勒哈米德","DEF",78), p("KSA_kanno","M·坎诺","MID",77),
      p("KSA_almaliki","A·阿尔-马勒基","MID",75), p("KSA_alnaji","M·阿尔-纳吉","MID",74), p("KSA_alshehrim","A·阿尔-谢赫里","MID",73),
      p("KSA_dawsari","S·阿尔-多萨里","FWD",81), p("KSA_albrikan","F·阿尔-布里坎","FWD",78), p("KSA_bahebri","H·巴赫卜里","FWD",76),
      p("KSA_alshehria","S·阿尔-谢赫里","FWD",76), p("KSA_radif","A·拉迪夫","FWD",74), p("KSA_alghannam","A·阿尔-甘纳姆","MID",75),
      p("KSA_alshamrani","Y·阿尔-沙姆拉尼","FWD",74)
    ]
  },
  {
    id: "URU", name: "乌拉圭", group: "H", flag: "🇺🇾",
    players: [
      p("URU_rochet","S·罗切特","GK",82), p("URU_muslera","F·穆斯莱拉","GK",80), p("URU_mele","S·梅莱","GK",77),
      p("URU_araújo","R·阿劳霍","DEF",87), p("URU_gimenez","J·希门尼斯","DEF",84), p("URU_varela","G·巴雷拉","DEF",80),
      p("URU_olivera","M·奥利韦拉","DEF",79), p("URU_vinha","M·比尼亚","DEF",79), p("URU_sanabria","J·萨纳布里亚","DEF",77),
      p("URU_ugarte","M·乌加特","MID",84), p("URU_valverde","F·巴尔韦德","MID",88), p("URU_bentancur","R·本坦库尔","MID",84),
      p("URU_aracajo","A·阿劳霍","MID",78), p("URU_arrascaeta","G·德阿拉斯卡埃塔","MID",83), p("URU_delacruz","N·德拉克鲁斯","MID",81),
      p("URU_pellistri","F·佩利斯特里","FWD",79), p("URU_nunez","D·努涅斯","FWD",85), p("URU_aguirre","R·阿吉雷","FWD",77),
      p("URU_vinas","F·比尼亚斯","FWD",76), p("URU_rodriguez","B·罗德里格斯","FWD",75)
    ]
  },

  // ==================== GROUP I ====================
  {
    id: "FRA", name: "法国", group: "I", flag: "🇫🇷",
    players: [
      p("FRA_maignan","M·迈尼昂","GK",87), p("FRA_risser","R·里塞尔","GK",78), p("FRA_samba","B·桑巴","GK",81),
      p("FRA_digne","L·迪涅","DEF",82), p("FRA_gusto","M·古斯托","DEF",82), p("FRA_konate","I·科纳特","DEF",86),
      p("FRA_kounde","J·孔德","DEF",85), p("FRA_saliba","W·萨利巴","DEF",87), p("FRA_upamecano","D·于帕梅卡诺","DEF",84),
      p("FRA_lacroix","M·拉克鲁瓦","DEF",81), p("FRA_hernandez","T·埃尔南德斯","DEF",84), p("FRA_kante","N·坎特","MID",86),
      p("FRA_rabiot","A·拉比奥","MID",84), p("FRA_tchouameni","A·楚阿梅尼","MID",86), p("FRA_zaire","W·扎伊尔-埃梅里","MID",81),
      p("FRA_mbappe","K·姆巴佩","FWD",91), p("FRA_dembele","O·登贝莱","FWD",84), p("FRA_olise","M·奥利斯","FWD",83),
      p("FRA_thuram","M·图拉姆","FWD",84), p("FRA_kolo","R·科洛-穆阿尼","FWD",83), p("FRA_barcola","B·巴尔科拉","FWD",82),
      p("FRA_mateta","J·马特塔","FWD",81)
    ]
  },
  {
    id: "SEN", name: "塞内加尔", group: "I", flag: "🇸🇳",
    players: [
      p("SEN_mendy","E·门迪","GK",83), p("SEN_gomis","A·戈米斯","GK",78), p("SEN_diallo","B·迪亚洛","GK",75),
      p("SEN_koulibaly","K·库利巴利","DEF",85), p("SEN_niakhate","M·尼亚卡特","DEF",80), p("SEN_jakobs","I·雅各布斯","DEF",79),
      p("SEN_diatta","K·迪亚塔","DEF",78), p("SEN_cisse","P·西塞","DEF",77), p("SEN_mpy","F·姆帕伊","DEF",76),
      p("SEN_sar","I·萨尔","MID",82), p("SEN_ndiaye","P·恩迪亚耶","MID",80), p("SEN_guerre","P·盖耶","MID",81),
      p("SEN_mendes","N·门德斯","MID",78), p("SEN_diouf","P·迪乌夫","MID",77), p("SEN_mane","S·马内","FWD",85),
      p("SEN_dia","B·迪亚","FWD",81), p("SEN_diong","F·迪昂","FWD",79), p("SEN_jackson","N·杰克逊","FWD",82),
      p("SEN_ndiaye","A·恩迪亚耶","FWD",78), p("SEN_balde","K·巴尔德","FWD",77)
    ]
  },
  {
    id: "IRQ", name: "伊拉克", group: "I", flag: "🇮🇶",
    players: [
      p("IRQ_hasan","J·哈桑","GK",76), p("IRQ_talib","F·塔利卜","GK",73), p("IRQ_ahmed","M·艾哈迈德","GK",72),
      p("IRQ_natiq","S·纳提克","DEF",75), p("IRQ_attwan","M·阿特万","DEF",74), p("IRQ_adnan","A·阿德南","DEF",76),
      p("IRQ_hassan","A·哈桑","DEF",73), p("IRQ_kareem","H·卡里姆","DEF",72), p("IRQ_alial","A·阿里","MID",75),
      p("IRQ_bayesh","I·巴耶什","MID",76), p("IRQ_amari","M·阿马里","MID",74), p("IRQ_hassein","K·侯赛因","MID",73),
      p("IRQ_mohsen","A·莫赫森","MID",73), p("IRQ_hussein","A·侯赛因","FWD",77), p("IRQ_ali","M·阿里","FWD",76),
      p("IRQ_jasim","A·贾西姆","FWD",74), p("IRQ_abdulkareem","M·阿卜杜勒卡里姆","FWD",75), p("IRQ_alialaa","A·阿拉","FWD",73)
    ]
  },
  {
    id: "NOR", name: "挪威", group: "I", flag: "🇳🇴",
    players: [
      p("NOR_nyland","Ø·尼兰德","GK",79), p("NOR_selvik","E·塞尔维克","GK",77), p("NOR_tangvik","S·坦格维克","GK",76),
      p("NOR_ryerson","J·瑞尔森","DEF",81), p("NOR_pedersen","M·佩德森","DEF",79), p("NOR_hincape","D·沃尔费","DEF",77),
      p("NOR_bjorkan","F·比约坎","DEF",76), p("NOR_ajer","K·阿耶","DEF",81), p("NOR_ostigard","L·厄斯蒂高","DEF",80),
      p("NOR_odegaard","M·厄德高","MID",87), p("NOR_berge","S·贝尔格","MID",81), p("NOR_aursnes","F·奥尔斯内斯","MID",82),
      p("NOR_thorsby","M·托尔斯比","MID",78), p("NOR_thorstvedt","K·索尔斯比","MID",78), p("NOR_haaland","E·哈兰德","FWD",91),
      p("NOR_sorloth","A·索尔洛特","FWD",84), p("NOR_nusa","A·努萨","FWD",80), p("NOR_larsen","J·拉尔森","FWD",79),
      p("NOR_bobb","O·博布","FWD",78), p("NOR_schjelderup","A·谢尔德鲁普","FWD",77)
    ]
  },

  // ==================== GROUP J ====================
  {
    id: "ARG", name: "阿根廷", group: "J", flag: "🇦🇷",
    players: [
      p("ARG_emartinez","E·马丁内斯","GK",88), p("ARG_musso","J·穆索","GK",82), p("ARG_rulli","G·鲁利","GK",81),
      p("ARG_romero","C·罗梅罗","DEF",87), p("ARG_martinezl","L·马丁内斯","DEF",85), p("ARG_molina","N·莫利纳","DEF",83),
      p("ARG_tagliafico","N·塔利亚菲科","DEF",82), p("ARG_otamendi","N·奥塔门迪","DEF",83), p("ARG_medina","F·梅迪纳","DEF",80),
      p("ARG_depaul","R·德保罗","MID",86), p("ARG_fernandez","E·费尔南德斯","MID",85), p("ARG_macallister","A·麦卡利斯特","MID",86),
      p("ARG_lo Celso","G·洛塞尔索","MID",83), p("ARG_palacios","E·帕拉西奥斯","MID",82), p("ARG_paredes","L·帕雷德斯","MID",82),
      p("ARG_messi","L·梅西","FWD",90), p("ARG_alvarez","J·阿尔瓦雷斯","FWD",85), p("ARG_martinezli","L·马丁内斯（国米）","FWD",84),
      p("ARG_gonzalez","N·冈萨雷斯","FWD",83), p("ARG_almada","T·阿尔马达","MID",81), p("ARG_simeone","G·西蒙尼","FWD",82)
    ]
  },
  {
    id: "ALG", name: "阿尔及利亚", group: "J", flag: "🇩🇿",
    players: [
      p("ALG_mandrea","A·曼德雷亚","GK",77), p("ALG_guendouz","T·甘杜兹","GK",74), p("ALG_asselah","A·阿塞拉","GK",72),
      p("ALG_mandi","A·曼迪","DEF",80), p("ALG_touba","M·图巴","DEF",76), p("ALG_aitnouri","R·艾特-努里","DEF",78),
      p("ALG_bensebaini","R·本塞拜尼","DEF",81), p("ALG_bedrane","A·贝德兰","DEF",75), p("ALG_tahrat","M·塔赫拉特","DEF",74),
      p("ALG_bentaleb","N·本塔莱布","MID",78), p("ALG_zerrouki","R·泽鲁基","MID",77), p("ALG_bendebka","S·本德布卡","MID",76),
      p("ALG_bennacer","I·本纳塞尔","MID",83), p("ALG_chaibi","F·沙伊比","MID",79), p("ALG_mahrez","R·马赫雷斯","FWD",85),
      p("ALG_bounedjah","B·布内贾","FWD",80), p("ALG_ounas","A·乌纳斯","FWD",78), p("ALG_slimani","I·斯利马尼","FWD",79),
      p("ALG_amoura","M·阿穆拉","FWD",78), p("ALG_benrahma","S·本拉赫马","FWD",79)
    ]
  },
  {
    id: "AUT", name: "奥地利", group: "J", flag: "🇦🇹",
    players: [
      p("AUT_lindner","H·林德纳","GK",77), p("AUT_schlager","A·施拉格","GK",76), p("AUT_pentz","P·彭茨","GK",75),
      p("AUT_danjuma","S·丹朱马","DEF",74), p("AUT_lainer","S·莱纳","DEF",78), p("AUT_posch","S·波施","DEF",79),
      p("AUT_dragovic","A·德拉戈维奇","DEF",77), p("AUT_friedl","M·弗里德尔","DEF",76), p("AUT_mwene","P·姆韦内","DEF",76),
      p("AUT_sabitzer","M·萨比策","MID",84), p("AUT_baumgartner","C·鲍姆加特纳","MID",82), p("AUT_laimer","K·莱默尔","MID",83),
      p("AUT_seiwald","N·赛瓦尔德","MID",79), p("AUT_schlager","X·施拉格","MID",78), p("AUT_wimmer","P·维默尔","MID",77),
      p("AUT_arnautovic","M·阿瑙托维奇","FWD",83), p("AUT_gregoritsch","M·格雷戈里奇","FWD",80), p("AUT_kalajdzic","S·卡拉伊季奇","FWD",79),
      p("AUT_weimann","A·魏曼","FWD",77), p("AUT_schmidt","R·施密特","FWD",75)
    ]
  },
  {
    id: "JOR", name: "约旦", group: "J", flag: "🇯🇴",
    players: [
      p("JOR_ablayeh","Y·阿布莱","GK",74), p("JOR_abuhawa","A·阿布哈瓦","GK",71), p("JOR_alshaqran","M·阿尔-沙克兰","GK",70),
      p("JOR_aldardour","A·阿尔-达多尔","DEF",73), p("JOR_sami","A·萨米","DEF",72), p("JOR_khattab","T·哈塔卜","DEF",73),
      p("JOR_nasib","Y·纳西卜","DEF",74), p("JOR_marei","I·马雷","DEF",71), p("JOR_alajalin","M·阿尔-阿贾林","MID",73),
      p("JOR_altamari","M·阿尔-塔马里","MID",77), p("JOR_alrawabdeh","R·阿尔-拉瓦布德","MID",74), p("JOR_ayesh","N·阿耶什","MID",73),
      p("JOR_almardi","Y·阿尔-马尔迪","MID",72), p("JOR_alnaimat","A·阿尔-奈马特","FWD",76), p("JOR_aldarar","Y·阿尔-达拉尔","FWD",73),
      p("JOR_arab","A·阿拉伯","FWD",72), p("JOR_alshawabkeh","A·阿尔-沙瓦布凯","FWD",71), p("JOR_aburiziq","O·阿布里齐克","FWD",72)
    ]
  },

  // ==================== GROUP K ====================
  {
    id: "POR", name: "葡萄牙", group: "K", flag: "🇵🇹",
    players: [
      p("POR_diogocosta","迪奥戈·科斯塔","GK",85), p("POR_sa","若泽·萨","GK",82), p("POR_velho","R·维洛","GK",77),
      p("POR_dalot","D·达洛特","DEF",82), p("POR_semedo","N·塞梅多","DEF",81), p("POR_cancelo","J·坎塞洛","DEF",84),
      p("POR_mendes","努诺·门德斯","DEF",83), p("POR_dias","鲁本·迪亚斯","DEF",88), p("POR_araujo","T·阿劳霍","DEF",82),
      p("POR_inacio","G·伊纳西奥","DEF",83), p("POR_fernandes","B·费尔南德斯","MID",87), p("POR_silva","贝尔纳多·席尔瓦","MID",88),
      p("POR_vitinha","维蒂尼亚","MID",84), p("POR_neves","R·内维斯","MID",83), p("POR_jneves","J·内维斯","MID",82),
      p("POR_cronaldo","C·罗纳尔多","FWD",87), p("POR_leao","R·莱奥","FWD",85), p("POR_neto","P·内托","FWD",82),
      p("POR_ramos","G·拉莫斯","FWD",83), p("POR_felix","J·费利克斯","FWD",82), p("POR_conceicao","F·孔塞桑","FWD",81),
      p("POR_trincao","F·特林康","FWD",80)
    ]
  },
  {
    id: "COD", name: "刚果(金)", group: "K", flag: "🇨🇩",
    players: [
      p("COD_mpasi","L·姆帕西","GK",74), p("COD_mbark","A·姆巴尔克","GK",71), p("COD_kibamba","B·基班巴","GK",70),
      p("COD_kalulu","P·卡卢卢","DEF",75), p("COD_masengo","J·马森戈","DEF",73), p("COD_ikoko","J·伊科科","DEF",72),
      p("COD_moke","A·莫克","DEF",72), p("COD_owona","M·奥沃纳","DEF",71), p("COD_mputu","T·姆普图","MID",75),
      p("COD_otala","F·奥塔拉","MID",74), p("COD_mokonzi","R·莫孔齐","MID",73), p("COD_bope","M·博佩","MID",72),
      p("COD_bakambu","C·巴坎布","FWD",79), p("COD_mbongo","S·姆邦戈","FWD",75), p("COD_bongonga","J·邦贡加","FWD",74),
      p("COD_elanga","A·埃兰加","FWD",74), p("COD_malu","K·马卢","FWD",73), p("COD_bolingi","J·博林吉","FWD",74)
    ]
  },
  {
    id: "UZB", name: "乌兹别克斯坦", group: "K", flag: "🇺🇿",
    players: [
      p("UZB_yusupov","R·尤苏波夫","GK",75), p("UZB_nekmatov","A·内克马托夫","GK",72), p("UZB_erkin","U·埃尔金","GK",70),
      p("UZB_ashurmatov","R·阿舒尔马托夫","DEF",74), p("UZB_almazbek","K·阿尔马兹别克","DEF",73), p("UZB_sayfiyev","S·赛菲耶夫","DEF",73),
      p("UZB_nasrulayev","O·纳斯鲁拉耶夫","DEF",72), p("UZB_kobilov","A·科比洛夫","DEF",71), p("UZB_hamrobek","M·哈姆罗别克","MID",74),
      p("UZB_shukurov","O·舒库洛夫","MID",75), p("UZB_urunkhodjayev","D·乌伦霍贾耶夫","MID",73), p("UZB_abdullayev","A·阿卜杜拉耶夫","MID",72),
      p("UZB_ibragimov","A·伊布拉吉莫夫","MID",72), p("UZB_sergeev","I·谢尔盖耶夫","FWD",76), p("UZB_abdixolikov","B·阿布迪霍利科夫","FWD",74),
      p("UZB_shomurodov","E·绍穆罗多夫","FWD",78), p("UZB_aliyev","K·阿利耶夫","FWD",73), p("UZB_khaydarov","S·海达罗夫","FWD",71)
    ]
  },
  {
    id: "COL", name: "哥伦比亚", group: "K", flag: "🇨🇴",
    players: [
      p("COL_ospina","D·奥斯皮纳","GK",81), p("COL_vargas","C·巴尔加斯","GK",79), p("COL_montero","A·蒙特罗","GK",76),
      p("COL_sanchez","D·桑切斯","DEF",82), p("COL_mina","Y·米纳","DEF",82), p("COL_machado","J·马查多","DEF",79),
      p("COL_munoz","D·穆尼奥斯","DEF",80), p("COL_cuesta","C·奎斯塔","DEF",78), p("COL_arias","S·阿里亚斯","DEF",78),
      p("COL_rodriguez","J·罗德里格斯","MID",84), p("COL_rios","M·里奥斯","MID",80), p("COL_uribe","M·乌里韦","MID",81),
      p("COL_carrascal","J·卡拉斯卡尔","MID",78), p("COL_lema","K·莱马","MID",77), p("COL_diaz","L·迪亚斯","FWD",85),
      p("COL_duran","J·杜兰","FWD",80), p("COL_borre","R·博雷","FWD",81), p("COL_arias","J·阿里亚斯","FWD",79),
      p("COL_muriel","L·穆列尔","FWD",80), p("COL_sinisterra","L·西尼斯特拉","FWD",78)
    ]
  },

  // ==================== GROUP L ====================
  {
    id: "ENG", name: "英格兰", group: "L", flag: "ENG",
    players: [
      p("ENG_pickford","J·皮克福德","GK",86), p("ENG_henderson","D·亨德森","GK",82), p("ENG_trafford","J·特拉福德","GK",79),
      p("ENG_spence","D·斯彭斯","DEF",79), p("ENG_guehi","M·格希","DEF",85), p("ENG_konsa","E·孔萨","DEF",83),
      p("ENG_james","R·詹姆斯","DEF",83), p("ENG_livramento","T·利夫拉门托","DEF",81), p("ENG_stones","J·斯通斯","DEF",86),
      p("ENG_burn","D·伯恩","DEF",82), p("ENG_rice","D·赖斯","MID",87), p("ENG_bellingham","J·贝林厄姆","MID",89),
      p("ENG_maddison","J·麦迪逊","MID",85), p("ENG_mainoo","K·梅努","MID",82), p("ENG_anderson","E·安德森","MID",80),
      p("ENG_kane","H·凯恩","FWD",90), p("ENG_saka","B·萨卡","FWD",88), p("ENG_gordon","A·戈登","FWD",84),
      p("ENG_watkins","O·沃特金斯","FWD",84), p("ENG_toney","I·托尼","FWD",83), p("ENG_rashford","M·拉什福德","FWD",84),
      p("ENG_madueke","N·马杜埃克","FWD",82)
    ]
  },
  {
    id: "CRO", name: "克罗地亚", group: "L", flag: "🇭🇷",
    players: [
      p("CRO_livakovic","D·利瓦科维奇","GK",84), p("CRO_kotarski","D·科塔尔斯基","GK",76), p("CRO_pandur","I·潘杜尔","GK",75),
      p("CRO_gvardiol","J·格瓦迪奥尔","DEF",87), p("CRO_caleta","D·卡莱塔-卡尔","DEF",80), p("CRO_sutalo","J·舒塔洛","DEF",82),
      p("CRO_stanisic","J·斯塔尼希奇","DEF",81), p("CRO_pongracic","M·庞格拉契奇","DEF",79), p("CRO_erlic","M·埃尔利奇","DEF",78),
      p("CRO_modric","L·莫德里奇","MID",87), p("CRO_kovacic","M·科瓦契奇","MID",85), p("CRO_pasalic","M·帕沙利奇","MID",83),
      p("CRO_vlasic","N·弗拉希奇","MID",81), p("CRO_sucic","L·苏契奇","MID",80), p("CRO_baturina","M·巴图里纳","MID",79),
      p("CRO_perisic","I·佩里西奇","FWD",84), p("CRO_kramaric","A·克拉马里奇","FWD",83), p("CRO_budimir","A·布迪米尔","FWD",81),
      p("CRO_matanovic","I·马塔诺维奇","FWD",79), p("CRO_musa","P·穆萨","FWD",77), p("CRO_fruk","T·弗鲁克","FWD",76)
    ]
  },
  {
    id: "GHA", name: "加纳", group: "L", flag: "🇬🇭",
    players: [
      p("GHA_atizigi","J·阿蒂齐吉","GK",76), p("GHA_owusu","W·奥乌苏","GK",73), p("GHA_baah","F·巴","GK",71),
      p("GHA_salisu","M·萨利苏","DEF",80), p("GHA_djiku","A·吉库","DEF",79), p("GHA_amartey","D·阿马泰","DEF",78),
      p("GHA_opoku","M·奥波库","DEF",76), p("GHA_osei","G·奥塞","DEF",75), p("GHA_babajide","B·巴巴吉德","DEF",74),
      p("GHA_partey","T·帕尔特伊","MID",84), p("GHA_ayew","J·阿尤","MID",81), p("GHA_kudus","M·库杜斯","MID",84),
      p("GHA_abu","I·阿布","MID",76), p("GHA_owusu","E·奥乌苏","MID",75), p("GHA_afriyie","K·阿弗里耶","MID",74),
      p("GHA_ayew","A·阿尤","FWD",82), p("GHA_gyasi","E·贾西","FWD",79), p("GHA_nikoi","K·尼科伊","FWD",77),
      p("GHA_antwi","F·安特维","FWD",75), p("GHA_adowa","B·阿多瓦","FWD",74)
    ]
  },
  {
    id: "PAN", name: "巴拿马", group: "L", flag: "🇵🇦",
    players: [
      p("PAN_mejia","H·梅希亚","GK",75), p("PAN_mosquera","O·莫斯克拉","GK",72), p("PAN_guerra","C·格拉","GK",70),
      p("PAN_escobar","F·埃斯科瓦尔","DEF",76), p("PAN_andrade","R·安德拉德","DEF",74), p("PAN_murillo","M·穆里略","DEF",75),
      p("PAN_perdomo","L·佩尔多莫","DEF",73), p("PAN_blackman","J·布莱克曼","DEF",73), p("PAN_valencia","K·瓦伦西亚","DEF",72),
      p("PAN_godoy","A·戈多伊","MID",75), p("PAN_carrasquilla","A·卡拉斯奎利亚","MID",76), p("PAN_barcenas","E·巴尔塞纳斯","MID",74),
      p("PAN_arauz","C·阿劳斯","MID",73), p("PAN_castillo","J·卡斯蒂略","MID",72), p("PAN_quintero","A·金特罗","MID",72),
      p("PAN_fajardo","J·法哈多","FWD",76), p("PAN_waterman","C·沃特曼","FWD",75), p("PAN_diaz","I·迪亚斯","FWD",74),
      p("PAN_tejada","L·特哈达","FWD",73), p("PAN_reyes","A·雷耶斯","FWD",72)
    ]
  }
];

// 球队综合实力（用于AI模拟）
TEAMS_DATA.forEach(t => {
  t.strength = calcTeamStrength(t.players);
});

// ========== 评分优化：按实力阶梯拉开差距 ==========
// 当前弱队评分偏高（70-77），导致强（84-87）弱（70-74）差距仅~14分
// 参考真实足球游戏数据，将差距拉开至~22分
const RATING_TIERS = [
  { min: 82, delta:  0, label: '顶级' },
  { min: 78, delta: -2, label: '强' },
  { min: 74, delta: -5, label: '中' },
  { min:  0, delta: -8, label: '弱' },
];

function rescalePlayer(p, delta) {
  const ratio = (p.rating + delta) / p.rating;
  p.rating = Math.round(p.rating + delta);
  ['pace','shooting','passing','defending','physical'].forEach(attr => {
    p[attr] = Math.max(20, Math.min(99, Math.round(p[attr] * ratio)));
  });
}

// 按球队当前 strength 分档调整评分
TEAMS_DATA.forEach(t => {
  let delta = -8;
  for (const tier of RATING_TIERS) {
    if (t.strength >= tier.min) { delta = tier.delta; break; }
  }
  if (delta < 0) {
    t.players.forEach(p => rescalePlayer(p, delta));
    t.strength = calcTeamStrength(t.players);
  }
});

// -------------------- 世界杯小组赛程 --------------------
// 每组6场比赛 (单循环)
const GROUP_MATCHES = (() => {
  const groups = "ABCDEFGHIJKL".split("");
  const all = [];
  groups.forEach(g => {
    const teams = TEAMS_DATA.filter(t => t.group === g);
    if (teams.length === 4) {
      all.push({ group: g, home: teams[0].id, away: teams[1].id, round: 1 });
      all.push({ group: g, home: teams[2].id, away: teams[3].id, round: 1 });
      all.push({ group: g, home: teams[0].id, away: teams[2].id, round: 2 });
      all.push({ group: g, home: teams[1].id, away: teams[3].id, round: 2 });
      all.push({ group: g, home: teams[0].id, away: teams[3].id, round: 3 });
      all.push({ group: g, home: teams[1].id, away: teams[2].id, round: 3 });
    }
  });
  return all;
})();
