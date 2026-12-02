// Study notes paraphrase the linked primary texts. Legal editions were checked on 2026-12-02.
// Examples explain a concept and are not additional practice questions.
export const knowledgeUnits = [
  {
    id: 'law-constitution', topicId: 'law', title: '宪法与国家机构的权限',
    points: [
      '全国人民代表大会是最高国家权力机关，全国人大及其常委会行使国家立法权；国务院是最高国家行政机关。先分清权力机关、行政机关、监察机关、审判机关和检察机关，再判断具体职权。',
      '修宪可由全国人大常委会或五分之一以上全国人大代表提议，须经全国人大以全体代表三分之二以上的多数通过。法律和其他议案由全体代表过半数通过。',
      '宪法与法律表决的分母是全体代表人数。过半数须严格超过一半，三分之二以上包含恰好三分之二。'
    ],
    pitfall: '把全国人大与全国人大常委会写成同一个机关，或把到会人数当成修宪通过比例的分母，都会改变结论。',
    example: '阅读国家机构职权的组合表述时，先圈出“最高”“制定”“修改”“执行”等限定词，再按宪法第五十七、五十八、六十四、八十五条逐项核对。',
    sources: [{ title: '中央网信办刊载《中华人民共和国宪法》2018年修正文本，第五十七、五十八、六十四、八十五条', url: 'https://www.cac.gov.cn/2018-03/22/c_1122572643.htm' }]
  },
  {
    id: 'law-civil-capacity', topicId: 'law', title: '民事行为能力与合同效力',
    points: [
      '民法典以十八周岁作为成年的界限；十六周岁以上、以自己的劳动收入为主要生活来源的未成年人，视为完全民事行为能力人。',
      '八周岁以上的未成年人通常为限制民事行为能力人，可独立实施纯获利益或与其年龄、智力相适应的民事法律行为；不满八周岁的未成年人由法定代理人代理实施。',
      '限制民事行为能力人实施超出独立行为范围的合同，要结合监护人的同意或追认判断效力；不能见到“未成年人”就直接判定合同无效。'
    ],
    pitfall: '民事权利能力与民事行为能力含义不同。自然人出生即有民事权利能力，能否独立订立具体合同还须看行为能力与交易性质。',
    example: '分析未成年人购物场景时，依次检查年龄、劳动收入条件、是否纯获利益、交易是否与其年龄智力相适应，以及监护人是否同意或追认。',
    sources: [{ title: '市场监管总局刊载《中华人民共和国民法典》，第十三、十七至二十、一百四十五条（2020年公布文本）', url: 'https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/bgt/art/2023/art_60fb3863b7364b759123a42d1df568ca.html' }]
  },
  {
    id: 'law-administrative-penalty', topicId: 'law', title: '行政处罚的种类与适用',
    points: [
      '行政处罚法列明警告、通报批评、罚款、没收违法所得和非法财物、暂扣或吊销许可证件、行政拘留等处罚种类；责令停止违法、限期改正须结合其法律性质判断。',
      '同一个违法行为不得给予两次以上罚款；同一行为违反多个法律规范而都应罚款的，按照罚款数额高的规定处罚。',
      '初次违法且危害后果轻微并及时改正的，可以不予行政处罚；违法行为轻微、及时改正且没有造成危害后果的，不予行政处罚。两种条件与法律后果要分别记忆。'
    ],
    pitfall: '一事不二罚款针对同一违法行为的重复罚款。不同种类处罚能否并用，要继续核对具体法律规定，不能只凭这条规则下结论。',
    example: '整理执法材料时，用“行为是否同一—处罚种类—是否及时改正—危害后果”四项表格定位规则，特别留意“可以”与“应当”的差别。',
    sources: [{ title: '市场监管总局刊载《中华人民共和国行政处罚法》，第九、二十八、二十九、三十三条（2021年修订）', url: 'https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/tzsbs/art/2023/art_3712fbfaaed942b3b6b66f14d5288723.html' }]
  },
  {
    id: 'economics-gdp', topicId: 'economics', title: 'GDP、增加值与名义实际增长',
    points: [
      'GDP衡量一个国家或地区一定时期内的生产活动最终成果。把生产链各环节的销售额直接相加，会重复计算中间投入。',
      '统计公报中的GDP总量通常按现价核算，GDP增速按不变价计算。名义增速包含价格变动，实际增速剔除价格影响。',
      '生产、收入和支出是观察生产成果的不同角度。使用数据时还要核对初步核算与最终核实版本、计价单位和统计地域。'
    ],
    pitfall: '不能直接用两年现价GDP相除代替官方公布的实际增速，也不能把一项资产转手的全部售价都算作当期新增产出。',
    example: '读经济公报时，把“总量的价格口径”和“增速的价格口径”分别标出，再判断金额增长究竟反映产出变化还是价格变化。',
    sources: [{ title: '国家统计局《如何正确解读GDP数据》', url: 'https://www.stats.gov.cn/zs/tjws/zytjzbqs/gnsczz/202502/t20250226_1958799.html' }, { title: '国家统计局《什么是现价和不变价》', url: 'https://www.stats.gov.cn/zs/tjws/tjzb/202301/t20230101_1903788.html' }]
  },
  {
    id: 'economics-money', topicId: 'economics', title: '货币政策工具与银行流动性',
    points: [
      '存款准备金、公开市场操作和再贴现属于货币政策工具。识别政策时先找实施主体和操作对象，区分中央银行调节货币与财政部门安排预算。',
      '降低法定存款准备金率通常释放银行可运用资金，但实际信贷扩张还受到融资需求、银行风险偏好和资本约束等影响。',
      '公开市场操作通过中央银行与交易商进行证券交易等方式调节流动性。判断投放或回笼时，要从中央银行支付还是收回资金的方向理解。'
    ],
    pitfall: '政策利率、贷款市场报价利率、存款准备金率含义不同。不能把降准直接解释成所有存贷款利率都按同一幅度下降。',
    example: '记录一条金融新闻时，先写“谁操作、用什么工具、资金朝哪边流动”，再讨论其对融资的可能传导。',
    sources: [{ title: '国家统计局《货币供应量分析》', url: 'https://www.stats.gov.cn/zs/tjws/zytjzbqs/hbgyl/202502/t20250226_1958808.html' }]
  },
  {
    id: 'physics-temperature', topicId: 'physics', title: '温度、热量与比热容',
    points: [
      '温度描述冷热程度，热量描述因温差而传递的能量。物体本身具有内能，讨论热量时须有能量传递过程。',
      '没有相变且比热容可近似视为常量时，吸放热可按Q=cmΔT分析。相同热量并不意味着不同质量、不同材料产生相同温升。',
      '水的比热容较大，相同质量吸收相同热量时通常比许多常见固体温升小，这有助于解释水在蓄热与温度调节中的作用。'
    ],
    pitfall: '使用Q=cmΔT前要检查是否有熔化、沸腾等相变；处于相变过程时，吸热并不一定伴随升温。',
    example: '比较一锅水与一小杯水的加热过程时，把质量、热量和温差分别写出，就能看出“温度相同”不足以推出“吸热相同”。',
    sources: [{ title: '莱斯大学OpenStax《College Physics 2e》14.2，温度变化与热容', url: 'https://openstax.org/books/college-physics-2e/pages/14-2-temperature-change-and-heat-capacity' }]
  },
  {
    id: 'physics-circuit', topicId: 'physics', title: '串并联、电阻与电功率',
    points: [
      '串联支路中电流相同，总电阻等于各电阻之和，电压按各部分电阻分配。',
      '并联各支路两端电压相同，总电流等于各支路电流之和；增加一条电阻支路会减小并联网络的等效电阻。',
      '分析纯电阻电路可联用U=IR与P=UI。比较耗电快慢时看功率，计算耗电多少还须结合通电时间。'
    ],
    pitfall: '家庭支路通常并联，“某个用电器坏了其他仍工作”与并联有关；具体安全保护装置的作用还需另看其工作原理。',
    example: '在两端电压保持不变的条件下，接入第二条并联支路后，各原支路电压保持相同，总电流增大。先固定条件，再比较变化。',
    sources: [{ title: '莱斯大学OpenStax《College Physics 2e》21.1，串并联电阻', url: 'https://openstax.org/books/college-physics-2e/pages/21-1-resistors-in-series-and-parallel' }]
  },
  {
    id: 'earth-seasons', topicId: 'earth-space', title: '自转、公转与昼夜长短',
    points: [
      '地球自转形成昼夜交替；公转结合地轴相对轨道面的倾斜，使太阳直射纬度和各地昼夜长短产生周年变化。',
      '北半球夏至前后直射点在北回归线附近，北半球白昼较长；冬至前后直射点在南回归线附近，北半球白昼较短。',
      '南北半球季节相反，不能用地球整体离太阳远近直接解释同一时刻两半球的季节差异。'
    ],
    pitfall: '北半球夏至并非所有地区正午太阳都在头顶。判断正午太阳高度要同时考虑当地纬度和当天直射纬度。',
    example: '在世界地图上分别标出观察地与直射点，先判断所在半球及太阳照射方向，再分析昼夜和太阳高度。',
    sources: [{ title: '中国科学院地理资源所《昼夜为什么有长短变化？》', url: 'https://igsnrr.cas.cn/cbkx/kpyd/dlzs/earth/202009/t20200910_5692485.html' }, { title: '中国天气网《为什么说“春分秋分，昼夜平分”？》', url: 'https://www.weather.com.cn/beijing/sygdt/03/2677417.shtml' }]
  },
  {
    id: 'earth-tides', topicId: 'earth-space', title: '潮汐、潮流与海水运动',
    points: [
      '潮汐表现为海水水位有规律的升降，主要受月球和太阳引潮作用影响；潮流是伴随潮汐而发生的海水水平运动。',
      '海洋中的流动也可由风、密度差等因素驱动。观察到海水在流动，不能就认定它完全由潮汐造成。',
      '沿岸海湾和河口的具体涨落潮时刻、潮差与地形等条件有关，需要当地潮汐资料才能精确判断。'
    ],
    pitfall: '把海水上下升降与水平流动写成同一概念，或把所有洋流都归因于月球，会混淆不同机制。',
    example: '看港口记录时，把“水位升高了多少”与“水流向哪里、速度多大”分列，前者对应潮位，后者描述流。',
    sources: [{ title: '美国国家海洋与大气管理局《潮汐与海流有什么区别》', url: 'https://oceanservice.noaa.gov/facts/tidescurrents.html' }]
  },
  {
    id: 'technology-orbits', topicId: 'technology', title: '卫星轨道与观测任务',
    points: [
      '地球静止卫星运行在赤道平面上的圆轨道，公转方向与地球自转相同，周期与地球自转周期相同，从地面看近似固定在同一方向。',
      '近极地轨道可随地球自转逐步覆盖不同经度，适合进行大范围观测；卫星运行较低时通常需要更短时间绕地球一周。',
      '通信、气象观测、导航等任务可使用不同轨道。判断轨道是否适合任务，要看覆盖范围、重访周期和持续观测需求。'
    ],
    pitfall: '同步轨道只要求周期同步，地球静止还要求赤道、圆形和同向等条件。不能把所有同步卫星都说成在地面看来固定不动。',
    example: '连续观察同一地区云系的任务重视持续覆盖，全球地表扫描重视覆盖范围；从任务需求再理解轨道选择。',
    sources: [{ title: 'NOAA卫星与信息服务《为什么卫星采用不同轨道》', url: 'https://www.nesdis.noaa.gov/about/k-12-education/satellites-technology/why-do-satellites-have-different-orbits' }, { title: 'NASA《航天飞行基础》第三章，重力与轨道力学', url: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter3-4/' }]
  },
  {
    id: 'technology-signatures', topicId: 'technology', title: '数字签名、完整性与加密',
    points: [
      '数字签名可用于验证数据来源和完整性，接收者通过验证发现数据是否被改动，并结合密钥身份确认签名来源。',
      '典型公钥签名由私钥生成、公钥验证；验证过程需要可信的公钥及证书等身份绑定机制。',
      '保密性与完整性是不同目标。给公开文件附数字签名仍可允许所有人阅读文件，签名验证关注其来源与是否被篡改。'
    ],
    pitfall: '扫描版手写签名图像不自动具备密码学数字签名的验证能力；看到签名验证通过，也要核对签名者身份和证书状态。',
    example: '下载公开文件时，可以读取全文并同时验证签名。文件公开可读与其内容能够验真可以同时成立。',
    sources: [{ title: '美国国家标准与技术研究院术语库，Digital signature', url: 'https://csrc.nist.gov/glossary/term/digital_signature' }]
  },
  {
    id: 'chemistry-changes', topicId: 'chemistry', title: '物理变化、化学变化与材料性质',
    points: [
      '物理变化中物质化学组成保持不变，化学变化产生不同组成的物质。判断重点是组成是否变化。',
      '熔点、密度和导电性属于物理性质；能否燃烧、是否容易被氧化属于化学性质。性质与正在发生的变化要分清。',
      '颜色变化、放出气体等现象可以提供反应线索，但仅凭单一表象仍需结合物质和条件判断。'
    ],
    pitfall: '熔化与溶解是不同过程，出现气泡也可能是液体沸腾。不能只凭“看起来变了”判断发生化学反应。',
    example: '把冰融化、纸张剪碎、铁生锈并列整理时，分别检查水、纸纤维与铁在变化前后的化学组成。',
    sources: [{ title: '莱斯大学OpenStax《Chemistry 2e》1.3，物理与化学性质', url: 'https://openstax.org/books/chemistry-2e/pages/1-3-physical-and-chemical-properties' }]
  },
  {
    id: 'chemistry-reactions', topicId: 'chemistry', title: '酸碱反应与氧化还原',
    points: [
      '酸碱反应与氧化还原是按不同依据识别的反应类型。常见酸碱中和可从质子转移或水生成等关系分析。',
      '判断氧化还原应核对相关元素氧化数是否变化。失电子或氧化数升高对应氧化，得电子或氧化数降低对应还原。',
      '氧化剂在反应中得到电子、被还原，还原剂失去电子、被氧化。可把物质所起作用与自身变化放在同一行对应记忆。'
    ],
    pitfall: '看到物质里有氧元素，不能据此认定一定是氧化还原；酸碱中和也并不自动涉及氧化数变化。',
    example: '整理盐酸与氢氧化钠反应时，先看酸碱关系，再比较各元素反应前后的氧化数，可发现中和与电子转移是两条判断线索。',
    sources: [{ title: '莱斯大学OpenStax《Chemistry 2e》4.2，化学反应分类', url: 'https://openstax.org/books/chemistry-2e/pages/4-2-classifying-chemical-reactions' }]
  },
  {
    id: 'culture-heritage', topicId: 'history-culture', title: '世界遗产与非物质文化遗产',
    points: [
      '世界遗产公约中的文化遗产包括具有突出普遍价值的古迹、建筑群和遗址，自然遗产另有自然地貌、生物地质结构等标准。',
      '非物质文化遗产关注社区认同并代际传承的实践、知识和表现形式，包含表演艺术、传统技艺以及有关自然的知识实践等。',
      '一个传统活动可以关联特定场所和器具。理解保护对象时，应分清保护建筑遗址与保护持续传承的知识技艺。'
    ],
    pitfall: '世界文化遗产名录与非遗名录的对象和制度依据不同。传统项目使用实体器具，也不妨碍其知识和实践具有非遗属性。',
    example: '阅读“传统制茶技艺”和“历史建筑群”的介绍，分别找出知识传承主体与建筑遗址价值，理解它们各自被保护的核心。',
    sources: [{ title: '联合国教科文组织《保护世界文化和自然遗产公约》，第一、二条', url: 'https://whc.unesco.org/en/conventiontext/' }, { title: '联合国教科文组织，非物质文化遗产的领域与保护', url: 'https://www.unesco.org/zh/intangible-cultural-heritage' }]
  },
  {
    id: 'culture-great-wall', topicId: 'history-culture', title: '历史遗存的年代与延续',
    points: [
      '长城由不同时期逐步修筑、连接和改建而成。秦始皇时期连接早期防御工事，后代继续修筑，明代也形成大规模防御体系。',
      '判断遗产年代时，要分别记录早期起源、主体形成、后期增修和今日保存状态，避免给所有遗存只贴一个朝代标签。',
      '历史建筑的军事、交通、贸易和文化交流价值可以并存。考点常把修建者、功能、地点和时代交叉组合，需要逐项核对。'
    ],
    pitfall: '不能把今天看到的所有长城墙体都说成秦代原建，也不能把后世增修当成该工程最初出现的年代。',
    example: '读长城名录说明时，按“早期诸侯国—秦连接—后代增修—明代体系”建立层次，遇到具体段落再查看其本身的建造年代。',
    sources: [{ title: '联合国教科文组织世界遗产中心，长城项目说明', url: 'https://whc.unesco.org/en/list/438/' }]
  },
  {
    id: 'literature-yueyang', topicId: 'literature', title: '作品、作者与忧乐表达',
    points: [
      '《岳阳楼记》作者是范仲淹。文章从滕子京重修岳阳楼、请作者作文写起，继而写洞庭景象和不同览物之情。',
      '阴雨与晴明两段分别展开悲、喜之情，结尾再提出古仁人的精神境界，形成由景入情、由情入理的结构。',
      '文中对个人境遇的态度与对公共责任的承担是相联系的两层意思。理解名句应结合前后文，不能只凭现代字面联想。'
    ],
    pitfall: '作品标题含“记”，不代表通篇只在记录建筑。记叙、写景、抒情和议论可以在同一篇散文中共同承担作用。',
    example: '整理文学对应表时，一行同时放入“范仲淹—岳阳楼记—悲喜对照—公共忧乐”，再与其他作者作品对照，能同时记牢归属和主旨。',
    sources: [{ title: '香港教育局《郁文华章》选篇分析14，《岳阳楼记》原文与简析', url: 'https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/resources/secondary-edu/lang/culture/B014.pdf' }]
  },
  {
    id: 'biology-photosynthesis', topicId: 'life-science', title: '光合作用与细胞呼吸',
    points: [
      '绿色植物通过光合作用把光能转为有机物中的化学能，通常利用二氧化碳与水，并释放氧气。',
      '植物细胞也需要通过呼吸相关代谢获得可利用能量。植物具备光合作用能力，不意味着它停止进行呼吸。',
      '分析昼夜气体交换时，要比较光合作用与呼吸的强弱和发生条件，区分总光合量与净积累。'
    ],
    pitfall: '白天测到吸收二氧化碳是净交换结果，不能推出白天没有呼吸；可见光也不是所有生命活动直接使用的能源形式。',
    example: '把叶片放在适宜光照条件下，呼吸产生的二氧化碳可能被光合作用重新利用，外界测到的是两种过程合并后的净效应。',
    sources: [{ title: '莱斯大学OpenStax《Biology 2e》8.1，光合作用概述', url: 'https://openstax.org/books/biology-2e/pages/8-1-overview-of-photosynthesis' }, { title: '莱斯大学OpenStax《Biology 2e》7.1，生命系统中的能量', url: 'https://openstax.org/books/biology-2e/pages/7-1-energy-in-living-systems' }]
  },
  {
    id: 'biology-inheritance', topicId: 'life-science', title: '显隐性、基因型与遗传概率',
    points: [
      '在完全显性的单基因遗传模型中，杂合子可表现显性性状；显性表型可能对应纯合或杂合基因型。',
      '两个杂合子杂交的子代基因型理论比例为1∶2∶1，表型理论比例为3∶1。这是模型下的概率，少量子代不必恰好符合比例。',
      '显性不等于更常见、更有利或更先进。分析具体遗传现象时，应先检查题目是否允许使用这个简化模型。'
    ],
    pitfall: '不能把每四个子代固定有三个显性当成规律，也不能仅凭显性表型就排除携带隐性等位基因的可能。',
    example: '按Aa×Aa列出AA、Aa、aA、aa四种等可能组合，可同时看清基因型比例和显性表型为何对应两类基因型。',
    sources: [{ title: '莱斯大学OpenStax《Biology 2e》12.1，孟德尔实验与概率', url: 'https://openstax.org/books/biology-2e/pages/12-1-mendels-experiments-and-the-laws-of-probability' }]
  }
];
