// 基础层：干支、五行、十神、合冲刑害常量表与纯函数。
// 与线上明镜解ME引擎同源（qintianjian/src/engine/bazi.ts 常量层），抽包时独立为 core 以解除循环依赖。
export type Gan = '甲'|'乙'|'丙'|'丁'|'戊'|'己'|'庚'|'辛'|'壬'|'癸';
export type Zhi = '子'|'丑'|'寅'|'卯'|'辰'|'巳'|'午'|'未'|'申'|'酉'|'戌'|'亥';
export type WuXing = '木'|'火'|'土'|'金'|'水';

export const GANS: Gan[] = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
export const ZHIS: Zhi[] = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];

export const GAN_WUXING: Record<Gan, WuXing> = {
  甲:'木',乙:'木',丙:'火',丁:'火',戊:'土',己:'土',庚:'金',辛:'金',壬:'水',癸:'水'
};
export const ZHI_WUXING: Record<Zhi, WuXing> = {
  子:'水',丑:'土',寅:'木',卯:'木',辰:'土',巳:'火',午:'火',未:'土',申:'金',酉:'金',戌:'土',亥:'水'
};
export const GAN_YINYANG: Record<Gan, '阳'|'阴'> = {
  甲:'阳',乙:'阴',丙:'阳',丁:'阴',戊:'阳',己:'阴',庚:'阳',辛:'阴',壬:'阳',癸:'阴'
};

// 藏干表（本气/中气/余气，按权重排序）
export const ZHI_CANGGAN: Record<Zhi, Gan[]> = {
  子:['癸'], 丑:['己','癸','辛'], 寅:['甲','丙','戊'], 卯:['乙'],
  辰:['戊','乙','癸'], 巳:['丙','戊','庚'], 午:['丁','己'], 未:['己','丁','乙'],
  申:['庚','壬','戊'], 酉:['辛'], 戌:['戊','辛','丁'], 亥:['壬','甲']
};

// 五行生克
export const SHENG: Record<WuXing, WuXing> = { 木:'火', 火:'土', 土:'金', 金:'水', 水:'木' };
export const KE: Record<WuXing, WuXing> = { 木:'土', 土:'水', 水:'火', 火:'金', 金:'木' };

// 十神计算
export type ShiShen = '比肩'|'劫财'|'食神'|'伤官'|'偏财'|'正财'|'七杀'|'正官'|'偏印'|'正印';
export function shiShenOf(dayGan: Gan, otherGan: Gan): ShiShen {
  const d = GAN_WUXING[dayGan], o = GAN_WUXING[otherGan];
  const samePol = GAN_YINYANG[dayGan] === GAN_YINYANG[otherGan];
  if (d === o) return samePol ? '比肩' : '劫财';
  if (SHENG[d] === o) return samePol ? '食神' : '伤官';   // 我生
  if (KE[d] === o) return samePol ? '偏财' : '正财';      // 我克
  if (KE[o] === d) return samePol ? '七杀' : '正官';      // 克我
  return samePol ? '偏印' : '正印';                        // 生我
}

// 十神五行归类
export function shiShenGroup(s: ShiShen): '比劫'|'食伤'|'财'|'官杀'|'印' {
  if (s === '比肩' || s === '劫财') return '比劫';
  if (s === '食神' || s === '伤官') return '食伤';
  if (s === '偏财' || s === '正财') return '财';
  if (s === '七杀' || s === '正官') return '官杀';
  return '印';
}

// 六冲/六合/六害/三合/三会/三刑/互刑/自刑
export const CHONG: [Zhi,Zhi][] = [['子','午'],['丑','未'],['寅','申'],['卯','酉'],['辰','戌'],['巳','亥']];
export const LIUHE: [Zhi,Zhi][] = [['子','丑'],['寅','亥'],['卯','戌'],['辰','酉'],['巳','申'],['午','未']];
export const HAI: [Zhi,Zhi][] = [['子','未'],['丑','午'],['寅','巳'],['卯','辰'],['申','亥'],['酉','戌']];
export const SANHE: [Zhi,Zhi,Zhi,WuXing][] = [
  ['申','子','辰','水'],['寅','午','戌','火'],['巳','酉','丑','金'],['亥','卯','未','木']
];
export const SANHUI: [Zhi,Zhi,Zhi,WuXing][] = [
  ['亥','子','丑','水'],['寅','卯','辰','木'],['巳','午','未','火'],['申','酉','戌','金']
];
// 三刑两组 + 互刑 + 自刑
export const SANXING: [Zhi,Zhi,Zhi][] = [['丑','戌','未'],['寅','巳','申']];
export const HUXING: [Zhi,Zhi][] = [['子','卯']];
export const ZIXING: Zhi[] = ['辰','午','酉','亥'];
// 天干五合
export const GANHE: [Gan,Gan,WuXing][] = [
  ['甲','己','土'],['乙','庚','金'],['丙','辛','水'],['丁','壬','木'],['戊','癸','火']
];
// 天干相冲（克且同方位相对）
export const GANCHONG: [Gan,Gan][] = [['甲','庚'],['乙','辛'],['丙','壬'],['丁','癸']];

// 十二长生（用于根气、禄判断）
export const ZHANGSHENG: Record<Gan, Zhi> = {
  甲:'亥',乙:'午',丙:'寅',丁:'酉',戊:'寅',己:'酉',庚:'巳',辛:'子',壬:'申',癸:'卯'
};
export const LU: Record<Gan, Zhi> = {  // 临官（禄）
  甲:'寅',乙:'卯',丙:'巳',丁:'午',戊:'巳',己:'午',庚:'申',辛:'酉',壬:'亥',癸:'子'
};
export const DIWANG: Record<Gan, Zhi> = {  // 帝旺（阳刃对阳干）
  甲:'卯',乙:'寅',丙:'午',丁:'巳',戊:'午',己:'巳',庚:'酉',辛:'申',壬:'子',癸:'亥'
};
// 墓库
export const MUKU: Record<WuXing, Zhi> = { 木:'未', 火:'戌', 土:'戌', 金:'丑', 水:'辰' };
